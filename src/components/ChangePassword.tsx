import { useState, type FormEvent } from 'react';
import { APP_TEXT } from '../data/appText';
import { api, ApiError } from '../services/api';
import type { Lang } from '../types';

export function ChangePassword({ lang, forced, onDone }: { lang: Lang; forced: boolean; onDone: () => void }) {
  const t = APP_TEXT[lang];
  const [oldPassword, setOld] = useState('');
  const [newPassword, setNew] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== again) return setError(t.mismatch);
    setSaving(true);
    setError('');
    try {
      await api.changePassword(oldPassword, newPassword);
      onDone();
    } catch (err) {
      setError((err instanceof ApiError && t.errors[err.code]) || t.noConnection);
    } finally {
      setSaving(false);
    }
  }

  const field = (label: string, value: string, set: (v: string) => void, autoComplete: string) => (
    <label>
      <span className="field-label">{label}</span>
      <input type="password" value={value} autoComplete={autoComplete} required onChange={(e) => set(e.target.value)} />
    </label>
  );

  return (
    <div className="visit">
      <h1 className="page-title">{t.changePassword}</h1>
      {forced && <div className="note-box warn">{t.mustChange}</div>}
      <form className="card" onSubmit={submit}>
        {field(t.oldPassword, oldPassword, setOld, 'current-password')}
        {field(t.newPassword, newPassword, setNew, 'new-password')}
        {field(t.repeatPassword, again, setAgain, 'new-password')}
        <div className="err" role="alert">{error}</div>
        <button type="submit" className="btn" disabled={saving}>{saving ? t.saving : t.save}</button>
      </form>
    </div>
  );
}
