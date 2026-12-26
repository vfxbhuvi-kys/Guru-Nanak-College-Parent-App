import { useEffect, useState, type FormEvent } from 'react';
import { APP_TEXT } from '../../data/appText';
import { TRANSLATIONS } from '../../data/translations';
import { api, type ClassMarkRow } from '../../services/api';
import type { SheetProps } from './AttendanceSheet';
import { FIELDS, valid } from './MarksSheet';

type Key = (typeof FIELDS)[number]['key'];
type Row = Pick<ClassMarkRow, 'id' | 'roll' | 'name'> & Record<Key, string> & { changed: boolean };
type Subject = { code: string; en: string; ta: string };

/** One subject, the whole class on one screen. */
export function ClassMarks({ lang, year, section, dirty, onNotify }: SheetProps) {
  const t = APP_TEXT[lang];
  const labels = TRANSLATIONS[lang];
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [code, setCode] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    api
      .examList(year)
      .then((res) => {
        if (cancelled) return;
        setSubjects(res.subjects);
        setCode((current) => current || res.subjects[0]?.code || '');
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [year, attempt]);

  useEffect(() => {
    setRows(null);
    dirty.current = false;
    if (!code) return;
    let cancelled = false;
    setFailed(false);
    api
      .classMarks(year, section, code)
      .then((res) => {
        if (cancelled) return;
        setRows(
          res.students.map((s) => ({
            id: s.id,
            roll: s.roll,
            name: s.name,
            in: String(s.in ?? ''),
            mo: String(s.mo ?? ''),
            un: String(s.un ?? ''),
            sem: String(s.sem ?? ''),
            changed: false,
          }))
        );
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [year, section, code, attempt]);

  async function save(e: FormEvent) {
    e.preventDefault();
    // Only edited rows are sent, so another teacher's entries for the rest are left alone.
    const changed = rows?.filter((r) => r.changed) ?? [];
    if (!changed.length) return;
    if (changed.some((r) => FIELDS.some((f) => !valid(r[f.key], f.max)))) {
      onNotify(t.badMark);
      return;
    }
    const num = (v: string) => (v === '' ? null : Number(v));
    setSaving(true);
    try {
      await api.saveClassMarks({
        year,
        section,
        code,
        entries: changed.map((r) => ({
          studentId: r.id,
          in: num(r.in),
          mo: num(r.mo),
          un: num(r.un),
          sem: num(r.sem),
        })),
      });
      setRows((current) => current && current.map((r) => ({ ...r, changed: false })));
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

  return (
    <form onSubmit={save} noValidate>
      <label>
        <span className="field-label">{t.subject}</span>
        <select
          value={code}
          onChange={(e) => {
            if (dirty.current && !window.confirm(t.discard)) return;
            setCode(e.target.value);
          }}
        >
          {subjects.map((s) => (
            <option key={s.code} value={s.code}>{s[lang]}</option>
          ))}
        </select>
      </label>
      <p className="muted" style={{ fontSize: 13, margin: '8px 2px' }}>{t.marksHint}</p>

      {!rows ? (
        <div className="empty">{t.loading}</div>
      ) : (
        <>
          <div className="card" style={{ padding: '4px 12px' }}>
            {rows.map((row, i) => (
              <fieldset key={row.id} className="class-mark-row">
                <legend>{row.roll}. {row.name[lang]}</legend>
                {FIELDS.map((f) => (
                  <label key={f.key}>
                    <span>{labels[f.label]} /{f.max}</span>
                    <input
                      inputMode="numeric"
                      value={row[f.key]}
                      aria-invalid={!valid(row[f.key], f.max)}
                      onChange={(e) => {
                        dirty.current = true;
                        const value = e.target.value.trim();
                        setRows(rows.map((r, j) => (j === i ? { ...r, [f.key]: value, changed: true } : r)));
                      }}
                    />
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
          <button type="submit" className="btn save-bar" disabled={saving}>
            {saving ? t.saving : t.save}
          </button>
        </>
      )}
    </form>
  );
}
