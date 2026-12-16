import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../database/prisma.module';
import type { Actor } from '../middleware/auth';

@Injectable()
export class ParentService {
  constructor(private readonly prisma: PrismaService) {}
  private parentId(actor: Actor) { if (!actor.parentId) throw new ForbiddenException('This account has no parent profile.'); return actor.parentId; }
  private async child(actor: Actor, studentId: string) {
    const parentId = this.parentId(actor);
    const link = await this.prisma.parentStudent.findFirst({ where: { parentId, studentId, canAccessRecords: true }, include: { student: { include: { enrollments: { where: { endDate: null }, take: 1, orderBy: { startDate: 'desc' }, include: { classSection: true, academicYear: true } } } } } });
    if (!link) throw new NotFoundException('Child not found.');
    return link;
  }
  async children(actor: Actor) {
    const parentId = this.parentId(actor);
    const links = await this.prisma.parentStudent.findMany({
      where: { parentId, canAccessRecords: true },
      include: { student: { include: { enrollments: { where: { endDate: null }, take: 1, include: { classSection: true, academicYear: true } } } } },
    });
    return links.map(({ relationship, isPrimaryContact, student }) => ({ id: student.id, studentNumber: student.studentNumber, firstName: student.firstName, lastName: student.lastName, relationship, isPrimaryContact, enrollment: student.enrollments[0] ? { classId: student.enrollments[0].classSectionId, className: student.enrollments[0].classSection.name, academicYear: student.enrollments[0].academicYear.name } : null }));
  }
  async teachersForChild(actor: Actor, studentId: string) {
    const { student } = await this.child(actor, studentId);
    const enrollment = student.enrollments[0];
    if (!enrollment) return [];
    const assignments = await this.prisma.teachingAssignment.findMany({ where: { classSectionId: enrollment.classSectionId, academicYearId: enrollment.academicYearId }, include: { teacher: { include: { user: { select: { displayName: true } } } }, subject: { select: { name: true } } }, distinct: ['teacherId'] });
    return assignments.map(({ teacher, subject }) => ({ id: teacher.id, displayName: teacher.user.displayName, subject: subject.name }));
  }
  async feedback(actor: Actor) {
    return this.prisma.parentFeedback.findMany({ where: { parentId: this.parentId(actor) }, include: { teacher: { include: { user: { select: { displayName: true } } } } }, orderBy: { createdAt: 'desc' } });
  }
  async submitFeedback(actor: Actor, input: { studentId: string; teacherId?: string; subject: string; message: string }) {
    const { student } = await this.child(actor, input.studentId);
    if (input.teacherId) {
      const enrollment = student.enrollments[0];
      const assignment = enrollment && await this.prisma.teachingAssignment.findFirst({ where: { teacherId: input.teacherId, classSectionId: enrollment.classSectionId, academicYearId: enrollment.academicYearId } });
      if (!assignment) throw new NotFoundException('This teacher is not assigned to your child’s class.');
    }
    return this.prisma.parentFeedback.create({ data: { schoolId: student.schoolId, parentId: this.parentId(actor), teacherId: input.teacherId, subject: input.subject, message: input.message } });
  }
  async dashboard(actor: Actor, studentId: string) {
    const { student } = await this.child(actor, studentId); const e = student.enrollments[0];
    const [attendance, assignments, grades, recommendations, movements] = await Promise.all([
      this.prisma.attendance.findMany({ where: { studentId }, select: { id: true, date: true, status: true, arrivalAt: true }, orderBy: { date: 'desc' }, take: 10 }),
      e ? this.prisma.assignment.findMany({ where: { classSectionId: e.classSectionId, isPublished: true }, include: { teachingAssignment: { include: { subject: true } }, submissions: { where: { studentId }, select: { status: true } } }, orderBy: { dueAt: 'asc' }, take: 6 }) : [],
      e ? this.prisma.grade.findMany({ where: { enrollmentId: e.id }, include: { subject: { select: { name: true } }, assessment: { select: { title: true, maxScore: true } } }, orderBy: { createdAt: 'desc' }, take: 5 }) : [],
      this.prisma.parentRecommendation.findMany({ where: { studentId }, include: { completions: { where: { parentId: this.parentId(actor) } } }, orderBy: { createdAt: 'desc' }, take: 5 }),
      this.prisma.arrivalDepartureEvent.findMany({ where: { studentId }, orderBy: { occurredAt: 'desc' }, take: 2 }),
    ]);
    return { student: { id: student.id, firstName: student.firstName, lastName: student.lastName, className: e?.classSection.name }, attendance, assignments, grades, recommendations, latestMovement: movements };
  }
  async attendance(actor: Actor, studentId: string) { await this.child(actor, studentId); return this.prisma.attendance.findMany({ where: { studentId }, select: { id: true, date: true, status: true, arrivalAt: true }, orderBy: { date: 'desc' } }); }
  async assignments(actor: Actor, studentId: string) {
    const { student } = await this.child(actor, studentId); const e = student.enrollments[0]; if (!e) return [];
    return this.prisma.assignment.findMany({ where: { classSectionId: e.classSectionId, isPublished: true }, include: { teachingAssignment: { include: { subject: true } }, submissions: { where: { studentId }, select: { status: true, submittedAt: true, feedback: true } } }, orderBy: { dueAt: 'asc' } });
  }
  async behavior(actor: Actor, studentId: string) { await this.child(actor, studentId); return this.prisma.behaviorReport.findMany({ where: { studentId, parentVisible: true }, orderBy: { recordedAt: 'desc' } }); }
  async recommendations(actor: Actor, studentId: string) {
    const parentId = this.parentId(actor); await this.child(actor, studentId);
    return this.prisma.parentRecommendation.findMany({ where: { studentId }, include: { teacher: { include: { user: { select: { displayName: true } } } }, completions: { where: { parentId } } }, orderBy: { createdAt: 'desc' } });
  }
  async completeRecommendation(actor: Actor, recommendationId: string, status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED', note?: string) {
    const parentId = this.parentId(actor);
    const rec = await this.prisma.parentRecommendation.findUnique({ where: { id: recommendationId }, select: { studentId: true } });
    if (!rec) throw new NotFoundException('Recommendation not found.');
    await this.child(actor, rec.studentId);
    return this.prisma.recommendationCompletion.upsert({ where: { recommendationId_parentId: { recommendationId, parentId } }, create: { recommendationId, parentId, status, note, completedAt: status === 'COMPLETED' ? new Date() : null }, update: { status, note, completedAt: status === 'COMPLETED' ? new Date() : null } });
  }
  async movements(actor: Actor, studentId: string) { await this.child(actor, studentId); return this.prisma.arrivalDepartureEvent.findMany({ where: { studentId }, select: { id: true, type: true, occurredAt: true }, orderBy: { occurredAt: 'desc' }, take: 100 }); }
  async starOfWeek(actor: Actor, studentId: string) {
    const { student } = await this.child(actor, studentId); const e = student.enrollments[0]; if (!e) return null;
    const today = new Date(); const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    return this.prisma.starOfWeek.findFirst({ where: { studentId, classSectionId: e.classSectionId, weekStart: start }, include: { teacher: { include: { user: { select: { displayName: true } } } } } });
  }
  async weeklyReport(actor: Actor, studentId: string, requestedWeek?: string) {
    const { student } = await this.child(actor, studentId); const e = student.enrollments[0]; if (!e) return null;
    const anchor = requestedWeek ? new Date(`${requestedWeek}T00:00:00.000Z`) : new Date();
    const start = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), anchor.getUTCDate())); start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    const report = await this.prisma.weeklyReport.findUnique({ where: { enrollmentId_weekStart: { enrollmentId: e.id, weekStart: start } } });
    if (!report?.approvedAt) return { weekStart: start, teacherSummary: null, teacherMetrics: null };
    return { weekStart: report.weekStart, weekEnd: report.weekEnd, teacherSummary: report.summary, teacherMetrics: report.metrics };
  }
  async fees(actor: Actor, studentId: string) {
    await this.child(actor, studentId); const parentId = this.parentId(actor);
    const [charges, payments] = await Promise.all([
      this.prisma.studentCharge.findMany({ where: { studentId }, include: { feeType: true, allocations: { where: { payment: { parentId } }, include: { payment: true } } }, orderBy: { dueAt: 'desc' } }),
      this.prisma.payment.findMany({ where: { parentId, allocations: { some: { charge: { studentId } } } }, include: { allocations: { where: { charge: { studentId } }, include: { charge: { include: { feeType: true } } } } }, orderBy: { paidAt: 'desc' } }),
    ]);
    return { charges, payments };
  }
  async notifications(actor: Actor) { return this.prisma.notification.findMany({ where: { userId: actor.id }, orderBy: { createdAt: 'desc' }, take: 100 }); }
  async markNotificationRead(actor: Actor, id: string) {
    const result = await this.prisma.notification.updateMany({ where: { id, userId: actor.id }, data: { readAt: new Date() } });
    if (!result.count) throw new NotFoundException('Notification not found.'); return { ok: true };
  }
  async conversations(actor: Actor) {
    const parentId = this.parentId(actor);
    return this.prisma.conversation.findMany({ where: { parentId }, include: { student: { select: { id: true, firstName: true, lastName: true } }, teacher: { include: { user: { select: { displayName: true } } } }, messages: { orderBy: { createdAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' } });
  }
  async startConversation(actor: Actor, studentId: string, teacherId: string, message: string) {
    const parentId = this.parentId(actor); const { student } = await this.child(actor, studentId); const e = student.enrollments[0];
    if (!e) throw new ForbiddenException('A current class enrollment is required to contact a teacher.');
    const link = await this.prisma.teachingAssignment.findFirst({ where: { classSectionId: e.classSectionId, academicYearId: e.academicYearId, teacherId } });
    const teacher = await this.prisma.teacher.findUnique({ where: { id: teacherId }, include: { user: true } });
    if (!link || !teacher) throw new ForbiddenException('That teacher is not assigned to your child’s class.');
    return this.prisma.conversation.create({ data: {
      studentId, classSectionId: e.classSectionId, parentId, teacherId,
      participants: { create: [{ userId: actor.id }, { userId: teacher.userId }] },
      messages: { create: { senderId: actor.id, body: message } },
    }, include: { messages: true } });
  }
  async messages(actor: Actor, conversationId: string) {
    const participant = await this.prisma.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId, userId: actor.id } } });
    if (!participant) throw new NotFoundException('Conversation not found.');
    return this.prisma.message.findMany({ where: { conversationId }, orderBy: { createdAt: 'asc' }, include: { sender: { select: { id: true, displayName: true, role: true } } } });
  }
  async sendMessage(actor: Actor, conversationId: string, body: string) {
    const participant = await this.prisma.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId, userId: actor.id } } });
    if (!participant) throw new NotFoundException('Conversation not found.');
    return this.prisma.message.create({ data: { conversationId, senderId: actor.id, body } });
  }
}
