import type { LocalizedText, ParentPortalDataset } from '../types';

export interface AccountUser {
  username: string;
  role: 'teacher' | 'student';
  name: LocalizedText;
}

export interface ClassStudent {
  id: number;
  reg: string;
  roll: number;
  name: LocalizedText;
  /** period -> present, only for recorded periods */
  periods: Record<string, boolean>;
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
  portal: () => post<ParentPortalDataset>('portal'),
  classList: (year: number, section: string, date: string) =>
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
