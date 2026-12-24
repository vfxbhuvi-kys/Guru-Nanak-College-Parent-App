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
  const latest = semesters[semesters.length - 1];
  const [selectedSem, setSelectedSem] = useState(latest?.sem ?? 1);
  const selected = semesters.find((semester) => semester.sem === selectedSem) ?? latest;

  return (
    <div className={`anim-stagger ${tamClass}`}>
      <div style={{ margin: '4px 2px 16px' }}>
        <h1 style={{ fontSize: 23, fontWeight: 800, margin: '0 0 4px' }}>{t.tileCgpa}</h1>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          {lang === 'ta' ? 'செமஸ்டர் வாரியான மதிப்பெண்கள்' : 'Your semester marks and CGPA'}
        </p>
      </div>

      <div className="card" style={{ background: 'var(--card)', marginBottom: 16 }}>
        <div className="muted" style={{ fontSize: 13 }}>{t.currentCgpa}</div>
        <div style={{ fontSize: 38, fontWeight: 850, lineHeight: 1.2, marginTop: 4 }}>
          {latest?.cgpa.toFixed(2) ?? '—'}<span className="muted" style={{ fontSize: 14, fontWeight: 600 }}> / 10</span>
        </div>
        <div className="muted" style={{ fontSize: 13, marginTop: 5 }}>
          {lang === 'ta' ? 'சமீபத்திய SGPA' : 'Latest SGPA'}: <b style={{ color: 'var(--text)' }}>{latest?.sgpa.toFixed(2) ?? '—'}</b>
        </div>
      </div>

      <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 2px 10px' }}>{t.semSummaryTitle}</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {semesters.map((semester) => (
          <button
            key={semester.sem}
            type="button"
            onClick={() => setSelectedSem(semester.sem)}
            aria-pressed={selectedSem === semester.sem}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              width: '100%',
              padding: '13px 14px',
              borderRadius: 13,
              border: selectedSem === semester.sem ? '2px solid var(--text)' : '1px solid var(--line)',
              background: 'var(--card)',
              color: 'var(--text)',
              textAlign: 'left',
              font: 'inherit',
              cursor: 'pointer',
            }}
          >
            <span>
              <b>{pickText(semester.label, lang)}</b>
              <small className="muted" style={{ display: 'block', marginTop: 3 }}>{semester.term}</small>
            </span>
            <span style={{ textAlign: 'right' }}>
              <b>{semester.sgpa.toFixed(2)} SGPA</b>
              <small className="muted" style={{ display: 'block', marginTop: 3 }}>CGPA {semester.cgpa.toFixed(2)}</small>
            </span>
          </button>
        ))}
      </div>

      {!latest && (
        <div className="card">
          <p className="muted" style={{ fontSize: 13, lineHeight: 1.5, margin: 0 }}>
            {lang === 'ta'
              ? 'அனைத்து செமஸ்டர் மதிப்பெண்களும் பதிவான பிறகு CGPA காட்டப்படும்.'
              : 'CGPA appears once all semester marks are entered.'}
          </p>
        </div>
      )}

      {selected && (
        <div className="card" style={{ marginTop: 14 }}>
          <h2 style={{ marginBottom: 12 }}>{pickText(selected.label, lang)} · {lang === 'ta' ? 'மதிப்பெண்கள்' : 'Marks'}</h2>
          {selected.sem === latest?.sem ? (
            subjects.map((subject) => {
              const [score, max] = subject.sem;
              return (
                <div key={subject.code} style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
                    <span><b>{subject.code}</b> · {pickText(subject, lang)}</span>
                    <b style={{ whiteSpace: 'nowrap' }}>{score}/{max}</b>
                  </div>
                  <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                    {lang === 'ta' ? 'தரம்' : 'Grade'}: {subject.grade}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.5, margin: 0 }}>
              {lang === 'ta'
                ? 'இந்த செமஸ்டருக்கான பாடவாரியான மதிப்பெண்கள் கிடைக்கவில்லை.'
                : 'Subject-wise marks are not available for this semester.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
