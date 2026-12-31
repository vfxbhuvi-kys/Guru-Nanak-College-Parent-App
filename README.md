# Guru Nanak College Parent App

A web app for the BCA department of Guru Nanak College. Teachers record attendance and marks, and students and parents see them on their own phones. It works in English and Tamil and can be installed like a phone app.

**Live app:** https://guru-nanak-college-parent-app.vercel.app

## Contents

- [Who uses it](#who-uses-it)
- [What it is built with](#what-it-is-built-with)
- [How it works](#how-it-works)
- [File structure](#file-structure)
- [Database](#database)
- [Run it on your computer](#run-it-on-your-computer)
- [Set up and deploy](#set-up-and-deploy)

## Who uses it

| User | Signs in as | What they can do |
|---|---|---|
| **Student / parent** | Student, with the register number | See own attendance, marks, CGPA, arrears, calendar, exams, PTM, alerts and contacts. Send feedback to teachers |
| **Teacher** | Teacher | Take attendance, enter marks, download reports, reply to feedback, post exams and notices |
| **HOD** | Teacher, with username `admin` | Everything a teacher can, plus manage teacher accounts, reset passwords and read visit feedback |
| **Passed-out student** | No sign-in, at `/?visit` | Send feedback about a visit to the college |

Classes are BCA 1st, 2nd and 3rd year, each with sections A, B and C. A day has 5 periods.

## What it is built with

| Part | Used |
|---|---|
| Screens (frontend) | React 19, TypeScript, plain CSS |
| Build tool | Vite |
| Icons | lucide-react |
| Server (backend) | One Vercel function running on Node.js |
| Database | Neon (PostgreSQL), through the `pg` library |
| Sign-in | Username and password, hashed with scrypt, and session tokens |
| Offline and install | Service worker and web app manifest (PWA) |
| Notifications | Web Push, with the `web-push` library and the service worker |
| Tests | Node test runner, run with `tsx` |
| Hosting | Vercel, which deploys every push to `main` |

## How it works

```mermaid
flowchart LR
  A["Phone or laptop<br/>React app (src/)"] -->|"POST /api/portal?action=..."| B["Server<br/>api/ and server/"]
  B -->|SQL| C[("Neon database")]
```

1. The app on the phone never connects to the database. It only calls the server.
2. Every call names an action, such as `login`, `saveAttendance` or `portal`.
3. The server checks who is signed in and whether that role may do the action.
4. It reads or writes in Neon and sends the reply back.

### Main flows

**Sign-in.** The username and password go to the server, which returns a token. The token lasts 30 days and the phone sends it with every call. The `admin` account is different: it is signed out when the app is closed, and after 12 hours at most. Ten wrong passwords lock the account for 15 minutes. A user with a temporary password must change it before doing anything else.

**Attendance.** The teacher picks the class, date, and whole day or one period. Each student is a row: tap it to switch between blue (present) and red (absent), then press Save. A box lists the absent students, and pressing Save there records it. Sundays and holidays cannot be marked.

**Missed attendance.** A period still not saved one hour after it starts shows a red warning to the class's teacher and the HOD.

| Period | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Starts | 9:00 | 10:00 | 11:15 | 12:15 | 2:00 |

**Notifications.** A user turns them on for a phone or laptop, from the Home banner or the side menu. They arrive even when the app is closed.

| When | Who is told |
|---|---|
| A student is newly marked absent | That student |
| A teacher sends feedback | That student |
| A parent sends feedback | The class's teacher, or all staff if the class has none |

The message text is not shown in the notification, because a locked phone can show it to anyone. Signing out stops notifications for that device. On iPhone and iPad (iOS 16.4 or newer) the app must first be added to the Home Screen.

**Marks.** Internal (50), model (100), unit test (50) and semester (100). Enter them for one student, or for one subject across the whole class. For a whole class you can also download a CSV file, fill it in and upload it.

**Reports.** Attendance for any dates, with students below 75% listed, as an Excel (CSV) file or PDF. Students below 75% also see a warning in the app.

**Student view.** The app loads the student's record after sign-in and on each return to Home. The last copy stays on the phone for use without internet.

## File structure

```
.
├── api/
│   └── portal.ts            The one server address, /api/portal
├── server/                  Server logic
│   ├── http.ts              Reads the request and sends the reply
│   ├── handler.ts           Sign-in, permissions, attendance, marks, feedback
│   ├── college.ts           Class marks, report, exams, notices
│   ├── accounts.ts          Passwords, teacher accounts, missed attendance
│   ├── visit.ts             Visit feedback
│   ├── push.ts              Notification devices and sending
│   ├── notices.ts           Who is notified, and the words
│   ├── dataset.ts           Builds everything a student sees
│   ├── auth.ts              Password hashing and session tokens
│   ├── check.ts             Checks the values sent in
│   └── db.ts                The database type
├── db/
│   ├── schema.sql           All tables
│   ├── seed.ts              Creates the tables and sample accounts
│   └── import-students.ts   Adds real students from a CSV list
├── src/                     The screens (see src/README.md)
│   ├── main.tsx             Starts the app
│   ├── App.tsx              Chooses which screen to show
│   ├── components/          Student screens and shared parts
│   │   └── teacher/         Teacher and HOD screens
│   ├── services/api.ts      Every call to the server
│   ├── data/                English and Tamil text, college details
│   ├── utils/               Attendance, dates, CSV, phone storage
│   ├── styles/app.css       All styles
│   └── types.ts             Shared data types
├── public/                  Logo, install settings, service worker
├── tests/                   Server and CSV tests
├── docs/                    Design notes and plans
├── index.html               The web page that loads the app
├── vite.config.ts           Build and local development settings
├── tsconfig.json            TypeScript settings
├── vercel.json              Server region
└── package.json             Libraries and commands
```

Each screen is described in [src/README.md](src/README.md).

## Database

| Table | Holds |
|---|---|
| `users` | Students, teachers and the HOD |
| `sessions` | Who is signed in |
| `teacher_classes` | The teacher responsible for each class |
| `subjects` | Five subjects for each year |
| `attendance` | Present or absent, per student, date and period |
| `marks` | Marks per student and subject |
| `arrears` | Subjects still to be cleared |
| `alerts` | Messages shown in a student's Alerts |
| `feedback` | Messages between parents and teachers |
| `exams` | Exam timetable |
| `notices` | Holidays, exams, PTM, sports and events |
| `visit_feedback` | Replies from the visit form |
| `push_subscriptions` | Devices that have notifications on |

## Run it on your computer

You need Node.js 22 or newer and a PostgreSQL database, either a Neon one or a local one.

```bash
npm install
```

Put the database address in a file named `.env.local`, which is never uploaded to GitHub:

```
DATABASE_URL=postgresql://user:password@host/database
```

Then start the app:

```bash
npm run dev
```

It opens at http://localhost:5173.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app and server locally |
| `npm run build` | Checks the types and builds the app |
| `npm test` | Runs the tests |
| `npm run db:setup` | Creates tables and sample accounts |
| `npm run db:import` | Adds students from a CSV file |

`npm test` needs a throwaway local database, set with `TEST_DATABASE_URL`. **It deletes the tables there**, so never point it at the real one.

## Set up and deploy

**1. Create the tables and first accounts.**

```bash
DATABASE_URL='...' TEACHER_PASSWORD='...' STUDENT_PASSWORD='...' npm run db:setup
```

It adds what is missing and never changes an existing password.

On a new database this also creates the HOD account `admin` with the password `1234`. **Sign in under Teacher and change it at once**, because until then anyone who knows it can take the account.

**2. Add the real students** (their register number becomes the username):

```bash
DATABASE_URL='...' STUDENT_PASSWORD='...' npm run db:import -- path/to/students.csv
```

Students already there are skipped. Never put the CSV file in this repository.

**3. Deploy.** In Vercel, add these under Settings → Environment Variables. After that, each push to `main` updates the live app.

| Name | Value |
|---|---|
| `DATABASE_URL` | The Neon pooled connection string |
| `VAPID_PUBLIC_KEY` | Public key for notifications |
| `VAPID_PRIVATE_KEY` | Private key for notifications. Keep it secret |

Make the two keys once with `npx web-push generate-vapid-keys`. Changing them later means every user has to turn notifications on again. Without them the app works, but sends no notifications.

After a change to `db/schema.sql`, run step 1 on the database **before** pushing.

## Keep in mind

- This repository is public. Never commit passwords, database addresses or student lists.
- Staff phone numbers under Contacts are sample values.
