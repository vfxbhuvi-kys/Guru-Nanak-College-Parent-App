import { useState, type FormEvent } from 'react';
import { SAMPLE_ACCOUNTS } from '../data/sampleStudents';
import { TRANSLATIONS, pickText } from '../data/translations';
import { TEACHER_DEMO_CREDENTIALS } from '../services/dataSource';
import type { Lang, UserRole } from '../types';

interface LoginViewProps {
  lang: Lang;
  initialUsername: string;
  onAuthenticateParent: (username: string, password: string) => Promise<string | null>;
  onAuthenticateTeacher: (username: string, password: string) => Promise<boolean>;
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
  const [regInput, setRegInput] = useState(initialUsername || '23UCS017');
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function switchRole(nextRole: UserRole) {
    setRole(nextRole);
    setError('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (role === 'teacher') {
        const ok = await onAuthenticateTeacher(pinInput.trim(), '');
        if (!ok) {
          setError(t.teacherPinWrong);
          return;
        }
        setError('');
        onTeacherSuccess();
      } else {
        const regNo = await onAuthenticateParent(regInput.trim(), '');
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
    <div className={`login anim-stagger ${tamClass}`} style={{ padding: '28px 4px 20px', textAlign: 'center' }}>
      <div className="login-brand" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 24 }}>
        <img
          src="/icon.svg"
          alt="Guru Nanak College logo"
          className="login-emblem"
          style={{ width: 88, height: 88, objectFit: 'contain', marginBottom: 14 }}
        />
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 5px' }}>Guru Nanak College</h1>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          {lang === 'ta' ? 'பெற்றோர் மற்றும் ஆசிரியர் உள்நுழைவு' : 'Parent & Teacher Portal'}
        </p>
      </div>

      <div className="role-switch login-role-switch" role="tablist" aria-label="Choose login type">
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

      <div style={{ textAlign: 'left' }}>
        <h2 style={{ fontSize: 21, fontWeight: 800, margin: '8px 2px 4px' }}>
          {role === 'teacher' ? t.teacherLogin : t.login}
        </h2>
        <p className="muted" style={{ fontSize: 13, margin: '0 2px 14px' }}>
          {role === 'teacher' ? t.teacherLoginSub : t.loginSub}
        </p>

        <div className="card login-form-glass" style={{ marginTop: 0 }}>
          <form onSubmit={handleSubmit}>
            {role === 'parent' ? (
              <>
                <label className="field-label" htmlFor="reg-login" style={{ marginTop: 0 }}>
                  {t.regInputLbl}
                </label>
                <input
                  id="reg-login"
                  value={regInput}
                  onChange={(e) => setRegInput(e.target.value)}
                  placeholder={t.regInputPlaceholder}
                  autoCapitalize="characters"
                />
              </>
            ) : (
              <>
                <label className="field-label" htmlFor="teacher-pin" style={{ marginTop: 0 }}>
                  {t.teacherPinLbl}
                </label>
                <input
                  id="teacher-pin"
                  inputMode="numeric"
                  maxLength={8}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder={TEACHER_DEMO_CREDENTIALS.pin}
                />
              </>
            )}
            <div className="err">{error}</div>
            <button className="btn" type="submit" disabled={submitting} style={{ borderRadius: 12, marginTop: 8 }}>
              {submitting ? (lang === 'ta' ? 'உள்நுழைகிறது…' : 'Signing in…') : t.continueBtn}
            </button>
          </form>
        </div>
      </div>

      {role === 'parent' && (
        <details className="card sample-login-card login-samples-glass" style={{ textAlign: 'left', marginTop: 14 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 800, fontSize: 13 }}>
            {t.sampleAccountsTitle}
          </summary>
          <p className="muted" style={{ fontSize: 12, margin: '8px 0' }}>{t.sampleAccountsHint}</p>
          <div className="sample-account-list">
            {SAMPLE_ACCOUNTS.map((acc) => (
              <div key={acc.reg} className="sample-account-row">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>{pickText(acc.dataset.student.name, lang)}</div>
                  <div className="muted" style={{ fontSize: 11 }}>{acc.reg}</div>
                </div>
                <button type="button" className="sample-preview-btn" onClick={() => onParentSuccess(acc.reg)}>
                  {t.useSample}
                </button>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
