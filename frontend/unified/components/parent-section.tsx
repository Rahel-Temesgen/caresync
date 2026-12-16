'use client';

import { RoleDataSection } from './role-data-section';
import type { parentSections } from '../lib/parent-sections';

type SectionKey = keyof typeof parentSections;
export function ParentSectionPage({ section, activeKey }: { section: (typeof parentSections)[SectionKey]; activeKey: SectionKey }) {
  return <RoleDataSection role="PARENT" activeKey={activeKey} title={section.title} description={section.description} empty={section.empty} />;
}
