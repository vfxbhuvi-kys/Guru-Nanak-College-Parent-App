import { MessageCircle, Phone, Smartphone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { COLLEGE_DATA } from '../data/collegeData';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, ParentAlert, SentMessage } from '../types';

interface MessagesViewProps {
  lang: Lang;
  isOffline: boolean;
  alerts: ParentAlert[];
  sentMessages: SentMessage[];
  onSendMessage: (subjectIndex: number, text: string) => void;
  onNotify: (msg: string) => void;
}

export function MessagesView({
  lang,
  isOffline,
  alerts,
  sentMessages,
  onSendMessage,
  onNotify,
}: MessagesViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  const [subjectIndex, setSubjectIndex] = useState(0);
  const [draft, setDraft] = useState('');

  const classTeacher = COLLEGE_DATA.contacts[1];
  const teacherTel = classTeacher.phone.replace(/\s+/g, '');
  const teacherWa = classTeacher.phone.replace(/\D/g, '');
  const encodedMsg = encodeURIComponent(t.waGreeting);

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
    ...COLLEGE_DATA.teacherFb.map((fb, idx) => ({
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
    <>
      <div className="card">
        <h2 className={tamClass}>☎️ {t.quickSupport}</h2>
        <div className={tamClass} style={{ fontWeight: 700 }}>
          {pickText(classTeacher.name, lang)} ·{' '}
          <span className="muted">{classTeacher.phone}</span>
        </div>
        <div className="contact-actions" style={{ marginTop: 10 }}>
          <a className={`contact-btn call-btn ${tamClass}`} href={`tel:${teacherTel}`}>
            <Phone size={14} aria-hidden="true" />
            {t.tapCall}
          </a>
          <a
            className={`contact-btn wa-btn ${tamClass}`}
            href={`https://wa.me/${teacherWa}?text=${encodedMsg}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={14} aria-hidden="true" />
            {t.tapWhatsapp}
          </a>
          <a
            className={`contact-btn sms-btn ${tamClass}`}
            href={`sms:${teacherTel}?body=${encodedMsg}`}
          >
            <Smartphone size={14} aria-hidden="true" />
            {t.tapSms}
          </a>
        </div>
      </div>

      <div className="card">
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
                      ? `${t.fromT} · ${pickText(COLLEGE_DATA.subjects[msg.subjectIdx], lang)}`
                      : `${t.you} · ${pickText(COLLEGE_DATA.subjects[msg.subjectIdx], lang)}`}{' '}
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

      <div className="card">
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
            {COLLEGE_DATA.subjects.map((sub, i) => (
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

      <div className="card">
        <h2 className={tamClass}>🤝 {t.ptmInMsg}</h2>
        <div className={`kv ${tamClass}`} style={{ marginTop: 0 }}>
          <span>{t.ptmDateLabel}</span>
          <b>{pickText(COLLEGE_DATA.ptmInfo.date, lang)}</b>
          <span>{t.ptmTimeLabel}</span>
          <b>{pickText(COLLEGE_DATA.ptmInfo.time, lang)}</b>
          <span>{t.ptmTeacherLabel}</span>
          <b>{pickText(COLLEGE_DATA.ptmInfo.teacher, lang)}</b>
          <span>{t.ptmVenueLabel}</span>
          <b>{pickText(COLLEGE_DATA.ptmInfo.venue, lang)}</b>
        </div>
      </div>
    </>
  );
}
