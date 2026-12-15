import { Bell, Monitor, Moon, Sun } from 'lucide-react';
import { COLLEGE_DATA } from '../data/collegeData';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, ThemeMode } from '../types';

interface HeaderProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  theme: ThemeMode;
  onCycleTheme: () => void;
  logged: boolean;
  unreadAlerts: number;
  onToggleAlerts: () => void;
}

export function Header({
  lang,
  onChangeLang,
  theme,
  onCycleTheme,
  logged,
  unreadAlerts,
  onToggleAlerts,
}: HeaderProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  const themeIcon =
    theme === 'light' ? (
      <Sun size={16} aria-hidden="true" />
    ) : theme === 'dark' ? (
      <Moon size={16} aria-hidden="true" />
    ) : (
      <Monitor size={16} aria-hidden="true" />
    );

  return (
    <header className="app-header">
      <div className="top">
        <div className="brand">
          <div className="logo" aria-label="College logo">
            GN
          </div>
          <div className={`clg ${tamClass}`}>
            {pickText(COLLEGE_DATA.college, lang)}
            <small>{t.collegeTag}</small>
          </div>
        </div>
        <div className="header-controls">
          {logged && (
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleAlerts}
              aria-label={t.alertsCenter}
              title={t.alertsCenter}
            >
              <Bell size={16} aria-hidden="true" />
              {unreadAlerts > 0 && (
                <span className="badge-count">{unreadAlerts}</span>
              )}
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={onCycleTheme}
            title={`Theme: ${theme}`}
            aria-label={`Switch theme (current: ${theme})`}
          >
            {themeIcon}
          </button>
          <div className="seg2" role="group" aria-label="Language">
            <button
              type="button"
              className={lang === 'en' ? 'on' : ''}
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
            >
              EN
            </button>
            <button
              type="button"
              className={`tam ${lang === 'ta' ? 'on' : ''}`}
              onClick={() => onChangeLang('ta')}
              aria-pressed={lang === 'ta'}
            >
              த
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
