import {all,get,run,transaction} from '../commerce/db';
import {secret} from '../commerce/security';
import {parseLunarRule,type SavedLunarReminder} from '../lunar-reminder-rule';
interface Row {id:string;rule:string;created:number;updated:number}
const decode=(row:Row):SavedLunarReminder=>({...parseLunarRule(JSON.parse(row.rule)),id:row.id,created:row.created,updated:row.updated});
export const savedLunarReminders=(customerId:string)=>all<Row>('SELECT id,rule,created,updated FROM lunar_reminders WHERE customer_id=? ORDER BY updated DESC,id',customerId).map(decode);
export function saveLunarReminder(customerId:string,input:Record<string,unknown>){
  const rule=parseLunarRule(input);
  return transaction(()=>{
    const id=input.id;
    if(id!==undefined&&(typeof id!=='string'||!get('SELECT id FROM lunar_reminders WHERE id=? AND customer_id=?',id,customerId)))throw Error('Không tìm thấy nhắc lịch của bạn.');
    if(!id&&get<{n:number}>('SELECT COUNT(*) n FROM lunar_reminders WHERE customer_id=?',customerId)!.n>=50)throw Error('Tối đa 50 nhắc lịch. Hãy xóa lịch không còn dùng.');
    const key=(id as string)||secret().slice(0,24),now=Date.now();
    if(id)run('UPDATE lunar_reminders SET rule=?,updated=? WHERE id=? AND customer_id=?',JSON.stringify(rule),now,key,customerId);
    else run('INSERT INTO lunar_reminders(id,customer_id,rule,created,updated) VALUES (?,?,?,?,?)',key,customerId,JSON.stringify(rule),now,now);
    return decode(get<Row>('SELECT id,rule,created,updated FROM lunar_reminders WHERE id=? AND customer_id=?',key,customerId)!);
  });
}
export function deleteLunarReminder(customerId:string,id:unknown){
  return typeof id==='string'&&/^[a-f0-9]{24}$/.test(id)&&Number(run('DELETE FROM lunar_reminders WHERE id=? AND customer_id=?',id,customerId).changes)>0;
}
