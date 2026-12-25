import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { APP_TEXT } from '../../data/appText';
import { api, type FeedbackMessage, type InboxStudent } from '../../services/api';
import { MessageList } from '../MessageList';
import type { SheetProps } from './AttendanceSheet';

export function FeedbackSheet({ lang, year, section, dirty, onNotify }: SheetProps) {
  const t = APP_TEXT[lang];
  const [students, setStudents] = useState<InboxStudent[] | null>(null);
  const [selected, setSelected] = useState<InboxStudent | null>(null);
  const [messages, setMessages] = useState<FeedbackMessage[] | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Reloaded on the way back from a thread, so a replied one moves down.
  useEffect(() => {
    if (selected) return;
    let cancelled = false;
    setFailed(false);
    api
      .feedbackInbox(year, section)
      .then((res) => !cancelled && setStudents(res.students))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [year, section, selected, attempt]);

  useEffect(() => {
    setMessages(null);
    setDraft('');
    dirty.current = false;
    if (!selected) return;
    let cancelled = false;
    setFailed(false);
    api
      .feedbackList(selected.id)
      .then((res) => !cancelled && setMessages(res.messages))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [selected, attempt]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!selected || !text) return;
    setSending(true);
    try {
      await api.feedbackSend({ studentId: selected.id, text });
      setDraft('');
      dirty.current = false;
      onNotify(t.sent);
      setMessages((await api.feedbackList(selected.id)).messages);
    } catch {
      onNotify(t.noConnection);
    } finally {
      setSending(false);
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
        <p className="muted" style={{ fontSize: 13 }}>{t.chooseThread}</p>
        {students.map((s) => (
          <button key={s.id} type="button" className="card pick-row" onClick={() => setSelected(s)}>
            <span>
              {s.roll}. {s.name[lang]}
              <small className="muted">
                {s.reg}
                {s.count > 0 && ` · ${t.messageCount(s.count)}`}
                {s.awaitingReply && <strong> · {t.awaitingReply}</strong>}
              </small>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        ))}
      </>
    );
  }

  return (
    <>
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
      <h2 style={{ margin: '12px 2px' }}>{selected.name[lang]} · {selected.reg}</h2>

      <div className="card message-history-card">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {!messages ? (
            <div className="empty">{t.loading}</div>
          ) : messages.length ? (
            <MessageList lang={lang} messages={messages} viewer="teacher" />
          ) : (
            <div className="empty">{t.noFeedback}</div>
          )}
        </div>
      </div>

      <form className="card" onSubmit={send}>
        <label htmlFor="teacher-reply" className="field-label" style={{ marginTop: 0 }}>{t.reply}</label>
        <textarea
          id="teacher-reply"
          rows={4}
          maxLength={1000}
          value={draft}
          onChange={(e) => {
            dirty.current = e.target.value.trim() !== '';
            setDraft(e.target.value);
          }}
        />
        <button type="submit" className="btn" style={{ marginTop: 12 }} disabled={sending || !draft.trim()}>
          {sending ? t.sending : t.send}
        </button>
      </form>
    </>
  );
}
