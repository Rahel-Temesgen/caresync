import { notFound } from 'next/navigation';
import { PortalGate } from '../../components/portal-auth';
import { roleFromSlug } from '../../lib/api';

export default async function RoleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ role: string }> }) {
  const { role: slug } = await params;
  const role = roleFromSlug(slug);
  if (!role) notFound();
  return <PortalGate role={role}>{children}</PortalGate>;
}
