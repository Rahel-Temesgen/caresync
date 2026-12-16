import { notFound } from "next/navigation";
import { TeacherSectionPage } from "../../components/teacher-section";
import { teacherSections } from "../../lib/teacher-sections";
import { PortalGate } from "../../components/portal-auth";

export function generateStaticParams() {
  return Object.keys(teacherSections).map((section) => ({ section }));
}
export default async function SectionRoute({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!(section in teacherSections)) notFound();
  const key = section as keyof typeof teacherSections;
  return <PortalGate role="TEACHER"><TeacherSectionPage section={teacherSections[key]} activeKey={key}/></PortalGate>;
}
