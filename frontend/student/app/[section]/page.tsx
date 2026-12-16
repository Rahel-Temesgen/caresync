import { notFound } from "next/navigation";
import { StudentSectionPage } from "../../components/student-section";
import { studentSections } from "../../lib/student-sections";
import { PortalGate } from "../../components/portal-auth";

export function generateStaticParams() {
  return Object.keys(studentSections).map((section) => ({ section }));
}

export default async function SectionRoute({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!(section in studentSections)) notFound();
  const key = section as keyof typeof studentSections;
  return <PortalGate role="STUDENT"><StudentSectionPage section={studentSections[key]} activeKey={key}/></PortalGate>;
}
