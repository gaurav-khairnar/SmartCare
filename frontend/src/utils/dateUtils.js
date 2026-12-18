/**
 * Formats a Date object as YYYY-MM-DD in the user's local timezone.
 */
export const formatLocalDate = (dateObj = new Date()) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Ensures a doctor's display name starts with "Dr." without duplicating the prefix.
 */
export const formatDoctorName = (name = '') => {
  if (!name) return '';
  return /^dr\.?\s/i.test(name) ? name : `Dr. ${name}`;
};
