/**
 * Formats a Date object as YYYY-MM-DD in the server's local timezone.
 */
const formatLocalDate = (dateObj = new Date()) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

module.exports = {
  formatLocalDate,
};
