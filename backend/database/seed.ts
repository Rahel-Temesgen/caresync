import { PrismaClient, Role, RelationshipType, AssignmentType, AssessmentType, SkillType, AttendanceStatus, MaterialType, AnnouncementAudience, NotificationKind, BehaviorSeverity, RecommendationStatus, PaymentStatus, MovementType, SubmissionStatus } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();
const password = 'CareSyncDemo26!';
const names = [
  ['Amina', 'Bekele'], ['Dawit', 'Bekele'], ['Hana', 'Tadesse'], ['Mikias', 'Tadesse'],
  ['Sara', 'Kebede'], ['Yonas', 'Kebede'], ['Liya', 'Tesfaye'], ['Nahom', 'Tesfaye'],
  ['Mahi', 'Alemu'], ['Elias', 'Alemu'], ['Rahel', 'Kassa'], ['Samuel', 'Kassa'],
  ['Selam', 'Worku'], ['Henok', 'Worku'], ['Martha', 'Girma'], ['Abel', 'Girma'],
  ['Hana', 'Mekonnen'], ['Yonatan', 'Mekonnen'], ['Tigist', 'Assefa'], ['Robel', 'Assefa'],
];
const subjectData = [
  ['ENG', 'English'], ['MAT', 'Mathematics'], ['SCI', 'Science'], ['SOC', 'Social Studies'],
  ['AMH', 'Amharic'], ['ART', 'Arts'], ['ICT', 'Information Technology'],
];
const teacherNames = [
  ['Mulu', 'Kebede'], ['Abebe', 'Tadesse'], ['Hana', 'Mekonnen'], ['Desta', 'Alemu'],
  ['Selam', 'Girma'], ['Kebede', 'Worku'], ['Bethlehem', 'Assefa'],
];
const familyNames = ['Bekele', 'Tadesse', 'Kebede', 'Tesfaye', 'Alemu', 'Kassa', 'Worku', 'Girma', 'Mekonnen', 'Assefa'];
const parentNames = familyNames.flatMap((family, i) => [[['Yared', 'Dawit', 'Abel', 'Kebede', 'Mulu', 'Tesfaye', 'Henok', 'Samuel', 'Fikru', 'Robel'][i], family], [['Hirut', 'Martha', 'Rahel', 'Selam', 'Tigist', 'Liya', 'Aster', 'Mahi', 'Bethlehem', 'Sara'][i], family]]);
const d = (days: number) => { const x = new Date(); x.setUTCHours(0, 0, 0, 0); x.setUTCDate(x.getUTCDate() + days); return x; };
const monday = (date: Date) => { const x = new Date(date); x.setUTCHours(0, 0, 0, 0); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x; };
const slug = (s: string) => s.normalize('NFKD').replace(/[^a-zA-Z0-9]+/g, '.').replace(/^\.|\.$/g, '').toLowerCase();

