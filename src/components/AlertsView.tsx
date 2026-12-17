import { CheckCheck } from 'lucide-react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, ParentAlert, TabId } from '../types';

interface AlertsViewProps {
  lang: Lang;
  alerts: ParentAlert[];
  onMarkAllRead: () => void;
  onSelectAlert: (alert: ParentAlert) => void;
  onNavigate: (tab: TabId) => void;
}

export function AlertsView({
  lang,
  alerts,
  onMarkAllRead,
  onSelectAlert,
  onNavigate,
}: AlertsViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const hasUnread = alerts.some((a) => !a.read);

  return (
    <div className="anim-stagger">
      <div className="row" style={{ marginBottom: 12 }}>
        <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
          {t.tileAlerts}
        </h1>
        {hasUnread && (
          <button
            type="button"
            className={`btn-secondary ${tamClass}`}
            style={{ minHeight: 36, padding: '6px 12px', fontSize: 12 }}
            onClick={onMarkAllRead}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <CheckCheck size={14} aria-hidden="true" />
              {t.markAllRead}
            </span>
          </button>
        )}
      </div>

      <div className="card">
        {alerts.length === 0 ? (
          <div className={`empty ${tamClass}`}>{t.noAlerts}</div>
        ) : (
          alerts.map((al) => {
            const boxClass =
              al.kind === 'absent' || al.kind === 'arrear' ? 'bad' : 'warn';
            return (
              <button
                key={al.id}
                type="button"
                className={`note-box ${boxClass} note-box-btn ${tamClass}`}
                onClick={() => {
                  onSelectAlert(al);
                  if (al.targetTab !== 'alerts') {
                    onNavigate(al.targetTab);
                  }
                }}
              >
                <div className="row" style={{ marginBottom: 3 }}>
                  <span style={{ fontWeight: 800 }}>
                    {pickText(al.title, lang)}
                  </span>
                  <span style={{ fontSize: 11, opacity: 0.75 }}>{al.time}</span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>
                  {pickText(al.body, lang)}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
