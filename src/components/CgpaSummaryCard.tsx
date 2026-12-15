import { GraduationCap } from 'lucide-react';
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
    <div className="card">
      <h2 className={tamClass}>
        <span className="card-title-left">
          <GraduationCap size={18} aria-hidden="true" />
          {t.cgpaTitle}
        </span>
      </h2>

      <div className="kpi-strip" style={{ marginTop: 0, paddingTop: 0, borderTop: 0 }}>
        <div className="kpi-box">
          <div className="kpi-val good">{latest?.cgpa.toFixed(2)}</div>
          <div className={`kpi-lbl ${tamClass}`}>{t.currentCgpa}</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-val" style={{ color: 'var(--brand2)' }}>
            {latest?.sgpa.toFixed(2)}
          </div>
          <div className={`kpi-lbl ${tamClass}`}>{t.latestSgpa}</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-val">
            {semesters.reduce((sum, s) => sum + s.credits, 0)}
          </div>
          <div className={`kpi-lbl ${tamClass}`}>{t.creditsLabel}</div>
        </div>
      </div>

      <div
        className={`muted ${tamClass}`}
        style={{ fontSize: 13, fontWeight: 700, marginTop: 14, marginBottom: 8 }}
      >
        {t.semSummaryTitle}
      </div>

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
            <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>
              {s.sgpa.toFixed(2)}
            </div>
            <div className="muted" style={{ fontSize: 11 }}>
              CGPA {s.cgpa.toFixed(2)} · {s.term}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
