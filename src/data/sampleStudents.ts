import type { ParentPortalDataset } from '../types';
import { COLLEGE_DATA } from './collegeData';

export interface SampleAccountSummary {
  reg: string;
  username: string;
  password: string;
  perspective: { en: string; ta: string };
  dataset: ParentPortalDataset;
}

const ARJUN_DATA: ParentPortalDataset = {
  ...COLLEGE_DATA,
  student: {
    name: { en: 'Arjun Karthik', ta: 'அர்ஜுன் கார்த்திக்' },
    initials: 'AK',
    dept: { en: 'B.B.A Business Administration', ta: 'பி.பி.ஏ வணிக நிர்வாகம்' },
    year: { en: 'Year 1 · Semester 1', ta: '1ஆம் ஆண்டு · செமஸ்டர் 1' },
    roll: '42',
    reg: '24BBA042',
  },
  subjects: [
    {
      code: 'BA101',
      en: 'Principles of Management',
      ta: 'மேலாண்மை கோட்பாடுகள்',
      credits: 4,
      grade: 'O',
      in: [47, 50],
      mo: [91, 100],
      un: [46, 50],
      sem: [92, 100],
      att: [46, 48],
    },
    {
      code: 'BA102',
      en: 'Financial Accounting',
      ta: 'நிதி கணக்கியல்',
      credits: 4,
      grade: 'O',
      in: [45, 50],
      mo: [88, 100],
      un: [45, 50],
      sem: [90, 100],
      att: [45, 48],
    },
    {
      code: 'BA103',
      en: 'Business Economics',
      ta: 'வணிகப் பொருளாதாரம்',
      credits: 4,
      grade: 'A+',
      in: [43, 50],
      mo: [84, 100],
      un: [42, 50],
      sem: [86, 100],
      att: [44, 48],
    },
    {
      code: 'BA104',
      en: 'Business Communication',
      ta: 'வணிகத் தொடர்பியல்',
      credits: 3,
      grade: 'O',
      in: [46, 50],
      mo: [90, 100],
      un: [47, 50],
      sem: [91, 100],
      att: [47, 48],
    },
    {
      code: 'BA105',
      en: 'Digital Marketing Basics',
      ta: 'டிஜிட்டல் சந்தைப்படுத்தல்',
      credits: 3,
      grade: 'A+',
      in: [44, 50],
      mo: [86, 100],
      un: [43, 50],
      sem: [88, 100],
      att: [45, 48],
    },
  ],
  semesters: [
    {
      sem: 1,
      label: { en: 'Sem 1', ta: 'செம் 1' },
      term: 'Dec 2026',
      sgpa: 9.05,
      cgpa: 9.05,
      credits: 18,
      status: 'new',
    },
  ],
  arrears: [],
  attendance: {
    condonationDays: 0,
    condonationNote: { en: 'No condonation needed', ta: 'சலுகை தேவையில்லை' },
    withheld: false,
  },
  absent: { '2026-11': [14], '2026-12': [] },
  absentPeriods: {
    '2026-11-14': [5],
  },
  classAvg: { in: 76, mo: 71, un: 74, sem: 73 },
  initialAlerts: [
    {
      id: 'ak-res-1',
      kind: 'result',
      title: {
        en: 'Semester 1 Honors Standing (SGPA 9.05)',
        ta: 'செமஸ்டர் 1 சிறப்புத் தேர்ச்சி (SGPA 9.05)',
      },
      body: {
        en: 'Arjun Karthik achieved 94% attendance and O/A+ grades across all 5 subjects.',
        ta: 'அர்ஜுன் கார்த்திக் 94% வருகையும் அனைத்துப் பாடங்களிலும் O/A+ தரமும் பெற்றுள்ளார்.',
      },
      time: 'Today · 10:00 AM',
      read: false,
      targetTab: 'marks',
    },
  ],
  ptmInfo: {
    date: { en: 'Friday, Dec 18, 2026', ta: 'வெள்ளி, டிசம்பர் 18, 2026' },
    time: { en: '1:00 PM – 3:00 PM', ta: 'மதியம் 1:00 – 3:00 மணி' },
    teacher: { en: 'Mr. Vigneshwaran (Class Teacher)', ta: 'திரு. விக்னேஸ்வரன் (வகுப்பு ஆசிரியர்)' },
    venue: { en: 'Commerce Block · Room 108', ta: 'வணிகவியல் கட்டிடம் · அறை 108' },
  },
  examTimetable: [
    {
      id: 'ak-ex-1',
      d: 'Dec 20',
      session: { en: 'FN · 10:00 AM – 1:00 PM', ta: 'காலை · 10:00 – 1:00' },
      code: 'BA101',
      subject: { en: 'Principles of Management', ta: 'மேலாண்மை கோட்பாடுகள்' },
      kind: 'semester',
      hall: { en: 'Commerce Block · Hall 02', ta: 'வணிகவியல் கட்டிடம் · அறை 02' },
      seat: 'C-42',
    },
    {
      id: 'ak-ex-2',
      d: 'Dec 22',
      session: { en: 'FN · 10:00 AM – 1:00 PM', ta: 'காலை · 10:00 – 1:00' },
      code: 'BA102',
      subject: { en: 'Financial Accounting', ta: 'நிதி கணக்கியல்' },
      kind: 'semester',
      hall: { en: 'Commerce Block · Hall 02', ta: 'வணிகவியல் கட்டிடம் · அறை 02' },
      seat: 'C-42',
    },
  ],
  contacts: [
    {
      role: { en: 'Head of Department (HOD)', ta: 'துறைத் தலைவர் (HOD)' },
      name: { en: 'Dr. Meenakshi Sundaram', ta: 'டாக்டர் மீனாட்சி சுந்தரம்' },
      phone: '+91 98400 11001',
      isMobile: true,
    },
    {
      role: { en: 'Class teacher', ta: 'வகுப்பு ஆசிரியர்' },
      name: { en: 'Mr. Vigneshwaran', ta: 'திரு. விக்னேஸ்வரன்' },
      phone: '+91 98400 11002',
      isMobile: true,
    },
    COLLEGE_DATA.contacts[2],
  ],
  teacherFb: [
    {
      s: 0,
      d: 'Dec 04',
      en: 'Excellent class leadership and consistent 94% attendance.',
      ta: 'வகுப்பில் சிறந்த தலைமைப் பண்பும் 94% வருகையும் பாராட்டுக்குரியது.',
    },
  ],
};