async function main() {
  const passwordHash = await argon2.hash(password);
  let school = await prisma.school.findFirst({ where: { name: 'CareSync Demo Academy' } });
  if (!school) school = await prisma.school.create({ data: { name: 'CareSync Demo Academy', timezone: 'Africa/Addis_Ababa' } });

  const ensureUser = async (email: string, role: Role, displayName: string) => prisma.user.upsert({
    where: { email },
    create: { email, role, displayName, passwordHash },
    update: { role, displayName, isActive: true },
  });

  const yearStart = new Date('2026-08-15T00:00:00.000Z');
  const yearEnd = new Date('2027-06-30T00:00:00.000Z');
  const year = await prisma.academicYear.upsert({
    where: { schoolId_name: { schoolId: school.id, name: '2026–2027' } },
    create: { schoolId: school.id, name: '2026–2027', startDate: yearStart, endDate: yearEnd, isCurrent: true },
    update: { isCurrent: true },
  });
  const termInputs = [
    { name: 'Term 1', startDate: new Date('2026-08-15T00:00:00.000Z'), endDate: new Date('2026-12-20T00:00:00.000Z') },
    { name: 'Term 2', startDate: new Date('2027-01-05T00:00:00.000Z'), endDate: new Date('2027-06-30T00:00:00.000Z') },
  ];
  const terms = await Promise.all(termInputs.map((x) => prisma.term.upsert({ where: { academicYearId_name: { academicYearId: year.id, name: x.name } }, create: { academicYearId: year.id, ...x }, update: x })));
  const subjects = await Promise.all(subjectData.map(([code, name]) => prisma.subject.upsert({ where: { schoolId_code: { schoolId: school.id, code } }, create: { schoolId: school.id, code, name }, update: { name } })));
  const classes = await Promise.all(Array.from({ length: 2 }, (_, i) => prisma.classSection.upsert({
    where: { schoolId_name: { schoolId: school.id, name: `Grade ${i + 3} · A` } },
    create: { schoolId: school.id, name: `Grade ${i + 3} · A`, gradeLevel: i + 3, sectionCode: 'A' },
    update: { gradeLevel: i + 3, sectionCode: 'A' },
  })));

  const teacherUsers = await Promise.all(teacherNames.map(async ([first, last], i) => {
    const email = `teacher.${String(i + 1).padStart(2, '0')}@caresync.demo`;
    const user = await ensureUser(email, Role.TEACHER, `${first} ${last}`);
    const teacher = await prisma.teacher.upsert({ where: { userId: user.id }, create: { schoolId: school.id, userId: user.id, employeeNumber: `T-${String(i + 1).padStart(3, '0')}` }, update: { schoolId: school.id } });
    return { user, teacher };
  }));

  const parentUsers = await Promise.all(parentNames.map(async ([first, last], i) => {
    const email = `parent.${String(i + 1).padStart(2, '0')}@caresync.demo`;
    const user = await ensureUser(email, Role.PARENT, `${first} ${last}`);
    const parent = await prisma.parent.upsert({ where: { userId: user.id }, create: { schoolId: school.id, userId: user.id, phone: `+251 911 000 ${String(i + 1).padStart(3, '0')}` }, update: { schoolId: school.id } });
    return { user, parent };
  }));

  const students = await Promise.all(names.map(async ([first, last], i) => {
    const user = await ensureUser(`student.${String(i + 1).padStart(2, '0')}@caresync.demo`, Role.STUDENT, `${first} ${last}`);
    const student = await prisma.student.upsert({ where: { schoolId_studentNumber: { schoolId: school.id, studentNumber: `CS-${String(i + 1).padStart(4, '0')}` } }, create: { schoolId: school.id, userId: user.id, studentNumber: `CS-${String(i + 1).padStart(4, '0')}`, firstName: first, lastName: last, preferredName: first, dateOfBirth: new Date(Date.UTC(2013 + (i % 4), i % 12, (i % 25) + 1)) }, update: { userId: user.id, firstName: first, lastName: last, preferredName: first, isActive: true } });
    const classSection = classes[i % classes.length];
    const enrollment = await prisma.enrollment.upsert({ where: { studentId_academicYearId: { studentId: student.id, academicYearId: year.id } }, create: { studentId: student.id, classSectionId: classSection.id, academicYearId: year.id, termId: terms[0].id, startDate: yearStart }, update: { classSectionId: classSection.id, termId: terms[0].id, endDate: null } });
    const familyIndex = Math.floor(i / 2);
    const father = parentUsers[familyIndex * 2];
    const mother = parentUsers[familyIndex * 2 + 1];
    for (const [parent, relationship] of [[father, RelationshipType.FATHER], [mother, RelationshipType.MOTHER]] as const) {
      await prisma.parentStudent.upsert({ where: { parentId_studentId: { parentId: parent.parent.id, studentId: student.id } }, create: { parentId: parent.parent.id, studentId: student.id, relationship, isPrimaryContact: true }, update: { relationship, canAccessRecords: true, isPrimaryContact: true } });
    }
    return { student, user, enrollment, parent: father, classSection };
  }));

  const teaching = [];
  for (let ci = 0; ci < classes.length; ci++) {
    for (let si = 0; si < subjects.length; si++) {
      const teacher = teacherUsers[(ci + si) % teacherUsers.length].teacher;
      const link = await prisma.teachingAssignment.upsert({ where: { teacherId_classSectionId_subjectId_academicYearId: { teacherId: teacher.id, classSectionId: classes[ci].id, subjectId: subjects[si].id, academicYearId: year.id } }, create: { teacherId: teacher.id, classSectionId: classes[ci].id, subjectId: subjects[si].id, academicYearId: year.id, termId: terms[0].id }, update: { termId: terms[0].id } });
      teaching.push(link);
      const title = `${subjectData[si][1]} practice · Grade ${ci + 3}`;
      const assignment = await prisma.assignment.upsert({ where: { teachingAssignmentId_title: { teachingAssignmentId: link.id, title } }, create: { teachingAssignmentId: link.id, classSectionId: classes[ci].id, createdByTeacherId: teacher.id, title, instructions: `Complete the ${subjectData[si][1].toLowerCase()} practice activities and bring your work to class.`, type: si === 2 ? AssignmentType.PROJECT : si === 3 ? AssignmentType.CLASSWORK : AssignmentType.HOMEWORK, assignedAt: d(-2), dueAt: d(3 + si), isPublished: true }, update: { isPublished: true } });
      const materialTitle = `${subjectData[si][1]} learning notes · Unit 1`;
      await prisma.learningMaterial.upsert({ where: { teachingAssignmentId_title: { teachingAssignmentId: link.id, title: materialTitle } }, create: { teachingAssignmentId: link.id, subjectId: subjects[si].id, uploadedByTeacherId: teacher.id, title: materialTitle, description: `Teacher-provided ${subjectData[si][1].toLowerCase()} notes for this class.`, contentText: `Lesson notes: review key ideas from ${subjectData[si][1].toLowerCase()} unit 1, write down two questions, and discuss them with your teacher.`, type: MaterialType.WORKSHEET }, update: {} });
      const day = (si % 5) + 1;
      const startsAt = `${String(8 + Math.floor(si / 2)).padStart(2, '0')}:${si % 2 ? '50' : '00'}`;
      if (!(await prisma.timetableEntry.findFirst({ where: { teachingAssignmentId: link.id } }))) await prisma.timetableEntry.create({ data: { teachingAssignmentId: link.id, classSectionId: classes[ci].id, teacherId: teacher.id, dayOfWeek: day, startsAt, endsAt: `${String(8 + Math.floor(si / 2) + (si % 2)).padStart(2, '0')}:${si % 2 ? '40' : '50'}`, room: `Room ${ci + 1}0${si + 1}` } });
      const examTitle = `${subjectData[si][1]} check-in · Grade ${ci + 3}`;
      let assessment = await prisma.assessment.findFirst({ where: { teachingAssignmentId: link.id, title: examTitle } });
      if (!assessment) assessment = await prisma.assessment.create({ data: { teachingAssignmentId: link.id, subjectId: subjects[si].id, termId: terms[0].id, createdByTeacherId: teacher.id, title: examTitle, type: AssessmentType.QUIZ, maxScore: 20, assessedAt: d(-3) } });
      const classStudents = students.filter((x) => x.classSection.id === classes[ci].id);
      for (let xi = 0; xi < classStudents.length; xi++) {
        const enrolled = classStudents[xi];
        const score = 12 + ((xi + si + ci) % 9);
        await prisma.grade.upsert({ where: { assessmentId_studentId: { assessmentId: assessment.id, studentId: enrolled.student.id } }, create: { assessmentId: assessment.id, studentId: enrolled.student.id, enrollmentId: enrolled.enrollment.id, subjectId: subjects[si].id, score, comment: score > 16 ? 'Strong effort on this topic.' : 'Keep practising these skills.' }, update: { score } });
        await prisma.assignmentSubmission.upsert({ where: { assignmentId_studentId: { assignmentId: assignment.id, studentId: enrolled.student.id } }, create: { assignmentId: assignment.id, studentId: enrolled.student.id, enrollmentId: enrolled.enrollment.id, status: xi % 5 === 0 ? SubmissionStatus.SUBMITTED : SubmissionStatus.NOT_SUBMITTED, submittedAt: xi % 5 === 0 ? d(-1) : null }, update: {} });
      }
    }
  }

  for (let i = 0; i < students.length; i++) {
    const x = students[i];
    for (let dayAgo = 1; dayAgo <= 7; dayAgo++) {
      const date = d(-dayAgo); if ([0, 6].includes(date.getUTCDay())) continue;
      const status = (i + dayAgo) % 13 === 0 ? AttendanceStatus.LATE : AttendanceStatus.PRESENT;
      await prisma.attendance.upsert({ where: { enrollmentId_date: { enrollmentId: x.enrollment.id, date } }, create: { studentId: x.student.id, enrollmentId: x.enrollment.id, recordedById: teacherUsers[i % teacherUsers.length].user.id, date, status, arrivalAt: new Date(date.getTime() + (status === AttendanceStatus.LATE ? 8 * 3600000 + 12 * 60000 : 8 * 3600000)) }, update: { status } });
      for (const [type, hour] of [[MovementType.ARRIVAL, 7], [MovementType.DEPARTURE, 15]] as const) {
        const occurredAt = new Date(date.getTime() + hour * 3600000);
        if (!(await prisma.arrivalDepartureEvent.findFirst({ where: { studentId: x.student.id, type, occurredAt } }))) await prisma.arrivalDepartureEvent.create({ data: { studentId: x.student.id, recordedById: teacherUsers[i % teacherUsers.length].user.id, type, occurredAt } });
      }
    }
    for (let k = 0; k < 4; k++) {
      const skill = [SkillType.READING, SkillType.WRITING, SkillType.LISTENING, SkillType.SPEAKING][k];
      const assessedAt = d(-4 + k);
      await prisma.skillAssessment.upsert({ where: { enrollmentId_skill_assessedAt: { enrollmentId: x.enrollment.id, skill, assessedAt } }, create: { studentId: x.student.id, enrollmentId: x.enrollment.id, teacherId: teacherUsers[i % teacherUsers.length].teacher.id, skill, scorePercent: 65 + ((i * 3 + k * 5) % 34), level: ['Developing', 'Progressing', 'Confident'][i % 3], feedback: 'Keep practising a little each day.', assessedAt }, update: {} });
    }
    if (i % 5 === 0) {
      await prisma.behaviorReport.upsert({ where: { studentId_title: { studentId: x.student.id, title: 'Classroom collaboration' } }, create: { studentId: x.student.id, classSectionId: x.classSection.id, teacherId: teacherUsers[i % teacherUsers.length].teacher.id, severity: BehaviorSeverity.POSITIVE, title: 'Classroom collaboration', details: 'Worked kindly with classmates during a group activity.', parentVisible: true, recordedAt: d(-2) }, update: {} });
    }
    const rec = await prisma.parentRecommendation.upsert({ where: { studentId_title: { studentId: x.student.id, title: 'Reading together' } }, create: { studentId: x.student.id, classSectionId: x.classSection.id, teacherId: teacherUsers[i % teacherUsers.length].teacher.id, title: 'Reading together', details: 'Try reading together for ten minutes and ask your child to share one new idea.', dueAt: d(7) }, update: {} });
    const status = i % 3 === 0 ? RecommendationStatus.COMPLETED : RecommendationStatus.IN_PROGRESS;
    await prisma.recommendationCompletion.upsert({ where: { recommendationId_parentId: { recommendationId: rec.id, parentId: x.parent.parent.id } }, create: { recommendationId: rec.id, parentId: x.parent.parent.id, status, completedAt: status === RecommendationStatus.COMPLETED ? d(-1) : null }, update: {} });
    const weekStart = monday(new Date()); const weekEnd = new Date(weekStart); weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
    const weekAttendance = await prisma.attendance.findMany({ where: { enrollmentId: x.enrollment.id, date: { gte: weekStart, lte: weekEnd } }, select: { status: true } });
    const weekGrades = await prisma.grade.findMany({ where: { enrollmentId: x.enrollment.id, createdAt: { gte: weekStart, lte: new Date(weekEnd.getTime() + 86400000) } }, select: { score: true } });
    const metrics = { attendanceRecorded: weekAttendance.length, attendancePresent: weekAttendance.filter((r) => [AttendanceStatus.PRESENT, AttendanceStatus.LATE].includes(r.status)).length, gradesRecorded: weekGrades.length, averageRawScore: weekGrades.length ? weekGrades.reduce((sum, g) => sum + Number(g.score), 0) / weekGrades.length : null };
    await prisma.weeklyReport.upsert({ where: { enrollmentId_weekStart: { enrollmentId: x.enrollment.id, weekStart } }, create: { studentId: x.student.id, enrollmentId: x.enrollment.id, teacherId: teacherUsers[i % teacherUsers.length].teacher.id, weekStart, weekEnd, summary: `This report summarizes ${metrics.attendanceRecorded} recorded attendance days and ${metrics.gradesRecorded} recorded grade results.`, metrics, approvedAt: new Date() }, update: { summary: `This report summarizes ${metrics.attendanceRecorded} recorded attendance days and ${metrics.gradesRecorded} recorded grade results.`, metrics } });
    const feeType = await prisma.feeType.upsert({ where: { schoolId_name: { schoolId: school.id, name: 'Learning materials' } }, create: { schoolId: school.id, name: 'Learning materials', description: 'Fictional demo charge only' }, update: {} });
    if (!(await prisma.studentCharge.findFirst({ where: { studentId: x.student.id, feeTypeId: feeType.id, dueAt: d(30) } }))) await prisma.studentCharge.create({ data: { studentId: x.student.id, feeTypeId: feeType.id, amount: 250, dueAt: d(30), status: PaymentStatus.PENDING } });
  }

  const feeType = await prisma.feeType.upsert({ where: { schoolId_name: { schoolId: school.id, name: 'Learning materials' } }, create: { schoolId: school.id, name: 'Learning materials', description: 'Fictional demo charge only' }, update: {} });
  for (let i = 0; i < parentUsers.length; i++) {
    const child = students[Math.floor(i / 2) * 2];
    const charge = await prisma.studentCharge.findFirstOrThrow({ where: { studentId: child.student.id, feeTypeId: feeType.id }, orderBy: { dueAt: 'asc' } });
    const payment = await prisma.payment.upsert({ where: { reference: `DEMO-PAY-${String(i + 1).padStart(3, '0')}` }, create: { parentId: parentUsers[i].parent.id, amount: 75, paidAt: d(-1), reference: `DEMO-PAY-${String(i + 1).padStart(3, '0')}`, method: 'FICTIONAL_DEMO' }, update: {} });
    await prisma.paymentAllocation.upsert({ where: { paymentId_chargeId: { paymentId: payment.id, chargeId: charge.id } }, create: { paymentId: payment.id, chargeId: charge.id, amount: 75 }, update: { amount: 75 } });
    await prisma.studentCharge.update({ where: { id: charge.id }, data: { status: PaymentStatus.PARTIAL } });
  }

  const schoolNotice = await prisma.announcement.upsert({ where: { schoolId_title: { schoolId: school.id, title: 'Welcome to a new learning week' } }, create: { schoolId: school.id, title: 'Welcome to a new learning week', body: 'Check your timetable and speak with your teacher if you need help preparing for class.', audience: AnnouncementAudience.SCHOOL, publishedById: (await ensureUser('admin@caresync.demo', Role.ADMIN, 'CareSync School Admin')).id, publishedAt: new Date() }, update: { publishedAt: new Date() } });
  const admin = await ensureUser('admin@caresync.demo', Role.ADMIN, 'CareSync School Admin');
  await prisma.auditLog.create({ data: { actorId: admin.id, action: 'demo.seed', entityType: 'school', entityId: school.id, metadata: { noticeId: schoolNotice.id } } });

  for (let i = 0; i < classes.length; i++) {
    const weekStart = monday(new Date());
    const winner = students.find((x) => x.classSection.id === classes[i].id)!;
    await prisma.starOfWeek.upsert({ where: { classSectionId_weekStart: { classSectionId: classes[i].id, weekStart } }, create: { studentId: winner.student.id, classSectionId: classes[i].id, teacherId: teacherUsers[i % teacherUsers.length].teacher.id, weekStart, reason: 'Showed care and steady effort in class this week.' }, update: { studentId: winner.student.id } });
  }

  for (let i = 0; i < students.length; i++) {
    const x = students[i]; const tutor = teacherUsers[i % teacherUsers.length];
    const existing = await prisma.conversation.findFirst({ where: { studentId: x.student.id, parentId: x.parent.parent.id, teacherId: tutor.teacher.id } });
    const conversation = existing ?? await prisma.conversation.create({ data: { studentId: x.student.id, classSectionId: x.classSection.id, parentId: x.parent.parent.id, teacherId: tutor.teacher.id } });
    await prisma.conversationParticipant.upsert({ where: { conversationId_userId: { conversationId: conversation.id, userId: x.parent.user.id } }, create: { conversationId: conversation.id, userId: x.parent.user.id }, update: {} });
    await prisma.conversationParticipant.upsert({ where: { conversationId_userId: { conversationId: conversation.id, userId: tutor.user.id } }, create: { conversationId: conversation.id, userId: tutor.user.id }, update: {} });
    const body = 'Thank you for supporting learning at home. Please reach out if you have any questions.';
    if (!(await prisma.message.findFirst({ where: { conversationId: conversation.id, body } }))) await prisma.message.create({ data: { conversationId: conversation.id, senderId: tutor.user.id, body } });
  }

  const users = await prisma.user.findMany({ where: { OR: [{ email: { endsWith: '@caresync.demo' } }] }, select: { id: true } });
  for (const user of users) await prisma.notification.upsert({ where: { userId_title: { userId: user.id, title: 'Welcome to CareSync' } }, create: { userId: user.id, kind: NotificationKind.SYSTEM, title: 'Welcome to CareSync', body: 'This is fictional demo content for local development.' }, update: {} });

  console.log('Editable CareSync demo school seeded: 20 students, 20 parents across 10 families, 7 teachers, 2 classes, 7 subjects, 1 administrator.');
  console.log('Demo account password for every seeded role: CareSyncDemo26!');
  console.log('Student: student.01@caresync.demo | Parent: parent.01@caresync.demo | Teacher: teacher.01@caresync.demo | Admin: admin@caresync.demo');
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => { await prisma.$disconnect(); });
