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

  return (
    <div className="anim-stagger">
      <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: '0 0 12px' }}>
        {t.tileCgpa}
      </h1>

      <div className="card">
        <div className={`muted ${tamClass}`} style={{ fontSize: 13, fontWeight: 700 }}>
          {t.currentCgpa}
        </div>
        <div style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-0.03em', marginTop: 2 }}>
          {latest?.cgpa.toFixed(2)}
        </div>

        <div className="cgpa-bars-row">
          {semesters.map((s) => {
            const barHeightPct = Math.max(24, Math.min(100, Math.round((s.sgpa / 10) * 100)));
            return (
              <div key={s.sem} className="cgpa-bar-col">
                <span className="cgpa-bar-val">{s.sgpa.toFixed(2)}</span>
                <div
                  className="cgpa-bar-rect"
                  style={{ height: `${barHeightPct}%` }}
                  aria-label={`${pickText(s.label, lang)}: ${s.sgpa}`}
                />
                <span className="cgpa-bar-lbl">S{s.sem}</span>
              </div>
            );
          })}
        </div>

        <div className={`muted ${tamClass}`} style={{ fontSize: 12, marginTop: 6 }}>
          {t.gpaOutOf10}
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
    </div>
  );
}
