import { useState } from 'react';
import { COLLEGE_DATA } from '../data/collegeData';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { EventType, Lang } from '../types';

interface EventsViewProps {
  lang: Lang;
}

type FilterOption = 'all' | EventType;

export function EventsView({ lang }: EventsViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const [filter, setFilter] = useState<FilterOption>('all');

  const typeLabel: Record<EventType, string> = {
    exam: t.exam,
    sports: t.sports,
    holiday: t.holidayT,
    cult: t.cult,
  };

  const filters: Array<[FilterOption, string]> = [
    ['all', t.allFilter],
    ['exam', t.exam],
    ['sports', t.sports],
    ['holiday', t.holidayT],
    ['cult', t.cult],
  ];

  const visibleEvents =
    filter === 'all'
      ? COLLEGE_DATA.events
      : COLLEGE_DATA.events.filter((ev) => ev.type === filter);

  return (
    <>
      <div className="card">
        <h2 className={tamClass}>🤝 {t.ptmTitle}</h2>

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

        <div
          className={`note-box info ${tamClass}`}
          style={{ marginTop: 12, marginBottom: 0 }}
        >
          {t.ptmNote}
        </div>
      </div>

      <div className="card">
        <h2 className={tamClass}>📅 {t.eTitle}</h2>
        <div className="filter-row">
          {filters.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`filter-pill ${filter === key ? 'on' : ''} ${tamClass}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {visibleEvents.length === 0 ? (
          <div className={`empty ${tamClass}`}>{t.noEvents}</div>
        ) : (
          visibleEvents.map((ev) => {
            const [monthStr, dayStr] = ev.d.split(' ');
            return (
              <div key={`${ev.d}-${ev.en}`} className="ev">
                <div className="date">
                  {monthStr}
                  <b>{dayStr}</b>
                </div>
                <div className={`t ${tamClass}`}>
                  <div style={{ fontWeight: 700 }}>{pickText(ev, lang)}</div>
                </div>
                <span className={`cat ${ev.type} ${tamClass}`}>
                  {typeLabel[ev.type]}
                </span>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
