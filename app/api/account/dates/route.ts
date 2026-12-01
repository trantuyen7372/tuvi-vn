import {customer} from '@/lib/customers/auth';
import {body,json,failure} from '@/lib/commerce/http';
import {sameOrigin,limit} from '@/lib/commerce/security';
import {milestone,safelyMeasure,safeVisitForRequest} from '@/lib/funnel';
import {savedDates,saveDate,deleteSavedDate} from '@/lib/customers/saved-dates';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:Request){
  try{const c=customer(req);if(!c)return json({error:'Vui lòng đăng nhập để xem ngày đã lưu.'},401);return json({customerId:c.id,dates:savedDates(c.id)});}catch(e){return failure(e);}
}
export async function POST(req:Request){
  try{sameOrigin(req);const c=customer(req);if(!c)return json({error:'Vui lòng đăng nhập để lưu ngày.'},401);
    limit(`saved-dates:${c.id}`,120,3600000);const saved=saveDate(c.id,await body(req));
    safelyMeasure(()=>milestone(safeVisitForRequest(req),'almanac_save'));return json({saved});
  }catch(e){return failure(e);}
}
export async function DELETE(req:Request){
  try{sameOrigin(req);const c=customer(req);if(!c)return json({error:'Vui lòng đăng nhập.'},401);
    limit(`saved-dates:${c.id}`,120,3600000);const b=await body(req);
    return deleteSavedDate(c.id,b.id)?json({ok:true}):json({error:'Không tìm thấy ngày đã lưu.'},404);
  }catch(e){return failure(e);}
}
