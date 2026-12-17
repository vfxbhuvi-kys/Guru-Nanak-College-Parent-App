import { ArrowLeft, Eye, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SAMPLE_ACCOUNTS } from '../data/sampleStudents';
import { TRANSLATIONS, pickText } from '../data/translations';
import { parentDataSource } from '../services/dataSource';
import type { Lang, ParentAlert, ParentPortalDataset } from '../types';
import { calcPct, getAttendanceSummary, statusTier } from '../utils/attendance';

interface TeacherAdminViewProps {
  lang: Lang;
  onPreviewAsParent: (regNo: string) => void;
  onNotify: (msg: string) => void;
}

type AdminTab = 'today' | 'att' | 'marks';

function computeGrade(percent: number): string {
  if (percent >= 90) return 'O';
  if (percent >= 80) return 'A+';
  if (percent >= 70) return 'A';
  if (percent >= 60) return 'B+';
  if (percent >= 50) return 'B';
  if (percent >= 40) return 'C';
  return 'RA';
}

export function TeacherAdminView({
  lang,
  onPreviewAsParent,
  onNotify,
}: TeacherAdminViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  const [selectedReg, setSelectedReg] = useState<string | null>(null);
  const [studentSummaries, setStudentSummaries] = useState<
    Record<string, ParentPortalDataset>
  >({});
  const [draft, setDraft] = useState<ParentPortalDataset | null>(null);
  const [tab, setTab] = useState<AdminTab>('today');

  async function refreshAllSummaries() {
    const entries = await Promise.all(
      SAMPLE_ACCOUNTS.map(async (acc) => {
        const data = await parentDataSource.fetchPortalData(acc.reg);
        return [acc.reg, data] as const;
      })
    );
    setStudentSummaries(Object.fromEntries(entries));
  }

  useEffect(() => {
    refreshAllSummaries();
  }, []);

  useEffect(() => {
    if (!selectedReg) {
      setDraft(null);
      return;
    }
    let cancelled = false;
    parentDataSource.fetchPortalData(selectedReg).then((data) => {
      if (cancelled) return;
      setDraft(JSON.parse(JSON.stringify(data)) as ParentPortalDataset);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedReg]);

  // Step 1: Student List matching 00:30 in video
  if (!selectedReg || !draft) {
    return (
      <div className="anim-stagger">
        <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: '0 0 12px' }}>
          {t.teacherStudentsTitle}
        </h1>

        <div className="card" style={{ padding: '4px 16px' }}>
          {SAMPLE_ACCOUNTS.map((acc) => {
            const data = studentSummaries[acc.reg] ?? acc.dataset;
            const att = getAttendanceSummary(
              data.subjects,
              data.attendance.condonationDays,
              data.attendance.withheld
            );
            const latestSem = data.semesters[data.semesters.length - 1];
            return (
              <button
                key={acc.reg}
                type="button"
                className={`teacher-student-row ${tamClass}`}
                onClick={() => {
                  setTab('today');
                  setSelectedReg(acc.reg);
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>
                    {pickText(data.student.name, lang)}
                  </div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                    {t.roll} {data.student.roll} · {data.student.reg} ·{' '}
                    {pickText(data.student.year, lang)}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div
                    className={statusTier(att.effectivePct)}
                    style={{ fontWeight: 800, fontSize: 15 }}
                  >
                    {att.effectivePct}%
                  </div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    CGPA {latestSem?.cgpa.toFixed(2)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Step 2: Selected Student Editor matching 00:31 - 00:34 in video
  const todayKey = draft.today;
  const todayMissed = draft.absentPeriods[todayKey] || [];
  const isAbsentToday = todayMissed.length > 0;

  function setTodayPeriods(nextMissed: number[]) {
    if (!draft) return;
    const prevMissed = draft.absentPeriods[todayKey] || [];
    const updatedSubjects = draft.subjects.map((sub, idx) => {
      const pDef = draft.periods.find((p) => p.subjectIndex === idx);
      if (!pDef) return sub;
      const wasAbsent = prevMissed.includes(pDef.period);
      const nowAbsent = nextMissed.includes(pDef.period);
      if (wasAbsent === nowAbsent) return sub;
      const delta = wasAbsent ? 1 : -1;
      const nextPresent = Math.max(0, Math.min(sub.att[1], sub.att[0] + delta));
      return { ...sub, att: [nextPresent, sub.att[1]] as [number, number] };
    });

    const nextAbsentPeriods = { ...draft.absentPeriods };
    if (nextMissed.length === 0) {
      delete nextAbsentPeriods[todayKey];
    } else {
      nextAbsentPeriods[todayKey] = [...nextMissed].sort((a, b) => a - b);
    }

    const [yStr, mStr, dStr] = todayKey.split('-');
    const ym = `${yStr}-${mStr}`;
    const dayNum = Number(dStr);
    const existingDays = new Set(draft.absent[ym] || []);
    if (nextMissed.length > 0) {
      existingDays.add(dayNum);
    } else {
      existingDays.delete(dayNum);
    }

    const updated: ParentPortalDataset = {
      ...draft,
      subjects: updatedSubjects,
      absentPeriods: nextAbsentPeriods,
      absent: {
        ...draft.absent,
        [ym]: Array.from(existingDays).sort((a, b) => a - b),
      },
    };
    setDraft(updated);
    parentDataSource.saveTeacherStudentUpdate(selectedReg!, updated);
    refreshAllSummaries();
  }

  function handleToggleToday() {
    if (isAbsentToday) {
      setTodayPeriods([]);
    } else {
      setTodayPeriods(draft!.periods.map((p) => p.period));
    }
  }

  function handleSubjectAttChange(subjectIndex: number, rawVal: string) {
    if (!draft) return;
    const sub = draft.subjects[subjectIndex];
    const parsed = rawVal === '' ? 0 : Math.max(0, Math.min(sub.att[1], Number(rawVal)));
    if (Number.isNaN(parsed)) return;
    const updatedSubjects = draft.subjects.map((s, i) =>
      i === subjectIndex
        ? { ...s, att: [parsed, s.att[1]] as [number, number] }
        : s
    );
    setDraft({ ...draft, subjects: updatedSubjects });
  }

  function handleMarkChange(
    subjectIndex: number,
    cat: 'in' | 'mo' | 'un' | 'sem',
    max: number,
    rawVal: string
  ) {
    if (!draft) return;
    const parsed = rawVal === '' ? 0 : Math.max(0, Math.min(max, Number(rawVal)));
    if (Number.isNaN(parsed)) return;

    const updatedSubjects = draft.subjects.map((sub, idx) => {
      if (idx !== subjectIndex) return sub;
      const nextSub = { ...sub, [cat]: [parsed, max] as [number, number] };
      const semPct = calcPct(nextSub.sem[0], nextSub.sem[1]);
      return { ...nextSub, grade: computeGrade(semPct) };
    });

    const totalCredits = updatedSubjects.reduce((s, x) => s + x.credits, 0);
    const weightedPoints = updatedSubjects.reduce(
      (s, x) => s + (calcPct(x.sem[0], x.sem[1]) / 10) * x.credits,
      0
    );
    const newSgpa = totalCredits > 0 ? +(weightedPoints / totalCredits).toFixed(2) : 0;

    const updatedSemesters = draft.semesters.map((sem, idx) => {
      if (idx !== draft.semesters.length - 1) return sem;
      const prior = draft.semesters.slice(0, idx).map((p) => p.sgpa);
      const all = [...prior, newSgpa];
      const newCgpa = +(all.reduce((a, b) => a + b, 0) / all.length).toFixed(2);
      return { ...sem, sgpa: newSgpa, cgpa: newCgpa, status: 'new' as const };
    });

    setDraft({
      ...draft,
      subjects: updatedSubjects,
      semesters: updatedSemesters,
    });
  }

  async function handleSave(publishAlert: boolean) {
    if (!draft || !selectedReg) return;
    let toSave = draft;
    if (publishAlert) {
      const latestSem = draft.semesters[draft.semesters.length - 1];
      const newAlert: ParentAlert = {
        id: `adm-${Date.now()}`,
        kind: 'result',
        title: {
          en: `Marks Updated (CGPA ${latestSem?.cgpa.toFixed(2)})`,
          ta: `மதிப்பெண் புதுப்பிப்பு (CGPA ${latestSem?.cgpa.toFixed(2)})`,
        },
        body: {
          en: `${draft.student.name.en}: Internal, Model, Unit & Semester marks published.`,
          ta: `${draft.student.name.ta}: மதிப்பெண்கள் வெளியிடப்பட்டுள்ளன.`,
        },
        time: 'Just now',
        read: false,
        targetTab: 'marks',
      };
      toSave = { ...draft, initialAlerts: [newAlert, ...draft.initialAlerts] };
      setDraft(toSave);
    }
    await parentDataSource.saveTeacherStudentUpdate(selectedReg, toSave);
    await refreshAllSummaries();
    onNotify(publishAlert ? t.adminPublishedToast : t.adminSavedToast);
  }

  async function handleReset() {
    if (!selectedReg) return;
    const resetData = await parentDataSource.resetTeacherStudentUpdate(selectedReg);
    setDraft(JSON.parse(JSON.stringify(resetData)) as ParentPortalDataset);
    await refreshAllSummaries();
    onNotify(t.adminResetToast);
  }

  return (
    <div className="anim-stagger">
      <div className="subpage-bar">
        <button
          type="button"
          className={`back-pill-btn ${tamClass}`}
          onClick={() => setSelectedReg(null)}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {t.backToHome}
        </button>

        <button
          type="button"
          className={`back-pill-btn ${tamClass}`}
          onClick={async () => {
            await handleSave(false);
            onPreviewAsParent(selectedReg);
          }}
        >
          <Eye size={15} aria-hidden="true" />
          {t.adminViewAsParent}
        </button>
      </div>

      <div style={{ marginBottom: 12 }}>
        <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
          {pickText(draft.student.name, lang)}
        </h1>
        <div className="muted" style={{ fontSize: 13 }}>
          {t.roll} {draft.student.roll} · {draft.student.reg}
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          className={`${tab === 'today' ? 'on' : ''} ${tamClass}`}
          onClick={() => setTab('today')}
        >
          {t.teacherTabToday}
        </button>
        <button
          type="button"
          className={`${tab === 'att' ? 'on' : ''} ${tamClass}`}
          onClick={() => setTab('att')}
        >
          {t.teacherTabAtt}
        </button>
        <button
          type="button"
          className={`${tab === 'marks' ? 'on' : ''} ${tamClass}`}
          onClick={() => setTab('marks')}
        >
          {t.teacherTabMarks}
        </button>
      </div>

      {/* Tab 1: Today (matching 00:31 in video + 5 periods) */}
      {tab === 'today' && (
        <div className="card" style={{ textAlign: 'center' }}>
          <div className={`muted ${tamClass}`} style={{ fontSize: 13 }}>
            {t.todayDateLbl}
          </div>
          <div
            className={isAbsentToday ? 'low' : 'good'}
            style={{ fontSize: 30, fontWeight: 800, margin: '8px 0 14px' }}
          >
            {isAbsentToday ? t.absent : t.present}
          </div>
          <button
            type="button"
            className={`btn ${tamClass}`}
            style={{ borderRadius: 999 }}
            onClick={handleToggleToday}
          >
            {isAbsentToday ? t.markPresentToday : t.markAbsentToday}
          </button>

          <div className="admin-period-grid" style={{ marginTop: 14 }}>
            {draft.periods.map((pDef) => {
              const isAbs = todayMissed.includes(pDef.period);
              return (
                <button
                  key={pDef.period}
                  type="button"
                  className={`admin-period-btn ${isAbs ? 'a' : 'p'} ${tamClass}`}
                  onClick={() => {
                    const next = isAbs
                      ? todayMissed.filter((x) => x !== pDef.period)
                      : [...todayMissed, pDef.period];
                    setTodayPeriods(next);
                  }}
                >
                  <div>P{pDef.period}</div>
                  <div style={{ fontSize: 11, marginTop: 2 }}>
                    {isAbs ? t.absentShort : t.presentShort}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Subject Attendance + Condonation (matching 00:32 in video) */}
      {tab === 'att' && (
        <div className="card">
          {draft.subjects.map((sub, idx) => (
            <div key={sub.code} className="admin-mark-row">
              <span className={tamClass} style={{ fontWeight: 700, fontSize: 14 }}>
                {pickText(sub, lang)}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="number"
                  min={0}
                  max={sub.att[1]}
                  value={sub.att[0]}
                  onChange={(e) => handleSubjectAttChange(idx, e.target.value)}
                  className="admin-mark-input"
                />
                <span className="muted" style={{ fontWeight: 700 }}>
                  / {sub.att[1]}
                </span>
              </div>
            </div>
          ))}

          <div className="admin-mark-row">
            <span className={tamClass} style={{ fontWeight: 700, fontSize: 14 }}>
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

          <div style={{ marginTop: 14 }}>
            <button
              type="button"
              className={`btn ${tamClass}`}
              style={{ borderRadius: 999 }}
              onClick={() => handleSave(false)}
            >
              {t.adminSaveBtn}
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Marks & GPA 2x2 Grid per Subject (matching 00:33 - 00:34 in video) */}
      {tab === 'marks' && (
        <>
          {draft.subjects.map((sub, idx) => (
            <div key={sub.code} className="card">
              <div className="row" style={{ marginBottom: 4 }}>
                <span className={tamClass} style={{ fontWeight: 800, fontSize: 16 }}>
                  {pickText(sub, lang)}
                </span>
                <span className="grade-badge">{sub.grade}</span>
              </div>

              <div className="marks-edit-grid">
                <div className="marks-edit-field">
                  <label>{t.internal} /50</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={sub.in[0]}
                    onChange={(e) => handleMarkChange(idx, 'in', 50, e.target.value)}
                  />
                </div>
                <div className="marks-edit-field">
                  <label>{t.model} /100</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={sub.mo[0]}
                    onChange={(e) => handleMarkChange(idx, 'mo', 100, e.target.value)}
                  />
                </div>
                <div className="marks-edit-field">
                  <label>{t.unit} /50</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={sub.un[0]}
                    onChange={(e) => handleMarkChange(idx, 'un', 50, e.target.value)}
                  />
                </div>
                <div className="marks-edit-field">
                  <label>{t.sem} /100</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={sub.sem[0]}
                    onChange={(e) => handleMarkChange(idx, 'sem', 100, e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="admin-actions-col" style={{ marginBottom: 12 }}>
            <button
              type="button"
              className={`btn ${tamClass}`}
              style={{ borderRadius: 999 }}
              onClick={() => handleSave(true)}
            >
              {t.adminSavePublishBtn}
            </button>
            <button
              type="button"
              className={`btn-secondary ${tamClass}`}
              style={{ borderRadius: 999 }}
              onClick={handleReset}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <RotateCcw size={14} aria-hidden="true" />
                {t.adminResetBtn}
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
