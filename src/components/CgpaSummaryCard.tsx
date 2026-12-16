import type { CSSProperties } from 'react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, SemesterGpaRecord } from '../types';

interface CgpaSummaryCardProps {
  lang: Lang;
  semesters: SemesterGpaRecord[];
}

export function CgpaSummaryCard({ lang, semesters }: CgpaSummaryCardProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const latest = semesters[semesters.length - 1];
  const totalCredits = semesters.reduce((sum, s) => sum + s.credits, 0);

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
        <div className="sem-grid">
          {semesters.map((s) => (
            <div
              key={s.sem}
              className={`sem-tile ${s.status === 'new' ? 'is-new' : ''} ${tamClass}`}
            >
              <div className="row">
                <b>{pickText(s.label, lang)}</b>
                {s.status === 'new' && <span className="grade-badge">NEW</span>}
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>
                {s.sgpa.toFixed(2)}
              </div>
              <div className="muted" style={{ fontSize: 11 }}>
                CGPA {s.cgpa.toFixed(2)} · {s.term}
              </div>
              <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                {s.credits} {t.creditsLabel}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
