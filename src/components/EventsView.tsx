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
        {lang === 'ta' ? 'நிகழ்வுகள்' : 'Events'}
      </h1>

      <div className="card">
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
