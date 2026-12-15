export type Lang = 'en' | 'ta';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type TabId = 'home' | 'marks' | 'att' | 'events' | 'msg';

export type MarkCategory = 'in' | 'mo' | 'un' | 'sem';

export type AuthStep = 'phone' | 'otp' | 'reg';

export type EventType = 'exam' | 'sports' | 'holiday' | 'cult';

export type AlertKind = 'result' | 'absent' | 'attendance_warn' | 'arrear';

export type LocalizedText = {
  en: string;
  ta: string;
};

export interface SubjectRecord {
  code: string;
  en: string;
  ta: string;
  credits: number;
  grade: string;
  in: [number, number];
  mo: [number, number];
  un: [number, number];
  sem: [number, number];
  att: [number, number];
}

export interface PeriodDefinition {
  period: number;
  time: string;
  subjectIndex: number;
}

export interface SemesterGpaRecord {
  sem: number;
  label: LocalizedText;
  term: string;
  sgpa: number;
  cgpa: number;
  credits: number;
  status: 'published' | 'new';
}

export interface ArrearRecord {
  id: string;
  code: string;
  sem: number;
  subject: LocalizedText;
  attempt: number;
  status: 'active' | 'cleared';
  nextExamDate?: string;
  clearedTerm?: string;
  note: LocalizedText;
}

export interface ParentAlert {
  id: string;
  kind: AlertKind;
  title: LocalizedText;
  body: LocalizedText;
  time: string;
  read: boolean;
  targetTab: TabId;
}

export interface CollegeEvent {
  d: string;
  en: string;
  ta: string;
  type: EventType;
}

export interface PtmSchedule {
  date: LocalizedText;
  time: LocalizedText;
  teacher: LocalizedText;
  venue: LocalizedText;
}

export interface StaffContact {
  role: LocalizedText;
  name: LocalizedText;
  phone: string;
  isMobile: boolean;
}

export interface ExamScheduleItem {
  id: string;
  d: string;
  session: LocalizedText;
  code: string;
  subject: LocalizedText;
  kind: 'semester' | 'arrear';
  hall: LocalizedText;
  seat: string;
}

export interface TeacherFeedback {
  s: number;
  d: string;
  en: string;
  ta: string;
}

export interface SentMessage {
  id: string;
  s: number;
  m: string;
  d: string;
  queuedOffline?: boolean;
}

export interface OfflineSnapshot {
  savedAt: string;
  studentName: LocalizedText;
  reg: string;
  subjects: SubjectRecord[];
  semesters: SemesterGpaRecord[];
  arrears: ArrearRecord[];
  condonationDays: number;
  withheld: boolean;
  absentDates: Record<string, number[]>;
  absentPeriods: Record<string, number[]>;
}
