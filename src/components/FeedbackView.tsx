import { MessageSquareText } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { APP_TEXT } from '../data/appText';
import { pickText, TRANSLATIONS } from '../data/translations';
import type { Lang, ParentAlert, ParentPortalDataset, SentMessage } from '../types';

interface FeedbackViewProps {
  lang: Lang;
  portalData: ParentPortalDataset;
  alerts: ParentAlert[];
  sentMessages: SentMessage[];
  onSendMessage: (subjectIndex: number, text: string) => void;
  onNotify: (msg: string) => void;
}

export function FeedbackView({
  lang,
  portalData,
  alerts,
  sentMessages,
  onSendMessage,
  onNotify,
}: FeedbackViewProps) {
  const isTamil = lang === 'ta';
  const tamClass = isTamil ? 'tam' : '';
  const t = TRANSLATIONS[lang];
  const [subjectIndex, setSubjectIndex] = useState(0);
  const [messageDraft, setMessageDraft] = useState('');

  const messageThread = [
    ...alerts
      .filter((alert) => alert.kind === 'absent' || alert.kind === 'result')
      .map((alert) => ({
        id: alert.id,
        from: 'alert' as const,
        subjectIndex: 0,
        date: alert.time,
        title: pickText(alert.title, lang),
        text: pickText(alert.body, lang),
        queuedOffline: false,
      })),
    ...portalData.teacherFb.map((item, index) => ({
      id: 'teacher-' + index,
      from: 'teacher' as const,
      subjectIndex: item.s,
      date: item.d,
      title: '',
      text: pickText(item, lang),
      queuedOffline: false,
    })),
    ...sentMessages.map((item) => ({
      id: item.id,
      from: 'parent' as const,
      subjectIndex: item.s,
      date: item.d === 'Today' ? t.today : item.d,
      title: '',
      text: item.m,
      queuedOffline: Boolean(item.queuedOffline),
    })),
  ];

  function handleMessageSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = messageDraft.trim();
    if (!cleaned) {
      onNotify(t.emptyMsgToast);
      return;
    }
    onSendMessage(subjectIndex, cleaned);
    setMessageDraft('');
    onNotify(APP_TEXT[lang].saved);
  }

  return (
    <div className="anim-stagger feedback-page">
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
          <span className="feedback-count">{messageThread.length}</span>
        </div>
        <div className="card message-history-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messageThread.length ? messageThread.map((msg) => (
              <article
                key={msg.id}
                className={`msg-bubble ${msg.from === 'parent' ? 'from-parent' : msg.from === 'alert' ? 'from-alert' : ''} ${tamClass}`}
              >
                <div className="muted" style={{ fontSize: 12, fontWeight: 700 }}>
                  {msg.from === 'alert'
                    ? (isTamil ? 'கல்லூரி அறிவிப்பு' : 'College Alert')
                    : msg.from === 'teacher'
                      ? `${t.fromT} · ${pickText(portalData.subjects[msg.subjectIndex] ?? portalData.subjects[0], lang)}`
                      : `${t.you} · ${pickText(portalData.subjects[msg.subjectIndex] ?? portalData.subjects[0], lang)}`}
                  {' · '}{msg.date}
                </div>
                {msg.title && <div style={{ fontWeight: 800, fontSize: 14, marginTop: 2 }}>{msg.title}</div>}
                <div>{msg.text}</div>
                {msg.queuedOffline && (
                  <div className="mid" style={{ fontSize: 11, fontWeight: 700, marginTop: 4 }}>
                    ⏳ {t.queuedOffline}
                  </div>
                )}
              </article>
            )) : (
              <div className={`empty ${tamClass}`}>{t.noMsgs}</div>
            )}
          </div>
        </div>
      </section>

      <section className="card message-compose-card">
        <h2 className={tamClass}>✏️ {t.write}</h2>
        <div className={`note-box warn ${tamClass}`}>
          {isTamil
            ? 'செய்திகள் இந்தக் கைப்பேசியில் மட்டுமே சேமிக்கப்படும். ஆசிரியருக்கு இன்னும் அனுப்பப்படாது.'
            : 'Messages are only saved on this phone. They do not reach the teacher yet.'}
        </div>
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
            value={messageDraft}
            onChange={(event) => setMessageDraft(event.target.value)}
            placeholder={t.placeholder}
          />
          <div style={{ marginTop: 12 }}>
            <button type="submit" className={`btn ${tamClass}`}>{t.send}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
