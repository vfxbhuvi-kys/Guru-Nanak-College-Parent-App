import type { AccountUser } from '../services/api';
import type { Lang, OfflineSnapshot, ParentPortalDataset, SentMessage, ThemeMode } from '../types';

const KEYS = {
  lang: 'gnc_lang',
  theme: 'gnc_theme',
  session: 'gnc_session',
  cache: 'gnc_student_cache',
  sent: 'gnc_sent_msgs',
} as const;

export interface Session {
  token: string;
  user: AccountUser;
}

export interface StudentCache {
  dataset: ParentPortalDataset;
  savedAt: string;
}

function safeGet<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSet<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function buildSnapshot({ dataset, savedAt }: StudentCache): OfflineSnapshot {
  return {
    savedAt,
    studentName: dataset.student.name,
    reg: dataset.student.reg,
    subjects: dataset.subjects,
    semesters: dataset.semesters,
    arrears: dataset.arrears,
    condonationDays: dataset.attendance.condonationDays,
    withheld: dataset.attendance.withheld,
    absentDates: dataset.absent,
    marked: dataset.marked,
    absentPeriods: dataset.absentPeriods,
  };
}

export const storage = {
  getLang: (): Lang => safeGet<Lang>(KEYS.lang, 'en'),
  setLang: (lang: Lang) => safeSet(KEYS.lang, lang),

  getTheme: (): ThemeMode => safeGet<ThemeMode>(KEYS.theme, 'auto'),
  setTheme: (theme: ThemeMode) => safeSet(KEYS.theme, theme),

  getSession: (): Session | null => safeGet<Session | null>(KEYS.session, null),
  setSession: (session: Session) => safeSet(KEYS.session, session),

  getCache: (): StudentCache | null => safeGet<StudentCache | null>(KEYS.cache, null),
  setCache: (cache: StudentCache) => safeSet(KEYS.cache, cache),

  getSentMessages: (): SentMessage[] => safeGet<SentMessage[]>(KEYS.sent, []),
  setSentMessages: (msgs: SentMessage[]) => safeSet(KEYS.sent, msgs),

  /** On sign-out, so the next person on a shared phone sees nothing of this account. */
  clearAccount: () => {
    try {
      [KEYS.session, KEYS.cache, KEYS.sent].forEach((key) => window.localStorage.removeItem(key));
    } catch {
      // Ignore private browsing errors
    }
  },
};
