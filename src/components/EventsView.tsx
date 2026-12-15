import { useState, type FormEvent } from 'react';
import { COLLEGE_DATA } from '../data/collegeData';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { EventType, Lang, PtmChoice } from '../types';

interface EventsViewProps {
  lang: Lang;
  ptmChoice: PtmChoice | null;
  onSavePtmChoice: (choice: PtmChoice) => void;
  onNotify: (msg: string) => void;
}

type FilterOption = 'all' | EventType;

function formatTime12(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  if (Number.isNaN(h)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr || '00'} ${suffix}`;
}

export function EventsView({
  lang,
  ptmChoice,
  onSavePtmChoice,
  onNotify,
}: EventsViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const [filter, setFilter] = useState<FilterOption>('all');
  const [chosenDate, setChosenDate] = useState(
    ptmChoice?.date || COLLEGE_DATA.ptmInfo.dates[0].value
  );
  const [chosenTime, setChosenTime] = useState(ptmChoice?.time || '10:30');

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

  function handleSavePtm(e: FormEvent) {
    e.preventDefault();
    onSavePtmChoice({ date: chosenDate, time: chosenTime });
    onNotify(t.ptmSavedToast);
  }

  const savedDateObj = ptmChoice
    ? COLLEGE_DATA.ptmInfo.dates.find((d) => d.value === ptmChoice.date)
    : undefined;

  return (
    <>
      <div className="card">
        <h2 className={tamClass}>🤝 {t.ptmTitle}</h2>

        <div className={`kv ${tamClass}`} style={{ marginTop: 0, marginBottom: 12 }}>
          <span>{t.ptmWhenLabel}</span>
          <b>{pickText(COLLEGE_DATA.ptmInfo.dateRange, lang)}</b>
          <span>{t.ptmVenueLabel}</span>
          <b>{pickText(COLLEGE_DATA.ptmInfo.venue, lang)}</b>
        </div>

        <form onSubmit={handleSavePtm}>
          <div
            className={tamClass}
            style={{ fontWeight: 800, fontSize: 14, marginBottom: 4 }}
          >
            {t.ptmChooseTitle}
          </div>

          <label htmlFor="ptm-date" className={`field-label ${tamClass}`}>
            {t.ptmChooseDate}
          </label>
          <select
            id="ptm-date"
            value={chosenDate}
            onChange={(e) => setChosenDate(e.target.value)}
            className={tamClass}
          >
            {COLLEGE_DATA.ptmInfo.dates.map((d) => (
              <option key={d.value} value={d.value}>
                {pickText(d, lang)}
              </option>
            ))}
          </select>

          <label htmlFor="ptm-time" className={`field-label ${tamClass}`}>
            {t.ptmChooseTime}
          </label>
          <input
            id="ptm-time"
            type="time"
            value={chosenTime}
            onChange={(e) => setChosenTime(e.target.value)}
          />

          <div style={{ marginTop: 12 }}>
            <button type="submit" className={`btn ${tamClass}`}>
              {t.ptmSaveBtn}
            </button>
          </div>
        </form>

        {ptmChoice && (
          <div
            className={`note-box ${tamClass}`}
            style={{
              marginTop: 12,
              marginBottom: 0,
              background: 'var(--okbg)',
              color: 'var(--ok)',
              fontWeight: 700,
            }}
          >
            ✓{' '}
            {t.ptmConfirmed(
              savedDateObj ? pickText(savedDateObj, lang) : ptmChoice.date,
              formatTime12(ptmChoice.time)
            )}
          </div>
        )}

        <div
          className={`note-box info ${tamClass}`}
          style={{ marginTop: 10, marginBottom: 0 }}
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
