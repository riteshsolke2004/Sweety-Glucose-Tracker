const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Returns today's local calendar date in YYYY-MM-DD format without UTC shift.
 */
export const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Shifts a YYYY-MM-DD string by the given number of days using UTC calendar math.
 */
export const shiftDateString = (dateStr, daysDelta) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + daysDelta));
  return shifted.toISOString().slice(0, 10);
};

/**
 * Formats YYYY-MM-DD as "15 Oct 2026".
 */
export const formatDisplayDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') {
    return '';
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) {
    return dateStr;
  }
  return `${day} ${SHORT_MONTHS[month - 1]} ${year}`;
};

/**
 * Formats YYYY-MM-DD as "15 Oct" for compact chart axes.
 */
export const formatShortDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') {
    return '';
  }
  const [, month, day] = dateStr.split('-').map(Number);
  if (!month || !day) {
    return dateStr;
  }
  return `${day} ${SHORT_MONTHS[month - 1]}`;
};

/**
 * Formats an inclusive date range cleanly for report headers.
 */
export const formatDateRangeLabel = (startDate, endDate) => {
  if (!startDate) {
    return '';
  }
  if (!endDate || startDate === endDate) {
    return formatDisplayDate(startDate);
  }
  return `${formatDisplayDate(startDate)} – ${formatDisplayDate(endDate)}`;
};

/**
 * Extracts the first name from a user's full name for greetings.
 */
export const getFirstName = (fullName = '') => {
  const first = fullName.trim().split(/\s+/)[0];
  return first || 'there';
};
