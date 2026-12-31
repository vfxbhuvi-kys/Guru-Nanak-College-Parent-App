import { useEffect, useState } from 'react';
import { APP_TEXT } from '../data/appText';
import { VISIT_TEXT } from '../data/visitText';
import { api, type VisitSummary } from '../services/api';
import type { Lang } from '../types';
import { go } from '../utils/router';
import { downloadCsv } from '../utils/csv';
import { collegeToday } from '../utils/date';

const collegeTime = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

export function VisitReport({ lang, page }: { lang: Lang; page: 'summary' | 'scores' | 'replies' }) {
  const t = VISIT_TEXT[lang];
  const a = APP_TEXT[lang];
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState<VisitSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const badRange = !!from && !!to && from > to;

  useEffect(() => {
    setData(null);
    setFailed(false);
    if (badRange) return;
    let cancelled = false;
    api
      .visitList(from, to)
      .then((res) => !cancelled && setData(res))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [from, to, badRange, attempt]);

  const trail = (stops: VisitSummary['replies'][number]['stops']) =>
    stops.map((s) => `${t.dept[s.dept]}: ${t.rating[s.rating]}`).join(', ');

  function download() {
    downloadCsv(`visit-feedback-${collegeToday()}.csv`, [
      [t.from, from || '…', t.to, to || collegeToday()],
      [a.date, t.name, t.regNo, t.department, t.passedYear, t.purposeQ, t.deptQ, t.resultQ, t.comment],
      ...(data?.replies ?? []).map((r) => [
        collegeTime(r.at), r.name, r.regNo, r.department, r.passedYear,
        t.purpose[r.purpose], trail(r.stops), t.result[r.result], r.comment,
      ]),
    ]);
  }

  return (
    <div className="visit">
      <h1 className="page-title">
        {page === 'scores' ? t.scorecard : page === 'replies' ? t.replies : t.report}
      </h1>
      <p className="print-only">{from || '…'} – {to || collegeToday()}</p>

      {page === 'summary' && (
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
      )}

      {badRange ? (
        <div className="note-box warn">{a.badRange}</div>
      ) : failed ? (
        <div className="note-box bad">
          {a.noConnection}{' '}
          <button type="button" className="note-box-btn" onClick={() => setAttempt((n) => n + 1)}>{a.retry}</button>
        </div>
      ) : !data ? (
        <div className="empty">{a.loading}</div>
      ) : (
        <>
          {page === 'summary' && (
          <dl className="card visit-counts">
            <div><dt>{t.replies}</dt><dd>{data.total}</dd></div>
            <div><dt>{t.notSameDay}</dt><dd className={data.notSameDay ? 'low' : ''}>{data.notSameDay}</dd></div>
          </dl>
          )}
          {!data.total ? (
            <div className="empty">{t.noReplies}</div>
          ) : (
            <>
              {page === 'summary' && (
              <>
              <div className="field-grid no-print">
                <button type="button" className="btn" onClick={download}>{a.excel}</button>
                <button type="button" className="btn-secondary" onClick={() => window.print()}>{a.pdf}</button>
              </div>
              {([['visits/scores', t.scorecard], ['visits/replies', t.replies]] as const).map(([path, label]) => (
                <button key={path} type="button" className="card pick-row no-print" onClick={() => go(path)}>
                  {label}
                </button>
              ))}
              </>
              )}
              {/* The summary page still prints everything, for the PDF. */}
              <div className={page === 'scores' ? 'card' : page === 'summary' ? 'card print-only' : 'hidden'}>
                <h2>{t.scorecard}</h2>
                {data.scores.map((s) => (
                  <div key={s.dept} className="score">
                    <span>{t.dept[s.dept]}</span>
                    <span className="score-bar" aria-hidden="true">
                      <i className="good" style={{ flexGrow: s.good }} />
                      <i className="okay" style={{ flexGrow: s.okay }} />
                      <i className="bad" style={{ flexGrow: s.bad }} />
                    </span>
                    <small>😀 {s.good} 😐 {s.okay} 😞 {s.bad}</small>
                  </div>
                ))}
              </div>
              {page !== 'scores' && data.replies.map((r) => (
                <article key={r.id} className={page === 'replies' ? 'card reply' : 'card reply print-only'}>
                  <h2>{r.name}</h2>
                  <p className="muted">
                    {r.department}, {r.passedYear}{r.regNo && `, ${r.regNo}`}
                    <br />
                    {collegeTime(r.at)}
                  </p>
                  <p><b>{t.purpose[r.purpose]}</b>. {t.result[r.result]}</p>
                  <p>{trail(r.stops)}</p>
                  {r.comment && <blockquote>{r.comment}</blockquote>}
                </article>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}
