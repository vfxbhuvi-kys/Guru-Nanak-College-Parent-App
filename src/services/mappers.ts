import { COLLEGE_DATA } from '../data/collegeData';
import type {
  ExternalDbPayload,
  OfflineSnapshot,
  ParentPortalDataset,
} from '../types';

/**
 * Maps an external database / REST API payload into the normalized
 * ParentPortalDataset expected by all UI components.
 * Unprovided fields fall back safely so partial API payloads never break the UI.
 */
export function mapExternalPayloadToDataset(
  raw: ExternalDbPayload,
  fallback: ParentPortalDataset = COLLEGE_DATA
): ParentPortalDataset {
  const s = raw.student;
  const ap = raw.attendance_policy;

  return {
    college: {
      en: raw.college_name_en ?? fallback.college.en,
      ta: raw.college_name_ta ?? fallback.college.ta,
    },
    student: {
      name: {
        en: s?.name_en ?? fallback.student.name.en,
        ta: s?.name_ta ?? fallback.student.name.ta,
      },
      initials: s?.initials ?? fallback.student.initials,
      dept: {
        en: s?.dept_en ?? fallback.student.dept.en,
        ta: s?.dept_ta ?? fallback.student.dept.ta,
      },
      year: {
        en: s?.year_en ?? fallback.student.year.en,
        ta: s?.year_ta ?? fallback.student.year.ta,
      },
      roll: s?.roll_no ?? fallback.student.roll,
      reg: s?.register_no ?? fallback.student.reg,
    },
    subjects: raw.subjects ?? fallback.subjects,
    periods: raw.periods ?? fallback.periods,
    absentPeriods: raw.absent_periods ?? fallback.absentPeriods,
    semesters: raw.semesters ?? fallback.semesters,
    arrears: raw.arrears ?? fallback.arrears,
    initialAlerts: raw.alerts ?? fallback.initialAlerts,
    classAvg: raw.class_avg ?? fallback.classAvg,
    attendance: {
      condonationDays:
        ap?.condonation_days ?? fallback.attendance.condonationDays,
      condonationNote: {
        en:
          ap?.condonation_note_en ?? fallback.attendance.condonationNote.en,
        ta:
          ap?.condonation_note_ta ?? fallback.attendance.condonationNote.ta,
      },
      withheld: ap?.withheld ?? fallback.attendance.withheld,
    },
    absent: raw.absent_dates ?? fallback.absent,
    holidays: raw.holidays ?? fallback.holidays,
    today: raw.today ?? fallback.today,
    events: raw.events ?? fallback.events,
    ptmInfo: raw.ptm_info ?? fallback.ptmInfo,
    examTimetable: raw.exam_timetable ?? fallback.examTimetable,
    contacts: raw.contacts ?? fallback.contacts,
    teacherFb: raw.teacher_feedback ?? fallback.teacherFb,
  };
}

/**
 * Extracts a compact offline cache snapshot from any ParentPortalDataset.
 */
export function datasetToSnapshot(
  dataset: ParentPortalDataset
): OfflineSnapshot {
  return {
    savedAt: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
    studentName: dataset.student.name,
    reg: dataset.student.reg,
    subjects: dataset.subjects,
    semesters: dataset.semesters,
    arrears: dataset.arrears,
    condonationDays: dataset.attendance.condonationDays,
    withheld: dataset.attendance.withheld,
    absentDates: dataset.absent,
    absentPeriods: dataset.absentPeriods,
  };
}
