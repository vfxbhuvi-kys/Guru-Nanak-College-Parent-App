# Frontend

This folder is the whole frontend of the Guru Nanak College app. It is built with React, TypeScript and Vite, works in English and Tamil, and can be installed on a phone like an app.

Setup and database commands are in the [main README](../README.md).

## How it fits together

```
Screen (components/)  ->  services/api.ts  ->  /api/portal (server)  ->  Neon database
```

The frontend never talks to the database. Every request goes through `services/api.ts`, and the server checks who is signed in before it answers.

Every page has its own address after `#`, such as `#/attendance/1/A`, so the phone's Back button moves between pages. `utils/router.ts` keeps the address, and `App.tsx` and `TeacherHome.tsx` choose the screen for it. The visit form is separate, at `/?visit`.

| Address | Page |
|---|---|
| `#/att`, `#/att/record` | Student attendance totals, and the daily record |
| `#/exams`, `#/events` | Exam timetable, and events |
| `#/feedback`, `#/feedback/write` | Messages, and writing one |
| `#/attendance/1/A` | Teacher: a year, then a section (also `marks`, `report`, `feedback`) |
| `#/marks/1/A/subject`, `#/marks/1/A/students` | Marks by subject, or by student |
| `#/exams/1`, `#/exams/1/add` | Exams of a year, and adding one |
| `#/notices`, `#/notices/add` | Notices, and adding one |
| `#/missed` | Periods not saved |
| `#/accounts`, `#/accounts/add`, `#/accounts/list` | HOD: teacher accounts and passwords |
| `#/visits`, `#/visits/scores`, `#/visits/replies` | HOD: visit report |

## Pages

### Sign-in

`components/LoginView.tsx`. The user picks **Student** or **Teacher**, then enters a username and password. A student's username is the register number. The HOD signs in under **Teacher**.

### Student and parent

The home screen is a grid of tiles. Each tile opens one page.

| Page | File | What it shows |
|---|---|---|
| Home | `components/HomeView.tsx` | Name, overall attendance, CGPA, the below 75% warning and the tiles |
| Marks | `components/MarksView.tsx` | Internal, model, unit and semester marks |
| Attendance | `components/AttendanceView.tsx` | Overall and subject-wise attendance |
| CGPA | `components/CgpaSummaryCard.tsx` | SGPA and CGPA |
| Arrears | `components/ArrearsCard.tsx` | Subjects still to be cleared |
| Exams | `components/ExamsView.tsx` | Exam timetable |
| Events | `components/EventsView.tsx` | Upcoming holidays, meetings and events |
| PTM | `components/PtmView.tsx` | The next parent-teacher meeting |
| Calendar | `components/CalendarView.tsx` | Present, absent and holiday days |
| Alerts | `components/AlertsView.tsx` | Warnings and notices for this student |
| Contacts | `components/MessagesView.tsx` | College staff phone numbers |
| Feedback | `components/FeedbackView.tsx` | Messages with the teachers |

### Teacher and HOD

`components/teacher/TeacherHome.tsx` is the home screen and opens each page. Attendance, Marks, Report and Feedback ask for a year, then a section, on separate pages.

| Page | File (in `components/teacher/`) | What it does |
|---|---|---|
| Missed attendance | `MissedAttendance.tsx` | Red warning for periods not saved; tap one to open it |
| Attendance | `AttendanceSheet.tsx` | Tap a student: blue is present, red is absent |
| Marks | `MarksSheet.tsx`, `ClassMarks.tsx` | Marks for one student, or one subject for the whole class |
| Report | `ReportSheet.tsx` | Attendance report, students below 75%, Excel (CSV) or PDF |
| Feedback | `FeedbackSheet.tsx` | Read and reply to parents |
| Exam timetable | `ExamsManager.tsx` | Add and delete exams |
| College notices | `NoticesManager.tsx` | Add and delete holidays, exams, PTM, sports and events |
| Accounts (HOD only) | `Accounts.tsx` | Add teachers, give them classes, reset passwords |
| Visit report (HOD only) | `../VisitReport.tsx` | Replies from the visit form |

### Visit feedback

`components/VisitFeedbackView.tsx`, at `/?visit`. Passed-out students fill it in without signing in.

## Shared parts

| File | What it does |
|---|---|
| `components/Header.tsx` | Top bar: college name, theme and menu button |
| `components/SideDrawer.tsx` | Side menu: language, change password, sign out |
| `components/ChangePassword.tsx` | Change password; shown first when a new password is required |
| `components/DynamicIsland.tsx` | The short pop-up message at the top, such as "Saved" |
| `components/MessageList.tsx` | The message thread used by both Feedback pages |

## Other files

| File | What it does |
|---|---|
| `main.tsx` | Starts React and registers the offline service worker |
| `App.tsx` | Chooses the screen, holds the session and loads the student's data |
| `services/api.ts` | Every call to the server, and the types of the replies |
| `types.ts` | Shared data types |
| `data/appText.ts` | English and Tamil text for sign-in, menu and teacher screens |
| `data/translations.ts` | English and Tamil text for student screens |
| `data/visitText.ts` | English and Tamil text for the visit form and its report |
| `data/collegeData.ts` | College name, period times, fixed holidays and contacts |
| `utils/attendance.ts` | Attendance percentage and the status of each day |
| `utils/date.ts` | Today's date in India |
| `utils/router.ts` | Page addresses and the Back button |
| `utils/push.ts` | Turns this device's notifications on and off |
| `utils/pwa.ts` | Installing the app and updating it |
| `utils/storage.ts` | What is kept on the phone: language, theme, sign-in and last student data |
| `utils/csv.ts` | Makes the Excel (CSV) download |
| `utils/marksCsv.ts` | Reads an uploaded marks file |
| `styles/app.css` | All styles, including dark theme and print layout |

Icons, the logo, the install settings and the service worker (`sw.js`) are in `../public/`.

## How the main flows work

**Sign-in.** `LoginView` sends the username and password. The server returns a token, which `utils/storage.ts` keeps on the phone. `App.tsx` then shows the teacher screens or the student screens. A user with a temporary password must change it first. Students and teachers stay signed in; the HOD (`admin`) is signed out when the app is closed, and after 12 hours at most.

**Taking attendance.**

1. Choose **Attendance**, then the year and section.
2. Pick the date, and the whole day or one period.
3. Everyone not yet recorded starts blue (present). Tap a student to turn them red (absent); tap again for blue.
4. Press **Save**. A box lists only the students marked absent (`ConfirmAbsent.tsx`).
5. Press **Save** in the box to record the attendance, or **Cancel** to go back and change it.

For the whole day, a student whose periods differ is shown without a colour and is left as they are unless tapped.

**Entering marks.** Choose **Marks**, the class, then a subject or a student. Type the marks and press **Save**. An empty box means the exam is not marked yet.

**Student view.** After sign-in, `App.tsx` loads the student's data once and reloads it on each return to Home. The last copy stays on the phone, so it can still be read without internet.

**Notifications.** `utils/push.ts` asks the browser for permission and gives the server this device's address. `public/sw.js` (the service worker) shows each notification, and a tap opens Attendance or Feedback.

## When you change something

- New screen for students: add its address in `renderPage` (`App.tsx`), a tile in `HomeView.tsx` and its name in `TabId` (`types.ts`).
- New screen for teachers: add its address in `page()` (`TeacherHome.tsx`).
- New server call: add it to `services/api.ts`.
- New text: add both English and Tamil.
- Check your change with `npm run build`.
