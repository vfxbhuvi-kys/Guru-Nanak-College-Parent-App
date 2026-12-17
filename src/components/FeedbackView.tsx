import { MessageSquareText, Send, Star } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { pickText } from '../data/translations';
import type { Lang, LocalizedText } from '../types';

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
}

const STORAGE_KEY = 'gnc_parent_feedback_v1';

function readFeedback(): FeedbackEntry[] {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value ? (JSON.parse(value) as FeedbackEntry[]) : [];
  } catch {
    return [];
  }
}

export function FeedbackView({ lang, studentName }: FeedbackViewProps) {
  const isTamil = lang === 'ta';
  const tamClass = isTamil ? 'tam' : '';
  const [entries, setEntries] = useState<FeedbackEntry[]>(readFeedback);
  const [category, setCategory] = useState('general');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = message.trim();
    if (!cleaned) {
      setNotice(isTamil ? 'தயவுசெய்து உங்கள் கருத்தை எழுதவும்.' : 'Please enter your feedback before submitting.');
      return;
    }

    const next: FeedbackEntry[] = [{
      id: `feedback-${Date.now()}`,
      category,
      rating,
      message: cleaned,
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
        <h1 className={tamClass}>{isTamil ? 'உங்கள் கருத்து' : 'Your feedback'}</h1>
        <p className="muted">
          {isTamil
            ? 'கல்லூரி மற்றும் செயலி அனுபவத்தை மேம்படுத்த உங்கள் கருத்துகளை பகிரவும்.'
            : 'Share your thoughts to help improve the college and parent app experience.'}
        </p>
      </div>

      <section className="card feedback-form-card">
        <h2 className={tamClass}>{isTamil ? 'கருத்து தெரிவிக்கவும்' : 'Give feedback'}</h2>
        <div className="feedback-student muted">
          {isTamil ? 'மாணவர்' : 'Student'}: {pickText(studentName, lang)}
        </div>
        <form onSubmit={handleSubmit}>
          <label className={`field-label ${tamClass}`} htmlFor="feedback-category">
            {isTamil ? 'தலைப்பு' : 'Category'}
          </label>
          <select id="feedback-category" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="general">{categoryLabel('general')}</option>
            <option value="academics">{categoryLabel('academics')}</option>
            <option value="attendance">{categoryLabel('attendance')}</option>
            <option value="app">{categoryLabel('app')}</option>
            <option value="facilities">{categoryLabel('facilities')}</option>
          </select>

          <div className="field-label">{isTamil ? 'மதிப்பீடு' : 'Your rating'}</div>
          <div className="feedback-rating" role="group" aria-label={isTamil ? 'மதிப்பீடு' : 'Rating'}>
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                className={value <= rating ? 'rating-star active' : 'rating-star'}
                aria-label={`${value} ${isTamil ? 'நட்சத்திரங்கள்' : 'stars'}`}
                aria-pressed={rating === value}
                onClick={() => setRating(value)}
              >
                <Star size={22} fill={value <= rating ? 'currentColor' : 'none'} />
              </button>
            ))}
            <span className="muted">{rating}/5</span>
          </div>

          <label className={`field-label ${tamClass}`} htmlFor="feedback-message">
            {isTamil ? 'உங்கள் கருத்து' : 'Message'}
          </label>
          <textarea
            id="feedback-message"
            rows={4}
            maxLength={1000}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={isTamil ? 'உங்கள் கருத்தை இங்கே எழுதவும்...' : 'Write your feedback here...'}
            required
          />
          <div className="feedback-form-footer">
            <span className="muted">{message.length}/1000</span>
            <button type="submit" className="feedback-submit">
              <Send size={16} />
              {isTamil ? 'சமர்ப்பிக்கவும்' : 'Submit feedback'}
            </button>
          </div>
          {notice && <p className="feedback-notice" role="status">{notice}</p>}
        </form>
      </section>

      <section className="feedback-history">
        <div className="feedback-history-heading">
          <h2 className={tamClass}>{isTamil ? 'நீங்கள் அளித்த கருத்துகள்' : 'Feedback you gave'}</h2>
          <span className="feedback-count">{entries.length}</span>
        </div>
        {entries.length ? entries.map((entry) => (
          <article className="card feedback-entry" key={entry.id}>
            <div className="feedback-entry-top">
              <span className="feedback-category">{categoryLabel(entry.category)}</span>
              <span className="muted">{entry.date}</span>
            </div>
            <div className="feedback-entry-rating" aria-label={`${entry.rating} out of 5 stars`}>
              {'★'.repeat(entry.rating)}<span>{'☆'.repeat(5 - entry.rating)}</span>
            </div>
            <p>{entry.message}</p>
          </article>
        )) : (
          <div className="card empty">
            {isTamil ? 'இதுவரை கருத்துகள் எதுவும் வழங்கப்படவில்லை.' : 'You have not submitted any feedback yet.'}
          </div>
        )}
      </section>
      <p className="feedback-storage-note muted">
        {isTamil
          ? 'குறிப்பு: இந்த மாதிரி பதிப்பில் கருத்துகள் இந்த சாதனத்தில் மட்டுமே சேமிக்கப்படும்; கல்லூரி நிர்வாகத்திற்கு அனுப்பப்படாது.'
          : 'Note: In this demo version, feedback is saved on this device only and is not sent to college staff.'}
      </p>
    </div>
  );
}
