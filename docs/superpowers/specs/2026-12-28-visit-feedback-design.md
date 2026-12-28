# Visit feedback for passed-out students: design

## Intent
Passed-out students come to the college to collect a mark sheet, certificate or
something else. Staff want to hear how that visit went, so they can find where
the work is slow or goes wrong and fix it.

## Approaches
1. **A page inside this app (chosen).** Reuses the database, hosting and staff
   login. The app gains one page that needs no sign-in.
2. A separate website. Kept apart from the parent portal, but database,
   hosting and staff login must all be set up again.
3. A hosted form service (such as Google Forms). Quickest, but it cannot show
   the visit as a path and does not look like the college's own site.

## The student page (no sign-in, English and Tamil)
Opened by scanning a QR code, at `/?visit`.

1. Compulsory: name, department studied, passed-out year
2. Compulsory: the work they came for (mark sheet, transfer certificate,
   degree certificate, other)
3. Compulsory: the departments involved (Office, Examination cell,
   Accounts / fees, Library, My department, Principal's office, Other)
4. **Visit trail (the unique feature):** the departments chosen become the
   stops of their own path. Each stop is rated good, okay or bad and gets a
   stamp.
5. Compulsory: did they get it (today, told to come again, not received)
6. Optional: register number, comment

The thank-you screen is a "visit pass" showing the stamped trail.

## The vice principal's view (own sign-in; teachers cannot see it)
- All replies, newest first, for any date range
- A scorecard for each department, worst first
- How many visitors did not get their item the same day
- Report download at any time, as Excel (CSV) or PDF
- A printable QR code

## Out of scope
Requesting a certificate online, tracking a request, replying to a visitor.

## Calls left to the builder
- Every chosen stop must be rated.
- The page is open to anyone, so the server checks every field and limits how
  many replies it accepts per hour.
