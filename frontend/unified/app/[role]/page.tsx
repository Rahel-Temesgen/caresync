import { notFound } from 'next/navigation';
import { RoleOverview } from '../../components/role-overview';
import { StudentDashboard } from '../../components/student-dashboard';
import { roleFromSlug } from '../../lib/api';

export default async function RoleDashboardPage({ params }: { params: Promise<{ role: string }> }) {
  const { role: slug } = await params;
  const role = roleFromSlug(slug);
  if (!role) notFound();
  if (role === 'STUDENT') return <StudentDashboard />;
  return <RoleOverview role={role} />;
}
