import { COLLEGE_DATA } from '../data/collegeData';
import type {
  Lang,
  OfflineSnapshot,
  ParentAlert,
  PtmChoice,
  SentMessage,
  ThemeMode,
} from '../types';

const KEYS = {
  lang: 'gnc_lang',
  logged: 'gnc_logged',
  phone: 'gnc_phone',
  photo: 'gnc_photo',
  sent: 'gnc_sent_msgs',
  theme: 'gnc_theme',
  alerts: 'gnc_alerts_v3',
  snapshot: 'gnc_offline_snapshot_v3',
  resultBanner: 'gnc_result_banner',
  ptmChoice: 'gnc_ptm_choice',
} as const;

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

export function buildSnapshot(): OfflineSnapshot {
  return {
    savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    studentName: COLLEGE_DATA.student.name,
    reg: COLLEGE_DATA.student.reg,
    subjects: COLLEGE_DATA.subjects,
    semesters: COLLEGE_DATA.semesters,
    arrears: COLLEGE_DATA.arrears,
    condonationDays: COLLEGE_DATA.attendance.condonationDays,
    withheld: COLLEGE_DATA.attendance.withheld,
    absentDates: COLLEGE_DATA.absent,
    absentPeriods: COLLEGE_DATA.absentPeriods,
  };
}

export const storage = {
  getLang: (): Lang => safeGet<Lang>(KEYS.lang, 'en'),
  setLang: (lang: Lang) => safeSet(KEYS.lang, lang),

  getLogged: (): boolean => safeGet<boolean>(KEYS.logged, false),
  setLogged: (logged: boolean) => safeSet(KEYS.logged, logged),

  getPhone: (): string => safeGet<string>(KEYS.phone, '+91 98XXXXXX01'),
  setPhone: (phone: string) => safeSet(KEYS.phone, phone),

  getPhoto: (): string | null => safeGet<string | null>(KEYS.photo, null),
  setPhoto: (photo: string | null) => safeSet(KEYS.photo, photo),

  getSentMessages: (): SentMessage[] => safeGet<SentMessage[]>(KEYS.sent, []),
  setSentMessages: (msgs: SentMessage[]) => safeSet(KEYS.sent, msgs),

  getTheme: (): ThemeMode => safeGet<ThemeMode>(KEYS.theme, 'auto'),
  setTheme: (theme: ThemeMode) => safeSet(KEYS.theme, theme),

  getAlerts: (): ParentAlert[] =>
    safeGet<ParentAlert[]>(KEYS.alerts, COLLEGE_DATA.initialAlerts),
  setAlerts: (alerts: ParentAlert[]) => safeSet(KEYS.alerts, alerts),

  getSnapshot: (): OfflineSnapshot =>
    safeGet<OfflineSnapshot>(KEYS.snapshot, buildSnapshot()),
  setSnapshot: (snap: OfflineSnapshot) => safeSet(KEYS.snapshot, snap),

  getResultBanner: (): boolean => safeGet<boolean>(KEYS.resultBanner, true),
  setResultBanner: (val: boolean) => safeSet(KEYS.resultBanner, val),

  getPtmChoice: (): PtmChoice | null => safeGet<PtmChoice | null>(KEYS.ptmChoice, null),
  setPtmChoice: (choice: PtmChoice | null) => safeSet(KEYS.ptmChoice, choice),
};
