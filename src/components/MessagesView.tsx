import { useState } from 'react';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang, ParentPortalDataset } from '../types';

interface MessagesViewProps {
  lang: Lang;
  portalData: ParentPortalDataset;
}

export function MessagesView({ lang, portalData }: MessagesViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const [expandedContact, setExpandedContact] = useState<string | null>(null);

  return (
    <div className="anim-stagger">
      <h1 className={tamClass} style={{ fontSize: 24, fontWeight: 800, margin: '0 0 12px' }}>
        {t.tileContacts}
      </h1>
      <section className="contact-section" aria-labelledby="contact-details-title">
        <div className="section-heading">
          <h2 id="contact-details-title" className={tamClass}>
            {lang === 'ta' ? 'தொடர்பு விவரங்கள்' : 'Contact details'}
          </h2>
          <p className="muted">
            {lang === 'ta' ? 'கல்லூரியை நேரடியாக தொடர்பு கொள்ளவும்' : 'Tap a contact to reveal the phone number and available actions.'}
          </p>
        </div>
        <div className="card contact-details-card">
          {portalData.contacts.map((c) => {
            const telDigits = c.phone.replace(/\s+/g, '');
            const waDigits = c.phone.replace(/\D/g, '');
            const expanded = expandedContact === c.phone;
            const encodedMsg = encodeURIComponent(t.waGreeting(
              pickText(portalData.student.name, lang),
              portalData.student.reg,
              pickText(portalData.student.year, lang)
            ));
            return (
              <div key={c.phone} className="contact-row">
                <button type="button" className="contact-reveal-btn" aria-expanded={expanded}
                  onClick={() => setExpandedContact((current) => current === c.phone ? null : c.phone)}>
                  <span>
                    <span style={{ display: 'block', fontWeight: 700 }} className={tamClass}>
                      {pickText(c.role, lang)} · {pickText(c.name, lang)}
                    </span>
                    <span className="muted" style={{ fontSize: 12 }}>
                      {expanded ? (lang === 'ta' ? 'தொலைபேசி எண்ணை மறைக்க தட்டவும்' : 'Tap to hide phone number') : (lang === 'ta' ? 'எண்ணைப் பார்க்க தட்டவும்' : 'Tap to view phone number')}
                    </span>
                  </span>
                  <span className="contact-reveal-icon" aria-hidden="true">{expanded ? '−' : '+'}</span>
                </button>
                {expanded && <>
                  <div className="ph-inline" style={{ fontSize: 15, marginTop: 10 }}>{c.phone}</div>
                  <div className="contact-actions">
                    <a className={\`contact-btn call-btn \${tamClass}\`} href={\`tel:\${telDigits}\`}>{lang === 'ta' ? 'அழை' : 'Call'}</a>
                    {c.isMobile && <>
                      <a className={\`contact-btn wa-btn \${tamClass}\`} href={\`https://wa.me/\${waDigits}?text=\${encodedMsg}\`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                      <a className={\`contact-btn sms-btn \${tamClass}\`} href={\`sms:\${telDigits}?body=\${encodedMsg}\`}>SMS</a>
                    </>}
                  </div>
                </>}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
