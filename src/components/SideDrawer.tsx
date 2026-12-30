import { Bell, Download, LogOut, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { APP_TEXT } from '../data/appText';
import type { AccountUser } from '../services/api';
import type { Lang } from '../types';
import type { PushState } from '../utils/push';

interface SideDrawerProps {
  lang: Lang;
  user: AccountUser;
  canInstall: boolean;
  isIosHint: boolean;
  onInstall: () => void;
  push: PushState;
  onTogglePush: () => void;
  onChangeLang: (lang: Lang) => void;
  onSignOut: () => void;
  onChangePassword: () => void;
  onClose: () => void;
}

export function SideDrawer({
  lang,
  user,
  canInstall,
  isIosHint,
  onInstall,
  push,
  onTogglePush,
  onChangeLang,
  onSignOut,
  onChangePassword,
  onClose,
}: SideDrawerProps) {
  const t = APP_TEXT[lang];
  const ref = useRef<HTMLDialogElement>(null);

  // A modal dialog traps focus and closes on Escape.
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`drawer ${lang === 'ta' ? 'tam' : ''}`}
      aria-label={t.menu}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-body">
        <div className="row">
          <div>
            <div style={{ fontWeight: 800, fontSize: 18 }}>{user.name[lang]}</div>
            <div className="muted" style={{ fontSize: 13 }}>
              {t[user.role]} · {user.username}
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.close}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <h2 style={{ fontSize: 13, margin: '24px 0 8px' }} className="muted">{t.language}</h2>
        {([['en', 'English'], ['ta', 'தமிழ்']] as const).map(([code, label]) => (
          <button
            key={code}
            type="button"
            className={`drawer-item ${lang === code ? 'on' : ''}`}
            aria-pressed={lang === code}
            onClick={() => onChangeLang(code)}
          >
            {label}
          </button>
        ))}

        {push !== 'unsupported' && (
          <>
            <h2 style={{ fontSize: 13, margin: '16px 0 8px' }} className="muted">{t.notifications}</h2>
            {push === 'on' || push === 'off' ? (
              <button type="button" className="drawer-item" onClick={onTogglePush}>
                <Bell size={17} aria-hidden="true" />
                {push === 'on' ? t.turnOff : t.turnOn}
              </button>
            ) : null}
            {push !== 'off' && (
              <p className="muted" style={{ fontSize: 12, margin: '0 2px 12px' }}>
                {push === 'on' ? t.notifyOn : push === 'blocked' ? t.notifyBlocked : t.notifyInstall}
              </p>
            )}
          </>
        )}

        <button type="button" className="drawer-item" onClick={onChangePassword}>
          {t.changePassword}
        </button>

        {canInstall && (
          <button type="button" className="drawer-item pwa-install-drawer" onClick={onInstall}>
            <Download size={17} aria-hidden="true" />
            {t.installApp}
          </button>
        )}

        {isIosHint && (
          <p className="pwa-ios-hint muted">{t.installIosHint}</p>
        )}

        <button type="button" className="drawer-item drawer-signout" onClick={onSignOut}>
          <LogOut size={17} aria-hidden="true" />
          {t.signOut}
        </button>
      </div>
    </dialog>
  );
}
