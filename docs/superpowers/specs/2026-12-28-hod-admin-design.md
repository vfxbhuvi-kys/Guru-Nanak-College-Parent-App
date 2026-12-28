# HOD login, password changes and attendance warnings

## Intent
The HOD runs the app: sees everything, manages accounts, and makes sure
attendance is entered every day.

## Approaches
1. **A new `hod` role with its own page, inside this app (chosen).** Each
   teacher gets a login, so a missed period has a name.
2. Keep one shared teacher login. Less work, but nobody can tell who missed.
3. Phone push notifications. Reaches a closed app, but needs extra setup.
   Left out for now.

## Design
- `admin` signs in with `1234` and must choose a new password before anything else.
- HOD can do everything a teacher can, reads visit feedback, creates teacher
  logins, gives each class one teacher, and resets any other password.
- A reset or new account gets a temporary password that must be changed at the next sign-in.
- Every signed-in user can change their own password (old, then new; at least 6 characters).
- A period (9:00, 10:00, 11:15, 12:15, 14:00) not saved one hour after it starts is "missed".
  The class's teacher sees a red warning until it is saved; the HOD sees all of them.
  Sundays and holidays do not count. It looks back 7 days, never before the teacher was given the class.
- Giving a class to a teacher does not limit which classes other teachers can open.
