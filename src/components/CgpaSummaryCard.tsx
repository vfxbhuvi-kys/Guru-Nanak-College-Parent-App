import { useState } from 'react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, SemesterGpaRecord, SubjectRecord } from '../types';

interface CgpaSummaryCardProps {
  lang: Lang;
  semesters: SemesterGpaRecord[];
  subjects: SubjectRecord[];
}

export function CgpaSummaryCard({ lang, semesters, subjects }: CgpaSummaryCardProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const [selectedSem, setSelectedSem] = useState(semesters[semesters.length - 1]?.sem ?? 1);
  const selected = semesters.find((s) => s.sem === selectedSem) ?? semesters[semesters.length - 1];
  const latest = semesters[semesters.length - 1];

  return (
    <div className="anim-stagger cgpa-page">
      <div className="cgpa-page-heading"><div><div className="cgpa-eyebrow">ACADEMIC PERFORMANCE</div><h1 className={tamClass}>{t.tileCgpa} &amp; {lang === 'ta' ? 'செமஸ்டர் மதிப்பெண்கள்' : 'Semester marks'}</h1><p className="muted">{lang === 'ta' ? 'ஒவ்வொரு செமஸ்டரின் முன்னேற்றத்தையும் பார்க்கவும்' : 'Track your semester-by-semester academic journey.'}</p></div><div className="cgpa-medal" aria-hidden="true">✦</div></div>
      <div className="cgpa-feature-card">
        <div className="cgpa-feature-top"><span>{t.currentCgpa}</span><span className="cgpa-live-pill">● {lang === 'ta' ? 'புதுப்பிக்கப்பட்டது' : 'LATEST'}</span></div>
        <div className="cgpa-feature-number">{latest?.cgpa.toFixed(2) ?? '—'}<small>/10</small></div>
        <div className="cgpa-feature-bottom"><span>{lang === 'ta' ? 'சமீபத்திய SGPA' : 'Latest SGPA'} <b>{latest?.sgpa.toFixed(2) ?? '—'}</b></span><span>{latest?.credits ?? 0} {t.creditsLabel}</span></div>
        <div className="cgpa-feature-track"><span style={{ width: latest ? `${latest.cgpa * 10}%` : '0%' }} /></div>
      </div>
      <section className="cgpa-section">
        <div className="cgpa-section-title"><div><span className="cgpa-eyebrow">{lang === 'ta' ? 'முன்னேற்ற வரைபடம்' : 'YOUR JOURNEY'}</span><h2>{t.semSummaryTitle}</h2></div><span className="muted">{semesters.length} {lang === 'ta' ? 'செமஸ்டர்கள்' : 'semesters'}</span></div>
        <div className="cgpa-timeline">{semesters.map((s) => <button key={s.sem} type="button" className={`cgpa-sem-card ${selectedSem === s.sem ? 'selected' : ''} ${s.status === 'new' ? 'is-new' : ''}`} onClick={() => setSelectedSem(s.sem)} aria-pressed={selectedSem === s.sem}><span className="cgpa-sem-card-top"><b>SEM {s.sem}</b>{s.status === 'new' && <i>NEW</i>}</span><strong>{s.sgpa.toFixed(2)}</strong><span className="cgpa-mini-track"><i style={{ width: `${Math.min(100, s.sgpa * 10)}%` }} /></span><small>CGPA {s.cgpa.toFixed(2)}</small><small>{s.term}</small></button>)}</div>
      </section>
      {selected && <section className="cgpa-detail-card"><div className="cgpa-section-title"><div><span className="cgpa-eyebrow">{lang === 'ta' ? 'தேர்ந்தெடுத்த செமஸ்டர்' : 'SELECTED SEMESTER'}</span><h2>{pickText(selected.label, lang)} · {selected.term}</h2></div><span className="cgpa-selected-check">✓</span></div>
        <div className="cgpa-detail-stats"><div><small>SGPA</small><b>{selected.sgpa.toFixed(2)}</b></div><div><small>CGPA</small><b>{selected.cgpa.toFixed(2)}</b></div><div><small>{t.creditsLabel}</small><b>{selected.credits}</b></div></div>
        <div className="cgpa-marks-heading"><h3>{lang === 'ta' ? 'பாடவாரியான செமஸ்டர் மதிப்பெண்கள்' : 'Subject-wise semester marks'}</h3><span className="muted">{lang === 'ta' ? 'தற்போதைய மதிப்பெண் பதிவு' : 'Current marks record'}</span></div>
        {selected.sem === latest?.sem ? subjects.map((subject) => { const [score, max] = subject.sem; return <div className="cgpa-subject-row" key={subject.code}><div className="cgpa-subject-info"><span><b>{subject.code}</b> · {pickText(subject, lang)}</span><strong>{score}<small> / {max}</small></strong></div><div className="cgpa-subject-track"><i style={{ width: `${Math.max(0, Math.min(100, (score / max) * 100))}%` }} /></div><div className="cgpa-subject-meta"><span>{lang === 'ta' ? 'தரம்' : 'Grade'}: {subject.grade}</span><span>{Math.round((score / max) * 100)}%</span></div></div>; }) : <div className="cgpa-history-note">{lang === 'ta' ? 'இந்த பழைய செமஸ்டருக்கான பாடவாரியான மதிப்பெண்கள் மாதிரி தரவில் இல்லை. மேலே உள்ள SGPA / CGPA விவரங்கள் பதிவு செய்யப்பட்டுள்ளன.' : 'Subject-level marks for this past semester are not included in the sample data. The recorded SGPA and CGPA are shown above.'}</div>}
      </section>}
    </div>
  );
}
