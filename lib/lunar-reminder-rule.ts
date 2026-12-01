export interface LunarReminderRule {
  title:string;kind:'annual'|'first'|'full';day:number;month:number;
  leapPolicy:'regular'|'leap'|'both';missingDay:'skip'|'last';
}
export interface LunarOccurrence {date:string;lunarDay:number;lunarMonth:number;lunarYear:number;leap:boolean;adjusted:boolean}
export interface SavedLunarReminder extends LunarReminderRule {id:string;created:number;updated:number}
export function parseLunarRule(input:unknown):LunarReminderRule {
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Quy tắc lịch âm không hợp lệ.');
  const r=input as Record<string,unknown>;
  if(typeof r.title!=='string'||!r.title.trim()||r.title.length>100||/[\u0000-\u001f\u007f]/.test(r.title))throw Error('Tên nhắc lịch cần từ 1 đến 100 ký tự, trên một dòng.');
  if(!['annual','first','full'].includes(r.kind as string)||!['regular','leap','both'].includes(r.leapPolicy as string)||!['skip','last'].includes(r.missingDay as string))throw Error('Chọn loại lịch, tháng nhuận và quy tắc thiếu ngày.');
  if(typeof r.day!=='number'||!Number.isInteger(r.day)||r.day<1||r.day>30||typeof r.month!=='number'||!Number.isInteger(r.month)||r.month<1||r.month>12)throw Error('Ngày âm từ 1–30, tháng âm từ 1–12.');
  const kind=r.kind as LunarReminderRule['kind'];
  return {title:r.title.trim(),kind,day:kind==='first'?1:kind==='full'?15:r.day,month:kind==='annual'?r.month:1,
    leapPolicy:kind==='annual'?r.leapPolicy as LunarReminderRule['leapPolicy']:'both',missingDay:kind==='annual'?r.missingDay as LunarReminderRule['missingDay']:'skip'};
}
export function lunarRuleLabel(rule:LunarReminderRule){
  if(rule.kind!=='annual')return `${rule.kind==='first'?'Mùng 1':'Rằm'} hằng tháng, gồm cả tháng nhuận`;
  return `${rule.day}/${rule.month} âm lịch · ${{regular:'chỉ tháng thường',leap:'chỉ tháng nhuận',both:'cả tháng thường và nhuận'}[rule.leapPolicy]}${rule.day===30?` · thiếu ngày 30: ${rule.missingDay==='last'?'dùng ngày 29':'bỏ qua'}`:''}`;
}
