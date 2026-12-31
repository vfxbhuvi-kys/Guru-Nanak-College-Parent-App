import { useEffect, useState, type MutableRefObject } from 'react';
import { APP_TEXT } from '../../data/appText';
import { COLLEGE_DATA } from '../../data/collegeData';
import { api, ApiError, type ClassStudent } from '../../services/api';
import type { Lang } from '../../types';
import { collegeToday } from '../../utils/date';
import { ConfirmAbsent } from './ConfirmAbsent';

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
  const [confirming, setConfirming] = useState(false);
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

  // A student who differs by period is left as they are, so is not saved.
  const entries = Object.entries(choices).flatMap(([id, present]) =>
    present === null ? [] : [{ studentId: Number(id), present }]
  );

  async function save() {
    setConfirming(false);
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
          <p className="muted" style={{ fontSize: 13, margin: '10px 2px' }}>{t.tapHint}</p>
          <div className="att-list">
            {students.map((s) => {
              const choice = choices[s.id];
              // Present -> absent -> present. A "differs by period" student becomes present first.
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`att-row ${choice === true ? 'p' : choice === false ? 'a' : ''}`}
                  aria-pressed={choice === true}
                  onClick={() => choose({ ...choices, [s.id]: choice !== true })}
                >
                  <span style={{ minWidth: 0 }}>
                    <strong>{s.roll}. {s.name[lang]}</strong>
                    <small>
                      {s.reg}
                      {s.overallPct !== null && s.overallPct < 75 && ` · ${s.overallPct}% ${t.below75}`}
                    </small>
                  </span>
                  <span className="att-state">
                    {choice === true ? t.present : choice === false ? t.absent : t.mixed}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="btn save-bar"
            disabled={saving || !entries.length}
            onClick={() => setConfirming(true)}
          >
            {saving ? t.saving : t.save}
          </button>
          {confirming && (
            <ConfirmAbsent
              lang={lang}
              when={`${date.split('-').reverse().join('-')} · ${period ? `P${period}` : t.wholeDay}`}
              absent={students.filter((s) => choices[s.id] === false)}
              onConfirm={save}
              onCancel={() => setConfirming(false)}
            />
          )}
        </>
      )}
    </>
  );
}
