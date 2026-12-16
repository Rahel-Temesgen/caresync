import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.module';
import type { Actor } from '../middleware/auth';
import * as argon2 from 'argon2';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}
  private async schoolId() { const school = await this.prisma.school.findFirst({ orderBy: { createdAt: 'asc' } }); if (!school) throw new NotFoundException('Create the school record first.'); return school.id; }
  private audit(actor: Actor, action: string, type: string, id?: string, metadata?: object) {
    return this.prisma.auditLog.create({ data: { actorId: actor.id, action, entityType: type, entityId: id, metadata } });
  }
  async students(search?: string) {
    const schoolId = await this.schoolId();
    return this.prisma.student.findMany({ where: { schoolId, isActive: true, ...(search ? { OR: [{ firstName: { contains: search } }, { lastName: { contains: search } }, { studentNumber: { contains: search } }] } : {}) }, include: { user: { select: { id: true, email: true, isActive: true } }, enrollments: { where: { endDate: null }, include: { classSection: true, academicYear: true } } }, orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }], take: 250 });
  }
  async createStudent(a: Actor, x: { studentNumber: string; firstName: string; lastName: string; preferredName?: string; profileNote?: string; dateOfBirth?: string; classSectionId?: string; academicYearId?: string; email?: string; password?: string }) {
    const schoolId = await this.schoolId();
    if ((x.email && !x.password) || (!x.email && x.password)) throw new ForbiddenException('Enter both an email and password to create a student login.');
    let enrollment: { classSectionId: string; academicYearId: string; startDate: Date } | undefined;
    if (x.classSectionId || x.academicYearId) {
      if (!x.classSectionId || !x.academicYearId) throw new ForbiddenException('Choose both a class and academic year to enroll the student.');
      const section = await this.prisma.classSection.findFirst({ where: { id: x.classSectionId, schoolId, isActive: true } });
      const year = await this.prisma.academicYear.findFirst({ where: { id: x.academicYearId, schoolId } });
      if (!section || !year) throw new NotFoundException('Class or academic year not found.');
      enrollment = { classSectionId: section.id, academicYearId: year.id, startDate: new Date() };
    }
    const student = await this.prisma.student.create({ data: {
      school: { connect: { id: schoolId } }, studentNumber: x.studentNumber, firstName: x.firstName, lastName: x.lastName,
      preferredName: x.preferredName, profileNote: x.profileNote, dateOfBirth: x.dateOfBirth ? new Date(x.dateOfBirth) : null,
      ...(x.email && x.password ? { user: { create: { email: x.email.trim().toLowerCase(), passwordHash: await argon2.hash(x.password), displayName: `${x.firstName} ${x.lastName}`, role: 'STUDENT' as const } } } : {}),
      ...(enrollment ? { enrollments: { create: {
        classSection: { connect: { id: enrollment.classSectionId } },
        academicYear: { connect: { id: enrollment.academicYearId } },
        startDate: enrollment.startDate,
      } } } : {}),
    } });
    await this.audit(a, 'student.create', 'student', student.id);
    return student;
  }
  async updateStudent(a: Actor, id: string, x: { firstName?: string; lastName?: string; preferredName?: string; profileNote?: string; dateOfBirth?: string; isActive?: boolean; studentNumber?: string; email?: string; password?: string }) {
    const old = await this.prisma.student.findFirst({ where: { id, schoolId: await this.schoolId() } }); if (!old) throw new NotFoundException('Student not found.');
    const { email, password, dateOfBirth, ...profile } = x;
    if ((email && !password && !old.userId) || (!email && password && !old.userId)) throw new ForbiddenException('Enter both an email and a password to create a student login.');
    if (!old.userId && email && password) await this.prisma.user.create({ data: { email: email.trim().toLowerCase(), passwordHash: await argon2.hash(password), displayName: `${profile.firstName ?? old.firstName} ${profile.lastName ?? old.lastName}`, role: 'STUDENT', student: { connect: { id } } } });
    const student = await this.prisma.student.update({ where: { id }, data: { ...profile, ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}) } });
    if (old.userId) await this.prisma.user.update({ where: { id: old.userId }, data: { ...(email ? { email: email.trim().toLowerCase() } : {}), ...(password ? { passwordHash: await argon2.hash(password) } : {}), ...(profile.firstName || profile.lastName ? { displayName: `${profile.firstName ?? old.firstName} ${profile.lastName ?? old.lastName}` } : {}) } });
    if (x.isActive !== undefined && old.userId) await this.prisma.user.update({ where: { id: old.userId }, data: { isActive: x.isActive } });
    if (x.isActive === false && old.userId) await this.prisma.session.updateMany({ where: { userId: old.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    await this.audit(a, 'student.update', 'student', student.id, { changed: Object.keys(x) }); return student;
  }
  async deleteStudent(a: Actor, id: string) { return this.updateStudent(a, id, { isActive: false }); }
  async enrollStudent(a: Actor, id: string, x: { classSectionId: string; academicYearId: string }) { const schoolId = await this.schoolId(); const [student, section, year] = await Promise.all([this.prisma.student.findFirst({ where: { id, schoolId, isActive: true } }), this.prisma.classSection.findFirst({ where: { id: x.classSectionId, schoolId, isActive: true } }), this.prisma.academicYear.findFirst({ where: { id: x.academicYearId, schoolId } })]); if (!student || !section || !year) throw new NotFoundException('Active student, class, and academic year records are required.'); const enrollment = await this.prisma.enrollment.upsert({ where: { studentId_academicYearId: { studentId: id, academicYearId: year.id } }, create: { studentId: id, classSectionId: section.id, academicYearId: year.id, startDate: new Date() }, update: { classSectionId: section.id, endDate: null } }); await this.audit(a, 'student.enroll', 'enrollment', enrollment.id); return enrollment; }
  async classes() { return this.prisma.classSection.findMany({ where: { schoolId: await this.schoolId(), isActive: true }, orderBy: [{ gradeLevel: 'asc' }, { sectionCode: 'asc' }] }); }
  async createClass(a: Actor, x: { name: string; gradeLevel: number; sectionCode: string }) {
    const item = await this.prisma.classSection.create({ data: { schoolId: await this.schoolId(), ...x } }); await this.audit(a, 'class.create', 'class', item.id); return item;
  }
  async updateClass(a: Actor, id: string, x: { name?: string; gradeLevel?: number; sectionCode?: string; isActive?: boolean }) { const old = await this.prisma.classSection.findFirst({ where: { id, schoolId: await this.schoolId() } }); if (!old) throw new NotFoundException('Class not found.'); const item = await this.prisma.classSection.update({ where: { id }, data: x }); await this.audit(a, 'class.update', 'class', id, { changed: Object.keys(x) }); return item; }
  async deleteClass(a: Actor, id: string) { return this.updateClass(a, id, { isActive: false }); }
  async years() { return this.prisma.academicYear.findMany({ where: { schoolId: await this.schoolId() }, include: { terms: true }, orderBy: { startDate: 'desc' } }); }
  async createYear(a: Actor, x: { name: string; startDate: string; endDate: string; terms: { name: string; startDate: string; endDate: string }[] }) {
    const item = await this.prisma.academicYear.create({ data: { schoolId: await this.schoolId(), name: x.name, startDate: new Date(x.startDate), endDate: new Date(x.endDate), isCurrent: false, terms: { create: x.terms.map((t) => ({ name: t.name, startDate: new Date(t.startDate), endDate: new Date(t.endDate) })) } }, include: { terms: true } });
    await this.audit(a, 'academic-year.create', 'academic-year', item.id); return item;
  }
  async subjects() { return this.prisma.subject.findMany({ where: { schoolId: await this.schoolId(), isActive: true }, orderBy: { name: 'asc' } }); }
  async createSubject(a: Actor, x: { code: string; name: string }) {
    const item = await this.prisma.subject.create({ data: { schoolId: await this.schoolId(), ...x } }); await this.audit(a, 'subject.create', 'subject', item.id); return item;
  }
  async updateSubject(a: Actor, id: string, x: { code?: string; name?: string; isActive?: boolean }) { const old = await this.prisma.subject.findFirst({ where: { id, schoolId: await this.schoolId() } }); if (!old) throw new NotFoundException('Subject not found.'); const item = await this.prisma.subject.update({ where: { id }, data: x }); await this.audit(a, 'subject.update', 'subject', id, { changed: Object.keys(x) }); return item; }
  async deleteSubject(a: Actor, id: string) { return this.updateSubject(a, id, { isActive: false }); }

  async parents() { return this.prisma.parent.findMany({ where: { schoolId: await this.schoolId(), user: { isActive: true } }, include: { user: { select: { id: true, email: true, displayName: true, isActive: true } }, children: { include: { student: { select: { id: true, firstName: true, lastName: true, studentNumber: true } } } } }, orderBy: { createdAt: 'desc' } }); }
  async createParent(a: Actor, x: { email: string; password: string; displayName: string; phone?: string }) { const schoolId = await this.schoolId(); const user = await this.prisma.user.create({ data: { email: x.email.trim().toLowerCase(), passwordHash: await argon2.hash(x.password), displayName: x.displayName, role: 'PARENT', parent: { create: { schoolId, phone: x.phone } } }, include: { parent: true } }); await this.audit(a, 'parent.create', 'parent', user.parent!.id); return { ...user.parent, user: { id: user.id, email: user.email, displayName: user.displayName, isActive: user.isActive } }; }
  async updateParent(a: Actor, id: string, x: { email?: string; displayName?: string; phone?: string; password?: string; isActive?: boolean }) { const old = await this.prisma.parent.findFirst({ where: { id, schoolId: await this.schoolId() } }); if (!old) throw new NotFoundException('Parent not found.'); const { email, displayName, isActive, phone, password } = x; const result = await this.prisma.$transaction(async (tx) => { const parent = await tx.parent.update({ where: { id }, data: { phone } }); const user = await tx.user.update({ where: { id: old.userId }, data: { ...(email ? { email: email.trim().toLowerCase() } : {}), ...(displayName ? { displayName } : {}), ...(password ? { passwordHash: await argon2.hash(password) } : {}), ...(isActive === undefined ? {} : { isActive }) }, select: { id: true, email: true, displayName: true, isActive: true } }); return { ...parent, user }; }); if (isActive === false) await this.prisma.session.updateMany({ where: { userId: old.userId, revokedAt: null }, data: { revokedAt: new Date() } }); await this.audit(a, 'parent.update', 'parent', id, { changed: Object.keys(x) }); return result; }
  async deleteParent(a: Actor, id: string) { return this.updateParent(a, id, { isActive: false }); }
  async parentStudentLinks() { return this.prisma.parentStudent.findMany({ where: { student: { schoolId: await this.schoolId() } }, include: { parent: { include: { user: { select: { displayName: true, email: true } } } }, student: { select: { id: true, firstName: true, lastName: true, studentNumber: true } } }, orderBy: { createdAt: 'desc' } }); }
  async linkParentStudent(a: Actor, x: { parentId: string; studentId: string; relationship: 'MOTHER' | 'FATHER' | 'GUARDIAN' | 'OTHER'; isPrimaryContact?: boolean }) { const schoolId = await this.schoolId(); const [parent, student] = await Promise.all([this.prisma.parent.findFirst({ where: { id: x.parentId, schoolId, user: { isActive: true } } }), this.prisma.student.findFirst({ where: { id: x.studentId, schoolId, isActive: true } })]); if (!parent || !student) throw new NotFoundException('Active parent and student records are required.'); const link = await this.prisma.parentStudent.upsert({ where: { parentId_studentId: { parentId: parent.id, studentId: student.id } }, create: { parentId: parent.id, studentId: student.id, relationship: x.relationship, isPrimaryContact: x.isPrimaryContact ?? false }, update: { relationship: x.relationship, isPrimaryContact: x.isPrimaryContact ?? false, canAccessRecords: true } }); await this.audit(a, 'parent-student.link', 'parent-student', link.id); return link; }
  async unlinkParentStudent(a: Actor, id: string) { const link = await this.prisma.parentStudent.findFirst({ where: { id, student: { schoolId: await this.schoolId() } } }); if (!link) throw new NotFoundException('Parent/student link not found.'); await this.prisma.parentStudent.delete({ where: { id } }); await this.audit(a, 'parent-student.unlink', 'parent-student', id); return { ok: true }; }

  async teachers() { return this.prisma.teacher.findMany({ where: { schoolId: await this.schoolId(), user: { isActive: true } }, include: { user: { select: { id: true, email: true, displayName: true, isActive: true } }, assignments: { include: { classSection: true, subject: true, academicYear: true } } } }); }
  async createTeacher(a: Actor, x: { email: string; password: string; displayName: string; employeeNumber: string; title?: string }) { const schoolId = await this.schoolId(); const user = await this.prisma.user.create({ data: { email: x.email.trim().toLowerCase(), passwordHash: await argon2.hash(x.password), displayName: x.displayName, role: 'TEACHER', teacher: { create: { schoolId, employeeNumber: x.employeeNumber, title: x.title } } }, include: { teacher: true } }); await this.audit(a, 'teacher.create', 'teacher', user.teacher!.id); return { ...user.teacher, user: { id: user.id, email: user.email, displayName: user.displayName, isActive: user.isActive } }; }
  async updateTeacher(a: Actor, id: string, x: { email?: string; displayName?: string; employeeNumber?: string; title?: string; password?: string; isActive?: boolean }) { const old = await this.prisma.teacher.findFirst({ where: { id, schoolId: await this.schoolId() } }); if (!old) throw new NotFoundException('Teacher not found.'); const { email, displayName, isActive, employeeNumber, title, password } = x; const result = await this.prisma.$transaction(async (tx) => { const teacher = await tx.teacher.update({ where: { id }, data: { ...(employeeNumber ? { employeeNumber } : {}), ...(title === undefined ? {} : { title }) } }); const user = await tx.user.update({ where: { id: old.userId }, data: { ...(email ? { email: email.trim().toLowerCase() } : {}), ...(displayName ? { displayName } : {}), ...(password ? { passwordHash: await argon2.hash(password) } : {}), ...(isActive === undefined ? {} : { isActive }) }, select: { id: true, email: true, displayName: true, isActive: true } }); return { ...teacher, user }; }); if (isActive === false) await this.prisma.session.updateMany({ where: { userId: old.userId, revokedAt: null }, data: { revokedAt: new Date() } }); await this.audit(a, 'teacher.update', 'teacher', id, { changed: Object.keys(x) }); return result; }
  async deleteTeacher(a: Actor, id: string) { return this.updateTeacher(a, id, { isActive: false }); }

  async administrators() { return this.prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true, email: true, displayName: true, isActive: true, createdAt: true }, orderBy: { displayName: 'asc' } }); }
  async createAdministrator(a: Actor, x: { email: string; password: string; displayName: string }) { const user = await this.prisma.user.create({ data: { email: x.email.trim().toLowerCase(), passwordHash: await argon2.hash(x.password), displayName: x.displayName, role: 'ADMIN' }, select: { id: true, email: true, displayName: true, isActive: true, createdAt: true } }); await this.audit(a, 'administrator.create', 'user', user.id); return user; }
  async updateAdministrator(a: Actor, id: string, x: { email?: string; password?: string; displayName?: string; isActive?: boolean }) { const old = await this.prisma.user.findFirst({ where: { id, role: 'ADMIN' } }); if (!old) throw new NotFoundException('Administrator not found.'); if (id === a.id && x.isActive === false) throw new ForbiddenException('You cannot deactivate your own administrator account.'); if (x.isActive === false && await this.prisma.user.count({ where: { role: 'ADMIN', isActive: true } }) < 2) throw new ForbiddenException('The school needs at least one active administrator.'); const user = await this.prisma.user.update({ where: { id }, data: { ...(x.email ? { email: x.email.trim().toLowerCase() } : {}), ...(x.displayName ? { displayName: x.displayName } : {}), ...(x.password ? { passwordHash: await argon2.hash(x.password) } : {}), ...(x.isActive === undefined ? {} : { isActive: x.isActive }) }, select: { id: true, email: true, displayName: true, isActive: true, createdAt: true } }); if (x.isActive === false) await this.prisma.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } }); await this.audit(a, 'administrator.update', 'user', id, { changed: Object.keys(x) }); return user; }
  async deleteAdministrator(a: Actor, id: string) { return this.updateAdministrator(a, id, { isActive: false }); }
  async assignTeacher(a: Actor, x: { teacherId: string; classSectionId: string; subjectId: string; academicYearId: string; termId?: string }) {
    const [teacher, section, subject, year] = await Promise.all([
      this.prisma.teacher.findFirst({ where: { id: x.teacherId, schoolId: await this.schoolId() } }),
      this.prisma.classSection.findFirst({ where: { id: x.classSectionId, schoolId: await this.schoolId() } }),
      this.prisma.subject.findFirst({ where: { id: x.subjectId, schoolId: await this.schoolId() } }),
      this.prisma.academicYear.findFirst({ where: { id: x.academicYearId, schoolId: await this.schoolId() } }),
    ]);
    if (!teacher || !section || !subject || !year) throw new NotFoundException('Teacher, class, subject, or academic year not found.');
    const item = await this.prisma.teachingAssignment.create({ data: x }); await this.audit(a, 'teacher-assignment.create', 'teaching-assignment', item.id); return item;
  }
  async studentAccounts() {
    return this.prisma.student.findMany({ where: { schoolId: await this.schoolId() }, select: { id: true, studentNumber: true, firstName: true, lastName: true, user: { select: { id: true, email: true, isActive: true } } }, orderBy: { lastName: 'asc' } });
  }
  async setStudentAccount(a: Actor, studentId: string, email: string, temporaryPassword: string) {
    const student = await this.prisma.student.findFirst({ where: { id: studentId, schoolId: await this.schoolId() } }); if (!student) throw new NotFoundException('Student not found.');
    const passwordHash = await argon2.hash(temporaryPassword);
    const current = student.userId ? await this.prisma.user.findUnique({ where: { id: student.userId } }) : null;
    let user;
    if (current) user = await this.prisma.user.update({ where: { id: current.id }, data: { email: email.trim().toLowerCase(), passwordHash, displayName: `${student.firstName} ${student.lastName}`, role: 'STUDENT', isActive: true } });
    else user = await this.prisma.user.create({ data: { email: email.trim().toLowerCase(), passwordHash, displayName: `${student.firstName} ${student.lastName}`, role: 'STUDENT', student: { connect: { id: student.id } } } });
    await this.audit(a, 'student-account.set', 'user', user.id, { studentId });
    return { id: user.id, email: user.email, role: user.role, studentId: student.id };
  }
  async announcements() { return this.prisma.announcement.findMany({ where: { schoolId: await this.schoolId() }, orderBy: { createdAt: 'desc' } }); }
  async createAnnouncement(a: Actor, x: { title: string; body: string; audience: 'SCHOOL' | 'CLASS' | 'ROLE'; audienceRole?: 'STUDENT' | 'PARENT' | 'TEACHER' | 'ADMIN'; classSectionId?: string; expiresAt?: string }) {
    if (x.audience === 'CLASS' && !x.classSectionId) throw new ForbiddenException('Choose a class for class announcements.');
    if (x.audience === 'ROLE' && !x.audienceRole) throw new ForbiddenException('Choose a role for role announcements.');
    const item = await this.prisma.announcement.create({ data: { schoolId: await this.schoolId(), title: x.title, body: x.body, audience: x.audience, audienceRole: x.audienceRole, classSectionId: x.classSectionId, publishedById: a.id, publishedAt: new Date(), expiresAt: x.expiresAt ? new Date(x.expiresAt) : null } });
    await this.audit(a, 'announcement.create', 'announcement', item.id); return item;
  }
  async schoolStructure() {
    const schoolId = await this.schoolId();
    const [school, classes, subjects, teachers, years] = await Promise.all([
      this.prisma.school.findUnique({ where: { id: schoolId } }),
      this.prisma.classSection.findMany({ where: { schoolId }, include: { _count: { select: { enrollments: true, teachingLinks: true } } } }),
      this.prisma.subject.findMany({ where: { schoolId } }),
      this.prisma.teacher.findMany({ where: { schoolId }, include: { user: { select: { displayName: true, email: true } } } }),
      this.prisma.academicYear.findMany({ where: { schoolId }, include: { terms: true } }),
    ]);
    return { school, classes, subjects, teachers, academicYears: years };
  }
  async reports() {
    const schoolId = await this.schoolId();
    const [students, teachers, parents, attendance, grades, enrollments] = await Promise.all([
      this.prisma.student.count({ where: { schoolId, isActive: true } }), this.prisma.teacher.count({ where: { schoolId } }), this.prisma.parent.count({ where: { schoolId } }),
      this.prisma.attendance.groupBy({ by: ['status'], where: { student: { schoolId } }, _count: true }), this.prisma.grade.aggregate({ where: { student: { schoolId } }, _avg: { score: true }, _count: true }),
      this.prisma.enrollment.count({ where: { endDate: null, student: { schoolId } } }),
    ]);
    return { generatedAt: new Date().toISOString(), counts: { students, teachers, parents, activeEnrollments: enrollments }, attendanceByStatus: attendance, gradeRecords: grades._count, averageRawScore: grades._avg.score };
  }
  async movements(studentId: string) {
    const student = await this.prisma.student.findFirst({ where: { id: studentId, schoolId: await this.schoolId() }, select: { id: true } });
    if (!student) throw new NotFoundException('Student not found.');
    return this.prisma.arrivalDepartureEvent.findMany({ where: { studentId }, orderBy: { occurredAt: 'desc' }, take: 100 });
  }
  async recordMovement(a: Actor, x: { studentId: string; type: 'ARRIVAL' | 'DEPARTURE'; occurredAt: string; note?: string }) {
    const student = await this.prisma.student.findFirst({ where: { id: x.studentId, schoolId: await this.schoolId() }, select: { id: true } });
    if (!student) throw new NotFoundException('Student not found.');
    const movement = await this.prisma.arrivalDepartureEvent.create({ data: { studentId: x.studentId, recordedById: a.id, type: x.type, occurredAt: new Date(x.occurredAt), note: x.note } });
    await this.audit(a, 'arrival-departure.record', 'arrival-departure-event', movement.id);
    return movement;
  }
  async parentFeedback() {
    return this.prisma.parentFeedback.findMany({ where: { schoolId: await this.schoolId() }, include: { parent: { include: { user: { select: { displayName: true, email: true } } } }, teacher: { include: { user: { select: { displayName: true } } } } }, orderBy: { createdAt: 'desc' }, take: 500 });
  }
  async resolveParentFeedback(a: Actor, id: string, status: 'OPEN' | 'RESOLVED') {
    const schoolId = await this.schoolId();
    const exists = await this.prisma.parentFeedback.findFirst({ where: { id, schoolId }, select: { id: true } });
    if (!exists) throw new NotFoundException('Parent feedback not found.');
    const item = await this.prisma.parentFeedback.update({ where: { id }, data: { status } });
    await this.audit(a, 'parent-feedback.update', 'parent-feedback', id, { status });
    return item;
  }
  async teacherAttendance(date?: string) {
    const schoolId = await this.schoolId();
    const target = date ? new Date(`${date}T00:00:00.000Z`) : undefined;
    if (target && !Number.isFinite(target.getTime())) throw new ForbiddenException('Use a valid date in YYYY-MM-DD format.');
    return this.prisma.teacherAttendance.findMany({ where: { teacher: { schoolId }, ...(target ? { date: target } : {}) }, include: { teacher: { include: { user: { select: { displayName: true, email: true } } } } }, orderBy: [{ date: 'desc' }, { teacher: { employeeNumber: 'asc' } }], take: 500 });
  }
  async updateTeacherAttendance(a: Actor, id: string, status: 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED', note?: string) {
    const existing = await this.prisma.teacherAttendance.findFirst({ where: { id, teacher: { schoolId: await this.schoolId() } } });
    if (!existing) throw new NotFoundException('Teacher attendance record not found.');
    const item = await this.prisma.teacherAttendance.update({ where: { id }, data: { status, note } });
    await this.audit(a, 'teacher-attendance.update', 'teacher-attendance', id, { status });
    return item;
  }
  async studentActivities() {
    return this.prisma.studentActivity.findMany({ where: { student: { schoolId: await this.schoolId() } }, include: { student: { select: { id: true, firstName: true, lastName: true, studentNumber: true } }, recorder: { select: { displayName: true, role: true } } }, orderBy: { occurredAt: 'desc' }, take: 500 });
  }
  async teacherActivityLogs() {
    const teacherUsers = await this.prisma.teacher.findMany({ where: { schoolId: await this.schoolId() }, select: { userId: true } });
    return this.prisma.auditLog.findMany({ where: { actorId: { in: teacherUsers.map((teacher) => teacher.userId) } }, include: { actor: { select: { displayName: true, email: true } } }, orderBy: { createdAt: 'desc' }, take: 500 });
  }
  async createStudentActivity(a: Actor, x: { studentId: string; title: string; category: string; occurredAt: string; note?: string }) {
    const student = await this.prisma.student.findFirst({ where: { id: x.studentId, schoolId: await this.schoolId() } });
    if (!student) throw new NotFoundException('Student not found.');
    const item = await this.prisma.studentActivity.create({ data: { studentId: x.studentId, recordedById: a.id, title: x.title, category: x.category, occurredAt: new Date(`${x.occurredAt}T00:00:00.000Z`), note: x.note } });
    await this.audit(a, 'student-activity.create', 'student-activity', item.id);
    return item;
  }
  async feeLedger() {
    const schoolId = await this.schoolId();
    const [feeTypes, charges, payments] = await Promise.all([
      this.prisma.feeType.findMany({ where: { schoolId }, orderBy: { name: 'asc' } }),
      this.prisma.studentCharge.findMany({ where: { student: { schoolId } }, include: { student: { select: { id: true, firstName: true, lastName: true, studentNumber: true } }, feeType: true, allocations: true }, orderBy: { dueAt: 'desc' }, take: 500 }),
      this.prisma.payment.findMany({ where: { parent: { schoolId } }, include: { parent: { include: { user: { select: { displayName: true } } } }, allocations: true }, orderBy: { paidAt: 'desc' }, take: 500 }),
    ]);
    return { feeTypes, charges, payments };
  }
  async createFeeType(a: Actor, name: string, description?: string) {
    const feeType = await this.prisma.feeType.create({ data: { schoolId: await this.schoolId(), name, description } });
    await this.audit(a, 'fee-type.create', 'fee-type', feeType.id); return feeType;
  }
  async createCharge(a: Actor, x: { studentId: string; feeTypeId: string; amount: number; dueAt: string }) {
    const schoolId = await this.schoolId();
    const [student, feeType] = await Promise.all([
      this.prisma.student.findFirst({ where: { id: x.studentId, schoolId } }),
      this.prisma.feeType.findFirst({ where: { id: x.feeTypeId, schoolId } }),
    ]);
    if (!student || !feeType) throw new NotFoundException('Student or fee type not found.');
    const charge = await this.prisma.studentCharge.create({ data: { studentId: x.studentId, feeTypeId: x.feeTypeId, amount: x.amount, dueAt: new Date(x.dueAt) } });
    await this.audit(a, 'student-charge.create', 'student-charge', charge.id); return charge;
  }
  async recordPayment(a: Actor, x: { parentId: string; amount: number; paidAt: string; reference: string; method: string; allocations: { chargeId: string; amount: number }[] }) {
    const parent = await this.prisma.parent.findFirst({ where: { id: x.parentId, schoolId: await this.schoolId() } });
    if (!parent) throw new NotFoundException('Parent not found.');
    if (x.allocations.reduce((sum, row) => sum + row.amount, 0) > x.amount) throw new ForbiddenException('Payment allocations cannot exceed the payment amount.');
    if (new Set(x.allocations.map((row) => row.chargeId)).size !== x.allocations.length) throw new ForbiddenException('List each charge only once in a payment.');
    const payment = await this.prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({ data: { parentId: parent.id, amount: x.amount, paidAt: new Date(x.paidAt), reference: x.reference, method: x.method } });
      for (const row of x.allocations) {
        const charge = await tx.studentCharge.findFirst({ where: { id: row.chargeId, student: { parentLinks: { some: { parentId: parent.id, canAccessRecords: true } } } } });
        if (!charge) throw new NotFoundException('A charge is not linked to this parent.');
        const previous = await tx.paymentAllocation.aggregate({ where: { chargeId: charge.id }, _sum: { amount: true } });
        const allocated = Number(previous._sum.amount || 0) + row.amount;
        if (allocated > Number(charge.amount)) throw new ForbiddenException('A payment allocation exceeds the remaining charge balance.');
        await tx.paymentAllocation.create({ data: { paymentId: created.id, chargeId: charge.id, amount: row.amount } });
        await tx.studentCharge.update({ where: { id: charge.id }, data: { status: allocated >= Number(charge.amount) ? 'PAID' : 'PARTIAL' } });
      }
      return created;
    });
    await this.audit(a, 'payment.record', 'payment', payment.id);
    return payment;
  }
}
