/**
 * Formats current or specified date in Asia/Taipei timezone (YYYY-MM-DD)
 */
export function getTaipeiDateString(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

/**
 * Returns current or specified date's ISO Year-Week string (e.g. 2026-W34) in Asia/Taipei
 */
export function getTaipeiYearWeek(date: Date = new Date()): string {
  // Convert date to Taipei time representation
  const taipeiStr = date.toLocaleString('en-US', { timeZone: 'Asia/Taipei' });
  const taipeiDate = new Date(taipeiStr);

  const d = new Date(Date.UTC(taipeiDate.getFullYear(), taipeiDate.getMonth(), taipeiDate.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);

  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Formats timestamp to readable Taiwan datetime
 */
export function formatTaipeiDateTime(timestamp: number): string {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return new Intl.DateTimeFormat('zh-TW', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

/**
 * Calculates remaining time until today's 24:00 (Midnight 00:00:00) in Asia/Taipei
 */
export function getTimeUntilTaipeiMidnight(): {
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
  totalSeconds: number;
  todayDateStr: string;
} {
  const now = new Date();
  const taipeiTimeStr = now.toLocaleString('en-US', { timeZone: 'Asia/Taipei' });
  const taipeiDate = new Date(taipeiTimeStr);

  const nextMidnight = new Date(taipeiDate);
  nextMidnight.setHours(24, 0, 0, 0);

  const diffMs = nextMidnight.getTime() - taipeiDate.getTime();
  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000));

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const formatted = `${String(hours).padStart(2, '0')}時 ${String(minutes).padStart(2, '0')}分 ${String(seconds).padStart(2, '0')}秒`;

  return {
    hours,
    minutes,
    seconds,
    formatted,
    totalSeconds,
    todayDateStr: getTaipeiDateString(now),
  };
}
