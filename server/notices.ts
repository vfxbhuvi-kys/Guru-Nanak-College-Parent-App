/** Who hears about what, and the words they get. */
import type { Db } from './db.js';
import { notify, type Push } from './push.js';

const shortDay = (day: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`)
  );

/** `periods` holds, for each student, the periods that have just become absent. */
export async function notifyAbsent(
  db: Db,
  push: Push | undefined,
  day: string,
  periods: Map<number, number[]>,
  now: Date
) {
  if (!push || periods.size === 0) return;
  const ids = [...periods.keys()];
  const names = (await db.query('SELECT id, name_en, name_ta FROM users WHERE id = ANY($1)', [ids])).rows;
  await notify(db, push, ids, (lang, id) => {
    const user = names.find((n) => n.id === id);
    const missed = periods.get(id)!;
    const whole = missed.length === 5;
    const list = [...missed].sort().map((p) => `P${p}`).join(', ');
    return {
      open: 'att',
      tag: `absent-${day}`,
      ...(lang === 'ta'
        ? {
            title: 'விடுப்பு பதிவு',
            body: `${user.name_ta}: ${shortDay(day, 'ta-IN')} அன்று விடுப்பு பதிவாகியுள்ளது (${whole ? 'முழு நாள்' : list}).`,
          }
        : {
            title: 'Marked absent',
            body: `${user.name_en} was marked absent on ${shortDay(day, 'en-GB')} (${whole ? 'whole day' : list}).`,
          }),
    };
  }, now);
}

/**
 * A teacher's message goes to the student. A parent's goes to the class's teacher,
 * or to all staff while the class has none. The message itself is left out, since
 * a notification can be read on a locked phone.
 */
export async function notifyFeedback(db: Db, push: Push | undefined, author: any, student: any, now: Date) {
  if (!push) return;
  if (author.role !== 'student') {
    await notify(db, push, [student.id], (lang) => ({
      open: 'feedback',
      tag: 'feedback',
      ...(lang === 'ta'
        ? { title: 'புதிய கருத்து', body: `${author.name_ta} ஒரு செய்தி அனுப்பியுள்ளார். படிக்க செயலியைத் திறக்கவும்.` }
        : { title: 'New feedback', body: `${author.name_en} sent a message. Open the app to read it.` }),
    }), now);
    return;
  }
  let staff = (
    await db.query('SELECT teacher_id AS id FROM teacher_classes WHERE class_year = $1 AND section = $2', [
      student.class_year,
      student.section,
    ])
  ).rows;
  if (staff.length === 0) {
    staff = (await db.query(`SELECT id FROM users WHERE role IN ('teacher', 'hod')`)).rows;
  }
  const cls = `BCA ${student.class_year}${student.section}`;
  await notify(db, push, staff.map((s) => s.id), (lang) => ({
    open: 'feedback',
    tag: `feedback-${student.id}`,
    ...(lang === 'ta'
      ? { title: 'பெற்றோரிடமிருந்து செய்தி', body: `${student.name_ta} (${cls}). பதிலளிக்க கருத்துப் பகுதியைத் திறக்கவும்.` }
      : { title: 'New message from a parent', body: `${student.name_en} (${cls}). Open Feedback to reply.` }),
  }), now);
}
