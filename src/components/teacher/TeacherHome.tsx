import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { APP_TEXT } from '../../data/appText';
import type { Lang } from '../../types';
import { VISIT_TEXT } from '../../data/visitText';
import { VicePrincipalHome } from '../VicePrincipalHome';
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
  isHod: boolean;
  onNotify: (msg: string) => void;
}

const SECTIONS = ['A', 'B', 'C'];

export function TeacherHome({ lang, isHod, onNotify }: TeacherHomeProps) {
  const t = APP_TEXT[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const [year, setYear] = useState<number | null>(null);
  const [section, setSection] = useState<string | null>(null);
  const [tab, setTab] = useState<'attendance' | 'marks' | 'report' | 'feedback'>('attendance');
  const [page, setPage] = useState<'classes' | 'exams' | 'notices' | 'accounts' | 'visits'>('classes');
  /** Set when a missed period was tapped, so the sheet opens on that date. */
  const [date, setDate] = useState<string | undefined>();
  /** Set by the open sheet while it has unsaved edits. */
  const dirty = useRef(false);

  const leave = (go: () => void) => {
    if (dirty.current && !window.confirm(t.discard)) return;
    dirty.current = false;
    go();
  };

  if (page !== 'classes') {
    return (
      <div className={tamClass}>
        <div className="subpage-bar">
          <button type="button" className="back-pill-btn" onClick={() => setPage('classes')}>
            <ArrowLeft size={16} aria-hidden="true" />
            {t.back}
          </button>
        </div>
        {page === 'exams' ? (
          <ExamsManager lang={lang} onNotify={onNotify} />
        ) : page === 'accounts' ? (
          <Accounts lang={lang} onNotify={onNotify} />
        ) : page === 'visits' ? (
          <VicePrincipalHome lang={lang} />
        ) : (
          <NoticesManager lang={lang} onNotify={onNotify} />
        )}
      </div>
    );
  }

  if (year === null) {
    return (
      <div className={`anim-stagger ${tamClass}`}>
        <MissedAttendance
          lang={lang}
          showTeacher={isHod}
          onOpen={(m) => {
            setDate(m.date);
            setTab('attendance');
            setYear(m.year);
            setSection(m.section);
          }}
        />
        <h1 className="page-title">{t.classes}</h1>
        {t.year.map((label, i) => (
          <button key={label} type="button" className="card pick-row" onClick={() => setYear(i + 1)}>
            {label}
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        ))}
        {(isHod ? (['exams', 'notices', 'accounts', 'visits'] as const) : (['exams', 'notices'] as const)).map((key) => (
          <button key={key} type="button" className="card pick-row" onClick={() => setPage(key)}>
            {key === 'exams' ? t.examsTitle : key === 'notices' ? t.noticesTitle
              : key === 'accounts' ? t.accounts : VISIT_TEXT[lang].report}
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={tamClass}>
      <div className="subpage-bar">
        <button
          type="button"
          className="back-pill-btn"
          onClick={() => leave(() => (section ? setSection(null) : setYear(null)))}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {t.back}
        </button>
      </div>
      <h1 className="page-title">
        {t.year[year - 1]}
        {section && ` · ${t.section(section)}`}
      </h1>

      {section === null ? (
        <>
          <p className="muted" style={{ fontSize: 13 }}>{t.chooseSection}</p>
          {SECTIONS.map((s) => (
            <button
              key={s}
              type="button"
              className="card pick-row"
              onClick={() => {
                setDate(undefined);
                setTab('attendance');
                setSection(s);
              }}
            >
              {t.section(s)}
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          ))}
        </>
      ) : (
        <>
          <div className="tabs" role="tablist">
            {(['attendance', 'marks', 'report', 'feedback'] as const).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={tab === key ? 'on' : ''}
                onClick={() => leave(() => setTab(key))}
              >
                {t[key]}
              </button>
            ))}
          </div>
          {tab === 'attendance' ? (
            <AttendanceSheet initialDate={date} lang={lang} year={year} section={section} dirty={dirty} onNotify={onNotify} />
          ) : tab === 'marks' ? (
            <MarksSheet lang={lang} year={year} section={section} dirty={dirty} onNotify={onNotify} />
          ) : tab === 'report' ? (
            <ReportSheet lang={lang} year={year} section={section} />
          ) : (
            <FeedbackSheet lang={lang} year={year} section={section} dirty={dirty} onNotify={onNotify} />
          )}
        </>
      )}
    </div>
  );
}
