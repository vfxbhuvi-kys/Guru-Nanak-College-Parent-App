import { useState, type FormEvent } from 'react';
import { TRANSLATIONS } from '../data/translations';
import type { AuthStep, Lang } from '../types';

interface LoginViewProps {
  lang: Lang;
  initialPhone: string;
  onVerifyRegister: (regNo: string, phone: string) => Promise<boolean>;
  onSuccess: (phone: string, regNo: string) => void;
}

export function LoginView({
  lang,
  initialPhone,
  onVerifyRegister,
  onSuccess,
}: LoginViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  const [step, setStep] = useState<AuthStep>('phone');
  const [phone, setPhone] = useState(initialPhone);
  const [otp, setOtp] = useState('');
  const [reg, setReg] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const stepNum = step === 'phone' ? 1 : step === 'otp' ? 2 : 3;
  const stepLabel = [t.step1, t.step2, t.step3][stepNum - 1];

  function handlePhoneSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = phone.trim();
    if (cleaned.length < 8) {
      setError(t.wrongPhone);
      return;
    }
    setError('');
    setStep('otp');
  }

  function handleOtpSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{4}$/.test(otp.trim())) {
      setError(t.wrongOtp);
      return;
    }
    setError('');
    setStep('reg');
  }

  async function handleRegSubmit(e: FormEvent) {
    e.preventDefault();
    const normalizedReg = reg.trim().toUpperCase();
    if (!normalizedReg) {
      setError(t.wrongReg);
      return;
    }
    setSubmitting(true);
    try {
      const ok = await onVerifyRegister(normalizedReg, phone.trim());
      if (!ok) {
        setError(t.wrongReg);
        return;
      }
      setError('');
      onSuccess(phone.trim(), normalizedReg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={`login ${tamClass}`}>
      <div className="big-logo">GN</div>
      <h1>{t.login}</h1>
      <div className="muted">{t.loginSub}</div>

      <div className="card">
        <div className="steps" aria-hidden="true">
          {[1, 2, 3].map((i) => (
            <span key={i} className={i <= stepNum ? 'on' : ''} />
          ))}
        </div>
        <div className="muted" style={{ marginBottom: 4 }}>
          {stepLabel}
        </div>

        {step === 'phone' && (
          <form onSubmit={handlePhoneSubmit}>
            <label className="field-label" htmlFor="phone">
              {t.phoneLbl}
            </label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXX01"
            />
            <div className="err">{error}</div>
            <div style={{ marginTop: 8 }}>
              <button className="btn" type="submit">
                {t.sendOtp}
              </button>
            </div>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleOtpSubmit}>
            <label className="field-label" htmlFor="otp">
              {t.otpLbl}
            </label>
            <input
              id="otp"
              inputMode="numeric"
              maxLength={4}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="1234"
              autoFocus
            />
            <div className="help">{t.otpHelp}</div>
            <div className="err">{error}</div>
            <div className="btn-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setError('');
                  setStep('phone');
                }}
              >
                {t.back}
              </button>
              <button className="btn" type="submit">
                {t.verify}
              </button>
            </div>
          </form>
        )}

        {step === 'reg' && (
          <form onSubmit={handleRegSubmit}>
            <label className="field-label" htmlFor="reg">
              {t.regLbl}
            </label>
            <input
              id="reg"
              value={reg}
              onChange={(e) => setReg(e.target.value)}
              placeholder="23UCS017"
              autoCapitalize="characters"
              autoFocus
            />
            <div className="help">{t.regHelp}</div>
            <div className="err">{error}</div>
            <div className="btn-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setError('');
                  setStep('otp');
                }}
              >
                {t.back}
              </button>
              <button className="btn" type="submit" disabled={submitting}>
                {t.verify}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
