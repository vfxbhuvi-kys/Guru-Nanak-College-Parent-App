import { Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { APP_TEXT } from '../../data/appText';
import { api, ApiError, type Exam } from '../../services/api';
import type { Lang } from '../../types';
import { collegeToday } from '../../utils/date';

export function ExamsManager({ lang, onNotify }: { lang: Lang; onNotify: (msg: string) => void }) {
  const t = APP_TEXT[lang];
  const [year, setYear] = useState(1);
  const [data, setData] = useState<Awaited<ReturnType<typeof api.examList>> | null>(null);
  const [subject, setSubject] = useState('');
  const [date, setDate] = useState('');
  const [session, setSession] = useState('FN');
  const [hall, setHall] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    api
      .examList(year)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setSubject((current) =>
          res.subjects.some((s) => s.code === current) ? current : res.subjects[0]?.code ?? ''
        );
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [year, version]);

  const report = (err: unknown) =>
    onNotify((err instanceof ApiError && t.errors[err.code]) || t.noConnection);

  async function add(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.examAdd({ year, subject, date, session, hall });
      setDate('');
      setVersion((v) => v + 1);
      onNotify(t.saved);
    } catch (err) {
      report(err);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    if (!window.confirm(t.confirmDelete)) return;
    try {
      await api.examDelete(id);
      setVersion((v) => v + 1);
    } catch (err) {
      report(err);
    }
  }

  return (
    <>
      <h1 className="page-title">{t.examsTitle}</h1>
      <div className="tabs" role="tablist">
        {t.year.map((label, i) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={year === i + 1}
            className={year === i + 1 ? 'on' : ''}
            onClick={() => {
              setData(null);
              setYear(i + 1);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {failed ? (
        <div className="note-box bad">
          {t.noConnection}{' '}
          <button type="button" className="note-box-btn" onClick={() => setVersion((v) => v + 1)}>
            {t.retry}
          </button>
        </div>
      ) : !data ? (
        <div className="empty">{t.loading}</div>
      ) : (
        <>
          <form className="card" onSubmit={add} noValidate>
            <label>
              <span className="field-label">{t.subject}</span>
              <select value={subject} onChange={(e) => setSubject(e.target.value)}>
                {data.subjects.map((s) => (
                  <option key={s.code} value={s.code}>{s[lang]}</option>
                ))}
              </select>
            </label>
            <div className="field-grid">
              <label>
                <span className="field-label">{t.date}</span>
                <input type="date" value={date} min={collegeToday()} onChange={(e) => setDate(e.target.value)} />
              </label>
              <label>
                <span className="field-label">{t.session}</span>
                <select value={session} onChange={(e) => setSession(e.target.value)}>
                  <option value="FN">10:00 – 1:00</option>
                  <option value="AN">2:00 – 5:00</option>
                </select>
              </label>
            </div>
            <label>
              <span className="field-label">{t.hall}</span>
              <input value={hall} maxLength={60} onChange={(e) => setHall(e.target.value)} />
            </label>
            <button type="submit" className="btn" disabled={busy} style={{ marginTop: 12 }}>{t.add}</button>
          </form>

          {data.exams.length === 0 && <div className="empty">{t.nothingYet}</div>}
          {data.exams.map((exam: Exam) => (
            <div key={exam.id} className="card entry-row">
              <div>
                <strong>{exam[lang]}</strong>
                <div className="muted">{exam.date} · {exam.session} · {exam.hall}</div>
              </div>
              <button type="button" className="icon-btn" aria-label={t.delete} onClick={() => remove(exam.id)}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
        </>
      )}
    </>
  );
}
