import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function verify() {
  const demoStudents = await db.student.findMany({
    where: { studentNumber: { startsWith: 'CS-' } },
    select: {
      id: true,
      studentNumber: true,
      parentLinks: {
        where: { canAccessRecords: true },
        select: { parentId: true, relationship: true },
      },
    },
    orderBy: { studentNumber: 'asc' },
  });
  const demoStudentIds = demoStudents.map((student) => student.id);

  const parentCandidates = await db.parent.findMany({
    where: { user: { email: { startsWith: 'parent.', endsWith: '@caresync.demo' } } },
    select: { id: true, user: { select: { email: true } } },
  });
  const demoParents = parentCandidates.filter(({ user }) => /^parent\.\d{2}@caresync\.demo$/i.test(user.email));
  const demoParentIds = demoParents.map((parent) => parent.id);

  const teacherCandidates = await db.teacher.findMany({
    where: { user: { email: { startsWith: 'teacher.', endsWith: '@caresync.demo' } } },
    select: { id: true, user: { select: { email: true } } },
  });
  const demoTeachers = teacherCandidates.filter(({ user }) => /^teacher\.\d{2}@caresync\.demo$/i.test(user.email));
  const demoTeacherIds = demoTeachers.map((teacher) => teacher.id);
  const demoAdmin = await db.user.findUnique({ where: { email: 'admin@caresync.demo' }, select: { id: true, isActive: true } });

  const demoEnrollments = await db.enrollment.findMany({
    where: { studentId: { in: demoStudentIds } },
    select: {
      id: true,
      student: { select: { id: true } },
      classSection: { select: { id: true } },
      academicYear: { select: { id: true } },
    },
  });
  const demoEnrollmentIds = demoEnrollments.map((enrollment) => enrollment.id);
  const demoClassIds = [...new Set(demoEnrollments.map((enrollment) => enrollment.classSection.id))];
  const demoAcademicYearIds = [...new Set(demoEnrollments.map((enrollment) => enrollment.academicYear.id))];
  const demoTeachingAssignments = await db.teachingAssignment.findMany({
    where: {
      classSectionId: { in: demoClassIds },
      academicYearId: { in: demoAcademicYearIds },
      teacherId: { in: demoTeacherIds },
    },
    select: { id: true, subjectId: true },
  });
  const demoTeachingAssignmentIds = demoTeachingAssignments.map((assignment) => assignment.id);
  const demoSubjectIds = [...new Set(demoTeachingAssignments.map((assignment) => assignment.subjectId))];
  const demoConversations = await db.conversation.findMany({
    where: { studentId: { in: demoStudentIds } },
    select: { id: true },
  });

  const [enrollments, links, attendance, assignments, submissions, assessments, grades, skills, materials, timetable,
    announcements, recommendations, movements, reports, conversations, messages, payments, stars, activeAdmins] = await Promise.all([
    db.enrollment.count({ where: { id: { in: demoEnrollmentIds } } }),
    db.parentStudent.count({ where: { studentId: { in: demoStudentIds }, parentId: { in: demoParentIds }, canAccessRecords: true } }),
    db.attendance.count({ where: { studentId: { in: demoStudentIds } } }),
    db.assignment.count({ where: { classSectionId: { in: demoClassIds }, teachingAssignment: { academicYearId: { in: demoAcademicYearIds }, teacherId: { in: demoTeacherIds } } } }),
    db.assignmentSubmission.count({ where: { studentId: { in: demoStudentIds } } }),
    db.assessment.count({ where: { teachingAssignmentId: { in: demoTeachingAssignmentIds } } }),
    db.grade.count({ where: { studentId: { in: demoStudentIds } } }),
    db.skillAssessment.count({ where: { studentId: { in: demoStudentIds } } }),
    db.learningMaterial.count({ where: { teachingAssignmentId: { in: demoTeachingAssignmentIds } } }),
    db.timetableEntry.count({ where: { teachingAssignmentId: { in: demoTeachingAssignmentIds } } }),
    db.announcement.count({ where: { publishedById: demoAdmin?.id, title: 'Welcome to a new learning week' } }),
    db.parentRecommendation.count({ where: { studentId: { in: demoStudentIds } } }),
    db.arrivalDepartureEvent.count({ where: { studentId: { in: demoStudentIds } } }),
    db.weeklyReport.count({ where: { studentId: { in: demoStudentIds } } }),
    db.conversation.count({ where: { studentId: { in: demoStudentIds } } }),
    db.message.count({ where: { conversationId: { in: demoConversations.map((conversation) => conversation.id) } } }),
    db.payment.count({ where: { parentId: { in: demoParentIds } } }),
    db.starOfWeek.count({ where: { studentId: { in: demoStudentIds } } }),
    db.user.count({ where: { email: 'admin@caresync.demo', role: 'ADMIN', isActive: true } }),
  ]);

  const studentCount = demoStudents.length;
  const parentCount = demoParents.length;
  const checks: [string, number, number][] = [
    ['demo students', studentCount, 20], ['demo parents', parentCount, 20], ['demo teachers', demoTeachers.length, 7],
    ['active demo administrators', activeAdmins, 1], ['demo classes', demoClassIds.length, 2], ['demo subjects', demoSubjectIds.length, 7],
    ['demo enrollments', enrollments, studentCount], ['demo parent links', links, studentCount * 2],
    ['demo attendance records', attendance, studentCount * 3], ['demo assignments', assignments, 14],
    ['demo submissions', submissions, studentCount], ['demo assessments', assessments, 14],
    ['demo grades', grades, studentCount * 3], ['demo skill assessments', skills, studentCount * 4],
    ['demo learning materials', materials, 6], ['demo timetable entries', timetable, 14],
    ['demo announcements', announcements, 1], ['demo recommendations', recommendations, studentCount],
    ['demo arrival/departure events', movements, studentCount * 2], ['demo weekly reports', reports, studentCount],
    ['demo conversations', conversations, studentCount], ['demo messages', messages, studentCount],
    ['demo parent payments', payments, parentCount], ['demo stars of the week', stars, 2],
  ];
  const failures = checks.filter(([, actual, minimum]) => actual < minimum);
  if (failures.length) throw new Error(`Missing demo seed records: ${failures.map(([name, actual, minimum]) => `${name} ${actual}/${minimum}`).join(', ')}`);

  if (demoEnrollments.some((enrollment) => !enrollment.student.id || !enrollment.classSection.id || !enrollment.academicYear.id)) {
    throw new Error('Found a demo enrollment without linked student/class/year records.');
  }
  if (demoStudents.some((student) => new Set(student.parentLinks.map((link) => link.parentId)).size < 2
    || !['FATHER', 'MOTHER'].every((relationship) => student.parentLinks.some((link) => link.relationship === relationship)))) {
    throw new Error('Every demo student must be linked to a father and mother.');
  }
  for (let index = 0; index + 1 < 20; index += 2) {
    const first = demoStudents[index];
    const second = demoStudents[index + 1];
    if (!second || first.parentLinks.map((link) => link.parentId).sort().join(',') !== second.parentLinks.map((link) => link.parentId).sort().join(',')) {
      throw new Error(`Demo siblings ${first.studentNumber} and ${second?.studentNumber ?? 'missing'} do not share both parents.`);
    }
  }

  console.log(`Verified demo data: ${studentCount} students, ${parentCount} parents, ${demoTeachers.length} teachers, ${demoClassIds.length} classes, ${grades} student grades, ${attendance} student attendance records, ${payments} demo-parent payments.`);
}

verify().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => { await db.$disconnect(); });
