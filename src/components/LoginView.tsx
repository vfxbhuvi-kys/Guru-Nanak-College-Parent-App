import { Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { SAMPLE_ACCOUNTS } from '../data/sampleStudents';
import { TRANSLATIONS, pickText } from '../data/translations';
import { TEACHER_DEMO_CREDENTIALS } from '../services/dataSource';
import type { Lang, UserRole } from '../types';

interface LoginViewProps {
  lang: Lang;
  initialUsername: string;
  onAuthenticateParent: (
    username: string,
    password: string
  ) => Promise<string | null>;
  onAuthenticateTeacher: (
    username: string,
    password: string
  ) => Promise<boolean>;
  onParentSuccess: (regNo: string) => void;
  onTeacherSuccess: () => void;
}

export function LoginView({
  lang,
  initialUsername,
  onAuthenticateParent,
  onAuthenticateTeacher,
  onParentSuccess,
  onTeacherSuccess,
}: LoginViewProps) {
  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

  const [role, setRole] = useState<UserRole>('parent');
  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function switchRole(nextRole: UserRole) {
    setRole(nextRole);
    setError('');
    if (nextRole === 'teacher') {
      setUsername(TEACHER_DEMO_CREDENTIALS.username);
      setPassword('');
    } else {
      setUsername(initialUsername);
      setPassword('');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError(t.wrongCredentials);
      return;
    }
    setSubmitting(true);
    try {
      if (role === 'teacher') {
        const ok = await onAuthenticateTeacher(username.trim(), password);
        if (!ok) {
          setError(t.wrongCredentials);
          return;
        }
        setError('');
        onTeacherSuccess();
      } else {
        const regNo = await onAuthenticateParent(username.trim(), password);
        if (!regNo) {
          setError(t.wrongCredentials);
          return;
        }
        setError('');
        onParentSuccess(regNo);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={`login anim-stagger ${tamClass}`}>
      <div className="big-logo">GN</div>
      <h1>{role === 'teacher' ? t.teacherLogin : t.login}</h1>
      <div className="muted">
        {role === 'teacher' ? t.teacherLoginSub : t.loginSub}
      </div>

      <div className="card">
        <div className="role-switch" role="tablist" aria-label="Account type">
          <button
            type="button"
            role="tab"
            aria-selected={role === 'parent'}
            className={role === 'parent' ? 'on' : ''}
            onClick={() => switchRole('parent')}
          >
            {t.parentRole}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={role === 'teacher'}
            className={role === 'teacher' ? 'on' : ''}
            onClick={() => switchRole('teacher')}
          >
            {t.teacherRole}
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="username">
            {role === 'teacher' ? 'Username' : t.usernameLbl}
          </label>
          <input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={
              role === 'teacher'
                ? TEACHER_DEMO_CREDENTIALS.username
                : t.usernamePlaceholder
            }
            autoCapitalize={role === 'teacher' ? 'none' : 'characters'}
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

          {role === 'teacher' && <div className="help">{t.teacherHint}</div>}

          <div className="err">{error}</div>
          <div style={{ marginTop: 8 }}>
            <button className="btn" type="submit" disabled={submitting}>
              {t.signInBtn}
            </button>
          </div>

          {role === 'teacher' && (
            <div style={{ marginTop: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%' }}
                onClick={onTeacherSuccess}
              >
                {t.openTeacherAdmin}
              </button>
            </div>
          )}
        </form>
      </div>

      <div className="card sample-login-card">
        <div className="sample-banner-tag">{t.sampleProfileTag}</div>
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
                onClick={() => onParentSuccess(acc.reg)}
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
