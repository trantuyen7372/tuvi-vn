import {ACTIVITY_RULES,type ActivityId} from './almanac-activities';
import {formatVietnamDate,isAlmanacDate,shiftDate} from './almanac-date';
import {almanacHref} from './almanac-navigation';
export interface CalendarEntry { date:string; activity:ActivityId; note?:string }
export type ReminderDays=0|1|3|7;
const compact=(date:string)=>date.replaceAll('-','');
export const escapeText=(value:string)=>value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
// RFC 5545 §3.1: fold at 75 UTF-8 octets, retaining whole Unicode characters.
export function fold(line:string){
  const encoder=new TextEncoder();let result='',length=0;
  for(const char of line){const size=encoder.encode(char).length;if(length+size>75){result+='\r\n ';length=1;}result+=char;length+=size;}
  return result;
}
/** Browser-local export. No customer data is sent to a calendar provider. */
export function buildCalendar(entries:CalendarEntry[],options:{reminderDays?:ReminderDays;includeNotes?:boolean;now?:Date}={}){
  if(!entries.length||entries.length>100)throw Error('Chọn từ 1 đến 100 ngày để xuất lịch.');
  const reminder=options.reminderDays??0;
  if(![0,1,3,7].includes(reminder))throw Error('Thời gian nhắc không hợp lệ.');
  const stamp=(options.now??new Date()).toISOString().replace(/[-:]|\.\d{3}/g,'');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Xem Tu Vi Online//Ngay da chon//VI','CALSCALE:GREGORIAN'];
  const seen=new Set<string>();
  for(const entry of entries){
    if(!isAlmanacDate(entry.date)||!Object.hasOwn(ACTIVITY_RULES,entry.activity))throw Error('Ngày hoặc công việc xuất lịch không hợp lệ.');
    if(entry.note!==undefined&&(typeof entry.note!=='string'||entry.note.length>500))throw Error('Ghi chú tối đa 500 ký tự.');
    const key=entry.date+'-'+entry.activity;if(seen.has(key))continue;seen.add(key);
    const label=ACTIVITY_RULES[entry.activity].label;
    const description=[`Ngày đã chọn: ${formatVietnamDate(entry.date)} · ${label}.`,'Sự kiện cả ngày, không ấn định giờ thực hiện.','Xem căn cứ lịch cổ truyền tại liên kết đính kèm; chưa xét tuổi riêng.',...(options.includeNotes&&entry.note?[`Ghi chú: ${entry.note}`]:[])].join('\n');
    lines.push('BEGIN:VEVENT',`UID:${key}@xemtuvionline.vn`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${compact(entry.date)}`,`DTEND;VALUE=DATE:${compact(shiftDate(entry.date,1))}`,'CLASS:PRIVATE','TRANSP:TRANSPARENT',`SUMMARY:${escapeText(label+' – ngày đã chọn')}`,`DESCRIPTION:${escapeText(description)}`,`URL:https://xemtuvionline.vn${almanacHref(entry.date,entry.activity)}`);
    if(reminder)lines.push('BEGIN:VALARM','ACTION:DISPLAY',`TRIGGER;VALUE=DATE-TIME:${compact(shiftDate(entry.date,-reminder))}T020000Z`,`DESCRIPTION:${escapeText('Nhắc '+label.toLowerCase()+' ngày '+formatVietnamDate(entry.date))}`,'END:VALARM');
    lines.push('END:VEVENT');
  }
  return [...lines,'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
}
