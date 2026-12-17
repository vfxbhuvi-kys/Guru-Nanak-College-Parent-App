import { COLLEGE_DATA } from '../data/collegeData';
import { datasetToSnapshot } from '../services/mappers';
import type {
  Lang,
  OfflineSnapshot,
  ParentAlert,
  ParentPortalDataset,
  SentMessage,
  ThemeMode,
  UserRole,
} from '../types';

const KEYS = {
  lang: 'gnc_lang',
  logged: 'gnc_logged',
  role: 'gnc_role',
  phone: 'gnc_phone',
  regNo: 'gnc_reg_no',
  photo: 'gnc_photo',
  sent: 'gnc_sent_msgs',
  theme: 'gnc_theme',
  alerts: 'gnc_alerts_v3',
  snapshot: 'gnc_offline_snapshot_v3',
  dataset: 'gnc_cached_dataset_v1',
  resultBanner: 'gnc_result_banner',
  adminOverrides: 'gnc_admin_overrides_v1',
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

export function buildSnapshot(
  dataset: ParentPortalDataset = COLLEGE_DATA
): OfflineSnapshot {
  return datasetToSnapshot(dataset);
}

export const storage = {
  getLang: (): Lang => safeGet<Lang>(KEYS.lang, 'en'),
  setLang: (lang: Lang) => safeSet(KEYS.lang, lang),

  getLogged: (): boolean => safeGet<boolean>(KEYS.logged, false),
  setLogged: (logged: boolean) => safeSet(KEYS.logged, logged),

  getRole: (): UserRole => safeGet<UserRole>(KEYS.role, 'parent'),
  setRole: (role: UserRole) => safeSet(KEYS.role, role),

  getPhone: (): string => safeGet<string>(KEYS.phone, '+91 98XXXXXX01'),
  setPhone: (phone: string) => safeSet(KEYS.phone, phone),

  getRegNo: (): string => safeGet<string>(KEYS.regNo, COLLEGE_DATA.student.reg),
  setRegNo: (regNo: string) => safeSet(KEYS.regNo, regNo),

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
    safeGet<OfflineSnapshot>(KEYS.snapshot, buildSnapshot(COLLEGE_DATA)),
  setSnapshot: (snap: OfflineSnapshot) => safeSet(KEYS.snapshot, snap),

  getDataset: (): ParentPortalDataset =>
    safeGet<ParentPortalDataset>(KEYS.dataset, COLLEGE_DATA),
  setDataset: (dataset: ParentPortalDataset) => safeSet(KEYS.dataset, dataset),

  getResultBanner: (): boolean => safeGet<boolean>(KEYS.resultBanner, true),
  setResultBanner: (val: boolean) => safeSet(KEYS.resultBanner, val),

  getAdminOverrides: (): Record<string, ParentPortalDataset> =>
    safeGet<Record<string, ParentPortalDataset>>(KEYS.adminOverrides, {}),
  setAdminOverrides: (map: Record<string, ParentPortalDataset>) =>
    safeSet(KEYS.adminOverrides, map),
};
