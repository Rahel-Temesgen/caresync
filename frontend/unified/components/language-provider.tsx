'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type Language = 'en' | 'am';
type LanguageContextValue = { language: Language; setLanguage: (language: Language) => void; t: (key: string) => string };
const LanguageContext = createContext<LanguageContextValue | null>(null);
const translations: Record<string, Record<Language, string>> = {
  'Student': { en: 'Student', am: 'ተማሪ' }, 'Parent': { en: 'Parent', am: 'ወላጅ' }, 'Teacher': { en: 'Teacher', am: 'መምህር' }, 'Admin': { en: 'Admin', am: 'አስተዳዳሪ' },
  'Overview': { en: 'Overview', am: 'አጠቃላይ እይታ' }, 'My children': { en: 'My children', am: 'ልጆቼ' }, 'Attendance': { en: 'Attendance', am: 'መገኘት' },
  'Homework & assignments': { en: 'Homework & assignments', am: 'የቤት ሥራ እና ተግባራት' }, 'Recommendations': { en: 'Recommendations', am: 'ምክረ ሐሳቦች' },
  'Arrival & departure': { en: 'Arrival & departure', am: 'መግቢያ እና መውጫ' }, 'Behavior reports': { en: 'Behavior reports', am: 'የባህሪ ሪፖርቶች' },
  'Fees': { en: 'Fees', am: 'ክፍያዎች' }, 'Star of the Week': { en: 'Star of the Week', am: 'የሳምንቱ ኮከብ' }, 'Weekly report': { en: 'Weekly report', am: 'ሳምንታዊ ሪፖርት' },
  'Teacher messages': { en: 'Teacher messages', am: 'የመምህር መልዕክቶች' }, 'Feedback to school': { en: 'Feedback to school', am: 'ለትምህርት ቤቱ አስተያየት' },
  'My classes': { en: 'My classes', am: 'ክፍሎቼ' }, 'Timetable': { en: 'Timetable', am: 'የጊዜ ሰሌዳ' }, 'Learning materials': { en: 'Learning materials', am: 'የትምህርት መርጃዎች' },
  'Grades & assessments': { en: 'Grades & assessments', am: 'ውጤቶች እና ምዘናዎች' }, 'Announcements': { en: 'Announcements', am: 'ማስታወቂያዎች' }, 'Reports': { en: 'Reports', am: 'ሪፖርቶች' },
  'Sign in': { en: 'Sign in', am: 'ግባ' }, 'Sign out': { en: 'Sign out', am: 'ውጣ' }, 'Welcome back': { en: 'Welcome back', am: 'እንኳን ደህና መጡ' },
  'Email address': { en: 'Email address', am: 'የኢሜይል አድራሻ' }, 'Password': { en: 'Password', am: 'የይለፍ ቃል' }, 'All portals': { en: 'All portals', am: 'ወደ ሁሉም ፖርታሎች' },
  'School overview': { en: 'School overview', am: 'የትምህርት ቤቱ አጠቃላይ እይታ' }, 'Your family overview': { en: 'Your family overview', am: 'የቤተሰብዎ አጠቃላይ እይታ' },
  'Your teaching overview': { en: 'Your teaching overview', am: 'የማስተማር አጠቃላይ እይታ' }, 'Dark mode': { en: 'Dark mode', am: 'ጨለማ ገጽታ' }, 'Light mode': { en: 'Light mode', am: 'ብርሃን ገጽታ' },
  'Your learning space': { en: 'Your learning space', am: 'የትምህርት ቦታዎ' }, 'Your family connection': { en: 'Your family connection', am: 'የቤተሰብ ግንኙነትዎ' }, 'Your teaching workspace': { en: 'Your teaching workspace', am: 'የማስተማር ቦታዎ' }, 'Your school controls': { en: 'Your school controls', am: 'የትምህርት ቤት አስተዳደር' },
  'See your classes, assignments, timetable, and learning progress.': { en: 'See your classes, assignments, timetable, and learning progress.', am: 'ክፍሎችዎን፣ ተግባራትን፣ የጊዜ ሰሌዳን እና የትምህርት እድገትን ይመልከቱ።' },
  'Stay up to date with your child’s school life and progress.': { en: 'Stay up to date with your child’s school life and progress.', am: 'የልጅዎን የትምህርት ቤት ሕይወት እና እድገት ይከታተሉ።' },
  'Manage classroom work, attendance, and student learning.': { en: 'Manage classroom work, attendance, and student learning.', am: 'የክፍል ሥራን፣ መገኘትን እና የተማሪዎችን ትምህርት ያስተዳድሩ።' },
  'Manage school accounts, people, and academic information.': { en: 'Manage school accounts, people, and academic information.', am: 'የትምህርት ቤቱን መለያዎች፣ ሰዎች እና የትምህርት መረጃ ያስተዳድሩ።' },
  'Secure school access': { en: 'Secure school access', am: 'የተጠበቀ የትምህርት ቤት መግቢያ' }, 'YOUR SCHOOL, IN SYNC': { en: 'YOUR SCHOOL, IN SYNC', am: 'ትምህርት ቤትዎ በአንድነት' },
  'A brighter way to': { en: 'A brighter way to', am: 'የተሻለ መንገድ' }, 'stay connected.': { en: 'stay connected.', am: 'ተገናኝተው ለመቆየት።' },
  'Learning, family, teaching, and school management come together in one place. Choose your CareSync space to sign in.': { en: 'Learning, family, teaching, and school management come together in one place. Choose your CareSync space to sign in.', am: 'ትምህርት፣ ቤተሰብ፣ ማስተማር እና የትምህርት ቤት አስተዳደር በአንድ ቦታ ይገናኛሉ። ለመግባት የCareSync ክፍልዎን ይምረጡ።' },
  'Choose your CareSync portal': { en: 'Choose your CareSync portal', am: 'የCareSync ፖርታልዎን ይምረጡ' }, 'Your school manages your account and learning records.': { en: 'Your school manages your account and learning records.', am: 'ትምህርት ቤትዎ መለያዎን እና የትምህርት መዝገቦችዎን ያስተዳድራል።' },
  'Assignments': { en: 'Assignments', am: 'ተግባራት' }, 'My profile': { en: 'My profile', am: 'የግል መረጃዬ' }, 'Notifications': { en: 'Notifications', am: 'ማሳወቂያዎች' },
  'Academic progress': { en: 'Academic progress', am: 'የትምህርት እድገት' }, 'Next deadline': { en: 'Next deadline', am: 'ቀጣይ የማስረከቢያ ቀን' }, 'Today’s timetable': { en: 'Today’s timetable', am: 'የዛሬ የጊዜ ሰሌዳ' }, 'Coming up': { en: 'Coming up', am: 'ቀጣይ የሚመጡ' }, 'School announcements': { en: 'School announcements', am: 'የትምህርት ቤት ማስታወቂያዎች' },
  'Loading your school overview…': { en: 'Loading your school overview…', am: 'የትምህርት ቤት አጠቃላይ መረጃ በመጫን ላይ…' }, 'Loading': { en: 'Loading', am: 'በመጫን ላይ' }, 'Mark completed': { en: 'Mark completed', am: 'እንደተጠናቀቀ ምልክት አድርግ' },
  'Your classes, assignments, and learning progress.': { en: 'Your classes, assignments, and learning progress.', am: 'የክፍሎችዎ፣ ተግባራትዎ እና የትምህርት እድገትዎ መረጃ።' },
  'School updates and information for your family.': { en: 'School updates and information for your family.', am: 'የትምህርት ቤት ዜናዎች እና የቤተሰብዎ መረጃ።' },
  'Your classes, schedules, and learning tools.': { en: 'Your classes, schedules, and learning tools.', am: 'የክፍሎችዎ፣ የጊዜ ሰሌዳዎ እና የትምህርት መሣሪያዎች መረጃ።' },
  'School records, people, and academic settings.': { en: 'School records, people, and academic settings.', am: 'የትምህርት ቤት መዝገቦች፣ ሰዎች እና የትምህርት ቅንብሮች።' },
  'Checking your account…': { en: 'Checking your account…', am: 'መለያዎን በማረጋገጥ ላይ…' },
  'Your school manages CareSync accounts. Contact your school administrator if you need access.': { en: 'Your school manages CareSync accounts. Contact your school administrator if you need access.', am: 'የCareSync መለያዎችን ትምህርት ቤትዎ ያስተዳድራል። መዳረሻ ከፈለጉ የትምህርት ቤት አስተዳዳሪን ያነጋግሩ።' },
  'Administrator navigation': { en: 'Administrator navigation', am: 'የአስተዳዳሪ ማውጫ' }, 'Admin portal': { en: 'Admin portal', am: 'የአስተዳዳሪ ፖርታል' },
  'Students': { en: 'Students', am: 'ተማሪዎች' }, 'Parents': { en: 'Parents', am: 'ወላጆች' }, 'Teachers': { en: 'Teachers', am: 'መምህራን' }, 'Administrators': { en: 'Administrators', am: 'አስተዳዳሪዎች' },
  'Classes & sections': { en: 'Classes & sections', am: 'ክፍሎች እና ምድቦች' }, 'Academic years': { en: 'Academic years', am: 'የትምህርት ዓመታት' }, 'Subjects': { en: 'Subjects', am: 'ትምህርቶች' },
  'Student accounts': { en: 'Student accounts', am: 'የተማሪ መለያዎች' },
  'School structure': { en: 'School structure', am: 'የትምህርት ቤት መዋቅር' }, 'School reports': { en: 'School reports', am: 'የትምህርት ቤት ሪፖርቶች' },
  'Parent feedback': { en: 'Parent feedback', am: 'የወላጆች አስተያየት' }, 'Teacher attendance': { en: 'Teacher attendance', am: 'የመምህራን መገኘት' }, 'Extracurriculars': { en: 'Extracurriculars', am: 'ከመደበኛ ትምህርት ውጭ እንቅስቃሴዎች' },
  'Teacher activity': { en: 'Teacher activity', am: 'የመምህር እንቅስቃሴ' }, 'Fees & payments': { en: 'Fees & payments', am: 'ክፍያዎች እና ክፍያ መዝገቦች' }, 'Add': { en: 'Add', am: 'ጨምር' }, 'class': { en: 'class', am: 'ክፍል' }, 'subject': { en: 'subject', am: 'ትምህርት' }, 'student': { en: 'student', am: 'ተማሪ' }, 'parent': { en: 'parent', am: 'ወላጅ' }, 'teacher': { en: 'teacher', am: 'መምህር' }, 'administrator': { en: 'administrator', am: 'አስተዳዳሪ' },
  'Student number': { en: 'Student number', am: 'የተማሪ ቁጥር' }, 'First name': { en: 'First name', am: 'ስም' }, 'Last name': { en: 'Last name', am: 'የአባት ስም' }, 'Preferred name': { en: 'Preferred name', am: 'የሚመርጡት ስም' }, 'Date of birth': { en: 'Date of birth', am: 'የትውልድ ቀን' }, 'Profile note': { en: 'Profile note', am: 'የመገለጫ ማስታወሻ' }, 'Student login email': { en: 'Student login email', am: 'የተማሪ መግቢያ ኢሜይል' }, 'Login password (10+ characters)': { en: 'Login password (10+ characters)', am: 'የመግቢያ ይለፍ ቃል (10+ ቁምፊዎች)' },
  'Full name': { en: 'Full name', am: 'ሙሉ ስም' }, 'Email': { en: 'Email', am: 'ኢሜይል' }, 'Temporary password': { en: 'Temporary password', am: 'ጊዜያዊ የይለፍ ቃል' }, 'Phone': { en: 'Phone', am: 'ስልክ' }, 'Employee number': { en: 'Employee number', am: 'የሰራተኛ ቁጥር' }, 'Title': { en: 'Title', am: 'ርዕስ' }, 'Class name': { en: 'Class name', am: 'የክፍል ስም' }, 'Grade level': { en: 'Grade level', am: 'የክፍል ደረጃ' }, 'Section code': { en: 'Section code', am: 'የምድብ ኮድ' }, 'Subject code': { en: 'Subject code', am: 'የትምህርት ኮድ' }, 'Subject name': { en: 'Subject name', am: 'የትምህርት ስም' },
  'Save': { en: 'Save', am: 'አስቀምጥ' }, 'Cancel': { en: 'Cancel', am: 'ሰርዝ' }, 'Saving…': { en: 'Saving…', am: 'በማስቀመጥ ላይ…' }, 'Uploading…': { en: 'Uploading…', am: 'በመጫን ላይ…' }, 'Upload and share': { en: 'Upload and share', am: 'ጫን እና አጋራ' }, 'Download learning material': { en: 'Download learning material', am: 'የትምህርት መርጃውን አውርድ' }, 'Preparing download…': { en: 'Preparing download…', am: 'ለማውረድ በማዘጋጀት ላይ…' },
  'Present': { en: 'Present', am: 'ተገኝቷል' }, 'Absent': { en: 'Absent', am: 'አልተገኘም' }, 'Late': { en: 'Late', am: 'ዘግይቷል' }, 'Excused': { en: 'Excused', am: 'በምክንያት ቀርቷል' },
  'Homework & classwork': { en: 'Homework & classwork', am: 'የቤት ሥራ እና የክፍል ሥራ' }, 'Feedback & recommendations': { en: 'Feedback & recommendations', am: 'አስተያየት እና ምክሮች' }, 'Profile': { en: 'Profile', am: 'መገለጫ' },
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  useEffect(() => {
    const stored = window.localStorage.getItem('caresync-language');
    if (stored === 'am' || stored === 'en') setLanguageState(stored);
  }, []);
  useEffect(() => { document.documentElement.lang = language; document.documentElement.dataset.language = language; }, [language]);
  const setLanguage = useCallback((next: Language) => { setLanguageState(next); window.localStorage.setItem('caresync-language', next); }, []);
  const t = useCallback((key: string) => translations[key]?.[language] ?? key, [language]);
  return <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
export function LanguageSelector() {
  const { language, setLanguage } = useLanguage();
  return <label className="language-select-label"><span className="sr-only">Language</span><select className="language-select" aria-label="Language" value={language} onChange={(event) => setLanguage(event.target.value as Language)}><option value="en">English</option><option value="am">አማርኛ</option></select></label>;
}
