import type { Dept, Purpose, Rating, VisitResult } from '../services/api';

export const DEPTS: Dept[] = ['office', 'exam', 'accounts', 'library', 'department', 'principal', 'other'];
export const PURPOSES: Purpose[] = ['marksheet', 'tc', 'degree', 'other'];
export const RATINGS: Array<[Rating, string]> = [['good', '😀'], ['okay', '😐'], ['bad', '😞']];
export const RESULTS: VisitResult[] = ['got', 'again', 'not'];

interface VisitText {
  title: string;
  intro: string;
  name: string;
  department: string;
  passedYear: string;
  chooseYear: string;
  regNo: string;
  optional: string;
  purposeQ: string;
  purpose: Record<Purpose, string>;
  deptQ: string;
  dept: Record<Dept, string>;
  trail: string;
  trailEmpty: string;
  rating: Record<Rating, string>;
  resultQ: string;
  result: Record<VisitResult, string>;
  comment: string;
  send: string;
  sending: string;
  missing: string;
  tooMany: string;
  thanks: string;
  pass: string;
  another: string;
  // Vice principal
  report: string;
  replies: string;
  notSameDay: string;
  scorecard: string;
  from: string;
  to: string;
  noReplies: string;
  scan: string;
  printQr: string;
}

export const VISIT_TEXT: Record<'en' | 'ta', VisitText> = {
  en: {
    title: 'How was your visit?',
    intro: 'For passed-out students. It takes about a minute.',
    name: 'Your name',
    department: 'Department you studied',
    passedYear: 'Passed-out year',
    chooseYear: 'Choose a year',
    regNo: 'Register number',
    optional: 'optional',
    purposeQ: 'What did you come for?',
    purpose: { marksheet: 'Mark sheet', tc: 'Transfer certificate', degree: 'Degree certificate', other: 'Something else' },
    deptQ: 'Which departments did you go to?',
    dept: {
      office: 'Office', exam: 'Examination cell', accounts: 'Accounts and fees', library: 'Library',
      department: 'My department', principal: "Principal's office", other: 'Other',
    },
    trail: 'Your visit trail',
    trailEmpty: 'Choose a department above to start your trail.',
    rating: { good: 'Good', okay: 'Okay', bad: 'Bad' },
    resultQ: 'Did you get what you came for?',
    result: { got: 'Yes, today', again: 'Told to come again', not: 'No' },
    comment: 'Anything else to tell us?',
    send: 'Send feedback',
    sending: 'Sending…',
    missing: 'Fill in every box, pick a department and rate each stop.',
    tooMany: 'Too many replies just now. Please try again in an hour.',
    thanks: 'Feedback sent. Thank you.',
    pass: 'Visit pass',
    another: 'Fill another form',
    report: 'Visit feedback',
    replies: 'Replies',
    notSameDay: 'Did not get it the same day',
    scorecard: 'Departments, most complaints first',
    from: 'From',
    to: 'To',
    noReplies: 'No feedback for these dates.',
    scan: 'Scan to tell us about your visit',
    printQr: 'Print QR poster',
  },
  ta: {
    title: 'உங்கள் வருகை எப்படி இருந்தது?',
    intro: 'படிப்பு முடித்த மாணவர்களுக்கு. ஒரு நிமிடம் போதும்.',
    name: 'உங்கள் பெயர்',
    department: 'நீங்கள் படித்த துறை',
    passedYear: 'படிப்பு முடித்த ஆண்டு',
    chooseYear: 'ஆண்டைத் தேர்ந்தெடுக்கவும்',
    regNo: 'பதிவு எண்',
    optional: 'விரும்பினால்',
    purposeQ: 'எதற்காக வந்தீர்கள்?',
    purpose: { marksheet: 'மதிப்பெண் சான்றிதழ்', tc: 'மாற்றுச் சான்றிதழ்', degree: 'பட்டச் சான்றிதழ்', other: 'வேறு' },
    deptQ: 'எந்தத் துறைகளுக்குச் சென்றீர்கள்?',
    dept: {
      office: 'அலுவலகம்', exam: 'தேர்வுப் பிரிவு', accounts: 'கணக்கு மற்றும் கட்டணம்', library: 'நூலகம்',
      department: 'என் துறை', principal: 'முதல்வர் அலுவலகம்', other: 'பிற',
    },
    trail: 'உங்கள் வருகைப் பாதை',
    trailEmpty: 'பாதையைத் தொடங்க மேலே ஒரு துறையைத் தேர்ந்தெடுக்கவும்.',
    rating: { good: 'நன்று', okay: 'பரவாயில்லை', bad: 'மோசம்' },
    resultQ: 'வந்த வேலை முடிந்ததா?',
    result: { got: 'ஆம், இன்றே', again: 'மீண்டும் வரச் சொன்னார்கள்', not: 'இல்லை' },
    comment: 'வேறு ஏதேனும் சொல்ல வேண்டுமா?',
    send: 'கருத்தை அனுப்பு',
    sending: 'அனுப்புகிறது…',
    missing: 'எல்லாக் கட்டங்களையும் நிரப்பி, ஒவ்வொரு துறையையும் மதிப்பிடவும்.',
    tooMany: 'இப்போது அதிகமான பதில்கள். ஒரு மணி நேரம் கழித்து முயலவும்.',
    thanks: 'கருத்து அனுப்பப்பட்டது. நன்றி.',
    pass: 'வருகைச் சீட்டு',
    another: 'மற்றொரு படிவம்',
    report: 'வருகைக் கருத்துகள்',
    replies: 'பதில்கள்',
    notSameDay: 'அன்றே கிடைக்காதவர்கள்',
    scorecard: 'துறைகள், அதிக குறைகள் முதலில்',
    from: 'முதல்',
    to: 'வரை',
    noReplies: 'இந்தத் தேதிகளில் கருத்து இல்லை.',
    scan: 'உங்கள் வருகை பற்றிச் சொல்ல ஸ்கேன் செய்யுங்கள்',
    printQr: 'QR சுவரொட்டியை அச்சிடு',
  },
};
