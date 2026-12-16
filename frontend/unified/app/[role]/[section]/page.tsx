import { notFound } from 'next/navigation';
import { ParentSectionPage } from '../../../components/parent-section';
import { TeacherSectionPage } from '../../../components/teacher-section';
import { AdminSectionPage } from '../../../components/admin-section';
import { parentSections } from '../../../lib/parent-sections';
import { teacherSections } from '../../../lib/teacher-sections';
import { adminSections } from '../../../lib/admin-sections';
import { StudentSectionPage } from '../../../components/student-section';
import { studentSections } from '../../../lib/student-sections';
import { roleFromSlug } from '../../../lib/api';

export default async function RoleSectionPage({ params }: { params: Promise<{ role: string; section: string }> }) {
  const { role: slug, section } = await params;
  const role = roleFromSlug(slug);
  if (!role) notFound();
  if (role === 'STUDENT') {
    if (!(section in studentSections)) notFound();
    const key = section as keyof typeof studentSections;
    return <StudentSectionPage section={studentSections[key]} activeKey={key} />;
  }
  if (role === 'PARENT') {
    if (!(section in parentSections)) notFound();
    const key = section as keyof typeof parentSections;
    return <ParentSectionPage section={parentSections[key]} activeKey={key} />;
  }
  if (role === 'TEACHER') {
    if (!(section in teacherSections)) notFound();
    const key = section as keyof typeof teacherSections;
    return <TeacherSectionPage section={teacherSections[key]} activeKey={key} />;
  }
  if (!(section in adminSections)) notFound();
  const key = section as keyof typeof adminSections;
  return <AdminSectionPage section={adminSections[key]} activeKey={key} />;
}
