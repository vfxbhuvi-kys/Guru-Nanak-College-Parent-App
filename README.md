# Guru-Nanak-College-Parent-App

Bilingual (English & Tamil) Parent Portal & Teacher Prototype web app / PWA for Guru Nanak College built with React, TypeScript, and Vite in a clean **Uber-inspired black-and-white UI**.

## Features

- **Username & Password Sign-In (Parent + Teacher Admin)**:
  - **5 Sample Student Profiles** across Year 1, Year 2, and Year 3 (`23UCS017`, `24BBA042`, `22UCM108`, `23UEC029`, `24UBT015`, password: `parent123`).
  - **Teacher Admin Panel** (`teacher` / `admin123`): Edit 5-period attendance (`P1`–`P5`), condonation, withheld status, and **Internal (`/50`), Model (`/100`), Unit (`/50`), and Semester (`/100`)** marks with instant **Preview as Parent**.
- **Uber-Style Home Hub (No Bottom Navigation Bar)**:
  - **Student Name** + `SAMPLE PROFILE` tag at the top, followed directly by **Overall Attendance** and **Overall CGPA**, and a touch-and-click **2×2 Icon Hub** for Marks, 5-Period Attendance, Exams & PTM, and Messages.
- **Dynamic Island Notifications**: Top animated pill showing unread alerts, result release banners, and live action feedback.
- **Marks, CGPA & Arrears**: Academic Summary ring, Semester-wise GPA tiles, Internal/Model/Unit/Semester marks, and Backlog & Arrears tracker.
- **5-Period Attendance & Calendar**: `SAMPLE PROFILE` tag, `Choose Month` dropdown (`Date | P1 | P2 | P3 | P4 | P5` `P`/`A` table + totals), percentage-only subject bars, and monthly attendance calendar.
- **Exam Timetable, PTM & Quick Support**: Fixed PTM (`Dec 18 · 1:00 PM – 3:00 PM`), Exam Timetable with hall & seat details, and one-tap **Call / WhatsApp / SMS** contacts.
- **Offline Mode & Future Database Adapter**: Automatic local caching + `ParentDataSource` (`src/services/dataSource.ts`) ready for REST/Firebase/Supabase integration.

## Run Locally

```bash
npm install
npm run dev
```
