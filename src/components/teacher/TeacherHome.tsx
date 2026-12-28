import { ArrowLeft } from 'lucide-react';
import { useRef, useState } from 'react';
import { APP_TEXT } from '../../data/appText';
import { pickText, TRANSLATIONS } from '../../data/translations';
import type { Lang, LocalizedText } from '../../types';
import { collegeToday } from '../../utils/date';
import { VISIT_TEXT } from '../../data/visitText';
import { VisitReport } from '../VisitReport';
import { Accounts } from './Accounts';
import { MissedAttendance } from './MissedAttendance';
import { AttendanceSheet } from './AttendanceSheet';
import { ExamsManager } from './ExamsManager';
import { FeedbackSheet } from './FeedbackSheet';
import { NoticesManager } from './NoticesManager';
import { MarksSheet } from './MarksSheet';
import { ReportSheet } from './ReportSheet';

interface TeacherHomeProps {
  lang: Lang;
  name: LocalizedText;
  isHod: boolean;
  onNotify: (msg: string) => void;
}

/** These open for one class; the rest are college-wide. */
const CLASS_TOOLS = ['attendance', 'marks', 'report', 'feedback'] as const;
type ClassTool = (typeof CLASS_TOOLS)[number];
type Tool = ClassTool | 'exams' | 'notices' | 'accounts' | 'visits';

const isClassTool = (tool: Tool): tool is ClassTool => (CLASS_TOOLS as readonly string[]).includes(tool);

export function TeacherHome({ lang, name, isHod, onNotify }: TeacherHomeProps) {
  const t = APP_TEXT[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const [tool, setTool] = useState<Tool | null>(null);
  const [cls, setCls] = useState<{ year: number; section: string } | null>(null);
  /** Set when a missed period was tapped, so the sheet opens on that date. */
  const [date, setDate] = useState<string | undefined>();
  const [missedCount, setMissedCount] = useState<number | null>(null);
  /** Set by the open sheet while it has unsaved edits. */
  const dirty = useRef(false);

  const leave = (go: () => void) => {
    if (dirty.current && !window.confirm(t.discard)) return;
    dirty.current = false;
    go();
  };

  const open = (next: Tool) => {
    setDate(undefined);
    setCls(null);
    setTool(next);
    window.scrollTo({ top: 0 });
  };

  if (tool === null) {
    const tiles: Array<[Tool, string, string]> = [
      ['attendance', '📊', t.attendance],
      ['marks', '📝', t.marks],
      ['report', '📄', t.report],
      ['feedback', '💬', t.feedback],
      ['exams', '🗓️', t.examsTitle],
      ['notices', '🔔', t.noticesTitle],
      ...(isHod
        ? ([['accounts', '👥', t.accounts], ['visits', '🎓', VISIT_TEXT[lang].report]] as Array<[Tool, string, string]>)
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
          <button type="button" className="uber-stat-tile" style={{ background: 'var(--card)' }} onClick={() => open('attendance')}>
            <div className="uber-stat-label">{t.missedTitle}</div>
            <div className={`uber-stat-value ${missedCount ? 'low' : ''}`}>{missedCount ?? '-'}</div>
          </button>
          <button type="button" className="uber-stat-tile" style={{ background: 'var(--card)' }} onClick={() => open('notices')}>
            <div className="uber-stat-label">{t.date}</div>
            <div className="uber-stat-value">{collegeToday().slice(8)}/{collegeToday().slice(5, 7)}</div>
          </button>
        </div>

        <MissedAttendance
          lang={lang}
          showTeacher={isHod}
          onCount={setMissedCount}
          onOpen={(m) => {
            setDate(m.date);
            setCls({ year: m.year, section: m.section });
            setTool('attendance');
          }}
        />

        <div className="icon-grid-3">
          {tiles.map(([key, icon, label]) => (
            <button key={key} type="button" className="grid-app-tile" onClick={() => open(key)}>
              <span className="grid-app-icon" aria-hidden="true">{icon}</span>
              <span className="grid-app-label">{label}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const back = () =>
    leave(() => (cls && isClassTool(tool) ? setCls(null) : setTool(null)));

  return (
    <div className={tamClass}>
      <div className="subpage-bar">
        <button type="button" className="back-pill-btn" onClick={back}>
          <ArrowLeft size={16} aria-hidden="true" />
          {t.back}
        </button>
      </div>

      {tool === 'exams' ? (
        <ExamsManager lang={lang} onNotify={onNotify} />
      ) : tool === 'notices' ? (
        <NoticesManager lang={lang} onNotify={onNotify} />
      ) : tool === 'accounts' ? (
        <Accounts lang={lang} onNotify={onNotify} />
      ) : tool === 'visits' ? (
        <VisitReport lang={lang} />
      ) : !cls ? (
        <>
          <h1 className="page-title">{t[tool]}</h1>
          <p className="muted" style={{ fontSize: 13 }}>{t.chooseSection}</p>
          {t.year.map((label, i) => (
            <div key={label} className="card">
              <h2>{label}</h2>
              <div className="field-grid class-pick">
                {['A', 'B', 'C'].map((section) => (
                  <button
                    key={section}
                    type="button"
                    className="btn-secondary"
                    aria-label={`${label} ${t.section(section)}`}
                    onClick={() => setCls({ year: i + 1, section })}
                  >
                    {section}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </>
      ) : (
        <>
          <h1 className="page-title">
            {t.year[cls.year - 1]} · {t.section(cls.section)}
          </h1>
          <div className="tabs" role="tablist">
            {CLASS_TOOLS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tool === key}
                className={tool === key ? 'on' : ''}
                onClick={() => leave(() => setTool(key))}
              >
                {t[key]}
              </button>
            ))}
          </div>
          {tool === 'attendance' ? (
            <AttendanceSheet initialDate={date} lang={lang} {...cls} dirty={dirty} onNotify={onNotify} />
          ) : tool === 'marks' ? (
            <MarksSheet lang={lang} {...cls} dirty={dirty} onNotify={onNotify} />
          ) : tool === 'report' ? (
            <ReportSheet lang={lang} {...cls} />
          ) : (
            <FeedbackSheet lang={lang} {...cls} dirty={dirty} onNotify={onNotify} />
          )}
        </>
      )}
    </div>
  );
}
