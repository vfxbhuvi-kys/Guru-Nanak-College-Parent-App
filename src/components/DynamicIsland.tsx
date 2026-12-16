import { Bell, CheckCheck, Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, ParentAlert, TabId } from '../types';

interface DynamicIslandProps {
  lang: Lang;
  logged: boolean;
  expanded: boolean;
  toastText: string;
  toastVisible: boolean;
  alerts: ParentAlert[];
  onToggleExpand: () => void;
  onClose: () => void;
  onMarkAllRead: () => void;
  onSelectAlert: (alert: ParentAlert) => void;
  onNavigate: (tab: TabId) => void;
}

export function DynamicIsland({
  lang,
  logged,
  expanded,
  toastText,
  toastVisible,
  alerts,
  onToggleExpand,
  onClose,
  onMarkAllRead,
  onSelectAlert,
  onNavigate,
}: DynamicIslandProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const unreadCount = alerts.filter((a) => !a.read).length;

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded, onClose]);

  if (!logged && !toastVisible) return null;

  return (
    <>
      {expanded && (
        <div
          className="island-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <div className="island-anchor">
        <div
          className={`dynamic-island ${
            expanded ? 'is-expanded' : toastVisible ? 'is-toast' : 'is-compact'
          } ${tamClass}`}
          role={expanded ? 'dialog' : 'status'}
          aria-modal={expanded ? true : undefined}
          aria-live="polite"
          aria-label={t.alertsCenter}
        >
          {!expanded ? (
            <button
              type="button"
              className="island-pill-btn"
              onClick={logged ? onToggleExpand : undefined}
              aria-expanded={expanded}
            >
              {toastVisible ? (
                <>
                  <span className="island-dot toast-dot" aria-hidden="true">
                    <Sparkles size={12} />
                  </span>
                  <span className="island-pill-text">{toastText}</span>
                </>
              ) : (
                <>
                  <span
                    className={`island-dot ${unreadCount > 0 ? 'has-unread' : 'is-calm'}`}
                    aria-hidden="true"
                  >
                    <Bell size={12} />
                  </span>
                  <span className="island-pill-text">
                    {unreadCount > 0
                      ? t.islandAlertsLabel(unreadCount)
                      : t.islandAllClear}
                  </span>
                  {unreadCount > 0 && (
                    <span className="island-count-pill">{unreadCount}</span>
                  )}
                </>
              )}
            </button>
          ) : (
            <div className="island-expanded-body">
              <div className="row" style={{ marginBottom: 12 }}>
                <div className="island-header-title">
                  <span className="island-dot has-unread" aria-hidden="true">
                    <Bell size={13} />
                  </span>
                  <span>{t.alertsCenter}</span>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className={`island-mini-btn ${tamClass}`}
                      onClick={onMarkAllRead}
                    >
                      <CheckCheck size={13} aria-hidden="true" />
                      {t.markAllRead}
                    </button>
                  )}
                  <button
                    type="button"
                    className="island-close-btn"
                    onClick={onClose}
                    aria-label={t.dismiss}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="island-alerts-scroll">
                {alerts.length === 0 ? (
                  <div className="island-empty">{t.noAlerts}</div>
                ) : (
                  alerts.map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      className={`island-alert-item ${al.read ? '' : 'unread'} ${tamClass}`}
                      onClick={() => {
                        onSelectAlert(al);
                        onNavigate(al.targetTab);
                        onClose();
                      }}
                    >
                      <div className="row" style={{ marginBottom: 3 }}>
                        <span className="island-alert-title">
                          {!al.read && <span className="island-unread-dot" />}
                          {pickText(al.title, lang)}
                        </span>
                        <span className="island-alert-time">{al.time}</span>
                      </div>
                      <div className="island-alert-desc">
                        {pickText(al.body, lang)}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
