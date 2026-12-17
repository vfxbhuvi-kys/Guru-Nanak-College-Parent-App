import { MessageCircle, Phone, Smartphone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type {
  Lang,
  ParentAlert,
  ParentPortalDataset,
  SentMessage,
} from '../types';

interface MessagesViewProps {
  lang: Lang;
  isOffline: boolean;
  portalData: ParentPortalDataset;
  alerts: ParentAlert[];
  sentMessages: SentMessage[];
  onSendMessage: (subjectIndex: number, text: string) => void;
  onNotify: (msg: string) => void;
}

export function MessagesView({
  lang,
  isOffline,
  portalData,
  alerts,
  sentMessages,
  onSendMessage,
  onNotify,
}: MessagesViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  const [expandedContact, setExpandedContact] = useState<string | null>(null);
  const [subjectIndex, setSubjectIndex] = useState(0);
  const [draft, setDraft] = useState('');

  const encodedMsg = encodeURIComponent(
    t.waGreeting(
      pickText(portalData.student.name, lang),
      portalData.student.reg,
      pickText(portalData.student.year, lang)
    )
  );

  const autoAlerts = alerts.filter(
    (a) => a.kind === 'absent' || a.kind === 'result'
  );

  const thread = [
    ...autoAlerts.map((al) => ({
      id: al.id,
      from: 'alert' as const,
      subjectIdx: 0,
      date: al.time,
      title: pickText(al.title, lang),
      text: pickText(al.body, lang),
      queuedOffline: false,
    })),
    ...portalData.teacherFb.map((fb, idx) => ({
      id: `fb-${idx}`,
      from: 'teacher' as const,
      subjectIdx: fb.s,
      date: fb.d,
      title: '',
      text: pickText(fb, lang),
      queuedOffline: false,
    })),
    ...sentMessages.map((m) => ({
      id: m.id,
      from: 'parent' as const,
      subjectIdx: m.s,
      date: m.d === 'Today' ? t.today : m.d,
      title: '',
      text: m.m,
      queuedOffline: Boolean(m.queuedOffline),
    })),
  ];

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) {
      onNotify(t.emptyMsgToast);
      return;
    }
    onSendMessage(subjectIndex, cleaned);
    setDraft('');
    onNotify(isOffline ? t.queuedToast : t.sentToast);
  }

  return (
    <div className="anim-stagger">
      <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: '0 0 12px' }}>
        {t.tileContacts}
      </h1>

      <section className="contact-section" aria-labelledby="contact-details-title">
        <div className="section-heading">
          <h2 id="contact-details-title" className={tamClass}>
            {lang === 'ta' ? 'தொடர்பு விவரங்கள்' : 'Contact details'}
          </h2>
          <p className="muted">
            {lang === 'ta' ? 'கல்லூரியை நேரடியாக தொடர்பு கொள்ளவும்' : 'Call or message the college using the details below.'}
          </p>
        </div>
        <div className="card contact-details-card">
        {portalData.contacts.map((c) => {
          const telDigits = c.phone.replace(/\s+/g, '');
          const waDigits = c.phone.replace(/\D/g, '');
          return (
            <div key={c.phone} className="contact-row">
              <button
                type="button"
                className="contact-reveal-btn"
                aria-expanded={expandedContact === c.phone}
                onClick={() => setExpandedContact((current) => current === c.phone ? null : c.phone)}
              >
                <span>
                  <span style={{ display: 'block', fontWeight: 700 }} className={tamClass}>
                    {pickText(c.role, lang)} · {pickText(c.name, lang)}
                  </span>
                  <span className="muted" style={{ fontSize: 12 }}>
                    {expandedContact === c.phone
                      ? (lang === 'ta' ? 'தொலைபேசி எண்ணை மறைக்க தட்டவும்' : 'Tap to hide phone number')
                      : (lang === 'ta' ? 'எண்ணைப் பார்க்க தட்டவும்' : 'Tap to view phone number')}
                  </span>
                </span>
                <span className="contact-reveal-icon" aria-hidden="true">{expandedContact === c.phone ? '−' : '+'}</span>
              </button>
              {expandedContact === c.phone && (
                <>
                  <div className="ph-inline" style={{ fontSize: 15, marginTop: 10 }}>
                    {c.phone}
                  </div>
                  <div className="contact-actions">
                <a className={`contact-btn call-btn ${tamClass}`} href={`tel:${telDigits}`}>
                  <Phone size={14} aria-hidden="true" />
                  {t.tapCall}
                </a>
                {c.isMobile && (
                  <>
                    <a
                      className={`contact-btn wa-btn ${tamClass}`}
                      href={`https://wa.me/${waDigits}?text=${encodedMsg}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle size={14} aria-hidden="true" />
                      {t.tapWhatsapp}
                    </a>
                    <a
                      className={`contact-btn sms-btn ${tamClass}`}
                      href={`sms:${telDigits}?body=${encodedMsg}`}
                    >
                      <Smartphone size={14} aria-hidden="true" />
                      {t.tapSms}
                    </a>
                  </>
                )}
                  </div>
                </>
              )}
            </div>
          );
        })}
        </div>
      </section>

      <section className="message-section" aria-labelledby="message-history-title">
      <div className="section-heading">
        <h2 id="message-history-title" className={tamClass}>
          {lang === 'ta' ? 'செய்திகள்' : 'Messages'}
        </h2>
        <p className="muted">
          {lang === 'ta' ? 'உங்கள் செய்தி உரையாடல்களையும் பதில்களையும் இங்கே பார்க்கலாம்.' : 'View your conversations and replies separately from college contact numbers.'}
        </p>
      </div>
      <div className="card message-history-card">
        <h2 className={tamClass}>💬 {t.mgTitle}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {thread.length > 0 ? (
            thread.map((msg) => (
              <div
                key={msg.id}
                className={`msg-bubble ${
                  msg.from === 'parent'
                    ? 'from-parent'
                    : msg.from === 'alert'
                      ? 'from-alert'
                      : ''
                } ${tamClass}`}
              >
                <div className="muted" style={{ fontSize: 12, fontWeight: 700 }}>
                  {msg.from === 'alert'
                    ? t.fromSys
                    : msg.from === 'teacher'
                      ? `${t.fromT} · ${pickText(portalData.subjects[msg.subjectIdx] ?? portalData.subjects[0], lang)}`
                      : `${t.you} · ${pickText(portalData.subjects[msg.subjectIdx] ?? portalData.subjects[0], lang)}`}{' '}
                  · {msg.date}
                </div>
                {msg.title && (
                  <div style={{ fontWeight: 800, fontSize: 14, marginTop: 2 }}>
                    {msg.title}
                  </div>
                )}
                <div>{msg.text}</div>
                {msg.queuedOffline && (
                  <div className="mid" style={{ fontSize: 11, fontWeight: 700, marginTop: 4 }}>
                    ⏳ {t.queuedOffline}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className={`empty ${tamClass}`}>{t.noMsgs}</div>
          )}
        </div>
      </div>

      <div className="card message-compose-card">
        <h2 className={tamClass}>✏️ {t.write}</h2>
        <form onSubmit={handleSubmit}>
          <label htmlFor="fsub" className={`field-label ${tamClass}`}>
            {t.subj}
          </label>
          <select
            id="fsub"
            value={subjectIndex}
            onChange={(e) => setSubjectIndex(Number(e.target.value))}
          >
            {portalData.subjects.map((sub, i) => (
              <option key={sub.code} value={i}>
                {pickText(sub, lang)}
              </option>
            ))}
          </select>

          <label htmlFor="fmsg" className={`field-label ${tamClass}`}>
            {t.text}
          </label>
          <textarea
            id="fmsg"
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t.placeholder}
            className={tamClass}
          />
          <div style={{ marginTop: 12 }}>
            <button type="submit" className={`btn ${tamClass}`}>
              {t.send}
            </button>
          </div>
        </form>
      </div>
      </section>
    </div>
  );
}
