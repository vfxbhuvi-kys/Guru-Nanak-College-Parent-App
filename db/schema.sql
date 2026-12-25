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
