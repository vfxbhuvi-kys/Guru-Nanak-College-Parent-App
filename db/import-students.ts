import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { hashPassword } from '../server/auth.js';
import type { Db } from '../server/db.js';

export interface CsvStudent {
  reg: string;
  name: string;
  section: 'A' | 'B' | 'C';
  rollNo: number;
}

// The 2025 batch is in its second year in 2026-27.
const CLASS_YEAR = 2;

// The list has no section column. It is three alphabetical blocks by S.No:
// 1-47, 48-93 and 94 onwards (late admissions are at the end).
const sectionFor = (serial: number) => (serial <= 47 ? 'A' : serial <= 93 ? 'B' : 'C');

export function parseStudents(csv: string): CsvStudent[] {
  const sizes = { A: 0, B: 0, C: 0 };
  return [...csv.matchAll(/^(\d+),(\d{13}),([^,\r\n]+)/gm)].map(([, serial, reg, name]) => {
    const section = sectionFor(Number(serial));
    return { reg, name: name.trim().replace(/\s+/g, ' '), section, rollNo: ++sizes[section] };
  });
}

/** Adds the students who are not there yet. An existing account is never changed. */
export async function importStudents(db: Db, students: CsvStudent[], password: string): Promise<number> {
  const added = await db.query(
    `INSERT INTO users (username, password_hash, role, name_en, name_ta, class_year, section, roll_no)
     SELECT s.reg, s.hash, 'student', s.name, s.name, $1, s.section, s.roll_no
     FROM unnest($2::text[], $3::text[], $4::text[], $5::text[], $6::int[]) AS s(reg, hash, name, section, roll_no)
     ON CONFLICT (username) DO NOTHING
     RETURNING id`,
    [
      CLASS_YEAR,
      students.map((s) => s.reg),
      students.map(() => hashPassword(password)),
      students.map((s) => s.name),
      students.map((s) => s.section),
      students.map((s) => s.rollNo),
    ]
  );
  return added.rows.length;
}

// `DATABASE_URL=... STUDENT_PASSWORD=... npm run db:import -- students.csv`
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { DATABASE_URL, STUDENT_PASSWORD } = process.env;
  const file = process.argv[2];
  if (!DATABASE_URL || !STUDENT_PASSWORD || !file) {
    throw new Error('Set DATABASE_URL and STUDENT_PASSWORD, and give the CSV file path.');
  }
  const students = parseStudents(readFileSync(file, 'utf8'));
  const db = new pg.Pool({ connectionString: DATABASE_URL });
  await db.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const added = await importStudents(db, students, STUDENT_PASSWORD);
  await db.end();
  console.log(`${students.length} students in the file, ${added} added, ${students.length - added} already there.`);
}
