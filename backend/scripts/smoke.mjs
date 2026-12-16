const base = (process.env.API_BASE_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');
const password = process.env.DEMO_PASSWORD || 'CareSyncDemo26!';

async function signIn(email, role) {
  const response = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  if (!response.ok) throw new Error(`${role} login failed: ${response.status} ${await response.text()}`);
  const body = await response.json();
  if (body.user.role !== role) throw new Error(`${email} returned role ${body.user.role}, expected ${role}.`);
  const cookie = response.headers.getSetCookie().map((x) => x.split(';')[0]).join('; ');
  return { cookie, csrf: body.csrfToken };
}

async function request(path, auth, expected = 200, method = 'GET', body) {
  const headers = auth ? { Cookie: auth.cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(auth.csrf ? { 'X-CSRF-Token': auth.csrf } : {}) } : {};
  const response = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'include' });
  if (response.status !== expected) throw new Error(`${path}: expected ${expected}, received ${response.status}: ${await response.text()}`);
  return response.status === 204 ? null : response.json();
}

async function main() {
  await request('/student/me', null, 401);
  const student = await signIn('student.01@caresync.demo', 'STUDENT');
  const studentProfile = await request('/student/me', student);
  if (!studentProfile.id) throw new Error('Student endpoint did not return a canonical student ID.');
  for (const path of ['/student/me/dashboard', '/student/me/attendance', '/student/me/assignments', '/student/me/materials', '/student/me/timetable', '/student/me/announcements', '/student/me/progress', '/student/me/notifications', '/student/me/weekly-report']) await request(path, student);
  await request('/auth/logout', { cookie: student.cookie, csrf: '' }, 403, 'POST', {});
  const notifications = await request('/student/me/notifications', student);
  if (notifications[0]) await request(`/student/me/notifications/${notifications[0].id}/read`, student, 200, 'PATCH', {});
  await request('/admin/reports', student, 403);
  await request('/teacher/me/conversations', student, 403);

  const parent = await signIn('parent.01@caresync.demo', 'PARENT');
  const children = await request('/parent/me/children', parent);
  if (!Array.isArray(children) || children.length < 1) throw new Error('Parent account has no linked children.');
  const firstChild = children[0].id;
  const unrelatedStudent = await signIn('student.03@caresync.demo', 'STUDENT');
  const unrelatedProfile = await request('/student/me', unrelatedStudent);
  await request(`/parent/me/children/${firstChild}/dashboard`, parent);
  await request(`/parent/me/children/${firstChild}/attendance`, parent);
  await request(`/parent/me/children/${firstChild}/assignments`, parent);
  await request(`/parent/me/children/${firstChild}/recommendations`, parent);
  await request(`/parent/me/children/${firstChild}/arrival-departure`, parent);
  await request(`/parent/me/children/${firstChild}/fees`, parent);
  await request(`/parent/me/children/${firstChild}/star-of-week`, parent);
  await request(`/parent/me/children/${firstChild}/weekly-report`, parent);
  await request(`/parent/me/children/${firstChild}/teachers`, parent);
  await request('/parent/me/feedback', parent);
  await request('/parent/me/conversations', parent);
  await request(`/parent/me/children/${unrelatedProfile.id}/dashboard`, parent, 404);

  const teacher = await signIn('teacher.01@caresync.demo', 'TEACHER');
  const teacherClasses = await request('/teacher/me/classes', teacher);
  if (!Array.isArray(teacherClasses) || !teacherClasses.length) throw new Error('Teacher account has no class assignment.');
  await request(`/teacher/me/classes/${teacherClasses[0].classSectionId}/students`, teacher);
  await request('/teacher/me/assignments', teacher);
  await request('/teacher/me/materials', teacher);
  await request('/teacher/me/assessments', teacher);
  await request('/teacher/me/reports', teacher);
  await request('/teacher/me/teaching-assignments', teacher);
  await request('/teacher/me/activities', teacher);
  await request('/teacher/me/attendance', teacher);

  const admin = await signIn('admin@caresync.demo', 'ADMIN');
  const summary = await request('/admin/reports', admin);
  if (summary.counts.students < 20 || summary.counts.parents < 20 || summary.counts.teachers < 7) throw new Error('Admin report counts do not match the fictional demo seed.');
  await request('/admin/parent-feedback', admin);
  await request('/admin/teacher-attendance', admin);
  await request('/admin/student-activities', admin);
  await request('/admin/teacher-activities', admin);
  console.log('CareSync API smoke check passed: auth, role gates, student reads, parent-child isolation, teacher scope, and admin counts.');
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