const SNEHA_DATA: ParentPortalDataset = {
  ...COLLEGE_DATA,
  student: {
    name: { en: 'Sneha Lakshmi', ta: 'சினேகா லட்சுமி' },
    initials: 'SL',
    dept: { en: 'B.Com General', ta: 'பி.காம் பொது' },
    year: { en: 'Year 3 · Semester 5', ta: '3ஆம் ஆண்டு · செமஸ்டர் 5' },
    roll: '108',
    reg: '22UCM108',
  },
  subjects: [
    {
      code: 'CM501',
      en: 'Corporate Accounting',
      ta: 'நிறுவன கணக்கியல்',
      credits: 4,
      grade: 'A+',
      in: [41, 50],
      mo: [78, 100],
      un: [40, 50],
      sem: [81, 100],
      att: [41, 48],
    },
    {
      code: 'CM502',
      en: 'Income Tax Law',
      ta: 'வருமான வரிச் சட்டம்',
      credits: 4,
      grade: 'A',
      in: [38, 50],
      mo: [72, 100],
      un: [37, 50],
      sem: [75, 100],
      att: [40, 48],
    },
    {
      code: 'CM503',
      en: 'Auditing & Assurance',
      ta: 'தணிக்கையியல்',
      credits: 4,
      grade: 'A',
      in: [39, 50],
      mo: [70, 100],
      un: [36, 50],
      sem: [74, 100],
      att: [39, 48],
    },
    {
      code: 'CM504',
      en: 'Company Law',
      ta: 'நிறுவனச் சட்டம்',
      credits: 3,
      grade: 'B+',
      in: [35, 50],
      mo: [65, 100],
      un: [34, 50],
      sem: [68, 100],
      att: [38, 48],
    },
    {
      code: 'CM505',
      en: 'Financial Management',
      ta: 'நிதி மேலாண்மை',
      credits: 3,
      grade: 'O',
      in: [45, 50],
      mo: [85, 100],
      un: [43, 50],
      sem: [88, 100],
      att: [44, 48],
    },
  ],
  semesters: [
    { sem: 1, label: { en: 'Sem 1', ta: 'செம் 1' }, term: 'Nov 2024', sgpa: 7.6, cgpa: 7.6, credits: 20, status: 'published' },
    { sem: 2, label: { en: 'Sem 2', ta: 'செம் 2' }, term: 'Apr 2025', sgpa: 7.9, cgpa: 7.75, credits: 20, status: 'published' },
    { sem: 3, label: { en: 'Sem 3', ta: 'செம் 3' }, term: 'Nov 2025', sgpa: 8.1, cgpa: 7.87, credits: 22, status: 'published' },
    { sem: 4, label: { en: 'Sem 4', ta: 'செம் 4' }, term: 'Apr 2026', sgpa: 8.35, cgpa: 7.99, credits: 20, status: 'published' },
    { sem: 5, label: { en: 'Sem 5', ta: 'செம் 5' }, term: 'Dec 2026', sgpa: 8.55, cgpa: 8.12, credits: 18, status: 'new' },
  ],
  arrears: [
    {
      id: 'sl-arr-1',
      code: 'CM302',
      sem: 3,
      subject: { en: 'Cost Accounting', ta: 'செலவு கணக்கியல்' },
      attempt: 1,
      status: 'cleared',
      clearedTerm: 'Apr 2026 (Grade A)',
      note: {
        en: 'Cleared with First Class — Eligible for campus placements',
        ta: 'முதல் வகுப்பில் தேர்ச்சி — வளாக வேலைவாய்ப்பிற்குத் தகுதி பெற்றவர்',
      },
    },
  ],
  attendance: {
    condonationDays: 1,
    condonationNote: {
      en: 'Approved for placement training workshop',
      ta: 'வேலைவாய்ப்புப் பயிற்சி முகாமிற்கு அங்கீகரிக்கப்பட்டது',
    },
    withheld: false,
  },
  absent: { '2026-11': [11, 20], '2026-12': [4] },
  absentPeriods: {
    '2026-12-04': [3, 4],
    '2026-11-20': [1, 2, 3, 4, 5],
    '2026-11-11': [2],
  },
  initialAlerts: [
    {
      id: 'sl-al-1',
      kind: 'result',
      title: {
        en: 'Final Year Sem 5 Results Released (CGPA 8.12)',
        ta: 'இறுதியாண்டு செம் 5 முடிவுகள் வெளியாகின (CGPA 8.12)',
      },
      body: {
        en: 'No active arrears. Eligible for December placement drive.',
        ta: 'நிலுவைத் தேர்வுகள் இல்லை. டிசம்பர் வேலைவாய்ப்பு முகாமிற்குத் தகுதி பெற்றுள்ளார்.',
      },
      time: 'Today · 11:20 AM',
      read: false,
      targetTab: 'marks',
    },
  ],
  ptmInfo: {
    date: { en: 'Friday, Dec 18, 2026', ta: 'வெள்ளி, டிசம்பர் 18, 2026' },
    time: { en: '1:00 PM – 3:00 PM', ta: 'மதியம் 1:00 – 3:00 மணி' },
    teacher: { en: 'Mrs. Priya Dharshini (Class Teacher)', ta: 'திருமதி பிரியா தர்ஷினி (வகுப்பு ஆசிரியர்)' },
    venue: { en: 'Commerce Wing · Room 302', ta: 'வணிகவியல் பிரிவு · அறை 302' },
  },
  examTimetable: [
    {
      id: 'sl-ex-1',
      d: 'Dec 21',
      session: { en: 'AN · 2:00 PM – 5:00 PM', ta: 'மதியம் · 2:00 – 5:00' },
      code: 'CM501',
      subject: { en: 'Corporate Accounting', ta: 'நிறுவன கணக்கியல்' },
      kind: 'semester',
      hall: { en: 'Commerce Wing · Hall 08', ta: 'வணிகவியல் பிரிவு · அறை 08' },
      seat: 'D-108',
    },
    {
      id: 'sl-ex-2',
      d: 'Dec 23',
      session: { en: 'AN · 2:00 PM – 5:00 PM', ta: 'மதியம் · 2:00 – 5:00' },
      code: 'CM502',
      subject: { en: 'Income Tax Law', ta: 'வருமான வரிச் சட்டம்' },
      kind: 'semester',
      hall: { en: 'Commerce Wing · Hall 08', ta: 'வணிகவியல் பிரிவு · அறை 08' },
      seat: 'D-108',
    },
  ],
  contacts: [
    {
      role: { en: 'Head of Department (HOD)', ta: 'துறைத் தலைவர் (HOD)' },
      name: { en: 'Dr. Ramesh Babu', ta: 'டாக்டர் ரமேஷ் பாபு' },
      phone: '+91 98400 22001',
      isMobile: true,
    },
    {
      role: { en: 'Class teacher', ta: 'வகுப்பு ஆசிரியர்' },
      name: { en: 'Mrs. Priya Dharshini', ta: 'திருமதி பிரியா தர்ஷினி' },
      phone: '+91 98400 22002',
      isMobile: true,
    },
    COLLEGE_DATA.contacts[2],
  ],
  teacherFb: [
    {
      s: 4,
      d: 'Dec 02',
      en: 'Strong performance in Financial Management case studies.',
      ta: 'நிதி மேலாண்மை ஆய்வுகளில் சிறப்பாகச் செயல்பட்டுள்ளார்.',
    },
  ],
};

