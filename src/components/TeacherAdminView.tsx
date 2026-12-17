import { Eye, RotateCcw, Save, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SAMPLE_ACCOUNTS } from '../data/sampleStudents';
import { MONTHS, TRANSLATIONS, pickText } from '../data/translations';
import { parentDataSource } from '../services/dataSource';
import type { Lang, MarkCategory, ParentAlert, ParentPortalDataset } from '../types';
import { calcPct, getDayStatus } from '../utils/attendance';

interface TeacherAdminViewProps {
  lang: Lang;
  initialRegNo: string;
  onPreviewAsParent: (regNo: string) => void;
  onNotify: (msg: string) => void;
}

const EXAM_CATS: Array<{
  key: MarkCategory;
  labelKey: 'internal' | 'model' | 'unit' | 'sem';
  max: number;
}> = [
  { key: 'in', labelKey: 'internal', max: 50 },
  { key: 'mo', labelKey: 'model', max: 100 },
  { key: 'un', labelKey: 'unit', max: 50 },
  { key: 'sem', labelKey: 'sem', max: 100 },
];

function computeGrade(percent: number): string {
  if (percent >= 90) return 'O';
  if (percent >= 80) return 'A+';
  if (percent >= 70) return 'A';
  if (percent >= 60) return 'B+';
  if (percent >= 50) return 'B';
  if (percent >= 40) return 'C';
  return 'RA';
}

function getWorkingDates(dataset: ParentPortalDataset): string[] {
  const dates: string[] = [];
  for (const ym of ['2026-12', '2026-11']) {
    const [y, m] = ym.split('-').map(Number);
    const totalDays = new Date(y, m, 0).getDate();
    for (let d = totalDays; d >= 1; d--) {
      const key = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const st = getDayStatus(key, dataset.absent, dataset.today, dataset.holidays);
      if (st !== 'future' && st !== 'holiday') {
        dates.push(key);
      }
    }
  }
  return dates;
}

