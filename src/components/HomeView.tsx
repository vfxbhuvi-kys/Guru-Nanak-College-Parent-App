import {
  Award,
  CalendarCheck,
  CalendarDays,
  Camera,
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

      {/* Simple, Clear Student Card */}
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
            <div className={`pname ${tamClass}`}>{pickText(st.name, lang)}</div>
            <div className={`muted ${tamClass}`}>{pickText(st.year, lang)}</div>
          </div>
        </div>

        <div className={`kv ${tamClass}`}>
          <span>{t.dept}</span>
          <b>{pickText(st.dept, lang)}</b>
          <span>{t.roll}</span>
          <b>{st.roll}</b>
          <span>{t.reg}</span>
          <b>{st.reg}</b>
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

        <div className="kpi-strip">
          <button
            type="button"
            className="kpi-box"
            style={{ cursor: 'pointer' }}
            onClick={() => onNavigate('marks')}
          >
            <div className="kpi-val good">{latestSem?.cgpa.toFixed(2)}</div>
            <div className={`kpi-lbl ${tamClass}`}>{t.currentCgpa}</div>
          </button>
          <button
            type="button"
            className="kpi-box"
            style={{ cursor: 'pointer' }}
            onClick={() => onNavigate('att')}
          >
            <div className={`kpi-val ${statusTier(att.effectivePct)}`}>
              {att.effectivePct}%
            </div>
            <div className={`kpi-lbl ${tamClass}`}>{t.att}</div>
          </button>
          <button
            type="button"
            className="kpi-box"
            style={{ cursor: 'pointer' }}
            onClick={() => onNavigate('marks')}
          >
            <div className={`kpi-val ${activeArrearsCount > 0 ? 'low' : 'good'}`}>
              {activeArrearsCount}
            </div>
            <div className={`kpi-lbl ${tamClass}`}>{t.activeArrears}</div>
          </button>
        </div>
      </div>

      {/* Clear Plain-Language Alerts */}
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

      {/* Simple 2x2 Big Parent Buttons */}
      <h2
        className={tamClass}
        style={{ fontSize: 16, margin: '4px 2px 10px', fontWeight: 800 }}
      >
        {t.quick}
      </h2>
      <div className="actions">
        <button
          type="button"
          className={`act ${tamClass}`}
          onClick={() => onNavigate('marks')}
        >
          <span className="act-icon" aria-hidden="true">
            <Award size={20} />
          </span>
          {t.qMarks}
        </button>
        <button
          type="button"
          className={`act ${tamClass}`}
          onClick={() => onNavigate('att')}
        >
          <span className="act-icon" aria-hidden="true">
            <CalendarCheck size={20} />
          </span>
          {t.qAtt}
        </button>
        <button
          type="button"
          className={`act ${tamClass}`}
          onClick={() => onNavigate('events')}
        >
          <span className="act-icon" aria-hidden="true">
            <CalendarDays size={20} />
          </span>
          {t.qEv}
        </button>
        <button
          type="button"
          className={`act ${tamClass}`}
          onClick={() => onNavigate('msg')}
        >
          <span className="act-icon" aria-hidden="true">
            <MessageSquare size={20} />
          </span>
          {t.qMsg}
        </button>
      </div>

      {/* Simple PTM & Next Exam Card */}
      <div className="card" style={{ background: 'var(--gold-soft)' }}>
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

      {/* Latest Updates */}
      <div className="card">
        <h2 className={tamClass}>📢 {t.updates}</h2>
        <div className={`item ${tamClass}`}>{t.upNew}</div>
        <div className={`item ${tamClass}`}>{t.upPtm}</div>
        <div className={`item ${tamClass}`}>{t.upExam}</div>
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
