import { TRANSLATIONS, pickText } from '../data/translations';
import type {
  Lang,
  OfflineSnapshot,
  ParentAlert,
  ParentPortalDataset,
  TabId,
} from '../types';
import { getAttendanceSummary, statusTier } from '../utils/attendance';

interface HomeViewProps {
  lang: Lang;
  portalData: ParentPortalDataset;
  snapshot: OfflineSnapshot;
  alerts: ParentAlert[];
  onNavigate: (tab: TabId) => void;
}

export function HomeView({
  lang,
  portalData,
  snapshot,
  alerts,
  onNavigate,
}: HomeViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const st = portalData.student;

  const att = getAttendanceSummary(
    snapshot.subjects,
    snapshot.condonationDays,
    snapshot.withheld
  );

  const latestSem = snapshot.semesters[snapshot.semesters.length - 1];
  const unreadAlerts = alerts.filter((a) => !a.read).length;
  const activeArrears = snapshot.arrears.filter((a) => a.status === 'active').length;

  const gridItems: Array<{
    tab: TabId;
    icon: string;
    label: string;
    badge?: boolean;
  }> = [
    { tab: 'marks', icon: '📝', label: t.tileMarks },
    { tab: 'att', icon: '📊', label: t.tileAtt },
    { tab: 'cgpa', icon: '📈', label: t.tileCgpa },
    { tab: 'backlogs', icon: '📘', label: t.tileBacklogs, badge: activeArrears > 0 },
    { tab: 'exams', icon: '🗓️', label: t.tileExams },
    { tab: 'events', icon: '🎉', label: lang === 'ta' ? 'நிகழ்வுகள்' : 'Events' },
    { tab: 'ptm', icon: '🤝', label: lang === 'ta' ? 'பெற்றோர் சந்திப்பு' : 'PTM' },
    { tab: 'calendar', icon: '📅', label: t.tileCalendar },
    { tab: 'alerts', icon: '🔔', label: t.tileAlerts, badge: unreadAlerts > 0 },
    { tab: 'contacts', icon: '☎️', label: t.tileContacts },
    { tab: 'feedback', icon: '💬', label: lang === 'ta' ? 'கருத்து' : 'Feedback' },
  ];

  return (
    <div className="anim-stagger">
      {/* First Page Header: Greeting + Student Name + Dept & Roll */}
      <div style={{ padding: '4px 2px 12px' }}>
        <div className={`muted ${tamClass}`} style={{ fontSize: 13 }}>
          {t.helloGreeting}
        </div>
        <div className={`pname ${tamClass}`} style={{ fontSize: 26, marginTop: 2 }}>
          {pickText(st.name, lang)}
        </div>
        <div className={`muted ${tamClass}`} style={{ fontSize: 13, marginTop: 2 }}>
          {pickText(st.dept, lang)} · {t.roll} {st.roll}
        </div>
      </div>

      {/* Directly Down: Overall Attendance & Overall CGPA */}
      <div className="uber-hero-stats" style={{ marginTop: 0, marginBottom: 14 }}>
        <button
          type="button"
          className="uber-stat-tile"
          style={{ background: 'var(--card)' }}
          onClick={() => onNavigate('att')}
        >
          <div className={`uber-stat-label ${tamClass}`}>{t.overall}</div>
          <div className={`uber-stat-value ${att.totalSum ? statusTier(att.effectivePct) : ''}`}>
            {att.totalSum ? `${att.effectivePct}%` : '-'}
          </div>
        </button>

        <button
          type="button"
          className="uber-stat-tile"
          style={{ background: 'var(--card)' }}
          onClick={() => onNavigate('cgpa')}
        >
          <div className={`uber-stat-label ${tamClass}`}>{t.currentCgpa}</div>
          <div className="uber-stat-value">
            {latestSem?.cgpa.toFixed(2) ?? '-'}
          </div>
        </button>
      </div>

      {alerts.some((a) => a.id === 'low-attendance') && (
        <button
          type="button"
          className={`note-box bad low-warning ${tamClass}`}
          onClick={() => onNavigate('att')}
        >
          {pickText(alerts.find((a) => a.id === 'low-attendance')!.body, lang)}
        </button>
      )}

      {/* Below: Touch & Click Icon Grid (No Bottom Navigation Bar) */}
      <div className="icon-grid-3">
        {gridItems.map((item) => (
          <button
            key={item.tab}
            type="button"
            className={`grid-app-tile ${tamClass}`}
            onClick={() => onNavigate(item.tab)}
          >
            {item.badge && <span className="grid-app-dot" aria-hidden="true" />}
            <span className="grid-app-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span className="grid-app-label">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
