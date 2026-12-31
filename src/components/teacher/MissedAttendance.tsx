import { useEffect, useState } from 'react';
import { APP_TEXT } from '../../data/appText';
import { api, type Missed } from '../../services/api';
import type { Lang } from '../../types';

interface Props {
  lang: Lang;
  /** The HOD also sees whose class it is. */
  showTeacher: boolean;
  onOpen: (missed: Missed) => void;
  /** How many periods are missing, once known. */
  onCount: (periods: number) => void;
  /** One line with the count, for the home screen. */
  compact?: boolean;
}

/** The red warning that stays until every due period is saved. */
export function MissedAttendance({ lang, showTeacher, onOpen, onCount, compact }: Props) {
  const t = APP_TEXT[lang];
  const [list, setList] = useState<Missed[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      api
        .missed()
        .then((res) => {
          if (cancelled) return;
          setList(res.missed);
          onCount(res.missed.reduce((sum, m) => sum + m.periods.length, 0));
        })
        .catch(() => undefined);
    load();
    // A period falls due while the page is open.
    const timer = window.setInterval(load, 5 * 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  if (!list.length) return null;
  if (compact) {
    return (
      <button type="button" className="note-box bad low-warning" role="alert" onClick={() => onOpen(list[0])}>
        {t.missedTitle}: {list.reduce((sum, m) => sum + m.periods.length, 0)}
      </button>
    );
  }
  return (
    <div className="note-box bad missed" role="alert">
      <b>{t.missedTitle}</b>
      {list.map((m) => (
        <button key={`${m.date}-${m.year}${m.section}`} type="button" className="note-box-btn" onClick={() => onOpen(m)}>
          {m.date} · {m.year}{m.section} · {m.periods.map((p) => `P${p}`).join(' ')}
          {showTeacher && ` · ${m.teacher}`}
        </button>
      ))}
    </div>
  );
}
