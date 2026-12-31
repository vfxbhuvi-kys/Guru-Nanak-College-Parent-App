import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import pg from 'pg';
import { importStudents, parseStudents } from '../db/import-students.js';
import { seedStatements } from '../db/seed.js';
import { hashPassword } from '../server/auth.js';
import { handle } from '../server/handler.js';

const db = new pg.Pool({
  connectionString: process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:5433/gnc_test',
});
const NOW = new Date('2026-12-24T06:00:00Z'); // Thu 24 Dec, IST
const call = (action: string, body: unknown = {}, token = '') => handle(db, action, body, token, NOW);
const login = (username: string, password: string) => call('login', { username, password });
let teacher = '';
let student = '';

before(async () => {
  await db.query('DROP TABLE IF EXISTS push_subscriptions, teacher_classes, visit_feedback, notices, exams, alerts, arrears, feedback, marks, attendance, subjects, sessions, users CASCADE');
  await db.query(readFileSync('db/schema.sql', 'utf8'));
  for (const sql of seedStatements(hashPassword('teach-pass'), hashPassword('stud-pass'), hashPassword('1234'))) await db.query(sql);
  teacher = (await login('teacher', 'teach-pass')).body.token;
  student = (await login('26bca001', 'stud-pass')).body.token;
});
after(() => db.end());

test('login needs the right password and reports the role', async () => {
  assert.equal((await login('teacher', 'nope')).status, 401);
  assert.equal((await login('26BCA001', '')).status, 401);
  assert.equal((await login('nobody', 'stud-pass')).status, 401);
  assert.equal((await login('26BCA002', 'stud-pass')).body.user.role, 'student');
});

test('ten wrong passwords lock the account', async () => {
  for (let i = 0; i < 10; i++) assert.equal((await login('26BCA010', 'bad')).status, 401);
  assert.equal((await login('26BCA010', 'stud-pass')).status, 429);
  const later = await handle(db, 'login', { username: '26BCA010', password: 'stud-pass' }, '', new Date(NOW.getTime() + 16 * 60_000));
  assert.equal(later.status, 200);
});

test('students and strangers cannot use teacher actions', async () => {
  for (const action of ['classList', 'saveAttendance', 'studentMarks', 'saveMarks']) {
    assert.equal((await call(action, {}, student)).status, 403, action);
    assert.equal((await call(action, {}, 'junk')).status, 401, action);
  }
  assert.equal((await call('portal', {}, teacher)).status, 403);
});

const classList = async (year: number, section: string, date = '2026-12-24') =>
  (await call('classList', { year, section, date }, teacher)).body;

test('every year and section has its own students', async () => {
  const seen = new Set<string>();
  for (const year of [1, 2, 3]) {
    for (const section of ['A', 'B', 'C']) {
      const { students } = await classList(year, section);
      assert.equal(students.length, 6);
      students.forEach((s: { reg: string }) => seen.add(s.reg));
    }
  }
  assert.equal(seen.size, 54);
});

test('saved attendance reaches that student only', async () => {
  const [first, second] = (await classList(1, 'A')).students;
  const res = await call('saveAttendance', {
    year: 1, section: 'A', date: '2026-12-23', periods: [1, 2],
    entries: [{ studentId: first.id, present: false }, { studentId: second.id, present: true }],
  }, teacher);
  assert.equal(res.status, 200);

  const mine = (await call('portal', {}, student)).body;
  assert.deepEqual(mine.student.reg, '26BCA001');
  assert.deepEqual(mine.marked['2026-12-23'], [1, 2]);
  assert.deepEqual(mine.absentPeriods['2026-12-23'], [1, 2]);
  assert.deepEqual(mine.absent['2026-12'], [23]);
  assert.deepEqual(mine.subjects.map((s: { att: number[] }) => s.att), [[0, 1], [0, 1], [0, 0], [0, 0], [0, 0]]);

  const reloaded = (await classList(1, 'A', '2026-12-23')).students;
  assert.deepEqual(reloaded[0].periods, { 1: false, 2: false });
  assert.deepEqual(reloaded[2].periods, {});
});

