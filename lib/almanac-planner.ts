import { getAlmanacDay } from './almanac';
import { isAlmanacDate, shiftDate } from './almanac-date';
import { ACTIVITY_RULES, type ActivityId, type ActivityAssessment } from './almanac-activities';

export const MAX_SEARCH_DAYS = 93;
export interface PlannerDay {
  date: string; weekday: string; lunar: string; canChi: string;
  assessment: ActivityAssessment; hours: string[]; boundary: string | null; version: string;
}
export function isActivity(value: unknown): value is ActivityId {
  return typeof value === 'string' && Object.hasOwn(ACTIVITY_RULES,value);
}
export function validateRange(from: string, to: string) {
  if (!isAlmanacDate(from) || !isAlmanacDate(to)) throw Error('Nhập ngày có thật trong khoảng năm 1900–2100.');
  if (from > to) throw Error('Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.');
  const count = Math.round((Date.parse(to+'T12:00:00Z')-Date.parse(from+'T12:00:00Z'))/86400000)+1;
  if (count > MAX_SEARCH_DAYS) throw Error(`Mỗi lần tìm tối đa ${MAX_SEARCH_DAYS} ngày. Hãy chia thành khoảng ngắn hơn.`);
  return count;
}
export function plannerDay(date: string, activity: ActivityId): PlannerDay {
  const day=getAlmanacDay(date);
  return {date,weekday:day.dayOfWeek,lunar:day.lunarFullText,canChi:day.canChiDay,
    assessment:day.assessments[activity],hours:day.gioHoangDao.map(h=>`${h.branch} ${h.branch==='Tý'?'00:00–01:00 và 23:00–24:00':h.timeRange}`),
    boundary:day.monthBoundary?.at || null,version:day.assessmentVersion};
}
export function searchDays(from: string, to: string, activity: ActivityId): PlannerDay[] {
  const count=validateRange(from,to);
  return Array.from({length:count},(_,i)=>plannerDay(shiftDate(from,i),activity));
}
export function comparisonDates(value: unknown): string[] {
  if (value === undefined) return [];
  const dates=typeof value==='string' ? [value] : value;
  if (!Array.isArray(dates) || dates.length>3 || dates.some(d=>typeof d!=='string'||!isAlmanacDate(d)))
    throw Error('Chọn tối đa 3 ngày có thật để so sánh.');
  return [...new Set(dates)] as string[];
}
