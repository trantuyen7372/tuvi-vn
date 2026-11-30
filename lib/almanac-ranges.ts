import {dateFromVietnamFields,isAlmanacDate,MAX_DATE,shiftDate} from './almanac-date';
export const MAX_SEARCH_DAYS=93;
export const RANGE_PRESETS=[{id:'7',label:'7 ngày tới'},{id:'30',label:'30 ngày tới'},{id:'90',label:'90 ngày tới'},{id:'nextMonth',label:'Tháng sau'}] as const;
export type RangePreset=typeof RANGE_PRESETS[number]['id'];
export function parseRangeDate(value:string):string|null{
  if(isAlmanacDate(value))return value;
  const match=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  return match?dateFromVietnamFields(match[1],match[2],match[3]):null;
}
export function rangePreset(value:unknown,today:string):{from:string;to:string}|null{
  if(!isAlmanacDate(today)||!RANGE_PRESETS.some(p=>p.id===value))return null;
  if(value==='nextMonth'){
    const from=shiftDate(today.slice(0,7)+'-01',32).slice(0,7)+'-01';
    if(from>MAX_DATE)return null;
    const to=shiftDate(shiftDate(from,32).slice(0,7)+'-01',-1);
    return {from,to:to>MAX_DATE?MAX_DATE:to};
  }
  const to=shiftDate(today,Number(value)-1);
  return {from:today,to:to>MAX_DATE?MAX_DATE:to};
}
export function validateRange(from:string,to:string){
  if(!isAlmanacDate(from)||!isAlmanacDate(to))throw Error('Nhập ngày có thật trong khoảng năm 1900–2100.');
  if(from>to)throw Error('Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.');
  const count=Math.round((Date.parse(to+'T12:00:00Z')-Date.parse(from+'T12:00:00Z'))/86400000)+1;
  if(count>MAX_SEARCH_DAYS)throw Error(`Mỗi lần tìm tối đa ${MAX_SEARCH_DAYS} ngày. Hãy chia thành khoảng ngắn hơn.`);
  return count;
}
