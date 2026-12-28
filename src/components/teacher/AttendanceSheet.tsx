import { useEffect, useState, type MutableRefObject } from 'react';
import { APP_TEXT } from '../../data/appText';
import { COLLEGE_DATA } from '../../data/collegeData';
import { api, ApiError, type ClassStudent } from '../../services/api';
import type { Lang } from '../../types';
import { collegeToday } from '../../utils/date';

export interface SheetProps {
  lang: Lang;
  year: number;
  section: string;
  dirty: MutableRefObject<boolean>;
  onNotify: (msg: string) => void;
}

const PERIODS = [1, 2, 3, 4, 5];

/** null: the chosen periods disagree, so saving leaves this student as they are. */
type Choice = boolean | null;

function initialChoice(student: ClassStudent, periods: number[]): Choice {
  const values = periods.map((p) => student.periods[p]);
  if (values.every((v) => v === undefined)) return true;
  if (values.every((v) => v === true)) return true;
  if (values.every((v) => v === false)) return false;
  return null;
}

export function AttendanceSheet({ lang, year, section, dirty, onNotify, initialDate }: SheetProps & { initialDate?: string }) {
  const t = APP_TEXT[lang];
  const today = collegeToday();
  const [date, setDate] = useState(initialDate ?? today);
  const [period, setPeriod] = useState(0);
  const [students, setStudents] = useState<ClassStudent[] | null>(null);
  const [choices, setChoices] = useState<Record<number, Choice>>({});
  const [failed, setFailed] = useState(false);
  /** A holiday posted by a teacher, which only the server knows about. */
  const [noticeHoliday, setNoticeHoliday] = useState('');
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const periods = period === 0 ? PERIODS : [period];
  const isHoliday =
    !!date && (new Date(`${date}T00:00:00Z`).getUTCDay() === 0 || !!COLLEGE_DATA.holidays[date]);
  const blocked = !date ? t.notRecorded : date > today ? t.futureDate : isHoliday || noticeHoliday === date ? t.holiday : '';

  useEffect(() => {
    setStudents(null);
    setFailed(false);
    if (blocked) return;
    let cancelled = false;
    api
      .classList(year, section, date)
      .then((res) => !cancelled && setStudents(res.students))
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.code === 'holiday') setNoticeHoliday(date);
        else setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [year, section, date, blocked, attempt]);

  useEffect(() => {
    if (!students) return;
    setChoices(Object.fromEntries(students.map((s) => [s.id, initialChoice(s, periods)])));
    dirty.current = false;
  }, [students, period]);

  const leaveEdits = (go: () => void) => {
    if (dirty.current && !window.confirm(t.discard)) return;
    dirty.current = false;
    go();
  };

  const choose = (next: Record<number, Choice>) => {
    setChoices(next);
    dirty.current = true;
  };

  async function save() {
    const entries = Object.entries(choices).flatMap(([id, present]) =>
      present === null ? [] : [{ studentId: Number(id), present }]
    );
    if (!entries.length) return;
    setSaving(true);
    try {
      await api.saveAttendance({ year, section, date, periods, entries });
      dirty.current = false;
      setStudents((await api.classList(year, section, date)).students);
      onNotify(t.saved);
    } catch {
      onNotify(t.noConnection);
    } finally {
      setSaving(false);
    }
  }

  const unrecorded = students?.some((s) => periods.every((p) => s.periods[p] === undefined));

  return (
    <>
      <div className="card field-grid">
        <label>
          <span className="field-label">{t.date}</span>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => leaveEdits(() => setDate(e.target.value))}
          />
        </label>
        <label>
          <span className="field-label">{t.period}</span>
          <select value={period} onChange={(e) => leaveEdits(() => setPeriod(Number(e.target.value)))}>
            <option value={0}>{t.wholeDay}</option>
            {PERIODS.map((p) => (
              <option key={p} value={p}>P{p}</option>
            ))}
          </select>
        </label>
      </div>

      {blocked ? (
        <div className="note-box warn">{blocked}</div>
      ) : failed ? (
        <div className="note-box bad">
          {t.noConnection}{' '}
          <button type="button" className="note-box-btn" onClick={() => setAttempt((n) => n + 1)}>
            {t.retry}
          </button>
        </div>
      ) : !students ? (
        <div className="empty">{t.loading}</div>
      ) : (
        <>
          {unrecorded && <div className="note-box info">{t.notRecorded}</div>}
          <button
            type="button"
            className="btn-secondary"
            onClick={() => choose(Object.fromEntries(students.map((s) => [s.id, true])))}
          >
            {t.allPresent}
          </button>
          <div className="card" style={{ padding: '4px 14px' }}>
            {students.map((s) => (
              <div key={s.id} className="att-row">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800 }}>{s.roll}. {s.name[lang]}</div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {s.reg}
                    {choices[s.id] === null && ` · ${t.mixed}`}
                    {s.overallPct !== null && s.overallPct < 75 && (
                      <strong className="low"> · {s.overallPct}% {t.below75}</strong>
                    )}
                  </div>
                </div>
                <div className="pa-toggle" role="group" aria-label={s.name[lang]}>
                  {([true, false] as const).map((present) => (
                    <button
                      key={String(present)}
                      type="button"
                      className={choices[s.id] === present ? (present ? 'p' : 'a') : ''}
                      aria-pressed={choices[s.id] === present}
                      onClick={() => choose({ ...choices, [s.id]: present })}
                    >
                      {present ? t.present : t.absent}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button type="button" className="btn save-bar" disabled={saving} onClick={save}>
            {saving ? t.saving : t.save}
          </button>
        </>
      )}
    </>
  );
}
