import { ChevronRight } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { APP_TEXT } from '../../data/appText';
import { api, ApiError, type Account, type ClassRef } from '../../services/api';
import type { Lang } from '../../types';
import { back, go } from '../../utils/router';

const CLASSES: ClassRef[] = [1, 2, 3].flatMap((year) => ['A', 'B', 'C'].map((section) => ({ year, section })));
const key = (c: ClassRef) => `${c.year}${c.section}`;
const EMPTY = { name: '', username: '', password: '', classes: [] as ClassRef[] };

interface Props {
  lang: Lang;
  /** A menu, the add-teacher form, the account list, or one account. */
  page: 'menu' | 'add' | 'list' | 'one';
  /** The username of the account on the `one` page. */
  username?: string;
  onNotify: (msg: string) => void;
}

/** The HOD's pages: add teachers, give them classes, reset forgotten passwords. */
export function Accounts({ lang, page, username, onNotify }: Props) {
  const t = APP_TEXT[lang];
  // Kept while moving between the list and one account, so that account is still in it.
  const [query, setQuery] = useState('');
  const [list, setList] = useState<Account[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [resetting, setResetting] = useState(false);
  const [temp, setTemp] = useState('');

  const search = page === 'one' ? username ?? '' : query;

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    api
      // The server lists 50 at most, so one account is looked up by name.
      .accountList(search)
      .then((res) => !cancelled && setList(res.accounts))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [search, version]);

  useEffect(() => setResetting(false), [username]);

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
    act(() => api.teacherAdd(form), back);
  }

  if (page === 'menu') {
    return (
      <>
        <h1 className="page-title">{t.accounts}</h1>
        {([['accounts/add', t.addTeacher], ['accounts/list', t.findAccount]] as const).map(([path, label]) => (
          <button key={path} type="button" className="card pick-row" onClick={() => go(path)}>
            {label}
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        ))}
      </>
    );
  }

  if (page === 'add') {
    return (
      <div className="visit">
        <h1 className="page-title">{t.addTeacher}</h1>
        <form className="card" onSubmit={add}>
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
      </div>
    );
  }

  const subtitle = (a: Account) => `${t[a.role]} · ${a.username}${a.year ? ` · ${a.year}${a.section}` : ''}`;
  const one = list?.find((a) => a.username === username);

  return (
    <div className="visit">
      <h1 className="page-title">{page === 'one' && one ? one.name : t.accounts}</h1>
      {page === 'list' && (
        <label>
          <span className="field-label">{t.findAccount}</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      )}

      {failed ? (
        <div className="note-box bad">{t.noConnection}</div>
      ) : !list ? (
        <div className="empty">{t.loading}</div>
      ) : page === 'list' ? (
        list.map((a) => (
          <button key={a.id} type="button" className="card pick-row" onClick={() => go(`accounts/list/${encodeURIComponent(a.username)}`)}>
            <span>
              {a.name}
              <small className="muted">{subtitle(a)}</small>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        ))
      ) : one ? (
        <div className="card">
          <div className="muted">{subtitle(one)}</div>
          {one.role === 'teacher' &&
            classChips(one.classes, (classes) => act(() => api.teacherClasses(one.id, classes), () => undefined))}
          {one.role === 'hod' ? null : resetting ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act(() => api.resetPassword(one.id, temp), () => setResetting(false));
              }}
            >
              <label>
                <span className="field-label">{t.tempPassword}</span>
                <input value={temp} autoComplete="off" autoFocus required onChange={(e) => setTemp(e.target.value)} />
              </label>
              <button type="submit" className="btn">{t.save}</button>
            </form>
          ) : (
            <button type="button" className="btn-secondary" onClick={() => { setResetting(true); setTemp(''); }}>
              {t.resetPassword}
            </button>
          )}
        </div>
      ) : (
        <div className="empty">{t.nothingYet}</div>
      )}
    </div>
  );
}
