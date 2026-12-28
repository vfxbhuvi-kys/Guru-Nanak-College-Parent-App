# Guru-Nanak-College-Parent-App

Bilingual (English & Tamil) Parent Portal & Teacher web app / PWA for Guru Nanak College built with React, TypeScript, and Vite in a clean **Uber-inspired black-and-white UI**.

## Features

- **Sign-in** with username and password. Students use their register number.
- **Teacher:** BCA 1st / 2nd / 3rd year → section A / B / C → attendance (whole day or one period) and marks.
- **Feedback:** a parent (using the student login) and teachers share one message thread per student.
- **Report:** attendance by date range, with students below 75%, as an Excel (CSV) file or PDF.
- **Exam timetable and college notices:** teachers post exams, holidays, PTM and events.
- **Student:** own attendance, marks, CGPA, calendar and a warning below 75%. Contacts are still sample content.

After a change to `db/schema.sql`, run it on the database before deploying (it only adds what is missing).
- **Visit feedback:** passed-out students open `/?visit` (or scan its QR code), no sign-in. The vice principal signs in as `viceprincipal` to read the replies, download reports and print the QR code. Create that account with `VP_PASSWORD` in `npm run db:setup`.
- **HOD:** signs in as `admin` with `1234` and must choose a new password at once. Adds teacher logins, gives each class a teacher, resets forgotten passwords and reads visit feedback. **Do this first sign-in right after deploying:** until then anyone who knows `1234` can take the account.
- **Bulk marks:** under Marks → By subject, download the class's CSV, fill it in, upload it, check and Save. Blank cells keep the old mark.
- **Missed attendance:** a period not saved one hour after it starts shows a red warning to the class's teacher and the HOD.
- **Side menu:** English / Tamil, change password and sign out.

## Database (Neon)

The API in `api/portal.ts` needs `DATABASE_URL` (a Neon pooled connection string), set in Vercel under Settings → Environment Variables. To create the tables and sample accounts:

```bash
DATABASE_URL='...' TEACHER_PASSWORD='...' STUDENT_PASSWORD='...' npm run db:setup
```

It adds what is missing and never changes an existing password.

To add real students from the college CSV list (the register number becomes the username):

```bash
DATABASE_URL='...' STUDENT_PASSWORD='...' npm run db:import -- path/to/students.csv
```

Students already in the database are skipped. Keep the CSV out of this repository.

## Run Locally

```bash
npm install
npm run dev
```

For local development put `DATABASE_URL` in `.env.local` (git-ignored). `npm test` needs a throwaway local Postgres, set with `TEST_DATABASE_URL`; it drops the tables there.
