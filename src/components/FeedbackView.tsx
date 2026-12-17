import { MessageSquareText, Send, Star } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { pickText, TRANSLATIONS } from '../data/translations';
import type { Lang, LocalizedText, ParentAlert, ParentPortalDataset, SentMessage } from '../types';

interface FeedbackEntry {
  id: string;
  category: string;
  rating: number;
  message: string;
  date: string;
}
interface FeedbackViewProps {
  lang: Lang;
  studentName: LocalizedText;
  isOffline: boolean;
  portalData: ParentPortalDataset;
  alerts: ParentAlert[];
  sentMessages: SentMessage[];
  onSendMessage: (subjectIndex: number, text: string) => void;
  onNotify: (msg: string) => void;
}
const STORAGE_KEY = 'gnc_parent_feedback_v1';
function readFeedback(): FeedbackEntry[] {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value ? JSON.parse(value) as FeedbackEntry[] : [];
  } catch { return []; }
}

export function FeedbackView({ lang, studentName, isOffline, portalData, alerts, sentMessages, onSendMessage, onNotify }: FeedbackViewProps) {
  const isTamil = lang === 'ta';
  const tamClass = isTamil ? 'tam' : '';
  const t = TRANSLATIONS[lang];
  const [entries, setEntries] = useState<FeedbackEntry[]>(readFeedback);
  const [category, setCategory] = useState('general');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [subjectIndex, setSubjectIndex] = useState(0);
  const [messageDraft, setMessageDraft] = useState('');

  const messageThread = [
    ...alerts.filter((a) => a.kind === 'absent' || a.kind === 'result').map((a) => ({
      id: a.id, from: 'alert' as const, subjectIndex: 0, date: a.time,
      title: pickText(a.title, lang), text: pickText(a.body, lang), queuedOffline: false,
    })),
    ...portalData.teacherFb.map((fb, i) => ({
      id: \`teacher-\${i}\`, from: 'teacher' as const, subjectIndex: fb.s,
      date: fb.d, title: '', text: pickText(fb, lang), queuedOffline: false,
    })),
    ...sentMessages.map((m) => ({
      id: m.id, from: 'parent' as const, subjectIndex: m.s,
      date: m.d === 'Today' ? t.today : m.d, title: '', text: m.m,
      queuedOffline: Boolean(m.queuedOffline),
    })),
  ];

  function handleFeedbackSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = message.trim();
    if (!cleaned) {
      setNotice(isTamil ? 'தயவுசெய்து உங்கள் கருத்தை எழுதவும்.' : 'Please enter your feedback before submitting.');
      return;
    }
    const next = [{
      id: \`feedback-\${Date.now()}\`, category, rating, message: cleaned,
      date: new Date().toLocaleDateString(isTamil ? 'ta-IN' : 'en-IN'),
    }, ...entries];
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setEntries(next);
      setMessage('');
      setRating(5);
      setNotice(isTamil ? 'உங்கள் கருத்து இந்த சாதனத்தில் சேமிக்கப்பட்டது.' : 'Your feedback has been saved on this device.');
    } catch {
      setNotice(isTamil ? 'கருத்தை சேமிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.' : 'Could not save feedback. Please try again.');
    }
  }

  function handleMessageSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = messageDraft.trim();
    if (!cleaned) { onNotify(t.emptyMsgToast); return; }
    onSendMessage(subjectIndex, cleaned);
    setMessageDraft('');
    onNotify(isOffline ? t.queuedToast : t.sentToast);
  }

  const categoryLabel = (value: string) => {
    const labels: Record<string, { en: string; ta: string }> = {
      general: { en: 'General', ta: 'பொதுவானது' },
      academics: { en: 'Academics', ta: 'கல்வி' },
      attendance: { en: 'Attendance', ta: 'வருகை' },
      app: { en: 'App experience', ta: 'செயலி அனுபவம்' },
      facilities: { en: 'Facilities', ta: 'வசதிகள்' },
    };
    return labels[value]?.[lang] ?? value;
  };

  return (
    <div className="anim-stagger feedback-page">
      <div className="feedback-intro">
        <div className="feedback-icon"><MessageSquareText size={24} /></div>
        <h1 className={tamClass}>{isTamil ? 'கருத்து & செய்திகள்' : 'Feedback & Messages'}</h1>
        <p className="muted">{isTamil ? 'உங்கள் கருத்துகளை பகிரவும்; கல்லூரியுடன் நடந்த செய்தி உரையாடல்களையும் இங்கே பார்க்கலாம்.' : 'Share feedback and keep your college message conversations together in one place.'}</p>
      </div>

      <section className="card feedback-form-card">
        <h2 className={tamClass}>{isTamil ? 'கருத்து தெரிவிக்கவும்' : 'Give feedback'}</h2>
        <div className="feedback-student muted">{isTamil ? 'மாணவர்' : 'Student'}: {pickText(studentName, lang)}</div>
        <form onSubmit={handleFeedbackSubmit}>
          <label className={\`field-label \${tamClass}\`} htmlFor="feedback-category">{isTamil ? 'தலைப்பு' : 'Category'}</label>
          <select id="feedback-category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="general">{categoryLabel('general')}</option>
            <option value="academics">{categoryLabel('academics')}</option>
            <option value="attendance">{categoryLabel('attendance')}</option>
            <option value="app">{categoryLabel('app')}</option>
            <option value="facilities">{categoryLabel('facilities')}</option>
          </select>
          <div className="field-label">{isTamil ? 'மதிப்பீடு' : 'Your rating'}</div>
          <div className="feedback-rating" role="group" aria-label={isTamil ? 'மதிப்பீடு' : 'Rating'}>
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" className={value <= rating ? 'rating-star active' : 'rating-star'} aria-label={\`\${value} \${isTamil ? 'நட்சத்திரங்கள்' : 'stars'}\`} aria-pressed={rating === value} onClick={() => setRating(value)}>
                <Star size={22} fill={value <= rating ? 'currentColor' : 'none'} />
              </button>
            ))}
            <span className="muted">{rating}/5</span>
          </div>
          <label className={\`field-label \${tamClass}\`} htmlFor="feedback-message">{isTamil ? 'உங்கள் கருத்து' : 'Message'}</label>
          <textarea id="feedback-message" rows={4} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={isTamil ? 'உங்கள் கருத்தை இங்கே எழுதவும்...' : 'Write your feedback here...'} required />
          <div className="feedback-form-footer"><span className="muted">{message.length}/1000</span><button type="submit" className="feedback-submit"><Send size={16} />{isTamil ? 'சமர்ப்பிக்கவும்' : 'Submit feedback'}</button></div>
          {notice && <p className="feedback-notice" role="status">{notice}</p>}
        </form>
      </section>

      <section className="feedback-history">
        <div className="feedback-history-heading"><h2 className={tamClass}>{isTamil ? 'நீங்கள் அளித்த கருத்துகள்' : 'Feedback you gave'}</h2><span className="feedback-count">{entries.length}</span></div>
        {entries.length ? entries.map((entry) => (
          <article className="card feedback-entry" key={entry.id}>
            <div className="feedback-entry-top"><span className="feedback-category">{categoryLabel(entry.category)}</span><span className="muted">{entry.date}</span></div>
            <div className="feedback-entry-rating" aria-label={\`\${entry.rating} out of 5 stars\`}>{'★'.repeat(entry.rating)}<span>{'☆'.repeat(5 - entry.rating)}</span></div>
            <p>{entry.message}</p>
          </article>
        )) : <div className="card empty">{isTamil ? 'இதுவரை கருத்துகள் எதுவும் வழங்கப்படவில்லை.' : 'You have not submitted any feedback yet.'}</div>}
      </section>

      <section className="feedback-messages">
        <div className="feedback-history-heading"><h2 className={tamClass}>{isTamil ? 'செய்திகள் & பதில்கள்' : 'Messages & replies'}</h2><span className="feedback-count">{messageThread.length}</span></div>
        <div className="card message-history-card">
          <h3 className={tamClass}>💬 {t.mgTitle}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messageThread.length ? messageThread.map((msg) => (
              <div key={msg.id} className={\`msg-bubble \${msg.from === 'parent' ? 'from-parent' : msg.from === 'alert' ? 'from-alert' : ''} \${tamClass}\`}>
                <div className="muted" style={{ fontSize: 12, fontWeight: 700 }}>
                  {msg.from === 'alert' ? t.fromSys : msg.from === 'teacher' ? \`\${t.fromT} · \${pickText(portalData.subjects[msg.subjectIndex] ?? portalData.subjects[0], lang)}\` : \`\${t.you} · \${pickText(portalData.subjects[msg.subjectIndex] ?? portalData.subjects[0], lang)}\`} · {msg.date}
                </div>
                {msg.title && <div style={{ fontWeight: 800, fontSize: 14, marginTop: 2 }}>{msg.title}</div>}
                <div>{msg.text}</div>
                {msg.queuedOffline && <div className="mid" style={{ fontSize: 11, fontWeight: 700, marginTop: 4 }}>⏳ {t.queuedOffline}</div>}
              </div>
            )) : <div className={\`empty \${tamClass}\`}>{t.noMsgs}</div>}
          </div>
        </div>
        <div className="card message-compose-card">
          <h3 className={tamClass}>✏️ {t.write}</h3>
          <form onSubmit={handleMessageSubmit}>
            <label htmlFor="feedback-message-subject" className={\`field-label \${tamClass}\`}>{t.subj}</label>
            <select id="feedback-message-subject" value={subjectIndex} onChange={(e) => setSubjectIndex(Number(e.target.value))}>
              {portalData.subjects.map((subject, index) => <option key={subject.code} value={index}>{pickText(subject, lang)}</option>)}
            </select>
            <label htmlFor="feedback-message-draft" className={\`field-label \${tamClass}\`}>{t.text}</label>
            <textarea id="feedback-message-draft" rows={3} value={messageDraft} onChange={(e) => setMessageDraft(e.target.value)} placeholder={t.placeholder} />
            <div style={{ marginTop: 12 }}><button type="submit" className={\`btn \${tamClass}\`}>{t.send}</button></div>
          </form>
        </div>
      </section>
      <p className="feedback-storage-note muted">{isTamil ? 'குறிப்பு: கருத்துப் படிவம் இந்த சாதனத்தில் மட்டுமே சேமிக்கப்படும். செய்திகள் கல்லூரியின் தற்போதைய செய்தி இணைப்பைப் பயன்படுத்தும்.' : 'Note: Feedback form entries are saved on this device only. Messages use the app’s existing college messaging connection.'}</p>
    </div>
  );
}
