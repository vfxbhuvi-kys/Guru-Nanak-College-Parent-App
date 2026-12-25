import { COLLEGE_DATA } from '../src/data/collegeData.js';
import type { CollegeEvent, MarkCategory, ParentPortalDataset, SubjectRecord } from '../src/types.js';
import type { Db } from './db.js';

export const CATEGORIES: Array<{ key: MarkCategory; column: string; max: number }> = [
  { key: 'in', column: 'internal', max: 50 },
  { key: 'mo', column: 'model', max: 100 },
  { key: 'un', column: 'unit', max: 50 },
  { key: 'sem', column: 'sem', max: 100 },
];

const YEAR_LABEL = [
  { en: '1st Year', ta: '1ஆம் ஆண்டு' },
  { en: '2nd Year', ta: '2ஆம் ஆண்டு' },
  { en: '3rd Year', ta: '3ஆம் ஆண்டு' },
];

const SAMPLE_EVENTS: CollegeEvent[] = COLLEGE_DATA.events.filter(
  (e) => !/Data Structures|Arrear/.test(e.en)
);

/** Which screen an alert opens. */
const ALERT_TAB = { result: 'marks', absent: 'att', attendance_warn: 'att', arrear: 'backlogs' } as const;

function grade(percent: number): string {
  if (percent >= 90) return 'O';
  if (percent >= 80) return 'A+';
  if (percent >= 70) return 'A';
  if (percent >= 60) return 'B+';
  if (percent >= 50) return 'B';
  if (percent >= 40) return 'C';
  return 'RA';
}

export async function buildDataset(db: Db, userId: number, today: string): Promise<ParentPortalDataset> {
  const user = (await db.query('SELECT * FROM users WHERE id = $1', [userId])).rows[0];
  const subjectRows = (
    await db.query(
      `SELECT s.*, m.internal, m.model, m.unit, m.sem FROM subjects s
       LEFT JOIN marks m ON m.subject_code = s.code AND m.student_id = $1
       WHERE s.class_year = $2 ORDER BY s.position`,
      [userId, user.class_year]
    )
  ).rows;
  const attendance = (
    await db.query(
      `SELECT to_char(day, 'YYYY-MM-DD') AS day, period, present FROM attendance
       WHERE student_id = $1 ORDER BY day, period`,
      [userId]
    )
  ).rows;
  const averages = (
    await db.query(
      `SELECT ${CATEGORIES.map((c) => `round(avg(m.${c.column}) * 100.0 / ${c.max})::int AS ${c.column}`).join(', ')}
       FROM marks m JOIN users u ON u.id = m.student_id
       WHERE u.class_year = $1 AND u.section = $2`,
      [user.class_year, user.section]
    )
  ).rows[0];

  const arrears = (
    await db.query(
      `SELECT *, to_char(next_exam, 'FMDD Mon YYYY') AS next_exam_label FROM arrears
       WHERE student_id = $1 ORDER BY status, sem, code`,
      [userId]
    )
  ).rows;
  const alerts = (
    await db.query(
      `SELECT *, to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'FMDD Mon') AS time_label FROM alerts
       WHERE student_id = $1 ORDER BY created_at DESC, id DESC`,
      [userId]
    )
  ).rows;

  const marked: Record<string, number[]> = {};
  const absentPeriods: Record<string, number[]> = {};
  const absent: Record<string, number[]> = {};
  // Period n teaches subject n-1.
  const counts = subjectRows.map(() => [0, 0] as [number, number]);
  for (const row of attendance) {
    (marked[row.day] ??= []).push(row.period);
    const count = counts[row.period - 1];
    if (count) {
      count[1] += 1;
      if (row.present) count[0] += 1;
    }
    if (!row.present) {
      (absentPeriods[row.day] ??= []).push(row.period);
      const month = row.day.slice(0, 7);
      const date = Number(row.day.slice(8));
      if (!(absent[month] ??= []).includes(date)) absent[month].push(date);
    }
  }

  const subjects: SubjectRecord[] = subjectRows.map((s, i) => {
    const mark = (column: string, max: number): [number, number] => [s[column] ?? 0, max];
    return {
      code: s.code,
      en: s.en,
      ta: s.ta,
      credits: s.credits,
      grade: s.sem === null ? '-' : grade(s.sem),
      in: mark('internal', 50),
      mo: mark('model', 100),
      un: mark('unit', 50),
      sem: mark('sem', 100),
      att: counts[i],
      missing: CATEGORIES.filter((c) => s[c.column] === null).map((c) => c.key),
    };
  });

  const semester = user.class_year * 2 - 1;
  const credits = subjects.reduce((sum, s) => sum + s.credits, 0);
  const complete = subjects.every((s) => !s.missing?.includes('sem'));
  const gpa = +(subjects.reduce((sum, s) => sum + (s.sem[0] / 10) * s.credits, 0) / credits).toFixed(2);

  const initials = user.name_en.split(' ').map((w: string) => w[0]).join('').slice(0, 2);
  const year = YEAR_LABEL[user.class_year - 1];

  return {
    college: COLLEGE_DATA.college,
    student: {
      name: { en: user.name_en, ta: user.name_ta },
      initials,
      dept: { en: 'B.C.A Computer Applications', ta: 'பி.சி.ஏ கணினிப் பயன்பாடுகள்' },
      year: {
        en: `${year.en} · Section ${user.section}`,
        ta: `${year.ta} · பிரிவு ${user.section}`,
      },
      roll: String(user.roll_no),
      reg: user.username,
    },
    subjects,
    periods: COLLEGE_DATA.periods,
    absentPeriods,
    marked,
    semesters: complete
      ? [{
          sem: semester,
          label: { en: `Sem ${semester}`, ta: `செம் ${semester}` },
          term: 'Dec 2026',
          sgpa: gpa,
          cgpa: gpa,
          credits,
          status: 'published',
        }]
      : [],
    arrears: arrears.map((a) => ({
      id: String(a.id),
      code: a.code,
      sem: a.sem,
      subject: { en: a.name_en, ta: a.name_ta },
      attempt: a.attempt,
      status: a.status,
      nextExamDate: a.next_exam_label ?? undefined,
      clearedTerm: a.cleared_term ?? undefined,
      note: { en: a.note_en, ta: a.note_ta },
    })),
    initialAlerts: alerts.map((a) => ({
      id: String(a.id),
      kind: a.kind,
      title: { en: a.title_en, ta: a.title_ta },
      body: { en: a.body_en, ta: a.body_ta },
      time: a.time_label,
      read: a.is_read,
      targetTab: ALERT_TAB[a.kind as keyof typeof ALERT_TAB],
    })),
    classAvg: {
      in: averages.internal,
      mo: averages.model,
      un: averages.unit,
      sem: averages.sem,
    },
    attendance: {
      condonationDays: 0,
      condonationNote: { en: 'No condonation', ta: 'சலுகை இல்லை' },
      withheld: false,
    },
    absent,
    holidays: COLLEGE_DATA.holidays,
    today,
    events: SAMPLE_EVENTS,
    ptmInfo: COLLEGE_DATA.ptmInfo,
    examTimetable: [],
    contacts: COLLEGE_DATA.contacts,
    teacherFb: [],
  };
}
