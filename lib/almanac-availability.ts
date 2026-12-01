import {isAlmanacDate,formatVietnamDate} from './almanac-date';
import {parseRangeDate} from './almanac-ranges';
import type {PlannerDay} from './almanac-planner';

export interface Availability {schedule:'all'|'weekdays'|'weekends';hours:'all'|'daytime'|'custom';start:number;end:number;excluded:string[]}
export function parseAvailability(params:Record<string,unknown>):Availability {
  const schedule=params.lich??'all',hours=params.gio??'all';
  if(!['all','weekdays','weekends'].includes(schedule as string)||!['all','daytime','custom'].includes(hours as string))throw Error('Bộ lọc lịch trình không hợp lệ.');
  for(const key of ['batDau','ketThuc'])if(params[key]!==undefined&&(typeof params[key]!=='string'||!/^\d{1,2}$/.test(params[key] as string)))throw Error('Giờ lọc không hợp lệ.');
  const start=params.batDau===undefined?6:Number(params.batDau),end=params.ketThuc===undefined?18:Number(params.ketThuc);
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||start>23||end<1||end>24||start>=end)throw Error('Khung giờ phải nằm trong 0–24 giờ, giờ bắt đầu nhỏ hơn giờ kết thúc.');
  if(params.ban!==undefined&&(typeof params.ban!=='string'||params.ban.length>1600))throw Error('Danh sách ngày bận quá dài.');
  const tokens=String(params.ban??'').split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean);
  if(tokens.length>100)throw Error('Chọn tối đa 100 ngày bận.');
  const excluded=tokens.map(s=>parseRangeDate(s));
  if(excluded.some(d=>!d||!isAlmanacDate(d)))throw Error('Ngày bận cần đúng định dạng ngày/tháng/năm (1900–2100).');
  return {schedule:schedule as Availability['schedule'],hours:hours as Availability['hours'],start,end,excluded:[...new Set(excluded as string[])]};
}
export function availabilityQuery(value:Availability){
  return {lich:value.schedule,gio:value.hours,batDau:String(value.start),ketThuc:String(value.end),ban:value.excluded.map(formatVietnamDate).join(', ')};
}
const clock=(minutes:number)=>`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
export function matchingHours(day:PlannerDay,value:Availability){
  const start=value.hours==='all'?0:value.hours==='daytime'?360:value.start*60,end=value.hours==='all'?1440:value.hours==='daytime'?1080:value.end*60;
  return day.hourSlots.flatMap(slot=>{const from=Math.max(slot.from,start),to=Math.min(slot.to,end);return to>from?[`${slot.branch} ${clock(from)}–${clock(to)}`]:[];});
}
export function filterAvailability(days:PlannerDay[],value:Availability){
  return days.filter(day=>{
    const weekday=new Date(`${day.date}T12:00:00Z`).getUTCDay(),weekend=weekday===0||weekday===6;
    return !value.excluded.includes(day.date)&&(value.schedule==='all'||(value.schedule==='weekends'?weekend:!weekend))&&(value.hours==='all'||matchingHours(day,value).length>0);
  });
}
