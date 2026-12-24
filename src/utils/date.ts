/** Today at the college (India), as YYYY-MM-DD. */
export const collegeToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
