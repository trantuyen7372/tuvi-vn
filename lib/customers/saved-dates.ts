import { all, get, run, transaction } from '../commerce/db';
import { secret } from '../commerce/security';
import { isAlmanacDate } from '../almanac-date';
import { ACTIVITY_RULES, type ActivityId } from '../almanac-activities';

export interface SavedDate { id:string; date:string; activity:ActivityId; note:string; created:number; updated:number }
export function savedDates(customerId:string) {
  return all<SavedDate>('SELECT id,date,activity,note,created,updated FROM saved_dates WHERE customer_id=? ORDER BY updated DESC,id',customerId);
}
export function saveDate(customerId:string,input:Record<string,unknown>): SavedDate {
  const {date,activity,note}=input;
  if(typeof date!=='string'||!isAlmanacDate(date))throw Error('Ngày không hợp lệ (1900–2100).');
  if(typeof activity!=='string'||!Object.hasOwn(ACTIVITY_RULES,activity))throw Error('Chọn một công việc cụ thể.');
  if(typeof note!=='string'||note.length>500)throw Error('Ghi chú tối đa 500 ký tự.');
  return transaction(()=>{
    const existing=get<SavedDate>('SELECT id FROM saved_dates WHERE customer_id=? AND date=? AND activity=?',customerId,date,activity);
    if(!existing&&get<{n:number}>('SELECT COUNT(*) n FROM saved_dates WHERE customer_id=?',customerId)!.n>=100)throw Error('Tối đa 100 ngày đã lưu. Hãy xóa ngày không còn cần.');
    const id=existing?.id||secret().slice(0,24),now=Date.now();
    if(existing)run('UPDATE saved_dates SET note=?,updated=? WHERE id=? AND customer_id=?',note.trim(),now,id,customerId);
    else run('INSERT INTO saved_dates(id,customer_id,date,activity,note,created,updated) VALUES (?,?,?,?,?,?,?)',id,customerId,date,activity,note.trim(),now,now);
    return get<SavedDate>('SELECT id,date,activity,note,created,updated FROM saved_dates WHERE id=? AND customer_id=?',id,customerId)!;
  });
}
export function deleteSavedDate(customerId:string,id:unknown) {
  if(typeof id!=='string'||! /^[a-f0-9]{24}$/.test(id))return false;
  return Number(run('DELETE FROM saved_dates WHERE id=? AND customer_id=?',id,customerId).changes)>0;
}
