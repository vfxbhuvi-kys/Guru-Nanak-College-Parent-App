export type Lang = 'en' | 'ta';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type UserRole = 'parent' | 'teacher';

export type TabId =
  | 'home'
  | 'marks'
  | 'att'
  | 'cgpa'
  | 'backlogs'
  | 'exams'
  | 'ptm'
  | 'calendar'
  | 'alerts'
  | 'contacts'
  | 'feedback'
  | 'admin';

export type MarkCategory = 'in' | 'mo' | 'un' | 'sem';

export type EventType = 'exam' | 'sports' | 'holiday' | 'cult';

export type AlertKind = 'result' | 'absent' | 'attendance_warn' | 'arrear';

export type LocalizedText = {
  en: string;
  ta: string;
};

export interface StudentProfile {
  name: LocalizedText;
  initials: string;
  dept: LocalizedText;
  year: LocalizedText;
  roll: string;
  reg: string;
}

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

export interface AttendancePolicyInfo {
  condonationDays: number;
  condonationNote: LocalizedText;
  withheld: boolean;
}

/**
 * Normalized data contract consumed by every UI view in the app.
 * Future database integrations (REST, Supabase, Firebase, etc.) map into this shape.
 */
export interface ParentPortalDataset {
  college: LocalizedText;
  student: StudentProfile;
  subjects: SubjectRecord[];
  periods: PeriodDefinition[];
  absentPeriods: Record<string, number[]>;
  semesters: SemesterGpaRecord[];
  arrears: ArrearRecord[];
  initialAlerts: ParentAlert[];
  classAvg: Record<MarkCategory, number>;
  attendance: AttendancePolicyInfo;
  absent: Record<string, number[]>;
  holidays: Record<string, LocalizedText>;
  today: string;
  events: CollegeEvent[];
  ptmInfo: PtmSchedule;
  examTimetable: ExamScheduleItem[];
  contacts: StaffContact[];
  teacherFb: TeacherFeedback[];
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

/**
 * Shape for future external database / backend API responses.
 */
export interface ExternalDbPayload {
  college_name_en?: string;
  college_name_ta?: string;
  student?: {
    name_en?: string;
    name_ta?: string;
    initials?: string;
    dept_en?: string;
    dept_ta?: string;
    year_en?: string;
    year_ta?: string;
    roll_no?: string;
    register_no?: string;
  };
  subjects?: SubjectRecord[];
  periods?: PeriodDefinition[];
  absent_periods?: Record<string, number[]>;
  semesters?: SemesterGpaRecord[];
  arrears?: ArrearRecord[];
  alerts?: ParentAlert[];
  class_avg?: Record<MarkCategory, number>;
  attendance_policy?: {
    condonation_days?: number;
    condonation_note_en?: string;
    condonation_note_ta?: string;
    withheld?: boolean;
  };
  absent_dates?: Record<string, number[]>;
  holidays?: Record<string, LocalizedText>;
  today?: string;
  events?: CollegeEvent[];
  ptm_info?: PtmSchedule;
  exam_timetable?: ExamScheduleItem[];
  contacts?: StaffContact[];
  teacher_feedback?: TeacherFeedback[];
}

export interface ParentDataSource {
  authenticateParent(username: string, password: string): Promise<string | null>;
  authenticateTeacher(username: string, password: string): Promise<boolean>;
  fetchPortalData(regNo: string): Promise<ParentPortalDataset>;
  saveTeacherStudentUpdate(
    regNo: string,
    updated: ParentPortalDataset
  ): Promise<void>;
  resetTeacherStudentUpdate(regNo: string): Promise<ParentPortalDataset>;
  sendMessage(regNo: string, subjectIndex: number, text: string): Promise<void>;
}
