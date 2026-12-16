import { Monitor, Moon, Sun } from 'lucide-react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, LocalizedText, ThemeMode } from '../types';

interface HeaderProps {
  lang: Lang;
  collegeName: LocalizedText;
  onChangeLang: (lang: Lang) => void;
  theme: ThemeMode;
  onCycleTheme: () => void;
  hasDynamicIsland: boolean;
}

export function Header({
  lang,
  collegeName,
  onChangeLang,
  theme,
  onCycleTheme,
  hasDynamicIsland,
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
    <header className={`app-header ${hasDynamicIsland ? 'with-island' : ''}`}>
      <div className="top">
        <div className="brand">
          <div className="logo" aria-label="College logo">
            GN
          </div>
          <div className={`clg ${tamClass}`}>
            {pickText(collegeName, lang)}
            <small>{t.collegeTag}</small>
          </div>
        </div>
        <div className="header-controls">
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
