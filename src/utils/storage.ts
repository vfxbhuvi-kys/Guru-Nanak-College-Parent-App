import type { AccountUser } from '../services/api';
import type { Lang, OfflineSnapshot, ParentPortalDataset, ThemeMode } from '../types';

const KEYS = {
  lang: 'gnc_lang',
  theme: 'gnc_theme',
  session: 'gnc_session',
  cache: 'gnc_student_cache',
  /** Written by older versions; still cleared on sign-out. */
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

  /** The admin (HOD) sign-in lasts only while the app is open; others are remembered. */
  getSession: (): Session | null => {
    try {
      const open = window.sessionStorage.getItem(KEYS.session);
      if (open) return JSON.parse(open) as Session;
    } catch {
      // Ignore private browsing errors
    }
    const saved = safeGet<Session | null>(KEYS.session, null);
    return saved?.user.role === 'hod' ? null : saved;
  },
  setSession: (session: Session) => {
    if (session.user.role !== 'hod') return safeSet(KEYS.session, session);
    try {
      window.localStorage.removeItem(KEYS.session);
      window.sessionStorage.setItem(KEYS.session, JSON.stringify(session));
    } catch {
      // Ignore private browsing errors; the sign-in then lasts until a reload.
    }
  },
  /** Removes an admin sign-in that an older version saved, and returns its token. */
  dropSavedAdmin: (): string | null => {
    const saved = safeGet<Session | null>(KEYS.session, null);
    if (saved?.user.role !== 'hod') return null;
    window.localStorage.removeItem(KEYS.session);
    return saved.token;
  },

  getCache: (): StudentCache | null => safeGet<StudentCache | null>(KEYS.cache, null),
  setCache: (cache: StudentCache) => safeSet(KEYS.cache, cache),

  /** On sign-out, so the next person on a shared phone sees nothing of this account. */
  clearAccount: () => {
    try {
      [KEYS.session, KEYS.cache, KEYS.sent].forEach((key) => window.localStorage.removeItem(key));
      window.sessionStorage.removeItem(KEYS.session);
    } catch {
      // Ignore private browsing errors
    }
  },
};
