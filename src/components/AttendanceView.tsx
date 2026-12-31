import { CalendarDays, ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { MONTHS, TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, OfflineSnapshot, ParentPortalDataset } from '../types';
import { go } from '../utils/router';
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
  /** The totals, or the day-by-day table. */
  page: 'summary' | 'record';
}

export function AttendanceView({
  lang,
  portalData,
  snapshot,
  page,
}: AttendanceViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const summary = getAttendanceSummary(
    snapshot.subjects,
    snapshot.condonationDays,
    snapshot.withheld
  );

  // This month and every month with a record.
  const months = [
    ...new Set([portalData.today, ...Object.keys(snapshot.marked)].map((d) => d.slice(0, 7))),
  ].sort().reverse();
  const [selectedMonth, setSelectedMonth] = useState(months[0]);

  const [selY, selM] = selectedMonth.split('-').map(Number);
  const daysInSelectedMonth = new Date(selY, selM, 0).getDate();
  const workingRows: Array<{
    dateKey: string;
    label: string;
    statuses: Array<'P' | 'A' | '-'>;
  }> = [];

  for (let d = 1; d <= daysInSelectedMonth; d++) {
    const dateKey = `${selY}-${String(selM).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const st = getDayStatus(
      dateKey,
      snapshot.absentDates,
      portalData.today,
      portalData.holidays,
      snapshot.marked
    );
    if (st !== 'present' && st !== 'absent') continue;
    const missed = getAbsentPeriodsForDay(dateKey, snapshot.absentPeriods);
    const statuses = portalData.periods.map((pDef) =>
      !snapshot.marked[dateKey].includes(pDef.period)
        ? '-'
        : missed.includes(pDef.period) ? 'A' : 'P'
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

  return (
    <div className="anim-stagger">
      <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: '0 0 12px' }}>
        {page === 'summary' ? t.tileAtt : lang === 'ta' ? 'தினசரி பதிவு' : 'Daily record'}
      </h1>

      {page === 'summary' && (
        <>
      <div className="card" style={{ textAlign: 'center' }}>
        <div className={`muted ${tamClass}`}>{t.overall}</div>
        <div className={`pct ${summary.totalSum ? statusTier(summary.effectivePct) : ''}`}>
          {summary.totalSum ? `${summary.effectivePct}%` : '-'}
        </div>
        <div className={`muted ${tamClass}`} style={{ marginTop: 4, fontSize: 13 }}>
          {t.condo}: +{summary.condonationDays} · {t.recorded} {summary.recordedPct}%
        </div>
        {summary.withheld && (
          <div style={{ marginTop: 6 }}>
            <span className="chip bad">{t.withheld}</span>
          </div>
        )}
      </div>

      <div className="card">
        <h2 className={tamClass}>{t.aSub}</h2>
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
                <span className={`pill ${sub.att[1] ? tier : ''}`}>{sub.att[1] ? `${p}%` : '-'}</span>
              </div>
              <div className={`bar ${tier === 'good' ? '' : tier}`}>
                <div style={{ width: `${p}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <button type="button" className={`card pick-row ${tamClass}`} onClick={() => go('att/record')}>
        {lang === 'ta' ? 'தினசரி பதிவு' : 'Daily record'}
        <ChevronRight size={18} aria-hidden="true" />
      </button>
        </>
      )}

      {page === 'record' && (
      <div className="card period-table-card">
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
              {months.map((mKey) => {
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
                      className={st === 'A' ? 'cell-absent' : st === 'P' ? 'cell-present' : 'muted'}
                    >
                      {st === '-' ? '-' : st === 'P' ? t.presentShort : t.absentShort}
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

      </div>
      )}
    </div>
  );
}
