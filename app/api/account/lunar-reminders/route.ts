import {customer} from '@/lib/customers/auth';
import {body,json,failure} from '@/lib/commerce/http';
import {sameOrigin,limit} from '@/lib/commerce/security';
import {savedLunarReminders,saveLunarReminder,deleteLunarReminder} from '@/lib/customers/lunar-reminders';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:Request){try{const c=customer(req);if(!c)return json({error:'Vui lòng đăng nhập để xem nhắc lịch đã lưu.'},401);return json({customerId:c.id,reminders:savedLunarReminders(c.id)});}catch(e){return failure(e);}}
export async function POST(req:Request){try{sameOrigin(req);const c=customer(req);if(!c)return json({error:'Vui lòng đăng nhập để lưu nhắc lịch.'},401);limit(`lunar-reminders:${c.id}`,120,3600000);return json({reminder:saveLunarReminder(c.id,await body(req))});}catch(e){return failure(e);}}
export async function DELETE(req:Request){try{sameOrigin(req);const c=customer(req);if(!c)return json({error:'Vui lòng đăng nhập.'},401);limit(`lunar-reminders:${c.id}`,120,3600000);const b=await body(req);return deleteLunarReminder(c.id,b.id)?json({ok:true}):json({error:'Không tìm thấy nhắc lịch.'},404);}catch(e){return failure(e);}}