test('bad attendance is refused and nothing is written', async () => {
  const outsider = (await classList(2, 'B')).students[0];
  const insider = (await classList(1, 'B')).students[0];
  const good = { year: 1, section: 'B', date: '2026-12-22', periods: [1], entries: [{ studentId: insider.id, present: true }] };
  for (const bad of [
    { date: '2026-12-26' }, // future
    { date: '2026-12-20' }, // Sunday
    { date: '2026-02-30' },
    { periods: [6] },
    { periods: [] },
    { entries: [{ studentId: outsider.id, present: true }] },
    { entries: [{ studentId: insider.id, present: 'yes' }] },
    { entries: [good.entries[0], good.entries[0]] },
  ]) {
    assert.equal((await call('saveAttendance', { ...good, ...bad }, teacher)).status, 400, JSON.stringify(bad));
  }
  assert.deepEqual((await classList(1, 'B', '2026-12-22')).students[0].periods, {});
});

test('unrecorded marks are reported as missing, not zero', async () => {
  const mine = (await call('portal', {}, student)).body;
  assert.deepEqual(mine.subjects[0].missing, ['in', 'mo', 'un', 'sem']);
  assert.equal(mine.subjects[0].grade, '-');
  assert.deepEqual(mine.semesters, []);
  assert.equal(mine.classAvg.in, null);
});

test('saved marks reach the student; out of range is refused', async () => {
  const id = (await classList(1, 'A')).students[0].id;
  const { subjects } = (await call('studentMarks', { studentId: id }, teacher)).body;
  const marks = subjects.map((s: { code: string }) => ({ code: s.code, in: 40, mo: 80, un: 45, sem: 90 }));
  for (const bad of [{ in: 51 }, { mo: -1 }, { sem: 1.5 }, { un: 'x' }, { code: 'BCA301' }]) {
    const res = await call('saveMarks', { studentId: id, marks: [{ ...marks[0], ...bad }] }, teacher);
    assert.equal(res.status, 400, JSON.stringify(bad));
  }
  assert.equal((await call('saveMarks', { studentId: id, marks }, teacher)).status, 200);

  const mine = (await call('portal', {}, student)).body;
  assert.deepEqual(mine.subjects[0].in, [40, 50]);
  assert.deepEqual(mine.subjects[0].missing, []);
  assert.equal(mine.subjects[0].grade, 'O');
  assert.equal(mine.semesters[0].sgpa, 9);
  assert.equal(mine.classAvg.in, 80);

  marks[0] = { ...marks[0], sem: null };
  await call('saveMarks', { studentId: id, marks }, teacher);
  const cleared = (await call('portal', {}, student)).body;
  assert.deepEqual(cleared.subjects[0].missing, ['sem']);
  assert.deepEqual(cleared.semesters, []);
});

test('sign out ends the session; sessions expire', async () => {
  const token = (await login('26BCA003', 'stud-pass')).body.token;
  const month = new Date(NOW.getTime() + 31 * 86_400_000);
  assert.equal((await handle(db, 'me', {}, token, month)).status, 401);
  assert.equal((await call('me', {}, token)).status, 200);
  await call('logout', {}, token);
  assert.equal((await call('me', {}, token)).status, 401);
});

test('feedback from a parent and a teacher is seen by both', async () => {
  const id = (await classList(1, 'A')).students[0].id;
  assert.equal((await call('feedbackSend', { text: '  How is my child doing?  ', subject: 'BCA101' }, student)).status, 200);
  assert.equal((await call('feedbackSend', { studentId: id, text: 'Doing well.' }, teacher)).status, 200);

  const mine = (await call('feedbackList', {}, student)).body.messages;
  const theirs = (await call('feedbackList', { studentId: id }, teacher)).body.messages;
  assert.deepEqual(mine, theirs);
  assert.deepEqual(
    mine.map((m: any) => [m.from, m.text, m.subject]),
    [['student', 'How is my child doing?', 'BCA101'], ['teacher', 'Doing well.', null]]
  );

  const inbox = (await call('feedbackInbox', { year: 1, section: 'A' }, teacher)).body.students;
  assert.equal(inbox.length, 6);
  assert.equal(inbox[0].id, id);
  assert.equal(inbox[0].count, 2);
  assert.equal(inbox[0].awaitingReply, false);
});

