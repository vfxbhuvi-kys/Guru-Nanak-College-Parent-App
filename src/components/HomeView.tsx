import {
  Award,
  CalendarCheck,
  CalendarDays,
  Camera,
  ChevronRight,
  MessageCircle,
  MessageSquare,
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

      {/* First Page: Student Name -> Overall Attendance & Overall CGPA */}
      <div className="card profile-card">
        <div className="sample-banner-tag">
          {t.sampleProfileTag} · {st.reg}
        </div>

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
            <div className={`pname ${tamClass}`}>{pickText(st.name, lang)}</div>
            <div className={`muted ${tamClass}`} style={{ fontSize: 13 }}>
              {pickText(st.dept, lang)}
            </div>
            <div className={`muted ${tamClass}`} style={{ fontSize: 12, marginTop: 2 }}>
              {pickText(st.year, lang)} · {t.roll} {st.roll}
            </div>
          </div>
        </div>

        {/* Directly Below Student Name: Overall Attendance & Overall CGPA */}
        <div className="uber-hero-stats">
          <button
            type="button"
            className="uber-stat-tile"
            onClick={() => onNavigate('att')}
          >
            <div className={`uber-stat-label ${tamClass}`}>{t.overall}</div>
            <div className={`uber-stat-value ${statusTier(att.effectivePct)}`}>
              {att.effectivePct}%
            </div>
            <div className={`uber-stat-sub ${tamClass}`}>
              {att.condonationDays > 0
                ? `+${att.condonationDays} ${t.days} ${t.condo}`
                : `${t.recorded}: ${att.recordedPct}%`}
            </div>
          </button>

          <button
            type="button"
            className="uber-stat-tile"
            onClick={() => onNavigate('marks')}
          >
            <div className={`uber-stat-label ${tamClass}`}>{t.currentCgpa}</div>
            <div className="uber-stat-value good">
              {latestSem?.cgpa.toFixed(2)}
            </div>
            <div className={`uber-stat-sub ${tamClass}`}>
              {activeArrearsCount > 0 ? (
                <span className="low">
                  {activeArrearsCount} {t.activeArrears}
                </span>
              ) : (
                <span className="good">{t.allClear}</span>
              )}
            </div>
          </button>
        </div>

        <div style={{ marginTop: 10 }} className={tamClass}>
          <span className={`chip ${att.withheld ? 'bad' : 'ok'}`}>
            {t.withheld}: {att.withheld ? t.days : t.none}
          </span>
          <span className="chip n">
            {t.recorded}: {att.recordedPct}%
          </span>
        </div>
      </div>

      {/* Below Overall Attendance & CGPA: Touch & Click Icon Hub for All Details */}
      <div className="hub-grid">
        <button
          type="button"
          className={`hub-tile ${tamClass}`}
          onClick={() => onNavigate('marks')}
        >
          <div className="hub-tile-top">
            <span className="hub-icon-circle" aria-hidden="true">
              <Award size={20} />
            </span>
            <ChevronRight size={18} className="muted" aria-hidden="true" />
          </div>
          <div>
            <div className="hub-title">{t.qMarks}</div>
            <div className="hub-sub">{t.tileMarksSub}</div>
          </div>
        </button>

        <button
          type="button"
          className={`hub-tile ${tamClass}`}
          onClick={() => onNavigate('att')}
        >
          <div className="hub-tile-top">
            <span className="hub-icon-circle" aria-hidden="true">
              <CalendarCheck size={20} />
            </span>
            <ChevronRight size={18} className="muted" aria-hidden="true" />
          </div>
          <div>
            <div className="hub-title">{t.qAtt}</div>
            <div className="hub-sub">{t.tileAttSub}</div>
          </div>
        </button>

        <button
          type="button"
          className={`hub-tile ${tamClass}`}
          onClick={() => onNavigate('events')}
        >
          <div className="hub-tile-top">
            <span className="hub-icon-circle" aria-hidden="true">
              <CalendarDays size={20} />
            </span>
            <ChevronRight size={18} className="muted" aria-hidden="true" />
          </div>
          <div>
            <div className="hub-title">{t.qEv}</div>
            <div className="hub-sub">{t.tileEventsSub}</div>
          </div>
        </button>

        <button
          type="button"
          className={`hub-tile ${tamClass}`}
          onClick={() => onNavigate('msg')}
        >
          <div className="hub-tile-top">
            <span className="hub-icon-circle" aria-hidden="true">
              <MessageSquare size={20} />
            </span>
            <ChevronRight size={18} className="muted" aria-hidden="true" />
          </div>
          <div>
            <div className="hub-title">{t.qMsg}</div>
            <div className="hub-sub">{t.tileMsgSub}</div>
          </div>
        </button>
      </div>

      {/* Attendance Warnings (if any) */}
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

      {/* PTM & Next Exam Summary */}
      <div className="card">
        <h2 className={tamClass}>🤝 {t.ptmTitle}</h2>
        <div className={`kv ${tamClass}`} style={{ marginTop: 0 }}>
          <span>{t.ptmDateLabel}</span>
          <b>{pickText(portalData.ptmInfo.date, lang)}</b>
          <span>{t.ptmTimeLabel}</span>
          <b>{pickText(portalData.ptmInfo.time, lang)}</b>
          <span>{t.ptmTeacherLabel}</span>
          <b>{pickText(portalData.ptmInfo.teacher, lang)}</b>
          {nextExam && (
            <>
              <span>{t.exam}</span>
              <b>
                {nextExam.d} · {pickText(nextExam.subject, lang)}
              </b>
            </>
          )}
        </div>
      </div>

      {/* Important Numbers with Call / WhatsApp / SMS */}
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
