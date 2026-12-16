import { COLLEGE_DATA } from '../data/collegeData';
import { SAMPLE_ACCOUNTS, SAMPLE_DATASET_BY_REG } from '../data/sampleStudents';
import type {
  ExternalDbPayload,
  ParentDataSource,
  ParentPortalDataset,
} from '../types';
import { mapExternalPayloadToDataset } from './mappers';

/**
 * Built-in prototype data source supporting 5 sample student accounts
 * across different years, departments, subjects, and parent perspectives.
 */
export const prototypeDataSource: ParentDataSource = {
  async authenticateParent(username: string, password: string) {
    const cleanUser = username.trim().toUpperCase();
    const match = SAMPLE_ACCOUNTS.find(
      (acc) =>
        acc.username.toUpperCase() === cleanUser && acc.password === password
    );
    return match ? match.reg : null;
  },
  async fetchPortalData(regNo: string) {
    const key = regNo.trim().toUpperCase();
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
