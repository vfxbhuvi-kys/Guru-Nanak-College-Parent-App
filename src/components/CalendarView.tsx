import { useState } from 'react';
import { MONTHS, TRANSLATIONS, WEEKDAYS, pickText } from '../data/translations';
import type { Lang, OfflineSnapshot, ParentPortalDataset } from '../types';
import { getDayStatus } from '../utils/attendance';

interface CalendarViewProps {
  lang: Lang;
  portalData: ParentPortalDataset;
  snapshot: OfflineSnapshot;
}

export function CalendarView({
  lang,
  portalData,
  snapshot,
}: CalendarViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  const [calMonth, setCalMonth] = useState(portalData.today.slice(0, 7));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const [year, month] = calMonth.split('-').map(Number);
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();

  function shiftMonth(delta: number) {
    const dt = new Date(year, month - 1 + delta, 1);
    setCalMonth(
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
    );
    setSelectedDay(null);
  }

  let dayDetailContent = <span className="muted">{t.tapDay}</span>;
  if (selectedDay) {
    const st = getDayStatus(
      selectedDay,
      snapshot.absentDates,
      portalData.today,
      portalData.holidays,
      snapshot.marked
    );
    const [yy, mm, dd] = selectedDay.split('-').map(Number);
    const holidayObj = portalData.holidays[selectedDay];
    const label =
      st === 'holiday'
        ? holidayObj
          ? pickText(holidayObj, lang)
          : t.holiday
        : st === 'present'
          ? t.present
          : st === 'absent'
            ? t.absent
            : st === 'unmarked'
              ? '-'
              : '';
    const colorClass =
      st === 'absent' ? 'low' : st === 'present' ? 'good' : 'mid';
    dayDetailContent = (
      <>
        {dd} {MONTHS[lang][mm - 1]} {yy}:{' '}
        <span className={colorClass}>{label}</span>
      </>
    );
  }

  return (
    <div className="anim-stagger">
      <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: '0 0 12px' }}>
        {t.tileCalendar}
      </h1>

      <div className="card">
        <div className="monthnav">
          <button type="button" onClick={() => shiftMonth(-1)} className={tamClass}>
            {t.prev}
          </button>
          <b className={tamClass}>
            {MONTHS[lang][month - 1]} {year}
          </b>
          <button type="button" onClick={() => shiftMonth(1)} className={tamClass}>
            {t.next}
          </button>
        </div>

        <div className={`cal ${tamClass}`}>
          {WEEKDAYS[lang].map((wd) => (
            <div key={wd} className="dh">
              {wd}
            </div>
          ))}
          {Array.from({ length: firstWeekday }).map((_, idx) => (
            <button
              key={`blank-${idx}`}
              type="button"
              className="blank"
              disabled
              aria-hidden="true"
            />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const d = idx + 1;
            const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const st = getDayStatus(
              dateKey,
              snapshot.absentDates,
              portalData.today,
              portalData.holidays,
              snapshot.marked
            );
            const clsMap = {
              present: 'p',
              absent: 'a',
              holiday: 'h',
              future: 'f',
              unmarked: '',
            };
            const isToday = dateKey === portalData.today;
            const isSelected = dateKey === selectedDay;
            return (
              <button
                key={dateKey}
                type="button"
                className={`${clsMap[st]} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}`}
                disabled={st === 'future'}
                aria-label={`${d} ${MONTHS[lang][month - 1]} ${year}`}
                onClick={() => setSelectedDay(dateKey)}
              >
                {d}
              </button>
            );
          })}
        </div>

        <div className={`legend ${tamClass}`}>
          <span className="lp">{t.legP}</span>
          <span className="la">{t.legA}</span>
          <span className="lh">{t.legH}</span>
        </div>
        <div className={`dayinfo ${tamClass}`}>{dayDetailContent}</div>
      </div>
    </div>
  );
}
