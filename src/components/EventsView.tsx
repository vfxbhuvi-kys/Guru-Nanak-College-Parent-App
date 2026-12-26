import { useState } from 'react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { EventType, Lang, ParentPortalDataset } from '../types';

interface EventsViewProps {
  lang: Lang;
  portalData: ParentPortalDataset;
}

type FilterOption = 'all' | EventType;

export function EventsView({ lang, portalData }: EventsViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const [filter, setFilter] = useState<FilterOption>('all');

  const typeLabel: Record<EventType, string> = {
    exam: t.exam,
    sports: t.sports,
    holiday: t.holidayT,
    cult: t.cult,
    ptm: 'PTM',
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
      ? portalData.events
      : portalData.events.filter((ev) => ev.type === filter);

  return (
    <div className="anim-stagger">
      <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: '0 0 12px' }}>
        {t.tileExams}
      </h1>

      <div className="card">
        <h2 className={tamClass}>📝 {t.examTimetableTitle}</h2>

        {portalData.examTimetable.length === 0 && (
          <div className={`empty ${tamClass}`}>
            {lang === 'ta' ? 'தேர்வு அட்டவணை இன்னும் வெளியிடப்படவில்லை.' : 'The exam timetable is not published yet.'}
          </div>
        )}
        {portalData.examTimetable.map((ex) => {
          const [monthStr, dayStr] = ex.d.split(' ');
          return (
            <div key={ex.id} className="ev exam-row">
              <div className="date">
                {monthStr}
                <b>{dayStr}</b>
              </div>
              <div className={`t ${tamClass}`}>
                <div className="row" style={{ gap: 6, marginBottom: 3 }}>
                  <span style={{ fontWeight: 800 }}>
                    {ex.code} · {pickText(ex.subject, lang)}
                  </span>
                </div>
                <div className="muted" style={{ fontSize: 12 }}>
                  {pickText(ex.session, lang)}
                </div>
                <div className="muted" style={{ fontSize: 12 }}>
                  {pickText(ex.hall, lang)}
                </div>
              </div>
            </div>
          );
        })}

        <div
          className={`note-box info ${tamClass}`}
          style={{ marginTop: 12, marginBottom: 0 }}
        >
          {t.examTimetableNote}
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
                  {ev.detail && <div className="muted" style={{ fontSize: 12 }}>{ev.detail}</div>}
                </div>
                <span className={`cat ${ev.type} ${tamClass}`}>
                  {typeLabel[ev.type]}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
