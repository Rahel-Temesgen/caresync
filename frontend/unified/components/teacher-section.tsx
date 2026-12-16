'use client';

import { RoleDataSection } from './role-data-section';
import type { teacherSections } from '../lib/teacher-sections';

type SectionKey = keyof typeof teacherSections;
export function TeacherSectionPage({ section, activeKey }: { section: (typeof teacherSections)[SectionKey]; activeKey: SectionKey }) {
  return <RoleDataSection role="TEACHER" activeKey={activeKey} title={section.title} description={section.description} empty={section.empty} />;
}
