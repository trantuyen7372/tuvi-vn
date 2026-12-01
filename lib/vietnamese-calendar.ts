import { ShouXingUtil as Astronomy, Solar } from 'lunar-typescript';
import { isAlmanacDate, mod } from './almanac-date';
export { MIN_DATE, MAX_DATE, isAlmanacDate, vietnamToday, shiftDate, mod } from './almanac-date';

// Astronomy: lunar-typescript 1.8.6 (MIT), ShouXing ephemeris. All civil
// rounding here uses UTC+7, independently of the library's Chinese calendar.
const J2000 = 2451545;
const ZONE = 7 / 24;
const TAU = Math.PI * 2;

export function julianDay(date: string): number {
  return Date.parse(`${date}T00:00:00Z`) / 86400000 + 2440588;
}

function moonDay(cycle: number): number {
  const tt = Astronomy.msaLonT(cycle * TAU) * 36525;
  return Math.floor(J2000 + tt - Astronomy.dtT(tt) + ZONE + 0.5);
}

function solarSectorAtMidnight(day: number): number {
  const utc = day - 0.5 - ZONE - J2000;
  const longitude = Astronomy.saLon((utc + Astronomy.dtT(utc)) / 36525, -1);
  return Math.floor(mod(longitude, TAU) / (Math.PI / 6));
}

function winterAnchor(year: number): number {
  // 270° (winter solstice), continuous longitude measured from J2000.
  const local = Astronomy.qiAccurate((year - 1999) * TAU + 1.5 * Math.PI) - 1 / 24;
  const solsticeDay = Math.floor(J2000 + local + 0.5);
  let cycle = Math.floor((solsticeDay - 2451551) / 29.5306);
  while (moonDay(cycle + 1) <= solsticeDay) cycle++;
  while (moonDay(cycle) > solsticeDay) cycle--;
  return cycle;
}

interface LunarMonth { start: number; end: number; month: number; year: number; leap: boolean }
const yearCache = new Map<number, LunarMonth[]>();
function lunarMonths(anchorYear: number): LunarMonth[] {
  const cached = yearCache.get(anchorYear);
  if (cached) return cached;
  const first = winterAnchor(anchorYear), next = winterAnchor(anchorYear + 1);
  const starts = Array.from({ length: next - first + 1 }, (_, i) => moonDay(first + i));
  let leapIndex = -1;
  if (next - first === 13) {
    leapIndex = starts.findIndex((start, i) => i > 0 && i < starts.length - 1 &&
      solarSectorAtMidnight(start) === solarSectorAtMidnight(starts[i + 1]));
    if (leapIndex < 0) throw new Error('Không xác định được tháng nhuận');
  }
  const months = starts.slice(0, -1).map((start, i) => {
    const offset = i - (leapIndex >= 0 && i >= leapIndex ? 1 : 0);
    const month = mod(10 + offset, 12) + 1;
    return { start, end: starts[i + 1], month, year: month >= 11 ? anchorYear : anchorYear + 1, leap: i === leapIndex };
  });
  yearCache.set(anchorYear, months);
  return months;
}

export function vietnamLunar(date: string) {
  if (!isAlmanacDate(date)) throw new RangeError('Ngày phải hợp lệ trong khoảng 1900–2100');
  const year = Number(date.slice(0, 4)), jd = julianDay(date);
  const month = [...lunarMonths(year - 1), ...lunarMonths(year)]
    .find(m => m.start <= jd && jd < m.end)!;
  return { day: jd - month.start + 1, month: month.month, year: month.year, leap: month.leap };
}

export function vietnamLunarMonthLength(date:string):number {
  if(!isAlmanacDate(date))throw new RangeError('Ngày phải hợp lệ trong khoảng 1900–2100');
  const year=Number(date.slice(0,4)),jd=julianDay(date);
  const month=[...lunarMonths(year-1),...lunarMonths(year)].find(m=>m.start<=jd&&jd<m.end)!;
  return month.end-month.start;
}

/** Inverse of the Vietnamese UTC+7 calendar, including the partial lunar year
 * 1899 covered by January 1900. Never silently substitute a regular/leap month. */
