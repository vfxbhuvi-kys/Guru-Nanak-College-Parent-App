import { TRANSLATIONS, pickText } from '../data/translations';
import type { ArrearRecord, Lang } from '../types';

interface ArrearsCardProps {
  lang: Lang;
  arrears: ArrearRecord[];
}

export function ArrearsCard({ lang, arrears }: ArrearsCardProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  const activeList = arrears.filter((a) => a.status === 'active');
  const clearedList = arrears.filter((a) => a.status === 'cleared');

  return (
    <div className="anim-stagger">
      <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: '0 0 12px' }}>
        {t.tileBacklogs}
      </h1>

      <div className="card">
        <div className="row" style={{ marginBottom: 8 }}>
          <span className={tamClass} style={{ fontWeight: 800 }}>
            {t.arrearsTitle}
          </span>
          <span className={`pill ${activeList.length > 0 ? 'low' : 'good'}`}>
            {activeList.length} {t.activeArrears}
          </span>
        </div>

        {activeList.length === 0 && (
          <div className={`note-box info ${tamClass}`}>{t.allClear}</div>
        )}

        {arrears.map((item) => {
          const isActive = item.status === 'active';
          return (
            <div
              key={item.id}
              className={`arrear-card-item ${isActive ? 'active' : ''}`}
            >
              <div className="row">
                <div className={tamClass}>
                  <div style={{ fontWeight: 800 }}>
                    {item.code} · {pickText(item.subject, lang)}
                  </div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    Sem {item.sem} · {t.attemptLbl} #{item.attempt}
                    {isActive && item.nextExamDate
                      ? ` · ${t.nextAttempt}: ${item.nextExamDate}`
                      : ''}
                    {!isActive && item.clearedTerm ? ` · ${item.clearedTerm}` : ''}
                  </div>
                </div>
                <span className={`pill ${isActive ? 'low' : 'good'} ${tamClass}`}>
                  {isActive ? t.arrearPending : t.arrearCleared}
                </span>
              </div>
              <div
                className={tamClass}
                style={{ fontSize: 13, marginTop: 6, fontWeight: 600 }}
              >
                {pickText(item.note, lang)}
              </div>
            </div>
          );
        })}

        <div className={`muted ${tamClass}`} style={{ marginTop: 10, fontSize: 12 }}>
          {t.activeArrears}: <b>{activeList.length}</b> · {t.clearedArrears}:{' '}
          <b>{clearedList.length}</b>
        </div>
      </div>
    </div>
  );
}
