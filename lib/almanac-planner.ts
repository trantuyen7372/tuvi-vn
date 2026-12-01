import { getAlmanacDay, type AlmanacDay } from './almanac';
import { isAlmanacDate, shiftDate, MAX_DATE } from './almanac-date';
import { ACTIVITY_RULES, type ActivityId, type ActivityAssessment } from './almanac-activities';

import {ALMANAC_ASSESSMENT_VERSION} from './almanac-version';
import { validateRange } from './almanac-ranges';
export { MAX_SEARCH_DAYS, validateRange } from './almanac-ranges';
export interface PlannerDay {
  date: string; weekday: string; lunar: string; canChi: string;
  assessment: ActivityAssessment; hours: string[]; boundary: string | null; version: string;
  hourSlots: {from:number;to:number;branch:string}[];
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
    hourSlots:day.gioHoangDao.flatMap(h=>{const index=['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'].indexOf(h.branch);return index===0?[{from:0,to:60,branch:h.branch},{from:1380,to:1440,branch:h.branch}]:[{from:index*120-60,to:index*120+60,branch:h.branch}];}),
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

export interface AlternativeDays {date:string;activity:ActivityId;version:string;until:string;searched:number;days:{date:string;weekday:string;reason:string;boundary:boolean}[]}
const alternativeCache=new Map<string,AlternativeDays>();
/** Only the requested activity; compact public data, no partial-day positives. */
export function alternativeDays(date:string,activity:ActivityId):AlternativeDays{
  if(!isAlmanacDate(date))throw Error('Ngày không hợp lệ.');
  if(!isActivity(activity))throw Error('Công việc không hợp lệ.');
  const key=`${date}:${activity}`,cached=alternativeCache.get(key);
  if(cached){alternativeCache.delete(key);alternativeCache.set(key,cached);return structuredClone(cached);}
  const until=shiftDate(date,90)>MAX_DATE?MAX_DATE:shiftDate(date,90);
  const days:AlternativeDays['days']=[];let searched=0;
  for(let current=shiftDate(date,1);current<=until;current=shiftDate(current,1)){
    const day=getAlmanacDay(current);searched++;
    if(day.assessments[activity].status==='recommended')days.push({date:current,weekday:day.dayOfWeek,reason:day.assessments[activity].periods[0].reasons[0],boundary:!!day.monthBoundary});
    if(days.length===3)break;
  }
  const result={date,activity,version:ALMANAC_ASSESSMENT_VERSION,until,searched,days};
  if(alternativeCache.size>=128)alternativeCache.delete(alternativeCache.keys().next().value!);
  alternativeCache.set(key,result);return structuredClone(result);
}