const VIGNESH_DATA: ParentPortalDataset = {
  ...COLLEGE_DATA,
  student: {
    name: { en: 'Vignesh Kumar', ta: 'விக்னேஷ் குமார்' },
    initials: 'VK',
    dept: { en: 'B.Sc Electronics & Comm.', ta: 'பி.எஸ்சி மின்னணுவியல்' },
    year: { en: 'Year 2 · Semester 4', ta: '2ஆம் ஆண்டு · செமஸ்டர் 4' },
    roll: '29',
    reg: '23UEC029',
  },
  subjects: [
    {
      code: 'EC401',
      en: 'Digital Electronics',
      ta: 'டிஜிட்டல் மின்னணுவியல்',
      credits: 4,
      grade: 'B',
      in: [29, 50],
      mo: [54, 100],
      un: [27, 50],
      sem: [56, 100],
      att: [34, 48], // 71%
    },
    {
      code: 'EC402',
      en: 'Microprocessors',
      ta: 'நுண்செயலிகள்',
      credits: 4,
      grade: 'B+',
      in: [32, 50],
      mo: [60, 100],
      un: [31, 50],
      sem: [62, 100],
      att: [36, 48], // 75%
    },
    {
      code: 'EC403',
      en: 'Signals & Systems',
      ta: 'சமிக்ஞைகள் & அமைப்புகள்',
      credits: 4,
      grade: 'C',
      in: [22, 50],
      mo: [42, 100],
      un: [20, 50],
      sem: [45, 100],
      att: [28, 48], // 58%
    },
    {
      code: 'EC404',
      en: 'Control Systems',
      ta: 'கட்டுப்பாட்டு அமைப்புகள்',
      credits: 3,
      grade: 'B',
      in: [30, 50],
      mo: [55, 100],
      un: [28, 50],
      sem: [58, 100],
      att: [33, 48], // 69%
    },
    {
      code: 'MA406',
      en: 'Applied Mathematics',
      ta: 'பயன்பாட்டு கணிதம்',
      credits: 3,
      grade: 'C',
      in: [24, 50],
      mo: [44, 100],
      un: [21, 50],
      sem: [48, 100],
      att: [29, 48], // 60%
    },
  ],
  semesters: [
    { sem: 1, label: { en: 'Sem 1', ta: 'செம் 1' }, term: 'Nov 2025', sgpa: 6.4, cgpa: 6.4, credits: 20, status: 'published' },
    { sem: 2, label: { en: 'Sem 2', ta: 'செம் 2' }, term: 'Apr 2026', sgpa: 6.1, cgpa: 6.25, credits: 20, status: 'published' },
    { sem: 3, label: { en: 'Sem 3', ta: 'செம் 3' }, term: 'Nov 2026', sgpa: 6.35, cgpa: 6.28, credits: 22, status: 'published' },
    { sem: 4, label: { en: 'Sem 4', ta: 'செம் 4' }, term: 'Dec 2026', sgpa: 6.5, cgpa: 6.34, credits: 18, status: 'new' },
  ],
  arrears: [
    {
      id: 'vk-arr-1',
      code: 'EC201',
      sem: 2,
      subject: { en: 'Analog Circuits', ta: 'அனலாக் சுற்றுகள்' },
      attempt: 2,
      status: 'active',
      nextExamDate: 'Dec 27, 2026',
      note: {
        en: 'Evening remedial lab compulsory before Dec 25',
        ta: 'டிசம்பர் 25க்கு முன் மாலை சிறப்பு ஆய்வக வகுப்பு கட்டாயம்',
      },
    },
    {
      id: 'vk-arr-2',
      code: 'MA204',
      sem: 3,
      subject: { en: 'Transforms & PDE', ta: 'மாற்றங்கள் & PDE' },
      attempt: 1,
      status: 'active',
      nextExamDate: 'Dec 29, 2026',
      note: {
        en: 'Arrear fee paid · Exam hall ticket under attendance review',
        ta: 'நிலுவைத் தேர்வுக் கட்டணம் செலுத்தப்பட்டது · வருகை சரிபார்ப்பில் உள்ளது',
      },
    },
  ],
  attendance: {
    condonationDays: 0,
    condonationNote: {
      en: 'Parent meeting required for condonation approval',
      ta: 'வருகை சலுகைக்குப் பெற்றோர் சந்திப்பு அவசியம்',
    },
    withheld: true,
  },
  absent: {
    '2026-11': [2, 5, 10, 13, 18, 25],
    '2026-12': [1, 3, 8, 10],
  },
  absentPeriods: {
    '2026-12-10': [3, 4, 5],
    '2026-12-08': [1, 3, 5],
    '2026-12-03': [1, 2, 3, 4, 5],
    '2026-12-01': [3, 4],
    '2026-11-25': [1, 3, 5],
    '2026-11-18': [1, 2, 3, 4, 5],
  },
  initialAlerts: [
    {
      id: 'vk-al-1',
      kind: 'attendance_warn',
      title: {
        en: 'Urgent: Attendance Withheld (67% overall)',
        ta: 'அவசரம்: வருகை நிறுத்தி வைக்கப்பட்டுள்ளது (67%)',
      },
      body: {
        en: '4 subjects are below 75%. Parent must meet Class Teacher on Dec 18 (1–3 PM).',
        ta: '4 பாடங்களில் வருகை 75% கீழே உள்ளது. டிச 18 (1–3 மணி) ஆசிரியரைச் சந்திக்கவும்.',
      },
      time: 'Today · 08:45 AM',
      read: false,
      targetTab: 'att',
    },
    {
      id: 'vk-al-2',
      kind: 'arrear',
      title: {
        en: '2 Active Arrears (EC201 & MA204)',
        ta: '2 நிலுவைத் தேர்வுகள் (EC201 & MA204)',
      },
      body: {
        en: 'Arrear exams scheduled on Dec 27 and Dec 29.',
        ta: 'மறுதேர்வுகள் டிசம்பர் 27 மற்றும் 29 அன்று நடைபெறும்.',
      },
      time: 'Yesterday · 05:00 PM',
      read: false,
      targetTab: 'marks',
    },
  ],
  ptmInfo: {
    date: { en: 'Friday, Dec 18, 2026', ta: 'வெள்ளி, டிசம்பர் 18, 2026' },
    time: { en: '1:00 PM – 3:00 PM', ta: 'மதியம் 1:00 – 3:00 மணி' },
    teacher: { en: 'Mr. Aravind Raj (Class Teacher)', ta: 'திரு. அரவிந்த் ராஜ் (வகுப்பு ஆசிரியர்)' },
    venue: { en: 'Science Block · Room 112', ta: 'அறிவியல் கட்டிடம் · அறை 112' },
  },
  examTimetable: [
    {
      id: 'vk-ex-1',
      d: 'Dec 27',
      session: { en: 'AN · 2:00 PM – 5:00 PM', ta: 'மதியம் · 2:00 – 5:00' },
      code: 'EC201',
      subject: { en: 'Analog Circuits', ta: 'அனலாக் சுற்றுகள்' },
      kind: 'arrear',
      hall: { en: 'Exam Wing · Hall 05', ta: 'தேர்வுப் பிரிவு · அறை 05' },
      seat: 'E-29',
    },
    {
      id: 'vk-ex-2',
      d: 'Dec 29',
      session: { en: 'AN · 2:00 PM – 5:00 PM', ta: 'மதியம் · 2:00 – 5:00' },
      code: 'MA204',
      subject: { en: 'Transforms & PDE', ta: 'மாற்றங்கள் & PDE' },
      kind: 'arrear',
      hall: { en: 'Exam Wing · Hall 05', ta: 'தேர்வுப் பிரிவு · அறை 05' },
      seat: 'E-29',
    },
  ],
  contacts: [
    {
      role: { en: 'Head of Department (HOD)', ta: 'துறைத் தலைவர் (HOD)' },
      name: { en: 'Dr. Senthil Nathan', ta: 'டாக்டர் செந்தில் நாதன்' },
      phone: '+91 98400 33001',
      isMobile: true,
    },
    {
      role: { en: 'Class teacher', ta: 'வகுப்பு ஆசிரியர்' },
      name: { en: 'Mr. Aravind Raj', ta: 'திரு. அரவிந்த் ராஜ்' },
      phone: '+91 98400 33002',
      isMobile: true,
    },
    COLLEGE_DATA.contacts[2],
  ],
  teacherFb: [
    {
      s: 2,
      d: 'Dec 09',
      en: 'Frequent afternoon absences in Signals & Systems. Please monitor attendance daily.',
      ta: 'மதிய வகுப்புகளில் அடிக்கடி வராமல் உள்ளார். தினசரி வருகையைக் கவனிக்கவும்.',
    },
  ],
};

