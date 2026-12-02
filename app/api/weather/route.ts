import {isAlmanacDate} from '@/lib/almanac-date';
import {weatherLocation} from '@/lib/weather-locations';
import {getWeather} from '@/lib/weather';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:Request) {
  const query=new URL(req.url).searchParams,date=query.get('date'),location=weatherLocation(query.get('location')||'');
  const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'};
  if([...query.keys()].some(key=>!['date','location'].includes(key))||query.getAll('date').length!==1||query.getAll('location').length!==1||!date||!isAlmanacDate(date)||!location)return Response.json({error:'Chọn một địa điểm trong danh sách và ngày hợp lệ.'},{status:400,headers});
  try {
    const result=await getWeather(location,date);
    return Response.json(result,{headers});
  } catch {
    return Response.json({error:'Chưa tải được dự báo thời tiết. Bạn có thể thử lại sau ít phút.'},{status:503,headers:{...headers,'Retry-After':'60'}});
  }
}
