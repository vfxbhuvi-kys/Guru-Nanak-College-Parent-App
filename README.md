# Guru-Nanak-College-Parent-App

Bilingual (English & Tamil) Parent Portal web app / PWA for Guru Nanak College built with React, TypeScript, and Vite.

## Features

- **3-Step Parent Sign-In**: Mobile number, 4-digit OTP, and Student Register Number (`23UCS017` in prototype mode).
- **Student Dashboard**: Profile with persistent photo upload, overall attendance with condonation & withheld status, CGPA & active arrears summary, quick actions, and one-tap **Call / WhatsApp / SMS** staff contacts.
- **Marks, CGPA & Arrears**: Semester-wise GPA summary, Internal (`/50`), Model (`/100`), Unit (`/50`), and Semester (`/100`) subject marks with grades, plus Backlog & Arrears tracker.
- **5-Period Attendance & Calendar**: Month selector (`Choose Month`) with `Date | P1 | P2 | P3 | P4 | P5` Present (`P`) / Absent (`A`) table and totals, percentage-only subject-wise progress bars, and monthly attendance calendar.
- **Exam Timetable, Events & PTM**: Fixed PTM schedule (`Dec 18 · 1:00 PM – 3:00 PM · Mrs. Kavitha`), Exam Timetable with hall & seat details, and filterable college events.
- **Messages & Offline Mode**: Teacher feedback, school alerts, message composer with offline outbox queuing, and automatic local persistence.

## Connecting an External Database / API (Future-Ready)

All UI views consume a normalized `ParentPortalDataset` contract (`src/types.ts`) through `parentDataSource` (`src/services/dataSource.ts`):

- **Prototype Mode (Default)**: When `VITE_API_BASE_URL` is not set, `prototypeDataSource` serves the built-in sample data from `src/data/collegeData.ts`.
- **External Database / API Mode**: Set `VITE_API_BASE_URL` in `.env` (e.g. `VITE_API_BASE_URL=https://api.example.com`) or implement `ParentDataSource` for Firebase/Supabase/SQL. External payloads are normalized cleanly via `mapExternalPayloadToDataset()` in `src/services/mappers.ts` without modifying any UI components.

## Run Locally

```bash
npm install
npm run dev
```