test('a student sees only their own feedback thread', async () => {
  const other = (await login('26BCA002', 'stud-pass')).body.token;
  const firstId = (await classList(1, 'A')).students[0].id;
  assert.deepEqual((await call('feedbackList', { studentId: firstId }, other)).body.messages, []);
  // A studentId sent by a student is ignored: the message lands on their own thread.
  await call('feedbackSend', { studentId: firstId, text: 'Mine' }, other);
  assert.equal((await call('feedbackList', { studentId: firstId }, teacher)).body.messages.length, 2);
  assert.equal((await call('feedbackList', {}, other)).body.messages.length, 1);
  const inbox = (await call('feedbackInbox', { year: 1, section: 'A' }, teacher)).body.students;
  assert.equal(inbox[0].awaitingReply, true, 'unanswered threads come first');
  assert.equal((await call('feedbackInbox', { year: 1, section: 'A' }, other)).status, 403);
});

test('bad feedback is refused', async () => {
  for (const body of [{ text: '   ' }, { text: 'x'.repeat(1001) }, { text: 5 }, { text: 'hi', subject: 'BCA301' }]) {
    assert.equal((await call('feedbackSend', body, student)).status, 400, JSON.stringify(body).slice(0, 40));
  }
  assert.equal((await call('feedbackSend', { text: 'hi' }, teacher)).status, 400);
  assert.equal((await call('feedbackList', {}, 'junk')).status, 401);
});

test('CSV students are imported once, with register number as username', async () => {
  const csv = [
    ',"COLLEGE\nDATA LIST",,,', 'S.No,Registration No,Student Name,,',
    '1,2513141033001, TEST  ONE,,', '48,2513141033049,TEST TWO ,,', '94,2513141033099, TEST THREE,,', '49,2513141033050,TEST FOUR,,',
    '144,2513141033150,TEST WITHDRAWN,,', ',,,,',
  ].join('\r\n');
  const rows = parseStudents(csv);
  assert.deepEqual(rows.map((r) => [r.reg, r.name, r.section, r.rollNo]), [
    ['2513141033001', 'TEST ONE', 'A', 1],
    ['2513141033049', 'TEST TWO', 'A', 2],
    ['2513141033099', 'TEST THREE', 'C', 1],
    ['2513141033050', 'TEST FOUR', 'B', 1],
  ]);
  assert.equal(await importStudents(db, rows, '1234'), 4);
  const before = (await db.query('SELECT count(*) FROM users')).rows[0].count;
  assert.equal(await importStudents(db, rows, 'other'), 0);
  assert.equal((await db.query('SELECT count(*) FROM users')).rows[0].count, before);
  const res = await login('2513141033001', '1234');
  assert.equal(res.body.user.role, 'student');
  assert.equal((await call('portal', {}, res.body.token)).body.subjects.length, 5);
});

test('a student gets their own arrears and alerts, and can mark alerts read', async () => {
  const token = (await login('26BCA004', 'stud-pass')).body.token;
  const other = (await login('26BCA005', 'stud-pass')).body.token;
  const id = (await db.query(`SELECT id FROM users WHERE username = '26BCA004'`)).rows[0].id;
  await db.query(
    `INSERT INTO arrears (student_id, code, sem, name_en, name_ta, attempt, status, next_exam, note_en, note_ta)
     VALUES ($1, 'BCA103', 1, 'Programming in C', 'C', 2, 'active', '2027-04-12', 'Apply early', 'x')`,
    [id]
  );
  await db.query(
    `INSERT INTO alerts (student_id, kind, title_en, title_ta, body_en, body_ta, created_at)
     VALUES ($1, 'arrear', 'One', 'x', 'First', 'x', '2026-12-20T05:00:00Z'),
            ($1, 'result', 'Two', 'x', 'Second', 'x', '2026-12-23T05:00:00Z')`,
    [id]
  );

  const mine = (await call('portal', {}, token)).body;
  assert.deepEqual(
    mine.arrears.map((a: any) => [a.code, a.status, a.attempt, a.nextExamDate, a.subject.en]),
    [['BCA103', 'active', 2, '12 Apr 2027', 'Programming in C']]
  );
  assert.deepEqual(
    mine.initialAlerts.map((a: any) => [a.title.en, a.time, a.read, a.targetTab]),
    [['Two', '23 Dec', false, 'marks'], ['One', '20 Dec', false, 'backlogs']]
  );
  assert.deepEqual((await call('portal', {}, other)).body.initialAlerts, []);

  const firstId = mine.initialAlerts[0].id;
  const read = async () => (await call('portal', {}, token)).body.initialAlerts.map((a: any) => a.read);
  await call('alertsRead', { id: firstId }, other);
  assert.deepEqual(await read(), [false, false], 'cannot mark another student\'s alert');
  assert.equal((await call('alertsRead', { id: firstId }, token)).status, 200);
  assert.deepEqual(await read(), [true, false]);
  await call('alertsRead', {}, token);
  assert.deepEqual(await read(), [true, true]);
  assert.equal((await call('alertsRead', {}, teacher)).status, 403);
});

