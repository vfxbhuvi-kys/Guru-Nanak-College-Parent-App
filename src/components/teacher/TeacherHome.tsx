import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { APP_TEXT } from '../../data/appText';
import { pickText, TRANSLATIONS } from '../../data/translations';
import { VISIT_TEXT } from '../../data/visitText';
import type { Lang, LocalizedText } from '../../types';
import { collegeToday } from '../../utils/date';
import { back, go, setLeaveGuard } from '../../utils/router';
import { VisitReport } from '../VisitReport';
import { Accounts } from './Accounts';
import { AttendanceSheet } from './AttendanceSheet';
import { ClassMarks } from './ClassMarks';
import { ExamsManager } from './ExamsManager';
import { FeedbackSheet } from './FeedbackSheet';
import { StudentMarks } from './MarksSheet';
import { MissedAttendance } from './MissedAttendance';
import { NoticesManager } from './NoticesManager';
import { ReportSheet } from './ReportSheet';

interface TeacherHomeProps {
  lang: Lang;
  name: LocalizedText;
  isHod: boolean;
  /** The page's address, such as `attendance/1/A`. */
  route: string;
  onNotify: (msg: string) => void;
}

/** These open for one class; the rest are college-wide. */
const CLASS_TOOLS = ['attendance', 'marks', 'report', 'feedback'] as const;
type ClassTool = (typeof CLASS_TOOLS)[number];

const isClassTool = (tool: string): tool is ClassTool => (CLASS_TOOLS as readonly string[]).includes(tool);
const SECTIONS = ['A', 'B', 'C'];

/** A list of links to further pages. */
function Choices({ items }: { items: Array<[path: string, label: string]> }) {
  return (
    <>
      {items.map(([path, label]) => (
        <button key={path} type="button" className="card pick-row" onClick={() => go(path)}>
          {label}
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      ))}
    </>
  );
}

