import { COLLEGE_DATA } from '../data/collegeData';
import { SAMPLE_ACCOUNTS, SAMPLE_DATASET_BY_REG } from '../data/sampleStudents';
import type {
  ExternalDbPayload,
  ParentDataSource,
  ParentPortalDataset,
} from '../types';
import { storage } from '../utils/storage';
import { mapExternalPayloadToDataset } from './mappers';

export const TEACHER_DEMO_CREDENTIALS = {
  pin: '1234',
  username: 'teacher',
  password: 'admin123',
};

/**
 * Built-in prototype data source supporting 5 sample student accounts
 * plus live Teacher Admin edits persisted in localStorage.
 */
export const prototypeDataSource: ParentDataSource = {
  async authenticateParent(username: string, password: string) {
    const cleanUser = username.trim().toUpperCase();
    const match = SAMPLE_ACCOUNTS.find(
      (acc) =>
        acc.username.toUpperCase() === cleanUser &&
        (!password || acc.password === password)
    );
    return match ? match.reg : null;
  },
  async authenticateTeacher(username: string, password: string) {
    const clean = username.trim().toLowerCase();
    if (clean === TEACHER_DEMO_CREDENTIALS.pin) return true;
    return (
      clean === TEACHER_DEMO_CREDENTIALS.username &&
      password === TEACHER_DEMO_CREDENTIALS.password
    );
  },
  async fetchPortalData(regNo: string) {
    const key = regNo.trim().toUpperCase();
    const overrides = storage.getAdminOverrides();
    if (overrides[key]) {
      return overrides[key];
    }
    return SAMPLE_DATASET_BY_REG[key] ?? COLLEGE_DATA;
  },
  async saveTeacherStudentUpdate(regNo: string, updated: ParentPortalDataset) {
    const key = regNo.trim().toUpperCase();
    const overrides = storage.getAdminOverrides();
    overrides[key] = updated;
    storage.setAdminOverrides(overrides);
  },
  async resetTeacherStudentUpdate(regNo: string) {
    const key = regNo.trim().toUpperCase();
    const overrides = storage.getAdminOverrides();
    delete overrides[key];
    storage.setAdminOverrides(overrides);
    return SAMPLE_DATASET_BY_REG[key] ?? COLLEGE_DATA;
  },
  async sendMessage() {
    // Persisted locally by storage.setSentMessages in prototype mode
  },
};

/**
 * Adapter for connecting an external database / backend API in the future.
 */
export function createApiDataSource(baseUrl: string): ParentDataSource {
  const cleanBase = baseUrl.replace(/\/+$/, '');

  return {
    async authenticateParent(username: string, password: string) {
      const res = await fetch(`${cleanBase}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { regNo?: string };
      return data.regNo ? data.regNo.trim().toUpperCase() : null;
    },

    async authenticateTeacher(username: string, password: string) {
      const res = await fetch(`${cleanBase}/api/auth/teacher-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });
      return res.ok;
    },

    async fetchPortalData(regNo: string): Promise<ParentPortalDataset> {
      const res = await fetch(
        `${cleanBase}/api/students/${encodeURIComponent(regNo.trim().toUpperCase())}/portal`
      );
      if (!res.ok) {
        throw new Error(`Portal fetch failed (${res.status})`);
      }
      const raw = (await res.json()) as ExternalDbPayload;
      return mapExternalPayloadToDataset(raw, COLLEGE_DATA);
    },

    async saveTeacherStudentUpdate(
      regNo: string,
      updated: ParentPortalDataset
    ) {
      const res = await fetch(
        `${cleanBase}/api/students/${encodeURIComponent(regNo.trim().toUpperCase())}/portal`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updated),
        }
      );
      if (!res.ok) {
        throw new Error(`Update failed (${res.status})`);
      }
    },

    async resetTeacherStudentUpdate(regNo: string) {
      return this.fetchPortalData(regNo);
    },

    async sendMessage(regNo: string, subjectIndex: number, text: string) {
      const res = await fetch(
        `${cleanBase}/api/students/${encodeURIComponent(regNo.trim().toUpperCase())}/messages`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subjectIndex, text }),
        }
      );
      if (!res.ok) {
        throw new Error(`Message send failed (${res.status})`);
      }
    },
  };
}

const configuredApiUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const parentDataSource: ParentDataSource = configuredApiUrl
  ? createApiDataSource(configuredApiUrl)
  : prototypeDataSource;

export function getInitialPortalDataset(): ParentPortalDataset {
  return COLLEGE_DATA;
}
