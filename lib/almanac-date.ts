export const MIN_DATE = '1900-01-01';
export const MAX_DATE = '2100-12-31';
export const mod = (n: number, base: number) => ((n % base) + base) % base;

export function isAlmanacDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < MIN_DATE || value > MAX_DATE) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function vietnamToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const value = (name: string) => parts.find(p => p.type === name)!.value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

/** Presentation only: keep URLs and calendar calculations in ISO format. */
export function formatVietnamDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) throw new RangeError('Ngày hiển thị phải có định dạng YYYY-MM-DD');
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatVietnamDateTime(local: string): string {
  const [date, time] = local.split(' ');
  return `${time} ngày ${formatVietnamDate(date)}`;
}

export function dateFromVietnamFields(day: string, month: string, year: string): string | null {
  if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month) || !/^\d{4}$/.test(year)) return null;
  const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isAlmanacDate(date) ? date : null;
}
