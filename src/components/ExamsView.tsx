import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, ParentPortalDataset } from '../types';

export function ExamsView({ lang, portalData }: { lang: Lang; portalData: ParentPortalDataset }) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  return (
    <div className="anim-stagger">
      <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: '0 0 12px' }}>
        {t.examTimetableTitle}
      </h1>

      <div className="card">
        {portalData.examTimetable.length === 0 && (
          <div className={`empty ${tamClass}`}>
            {lang === 'ta' ? 'தேர்வு அட்டவணை இன்னும் வெளியிடப்படவில்லை.' : 'The exam timetable is not published yet.'}
          </div>
        )}
        {portalData.examTimetable.map((ex) => {
          const [monthStr, dayStr] = ex.d.split(' ');
          return (
            <div key={ex.id} className="ev exam-row">
              <div className="date">
                {monthStr}
                <b>{dayStr}</b>
              </div>
              <div className={`t ${tamClass}`}>
                <div style={{ fontWeight: 800, marginBottom: 3 }}>
                  {ex.code} · {pickText(ex.subject, lang)}
                </div>
                <div className="muted" style={{ fontSize: 12 }}>{pickText(ex.session, lang)}</div>
                <div className="muted" style={{ fontSize: 12 }}>{pickText(ex.hall, lang)}</div>
              </div>
            </div>
          );
        })}

        <div className={`note-box info ${tamClass}`} style={{ marginTop: 12, marginBottom: 0 }}>
          {t.examTimetableNote}
        </div>
      </div>
    </div>
  );
}
