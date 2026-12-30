import type { EventType, LocalizedText, ParentPortalDataset } from '../types';

export interface AccountUser {
  username: string;
  role: 'teacher' | 'student' | 'hod';
  name: LocalizedText;
  /** A first or reset password: nothing opens until it is replaced. */
  mustChange?: boolean;
}

export interface ClassRef {
  year: number;
  section: string;
}

export interface Account {
  id: number;
  username: string;
  role: AccountUser['role'];
  name: string;
  year: number | null;
  section: string | null;
  classes: ClassRef[];
}

export type Missed = ClassRef & { date: string; periods: number[]; teacher: string };

export type Dept = 'office' | 'exam' | 'accounts' | 'library' | 'department' | 'principal' | 'other';
export type Rating = 'good' | 'okay' | 'bad';
export type Purpose = 'marksheet' | 'tc' | 'degree' | 'other';
export type VisitResult = 'got' | 'again' | 'not';

export interface VisitInput {
  name: string;
  regNo: string;
  passedYear: number;
  department: string;
  purpose: Purpose;
  stops: Array<{ dept: Dept; rating: Rating }>;
  result: VisitResult;
  comment: string;
  /** Hidden from people; the server drops anything that fills it. */
  website: string;
}

export interface VisitSummary {
  total: number;
  notSameDay: number;
  scores: Array<{ dept: Dept; good: number; okay: number; bad: number }>;
  replies: Array<Omit<VisitInput, 'website'> & { id: number; at: string }>;
}

export interface ClassStudent {
  id: number;
  reg: string;
  roll: number;
  name: LocalizedText;
  /** period -> present, only for recorded periods */
  periods: Record<string, boolean>;
  /** Attendance over every recorded period; null when none is recorded. */
  overallPct: number | null;
}

export type ClassMarkRow = Omit<ClassStudent, 'periods' | 'overallPct'> &
  Pick<SubjectMarks, 'in' | 'mo' | 'un' | 'sem'>;

export type ReportRow = Omit<ClassStudent, 'periods' | 'overallPct'> & {
  present: number;
  total: number;
  pct: number | null;
};

export interface Exam {
  id: number;
  date: string;
  session: 'FN' | 'AN';
  hall: string;
  code: string;
  en: string;
  ta: string;
}

export interface Notice {
  id: number;
  kind: EventType;
  date: string;
  title: string;
  time: string;
  venue: string;
}

export interface SubjectMarks {
  code: string;
  en: string;
  ta: string;
  in: number | null;
  mo: number | null;
  un: number | null;
  sem: number | null;
}

export interface FeedbackMessage {
  id: number;
  from: 'teacher' | 'student';
  name: LocalizedText;
  subject: string | null;
  text: string;
  at: string;
}

export interface InboxStudent {
  id: number;
  reg: string;
  roll: number;
  name: LocalizedText;
  count: number;
  awaitingReply: boolean;
}

export class ApiError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

let authToken = '';
let onSignedOut = () => {};

export function setAuthToken(token: string) {
  authToken = token;
}

/** Called when the server no longer accepts the session. */
export function setSignedOutHandler(handler: () => void) {
  onSignedOut = handler;
}

async function post<T>(action: string, body: unknown = {}): Promise<T> {
  const res = await fetch(`/api/portal?action=${action}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && action !== 'login') onSignedOut();
    throw new ApiError(res.status, data.error ?? 'server_error');
  }
  return data as T;
}

export const api = {
  login: (username: string, password: string) =>
    post<{ token: string; user: AccountUser }>('login', { username, password }),
  logout: () => post('logout'),
  changePassword: (oldPassword: string, newPassword: string) => post('changePassword', { oldPassword, newPassword }),
  accountList: (query: string) => post<{ accounts: Account[] }>('accountList', { query }),
  resetPassword: (userId: number, password: string) => post('resetPassword', { userId, password }),
  teacherAdd: (input: { username: string; name: string; password: string; classes: ClassRef[] }) =>
    post('teacherAdd', input),
  teacherClasses: (userId: number, classes: ClassRef[]) => post('teacherClasses', { userId, classes }),
  missed: () => post<{ missed: Missed[] }>('missed'),
  visitSubmit: (input: VisitInput) => post('visitSubmit', input),
  visitList: (from: string, to: string) => post<VisitSummary>('visitList', { from, to }),
  portal: () => post<ParentPortalDataset>('portal'),
  pushKey: () => post<{ key: string | null }>('pushKey'),
  pushSubscribe: (subscription: PushSubscriptionJSON, lang: string) =>
    post('pushSubscribe', { ...subscription, lang }),
  pushUnsubscribe: (endpoint: string) => post('pushUnsubscribe', { endpoint }),
  classList: (year: number, section: string, date?: string) =>
    post<{ students: ClassStudent[] }>('classList', { year, section, date }),
  saveAttendance: (input: {
    year: number;
    section: string;
    date: string;
    periods: number[];
    entries: Array<{ studentId: number; present: boolean }>;
  }) => post('saveAttendance', input),
  studentMarks: (studentId: number) =>
    post<{ subjects: SubjectMarks[] }>('studentMarks', { studentId }),
  saveMarks: (studentId: number, marks: Array<Omit<SubjectMarks, 'en' | 'ta'>>) =>
    post('saveMarks', { studentId, marks }),
  classMarks: (year: number, section: string, code: string) =>
    post<{ students: ClassMarkRow[] }>('classMarks', { year, section, code }),
  saveClassMarks: (input: {
    year: number;
    section: string;
    code: string;
    entries: Array<{ studentId: number } & Pick<SubjectMarks, 'in' | 'mo' | 'un' | 'sem'>>;
  }) => post('saveClassMarks', input),
  report: (year: number, section: string, from: string, to: string) =>
    post<{ students: ReportRow[] }>('report', { year, section, from, to }),
  examList: (year: number) =>
    post<{ exams: Exam[]; subjects: Array<{ code: string; en: string; ta: string }> }>('examList', { year }),
  examAdd: (input: { year: number; subject: string; date: string; session: string; hall: string }) =>
    post('examAdd', input),
  examDelete: (id: number) => post('examDelete', { id }),
  noticeList: () => post<{ notices: Notice[] }>('noticeList'),
  noticeAdd: (input: Omit<Notice, 'id'>) => post('noticeAdd', input),
  noticeDelete: (id: number) => post('noticeDelete', { id }),
  /** Without an id, every alert is marked read. */
  alertsRead: (id?: string) => post('alertsRead', { id }),
  /** A student omits studentId: the server only ever gives them their own thread. */
  feedbackList: (studentId?: number) =>
    post<{ messages: FeedbackMessage[] }>('feedbackList', { studentId }),
  feedbackSend: (input: { text: string; studentId?: number; subject?: string }) =>
    post('feedbackSend', input),
  feedbackInbox: (year: number, section: string) =>
    post<{ students: InboxStudent[] }>('feedbackInbox', { year, section }),
};