const DIVYA_DATA: ParentPortalDataset = {
  ...COLLEGE_DATA,
  student: {
    name: { en: 'Divya Darshini', ta: 'திவ்யா தர்ஷினி' },
    initials: 'DD',
    dept: { en: 'B.Sc Biotechnology', ta: 'பி.எஸ்சி உயிரித் தொழில்நுட்பம்' },
    year: { en: 'Year 1 · Semester 2', ta: '1ஆம் ஆண்டு · செமஸ்டர் 2' },
    roll: '15',
    reg: '24UBT015',
  },
  subjects: [
    {
      code: 'BT201',
      en: 'Cell Biology',
      ta: 'செல் உயிரியல்',
      credits: 4,
      grade: 'A',
      in: [39, 50],
      mo: [74, 100],
      un: [38, 50],
      sem: [76, 100],
      att: [41, 48], // 85%
    },
    {
      code: 'BT202',
      en: 'Microbiology',
      ta: 'நுண்ணுயிரியல்',
      credits: 4,
      grade: 'A+',
      in: [42, 50],
      mo: [80, 100],
      un: [41, 50],
      sem: [83, 100],
      att: [37, 48], // 77% near warning
    },
    {
      code: 'BT203',
      en: 'Biochemistry',
      ta: 'உயிர் வேதியியல்',
      credits: 4,
      grade: 'B+',
      in: [35, 50],
      mo: [66, 100],
      un: [34, 50],
      sem: [69, 100],
      att: [36, 48], // 75% near warning
    },
    {
      code: 'BT204',
      en: 'Genetics',
      ta: 'மரபியல்',
      credits: 3,
      grade: 'A',
      in: [40, 50],
      mo: [76, 100],
      un: [39, 50],
      sem: [78, 100],
      att: [40, 48], // 83%
    },
    {
      code: 'BT205',
      en: 'Bioinformatics',
      ta: 'உயிர் தகவலியல்',
      credits: 3,
      grade: 'A+',
      in: [43, 50],
      mo: [82, 100],
      un: [42, 50],
      sem: [84, 100],
      att: [42, 48], // 88%
    },
  ],
  semesters: [
    { sem: 1, label: { en: 'Sem 1', ta: 'செம் 1' }, term: 'May 2026', sgpa: 7.75, cgpa: 7.75, credits: 18, status: 'published' },
    { sem: 2, label: { en: 'Sem 2', ta: 'செம் 2' }, term: 'Dec 2026', sgpa: 8.04, cgpa: 7.9, credits: 18, status: 'new' },
  ],
  arrears: [],
  attendance: {
    condonationDays: 1,
    condonationNote: {
      en: 'Medical leave approved for 1 day',
      ta: '1 நாள் மருத்துவ விடுப்பு அங்கீகரிக்கப்பட்டது',
    },
    withheld: false,
  },
  absent: { '2026-11': [6, 19], '2026-12': [5] },
  absentPeriods: {
    '2026-12-05': [2, 3],
    '2026-11-19': [2, 3],
    '2026-11-06': [1, 2, 3, 4, 5],
  },
  initialAlerts: [
    {
      id: 'dd-al-1',
      kind: 'attendance_warn',
      title: {
        en: 'Near 75% Warning: Biochemistry (75%) & Microbiology (77%)',
        ta: '75% அருகில் எச்சரிக்கை: உயிர் வேதியியல் (75%) & நுண்ணுயிரியல் (77%)',
      },
      body: {
        en: 'Please avoid missing morning lab periods (P2 & P3).',
        ta: 'காலை ஆய்வக வகுப்புகளைத் (P2 & P3) தவறவிட வேண்டாம்.',
      },
      time: 'Today · 09:30 AM',
      read: false,
      targetTab: 'att',
    },
  ],
  ptmInfo: {
    date: { en: 'Friday, Dec 18, 2026', ta: 'வெள்ளி, டிசம்பர் 18, 2026' },
    time: { en: '1:00 PM – 3:00 PM', ta: 'மதியம் 1:00 – 3:00 மணி' },
    teacher: { en: 'Dr. Anitha Kumari (Class Teacher)', ta: 'டாக்டர் அனிதா குமாரி (வகுப்பு ஆசிரியர்)' },
    venue: { en: 'Life Sciences Block · Room 201', ta: 'உயிரியல் கட்டிடம் · அறை 201' },
  },
  examTimetable: [
    {
      id: 'dd-ex-1',
      d: 'Dec 20',
      session: { en: 'FN · 10:00 AM – 1:00 PM', ta: 'காலை · 10:00 – 1:00' },
      code: 'BT201',
      subject: { en: 'Cell Biology', ta: 'செல் உயிரியல்' },
      kind: 'semester',
      hall: { en: 'Life Sciences · Hall 04', ta: 'உயிரியல் கட்டிடம் · அறை 04' },
      seat: 'F-15',
    },
    {
      id: 'dd-ex-2',
      d: 'Dec 22',
      session: { en: 'FN · 10:00 AM – 1:00 PM', ta: 'காலை · 10:00 – 1:00' },
      code: 'BT202',
      subject: { en: 'Microbiology', ta: 'நுண்ணுயிரியல்' },
      kind: 'semester',
      hall: { en: 'Life Sciences · Hall 04', ta: 'உயிரியல் கட்டிடம் · அறை 04' },
      seat: 'F-15',
    },
  ],
  contacts: [
    {
      role: { en: 'Head of Department (HOD)', ta: 'துறைத் தலைவர் (HOD)' },
      name: { en: 'Dr. Padmavathi', ta: 'டாக்டர் பத்மாவதி' },
      phone: '+91 98400 44001',
      isMobile: true,
    },
    {
      role: { en: 'Class teacher', ta: 'வகுப்பு ஆசிரியர்' },
      name: { en: 'Dr. Anitha Kumari', ta: 'டாக்டர் அனிதா குமாரி' },
      phone: '+91 98400 44002',
      isMobile: true,
    },
    COLLEGE_DATA.contacts[2],
  ],
  teacherFb: [
    {
      s: 1,
      d: 'Dec 06',
      en: 'Very neat lab records; ensure full attendance in Microbiology practicals.',
      ta: 'ஆய்வகப் பதிவுகள் மிக நேர்த்தியாக உள்ளன; செய்முறை வகுப்புகளில் முழு வருகை தேவை.',
    },
  ],
};

