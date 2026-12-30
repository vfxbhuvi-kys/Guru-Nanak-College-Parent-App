import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import pg from 'pg';
import { seedStatements } from '../db/seed.js';
import { hashPassword } from '../server/auth.js';
import { handle } from '../server/handler.js';
import type { Push } from '../server/push.js';

// Its own schema, so it can run beside the other test file.
const db = new pg.Pool({
  connectionString: process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:5433/gnc_test',
  options: '-c search_path=push_test',
});
const NOW = new Date('2026-12-24T06:00:00Z'); // Thu 24 Dec, IST

const sent: Array<{ to: string; title: string; body: string; open: string }> = [];
let failWith: number | null = null;
const push: Push = {
  publicKey: 'test-public-key',
  send: async (sub, payload) => {
    if (failWith) throw Object.assign(new Error('push failed'), { statusCode: failWith });
    sent.push({ to: sub.endpoint.split('/').pop()!, ...JSON.parse(payload) });
  },
};
const call = (action: string, body: unknown = {}, token = '') => handle(db, action, body, token, NOW, push);
const login = async (u: string, p: string) => (await call('login', { username: u, password: p })).body.token as string;
const sub = (name: string, lang = 'en') => ({
  endpoint: `https://fcm.googleapis.com/fcm/send/${name}`,
  keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
  lang,
});

let teacher = '';
let other = '';
let first = '';
let second = '';
let firstId = 0;
let secondId = 0;

before(async () => {
  await db.query('DROP SCHEMA IF EXISTS push_test CASCADE; CREATE SCHEMA push_test');
  await db.query(readFileSync('db/schema.sql', 'utf8'));
  for (const sql of seedStatements(hashPassword('teach-pass'), hashPassword('stud-pass'))) await db.query(sql);
  await db.query(
    `INSERT INTO users (username, password_hash, role, name_en, name_ta)
     VALUES ('other', $1, 'teacher', 'Other Teacher', 'x')`,
    [hashPassword('teach-pass')]
  );
  teacher = await login('teacher', 'teach-pass');
  other = await login('other', 'teach-pass');
  first = await login('26BCA001', 'stud-pass');
  second = await login('26BCA002', 'stud-pass');
  const list = (await call('classList', { year: 1, section: 'A' }, teacher)).body.students;
  [firstId, secondId] = [list[0].id, list[1].id];
  await call('pushSubscribe', sub('teacher'), teacher);
  await call('pushSubscribe', sub('other'), other);
  await call('pushSubscribe', sub('first'), first);
  await call('pushSubscribe', sub('second', 'ta'), second);
});
after(() => db.end());
beforeEach(() => {
  sent.length = 0;
  failWith = null;
});

const attendance = (periods: number[], one: boolean, two: boolean, date = '2026-12-23') =>
  call('saveAttendance', {
    year: 1, section: 'A', date, periods,
    entries: [{ studentId: firstId, present: one }, { studentId: secondId, present: two }],
  }, teacher);

test('the public key is given to signed-in users only', async () => {
  assert.equal((await call('pushKey', {}, first)).body.key, 'test-public-key');
  assert.equal((await call('pushKey', {}, 'junk')).status, 401);
});

test('only real push services are accepted', async () => {
  for (const endpoint of [
    'http://fcm.googleapis.com/x', 'https://example.com/x', 'https://fcm.googleapis.com.evil.com/x',
    'https://localhost/x', 'not a url',
  ]) {
    assert.equal((await call('pushSubscribe', { ...sub('z'), endpoint }, first)).status, 400, endpoint);
  }
  assert.equal((await call('pushSubscribe', { ...sub('z'), keys: {} }, first)).status, 400);
});

test('marking absent notifies that student once, in their language', async () => {
  await attendance([1, 2], false, true);
  assert.deepEqual(sent.map((s) => [s.to, s.open]), [['first', 'att']]);
  assert.match(sent[0].body, /absent.*23 Dec.*P1, P2/);

  sent.length = 0;
  await attendance([1, 2], false, true); // saved again, nothing new
  assert.equal(sent.length, 0);

  await attendance([1, 2, 3], false, false);
  assert.deepEqual(sent.map((s) => s.to).sort(), ['first', 'second']);
  assert.match(sent.find((s) => s.to === 'first')!.body, /P3/);
  assert.doesNotMatch(sent.find((s) => s.to === 'first')!.body, /P1/);
  assert.match(sent.find((s) => s.to === 'second')!.body, /விடுப்பு/);
});

test('feedback notifies the other side, without the message text', async () => {
  await call('feedbackSend', { studentId: firstId, text: 'private words' }, teacher);
  assert.deepEqual(sent.map((s) => [s.to, s.open]), [['first', 'feedback']]);
  assert.doesNotMatch(sent[0].body, /private words/);

  // No class teacher yet, so every teacher hears from a parent.
  sent.length = 0;
  await call('feedbackSend', { text: 'hello' }, first);
  assert.deepEqual(sent.map((s) => s.to).sort(), ['other', 'teacher']);

  await db.query(
    `INSERT INTO teacher_classes (class_year, section, teacher_id, since)
     SELECT 1, 'A', id, '2026-12-01' FROM users WHERE username = 'other'`
  );
  sent.length = 0;
  await call('feedbackSend', { text: 'hello again' }, first);
  assert.deepEqual(sent.map((s) => s.to), ['other']);
});

test('a push that fails never fails the save, and dead devices are forgotten', async () => {
  failWith = 500;
  assert.equal((await attendance([4], false, true)).status, 200);
  failWith = 410;
  assert.equal((await attendance([5], false, true)).status, 200);
  failWith = null;
  await call('feedbackSend', { studentId: firstId, text: 'x' }, teacher);
  assert.equal(sent.length, 0);
});

test('signing out or turning off stops notifications', async () => {
  await call('pushUnsubscribe', { endpoint: sub('second').endpoint }, second);
  await attendance([1], true, false, '2026-12-22');
  assert.equal(sent.length, 0);

  await call('pushSubscribe', sub('second'), second);
  await call('logout', {}, second);
  await attendance([2], true, false, '2026-12-22');
  assert.equal(sent.length, 0);
});