const students = async (year: number, section: string) =>
  (await call('classList', { year, section }, teacher)).body.students;

test('the new teacher actions are refused for students', async () => {
  for (const action of [
    'classMarks', 'saveClassMarks', 'report', 'examList', 'examAdd', 'examDelete',
    'noticeList', 'noticeAdd', 'noticeDelete',
  ]) {
    assert.equal((await call(action, {}, student)).status, 403, action);
  }
});

test('a teacher enters one subject for a whole class', async () => {
  const [a, b, c] = await students(3, 'A');
  const cls = { year: 3, section: 'A', code: 'BCA301' };
  const save = (entries: unknown[], extra = {}) =>
    call('saveClassMarks', { ...cls, entries, ...extra }, teacher);
  const row = (studentId: number, inn: number | null) => ({ studentId, in: inn, mo: 70, un: null, sem: null });

  assert.equal((await save([row(a.id, 40), row(b.id, 30)])).status, 200);
  let list = (await call('classMarks', cls, teacher)).body.students;
  assert.equal(list.length, 6);
  assert.deepEqual(list.slice(0, 3).map((s: any) => s.in), [40, 30, null]);

  // Only the students sent are touched.
  assert.equal((await save([row(c.id, 20)])).status, 200);
  list = (await call('classMarks', cls, teacher)).body.students;
  assert.deepEqual(list.slice(0, 3).map((s: any) => s.in), [40, 30, 20]);

  const outsider = (await students(3, 'B'))[0];
  for (const bad of [
    save([row(a.id, 51)]),
    save([row(a.id, 10), row(a.id, 11)]),
    save([row(outsider.id, 10)]),
    save([row(a.id, 10)], { code: 'BCA101' }),
    save([]),
  ]) {
    assert.equal((await bad).status, 400);
  }
  list = (await call('classMarks', cls, teacher)).body.students;
  assert.equal(list[0].in, 40);
});

test('report and warnings follow recorded attendance', async () => {
  const [low, fine] = await students(3, 'C');
  const mark = (date: string, lowPresent: boolean) =>
    call('saveAttendance', {
      year: 3, section: 'C', date, periods: [1, 2],
      entries: [{ studentId: low.id, present: lowPresent }, { studentId: fine.id, present: true }],
    }, teacher);
  await mark('2026-12-22', false);
  await mark('2026-12-23', true);

  const report = (await call('report', { year: 3, section: 'C' }, teacher)).body.students;
  const pick = (s: any) => [s.present, s.total, s.pct];
  assert.deepEqual(pick(report[0]), [2, 4, 50]);
  assert.deepEqual(pick(report[1]), [4, 4, 100]);
  assert.deepEqual(pick(report[2]), [0, 0, null]);

  const later = (await call('report', { year: 3, section: 'C', from: '2026-12-23', to: '2026-12-23' }, teacher)).body;
  assert.deepEqual(pick(later.students[0]), [2, 2, 100]);
  assert.equal((await call('report', { year: 3, section: 'C', from: '2026-12-24', to: '2026-12-01' }, teacher)).status, 400);

  const listed = await students(3, 'C');
  assert.deepEqual([listed[0].overallPct, listed[1].overallPct, listed[2].overallPct], [50, 100, null]);

  const portal = async (reg: string) =>
    (await call('portal', {}, (await login(reg, 'stud-pass')).body.token)).body;
  const warning = (await portal(low.reg)).initialAlerts[0];
  assert.equal(warning.id, 'low-attendance');
  assert.match(warning.body.en, /50%/);
  assert.deepEqual((await portal(fine.reg)).initialAlerts, []);
});

