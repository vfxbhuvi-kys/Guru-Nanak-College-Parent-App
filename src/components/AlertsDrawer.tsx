import { Bell, CheckCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, ParentAlert, TabId } from '../types';

interface AlertsDrawerProps {
  lang: Lang;
  open: boolean;
  alerts: ParentAlert[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onSelectAlert: (alert: ParentAlert) => void;
  onNavigate: (tab: TabId) => void;
}

export function AlertsDrawer({
  lang,
  open,
  alerts,
  onClose,
  onMarkAllRead,
  onSelectAlert,
  onNavigate,
}: AlertsDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.alertsCenter}
      onClick={onClose}
    >
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ marginBottom: 12 }}>
          <div className={`card-title-left ${tamClass}`} style={{ fontWeight: 800 }}>
            <Bell size={18} aria-hidden="true" />
            <span>{t.alertsCenter}</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {alerts.some((a) => !a.read) && (
              <button
                type="button"
                className={`mini-btn ${tamClass}`}
                onClick={onMarkAllRead}
              >
                <CheckCheck size={14} aria-hidden="true" />
                {t.markAllRead}
              </button>
            )}
            <button
              type="button"
              className="mini-btn"
              onClick={onClose}
              aria-label={t.dismiss}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        {alerts.length === 0 ? (
          <div className={`empty ${tamClass}`}>{t.noAlerts}</div>
        ) : (
          alerts.map((al) => (
            <div
              key={al.id}
              className={`alert-row ${al.read ? '' : 'unread'} ${tamClass}`}
              onClick={() => {
                onSelectAlert(al);
                onNavigate(al.targetTab);
                onClose();
              }}
            >
              <div className="row" style={{ marginBottom: 4 }}>
                <span style={{ fontWeight: 800, fontSize: 14 }}>
                  {pickText(al.title, lang)}
                </span>
                <span className="muted" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                  {al.time}
                </span>
              </div>
              <div className="muted" style={{ fontSize: 13 }}>
                {pickText(al.body, lang)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