export function TeacherHome({ lang, name, isHod, route, onNotify }: TeacherHomeProps) {
  const t = APP_TEXT[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const [missedCount, setMissedCount] = useState<number | null>(null);
  /** Set by the open page while it has unsaved edits. */
  const dirty = useRef(false);

  // Asks before Back, or anything else, throws the edits away.
  useEffect(() => {
    setLeaveGuard(() => {
      if (dirty.current && !window.confirm(APP_TEXT[lang].discard)) return false;
      dirty.current = false;
      return true;
    });
    return () => setLeaveGuard(null);
  }, [lang]);

  const [tool, ...rest] = route.split('/');

  /** The page for this address, or null to show the home screen. */
  function page() {
    if (isClassTool(tool)) {
      const [yearText, section, ...more] = rest;
      const year = Number(yearText);
      const title = t[tool];

      if (![1, 2, 3].includes(year)) {
        return (
          <>
            <h1 className="page-title">{title}</h1>
            <Choices items={t.year.map((label, i) => [`${tool}/${i + 1}`, label])} />
          </>
        );
      }
      if (!SECTIONS.includes(section)) {
        return (
          <>
            <h1 className="page-title">{title} · {t.year[year - 1]}</h1>
            <p className="muted" style={{ fontSize: 13 }}>{t.chooseSection}</p>
            <Choices items={SECTIONS.map((s) => [`${tool}/${year}/${s}`, t.section(s)])} />
          </>
        );
      }

      const heading = (
        <>
          <h1 className="page-title">{t.year[year - 1]} · {t.section(section)}</h1>
          <p className="muted" style={{ fontSize: 13, margin: '-6px 2px 12px' }}>{title}</p>
        </>
      );
      const sheet = { lang, year, section, dirty, onNotify };
      const [first, second] = more;

      return (
        <>
          {heading}
          {tool === 'attendance' ? (
            <AttendanceSheet key={route} {...sheet} initialDate={first} />
          ) : tool === 'report' ? (
            <ReportSheet key={route} {...sheet} />
          ) : tool === 'feedback' ? (
            <FeedbackSheet key={`feedback${year}${section}`} {...sheet} selectedId={first ? Number(first) : undefined} />
          ) : first === 'subject' ? (
            <ClassMarks key={route} {...sheet} />
          ) : first === 'students' ? (
            <StudentMarks key={`marks${year}${section}`} {...sheet} selectedId={second ? Number(second) : undefined} />
          ) : (
            <Choices
              items={[
                [`marks/${year}/${section}/subject`, t.bySubject],
                [`marks/${year}/${section}/students`, t.byStudent],
              ]}
            />
          )}
        </>
      );
    }

    if (tool === 'exams') {
      const year = Number(rest[0]);
      if (![1, 2, 3].includes(year)) {
        return (
          <>
            <h1 className="page-title">{t.examsTitle}</h1>
            <Choices items={t.year.map((label, i) => [`exams/${i + 1}`, label])} />
          </>
        );
      }
      return <ExamsManager key={route} lang={lang} year={year} adding={rest[1] === 'add'} onNotify={onNotify} />;
    }
    if (tool === 'notices') {
      return <NoticesManager key={route} lang={lang} adding={rest[0] === 'add'} onNotify={onNotify} />;
    }
    if (tool === 'missed') {
      return (
        <>
          <h1 className="page-title">{t.missedTitle}</h1>
          <MissedAttendance
            lang={lang}
            showTeacher={isHod}
            onCount={setMissedCount}
            onOpen={(m) => go(`attendance/${m.year}/${m.section}/${m.date}`)}
          />
          {missedCount === 0 && <div className="empty">{t.nothingMissed}</div>}
        </>
      );
    }
    if (tool === 'accounts' && isHod) {
      const [sub, id] = rest;
      const view = sub === 'add' ? 'add' : sub === 'list' ? (id ? 'one' : 'list') : 'menu';
      return (
        <Accounts
          lang={lang}
          page={view}
          username={id ? decodeURIComponent(id) : undefined}
          onNotify={onNotify}
        />
      );
    }
    if (tool === 'visits' && isHod) {
      // One instance, so the chosen dates carry over to the scorecard and replies.
      return <VisitReport lang={lang} page={rest[0] === 'scores' || rest[0] === 'replies' ? rest[0] : 'summary'} />;
    }
    return null;
  }

  const content = page();
  if (content) {
    return (
      <div className={tamClass}>
        <div className="subpage-bar">
          <button type="button" className="back-pill-btn" onClick={back}>
            <ArrowLeft size={16} aria-hidden="true" />
            {t.back}
          </button>
        </div>
        {content}
      </div>
    );
  }

  const tiles: Array<[string, string, string]> = [
    ['attendance', '📊', t.attendance],
    ['marks', '📝', t.marks],
    ['report', '📄', t.report],
    ['feedback', '💬', t.feedback],
    ['exams', '🗓️', t.examsTitle],
    ['notices', '🔔', t.noticesTitle],
    ...(isHod
      ? ([['accounts', '👥', t.accounts], ['visits', '🎓', VISIT_TEXT[lang].report]] as Array<[string, string, string]>)
      : []),
  ];
  return (
    <div className={`anim-stagger ${tamClass}`}>
      <div style={{ padding: '4px 2px 12px' }}>
        <div className="muted" style={{ fontSize: 13 }}>{TRANSLATIONS[lang].helloGreeting}</div>
        <div className="pname" style={{ fontSize: 26, marginTop: 2 }}>{pickText(name, lang)}</div>
        <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>{isHod ? t.hod : t.teacher}</div>
      </div>

      <div className="uber-hero-stats" style={{ marginTop: 0, marginBottom: 14 }}>
        <button type="button" className="uber-stat-tile" style={{ background: 'var(--card)' }} onClick={() => go('missed')}>
          <div className="uber-stat-label">{t.missedTitle}</div>
          <div className={`uber-stat-value ${missedCount ? 'low' : ''}`}>{missedCount ?? '-'}</div>
        </button>
        <button type="button" className="uber-stat-tile" style={{ background: 'var(--card)' }} onClick={() => go('notices')}>
          <div className="uber-stat-label">{t.date}</div>
          <div className="uber-stat-value">{collegeToday().slice(8)}/{collegeToday().slice(5, 7)}</div>
        </button>
      </div>

      <MissedAttendance
        compact
        lang={lang}
        showTeacher={isHod}
        onCount={setMissedCount}
        onOpen={() => go('missed')}
      />

      <div className="icon-grid-3">
        {tiles.map(([path, icon, label]) => (
          <button key={path} type="button" className="grid-app-tile" onClick={() => go(path)}>
            <span className="grid-app-icon" aria-hidden="true">{icon}</span>
            <span className="grid-app-label">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
