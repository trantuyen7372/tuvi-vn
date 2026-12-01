import {alternativeDays,isActivity} from '@/lib/almanac-planner';
import {isAlmanacDate} from '@/lib/almanac-date';
import {ALMANAC_ASSESSMENT_VERSION} from '@/lib/almanac-version';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:Request){
  const params=new URL(req.url).searchParams,date=params.get('date'),activity=params.get('viec');
  const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'};
  if(params.getAll('date').length!==1||params.getAll('viec').length!==1||!date||!isAlmanacDate(date)||!isActivity(activity))return Response.json({error:'Chọn ngày hợp lệ (1900–2100) và một công việc cụ thể.'},{status:400,headers});
  if(params.getAll('v').length!==1||params.get('v')!==ALMANAC_ASSESSMENT_VERSION)return Response.json({error:'Bộ lịch đã được cập nhật. Tải lại trang để xem gợi ý mới.'},{status:409,headers});
  return Response.json(alternativeDays(date,activity),{headers:{...headers,'Cache-Control':'public, max-age=300, s-maxage=86400, stale-while-revalidate=3600'}});
}
