import {
  AlertCircle,
  Award,
  CalendarCheck,
  Camera,
  ChevronRight,
  GraduationCap,
  MessageCircle,
  Phone,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type { ChangeEvent } from 'react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type {
  Lang,
  OfflineSnapshot,
  ParentPortalDataset,
  TabId,
} from '../types';
import { calcPct, getAttendanceSummary, statusTier } from '../utils/attendance';

interface HomeViewProps {
  lang: Lang;
  photo: string | null;
  portalData: ParentPortalDataset;
  snapshot: OfflineSnapshot;
  showResultBanner: boolean;
  onDismissResultBanner: () => void;
  onPhotoChange: (dataUrl: string) => void;
  onNavigate: (tab: TabId) => void;
}

export function HomeView({
  lang,
  photo,
  portalData,
  snapshot,
  showResultBanner,
  onDismissResultBanner,
  onPhotoChange,
  onNavigate,
}: HomeViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const st = portalData.student;

  const att = getAttendanceSummary(
    snapshot.subjects,
    snapshot.condonationDays,
    snapshot.withheld
  );

  const latestSem = snapshot.semesters[snapshot.semesters.length - 1];
  const activeArrearsCount = snapshot.arrears.filter(
    (a) => a.status === 'active'
  ).length;
  const nextExam = portalData.examTimetable[0];

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onPhotoChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="anim-stagger">
      {showResultBanner && (
        <div
          className={`result-banner ${tamClass}`}
          role="region"
          aria-label={t.resultBannerTitle}
        >
          <div className="result-banner-top">
            <div>
              <div className="result-banner-title">
                <Sparkles size={16} aria-hidden="true" />
                {t.resultBannerTitle}
              </div>
              <div className="result-banner-sub">
                {latestSem
                  ? t.resultBannerSub(latestSem.sem, latestSem.sgpa, latestSem.cgpa)
                  : ''}
              </div>
            </div>
          </div>
          <div className="result-banner-actions">
            <button
              type="button"
              className="banner-btn primary"
              onClick={() => onNavigate('marks')}
            >
              {t.viewResults}
            </button>
            <button
              type="button"
              className="banner-btn ghost"
              onClick={onDismissResultBanner}
            >
              {t.dismiss}
            </button>
          </div>
        </div>
      )}

      {/* Profile Hero Card */}
      <div className="card profile-card">
        <div className="profile">
          <label
            className="photo"
            title="Change photo"
            aria-label="Upload student photo"
          >
            {photo ? (
              <img src={photo} alt={pickText(st.name, lang)} />
            ) : (
              st.initials
            )}
            <span className="photo-badge" aria-hidden="true">
              <Camera size={12} />
            </span>
            <input type="file" accept="image/*" onChange={handleFileChange} />
          </label>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div className={`muted ${tamClass}`} style={{ fontSize: 12, fontWeight: 700 }}>
              {t.helloGreeting}
            </div>
            <div className={`pname ${tamClass}`}>{pickText(st.name, lang)}</div>
            <div className={`muted ${tamClass}`} style={{ fontSize: 13 }}>
              {pickText(st.dept, lang)} · {pickText(st.year, lang)}
            </div>
            <div style={{ marginTop: 5 }}>
              <span className="chip n">
                {t.roll} {st.roll} · {st.reg}
              </span>
            </div>
          </div>
        </div>

        <div className="stat-big">
          <div>
            <div className={`muted ${tamClass}`}>{t.overall}</div>
            <div className={`pct ${statusTier(att.effectivePct)}`}>
              {att.effectivePct}%
            </div>
          </div>
          <div style={{ textAlign: 'right' }} className={tamClass}>
            <span className={`chip ${att.withheld ? 'bad' : 'ok'}`}>
              {t.withheld}: {att.withheld ? t.days : t.none}
            </span>
            <br />
            {att.condonationDays > 0 && (
              <span className="chip ok">
                {t.condo}: +{att.condonationDays} {t.days}
              </span>
            )}
            <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
              {t.effective} · {t.recorded} {att.recordedPct}%
            </div>
          </div>
        </div>
      </div>

      {/* Bento 2-Column Section: Dark Summary Card + Right Quick Actions */}
      <div className="bento-grid">
        <div className="dark-summary-card">
          <div className={`dark-summary-title ${tamClass}`}>
            {t.summaryTitle}
          </div>
          <div className={`dark-metric-list ${tamClass}`}>
            <div className="dark-metric-row">
              <GraduationCap size={14} aria-hidden="true" />
              <span>
                CGPA: <b>{latestSem?.cgpa.toFixed(2)}</b>
              </span>
            </div>
            <div className="dark-metric-row">
              <CalendarCheck size={14} aria-hidden="true" />
              <span>
                {t.att}: <b>{att.effectivePct}%</b>
              </span>
            </div>
            <div className="dark-metric-row">
              <AlertCircle size={14} aria-hidden="true" />
              <span>
                {t.activeArrears}: <b>{activeArrearsCount}</b>
              </span>
            </div>
          </div>
          <button
            type="button"
            className={`see-more-pill ${tamClass}`}
            onClick={() => onNavigate('marks')}
          >
            <span>{t.seeMore}</span>
            <span className="arrow-badge" aria-hidden="true">
              <ChevronRight size={14} />
            </span>
          </button>
        </div>

        <div className="bento-right-stack">
          <button
            type="button"
            className={`action-row-btn ${tamClass}`}
            onClick={() => onNavigate('marks')}
          >
            <span>{t.qMarks}</span>
            <span className="action-row-arrow" aria-hidden="true">
              <ChevronRight size={15} />
            </span>
          </button>
          <button
            type="button"
            className={`action-row-btn ${tamClass}`}
            onClick={() => onNavigate('att')}
          >
            <span>{t.qAtt}</span>
            <span className="action-row-arrow" aria-hidden="true">
              <ChevronRight size={15} />
            </span>
          </button>
          <button
            type="button"
            className={`action-row-btn ${tamClass}`}
            onClick={() => onNavigate('msg')}
          >
            <span>{t.qMsg}</span>
            <span className="action-row-arrow" aria-hidden="true">
              <ChevronRight size={15} />
            </span>
          </button>
        </div>
      </div>

      {/* Soft Sky-Blue PTM & Next Exam Card */}
      <div className="sky-highlight-card">
        <div className={tamClass} style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.8 }}>
            {t.ptmTitle}
          </div>
          <div style={{ fontSize: 15, fontWeight: 800, marginTop: 2 }}>
            {pickText(portalData.ptmInfo.date, lang)}
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>
            {pickText(portalData.ptmInfo.time, lang)}
            {nextExam ? ` · ${nextExam.d}: ${pickText(nextExam.subject, lang)}` : ''}
          </div>
        </div>
        <button
          type="button"
          className={`see-more-pill dark ${tamClass}`}
          style={{ flexShrink: 0 }}
          onClick={() => onNavigate('events')}
        >
          <span>{t.seeMore}</span>
          <span className="arrow-badge" aria-hidden="true">
            <ChevronRight size={14} />
          </span>
        </button>
      </div>

      {(att.lowSubjects.length > 0 || att.nearSubjects.length > 0) && (
        <div className="card">
          <h2 className={tamClass}>⚠️ {t.needs}</h2>

          {att.lowSubjects.map((sub) => {
            const p = calcPct(sub.att[0], sub.att[1]);
            return (
              <button
                key={sub.code}
                type="button"
                className={`note-box bad note-box-btn ${tamClass}`}
                onClick={() => onNavigate('att')}
              >
                {t.alertLow(pickText(sub, lang), p)}
              </button>
            );
          })}

          {att.nearSubjects.map((sub) => {
            const p = calcPct(sub.att[0], sub.att[1]);
            return (
              <button
                key={sub.code}
                type="button"
                className={`note-box warn note-box-btn ${tamClass}`}
                onClick={() => onNavigate('att')}
              >
                {t.alertNear(pickText(sub, lang), p)}
              </button>
            );
          })}
        </div>
      )}

      <div className="card">
        <h2 className={tamClass}>
          <span className="card-title-left">
            <Award size={17} aria-hidden="true" />
            {t.updates}
          </span>
        </h2>
        <div className={`item ${tamClass}`}>{t.upNew}</div>
        <div className={`item ${tamClass}`}>{t.upPtm}</div>
        <div className={`item ${tamClass}`}>{t.upExam}</div>
      </div>

      <div className="card">
        <h2 className={tamClass}>☎️ {t.contacts}</h2>
        {portalData.contacts.map((c) => {
          const telDigits = c.phone.replace(/\s+/g, '');
          const waDigits = c.phone.replace(/\D/g, '');
          const encodedMsg = encodeURIComponent(
            t.waGreeting(
              pickText(st.name, lang),
              st.reg,
              pickText(st.year, lang)
            )
          );
          return (
            <div key={c.phone} className="contact-row">
              <div className="row">
                <div>
                  <div style={{ fontWeight: 700 }} className={tamClass}>
                    {pickText(c.role, lang)}
                  </div>
                  <div className={`muted ${tamClass}`}>
                    {pickText(c.name, lang)} ·{' '}
                    <span className="ph-inline">{c.phone}</span>
                  </div>
                </div>
              </div>
              <div className="contact-actions">
                <a className={`contact-btn call-btn ${tamClass}`} href={`tel:${telDigits}`}>
                  <Phone size={14} aria-hidden="true" />
                  {t.tapCall}
                </a>
                {c.isMobile && (
                  <>
                    <a
                      className={`contact-btn wa-btn ${tamClass}`}
                      href={`https://wa.me/${waDigits}?text=${encodedMsg}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle size={14} aria-hidden="true" />
                      {t.tapWhatsapp}
                    </a>
                    <a
                      className={`contact-btn sms-btn ${tamClass}`}
                      href={`sms:${telDigits}?body=${encodedMsg}`}
                    >
                      <Smartphone size={14} aria-hidden="true" />
                      {t.tapSms}
                    </a>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
