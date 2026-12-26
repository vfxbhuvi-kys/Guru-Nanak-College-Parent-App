import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { APP_TEXT } from '../../data/appText';
import { TRANSLATIONS } from '../../data/translations';
import { api, type ClassStudent } from '../../services/api';
import { ClassMarks } from './ClassMarks';
import type { SheetProps } from './AttendanceSheet';

export const FIELDS = [
  { key: 'in', label: 'internal', max: 50 },
  { key: 'mo', label: 'model', max: 100 },
  { key: 'un', label: 'unit', max: 50 },
  { key: 'sem', label: 'sem', max: 100 },
] as const;

type Draft = { code: string; en: string; ta: string; in: string; mo: string; un: string; sem: string };

export const valid = (value: string, max: number) =>
  value === '' || (/^\d+$/.test(value) && Number(value) <= max);

function StudentMarks({ lang, year, section, dirty, onNotify }: SheetProps) {
  const t = APP_TEXT[lang];
  const labels = TRANSLATIONS[lang];
  const [students, setStudents] = useState<ClassStudent[] | null>(null);
  const [selected, setSelected] = useState<ClassStudent | null>(null);
  const [draft, setDraft] = useState<Draft[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    api
      .classList(year, section)
      .then((res) => !cancelled && setStudents(res.students))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [year, section, attempt]);

  useEffect(() => {
    setDraft(null);
    dirty.current = false;
    if (!selected) return;
    let cancelled = false;
    setFailed(false);
    api
      .studentMarks(selected.id)
      .then((res) => {
        if (cancelled) return;
        setDraft(
          res.subjects.map((s) => ({
            code: s.code,
            en: s.en,
            ta: s.ta,
            in: String(s.in ?? ''),
            mo: String(s.mo ?? ''),
            un: String(s.un ?? ''),
            sem: String(s.sem ?? ''),
          }))
        );
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [selected, attempt]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!selected || !draft) return;
    if (draft.some((row) => FIELDS.some((f) => !valid(row[f.key], f.max)))) {
      onNotify(t.badMark);
      return;
    }
    const num = (v: string) => (v === '' ? null : Number(v));
    setSaving(true);
    try {
      await api.saveMarks(
        selected.id,
        draft.map((r) => ({ code: r.code, in: num(r.in), mo: num(r.mo), un: num(r.un), sem: num(r.sem) }))
      );
      dirty.current = false;
      onNotify(t.saved);
    } catch {
      onNotify(t.noConnection);
    } finally {
      setSaving(false);
    }
  }

  if (failed) {
    return (
      <div className="note-box bad">
        {t.noConnection}{' '}
        <button type="button" className="note-box-btn" onClick={() => setAttempt((n) => n + 1)}>
          {t.retry}
        </button>
      </div>
    );
  }

  if (!selected) {
    if (!students) return <div className="empty">{t.loading}</div>;
    return (
      <>
        <p className="muted" style={{ fontSize: 13 }}>{t.chooseStudent}</p>
        {students.map((s) => (
          <button key={s.id} type="button" className="card pick-row" onClick={() => setSelected(s)}>
            <span>
              {s.roll}. {s.name[lang]}
              <small className="muted">{s.reg}</small>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        ))}
      </>
    );
  }

  return (
    <form onSubmit={save} noValidate>
      <button
        type="button"
        className="back-pill-btn"
        onClick={() => {
          if (dirty.current && !window.confirm(t.discard)) return;
          setSelected(null);
        }}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t.back}
      </button>
      <h2 style={{ margin: '12px 2px 4px' }}>{selected.name[lang]} · {selected.reg}</h2>
      <p className="muted" style={{ fontSize: 13, margin: '0 2px' }}>{t.marksHint}</p>

      {!draft ? (
        <div className="empty">{t.loading}</div>
      ) : (
        <>
          {draft.map((row, i) => (
            <div key={row.code} className="card">
              <div style={{ fontWeight: 800 }}>{row[lang]}</div>
              <div className="marks-edit-grid">
                {FIELDS.map((f) => (
                  <div key={f.key} className="marks-edit-field">
                    <label htmlFor={`${row.code}-${f.key}`}>{labels[f.label]} /{f.max}</label>
                    <input
                      id={`${row.code}-${f.key}`}
                      inputMode="numeric"
                      value={row[f.key]}
                      aria-invalid={!valid(row[f.key], f.max)}
                      onChange={(e) => {
                        dirty.current = true;
                        setDraft(draft.map((r, j) => (j === i ? { ...r, [f.key]: e.target.value.trim() } : r)));
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
          <button type="submit" className="btn save-bar" disabled={saving}>
            {saving ? t.saving : t.save}
          </button>
        </>
      )}
    </form>
  );
}

export function MarksSheet(props: SheetProps) {
  const t = APP_TEXT[props.lang];
  const [mode, setMode] = useState<'bySubject' | 'byStudent'>('bySubject');

  return (
    <>
      <div className="tabs" role="tablist">
        {(['bySubject', 'byStudent'] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            className={mode === key ? 'on' : ''}
            onClick={() => {
              if (props.dirty.current && !window.confirm(t.discard)) return;
              props.dirty.current = false;
              setMode(key);
            }}
          >
            {t[key]}
          </button>
        ))}
      </div>
      {mode === 'bySubject' ? <ClassMarks {...props} /> : <StudentMarks {...props} />}
    </>
  );
}
