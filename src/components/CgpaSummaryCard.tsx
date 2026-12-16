import { Check, Sparkles, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { ArrearRecord, Lang, SemesterGpaRecord } from '../types';

interface CgpaSummaryCardProps {
  lang: Lang;
  semesters: SemesterGpaRecord[];
  arrears?: ArrearRecord[];
}

export function CgpaSummaryCard({
  lang,
  semesters,
  arrears = [],
}: CgpaSummaryCardProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const latest = semesters[semesters.length - 1];
  const totalCredits = semesters.reduce((sum, s) => sum + s.credits, 0);

  // Animated progress ring representing CGPA out of 10.0
  const cgpaPct = latest ? Math.min(100, Math.round((latest.cgpa / 10) * 100)) : 0;
  const radius = 27;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (cgpaPct / 100) * circumference;

  const ringStyle = {
    '--ring-circumference': `${circumference}`,
    '--ring-offset': `${dashOffset}`,
  } as CSSProperties;

  return (
    <>
      <div className="academic-hero-card">
        <div className={tamClass} style={{ minWidth: 0 }}>
          <div style={{ fontSize: 18, fontWeight: 800 }}>
            {t.academicSummary}
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4, opacity: 0.88 }}>
            {t.currentCgpa}: <b>{latest?.cgpa.toFixed(2)}</b> · {t.creditsLabel}:{' '}
            <b>{totalCredits}</b>
          </div>
          <div style={{ fontSize: 12, marginTop: 4, opacity: 0.78 }}>
            {t.latestSgpa}: <b>{latest?.sgpa.toFixed(2)}</b>
          </div>
        </div>

        <div className="progress-ring-wrap" aria-label={`${cgpaPct}%`}>
          <svg
            width="68"
            height="68"
            viewBox="0 0 68 68"
            className="progress-ring-svg"
          >
            <circle
              cx="34"
              cy="34"
              r={radius}
              className="progress-ring-track"
            />
            <circle
              cx="34"
              cy="34"
              r={radius}
              className="progress-ring-fill"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={ringStyle}
            />
          </svg>
          <span className="progress-ring-text">{cgpaPct}%</span>
        </div>
      </div>

      <div className="card">
        <h2 className={tamClass}>{t.semSummaryTitle}</h2>
        <div className="sem-timeline">
          {semesters.map((s) => {
            const hasSemArrear = arrears.some(
              (a) => a.status === 'active' && a.sem === s.sem
            );
            const isCurrent = s.status === 'new';
            return (
              <div key={s.sem} className="sem-timeline-row">
                <div
                  className={`sem-node ${
                    hasSemArrear
                      ? 'has-arrear'
                      : isCurrent
                        ? 'is-current'
                        : ''
                  }`}
                  aria-hidden="true"
                >
                  {hasSemArrear ? (
                    <X size={16} />
                  ) : isCurrent ? (
                    <Sparkles size={15} />
                  ) : (
                    <Check size={16} />
                  )}
                </div>

                <div
                  className={`sem-timeline-card ${
                    hasSemArrear ? 'has-arrear' : ''
                  } ${tamClass}`}
                >
                  <div className="row">
                    <b>
                      {pickText(s.label, lang)} · {s.term}
                    </b>
                    {isCurrent && <span className="grade-badge">NEW</span>}
                  </div>
                  <div
                    className="row"
                    style={{ marginTop: 4, fontSize: 13 }}
                  >
                    <span>
                      GPA: <b>{s.sgpa.toFixed(2)}</b>
                    </span>
                    <span>
                      CGPA: <b>{s.cgpa.toFixed(2)}</b>
                    </span>
                    <span className="muted">
                      {s.credits} {t.creditsLabel}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
