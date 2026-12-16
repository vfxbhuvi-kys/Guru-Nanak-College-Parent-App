import { Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { SAMPLE_ACCOUNTS } from '../data/sampleStudents';
import { TRANSLATIONS, pickText } from '../data/translations';
import type { Lang } from '../types';

interface LoginViewProps {
  lang: Lang;
  initialUsername: string;
  onAuthenticate: (username: string, password: string) => Promise<string | null>;
  onSuccess: (regNo: string) => void;
}

export function LoginView({
  lang,
  initialUsername,
  onAuthenticate,
  onSuccess,
}: LoginViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError(t.wrongCredentials);
      return;
    }
    setSubmitting(true);
    try {
      const regNo = await onAuthenticate(username.trim(), password);
      if (!regNo) {
        setError(t.wrongCredentials);
        return;
      }
      setError('');
      onSuccess(regNo);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={`login anim-stagger ${tamClass}`}>
      <div className="big-logo">GN</div>
      <h1>{t.login}</h1>
      <div className="muted">{t.loginSub}</div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="username">
            {t.usernameLbl}
          </label>
          <input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={t.usernamePlaceholder}
            autoCapitalize="characters"
            autoComplete="username"
          />

          <label className="field-label" htmlFor="password">
            {t.passwordLbl}
          </label>
          <div className="password-field-wrap">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.passwordPlaceholder}
              autoComplete="current-password"
              style={{ paddingRight: 44 }}
            />
            <button
              type="button"
              className="password-eye-btn"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="err">{error}</div>
          <div style={{ marginTop: 8 }}>
            <button className="btn" type="submit" disabled={submitting}>
              {t.signInBtn}
            </button>
          </div>
        </form>
      </div>

      <div className="card sample-login-card">
        <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 4 }}>
          {t.sampleAccountsTitle}
        </div>
        <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>
          {t.sampleAccountsHint}
        </div>

        <div className="sample-account-list">
          {SAMPLE_ACCOUNTS.map((acc) => (
            <div key={acc.reg} className="sample-account-row">
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>
                  {pickText(acc.dataset.student.name, lang)}{' '}
                  <span className="sample-reg-pill">{acc.username}</span>
                </div>
                <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                  {pickText(acc.perspective, lang)}
                </div>
                <div className="muted" style={{ fontSize: 11, marginTop: 1 }}>
                  Username: <b>{acc.username}</b> · Password: <b>{acc.password}</b>
                </div>
              </div>
              <button
                type="button"
                className="sample-preview-btn"
                onClick={() => onSuccess(acc.reg)}
              >
                {t.useSample}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
