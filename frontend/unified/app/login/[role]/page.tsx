import { notFound } from 'next/navigation';
import { PortalAuth } from '../../../components/portal-auth';
import { roleFromSlug } from '../../../lib/api';

export default async function RoleLoginPage({ params }: { params: Promise<{ role: string }> }) {
  const { role: slug } = await params;
  const role = roleFromSlug(slug);
  if (!role) notFound();
  return <PortalAuth role={role} />;
}