export function solarFromVietnamLunar(input:{day:number;month:number;year:number;leap:boolean}):string {
  const {day,month,year,leap}=input;
  if(!Number.isInteger(day)||day<1||day>30||!Number.isInteger(month)||month<1||month>12||!Number.isInteger(year)||year<1899||year>2100||typeof leap!=='boolean')throw new RangeError('Kiểm tra ngày âm (1–30), tháng (1–12) và năm (1899–2100).');
  const period=[...lunarMonths(year-1),...lunarMonths(year)].find(m=>m.year===year&&m.month===month&&m.leap===leap);
  if(!period)throw new RangeError(`Năm ${year} không có tháng ${month}${leap?' nhuận':''}. Hãy kiểm tra lại lựa chọn tháng nhuận.`);
  if(day>period.end-period.start)throw new RangeError(`Tháng ${month}${leap?' nhuận':''} năm ${year} chỉ có ${period.end-period.start} ngày, không có ngày ${day}.`);
  const date=new Date((period.start+day-1-2440588)*86400000).toISOString().slice(0,10);
  if(!isAlmanacDate(date))throw new RangeError('Ngày dương tương ứng nằm ngoài khoảng hỗ trợ 01/01/1900–31/12/2100.');
  return date;
}

export const SOLAR_TERMS = ['Xuân phân', 'Thanh minh', 'Cốc vũ', 'Lập hạ', 'Tiểu mãn', 'Mang chủng',
  'Hạ chí', 'Tiểu thử', 'Đại thử', 'Lập thu', 'Xử thử', 'Bạch lộ', 'Thu phân', 'Hàn lộ', 'Sương giáng',
  'Lập đông', 'Tiểu tuyết', 'Đại tuyết', 'Đông chí', 'Tiểu hàn', 'Đại hàn', 'Lập xuân', 'Vũ thủy', 'Kinh trập'];

export function solarTerm(date: string, hour = 12) {
  // Daily almanac uses the term at noon in Vietnam; exact boundaries are shown.
  const utc = julianDay(date) - 0.5 - ZONE + hour / 24 - J2000;
  const longitude = Astronomy.saLon((utc + Astronomy.dtT(utc)) / 36525, -1);
  const step = Math.floor(longitude / (Math.PI / 12));
  const start = Astronomy.qiAccurate(step * Math.PI / 12) - 1 / 24;
  const end = Astronomy.qiAccurate((step + 1) * Math.PI / 12) - 1 / 24;
  const format = (local: number) => new Date((J2000 + local - 2440587.5) * 86400000)
    .toISOString().slice(0, 19).replace('T', ' ');
  return { name: SOLAR_TERMS[mod(step, 24)], start: format(start).slice(0,16), end: format(end).slice(0,16),
    startAt: format(start), endAt: format(end),
    monthBranch: mod(Math.floor((mod(step, 24) + 3) / 2) + 2, 12) };
}

/** Source calendar runs in UTC+8; shift the instant, never the Vietnamese day pillar. */
export function sourceMonthAt(date: string, seconds: number): string {
  const china = new Date(Date.parse(`${date}T00:00:00Z`) + (seconds + 3600) * 1000);
  return Solar.fromYmdHms(china.getUTCFullYear(), china.getUTCMonth()+1, china.getUTCDate(),
    china.getUTCHours(), china.getUTCMinutes(), china.getUTCSeconds()).getLunar().getMonthInGanZhiExact();
}

export function sourcePeriods(date: string) {
  const before = sourceMonthAt(date, 0), after = sourceMonthAt(date, 86399);
  if (before === after) return { boundary: null, periods: [{ from: '00:00:00', to: '24:00:00', month: before }] };
  const at = solarTerm(date, 0).endAt;
  if (at.slice(0,10) !== date) throw new Error('Thời điểm đổi tháng tiết khí không khớp ngày tra cứu');
  return { boundary: { at, before, after }, periods: [
    { from: '00:00:00', to: at.slice(11), month: before },
    { from: at.slice(11), to: '24:00:00', month: after },
  ] };
}
