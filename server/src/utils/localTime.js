const formats = new Map();

function formatFor(timeZone) {
  if (!formats.has(timeZone)) {
    const options = { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    formats.set(timeZone, new Intl.DateTimeFormat('en-GB', options));
  }
  return formats.get(timeZone);
}

/** Minutes after midnight at this moment, on a clock in this time zone. */
export function localMinuteOf(date, timeZone) {
  const [hours, minutes] = formatFor(timeZone).format(date).split(':').map(Number);
  return hours * 60 + minutes;
}
