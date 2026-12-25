import { APP_TEXT } from '../data/appText';
import type { FeedbackMessage } from '../services/api';
import type { Lang } from '../types';

interface MessageListProps {
  lang: Lang;
  messages: FeedbackMessage[];
  /** Whose messages are labelled "You". */
  viewer: 'student' | 'teacher';
  subjectName?: (code: string) => string;
}

export function MessageList({ lang, messages, viewer, subjectName }: MessageListProps) {
  const t = APP_TEXT[lang];
  return (
    <>
      {messages.map((m) => (
        <article key={m.id} className={`msg-bubble ${m.from === 'student' ? 'from-parent' : ''}`}>
          <div className="muted" style={{ fontSize: 12, fontWeight: 700 }}>
            {m.from === viewer ? t.you : m.from === 'teacher' ? m.name[lang] : t.parent}
            {m.subject && subjectName ? ` · ${subjectName(m.subject)}` : ''}
            {' · '}
            {new Date(m.at).toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
              timeZone: 'Asia/Kolkata',
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: '2-digit',
            })}
          </div>
          <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.text}</div>
        </article>
      ))}
    </>
  );
}
