import { COLLEGE_DATA } from '../data/collegeData';
import { SAMPLE_DATASET_BY_REG } from '../data/sampleStudents';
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
  async verifyStudentRegister(regNo: string) {
    const key = regNo.trim().toUpperCase();
    return Boolean(SAMPLE_DATASET_BY_REG[key]);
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
    async verifyStudentRegister(regNo: string, phone: string) {
      const res = await fetch(`${cleanBase}/api/auth/verify-student`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          regNo: regNo.trim().toUpperCase(),
          phone: phone.trim(),
        }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { valid?: boolean };
      return Boolean(data.valid);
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
