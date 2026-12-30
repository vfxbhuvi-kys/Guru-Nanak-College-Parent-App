CREATE TABLE IF NOT EXISTS users (
  id            serial PRIMARY KEY,
  username      text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role          text NOT NULL CHECK (role IN ('teacher', 'student')),
  name_en       text NOT NULL,
  name_ta       text NOT NULL,
  class_year    int CHECK (class_year BETWEEN 1 AND 3),
  section       text CHECK (section IN ('A', 'B', 'C')),
  roll_no       int,
  failed_count  int NOT NULL DEFAULT 0,
  locked_until  timestamptz,
  CHECK (role = 'teacher' OR (class_year IS NOT NULL AND section IS NOT NULL AND roll_no IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id    int NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS subjects (
  code       text PRIMARY KEY,
  class_year int NOT NULL CHECK (class_year BETWEEN 1 AND 3),
  position   int NOT NULL CHECK (position BETWEEN 0 AND 4),
  en         text NOT NULL,
  ta         text NOT NULL,
  credits    int NOT NULL,
  UNIQUE (class_year, position)
);

CREATE TABLE IF NOT EXISTS attendance (
  student_id int NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  day        date NOT NULL,
  period     int NOT NULL CHECK (period BETWEEN 1 AND 5),
  present    boolean NOT NULL,
  marked_by  int NOT NULL REFERENCES users (id),
  PRIMARY KEY (student_id, day, period)
);

CREATE TABLE IF NOT EXISTS marks (
  student_id   int NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  subject_code text NOT NULL REFERENCES subjects (code),
  internal     int CHECK (internal BETWEEN 0 AND 50),
  model        int CHECK (model BETWEEN 0 AND 100),
  unit         int CHECK (unit BETWEEN 0 AND 50),
  sem          int CHECK (sem BETWEEN 0 AND 100),
  PRIMARY KEY (student_id, subject_code)
);

-- One thread per student, read by that student's login (parent) and by teachers.
CREATE TABLE IF NOT EXISTS feedback (
  id           serial PRIMARY KEY,
  student_id   int NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  author_id    int NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  subject_code text REFERENCES subjects (code),
  body         text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at   timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS feedback_student ON feedback (student_id, id);

CREATE TABLE IF NOT EXISTS arrears (
  id           serial PRIMARY KEY,
  student_id   int NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  code         text NOT NULL,
  sem          int NOT NULL CHECK (sem BETWEEN 1 AND 6),
  name_en      text NOT NULL,
  name_ta      text NOT NULL,
  attempt      int NOT NULL CHECK (attempt > 0),
  status       text NOT NULL CHECK (status IN ('active', 'cleared')),
  next_exam    date,
  cleared_term text,
  note_en      text NOT NULL,
  note_ta      text NOT NULL,
  UNIQUE (student_id, code)
);

CREATE TABLE IF NOT EXISTS alerts (
  id         serial PRIMARY KEY,
  student_id int NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('result', 'absent', 'attendance_warn', 'arrear')),
  title_en   text NOT NULL,
  title_ta   text NOT NULL,
  body_en    text NOT NULL,
  body_ta    text NOT NULL,
  created_at timestamptz NOT NULL,
  is_read    boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS alerts_student ON alerts (student_id, created_at);

CREATE TABLE IF NOT EXISTS exams (
  id           serial PRIMARY KEY,
  class_year   int NOT NULL CHECK (class_year BETWEEN 1 AND 3),
  subject_code text NOT NULL REFERENCES subjects (code),
  exam_date    date NOT NULL,
  session      text NOT NULL CHECK (session IN ('FN', 'AN')),
  hall         text NOT NULL CHECK (char_length(hall) BETWEEN 1 AND 60),
  UNIQUE (class_year, exam_date, session)
);

CREATE TABLE IF NOT EXISTS notices (
  id         serial PRIMARY KEY,
  kind       text NOT NULL CHECK (kind IN ('holiday', 'exam', 'ptm', 'sports', 'cult')),
  day        date NOT NULL,
  title      text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  time_text  text NOT NULL DEFAULT '',
  venue      text NOT NULL DEFAULT '',
  created_by int NOT NULL REFERENCES users (id)
);

CREATE UNIQUE INDEX IF NOT EXISTS notices_one_holiday ON notices (day) WHERE kind = 'holiday';

-- This check is replaced so an existing database accepts staff without a class.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_check;
ALTER TABLE users ADD CONSTRAINT users_check
  CHECK (role <> 'student' OR (class_year IS NOT NULL AND section IS NOT NULL AND roll_no IS NOT NULL));

-- Feedback from passed-out students about a visit. Sent without signing in.
CREATE TABLE IF NOT EXISTS visit_feedback (
  id          serial PRIMARY KEY,
  name        text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  reg_no      text NOT NULL CHECK (char_length(reg_no) <= 20),
  passed_year int NOT NULL,
  department  text NOT NULL CHECK (char_length(department) BETWEEN 1 AND 60),
  purpose     text NOT NULL CHECK (purpose IN ('marksheet', 'tc', 'degree', 'other')),
  stops       jsonb NOT NULL,
  result      text NOT NULL CHECK (result IN ('got', 'again', 'not')),
  comment     text NOT NULL CHECK (char_length(comment) <= 1000),
  created_at  timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS visit_feedback_at ON visit_feedback (created_at);

-- The HOD (admin) role, forced password changes, and each class's responsible teacher.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('teacher', 'student', 'hod'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS teacher_classes (
  class_year int NOT NULL CHECK (class_year BETWEEN 1 AND 3),
  section    text NOT NULL CHECK (section IN ('A', 'B', 'C')),
  teacher_id int NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  since      date NOT NULL,
  PRIMARY KEY (class_year, section)
);

-- A device that asked for notifications. It goes when its sign-in does.
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint   text PRIMARY KEY,
  token_hash text NOT NULL REFERENCES sessions (token_hash) ON DELETE CASCADE,
  p256dh     text NOT NULL,
  auth       text NOT NULL,
  lang       text NOT NULL CHECK (lang IN ('en', 'ta'))
);
