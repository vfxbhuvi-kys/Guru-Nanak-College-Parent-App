import { MessageSquareText } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { APP_TEXT } from '../data/appText';
import { pickText, TRANSLATIONS } from '../data/translations';
import { api, type FeedbackMessage } from '../services/api';
import type { Lang, ParentAlert, ParentPortalDataset } from '../types';
import { MessageList } from './MessageList';
import { back, go } from '../utils/router';

interface FeedbackViewProps {
  lang: Lang;
  portalData: ParentPortalDataset;
  alerts: ParentAlert[];
  page: 'messages' | 'write';
  onNotify: (msg: string) => void;
}

export function FeedbackView({
  lang,
  portalData,
  alerts,
  page,
  onNotify,
}: FeedbackViewProps) {
  const isTamil = lang === 'ta';
  const tamClass = isTamil ? 'tam' : '';
  const t = TRANSLATIONS[lang];
  const [subjectIndex, setSubjectIndex] = useState(0);
  const [messageDraft, setMessageDraft] = useState('');
  const [messages, setMessages] = useState<FeedbackMessage[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const a = APP_TEXT[lang];

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    api
      .feedbackList()
      .then((res) => !cancelled && setMessages(res.messages))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const collegeAlerts = alerts.filter((alert) => alert.kind === 'absent' || alert.kind === 'result');
  const total = collegeAlerts.length + (messages?.length ?? 0);
  const subjectName = (code: string) => {
    const subject = portalData.subjects.find((s) => s.code === code);
    return subject ? pickText(subject, lang) : code;
  };

  async function handleMessageSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = messageDraft.trim();
    if (!cleaned) {
      onNotify(t.emptyMsgToast);
      return;
    }
    setSending(true);
    try {
      await api.feedbackSend({ text: cleaned, subject: portalData.subjects[subjectIndex]?.code });
      setMessageDraft('');
      onNotify(a.sent);
      // Fetched again, so the new message is there on the page we return to.
      setAttempt((n) => n + 1);
      back();
    } catch {
      onNotify(a.noConnection);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="anim-stagger feedback-page">
      {page === 'messages' && (
        <>
      <div className="feedback-intro">
        <div className="feedback-icon"><MessageSquareText size={24} /></div>
        <h1 className={tamClass}>{isTamil ? 'செய்திகள் & ஆசிரியர் தொடர்பு' : 'Messages & Teacher Contact'}</h1>
        <p className="muted">
          {isTamil
            ? 'கல்லூரி அறிவிப்புகள், ஆசிரியர்களின் செய்திகள் மற்றும் நீங்கள் அனுப்பிய செய்திகளை இங்கே பார்க்கலாம்.'
            : 'View college alerts, teacher messages and your sent conversations here.'}
        </p>
      </div>

      <section className="feedback-messages">
        <div className="feedback-history-heading">
          <h2 className={tamClass}>{isTamil ? 'செய்திகள் & கல்லூரி அறிவிப்புகள்' : 'Messages & College Alerts'}</h2>
          <span className="feedback-count">{total}</span>
        </div>
        <div className="card message-history-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {collegeAlerts.map((alert) => (
              <article key={alert.id} className={`msg-bubble from-alert ${tamClass}`}>
                <div className="muted" style={{ fontSize: 12, fontWeight: 700 }}>
                  {isTamil ? 'கல்லூரி அறிவிப்பு' : 'College Alert'} · {alert.time}
                </div>
                <div style={{ fontWeight: 800, fontSize: 14, marginTop: 2 }}>{pickText(alert.title, lang)}</div>
                <div>{pickText(alert.body, lang)}</div>
              </article>
            ))}
            {failed ? (
              <div className={`note-box bad ${tamClass}`}>
                {a.noConnection}{' '}
                <button type="button" className="note-box-btn" onClick={() => setAttempt((n) => n + 1)}>
                  {a.retry}
                </button>
              </div>
            ) : !messages ? (
              <div className={`empty ${tamClass}`}>{a.loading}</div>
            ) : (
              <MessageList lang={lang} messages={messages} viewer="student" subjectName={subjectName} />
            )}
            {messages && !total && <div className={`empty ${tamClass}`}>{t.noMsgs}</div>}
          </div>
        </div>
      </section>

          <button type="button" className={`btn ${tamClass}`} onClick={() => go('feedback/write')}>
            ✏️ {t.write}
          </button>
        </>
      )}

      {page === 'write' && (
      <section className="card message-compose-card">
        <h2 className={tamClass}>✏️ {t.write}</h2>
        <form onSubmit={handleMessageSubmit}>
          <label htmlFor="feedback-message-subject" className={`field-label ${tamClass}`}>{t.subj}</label>
          <select
            id="feedback-message-subject"
            value={subjectIndex}
            onChange={(event) => setSubjectIndex(Number(event.target.value))}
          >
            {portalData.subjects.map((subject, index) => (
              <option key={subject.code} value={index}>{pickText(subject, lang)}</option>
            ))}
          </select>
          <label htmlFor="feedback-message-draft" className={`field-label ${tamClass}`}>{t.text}</label>
          <textarea
            id="feedback-message-draft"
            rows={4}
            maxLength={1000}
            value={messageDraft}
            onChange={(event) => setMessageDraft(event.target.value)}
            placeholder={t.placeholder}
          />
          <div style={{ marginTop: 12 }}>
            <button type="submit" className={`btn ${tamClass}`} disabled={sending}>
              {sending ? a.sending : t.send}
            </button>
          </div>
        </form>
      </section>
      )}
    </div>
  );
}