test('the exam timetable reaches students of that year only', async () => {
  const exam = { year: 1, subject: 'BCA101', date: '2027-01-08', session: 'FN', hall: 'Hall 2' };
  assert.equal((await call('examAdd', exam, teacher)).status, 200);
  for (const bad of [
    { date: '2026-12-01' }, { date: 'soon' }, { session: 'XX' }, { hall: '' }, { subject: 'BCA201' },
  ]) {
    assert.equal((await call('examAdd', { ...exam, date: '2027-01-09', ...bad }, teacher)).status, 400, JSON.stringify(bad));
  }
  assert.equal((await call('examAdd', { ...exam, subject: 'BCA102' }, teacher)).body.error, 'exam_clash');

  const mine = (await call('portal', {}, student)).body.examTimetable;
  assert.deepEqual(mine.map((e: any) => [e.d, e.code, e.hall.en, e.session.en.slice(0, 2)]), [['Jan 8', 'BCA101', 'Hall 2', 'FN']]);
  const second = (await login('25BCA001', 'stud-pass')).body.token;
  assert.deepEqual((await call('portal', {}, second)).body.examTimetable, []);

  const [{ id }] = (await call('examList', { year: 1 }, teacher)).body.exams;
  await call('examDelete', { id }, teacher);
  assert.deepEqual((await call('portal', {}, student)).body.examTimetable, []);
});

test('notices replace the sample PTM, events and add holidays', async () => {
  const before = (await call('portal', {}, student)).body;
  assert.deepEqual([before.events, before.ptmInfo], [[], null]);

  const add = (kind: string, date: string, title: string, extra = {}) =>
    call('noticeAdd', { kind, date, title, time: '', venue: '', ...extra }, teacher);
  assert.equal((await add('ptm', '2027-01-15', 'Meet your class teacher', { time: '2 PM', venue: 'Room 4' })).status, 200);
  assert.equal((await add('holiday', '2026-12-28', 'Founder day')).status, 200);
  assert.equal((await add('holiday', '2026-12-28', 'Again')).body.error, 'holiday_exists');
  const [someone] = await students(3, 'C');
  await call('saveAttendance', {
    year: 3, section: 'C', date: '2026-12-24', periods: [1], entries: [{ studentId: someone.id, present: true }],
  }, teacher);
  assert.equal((await add('holiday', '2026-12-24', 'Too late')).body.error, 'attendance_exists');
  for (const bad of [add('party', '2027-01-01', 'x'), add('cult', '2027-01-01', ' '), add('cult', '2026-12-01', 'Old')]) {
    assert.equal((await bad).status, 400);
  }

  const mine = (await call('portal', {}, student)).body;
  assert.deepEqual(mine.events.map((e: any) => [e.d, e.type, e.en]), [
    ['Dec 28', 'holiday', 'Founder day'],
    ['Jan 15', 'ptm', 'Meet your class teacher'],
  ]);
  assert.equal(mine.holidays['2026-12-28'].en, 'Founder day');
  assert.equal(mine.ptmInfo.venue.en, 'Room 4');

  const after = new Date('2026-12-29T06:00:00Z');
  const fresh = (await handle(db, 'login', { username: 'teacher', password: 'teach-pass' }, '', after)).body.token;
  const marked = await handle(db, 'classList', { year: 1, section: 'A', date: '2026-12-28' }, fresh, after);
  assert.equal(marked.body.error, 'holiday');

  const list = (await call('noticeList', {}, teacher)).body.notices;
  await call('noticeDelete', { id: list[0].id }, teacher);
  assert.equal((await call('portal', {}, student)).body.holidays['2026-12-28'], undefined);
});

const hod = async () => {
  const first = await login('admin', '1234');
  if (first.status === 200) {
    await call('changePassword', { oldPassword: '1234', newPassword: 'hod-pass' }, first.body.token);
    return first.body.token as string;
  }
  return (await login('admin', 'hod-pass')).body.token as string;
};

