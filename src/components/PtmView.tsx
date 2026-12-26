import { CalendarDays, Clock3, MapPin, UserRound, Handshake } from 'lucide-react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, ParentPortalDataset } from '../types';
interface PtmViewProps { lang: Lang; portalData: ParentPortalDataset; }
export function PtmView({ lang, portalData }: PtmViewProps) {
  const t = TRANSLATIONS[lang]; const tamClass = lang === 'ta' ? 'tam' : ''; const info = portalData.ptmInfo;
  if (!info) return <div className="anim-stagger ptm-page"><h1 className={tamClass}>{t.ptmTitle}</h1><div className={`card empty ${tamClass}`}>{lang === 'ta' ? 'சந்திப்பு இன்னும் அறிவிக்கப்படவில்லை.' : 'No meeting has been announced yet.'}</div></div>;
  return <div className="anim-stagger ptm-page">
    <div className="ptm-hero"><div className="ptm-icon"><Handshake size={28} /></div><span className="cgpa-eyebrow">{lang === 'ta' ? 'பெற்றோர் இணைப்பு' : 'PARENT CONNECTION'}</span><h1 className={tamClass}>{t.ptmTitle}</h1><p>{lang === 'ta' ? 'உங்கள் குழந்தையின் முன்னேற்றம் குறித்து ஆசிரியருடன் கலந்துரையாடுங்கள்.' : 'Meet the class teacher and discuss your child’s progress.'}</p></div>
    <div className="ptm-date-card"><div className="ptm-date-icon"><CalendarDays size={22} /></div><span>{lang === 'ta' ? 'சந்திப்பு தேதி' : 'MEETING DATE'}</span><strong>{pickText(info.date, lang)}</strong></div>
    <div className="card ptm-details-card"><div className="ptm-detail-row"><span><Clock3 size={17} /> {t.ptmTimeLabel}</span><b>{pickText(info.time, lang)}</b></div><div className="ptm-detail-row"><span><UserRound size={17} /> {lang === 'ta' ? 'விவரம்' : 'Details'}</span><b>{pickText(info.teacher, lang)}</b></div><div className="ptm-detail-row"><span><MapPin size={17} /> {t.ptmVenueLabel}</span><b>{pickText(info.venue, lang)}</b></div></div>
    <div className="ptm-note"><b>{lang === 'ta' ? 'நினைவூட்டல்' : 'A quick reminder'}</b><p>{t.ptmNote}</p></div>
  </div>;
}
