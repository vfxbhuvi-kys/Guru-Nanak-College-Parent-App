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
