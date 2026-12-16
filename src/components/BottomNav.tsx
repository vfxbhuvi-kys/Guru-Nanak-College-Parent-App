import {
  Award,
  CalendarCheck,
  CalendarDays,
  Home,
  MessageSquare,
} from 'lucide-react';
import { TRANSLATIONS } from '../data/translations';
import type { Lang, TabId } from '../types';

interface BottomNavProps {
  lang: Lang;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  hasUnreadAlerts: boolean;
}

export function BottomNav({
  lang,
  activeTab,
  onSelectTab,
  hasUnreadAlerts,
}: BottomNavProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  const navItems: Array<{
    id: TabId;
    label: string;
    icon: typeof Home;
    dot?: boolean;
  }> = [
    { id: 'home', label: t.home, icon: Home },
    { id: 'marks', label: t.marks, icon: Award },
    { id: 'att', label: t.att, icon: CalendarCheck, dot: hasUnreadAlerts },
    { id: 'events', label: t.events, icon: CalendarDays },
    { id: 'msg', label: t.msg, icon: MessageSquare },
  ];

  return (
    <div className="bottom-nav-wrap">
      <nav className={`bottom-nav ${tamClass}`} aria-label="Main">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={activeTab === item.id ? 'on' : ''}
              onClick={() => onSelectTab(item.id)}
              aria-current={activeTab === item.id ? 'page' : undefined}
            >
              {item.dot && <span className="nav-dot" aria-hidden="true" />}
              <span className="nav-icon-circle" aria-hidden="true">
                <Icon size={18} />
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
