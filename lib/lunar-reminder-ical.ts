import {parseLunarRule,lunarRuleLabel,type LunarOccurrence} from './lunar-reminder-rule';
import {escapeText,fold,type ReminderDays} from './almanac-ical';
import {formatVietnamDate,isAlmanacDate,shiftDate} from './almanac-date';
export async function buildLunarCalendar(input:unknown,occurrences:LunarOccurrence[],options:{ruleId?:string;reminderDays?:ReminderDays;now?:Date}={}){
  const rule=parseLunarRule(input),reminder=options.reminderDays??1;
  if(![0,1,3,7].includes(reminder)||!occurrences.length||occurrences.length>100)throw Error('Cần từ 1 đến 100 lần nhắc và thời gian nhắc hợp lệ.');
  if(options.ruleId!==undefined&&!/^[a-f0-9]{24}$/.test(options.ruleId))throw Error('Mã nhắc lịch không hợp lệ.');
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(rule)));
  const id=options.ruleId??Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  const compact=(date:string)=>date.replaceAll('-',''),stamp=(options.now??new Date()).toISOString().replace(/[-:]|\.\d{3}/g,'');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Xem Tu Vi Online//Lich am Viet Nam//VI','CALSCALE:GREGORIAN'];
  const seen=new Set<string>();
  for(const o of occurrences){
    if(!isAlmanacDate(o.date))throw Error('Ngày xuất lịch không hợp lệ.');
    if(seen.has(o.date))continue;seen.add(o.date);
    const description=[`${o.lunarDay}/${o.lunarMonth}${o.leap?' nhuận':''}/${o.lunarYear} âm lịch Việt Nam (UTC+7).`,lunarRuleLabel(rule),...(o.adjusted?['Tháng thiếu ngày 30: dùng ngày 29 theo lựa chọn của bạn.']:[]),'Lịch được tính riêng từng ngày dương, chỉ trong khoảng thời gian đã xuất.'].join('\n');
    lines.push('BEGIN:VEVENT',`UID:lunar-${id}-${o.date}@xemtuvionline.vn`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${compact(o.date)}`,`DTEND;VALUE=DATE:${compact(shiftDate(o.date,1))}`,'CLASS:PRIVATE','TRANSP:TRANSPARENT',`SUMMARY:${escapeText(rule.title)}`,`DESCRIPTION:${escapeText(description)}`);
    if(reminder)lines.push('BEGIN:VALARM','ACTION:DISPLAY',`TRIGGER;VALUE=DATE-TIME:${compact(shiftDate(o.date,-reminder))}T020000Z`,`DESCRIPTION:${escapeText(`${rule.title} · ${formatVietnamDate(o.date)}`)}`,'END:VALARM');
    lines.push('END:VEVENT');
  }
  return [...lines,'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
}
