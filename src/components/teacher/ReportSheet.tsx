import { useEffect, useState } from 'react';
import { APP_TEXT } from '../../data/appText';
import { api, type ReportRow } from '../../services/api';
import type { Lang } from '../../types';
import { downloadCsv } from '../../utils/csv';
import { collegeToday } from '../../utils/date';

export function ReportSheet({ lang, year, section }: { lang: Lang; year: number; section: string }) {
  const t = APP_TEXT[lang];
  const [from, setFrom] = useState('');
  const [to, setTo] = useState(collegeToday);
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const badRange = !!from && !!to && from > to;

  useEffect(() => {
    setRows(null);
    setFailed(false);
    if (badRange) return;
    let cancelled = false;
    api
      .report(year, section, from, to)
      .then((res) => !cancelled && setRows(res.students))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [year, section, from, to, badRange, attempt]);

  const low = rows?.filter((r) => r.pct !== null && r.pct < 75) ?? [];
  const recorded = rows?.some((r) => r.total > 0);
  const heading = `${t.year[year - 1]} · ${t.section(section)}`;
  const period = `${from || '…'} – ${to || collegeToday()}`;

  function download() {
    downloadCsv(`attendance-BCA${year}${section}-${to || collegeToday()}.csv`, [
      [heading, period],
      ['Roll', t.studentUsername, t.name, t.attended, t.recorded, '%', t.below75],
      ...(rows ?? []).map((r) => [
        r.roll,
        r.reg,
        r.name[lang],
        r.present,
        r.total,
        r.pct ?? '-',
        r.pct !== null && r.pct < 75 ? 'Yes' : '',
      ]),
    ]);
  }

  const table = (list: ReportRow[]) => (
    <table className="report-table">
      <thead>
        <tr>
          <th>#</th>
          <th>{t.name}</th>
          <th>{t.attended}</th>
          <th>%</th>
        </tr>
      </thead>
      <tbody>
        {list.map((r) => (
          <tr key={r.id}>
            <td>{r.roll}</td>
            <td>
              {r.name[lang]}
              <small className="muted">{r.reg}</small>
            </td>
            <td>{r.present}/{r.total}</td>
            <td className={r.pct !== null && r.pct < 75 ? 'low' : ''}>{r.pct ?? '-'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <>
      <div className="card field-grid no-print">
        <label>
          <span className="field-label">{t.from}</span>
          <input type="date" value={from} max={collegeToday()} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          <span className="field-label">{t.to}</span>
          <input type="date" value={to} max={collegeToday()} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>

      {badRange ? (
        <div className="note-box warn">{t.badRange}</div>
      ) : failed ? (
        <div className="note-box bad">
          {t.noConnection}{' '}
          <button type="button" className="note-box-btn" onClick={() => setAttempt((n) => n + 1)}>
            {t.retry}
          </button>
        </div>
      ) : !rows ? (
        <div className="empty">{t.loading}</div>
      ) : !recorded ? (
        <div className="empty">{t.noRecords}</div>
      ) : (
        <>
          <div className="field-grid no-print">
            <button type="button" className="btn" onClick={download}>{t.excel}</button>
            <button type="button" className="btn-secondary" onClick={() => window.print()}>{t.pdf}</button>
          </div>
          <p className="print-only">{period}</p>
          <div className="card">
            <h2 className="low">{t.belowTitle(low.length)}</h2>
            {low.length > 0 && table(low)}
          </div>
          <div className="card">{table(rows)}</div>
        </>
      )}
    </>
  );
}
