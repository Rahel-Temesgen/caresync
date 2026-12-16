import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { StreamableFile } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../database/prisma.module';
import type { Actor } from '../middleware/auth';
import { SchoolAiService } from './school-ai.service';
import { createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import { basename, extname, resolve } from 'node:path';

const materialDirectory = resolve(process.cwd(), 'uploads', 'learning-materials');
const materialTypes: Record<string, string> = {
  '.pdf': 'application/pdf', '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ppt': 'application/vnd.ms-powerpoint', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.xls': 'application/vnd.ms-excel', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

function schoolDateString(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

@Injectable()
export class StudentService {
  constructor(private readonly prisma: PrismaService) {}

  private async context(actor: Actor) {
    if (!actor.studentId) throw new ForbiddenException('This account has no student profile.');
    const student = await this.prisma.student.findUnique({
      where: { id: actor.studentId },
      include: {
        school: true,
        enrollments: { where: { endDate: null }, orderBy: { startDate: 'desc' }, take: 1, include: { classSection: true, academicYear: true, term: true } },
        parentLinks: { where: { canAccessRecords: true }, include: { parent: { include: { user: { select: { displayName: true } } } } } },
      },
    });
    if (!student || !student.isActive) throw new NotFoundException('Student profile not found.');
    return student;
  }

  async me(actor: Actor) {
    const student = await this.context(actor);
    const enrollment = student.enrollments[0];
    return {
      id: student.id, studentNumber: student.studentNumber,
      firstName: student.firstName, lastName: student.lastName,
      preferredName: student.preferredName, school: { id: student.school.id, name: student.school.name },
      enrollment: enrollment ? {
        id: enrollment.id, classId: enrollment.classSection.id, className: enrollment.classSection.name,
        academicYearId: enrollment.academicYear.id, academicYear: enrollment.academicYear.name,
        termId: enrollment.term?.id, term: enrollment.term?.name,
      } : null,
      guardians: student.parentLinks.map(({ parent }) => ({ name: parent.user.displayName })),
    };
  }

  async askAssistant(actor: Actor, question: string, ai: SchoolAiService) {
    const student = await this.context(actor);
    const enrollment = student.enrollments[0];
    if (!enrollment) throw new NotFoundException('A current class enrollment is required to use lesson materials.');
    const materials = await this.prisma.learningMaterial.findMany({
      where: { teachingAssignment: { classSectionId: enrollment.classSectionId, academicYearId: enrollment.academicYearId } },
      select: { id: true, title: true, description: true, contentText: true, subject: { select: { name: true } } },
      orderBy: { publishedAt: 'desc' }, take: 8,
    });
    const safeMaterials = materials.map((item) => ({ subject: item.subject.name, title: item.title, description: item.description, lessonText: item.contentText?.slice(0, 1800) }));
    const text = await ai.generate(actor.id, 'student-learning-assistant', 'You are a patient school learning helper. Use only the supplied lesson materials. If they do not answer the question, say so and suggest asking the student’s teacher. Explain in age-appropriate language, show steps for learning questions, and do not request personal information.', JSON.stringify({ question: question.trim(), lessonMaterials: safeMaterials }), materials.map((item) => item.id));
    return { answer: text.text };
  }

  async dashboard(actor: Actor, requestedDate?: string) {
    const student = await this.context(actor);
    const enrollment = student.enrollments[0];
    if (!enrollment) return { student: { id: student.id, firstName: student.firstName, lastName: student.lastName }, attendanceSummary: null, academicProgress: null, todayTimetable: [], upcomingActivities: [], recentAnnouncements: [], unreadNotificationCount: 0 };
    const today = new Date();
    const dateText = requestedDate || schoolDateString(today, student.school.timezone);
    const todayDate = new Date(`${dateText}T00:00:00.000Z`);
    const weekday = todayDate.getUTCDay();
    const [att, grades, timetable, assignments, announcements, unreadNotificationCount] = await Promise.all([
      this.prisma.attendance.findMany({ where: { enrollmentId: enrollment.id }, select: { status: true } }),
      this.prisma.grade.findMany({ where: { enrollmentId: enrollment.id }, select: { score: true, assessment: { select: { maxScore: true } } } }),
      this.prisma.timetableEntry.findMany({ where: { classSectionId: enrollment.classSectionId, dayOfWeek: weekday }, include: { teachingAssignment: { include: { subject: true } }, teacher: { include: { user: { select: { displayName: true } } } } }, orderBy: { startsAt: 'asc' } }),
      this.prisma.assignment.findMany({ where: { classSectionId: enrollment.classSectionId, isPublished: true, OR: [{ dueAt: null }, { dueAt: { gte: today } }] }, include: { teachingAssignment: { include: { subject: true } }, submissions: { where: { studentId: student.id }, select: { status: true } } }, orderBy: { dueAt: 'asc' }, take: 5 }),
      this.prisma.announcement.findMany({ where: { schoolId: student.schoolId, publishedAt: { lte: today }, OR: [{ expiresAt: null }, { expiresAt: { gte: today } }], AND: [{ OR: [{ audience: 'SCHOOL' }, { audience: 'CLASS', classSectionId: enrollment.classSectionId }, { audience: 'ROLE', audienceRole: Role.STUDENT }] }] }, orderBy: { publishedAt: 'desc' }, take: 4 }),
      this.prisma.notification.count({ where: { userId: actor.id, readAt: null } }),
    ]);
    const percent = att.length ? Math.round(att.filter((x) => ['PRESENT', 'LATE'].includes(x.status)).length * 100 / att.length) : null;
    const progress = grades.length ? Math.round(grades.reduce((sum, x) => sum + Number(x.score) / Number(x.assessment.maxScore) * 100, 0) / grades.length) : null;
    return {
      student: { id: student.id, firstName: student.firstName, lastName: student.lastName },
      attendanceSummary: { percent, recordedDays: att.length }, academicProgress: { averagePercent: progress, gradedItems: grades.length },
      todayTimetable: timetable.map((t) => ({ id: t.id, startsAt: t.startsAt, endsAt: t.endsAt, room: t.room, subject: t.teachingAssignment.subject.name, teacher: t.teacher.user.displayName })),
      upcomingActivities: assignments.map((a) => ({ id: a.id, title: a.title, type: a.type, dueAt: a.dueAt, subject: a.teachingAssignment.subject.name, submissionStatus: a.submissions[0]?.status ?? 'NOT_SUBMITTED' })),
      recentAnnouncements: announcements,
      unreadNotificationCount,
    };
  }

  async attendance(actor: Actor, from?: string, to?: string) {
    const s = await this.context(actor);
    const where: any = { studentId: s.id };
    if (from || to) where.date = { ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}), ...(to ? { lte: new Date(`${to}T00:00:00.000Z`) } : {}) };
    return this.prisma.attendance.findMany({ where, orderBy: { date: 'desc' }, select: { id: true, date: true, status: true, arrivalAt: true } });
  }

  async assignments(actor: Actor) {
    const s = await this.context(actor); const e = s.enrollments[0]; if (!e) return [];
    return this.prisma.assignment.findMany({ where: { classSectionId: e.classSectionId, isPublished: true }, include: { teachingAssignment: { include: { subject: true } }, submissions: { where: { studentId: s.id }, select: { status: true, submittedAt: true, feedback: true } } }, orderBy: { dueAt: 'asc' } });
  }

  async materials(actor: Actor) {
    const s = await this.context(actor); const e = s.enrollments[0]; if (!e) return [];
    return this.prisma.learningMaterial.findMany({
      where: { teachingAssignment: { classSectionId: e.classSectionId, academicYearId: e.academicYearId } },
      include: { subject: { select: { id: true, name: true, code: true } }, teachingAssignment: { include: { academicYear: { select: { id: true, name: true } }, teacher: { include: { user: { select: { displayName: true } } } } } } },
      orderBy: { publishedAt: 'desc' },
    });
  }

  async downloadMaterial(actor: Actor, id: string, fileName: string) {
    const s = await this.context(actor); const e = s.enrollments[0];
    if (!e) throw new NotFoundException('A current class enrollment is required to access learning materials.');
    const material = await this.prisma.learningMaterial.findFirst({
      where: { id, teachingAssignment: { classSectionId: e.classSectionId, academicYearId: e.academicYearId } },
      select: { id: true, title: true, fileUrl: true },
    });
    const storedName = material?.fileUrl?.split('/').pop();
    if (!material || !storedName || basename(fileName) !== fileName || fileName !== storedName || !fileName.startsWith(`${id}.`)) {
      throw new NotFoundException('Learning file not found for your current class.');
    }
    const extension = extname(fileName).toLowerCase();
    const contentType = materialTypes[extension];
    if (!contentType) throw new NotFoundException('Learning file not found.');
    const storagePath = resolve(materialDirectory, fileName);
    try { await access(storagePath); } catch { throw new NotFoundException('Learning file is no longer available.'); }
    const safeTitle = material.title.replace(/[\\/:*?"<>|\r\n]/g, ' ').trim() || 'learning-material';
    const dispositionName = encodeURIComponent(`${safeTitle}${extension}`);
    return new StreamableFile(createReadStream(storagePath), { type: contentType, disposition: `attachment; filename*=UTF-8''${dispositionName}` });
  }

  async timetable(actor: Actor, date?: string) {
    const s = await this.context(actor); const e = s.enrollments[0]; if (!e) return [];
    const day = date ? new Date(`${date}T00:00:00.000Z`).getUTCDay() : undefined;
    return this.prisma.timetableEntry.findMany({ where: { classSectionId: e.classSectionId, ...(day === undefined ? {} : { dayOfWeek: day }) }, include: { teachingAssignment: { include: { subject: true } }, teacher: { include: { user: { select: { displayName: true } } } } }, orderBy: [{ dayOfWeek: 'asc' }, { startsAt: 'asc' }] });
  }

  async announcements(actor: Actor) {
    const s = await this.context(actor); const e = s.enrollments[0]; const now = new Date();
    return this.prisma.announcement.findMany({ where: { schoolId: s.schoolId, publishedAt: { lte: now }, AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] }, { OR: [{ audience: 'SCHOOL' }, ...(e ? [{ audience: 'CLASS' as const, classSectionId: e.classSectionId }] : []), { audience: 'ROLE', audienceRole: Role.STUDENT }] }] }, orderBy: { publishedAt: 'desc' } });
  }

  async progress(actor: Actor) {
    const s = await this.context(actor); const e = s.enrollments[0]; if (!e) return { grades: [], skills: [] };
    const [grades, skills] = await Promise.all([
      this.prisma.grade.findMany({ where: { enrollmentId: e.id }, include: { subject: { select: { id: true, name: true } }, assessment: { select: { title: true, maxScore: true, assessedAt: true } } }, orderBy: { createdAt: 'desc' } }),
      this.prisma.skillAssessment.findMany({ where: { enrollmentId: e.id }, orderBy: { assessedAt: 'desc' } }),
    ]);
    return { grades, skills };
  }

  async notifications(actor: Actor) { return this.prisma.notification.findMany({ where: { userId: actor.id }, orderBy: { createdAt: 'desc' }, take: 100 }); }

  async starOfWeek(actor: Actor) {
    const s = await this.context(actor); const e = s.enrollments[0]; if (!e) return null;
    const today = new Date(); const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    return this.prisma.starOfWeek.findUnique({ where: { classSectionId_weekStart: { classSectionId: e.classSectionId, weekStart: start } }, include: { student: { select: { id: true, firstName: true, lastName: true } }, teacher: { include: { user: { select: { displayName: true } } } } } });
  }

  async markNotificationRead(actor: Actor, id: string) {
    const result = await this.prisma.notification.updateMany({ where: { id, userId: actor.id }, data: { readAt: new Date() } });
    if (!result.count) throw new NotFoundException('Notification not found.');
    return { ok: true };
  }

  async weeklyReport(actor: Actor, week?: string) {
    const s = await this.context(actor); const e = s.enrollments[0]; if (!e) return null;
    const anchor = week ? new Date(`${week}T00:00:00.000Z`) : new Date();
    const start = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), anchor.getUTCDate()));
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    const end = new Date(start); end.setUTCDate(end.getUTCDate() + 6);
    const [attendance, grades, skills, assignments] = await Promise.all([
      this.prisma.attendance.findMany({ where: { enrollmentId: e.id, date: { gte: start, lte: end } } }),
      this.prisma.grade.findMany({ where: { enrollmentId: e.id, createdAt: { gte: start, lte: new Date(end.getTime() + 86400000) } }, include: { assessment: { select: { maxScore: true } }, subject: { select: { name: true } } } }),
      this.prisma.skillAssessment.findMany({ where: { enrollmentId: e.id, assessedAt: { gte: start, lte: new Date(end.getTime() + 86400000) } } }),
      this.prisma.assignmentSubmission.findMany({ where: { enrollmentId: e.id, submittedAt: { gte: start, lte: new Date(end.getTime() + 86400000) } }, include: { assignment: { select: { title: true } } } }),
    ]);
    const teacherReport = await this.prisma.weeklyReport.findUnique({ where: { enrollmentId_weekStart: { enrollmentId: e.id, weekStart: start } } });
    return { weekStart: start, weekEnd: end, student: { id: s.id, name: `${s.firstName} ${s.lastName}` }, teacherSummary: teacherReport?.approvedAt ? teacherReport.summary : null, teacherMetrics: teacherReport?.approvedAt ? teacherReport.metrics : null, sources: { attendance: attendance.map((x) => ({ date: x.date, status: x.status })), grades: grades.map((x) => ({ subject: x.subject.name, score: Number(x.score), maxScore: Number(x.assessment.maxScore) })), skills: skills.map((x) => ({ skill: x.skill, scorePercent: Number(x.scorePercent), level: x.level })), submissions: assignments.map((x) => ({ assignment: x.assignment.title, status: x.status })) } };
  }
}