export function TeacherAdminView({
  lang,
  initialRegNo,
  onPreviewAsParent,
  onNotify,
}: TeacherAdminViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  const [selectedReg, setSelectedReg] = useState(
    SAMPLE_ACCOUNTS.some((a) => a.reg === initialRegNo)
      ? initialRegNo
      : SAMPLE_ACCOUNTS[0].reg
  );
  const [draft, setDraft] = useState<ParentPortalDataset | null>(null);
  const [selectedDate, setSelectedDate] = useState('2026-12-15');
  const [markCat, setMarkCat] = useState<MarkCategory>('in');

  useEffect(() => {
    let cancelled = false;
    parentDataSource.fetchPortalData(selectedReg).then((data) => {
      if (cancelled) return;
      setDraft(JSON.parse(JSON.stringify(data)) as ParentPortalDataset);
      const dates = getWorkingDates(data);
      if (dates.length > 0 && !dates.includes(selectedDate)) {
        setSelectedDate(dates[0]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedReg]);

  if (!draft) return null;

  const workingDates = getWorkingDates(draft);
  const currentDate = workingDates.includes(selectedDate)
    ? selectedDate
    : workingDates[0] || draft.today;

  const missedPeriods = draft.absentPeriods[currentDate] || [];

  function updateAbsentForDate(nextMissed: number[]) {
    if (!draft) return;
    const prevMissed = draft.absentPeriods[currentDate] || [];

    // Adjust each subject's attendance count by the period delta
    const updatedSubjects = draft.subjects.map((sub, idx) => {
      const pDef = draft.periods.find((p) => p.subjectIndex === idx);
      if (!pDef) return sub;
      const wasAbsent = prevMissed.includes(pDef.period);
      const nowAbsent = nextMissed.includes(pDef.period);
      if (wasAbsent === nowAbsent) return sub;
      const delta = wasAbsent ? 1 : -1;
      const nextPresent = Math.max(0, Math.min(sub.att[1], sub.att[0] + delta));
      return {
        ...sub,
        att: [nextPresent, sub.att[1]] as [number, number],
      };
    });

    const nextAbsentPeriods = { ...draft.absentPeriods };
    if (nextMissed.length === 0) {
      delete nextAbsentPeriods[currentDate];
    } else {
      nextAbsentPeriods[currentDate] = [...nextMissed].sort((a, b) => a - b);
    }

    const [yStr, mStr, dStr] = currentDate.split('-');
    const ym = `${yStr}-${mStr}`;
    const dayNum = Number(dStr);
    const existingDays = new Set(draft.absent[ym] || []);
    if (nextMissed.length > 0) {
      existingDays.add(dayNum);
    } else {
      existingDays.delete(dayNum);
    }

    setDraft({
      ...draft,
      subjects: updatedSubjects,
      absentPeriods: nextAbsentPeriods,
      absent: {
        ...draft.absent,
        [ym]: Array.from(existingDays).sort((a, b) => a - b),
      },
    });
  }

  function handleTogglePeriod(periodNum: number) {
    if (missedPeriods.includes(periodNum)) {
      updateAbsentForDate(missedPeriods.filter((p) => p !== periodNum));
    } else {
      updateAbsentForDate([...missedPeriods, periodNum]);
    }
  }

  function handleMarkChange(subjectIndex: number, rawVal: string) {
    if (!draft) return;
    const catMeta = EXAM_CATS.find((c) => c.key === markCat)!;
    const parsed = rawVal === '' ? 0 : Math.max(0, Math.min(catMeta.max, Number(rawVal)));
    if (Number.isNaN(parsed)) return;

    const updatedSubjects = draft.subjects.map((sub, idx) => {
      if (idx !== subjectIndex) return sub;
      const updatedSub = {
        ...sub,
        [markCat]: [parsed, catMeta.max] as [number, number],
      };
      const semPct = calcPct(updatedSub.sem[0], updatedSub.sem[1]);
      return {
        ...updatedSub,
        grade: computeGrade(semPct),
      };
    });

    // Recompute latest semester SGPA & overall CGPA from Semester marks
    const totalCredits = updatedSubjects.reduce((s, x) => s + x.credits, 0);
    const weightedPoints = updatedSubjects.reduce(
      (s, x) => s + (calcPct(x.sem[0], x.sem[1]) / 10) * x.credits,
      0
    );
    const newSgpa = totalCredits > 0 ? +(weightedPoints / totalCredits).toFixed(2) : 0;

    const updatedSemesters = draft.semesters.map((sem, idx) => {
      if (idx !== draft.semesters.length - 1) return sem;
      const priorSems = draft.semesters.slice(0, idx);
      const allSgpas = [...priorSems.map((p) => p.sgpa), newSgpa];
      const newCgpa = +(
        allSgpas.reduce((a, b) => a + b, 0) / allSgpas.length
      ).toFixed(2);
      return {
        ...sem,
        sgpa: newSgpa,
        cgpa: newCgpa,
        status: 'new' as const,
      };
    });

    setDraft({
      ...draft,
      subjects: updatedSubjects,
      semesters: updatedSemesters,
    });
  }

  async function handleSave(publishAlert: boolean) {
    if (!draft) return;
    let toSave = draft;
    if (publishAlert) {
      const latestSem = draft.semesters[draft.semesters.length - 1];
      const newAlert: ParentAlert = {
        id: `adm-res-${Date.now()}`,
        kind: 'result',
        title: {
          en: `Marks Updated by Teacher (CGPA ${latestSem?.cgpa.toFixed(2)})`,
          ta: `ஆசிரியர் மதிப்பெண் புதுப்பிப்பு (CGPA ${latestSem?.cgpa.toFixed(2)})`,
        },
        body: {
          en: `${draft.student.name.en}: Internal, Model, Unit & Semester marks published.`,
          ta: `${draft.student.name.ta}: மதிப்பெண்கள் வெளியிடப்பட்டுள்ளன.`,
        },
        time: 'Just now',
        read: false,
        targetTab: 'marks',
      };
      toSave = {
        ...draft,
        initialAlerts: [newAlert, ...draft.initialAlerts],
      };
      setDraft(toSave);
    }

    await parentDataSource.saveTeacherStudentUpdate(selectedReg, toSave);
    onNotify(publishAlert ? t.adminPublishedToast : t.adminSavedToast);
  }

  async function handleReset() {
    const resetData = await parentDataSource.resetTeacherStudentUpdate(selectedReg);
    setDraft(JSON.parse(JSON.stringify(resetData)) as ParentPortalDataset);
    onNotify(t.adminResetToast);
  }

  const formatDateOption = (dateKey: string) => {
    const [yy, mm, dd] = dateKey.split('-').map(Number);
    return `${String(dd).padStart(2, '0')} ${MONTHS[lang][mm - 1]} ${yy}`;
  };

  return (
    <div className="anim-stagger">
      <div className="card">
        <div className="sample-banner-tag">{t.teacherRole}</div>
        <h2 className={tamClass} style={{ marginBottom: 4 }}>
          {t.adminTitle}
        </h2>
        <div className={`muted ${tamClass}`} style={{ fontSize: 13 }}>
          {t.adminSub}
        </div>

        <label className={`field-label ${tamClass}`} style={{ marginTop: 14 }}>
          {t.adminSelectStudent}
        </label>
        <div className="admin-student-pills">
          {SAMPLE_ACCOUNTS.map((acc) => (
            <button
              key={acc.reg}
              type="button"
              className={`admin-student-pill ${selectedReg === acc.reg ? 'on' : ''} ${tamClass}`}
              onClick={() => setSelectedReg(acc.reg)}
            >
              <div style={{ fontWeight: 800, fontSize: 13 }}>
                {pickText(acc.dataset.student.name, lang)}
              </div>
              <div style={{ fontSize: 11, opacity: 0.78 }}>
                {acc.reg} · {pickText(acc.dataset.student.year, lang)}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 5-Period Attendance Editor */}
      <div className="card">
        <h2 className={tamClass}>🕒 {t.adminAttSection}</h2>

        <label htmlFor="admin-date" className={`field-label ${tamClass}`} style={{ marginTop: 4 }}>
          {t.adminDateLbl}
        </label>
        <select
          id="admin-date"
          value={currentDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className={tamClass}
        >
          {workingDates.map((dk) => (
            <option key={dk} value={dk}>
              {formatDateOption(dk)}
            </option>
          ))}
        </select>

        <div className="admin-period-grid">
          {draft.periods.map((pDef) => {
            const isAbsent = missedPeriods.includes(pDef.period);
            const sub = draft.subjects[pDef.subjectIndex];
            return (
              <button
                key={pDef.period}
                type="button"
                className={`admin-period-btn ${isAbsent ? 'a' : 'p'} ${tamClass}`}
                onClick={() => handleTogglePeriod(pDef.period)}
                title={pickText(sub, lang)}
              >
                <div>P{pDef.period}</div>
                <div style={{ fontSize: 11, marginTop: 2 }}>
                  {isAbsent ? t.absentShort : t.presentShort}
                </div>
              </button>
            );
          })}
        </div>

        <div className="admin-actions-row" style={{ marginTop: 10 }}>
          <button
            type="button"
            className={`btn-secondary ${tamClass}`}
            onClick={() => updateAbsentForDate([])}
          >
            {t.adminMarkAllPresent}
          </button>
          <button
            type="button"
            className={`btn-secondary ${tamClass}`}
            onClick={() =>
              updateAbsentForDate(draft.periods.map((p) => p.period))
            }
          >
            {t.adminMarkAllAbsent}
          </button>
        </div>

        <div className="row" style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
          <span className={`muted ${tamClass}`} style={{ fontWeight: 700 }}>
            {t.condo} ({t.days})
          </span>
          <input
            type="number"
            min={0}
            max={15}
            value={draft.attendance.condonationDays}
            onChange={(e) =>
              setDraft({
                ...draft,
                attendance: {
                  ...draft.attendance,
                  condonationDays: Math.max(0, Number(e.target.value) || 0),
                },
              })
            }
            className="admin-mark-input"
          />
        </div>

        <div className="row" style={{ marginTop: 10 }}>
          <span className={`muted ${tamClass}`} style={{ fontWeight: 700 }}>
            {t.withheld}
          </span>
          <button
            type="button"
            className={`pill ${draft.attendance.withheld ? 'low' : 'good'}`}
            style={{ border: 0, cursor: 'pointer' }}
            onClick={() =>
              setDraft({
                ...draft,
                attendance: {
                  ...draft.attendance,
                  withheld: !draft.attendance.withheld,
                },
              })
            }
          >
            {draft.attendance.withheld ? 'YES' : t.none}
          </button>
        </div>
      </div>

      {/* Marks Editor (Internal, Model, Unit, Semester) */}
      <div className="card">
        <h2 className={tamClass}>📝 {t.adminMarksSection}</h2>

        <div className="tabs" role="tablist">
          {EXAM_CATS.map((cat) => (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={markCat === cat.key}
              className={`${markCat === cat.key ? 'on' : ''} ${tamClass}`}
              onClick={() => setMarkCat(cat.key)}
            >
              {t[cat.labelKey]}
              <br />
              <small>/{cat.max}</small>
            </button>
          ))}
        </div>

        {draft.subjects.map((sub, idx) => {
          const [score, max] = sub[markCat];
          return (
            <div key={sub.code} className="admin-mark-row">
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }} className={tamClass}>
                  {pickText(sub, lang)}
                </div>
                <div className="muted" style={{ fontSize: 11 }}>
                  {sub.code} · {t.gradeLabel}: <b>{sub.grade}</b> · Max {max}
                </div>
              </div>
              <input
                type="number"
                min={0}
                max={max}
                value={score}
                onChange={(e) => handleMarkChange(idx, e.target.value)}
                className="admin-mark-input"
                aria-label={`${pickText(sub, lang)} marks`}
              />
            </div>
          );
        })}
      </div>

      {/* Save / Publish / Preview as Parent */}
      <div className="card">
        <div className="admin-actions-col">
          <button
            type="button"
            className={`btn ${tamClass}`}
            onClick={() => handleSave(false)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Save size={16} aria-hidden="true" />
              {t.adminSaveBtn}
            </span>
          </button>

          <button
            type="button"
            className={`btn ${tamClass}`}
            style={{ background: 'var(--ok)', color: '#fff' }}
            onClick={() => handleSave(true)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={16} aria-hidden="true" />
              {t.adminSavePublishBtn}
            </span>
          </button>

          <div className="admin-actions-row">
            <button
              type="button"
              className={`btn-secondary ${tamClass}`}
              onClick={async () => {
                await handleSave(false);
                onPreviewAsParent(selectedReg);
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Eye size={14} aria-hidden="true" />
                {t.adminViewAsParent}
              </span>
            </button>
            <button
              type="button"
              className={`btn-secondary ${tamClass}`}
              onClick={handleReset}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <RotateCcw size={14} aria-hidden="true" />
                {t.adminResetBtn}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
