import { useState, type FormEvent } from 'react';
import { APP_TEXT } from '../data/appText';
import { DEPTS, PURPOSES, RATINGS, RESULTS, VISIT_TEXT } from '../data/visitText';
import { api, ApiError, type Dept, type Purpose, type Rating, type VisitResult } from '../services/api';
import type { Lang } from '../types';
import { collegeToday } from '../utils/date';

const EMPTY = {
  name: '', department: '', year: '', regNo: '', comment: '', website: '',
  purpose: null as Purpose | null,
  result: null as VisitResult | null,
  /** In the order the visitor picked them: that is their trail. */
  stops: [] as Array<{ dept: Dept; rating: Rating | null }>,
};

export function VisitFeedbackView({ lang }: { lang: Lang }) {
  const t = VISIT_TEXT[lang];
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<'' | 'missing' | 'tooMany' | 'offline'>('');
  const thisYear = Number(collegeToday().slice(0, 4));
  const set = (patch: Partial<typeof EMPTY>) => {
    setForm((f) => ({ ...f, ...patch }));
    setError('');
  };

  const toggleDept = (dept: Dept) =>
    set({
      stops: form.stops.some((s) => s.dept === dept)
        ? form.stops.filter((s) => s.dept !== dept)
        : [...form.stops, { dept, rating: null }],
    });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { name, department, year, purpose, result, stops } = form;
    if (!name.trim() || !department.trim() || !year || !purpose || !result || !stops.length || stops.some((s) => !s.rating)) {
      setError('missing');
      return;
    }
    setSending(true);
    try {
      await api.visitSubmit({
        name, department, purpose, result,
        passedYear: Number(year),
        regNo: form.regNo,
        comment: form.comment,
        website: form.website,
        stops: stops.map((s) => ({ dept: s.dept, rating: s.rating! })),
      });
      setSent(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err instanceof ApiError && err.code === 'too_many' ? 'tooMany' : 'offline');
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className="visit">
        <h1 className="page-title" role="status">{t.thanks}</h1>
        <div className="card visit-pass">
          <h2>{t.pass}</h2>
          <p>
            <b>{form.name}</b>
            <span className="muted">{form.department}, {form.year}</span>
            <span className="muted">{t.purpose[form.purpose!]}. {collegeToday()}</span>
          </p>
          <ul className="pass-stamps">
            {form.stops.map((s) => (
              <li key={s.dept} className={`stamp ${s.rating}`}>
                <b>{t.rating[s.rating!]}</b>
                <small>{t.dept[s.dept]}</small>
              </li>
            ))}
          </ul>
        </div>
        <button type="button" className="btn-secondary" onClick={() => { setForm(EMPTY); setSent(false); }}>
          {t.another}
        </button>
      </div>
    );
  }

  /** One question answered by tapping one of a few chips. */
  const choice = <K extends string>(legend: string, keys: K[], labels: Record<K, string>, value: K | null, pick: (k: K) => void) => (
    <fieldset>
      <legend>{legend}</legend>
      <div className="chips">
        {keys.map((k) => (
          <button key={k} type="button" className="chip-btn" aria-pressed={value === k} onClick={() => pick(k)}>
            {labels[k]}
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <form className="visit" onSubmit={submit} noValidate>
      <h1 className="page-title">{t.title}</h1>
      <p className="muted">{t.intro}</p>

      <div className="card">
        <label>
          <span className="field-label">{t.name}</span>
          <input value={form.name} maxLength={80} autoComplete="name" onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label>
          <span className="field-label">{t.department}</span>
          <input value={form.department} maxLength={60} list="study-depts" onChange={(e) => set({ department: e.target.value })} />
          <datalist id="study-depts">
            {['BCA', 'B.Sc Computer Science', 'B.Com', 'BBA', 'B.A English', 'B.A Economics', 'B.Sc Mathematics'].map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
        </label>
        <div className="field-grid">
          <label>
            <span className="field-label">{t.passedYear}</span>
            <select value={form.year} onChange={(e) => set({ year: e.target.value })}>
              <option value="">{t.chooseYear}</option>
              {Array.from({ length: thisYear - 1969 }, (_, i) => thisYear - i).map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="field-label">{t.regNo} ({t.optional})</span>
            <input value={form.regNo} maxLength={20} onChange={(e) => set({ regNo: e.target.value })} />
          </label>
        </div>
        <input
          className="bot-box" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
          value={form.website} onChange={(e) => set({ website: e.target.value })}
        />
      </div>

      <div className="card">
        {choice(t.purposeQ, PURPOSES, t.purpose, form.purpose, (purpose) => set({ purpose }))}
        <fieldset>
          <legend>{t.deptQ}</legend>
          <div className="chips">
            {DEPTS.map((d) => (
              <button
                key={d} type="button" className="chip-btn"
                aria-pressed={form.stops.some((s) => s.dept === d)} onClick={() => toggleDept(d)}
              >
                {t.dept[d]}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="card">
        <h2>{t.trail}</h2>
        {!form.stops.length && <p className="muted">{t.trailEmpty}</p>}
        <ol className="trail">
          {form.stops.map((s) => (
            <li key={s.dept}>
              <span key={s.rating} className={`stamp ${s.rating ?? 'blank'}`} aria-hidden="true">
                <b>{s.rating ? t.rating[s.rating] : ''}</b>
              </span>
              <fieldset>
                <legend>{t.dept[s.dept]}</legend>
                <div className="faces">
                  {RATINGS.map(([rating, face]) => (
                    <button
                      key={rating} type="button" aria-label={t.rating[rating]} aria-pressed={s.rating === rating}
                      onClick={() => set({ stops: form.stops.map((x) => (x.dept === s.dept ? { ...x, rating } : x)) })}
                    >
                      {face}
                    </button>
                  ))}
                </div>
              </fieldset>
            </li>
          ))}
        </ol>
      </div>

      <div className="card">
        {choice(t.resultQ, RESULTS, t.result, form.result, (result) => set({ result }))}
        <label>
          <span className="field-label">{t.comment} ({t.optional})</span>
          <textarea rows={3} maxLength={1000} value={form.comment} onChange={(e) => set({ comment: e.target.value })} />
        </label>
      </div>

      {error && (
        <div className="note-box bad" role="alert">
          {error === 'missing' ? t.missing : error === 'tooMany' ? t.tooMany : APP_TEXT[lang].noConnection}
        </div>
      )}
      <button type="submit" className="btn" disabled={sending}>{sending ? t.sending : t.send}</button>
    </form>
  );
}
