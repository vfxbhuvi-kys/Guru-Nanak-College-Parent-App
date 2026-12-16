import { useState } from 'react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type {
  Lang,
  MarkCategory,
  OfflineSnapshot,
  ParentPortalDataset,
} from '../types';
import { calcPct, statusTier } from '../utils/attendance';
import { ArrearsCard } from './ArrearsCard';
import { CgpaSummaryCard } from './CgpaSummaryCard';

interface MarksViewProps {
  lang: Lang;
  portalData: ParentPortalDataset;
  snapshot: OfflineSnapshot;
}

const EXAM_TABS: Array<{
  key: MarkCategory;
  labelKey: 'internal' | 'model' | 'unit' | 'sem';
  max: number;
}> = [
  { key: 'in', labelKey: 'internal', max: 50 },
  { key: 'mo', labelKey: 'model', max: 100 },
  { key: 'un', labelKey: 'unit', max: 50 },
  { key: 'sem', labelKey: 'sem', max: 100 },
];

export function MarksView({ lang, portalData, snapshot }: MarksViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const [activeExam, setActiveExam] = useState<MarkCategory>('in');

  const totalScore = snapshot.subjects.reduce(
    (sum, s) => sum + s[activeExam][0],
    0
  );
  const totalMax = snapshot.subjects.reduce(
    (sum, s) => sum + s[activeExam][1],
    0
  );
  const studentAvg = calcPct(totalScore, totalMax);

  return (
    <div className="anim-stagger">
      <CgpaSummaryCard
        lang={lang}
        semesters={snapshot.semesters}
        arrears={snapshot.arrears}
      />

      <div className="card">
        <h2 className={tamClass}>📝 {t.mTitle}</h2>
        <div className="tabs" role="tablist" aria-label={t.mTitle}>
          {EXAM_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeExam === tab.key}
              className={`${activeExam === tab.key ? 'on' : ''} ${tamClass}`}
              onClick={() => setActiveExam(tab.key)}
            >
              {t[tab.labelKey]}
              <br />
              <small>
                {t.outOf} {tab.max}
              </small>
            </button>
          ))}
        </div>

        {snapshot.subjects.map((sub) => {
          const [scored, max] = sub[activeExam];
          const p = calcPct(scored, max);
          const tier = statusTier(p);
          return (
            <div key={sub.code} className="item">
              <div className="row">
                <span className={tamClass} style={{ fontWeight: 700 }}>
                  {pickText(sub, lang)}
                  <span className="grade-badge">
                    {t.gradeLabel}: {sub.grade}
                  </span>
                </span>
                <span className={`pill ${tier}`}>
                  {scored} / {max}
                </span>
              </div>
              <div className={`bar ${tier === 'good' ? '' : tier}`}>
                <div style={{ width: `${p}%` }} />
              </div>
            </div>
          );
        })}

        <div
          className={`row muted ${tamClass}`}
          style={{
            marginTop: 14,
            paddingTop: 10,
            borderTop: '1px solid var(--line)',
          }}
        >
          <span>
            {t.studentAvg}: <b>{studentAvg}%</b>
          </span>
          <span>
            {t.classAvg}: <b>{portalData.classAvg[activeExam]}%</b>
          </span>
        </div>
      </div>

      <ArrearsCard lang={lang} arrears={snapshot.arrears} />
    </div>
  );
}
