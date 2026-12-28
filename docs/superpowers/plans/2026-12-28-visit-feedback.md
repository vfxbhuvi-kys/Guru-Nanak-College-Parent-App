# Visit Feedback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Passed-out students give feedback on a college visit without signing in; the vice principal reads it.

**Architecture:** One new table and two API actions in the existing handler (`visitSubmit` public, `visitList` vice principal). A public React page at `/?visit` and a new teacher page inside `TeacherHome`.

**Tech Stack:** React 19, TypeScript, Vite, Postgres (`pg`), `node:test`; new dependency `qrcode` (+ `@types/qrcode`).

**Spec:** `docs/superpowers/specs/2026-12-28-visit-feedback-design.md`

## Changes from the vice principal requirement (these override the tasks below)
- New role `vp` (users CHECK constraints updated idempotently; seeded as `viceprincipal` from `VP_PASSWORD`). Only `vp` may call `visitList`; the view replaces `TeacherHome` for that role.
- `steps` is replaced by `stops`: `[{ dept, rating }]`, at least one, `dept` in `office|exam|accounts|library|department|principal|other` with no repeats, `rating` in `good|okay|bad`. Stored as `jsonb`.
- `visitList` takes `{ from, to }` (optional dates, college time) and returns `scores: [{ dept, good, okay, bad }]`, worst first, instead of `badByStep`/`worstStep`.
- The report downloads as CSV or prints to PDF.

## Global Constraints
- English and Tamil for every visible string.
- The student page needs no sign-in and saves nothing in the browser.
- Values: purpose `marksheet|tc|degree|other`; steps `gate, office, payment, collection` (in that order) each `good|okay|bad|null`; result `got|again|not`.
- Limits: name 1–80, register number 0–20, department 1–60, comment 0–1000, passed-out year 1970 to this year (college date), 100 replies per hour.
- Staff = the existing teacher role.

## Review Focus
- A crafted request with wrong types or values → 400, nothing stored (Task 1).
- A bot filling the hidden field → looks successful, nothing stored (Task 1).
- Double tap on Send → one reply (Task 2, button disabled while sending).
- Send fails with no network → answers stay on screen with a message (Task 2).
- A signed-in user opening `/?visit` → still sees the visit form (Task 2).

---

### Task 1: Table and API

**Files:**
- Modify: `db/schema.sql`, `server/handler.ts`, `tests/handler.test.ts`, `README.md`
- Create: `server/visit.ts`

**Interfaces:**
- Produces: table `visit_feedback(id, name, reg_no, passed_year, department, purpose, gate, office, payment, collection, result, comment, created_at)` with CHECKs matching Global Constraints.
- `visitSubmit(db: Db, body: any, now: Date): Promise<{ ok: true }>` — body `{name, regNo, passedYear, department, purpose, steps: {gate, office, payment, collection}, result, comment, website}`. `website` is the hidden bot field. Errors (BadRequest): `bad_text`, `bad_year`, `bad_purpose`, `bad_step`, `bad_result`, `too_many`.
- `visitList(db: Db): Promise<{ replies: VisitReply[]; total: number; notSameDay: number; badByStep: Record<Step, number>; worstStep: Step | null }>` — `VisitReply = {id, name, regNo, passedYear, department, purpose, steps, result, comment, at}`, newest first. `notSameDay` counts `again` + `not`. `worstStep` is null with no bad marks; a tie goes to the earlier step.

- [ ] **Step 1: Write the failing tests** (add `visit_feedback` to the `DROP TABLE` list in `before`)

