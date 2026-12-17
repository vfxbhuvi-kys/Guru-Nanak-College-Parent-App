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
        <h2 className={tamClass}>🤝 {t.ptmTitle}</h2>

        <div className={`kv ${tamClass}`} style={{ marginTop: 0 }}>
          <span>{t.ptmDateLabel}</span>
          <b>{pickText(portalData.ptmInfo.date, lang)}</b>
          <span>{t.ptmTimeLabel}</span>
          <b>{pickText(portalData.ptmInfo.time, lang)}</b>
          <span>{t.ptmTeacherLabel}</span>
          <b>{pickText(portalData.ptmInfo.teacher, lang)}</b>
          <span>{t.ptmVenueLabel}</span>
          <b>{pickText(portalData.ptmInfo.venue, lang)}</b>
        </div>

        <div
          className={`note-box info ${tamClass}`}
          style={{ marginTop: 12, marginBottom: 0 }}
        >
          {t.ptmNote}
        </div>
      </div>

      <div className="card">
        <h2 className={tamClass}>📝 {t.examTimetableTitle}</h2>

        {portalData.examTimetable.map((ex) => {
          const [monthStr, dayStr] = ex.d.split(' ');
          const isArrear = ex.kind === 'arrear';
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
                  <span className={`pill ${isArrear ? 'low' : 'good'}`}>
                    {isArrear ? t.arrearExamTag : t.semExamTag}
                  </span>
                </div>
                <div className="muted" style={{ fontSize: 12 }}>
                  {pickText(ex.session, lang)}
                </div>
                <div className="muted" style={{ fontSize: 12 }}>
                  {pickText(ex.hall, lang)} · {t.seatLabel} <b>{ex.seat}</b>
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
