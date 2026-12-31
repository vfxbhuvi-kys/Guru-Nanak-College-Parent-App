import { useEffect, useRef } from 'react';
import { APP_TEXT } from '../../data/appText';
import type { ClassStudent } from '../../services/api';
import type { Lang } from '../../types';

interface Props {
  lang: Lang;
  /** The date and periods being saved, so a wrong one is noticed. */
  when: string;
  absent: ClassStudent[];
  onConfirm: () => void;
  onCancel: () => void;
}

/** Shown on Save: who is about to be recorded absent. */
export function ConfirmAbsent({ lang, when, absent, onConfirm, onCancel }: Props) {
  const t = APP_TEXT[lang];
  const ref = useRef<HTMLDialogElement>(null);

  // A modal dialog traps focus and closes on Escape.
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`confirm ${lang === 'ta' ? 'tam' : ''}`}
      aria-labelledby="confirm-title"
      onClose={onCancel}
    >
      <h2 id="confirm-title">{absent.length ? t.absentCount(absent.length) : t.noneAbsent}</h2>
      <p className="muted">{when}</p>
      {absent.length > 0 && (
        <ul>
          {absent.map((s) => (
            <li key={s.id}>
              {s.roll}. {s.name[lang]}
            </li>
          ))}
        </ul>
      )}
      <div className="confirm-actions">
        <button type="button" className="btn-secondary" onClick={onCancel}>{t.cancel}</button>
        <button type="button" className="btn" onClick={onConfirm}>{t.save}</button>
      </div>
    </dialog>
  );
}
