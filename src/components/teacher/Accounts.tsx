import { useEffect, useState, type FormEvent } from 'react';
import { APP_TEXT } from '../../data/appText';
import { api, ApiError, type Account, type ClassRef } from '../../services/api';
import type { Lang } from '../../types';

const CLASSES: ClassRef[] = [1, 2, 3].flatMap((year) => ['A', 'B', 'C'].map((section) => ({ year, section })));
const key = (c: ClassRef) => `${c.year}${c.section}`;
const EMPTY = { name: '', username: '', password: '', classes: [] as ClassRef[] };

/** The HOD's page: add teachers, give them classes, reset forgotten passwords. */
export function Accounts({ lang, onNotify }: { lang: Lang; onNotify: (msg: string) => void }) {
  const t = APP_TEXT[lang];
  const [query, setQuery] = useState('');
  const [list, setList] = useState<Account[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [resetting, setResetting] = useState<number | null>(null);
  const [temp, setTemp] = useState('');

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    api
      .accountList(query)
      .then((res) => !cancelled && setList(res.accounts))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [query, version]);

  async function act(run: () => Promise<unknown>, done: () => void) {
    try {
      await run();
      done();
      onNotify(t.saved);
      setVersion((v) => v + 1);
    } catch (err) {
      onNotify((err instanceof ApiError && t.errors[err.code]) || t.noConnection);
    }
  }

  const classChips = (chosen: ClassRef[], pick: (next: ClassRef[]) => void) => (
    <div className="chips" role="group" aria-label={t.classes}>
      {CLASSES.map((c) => {
        const on = chosen.some((x) => key(x) === key(c));
        return (
          <button
            key={key(c)} type="button" className="chip-btn" aria-pressed={on}
            onClick={() => pick(on ? chosen.filter((x) => key(x) !== key(c)) : [...chosen, c])}
          >
            {key(c)}
          </button>
        );
      })}
    </div>
  );

  function add(e: FormEvent) {
    e.preventDefault();
    act(() => api.teacherAdd(form), () => setForm(EMPTY));
  }

  return (
    <div className="visit">
      <h1 className="page-title">{t.accounts}</h1>
      <form className="card" onSubmit={add}>
        <h2>{t.addTeacher}</h2>
        {(['name', 'username', 'password'] as const).map((f) => (
          <label key={f}>
            <span className="field-label">{f === 'name' ? t.name : f === 'username' ? t.username : t.tempPassword}</span>
            <input
              value={form[f]} required autoComplete="off" autoCapitalize={f === 'name' ? 'words' : 'none'}
              onChange={(e) => setForm({ ...form, [f]: e.target.value })}
            />
          </label>
        ))}
        {classChips(form.classes, (classes) => setForm({ ...form, classes }))}
        <button type="submit" className="btn">{t.add}</button>
      </form>

      <label>
        <span className="field-label">{t.findAccount}</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>

      {failed ? (
        <div className="note-box bad">{t.noConnection}</div>
      ) : !list ? (
        <div className="empty">{t.loading}</div>
      ) : (
        list.map((a) => (
          <div key={a.id} className="card">
            <div>
              <b>{a.name}</b>
              <div className="muted">
                {t[a.role]} · {a.username}
                {a.year && ` · ${a.year}${a.section}`}
              </div>
            </div>
            {a.role === 'teacher' &&
              classChips(a.classes, (classes) => act(() => api.teacherClasses(a.id, classes), () => undefined))}
            {a.role === 'hod' ? null : resetting === a.id ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  act(() => api.resetPassword(a.id, temp), () => setResetting(null));
                }}
              >
                <label>
                  <span className="field-label">{t.tempPassword}</span>
                  <input value={temp} autoComplete="off" autoFocus required onChange={(e) => setTemp(e.target.value)} />
                </label>
                <button type="submit" className="btn">{t.save}</button>
              </form>
            ) : (
              <button type="button" className="btn-secondary" onClick={() => { setResetting(a.id); setTemp(''); }}>
                {t.resetPassword}
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
}
