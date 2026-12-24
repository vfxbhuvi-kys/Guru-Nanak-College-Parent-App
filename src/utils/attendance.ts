import { COLLEGE_DATA } from '../data/collegeData';
import type { LocalizedText, SubjectRecord } from '../types';

export type DayStatus = 'present' | 'absent' | 'holiday' | 'future' | 'unmarked';

export function calcPct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

export function statusTier(percent: number): 'good' | 'mid' | 'low' {
  if (percent >= 75) return 'good';
  if (percent >= 60) return 'mid';
  return 'low';
}

export function getAttendanceSummary(
  subjects: SubjectRecord[] = COLLEGE_DATA.subjects,
  condonation = COLLEGE_DATA.attendance.condonationDays,
  withheld = COLLEGE_DATA.attendance.withheld
) {
  const presentSum = subjects.reduce((acc, s) => acc + s.att[0], 0);
  const totalSum = subjects.reduce((acc, s) => acc + s.att[1], 0);
  const recordedPct = calcPct(presentSum, totalSum);
  const condonationDays = withheld ? 0 : condonation;
  const effectivePct = Math.min(100, calcPct(presentSum + condonationDays, totalSum));

  const lowSubjects: SubjectRecord[] = subjects.filter(
    (s) => calcPct(s.att[0], s.att[1]) < 75
  );
  const nearSubjects: SubjectRecord[] = subjects.filter((s) => {
    const p = calcPct(s.att[0], s.att[1]);
    return p >= 75 && p <= 79;
  });

  return {
    presentSum,
    totalSum,
    recordedPct,
    condonationDays,
    effectivePct,
    lowSubjects,
    nearSubjects,
    withheld,
  };
}

export function getDayStatus(
  dateKey: string,
  absentMap: Record<string, number[]> = COLLEGE_DATA.absent,
  todayKey: string = COLLEGE_DATA.today,
  holidaysMap: Record<string, LocalizedText> = COLLEGE_DATA.holidays,
  marked: Record<string, number[]> = {}
): DayStatus {
  if (dateKey > todayKey) return 'future';
  if (holidaysMap[dateKey]) return 'holiday';
  const [y, m, d] = dateKey.split('-').map(Number);
  if (new Date(y, m - 1, d).getDay() === 0) return 'holiday';
  const monthKey = `${y}-${String(m).padStart(2, '0')}`;
  if ((absentMap[monthKey] || []).includes(d)) return 'absent';
  return marked[dateKey] ? 'present' : 'unmarked';
}

export function getAbsentPeriodsForDay(
  dateKey: string,
  absentPeriodsMap: Record<string, number[]> = COLLEGE_DATA.absentPeriods
): number[] {
  return absentPeriodsMap[dateKey] || [];
}
