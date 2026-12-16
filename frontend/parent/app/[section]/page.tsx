import { notFound } from "next/navigation";
import { ParentSectionPage } from "../../components/parent-section";
import { parentSections } from "../../lib/parent-sections";
import { PortalGate } from "../../components/portal-auth";

export function generateStaticParams() {
  return Object.keys(parentSections).map((section) => ({ section }));
}

export default async function SectionRoute({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!(section in parentSections)) notFound();
  const key = section as keyof typeof parentSections;
  return <PortalGate role="PARENT"><ParentSectionPage section={parentSections[key]} activeKey={key}/></PortalGate>;
}
