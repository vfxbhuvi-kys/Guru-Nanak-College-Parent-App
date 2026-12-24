import { useState } from 'react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type {
  Lang,
  MarkCategory,
  OfflineSnapshot,
  ParentPortalDataset,
} from '../types';
import { calcPct, statusTier } from '../utils/attendance';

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

  const entered = snapshot.subjects.filter((s) => !s.missing?.includes(activeExam));
  const totalScore = entered.reduce((sum, s) => sum + s[activeExam][0], 0);
  const totalMax = entered.reduce((sum, s) => sum + s[activeExam][1], 0);
  const studentAvg = entered.length ? `${calcPct(totalScore, totalMax)}%` : '-';
  const classAvg = portalData.classAvg[activeExam];

  return (
    <div className="anim-stagger">
      <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: '0 0 12px' }}>
        {t.tileMarks}
      </h1>

      <div className="card">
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
            </button>
          ))}
        </div>

        {snapshot.subjects.map((sub) => {
          const [scored, max] = sub[activeExam];
          const missing = sub.missing?.includes(activeExam);
          const p = missing ? 0 : calcPct(scored, max);
          const tier = statusTier(p);
          return (
            <div key={sub.code} className="item">
              <div className="row">
                <span className={tamClass} style={{ fontWeight: 700 }}>
                  {pickText(sub, lang)}
                  {sub.grade !== '-' && <span className="grade-badge">{sub.grade}</span>}
                </span>
                <span className={`pill ${missing ? '' : tier}`}>
                  {missing ? '-' : scored} / {max}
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
            {t.studentAvg}: <b>{studentAvg}</b>
          </span>
          <span>
            {t.classAvg}: <b>{classAvg === null ? '-' : `${classAvg}%`}</b>
          </span>
        </div>
      </div>
    </div>
  );
}
