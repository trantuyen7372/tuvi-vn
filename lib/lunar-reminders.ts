import {vietnamLunar,vietnamLunarMonthLength} from './vietnamese-calendar';
import {isAlmanacDate,MAX_DATE,shiftDate} from './almanac-date';
import {parseLunarRule,type LunarOccurrence} from './lunar-reminder-rule';

/** Expand lunar rules as civil dates; a Gregorian RRULE cannot describe them. */
export function lunarOccurrences(input:unknown,from:unknown,years:unknown){
  const rule=parseLunarRule(input);
  if(typeof from!=='string'||!isAlmanacDate(from)||![1,3,5].includes(years as number))throw Error('Chọn ngày bắt đầu hợp lệ (1900–2100) và thời hạn 1, 3 hoặc 5 năm.');
  const [y,m,d]=from.split('-').map(Number);
  const end=new Date(Date.UTC(y+(years as number),m-1,d)-86400000).toISOString().slice(0,10);
  const until=end>MAX_DATE?MAX_DATE:end,occurrences:LunarOccurrence[]=[];
  for(let date=from;date<=until;date=shiftDate(date,1)){
    const lunar=vietnamLunar(date);
    if(rule.kind==='annual'&&(lunar.month!==rule.month||(rule.leapPolicy==='regular'&&lunar.leap)||(rule.leapPolicy==='leap'&&!lunar.leap)))continue;
    const adjusted=rule.day===30&&rule.missingDay==='last'&&lunar.day===29&&vietnamLunarMonthLength(date)===29;
    if(lunar.day!==rule.day&&!adjusted)continue;
    occurrences.push({date,lunarDay:lunar.day,lunarMonth:lunar.month,lunarYear:lunar.year,leap:lunar.leap,adjusted});
  }
  return {occurrences,until};
}
