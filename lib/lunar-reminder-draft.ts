import {parseLunarRule,type LunarReminderRule} from './lunar-reminder-rule';
import type {ReminderDays} from './almanac-ical';
export const LUNAR_DRAFT_KEY='tuvi:lunar-login-draft:v1';
const MAX_AGE=30*60000;
type DraftStorage=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export interface LunarDraft {rule:LunarReminderRule;from:string;years:number;reminder:ReminderDays}
function fields(input:unknown):LunarDraft {
  if(!input||typeof input!=='object')throw Error('Bản nháp không hợp lệ.');
  const value=input as LunarDraft,r=value.rule;
  if(!r||typeof r.title!=='string'||r.title.length>100||/[\u0000-\u001f\u007f]/.test(r.title)||typeof value.from!=='string'||value.from.length>10||![1,3,5].includes(value.years)||![0,1,3,7].includes(value.reminder))throw Error('Bản nháp không hợp lệ.');
  // Validate even incomplete titles, retaining only editable fields, never IDs.
  parseLunarRule({...r,title:r.title.trim()||'Bản nháp'});
  return {rule:{title:r.title,kind:r.kind,day:r.day,month:r.month,leapPolicy:r.leapPolicy,missingDay:r.missingDay},from:value.from,years:value.years,reminder:value.reminder};
}
export function saveLunarDraft(storage:DraftStorage,input:LunarDraft,now=Date.now()):boolean {
  try{storage.setItem(LUNAR_DRAFT_KEY,JSON.stringify({...fields(input),savedAt:now}));return true;}catch{return false;}
}
export function takeLunarDraft(storage:DraftStorage,now=Date.now()):LunarDraft|null {
  try{
    const raw=storage.getItem(LUNAR_DRAFT_KEY);storage.removeItem(LUNAR_DRAFT_KEY);
    if(!raw||raw.length>4096)return null;
    const data=JSON.parse(raw);
    if(typeof data.savedAt!=='number'||!Number.isFinite(data.savedAt)||data.savedAt>now||now-data.savedAt>MAX_AGE)return null;
    return fields(data);
  }catch{return null;}
}
