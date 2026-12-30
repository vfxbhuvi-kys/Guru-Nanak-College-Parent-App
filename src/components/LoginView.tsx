import { Download, Share } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { APP_TEXT } from '../data/appText';
import { api, ApiError, setAuthToken } from '../services/api';
import type { Lang } from '../types';
import type { Session } from '../utils/storage';

interface LoginViewProps {
  lang: Lang;
  canInstall: boolean;
  isIosHint: boolean;
  onInstall: () => void;
  onSignedIn: (session: Session) => void;
}

export function LoginView({ lang, canInstall, isIosHint, onInstall, onSignedIn }: LoginViewProps) {
  const t = APP_TEXT[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const session = await api.login(username.trim(), password);
      // The HOD signs in under Teacher.
      if ((session.user.role === 'hod' ? 'teacher' : session.user.role) !== role) {
        setAuthToken(session.token);
        api.logout().catch(() => undefined);
        setAuthToken('');
        setError(t.wrongRole(t[role]));
        return;
      }
      onSignedIn(session);
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      setError(status === 401 ? t.wrongLogin : status === 429 ? t.locked : t.noConnection);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={`login anim-stagger ${tamClass}`} style={{ padding: '28px 4px 20px', textAlign: 'center' }}>
      <div className="login-brand" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 24 }}>
        <img
          src="/logo-192.png"
          alt="Guru Nanak College logo"
          className="login-emblem"
          style={{ width: 88, height: 88, objectFit: 'contain', marginBottom: 14 }}
        />
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 5px' }}>Guru Nanak College</h1>
      </div>

      <div className="role-switch login-role-switch" role="tablist">
        {(['student', 'teacher'] as const).map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={role === r}
            className={role === r ? 'on' : ''}
            onClick={() => {
              setRole(r);
              setError('');
            }}
          >
            {t[r]}
          </button>
        ))}
      </div>

      <div style={{ textAlign: 'left' }}>
        <h2 style={{ fontSize: 21, fontWeight: 800, margin: '8px 2px 14px' }}>{t.loginTitle}</h2>
        <div className="card login-form-glass" style={{ marginTop: 0 }}>
          <form onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="login-user" style={{ marginTop: 0 }}>
              {role === 'student' ? t.studentUsername : t.username}
            </label>
            <input
              id="login-user"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
            />
            <label className="field-label" htmlFor="login-pass">{t.password}</label>
            <input
              id="login-pass"
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <label className="check-row">
              <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
              {t.showPassword}
            </label>
            <div className="err" role="alert">{error}</div>
            <button className="btn" type="submit" disabled={submitting} style={{ borderRadius: 12, marginTop: 8 }}>
              {submitting ? t.signingIn : t.signIn}
            </button>
          </form>
        </div>
      </div>

      {canInstall && (
        <button type="button" className="pwa-install-btn" onClick={onInstall}>
          <Download size={16} aria-hidden="true" />
          {t.installApp}
        </button>
      )}

      {isIosHint && (
        <div className="pwa-ios-hint pwa-ios-card" role="note">
          <Share size={15} aria-hidden="true" />
          <span>{t.installIosHint}</span>
        </div>
      )}
    </div>
  );
}
