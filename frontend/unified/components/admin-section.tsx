"use client";
import Link from "next/link";
import { Bell, BookOpen, CalendarDays, FileText, GraduationCap, House, Megaphone, Settings, UsersRound } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import type { adminSections } from "../lib/admin-sections";
import { AdminRecordManager } from "./admin-record-manager";
import { AdminOperationsSection } from "./admin-operations-section";
import { useLanguage } from "./language-provider";

type SectionKey = keyof typeof adminSections;
const links: { href: string; label: string; icon: typeof House; key?: SectionKey }[] = [
  { href: "/admin/", label: "Overview", icon: House },
  { href: "/admin/students", label: "Students", icon: UsersRound, key: "students" },
  { href: "/admin/parents", label: "Parents", icon: UsersRound, key: "parents" },
  { href: "/admin/teachers", label: "Teachers", icon: UsersRound, key: "teachers" },
  { href: "/admin/administrators", label: "Administrators", icon: Settings, key: "administrators" },
  { href: "/admin/classes", label: "Classes & sections", icon: GraduationCap, key: "classes" },
  { href: "/admin/academic-years", label: "Academic years", icon: CalendarDays, key: "academic-years" },
  { href: "/admin/subjects", label: "Subjects", icon: BookOpen, key: "subjects" },
  { href: "/admin/accounts", label: "Student accounts", icon: Settings, key: "accounts" },
  { href: "/admin/announcements", label: "School announcements", icon: Megaphone, key: "announcements" },
  { href: "/admin/school-structure", label: "School structure", icon: GraduationCap, key: "school-structure" },
  { href: "/admin/reports", label: "School reports", icon: FileText, key: "reports" },
  { href: "/admin/profile", label: "Administrator profile", icon: UsersRound, key: "profile" },
  { href: "/admin/notifications", label: "Notifications", icon: Bell, key: "notifications" },
  { href: "/admin/parent-feedback", label: "Parent feedback", icon: FileText, key: "parent-feedback" },
  { href: "/admin/teacher-attendance", label: "Teacher attendance", icon: CalendarDays, key: "teacher-attendance" },
  { href: "/admin/student-activities", label: "Extracurriculars", icon: GraduationCap, key: "student-activities" },
  { href: "/admin/teacher-activities", label: "Teacher activity", icon: FileText, key: "teacher-activities" },
  { href: "/admin/fees", label: "Fees & payments", icon: Settings, key: "fees" },
];
export function AdminSectionPage({ section, activeKey }: { section: (typeof adminSections)[SectionKey]; activeKey: SectionKey }) {
  const { t } = useLanguage();
  return <div className="app-shell"><aside className="sidebar"><Link className="brand" href="/admin/"><span className="brand-mark">C.</span><span>caresync</span></Link><p className="role-label">{t('Admin').toUpperCase()} PORTAL</p><nav className="nav-list" aria-label={t('Administrator navigation')}>{links.map(({ href, label, icon: Icon, key }) => <Link href={href} className={key === activeKey ? "nav-link active" : "nav-link"} aria-current={key === activeKey ? "page" : undefined} key={href}><Icon size={18} strokeWidth={1.8}/><span>{t(label)}</span></Link>)}</nav></aside>
  <main className="main-content"><header className="topbar"><div className="breadcrumb"><Link href="/admin/">{t('Admin')} portal</Link><span>/</span>{t(section.title)}</div><div className="top-actions"><ThemeToggle /><Link className="icon-button" href="/admin/notifications" aria-label={t('View notifications')}><Bell size={18}/></Link></div></header><section className="greeting-block"><h1>{t(section.title)}</h1></section>{activeKey === "students" || activeKey === "parents" || activeKey === "teachers" || activeKey === "classes" || activeKey === "subjects" || activeKey === "administrators" ? <AdminRecordManager kind={activeKey}/> : ['accounts','announcements','academic-years','school-structure','reports','parent-feedback','teacher-attendance','student-activities','fees','teacher-activities'].includes(activeKey) ? <AdminOperationsSection kind={activeKey as 'accounts' | 'announcements' | 'academic-years' | 'school-structure' | 'reports' | 'parent-feedback' | 'teacher-attendance' | 'student-activities' | 'fees' | 'teacher-activities'} title={section.title} description={section.description} empty={section.empty}/> : <section className="content-panel section-empty"><span className="empty-state-icon"><Settings size={19}/></span><p>{t(section.empty)}</p></section>}</main></div>;
}

