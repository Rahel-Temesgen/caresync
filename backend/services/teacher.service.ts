import { BadRequestException, ForbiddenException, Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { PrismaService } from '../database/prisma.module';
import type { Actor } from '../middleware/auth';
import { SchoolAiService } from './school-ai.service';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { access, mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';

const materialDirectory = resolve(process.cwd(), 'uploads', 'learning-materials');
const materialTypes: Record<string, string> = {
  '.pdf': 'application/pdf', '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ppt': 'application/vnd.ms-powerpoint', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.xls': 'application/vnd.ms-excel', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm',
};
type MaterialUpload = { originalname: string; mimetype: string; buffer: Buffer; size: number };

@Injectable()
export class TeacherService {
  constructor(private readonly prisma: PrismaService) {}
  private teacherId(a: Actor) { if (!a.teacherId) throw new ForbiddenException('This account has no teacher profile.'); return a.teacherId; }
  private async ownLink(actor: Actor, id: string) {
    const link = await this.prisma.teachingAssignment.findFirst({ where: { id, teacherId: this.teacherId(actor) } });
    if (!link) throw new NotFoundException('Class and subject assignment not found.'); return link;
  }
  async classes(a: Actor) {
    const teacherId = this.teacherId(a);
    return this.prisma.teachingAssignment.findMany({ where: { teacherId }, distinct: ['classSectionId'], include: { classSection: true, academicYear: true }, orderBy: { classSection: { gradeLevel: 'asc' } } });
  }
  async teachingAssignments(a: Actor) {
    return this.prisma.teachingAssignment.findMany({ where: { teacherId: this.teacherId(a) }, include: { classSection: true, subject: true, academicYear: true, term: true }, orderBy: [{ classSection: { gradeLevel: 'asc' } }, { subject: { name: 'asc' } }] });
  }
  async students(a: Actor, classId: string) {
    const teacherId = this.teacherId(a);
    const allowed = await this.prisma.teachingAssignment.findFirst({ where: { teacherId, classSectionId: classId } });
    if (!allowed) throw new NotFoundException('Class not found.');
    return this.prisma.enrollment.findMany({ where: { classSectionId: classId, endDate: null }, include: { student: { select: { id: true, studentNumber: true, firstName: true, lastName: true, isActive: true } } }, orderBy: { student: { lastName: 'asc' } } });
  }
  async timetable(a: Actor) {
    return this.prisma.timetableEntry.findMany({ where: { teacherId: this.teacherId(a) }, include: { classSection: true, teachingAssignment: { include: { subject: true } } }, orderBy: [{ dayOfWeek: 'asc' }, { startsAt: 'asc' }] });
  }
  async teacherAttendance(actor: Actor, date?: string) {
    const teacherId = this.teacherId(actor);
    const target = date ? new Date(`${date}T00:00:00.000Z`) : new Date();
    const day = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate()));
    if (!Number.isFinite(day.getTime())) throw new ForbiddenException('Use a valid date in YYYY-MM-DD format.');
    return this.prisma.teacherAttendance.findUnique({ where: { teacherId_date: { teacherId, date: day } } });
  }
  async setTeacherAttendance(actor: Actor, date: string, status: 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED', note?: string) {
    const teacherId = this.teacherId(actor);
    const target = new Date(`${date}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(target.getTime())) throw new ForbiddenException('Use a valid date in YYYY-MM-DD format.');
    const day = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate()));
    return this.prisma.teacherAttendance.upsert({ where: { teacherId_date: { teacherId, date: day } }, create: { teacherId, date: day, status, note }, update: { status, note } });
  }
  async activities(actor: Actor) {
    const teacherId = this.teacherId(actor);
    return this.prisma.studentActivity.findMany({ where: { student: { isActive: true, enrollments: { some: { endDate: null, classSection: { teachingLinks: { some: { teacherId } } } } } } }, include: { student: { select: { id: true, firstName: true, lastName: true, studentNumber: true } } }, orderBy: { occurredAt: 'desc' }, take: 250 });
  }
  async createActivity(actor: Actor, input: { studentId: string; title: string; category: string; occurredAt: string; note?: string }) {
    const teacherId = this.teacherId(actor);
    const enrollment = await this.prisma.enrollment.findFirst({ where: { studentId: input.studentId, endDate: null, classSection: { teachingLinks: { some: { teacherId } } } } });
    if (!enrollment) throw new NotFoundException('Student is not in one of your assigned classes.');
    return this.prisma.studentActivity.create({ data: { studentId: input.studentId, recordedById: actor.id, title: input.title, category: input.category, occurredAt: new Date(`${input.occurredAt}T00:00:00.000Z`), note: input.note } });
  }
  async assignments(a: Actor) { return this.prisma.assignment.findMany({ where: { createdByTeacherId: this.teacherId(a) }, include: { classSection: true, teachingAssignment: { include: { subject: true } } }, orderBy: { assignedAt: 'desc' } }); }
  async createAssignment(a: Actor, input: { teachingAssignmentId: string; title: string; instructions: string; type: 'HOMEWORK' | 'CLASSWORK' | 'PROJECT'; dueAt?: string }) {
    const teacherId = this.teacherId(a); const link = await this.ownLink(a, input.teachingAssignmentId);
    return this.prisma.assignment.create({ data: { title: input.title, instructions: input.instructions, type: input.type, dueAt: input.dueAt ? new Date(input.dueAt) : null, teachingAssignmentId: link.id, classSectionId: link.classSectionId, createdByTeacherId: teacherId } });
  }
  async materials(a: Actor) { return this.prisma.learningMaterial.findMany({ where: { uploadedByTeacherId: this.teacherId(a) }, include: { subject: true, teachingAssignment: { include: { classSection: true } } }, orderBy: { publishedAt: 'desc' } }); }
  async createMaterial(a: Actor, input: { teachingAssignmentId: string; title: string; description?: string; type: 'DOCUMENT' | 'VIDEO' | 'LINK' | 'WORKSHEET' }, file: MaterialUpload) {
    const extension = extname(file.originalname).toLowerCase();
    const contentType = materialTypes[extension];
    if (!contentType) throw new BadRequestException('Use a PDF, Office document, text file, image, or MP4/WebM video.');
    if (file.size > 25 * 1024 * 1024) throw new BadRequestException('Learning files must be 25 MB or smaller.');
    const teacherId = this.teacherId(a); const link = await this.ownLink(a, input.teachingAssignmentId);
    const id = randomUUID();
    const storedName = `${id}${extension}`;
    await mkdir(materialDirectory, { recursive: true });
    const storagePath = resolve(materialDirectory, storedName);
    await writeFile(storagePath, file.buffer, { flag: 'wx' });
    try {
      return await this.prisma.learningMaterial.create({ data: {
        id, title: input.title, description: input.description, type: input.type,
        fileUrl: `/student/me/materials/${id}/download/${storedName}`,
        subjectId: link.subjectId, teachingAssignmentId: link.id, uploadedByTeacherId: teacherId,
      }, include: {
        subject: true,
        teachingAssignment: {
          include: {
            classSection: true,
            academicYear: true,
            teacher: { include: { user: { select: { displayName: true } } } },
          },
        },
      } });
    } catch (error) {
      await unlink(storagePath).catch(() => undefined);
      throw error;
    }
  }
  async attendance(a: Actor, classId: string, date?: string) {
    const teacherId = this.teacherId(a);
    const allowed = await this.prisma.teachingAssignment.findFirst({ where: { teacherId, classSectionId: classId } }); if (!allowed) throw new NotFoundException('Class not found.');
    const day = date ? new Date(`${date}T00:00:00.000Z`) : new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));
    const start = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
    return this.prisma.attendance.findMany({ where: { enrollment: { classSectionId: classId, endDate: null }, date: start }, include: { student: { select: { id: true, firstName: true, lastName: true, studentNumber: true } } }, orderBy: { student: { lastName: 'asc' } } });
  }
  async attendanceCalendar(a: Actor, classId: string, from: string, to: string) {
    const teacherId = this.teacherId(a);
    const allowed = await this.prisma.teachingAssignment.findFirst({ where: { teacherId, classSectionId: classId } });
    if (!allowed) throw new NotFoundException('Class not found.');
    const start = new Date(`${from}T00:00:00.000Z`); const end = new Date(`${to}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end < start) {
      throw new ForbiddenException('Use a valid attendance date range.');
    }
    return this.prisma.attendance.findMany({
      where: { enrollment: { classSectionId: classId }, date: { gte: start, lte: end } },
      select: { date: true, status: true, studentId: true }, orderBy: { date: 'asc' },
    });
  }
  async saveAttendance(a: Actor, classId: string, date: string, items: { studentId: string; status: 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED'; note?: string }[]) {
    const teacherId = this.teacherId(a);
    const allowed = await this.prisma.teachingAssignment.findFirst({ where: { teacherId, classSectionId: classId } }); if (!allowed) throw new NotFoundException('Class not found.');
    const day = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(day.getTime())) throw new ForbiddenException('Use a valid date in YYYY-MM-DD format.');
    const normalized = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
    const ids = [...new Set(items.map((x) => x.studentId))];
    const enrollments = await this.prisma.enrollment.findMany({ where: { classSectionId: classId, endDate: null, studentId: { in: ids } }, select: { id: true, studentId: true } });
    if (enrollments.length !== ids.length) throw new ForbiddenException('One or more students are not enrolled in this class.');
    const byStudent = new Map(enrollments.map((e) => [e.studentId, e.id]));
    return this.prisma.$transaction(items.map((item) => this.prisma.attendance.upsert({
      where: { enrollmentId_date: { enrollmentId: byStudent.get(item.studentId)!, date: normalized } },
      create: { studentId: item.studentId, enrollmentId: byStudent.get(item.studentId)!, recordedById: a.id, date: normalized, status: item.status, note: item.note },
      update: { status: item.status, note: item.note, recordedById: a.id },
    })));
  }
  async assessments(a: Actor) { return this.prisma.assessment.findMany({ where: { createdByTeacherId: this.teacherId(a) }, include: { subject: true, term: true, teachingAssignment: { include: { classSection: true } }, grades: true }, orderBy: { assessedAt: 'desc' } }); }
  async createAssessment(a: Actor, input: { teachingAssignmentId: string; termId: string; title: string; type: 'QUIZ' | 'TEST' | 'PROJECT' | 'ORAL'; maxScore: number; assessedAt: string }) {
    const teacherId = this.teacherId(a); const link = await this.ownLink(a, input.teachingAssignmentId);
    const term = await this.prisma.term.findFirst({ where: { id: input.termId, academicYearId: link.academicYearId } }); if (!term) throw new ForbiddenException('Select a term in the assigned academic year.');
    return this.prisma.assessment.create({ data: { title: input.title, type: input.type, teachingAssignmentId: link.id, subjectId: link.subjectId, termId: term.id, createdByTeacherId: teacherId, maxScore: input.maxScore, assessedAt: new Date(input.assessedAt) } });
  }
  async saveGrade(a: Actor, assessmentId: string, studentId: string, score: number, comment?: string) {
    const teacherId = this.teacherId(a);
    const assessment = await this.prisma.assessment.findFirst({ where: { id: assessmentId, createdByTeacherId: teacherId }, include: { teachingAssignment: true } }); if (!assessment) throw new NotFoundException('Assessment not found.');
    if (score < 0 || score > Number(assessment.maxScore)) throw new ForbiddenException('Score must be within the assessment maximum.');
    const enrollment = await this.prisma.enrollment.findFirst({ where: { studentId, classSectionId: assessment.teachingAssignment.classSectionId, academicYearId: assessment.teachingAssignment.academicYearId, endDate: null } }); if (!enrollment) throw new NotFoundException('Student is not enrolled in this class.');
    return this.prisma.grade.upsert({ where: { assessmentId_studentId: { assessmentId, studentId } }, create: { assessmentId, studentId, enrollmentId: enrollment.id, subjectId: assessment.subjectId, score, comment }, update: { score, comment, enrollmentId: enrollment.id } });
  }
  async announcements(a: Actor) { return this.prisma.announcement.findMany({ where: { publishedById: a.id }, orderBy: { createdAt: 'desc' } }); }
  async createAnnouncement(a: Actor, input: { title: string; body: string; classSectionId: string }) {
    const teacherId = this.teacherId(a);
    const link = await this.prisma.teachingAssignment.findFirst({ where: { teacherId, classSectionId: input.classSectionId } }); if (!link) throw new NotFoundException('Class not found.');
    const teacher = await this.prisma.teacher.findUniqueOrThrow({ where: { id: teacherId }, select: { schoolId: true } });
    return this.prisma.announcement.create({ data: { schoolId: teacher.schoolId, title: input.title, body: input.body, audience: 'CLASS', classSectionId: input.classSectionId, publishedById: a.id, teacherId, publishedAt: new Date() } });
  }
  async createRecommendation(a: Actor, input: { studentId: string; title: string; details: string; dueAt?: string }) {
    const teacherId = this.teacherId(a); const enrollment = await this.prisma.enrollment.findFirst({ where: { studentId: input.studentId, endDate: null, classSection: { teachingLinks: { some: { teacherId } } } } });
    if (!enrollment) throw new NotFoundException('Student is not in one of your assigned classes.');
    return this.prisma.parentRecommendation.create({ data: { studentId: input.studentId, classSectionId: enrollment.classSectionId, teacherId, title: input.title, details: input.details, dueAt: input.dueAt ? new Date(input.dueAt) : null } });
  }
  async createSkillAssessment(a: Actor, input: { studentId: string; skill: 'READING' | 'WRITING' | 'LISTENING' | 'SPEAKING'; scorePercent: number; level: string; feedback?: string; assessedAt: string }) {
    const teacherId = this.teacherId(a);
    const enrollment = await this.prisma.enrollment.findFirst({ where: { studentId: input.studentId, endDate: null, classSection: { teachingLinks: { some: { teacherId } } } } });
    if (!enrollment) throw new NotFoundException('Student is not in one of your assigned classes.');
    const assessedAt = new Date(input.assessedAt);
    return this.prisma.skillAssessment.upsert({ where: { enrollmentId_skill_assessedAt: { enrollmentId: enrollment.id, skill: input.skill, assessedAt } }, create: { studentId: input.studentId, enrollmentId: enrollment.id, teacherId, skill: input.skill, scorePercent: input.scorePercent, level: input.level, feedback: input.feedback, assessedAt }, update: { scorePercent: input.scorePercent, level: input.level, feedback: input.feedback } });
  }
  async behaviorReports(a: Actor, classId: string) {
    const teacherId = this.teacherId(a);
    const assigned = await this.prisma.teachingAssignment.findFirst({ where: { teacherId, classSectionId: classId } });
    if (!assigned) throw new NotFoundException('Class not found.');
    return this.prisma.behaviorReport.findMany({ where: { classSectionId: classId }, include: { student: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { recordedAt: 'desc' } });
  }
  async createBehaviorReport(a: Actor, input: { studentId: string; severity: 'POSITIVE' | 'NEUTRAL' | 'NEEDS_SUPPORT'; title: string; details: string; parentVisible: boolean }) {
    const teacherId = this.teacherId(a);
    const enrollment = await this.prisma.enrollment.findFirst({ where: { studentId: input.studentId, endDate: null, classSection: { teachingLinks: { some: { teacherId } } } } });
    if (!enrollment) throw new NotFoundException('Student is not in one of your assigned classes.');
    return this.prisma.behaviorReport.create({ data: { studentId: input.studentId, classSectionId: enrollment.classSectionId, teacherId, severity: input.severity, title: input.title, details: input.details, parentVisible: input.parentVisible } });
  }
  async createWeeklyReport(a: Actor, input: { studentId: string; weekStart: string; summary: string }) {
    const teacherId = this.teacherId(a);
    const enrollment = await this.prisma.enrollment.findFirst({ where: { studentId: input.studentId, endDate: null, classSection: { teachingLinks: { some: { teacherId } } } } });
    if (!enrollment) throw new NotFoundException('Student is not in one of your assigned classes.');
    const start = new Date(`${input.weekStart}T00:00:00.000Z`); const end = new Date(start); end.setUTCDate(end.getUTCDate() + 6);
    const [attendance, grades, skills, submissions] = await Promise.all([
      this.prisma.attendance.findMany({ where: { enrollmentId: enrollment.id, date: { gte: start, lte: end } } }),
      this.prisma.grade.findMany({ where: { enrollmentId: enrollment.id, createdAt: { gte: start, lte: new Date(end.getTime() + 86400000) } }, include: { assessment: { select: { maxScore: true } } } }),
      this.prisma.skillAssessment.findMany({ where: { enrollmentId: enrollment.id, assessedAt: { gte: start, lte: new Date(end.getTime() + 86400000) } } }),
      this.prisma.assignmentSubmission.findMany({ where: { enrollmentId: enrollment.id, submittedAt: { gte: start, lte: new Date(end.getTime() + 86400000) } } }),
    ]);
    const metrics = { attendanceRecorded: attendance.length, presentDays: attendance.filter((x) => x.status === 'PRESENT' || x.status === 'LATE').length, gradeResults: grades.length, averagePercent: grades.length ? Math.round(grades.reduce((sum, x) => sum + Number(x.score) / Number(x.assessment.maxScore) * 100, 0) / grades.length) : null, skillAssessments: skills.length, submissions: submissions.length };
    return this.prisma.weeklyReport.upsert({ where: { enrollmentId_weekStart: { enrollmentId: enrollment.id, weekStart: start } }, create: { studentId: input.studentId, enrollmentId: enrollment.id, teacherId, weekStart: start, weekEnd: end, summary: input.summary, metrics, approvedAt: new Date() }, update: { teacherId, weekEnd: end, summary: input.summary, metrics, approvedAt: new Date() } });
  }
  async conversations(a: Actor) { return this.prisma.conversation.findMany({ where: { teacherId: this.teacherId(a) }, include: { student: { select: { id: true, firstName: true, lastName: true } }, parent: { include: { user: { select: { displayName: true } } } }, messages: { orderBy: { createdAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' } }); }
  async messages(a: Actor, conversationId: string) {
    const participant = await this.prisma.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId, userId: a.id } } }); if (!participant) throw new NotFoundException('Conversation not found.');
    return this.prisma.message.findMany({ where: { conversationId }, orderBy: { createdAt: 'asc' }, include: { sender: { select: { id: true, displayName: true, role: true } } } });
  }
  async sendMessage(a: Actor, conversationId: string, body: string) {
    const participant = await this.prisma.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId, userId: a.id } } }); if (!participant) throw new NotFoundException('Conversation not found.');
    return this.prisma.message.create({ data: { conversationId, senderId: a.id, body } });
  }
  async report(a: Actor) {
    const teacherId = this.teacherId(a);
    const classes = await this.prisma.teachingAssignment.findMany({ where: { teacherId }, select: { classSectionId: true }, distinct: ['classSectionId'] });
    const ids = classes.map((x) => x.classSectionId);
    const enrollments = await this.prisma.enrollment.findMany({ where: { classSectionId: { in: ids }, endDate: null }, include: { classSection: true, student: { select: { id: true, firstName: true, lastName: true } }, attendance: true, grades: { include: { assessment: { select: { maxScore: true } } } } } });
    return enrollments.map((e) => ({ student: e.student, class: e.classSection.name, attendanceRecorded: e.attendance.length, presentDays: e.attendance.filter((x) => x.status === 'PRESENT' || x.status === 'LATE').length, averageGradePercent: e.grades.length ? Math.round(e.grades.reduce((sum, g) => sum + Number(g.score) / Number(g.assessment.maxScore) * 100, 0) / e.grades.length) : null }));
  }

  async generateProgressFeedback(actor: Actor, studentId: string, focus: string | undefined, ai: SchoolAiService) {
    const teacherId = this.teacherId(actor);
    const enrollment = await this.prisma.enrollment.findFirst({ where: { studentId, endDate: null, classSection: { teachingLinks: { some: { teacherId } } } }, select: { id: true, classSection: { select: { name: true } } } });
    if (!enrollment) throw new NotFoundException('Student is not in one of your assigned classes.');
    const [attendance, grades, skills, submissions] = await Promise.all([
      this.prisma.attendance.findMany({ where: { enrollmentId: enrollment.id }, select: { id: true, status: true }, orderBy: { date: 'desc' }, take: 30 }),
      this.prisma.grade.findMany({ where: { enrollmentId: enrollment.id }, include: { subject: { select: { name: true } }, assessment: { select: { title: true, maxScore: true } } }, orderBy: { createdAt: 'desc' }, take: 20 }),
      this.prisma.skillAssessment.findMany({ where: { enrollmentId: enrollment.id }, select: { id: true, skill: true, scorePercent: true, level: true, feedback: true, assessedAt: true }, orderBy: { assessedAt: 'desc' }, take: 16 }),
      this.prisma.assignmentSubmission.findMany({ where: { enrollmentId: enrollment.id }, include: { assignment: { select: { title: true, type: true, dueAt: true } } }, orderBy: { submittedAt: 'desc' }, take: 20 }),
    ]);
    const records = {
      className: enrollment.classSection.name,
      attendance: attendance.reduce<Record<string, number>>((counts, record) => ({ ...counts, [record.status]: (counts[record.status] ?? 0) + 1 }), {}),
      grades: grades.map((item) => ({ subject: item.subject.name, assessment: item.assessment.title, scorePercent: Math.round(Number(item.score) / Number(item.assessment.maxScore) * 100) })),
      skillAssessments: skills.map(({ skill, scorePercent, level, feedback }) => ({ skill, scorePercent: Number(scorePercent), level, teacherNote: feedback })),
      assignmentSubmissions: submissions.map((item) => ({ assignment: item.assignment.title, kind: item.assignment.type, status: item.status })),
    };
    const prompt = `Draft concise, supportive, evidence-based feedback for a teacher to review. Identify patterns and practical next steps, and distinguish recorded facts from suggestions. Do not diagnose, invent facts, mention personal identifiers, or make decisions about a student. ${focus?.trim() ? `Teacher focus: ${focus.trim()}` : ''}`;
    return ai.generate(actor.id, 'teacher-progress-feedback', prompt, JSON.stringify(records), [...attendance.map((x) => x.id), ...grades.map((x) => x.id), ...skills.map((x) => x.id), ...submissions.map((x) => x.id)]);
  }
}
