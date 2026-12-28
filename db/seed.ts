import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { hashPassword } from '../server/auth.js';

// Made-up sample data: 6 students in each BCA year/section, and placeholder subjects.
const FIRST = [
  ['Aarav', 'ஆரவ்'], ['Divya', 'திவ்யா'], ['Karthik', 'கார்த்திக்'], ['Priya', 'பிரியா'], ['Naveen', 'நவீன்'],
  ['Sneha', 'சினேகா'], ['Arun', 'அருண்'], ['Meena', 'மீனா'], ['Vignesh', 'விக்னேஷ்'], ['Lakshmi', 'லட்சுமி'],
  ['Surya', 'சூர்யா'], ['Anitha', 'அனிதா'], ['Dinesh', 'தினேஷ்'], ['Kavya', 'காவ்யா'], ['Harish', 'ஹரிஷ்'],
  ['Nandhini', 'நந்தினி'], ['Prakash', 'பிரகாஷ்'], ['Swathi', 'சுவாதி'],
];
const INITIALS = [['R', 'ர'], ['S', 'ச'], ['K', 'க']];

const SUBJECTS: Array<[number, string, string, number]> = [
  [1, 'Tamil', 'தமிழ்', 3], [1, 'English', 'ஆங்கிலம்', 3], [1, 'Programming in C', 'C நிரலாக்கம்', 4],
  [1, 'Digital Fundamentals', 'டிஜிட்டல் அடிப்படைகள்', 4], [1, 'Mathematics', 'கணிதம்', 4],
  [2, 'Data Structures', 'தரவு கட்டமைப்புகள்', 4], [2, 'Java Programming', 'ஜாவா நிரலாக்கம்', 4],
  [2, 'Computer Architecture', 'கணினி கட்டமைப்பு', 4], [2, 'Discrete Mathematics', 'தனிநிலைக் கணிதம்', 4],
  [2, 'English', 'ஆங்கிலம்', 3],
  [3, 'Computer Networks', 'கணினி வலையமைப்புகள்', 4], [3, 'Software Engineering', 'மென்பொருள் பொறியியல்', 4],
  [3, 'Web Technology', 'வலைத் தொழில்நுட்பம்', 4], [3, 'Python Programming', 'பைத்தான் நிரலாக்கம்', 4],
  [3, 'Operating Systems', 'இயக்க அமைப்புகள்', 4],
];

/** Password hashes are `scrypt$hex$hex`, and every other value here is a constant. */
export function seedStatements(teacherHash: string, studentHash: string, vpHash?: string, hodHash?: string): string[] {
  const subjects = SUBJECTS.map(([year, en, ta, credits], i) => {
    const position = i % 5;
    return `('BCA${year}0${position + 1}',${year},${position},'${en}','${ta}',${credits})`;
  });
  const names = FIRST.map(([en, ta]) => `['${en}','${ta}']`).join(',');
  const initials = INITIALS.map(([en, ta]) => `['${en}','${ta}']`).join(',');
  const principal = vpHash
    ? [
        `INSERT INTO users (username,password_hash,role,name_en,name_ta)
     VALUES ('viceprincipal','${vpHash}','vp','Vice Principal','துணை முதல்வர்') ON CONFLICT (username) DO NOTHING`,
      ]
    : [];
  // The HOD's first password is known, so it must be changed at the first sign-in.
  const hod = hodHash
    ? [
        `INSERT INTO users (username,password_hash,role,name_en,name_ta,must_change)
     VALUES ('admin','${hodHash}','hod','HOD','துறைத் தலைவர்',true) ON CONFLICT (username) DO NOTHING`,
      ]
    : [];
  return [
    ...principal,
    ...hod,
    `INSERT INTO users (username,password_hash,role,name_en,name_ta)
     VALUES ('teacher','${teacherHash}','teacher','Mrs. Kavitha','திருமதி கவிதா') ON CONFLICT (username) DO NOTHING`,
    `INSERT INTO subjects (code,class_year,position,en,ta,credits) VALUES ${subjects.join(',')} ON CONFLICT DO NOTHING`,
    `INSERT INTO users (username,password_hash,role,name_en,name_ta,class_year,section,roll_no)
     SELECT (27 - y)::text || 'BCA' || lpad((n + 1)::text, 3, '0'), '${studentHash}', 'student',
            (ARRAY[${names}])[n % 18 + 1][1] || ' ' || (ARRAY[${initials}])[n / 18 + 1][1],
            (ARRAY[${names}])[n % 18 + 1][2] || ' ' || (ARRAY[${initials}])[n / 18 + 1][2],
            y, substr('ABC', n / 6 + 1, 1), n % 6 + 1
     FROM generate_series(1, 3) AS y, generate_series(0, 17) AS n
     ON CONFLICT (username) DO NOTHING`,
  ];
}

// `DATABASE_URL=... TEACHER_PASSWORD=... STUDENT_PASSWORD=... npm run db:setup`
// Add VP_PASSWORD=... to create the vice principal's account.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { DATABASE_URL, TEACHER_PASSWORD, STUDENT_PASSWORD, VP_PASSWORD } = process.env;
  if (!DATABASE_URL || !TEACHER_PASSWORD || !STUDENT_PASSWORD) {
    throw new Error('Set DATABASE_URL, TEACHER_PASSWORD and STUDENT_PASSWORD.');
  }
  const db = new pg.Pool({ connectionString: DATABASE_URL });
  await db.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const vpHash = VP_PASSWORD ? hashPassword(VP_PASSWORD) : undefined;
  for (const sql of seedStatements(hashPassword(TEACHER_PASSWORD), hashPassword(STUDENT_PASSWORD), vpHash, hashPassword('1234'))) {
    await db.query(sql);
  }
  await db.end();
  console.log('Database ready.');
}
