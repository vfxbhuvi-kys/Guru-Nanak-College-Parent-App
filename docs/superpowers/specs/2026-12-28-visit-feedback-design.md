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
Opened from a QR code at the office counter, at `/?visit`.

1. Details: name, register number (optional), passed-out year, department
2. Why they came: mark sheet, transfer certificate, degree certificate, other
3. The visit as a path: Gate → Office → Payment → Collection, each marked
   good, okay or bad. This is what makes the form different.
4. Result: got it today, told to come again, or not received
5. Comment (optional)

Then a thank-you screen.

## The staff view (teacher sign-in)
- All replies, newest first
- The step with the most "bad" marks
- How many visitors did not get their item the same day
- Excel (CSV) download
- A printable QR code for the counter

## Out of scope
Requesting a certificate online, tracking a request, replying to a visitor.

## Calls left to the builder
- A step the visitor did not use (for example Payment) can be left unmarked.
- The page is open to anyone, so the server checks every field and limits how
  many replies it accepts per hour.
