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
    <div className={`login anim-stagger ${tamClass}`} style={{ textAlign: 'left', padding: '8px 2px' }}>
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

      <h1 style={{ fontSize: 26, fontWeight: 800, margin: '10px 0 4px' }}>
        {role === 'teacher' ? t.teacherLogin : t.login}
      </h1>
      <div className="muted" style={{ marginBottom: 16 }}>
        {role === 'teacher' ? t.teacherLoginSub : t.loginSub}
      </div>

      <div className="card" style={{ marginTop: 0 }}>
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
                autoFocus
              />
            </>
          )}

          <div className="err">{error}</div>
          <div style={{ marginTop: 6 }}>
            <button
              className="btn"
              type="submit"
              disabled={submitting}
              style={{ borderRadius: 999 }}
            >
              {t.continueBtn}
            </button>
          </div>
        </form>
      </div>

      {role === 'parent' && (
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
                    <span className="sample-reg-pill">{acc.reg}</span>
                  </div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                    {pickText(acc.perspective, lang)}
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
      )}
    </div>
  );
}
