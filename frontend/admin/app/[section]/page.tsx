import { notFound } from "next/navigation";
import { AdminSectionPage } from "../../components/admin-section";
import { adminSections } from "../../lib/admin-sections";

export function generateStaticParams() {
  return Object.keys(adminSections).map((section) => ({ section }));
}
export default async function SectionRoute({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!(section in adminSections)) notFound();
  const key = section as keyof typeof adminSections;
  return <AdminSectionPage section={adminSections[key]} activeKey={key}/>;
}