test('admin must replace 1234 before doing anything', async () => {
  const first = (await login('admin', '1234')).body;
  assert.equal(first.user.role, 'hod');
  assert.equal(first.user.mustChange, true);
  assert.equal((await call('accountList', {}, first.token)).body.error, 'change_password');
  for (const newPassword of ['1234', '12345', undefined]) {
    assert.equal((await call('changePassword', { oldPassword: '1234', newPassword }, first.token)).status, 400);
  }
  assert.equal((await call('changePassword', { oldPassword: 'no', newPassword: 'hod-pass' }, first.token)).status, 400);
  assert.equal((await call('changePassword', { oldPassword: '1234', newPassword: 'hod-pass' }, first.token)).status, 200);
  assert.equal((await call('accountList', {}, first.token)).status, 200);
  assert.equal((await login('admin', '1234')).status, 401);
});

const visit = {
  name: 'Kumar', regNo: '', passedYear: 2025, department: 'BCA', purpose: 'marksheet',
  stops: [{ dept: 'office', rating: 'bad' }, { dept: 'exam', rating: 'good' }],
  result: 'again', comment: 'காத்திருந்தேன்', website: '',
};

test('a visitor sends feedback without signing in and only the HOD reads it', async () => {
  assert.equal((await call('visitSubmit', visit)).status, 200);
  assert.equal((await call('visitList')).status, 401);
  assert.equal((await call('visitList', {}, student)).status, 403);
  assert.equal((await call('visitList', {}, teacher)).status, 403);
  const list = (await call('visitList', {}, await hod())).body;
  assert.equal(list.total, 1);
  assert.equal(list.notSameDay, 1);
  assert.deepEqual(list.scores, [
    { dept: 'office', good: 0, okay: 0, bad: 1 },
    { dept: 'exam', good: 1, okay: 0, bad: 0 },
  ]);
  assert.equal(list.replies[0].comment, 'காத்திருந்தேன்');
  assert.deepEqual(list.replies[0].stops, visit.stops);
});

test('reports cover the chosen college dates', async () => {
  const admin = await hod();
  const total = async (range: object) => (await call('visitList', range, admin)).body.total;
  assert.equal(await total({ from: '2026-12-24', to: '2026-12-24' }), 1);
  assert.equal(await total({ to: '2026-12-23' }), 0);
  assert.equal((await call('visitList', { from: '2026-12-25', to: '2026-12-24' }, admin)).status, 400);
});

test('bad or bot visit feedback is not stored', async () => {
  for (const bad of [
    { name: '  ' }, { name: 'x'.repeat(81) }, { regNo: 5 }, { department: '' },
    { passedYear: 1969 }, { passedYear: 2027 }, { passedYear: '2025' }, { purpose: 'x' },
    { stops: null }, { stops: [] }, { stops: [null] }, { stops: [{ dept: 'gym', rating: 'good' }] },
    { stops: [{ dept: 'office', rating: 'great' }] },
    { stops: [{ dept: 'office', rating: 'good' }, { dept: 'office', rating: 'bad' }] },
    { result: 'x' }, { comment: 'x'.repeat(1001) },
  ]) assert.equal((await call('visitSubmit', { ...visit, ...bad })).status, 400, JSON.stringify(bad));
  assert.equal((await call('visitSubmit', { ...visit, website: 'spam' })).status, 200);
  assert.equal((await call('visitList', {}, await hod())).body.total, 1);
});

test('replies are limited to 100 an hour', async () => {
  for (let i = 1; i < 100; i++) assert.equal((await call('visitSubmit', visit)).status, 200);
  assert.equal((await call('visitSubmit', visit)).body.error, 'too_many');
  const later = new Date(NOW.getTime() + 61 * 60_000);
  assert.equal((await handle(db, 'visitSubmit', visit, '', later)).status, 200);
});

test('running the schema again keeps the accounts', async () => {
  await db.query(readFileSync('db/schema.sql', 'utf8'));
  assert.equal((await login('admin', 'hod-pass')).status, 200);
});

