import { getAlmanacDay, type AlmanacDay } from './almanac';
import { isAlmanacDate, shiftDate, MAX_DATE } from './almanac-date';
import { ACTIVITY_RULES, type ActivityId, type ActivityAssessment } from './almanac-activities';

import { validateRange } from './almanac-ranges';
export { MAX_SEARCH_DAYS, validateRange } from './almanac-ranges';
export interface PlannerDay {
  date: string; weekday: string; lunar: string; canChi: string;
  assessment: ActivityAssessment; hours: string[]; boundary: string | null; version: string;
}
export function isActivity(value: unknown): value is ActivityId {
  return typeof value === 'string' && Object.hasOwn(ACTIVITY_RULES,value);
}
export function plannerDay(date: string, activity: ActivityId): PlannerDay {
  return toPlannerDay(getAlmanacDay(date),activity);
}
function toPlannerDay(day:AlmanacDay,activity:ActivityId):PlannerDay{
  return {date:day.solarDate,weekday:day.dayOfWeek,lunar:day.lunarFullText,canChi:day.canChiDay,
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

export interface AlternativeDays { until:string; searched:number; byActivity:Record<ActivityId,PlannerDay[]> }
/** One bounded pass for all activities; no score and no partial-day positives. */
export function alternativeDays(date:string):AlternativeDays{
  if(!isAlmanacDate(date))throw Error('Ngày không hợp lệ.');
  const ids=Object.keys(ACTIVITY_RULES) as ActivityId[];
  const byActivity=Object.fromEntries(ids.map(id=>[id,[]])) as unknown as Record<ActivityId,PlannerDay[]>;
  const until=shiftDate(date,90)>MAX_DATE?MAX_DATE:shiftDate(date,90);
  let searched=0;
  for(let current=shiftDate(date,1);current<=until;current=shiftDate(current,1)){
    const day=getAlmanacDay(current);searched++;
    for(const id of ids)if(byActivity[id].length<3&&day.assessments[id].status==='recommended')byActivity[id].push(toPlannerDay(day,id));
    if(ids.every(id=>byActivity[id].length===3))break;
  }
  return {until,searched,byActivity};
}