export const SAMPLE_ACCOUNTS: SampleAccountSummary[] = [
  {
    reg: '23UCS017',
    username: '23UCS017',
    password: 'parent123',
    perspective: {
      en: 'Year 2 · CS · 1 Arrear + Near 75% Alert',
      ta: '2ஆம் ஆண்டு · CS · 1 நிலுவை + 75% எச்சரிக்கை',
    },
    dataset: COLLEGE_DATA,
  },
  {
    reg: '24BBA042',
    username: '24BBA042',
    password: 'parent123',
    perspective: {
      en: 'Year 1 · BBA · Top Performer (9.05 CGPA)',
      ta: '1ஆம் ஆண்டு · BBA · சிறப்புத் தேர்ச்சி (9.05 CGPA)',
    },
    dataset: ARJUN_DATA,
  },
  {
    reg: '22UCM108',
    username: '22UCM108',
    password: 'parent123',
    perspective: {
      en: 'Year 3 · B.Com · Final Year & Cleared Arrear',
      ta: '3ஆம் ஆண்டு · B.Com · இறுதியாண்டு (தேர்ச்சி)',
    },
    dataset: SNEHA_DATA,
  },
  {
    reg: '23UEC029',
    username: '23UEC029',
    password: 'parent123',
    perspective: {
      en: 'Year 2 · ECE · Attendance Withheld + 2 Arrears',
      ta: '2ஆம் ஆண்டு · ECE · வருகை நிறுத்தம் + 2 நிலுவை',
    },
    dataset: VIGNESH_DATA,
  },
  {
    reg: '24UBT015',
    username: '24UBT015',
    password: 'parent123',
    perspective: {
      en: 'Year 1 · Biotech · Borderline 75% Warning',
      ta: '1ஆம் ஆண்டு · Biotech · 75% எல்லை எச்சரிக்கை',
    },
    dataset: DIVYA_DATA,
  },
];

export const SAMPLE_DATASET_BY_REG: Record<string, ParentPortalDataset> =
  Object.fromEntries(SAMPLE_ACCOUNTS.map((acc) => [acc.reg, acc.dataset]));
