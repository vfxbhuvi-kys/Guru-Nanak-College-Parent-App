import { CalendarDays, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { MONTHS, TRANSLATIONS, WEEKDAYS, pickText } from '../data/translations';
import type { Lang, OfflineSnapshot, ParentPortalDataset } from '../types';
import {
  calcPct,
  getAbsentPeriodsForDay,
  getAttendanceSummary,
  getDayStatus,
  statusTier,
} from '../utils/attendance';

interface AttendanceViewProps {
  lang: Lang;
  portalData: ParentPortalDataset;
  snapshot: OfflineSnapshot;
}

const AVAILABLE_MONTHS = ['2026-12', '2026-11'];

export function AttendanceView({
  lang,
  portalData,
  snapshot,
}: AttendanceViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const summary = getAttendanceSummary(
    snapshot.subjects,
    snapshot.condonationDays,
    snapshot.withheld
  );

  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [calMonth, setCalMonth] = useState('2026-12');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const [selY, selM] = selectedMonth.split('-').map(Number);
  const daysInSelectedMonth = new Date(selY, selM, 0).getDate();
  const workingRows: Array<{
    dateKey: string;
    label: string;
    statuses: Array<'P' | 'A'>;
  }> = [];

  for (let d = 1; d <= daysInSelectedMonth; d++) {
    const dateKey = `${selY}-${String(selM).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const st = getDayStatus(
      dateKey,
      snapshot.absentDates,
      portalData.today,
      portalData.holidays
    );
    if (st === 'future' || st === 'holiday') continue;
    const missed = getAbsentPeriodsForDay(dateKey, snapshot.absentPeriods);
    const statuses = portalData.periods.map((pDef) =>
      missed.includes(pDef.period) ? 'A' : 'P'
    );
    const formattedDate = `${String(d).padStart(2, '0')}-${String(selM).padStart(2, '0')}-${selY}`;
    workingRows.push({
      dateKey,
      label: formattedDate,
      statuses,
    });
  }

  const periodTotals = portalData.periods.map((_, idx) =>
    workingRows.reduce(
      (count, row) => count + (row.statuses[idx] === 'P' ? 1 : 0),
      0
    )
  );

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
      portalData.holidays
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
      <div className="card" style={{ textAlign: 'center' }}>
        <div className={`muted ${tamClass}`}>{t.overall}</div>
        <div className={`pct ${statusTier(summary.effectivePct)}`}>
          {summary.effectivePct}%
        </div>
        <div className={`muted ${tamClass}`}>{t.effective}</div>
        <div style={{ marginTop: 8 }} className={tamClass}>
          <span className={`chip ${summary.withheld ? 'bad' : 'ok'}`}>
            {t.withheld}: {summary.withheld ? t.days : t.none}
          </span>
          <span className="chip ok">
            {t.condo}: +{summary.condonationDays} {t.days}
          </span>
          <span className="chip n">
            {t.recorded}: {summary.recordedPct}%
          </span>
        </div>
        {summary.condonationDays > 0 && (
          <div className={`muted ${tamClass}`} style={{ marginTop: 6, fontSize: 12 }}>
            {pickText(portalData.attendance.condonationNote, lang)}
          </div>
        )}
      </div>

      <div className="card period-table-card">
        <div className={`sample-banner-tag ${tamClass}`}>
          {t.sampleProfileTag} · {pickText(portalData.student.name, lang)} ({portalData.student.reg}) · {pickText(portalData.student.year, lang)}
        </div>
        <div className="month-select-box">
          <label htmlFor="att-month-select" className={`month-float-label ${tamClass}`}>
            {t.chooseMonth}
          </label>
          <div className="month-select-inner">
            <CalendarDays size={20} className="month-cal-icon" aria-hidden="true" />
            <select
              id="att-month-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className={`month-native-select ${tamClass}`}
            >
              {AVAILABLE_MONTHS.map((mKey) => {
                const [yy, mm] = mKey.split('-').map(Number);
                return (
                  <option key={mKey} value={mKey}>
                    {MONTHS[lang][mm - 1]}-{yy}
                  </option>
                );
              })}
            </select>
            <ChevronDown size={18} className="month-chevron" aria-hidden="true" />
          </div>
        </div>

        <div className="period-table-wrap">
          <table className={`period-table ${tamClass}`}>
            <thead>
              <tr>
                <th>{t.dateCol}</th>
                {portalData.periods.map((pDef) => (
                  <th key={pDef.period}>P{pDef.period}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {workingRows.map((row) => (
                <tr key={row.dateKey}>
                  <td className="date-cell">{row.label}</td>
                  {row.statuses.map((st, idx) => (
                    <td
                      key={`${row.dateKey}-p${idx + 1}`}
                      className={st === 'A' ? 'cell-absent' : 'cell-present'}
                    >
                      {st === 'P' ? t.presentShort : t.absentShort}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="total-label-cell">
                  {t.totalOutOf(workingRows.length)}
                </td>
                {periodTotals.map((tot, idx) => (
                  <td key={`tot-${idx}`} className="total-val-cell">
                    {tot}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>

        <div className={`period-key-box ${tamClass}`}>
          <div className="period-key-title">{t.periodLegendTitle}</div>
          <div className="period-key-grid">
            {portalData.periods.map((pDef) => (
              <span key={pDef.period} className="period-key-item">
                <b>P{pDef.period}:</b>{' '}
                {pickText(snapshot.subjects[pDef.subjectIndex], lang)}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className={tamClass}>📊 {t.aSub}</h2>
        {snapshot.subjects.map((sub) => {
          const p = calcPct(sub.att[0], sub.att[1]);
          const isNear = p >= 75 && p <= 79;
          const tier = isNear ? 'mid' : statusTier(p);
          return (
            <div key={sub.code} className="item">
              <div className="row">
                <span className={tamClass} style={{ fontWeight: 700 }}>
                  {pickText(sub, lang)}
                </span>
                <span className={`pill ${tier}`}>{p}%</span>
              </div>
              <div className={`bar ${tier === 'good' ? '' : tier}`}>
                <div style={{ width: `${p}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <h2 className={tamClass}>📅 {t.aCal}</h2>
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
              portalData.holidays
            );
            const clsMap = {
              present: 'p',
              absent: 'a',
              holiday: 'h',
              future: 'f',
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