test('a parent changes their own password and other devices are signed out', async () => {
  const one = (await login('26BCA005', 'stud-pass')).body.token;
  const two = (await login('26BCA005', 'stud-pass')).body.token;
  assert.equal((await call('changePassword', { oldPassword: 'stud-pass', newPassword: 'mine-123' }, one)).status, 200);
  assert.equal((await call('me', {}, one)).status, 200);
  assert.equal((await call('me', {}, two)).status, 401);
  assert.equal((await login('26BCA005', 'mine-123')).status, 200);
});

test('only the HOD resets passwords, and a reset one must be changed', async () => {
  const admin = await hod();
  const { accounts } = (await call('accountList', { query: '26BCA006' }, admin)).body;
  assert.equal(accounts.length, 1);
  const input = { userId: accounts[0].id, password: 'temp-99' };
  for (const token of [teacher, student]) assert.equal((await call('resetPassword', input, token)).status, 403);
  assert.equal((await call('resetPassword', input, admin)).status, 200);
  const next = (await login('26BCA006', 'temp-99')).body;
  assert.equal(next.user.mustChange, true);
  assert.equal((await call('portal', {}, next.token)).body.error, 'change_password');
  const self = (await call('accountList', { query: 'admin' }, admin)).body.accounts[0];
  assert.equal((await call('resetPassword', { userId: self.id, password: 'temp-99' }, admin)).status, 400);
});

test('the HOD creates a teacher and missed periods are reported until saved', async () => {
  const admin = await hod();
  const input = { username: 'Ravi', name: 'Mr. Ravi', password: 'temp-11', classes: [{ year: 1, section: 'C' }] };
  assert.equal((await call('teacherAdd', input, teacher)).status, 403);
  assert.equal((await call('teacherAdd', input, admin)).status, 200);
  assert.equal((await call('teacherAdd', input, admin)).body.error, 'username_taken');
  const first = (await login('ravi', 'temp-11')).body.token;
  await call('changePassword', { oldPassword: 'temp-11', newPassword: 'ravi-pass' }, first);

  // NOW is 11:30 at the college: periods 1 and 2 began over an hour ago.
  const mine = async () => (await call('missed', {}, first)).body.missed;
  assert.deepEqual((await mine()).map((m: any) => [m.date, m.year, m.section, m.periods]), [['2026-12-24', 1, 'C', [1, 2]]]);
  assert.equal((await call('missed', {}, admin)).body.missed[0].teacher, 'Mr. Ravi');
  assert.deepEqual((await call('missed', {}, teacher)).body.missed, []);

  const [pupil] = (await classList(1, 'C')).students;
  await call('saveAttendance', { year: 1, section: 'C', date: '2026-12-24', periods: [1, 2], entries: [{ studentId: pupil.id, present: true }] }, first);
  assert.deepEqual(await mine(), []);
  // The next day, the periods left unsaved yesterday are still owed.
  const later = await handle(db, 'missed', {}, first, new Date('2026-12-26T02:00:00Z'));
  assert.deepEqual(later.body.missed.map((m: any) => [m.date, m.periods]), [['2026-12-24', [3, 4, 5]]]);
});

test('the HOD can use teacher actions and read visit feedback', async () => {
  const admin = await hod();
  assert.equal((await call('classList', { year: 1, section: 'A' }, admin)).status, 200);
  assert.equal((await call('visitList', {}, admin)).status, 200);
});

test('there is no vice principal account', async () => {
  await assert.rejects(db.query(`INSERT INTO users (username, password_hash, role, name_en, name_ta) VALUES ('x', 'x', 'vp', 'x', 'x')`));
});

test('the admin sign-in is short; others last 30 days', async () => {
  await db.query(`UPDATE users SET must_change = false, password_hash = $1 WHERE username = 'admin'`, [hashPassword('admin-pass')]);
  const admin = (await login('admin', 'admin-pass')).body.token;
  const teach = (await login('teacher', 'teach-pass')).body.token;
  const later = new Date(NOW.getTime() + 13 * 3_600_000);
  assert.equal((await handle(db, 'me', {}, admin, later)).status, 401);
  assert.equal((await handle(db, 'me', {}, teach, later)).status, 200);
});
