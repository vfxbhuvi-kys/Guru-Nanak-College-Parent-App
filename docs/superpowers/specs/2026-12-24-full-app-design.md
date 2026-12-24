# Full app: logins, BCA classes, Neon database

## Intent
Turn the prototype into an app used at college: what a teacher records is what the student sees on their own phone.

## Requirements
- Student and teacher sign in with username and password. No self sign-up. Student username = register number.
- Teacher: BCA 1st / 2nd / 3rd year -> section A / B / C -> students.
- Attendance: pick date and whole day or one of periods 1-5; Present/Absent per student; Save.
- Marks: per student, per subject: Internal /50, Model /100, Unit /50, Semester /100.
- Side drawer: name, language (English / Tamil), Sign out.
- Student sees own attendance and marks in the existing screens.
- Unrecorded attendance and marks show as "-", never as present or zero.
- Database: Neon.

## Approaches
1. Browser talks to Neon directly (Data API + Neon Auth). No server code, but access rules live in SQL policies and login is email based.
2. **Picked:** Vercel serverless function in front of Neon (`pg`). Username login, rules in one testable place, database secret stays on the server.
3. Separate backend server. Another service to host for no gain.

## Data
Tables: users, sessions, subjects (5 per year), attendance (student, date, period), marks (student, subject).
Passwords: scrypt. Sessions: random token, only its hash stored. Login locks for 15 minutes after 10 wrong tries.

## Sample data
Made-up students, 6 per section (54), and placeholder BCA subjects. PTM, events and contacts stay as sample content.

## Out of scope
Messages to teachers reaching a teacher screen, account management screens, real student list import.