```ts
const visit = {
  name: 'Kumar', regNo: '', passedYear: 2025, department: 'BCA', purpose: 'marksheet',
  steps: { gate: 'good', office: 'bad', payment: null, collection: 'okay' },
  result: 'again', comment: 'காத்திருந்தேன்', website: '',
};

test('a visitor sends feedback without signing in and only the vice principal reads it', async () => {
  assert.equal((await call('visitSubmit', visit)).status, 200);
  assert.equal((await call('visitList')).status, 401);
  assert.equal((await call('visitList', {}, student)).status, 403);
  const list = (await call('visitList', {}, teacher)).body;
  assert.equal(list.total, 1);
  assert.equal(list.notSameDay, 1);
  assert.equal(list.worstStep, 'office');
  assert.equal(list.replies[0].comment, 'காத்திருந்தேன்');
  assert.equal(list.replies[0].steps.payment, null);
});

test('bad or bot visit feedback is not stored', async () => {
  for (const bad of [
    { name: '  ' }, { name: 'x'.repeat(81) }, { regNo: 5 }, { department: '' },
    { passedYear: 1969 }, { passedYear: 2027 }, { passedYear: '2025' }, { purpose: 'x' },
    { steps: null }, { steps: { gate: 'great' } },
    { steps: { gate: null, office: null, payment: null, collection: null } },
    { result: 'x' }, { comment: 'x'.repeat(1001) },
  ]) assert.equal((await call('visitSubmit', { ...visit, ...bad })).status, 400, JSON.stringify(bad));
  assert.equal((await call('visitSubmit', { ...visit, website: 'spam' })).status, 200);
  assert.equal((await call('visitList', {}, teacher)).body.total, 1);
});

test('replies are limited to 100 an hour', async () => {
  for (let i = 1; i < 100; i++) assert.equal((await call('visitSubmit', visit)).status, 200);
  assert.equal((await call('visitSubmit', visit)).body.error, 'too_many');
  const later = new Date(NOW.getTime() + 61 * 60_000);
  assert.equal((await handle(db, 'visitSubmit', visit, '', later)).status, 200);
});
```

- [ ] **Step 2: Run and see them fail.** Start a throwaway Postgres 16 on port 5433 with database `gnc_test`, then `npm test`. Expected: the three new tests fail (401 `signed_out`), the others pass.
- [ ] **Step 3: Implement.** Table in `schema.sql`; the two functions in `server/visit.ts`. In `handler.ts`, route `visitSubmit` next to `login` (before the session lookup) and `visitList` after the teacher check. Add a README line for the `/?visit` page.
- [ ] **Step 4: Run `npm test`.** Expected: all pass.
- [ ] **Step 5: Commit** `add visit feedback table and API`.

### Task 2: Student page at `/?visit`

**Files:**
- Create: `src/components/VisitFeedbackView.tsx`, `src/data/visitText.ts`
- Modify: `src/services/api.ts`, `src/App.tsx`, `src/styles/app.css`

**Interfaces:**
- Consumes: the `visitSubmit` body and errors from Task 1.
- Produces: `VISIT_TEXT: Record<Lang, …>` (purpose, step, rating and result labels, used by Task 3); types `VisitReply`, `VisitSummary` and `api.visitSubmit(input)`, `api.visitList()` in `api.ts`; `VisitFeedbackView({ lang }: { lang: Lang })`.

- [ ] **Step 1: Build the page** in the spec's order. The path is four connected stops, each with three face buttons (😀 😐 😞, `aria-pressed`, text label for screen readers); tapping the chosen face again clears it. Hidden `website` input. Send is disabled while sending. A failure keeps every answer and shows `noConnection` or the `too_many` message. Success shows a thank-you screen.
- [ ] **Step 2: In `App.tsx`,** render it instead of login/portal when `new URLSearchParams(location.search).has('visit')`, keeping the header's language and theme controls and no side menu, signed in or not.
- [ ] **Step 3: Run `npm run build`.** Expected: no errors.
- [ ] **Step 4: Check in a browser** at phone width with `npm run dev` against the local Postgres: send a reply in English and in Tamil, try with the server stopped, try while signed in. Expected: the Review Focus behaviour; look at the screenshots.
- [ ] **Step 5: Commit** `add the visit feedback page`.

### Task 3: Staff view and QR code

**Files:**
- Create: `src/components/teacher/VisitReplies.tsx`
- Modify: `src/components/teacher/TeacherHome.tsx`, `src/data/visitText.ts`, `src/styles/app.css`, `package.json`

**Interfaces:**
- Consumes: `api.visitList()`, `VISIT_TEXT`, `downloadCsv(filename, rows)`.
- Produces: `VisitReplies({ lang }: { lang: Lang })`, reached by a new `visits` value of `page` in `TeacherHome`.

- [ ] **Step 1: `npm install qrcode` and `npm install -D @types/qrcode`.**
- [ ] **Step 2: Build the view:** total, not-same-day count, worst step, replies newest first, Excel download `visit-feedback-<today>.csv` with one column per field, and a QR of `${location.origin}/?visit` with the link as text and a Print button that prints only the poster. Loading, empty and retry states as in `ReportSheet`.
- [ ] **Step 3: Run `npm test` and `npm run build`.** Expected: all pass.
- [ ] **Step 4: Check in a browser:** sign in as teacher, see the replies, download the file, decode or inspect the QR target.
- [ ] **Step 5: Commit** `add staff view for visit feedback`.

## Before it goes live
`db/schema.sql` must be run on the Neon database before deploying. This is not part of the tasks; ask first.
