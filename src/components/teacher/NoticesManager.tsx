import { Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { APP_TEXT } from '../../data/appText';
import { api, ApiError, type Notice } from '../../services/api';
import type { EventType, Lang } from '../../types';
import { back, go } from '../../utils/router';
import { collegeToday } from '../../utils/date';

const KINDS: EventType[] = ['holiday', 'exam', 'ptm', 'sports', 'cult'];
const EMPTY = { kind: 'holiday' as EventType, date: '', title: '', time: '', venue: '' };

export function NoticesManager({ lang, adding, onNotify }: {
  lang: Lang; adding: boolean; onNotify: (msg: string) => void;
}) {
  const t = APP_TEXT[lang];
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    api
      .noticeList()
      .then((res) => !cancelled && setNotices(res.notices))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [version]);

  const report = (err: unknown) =>
    onNotify((err instanceof ApiError && t.errors[err.code]) || t.noConnection);

  async function add(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.noticeAdd(form);
      onNotify(t.saved);
      back();
    } catch (err) {
      report(err);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    if (!window.confirm(t.confirmDelete)) return;
    try {
      await api.noticeDelete(id);
      setVersion((v) => v + 1);
    } catch (err) {
      report(err);
    }
  }

  return (
    <>
      <h1 className="page-title">{adding ? `${t.add} · ` : ''}{t.noticesTitle}</h1>
      {adding ? (
      <form className="card" onSubmit={add} noValidate>
        <div className="field-grid">
          <label>
            <span className="field-label">{t.type}</span>
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as EventType })}>
              {KINDS.map((k) => (
                <option key={k} value={k}>{t.kinds[k]}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="field-label">{t.date}</span>
            <input
              type="date"
              value={form.date}
              min={collegeToday()}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </label>
        </div>
        {(['title', 'time', 'venue'] as const).map((key) => (
          <label key={key}>
            <span className="field-label">{t[key]}</span>
            <input
              value={form[key]}
              maxLength={{ title: 120, time: 40, venue: 80 }[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            />
          </label>
        ))}
        <button type="submit" className="btn" disabled={busy} style={{ marginTop: 12 }}>{t.add}</button>
      </form>
      ) : (
        <>
      <button type="button" className="btn" onClick={() => go('notices/add')}>{t.add}</button>
      {failed ? (
        <div className="note-box bad">
          {t.noConnection}{' '}
          <button type="button" className="note-box-btn" onClick={() => setVersion((v) => v + 1)}>
            {t.retry}
          </button>
        </div>
      ) : !notices ? (
        <div className="empty">{t.loading}</div>
      ) : notices.length === 0 ? (
        <div className="empty">{t.nothingYet}</div>
      ) : (
        notices.map((n) => (
          <div key={n.id} className="card entry-row">
            <div>
              <strong>{n.title}</strong>
              <div className="muted">
                {[t.kinds[n.kind], n.date, n.time, n.venue].filter(Boolean).join(' · ')}
              </div>
            </div>
            <button type="button" className="icon-btn" aria-label={t.delete} onClick={() => remove(n.id)}>
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        ))
      )}
        </>
      )}
    </>
  );
}
