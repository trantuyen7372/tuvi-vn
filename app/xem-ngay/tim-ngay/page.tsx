import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';
import AlmanacPlanner from '@/components/AlmanacPlanner';
import {vietnamToday,shiftDate,MAX_DATE,dateFromVietnamFields,isAlmanacDate} from '@/lib/almanac-date';
import {searchDays,plannerDay,comparisonDates,isActivity} from '@/lib/almanac-planner';
import type {PlannerDay} from '@/lib/almanac-planner';

export const dynamic='force-dynamic';
export const metadata={title:'Tìm và so sánh ngày theo công việc',description:'Tìm ngày trong khoảng thời gian, đối chiếu căn cứ và lưu ngày kèm ghi chú riêng tư.',robots:{index:false,follow:true},alternates:{canonical:'/xem-ngay/tim-ngay'}};
function normalized(value:string){
  if(isAlmanacDate(value))return value;
  const match=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  return match?dateFromVietnamFields(match[1],match[2],match[3])||value:value;
}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const params=await searchParams,today=vietnamToday();
  const from=typeof params.tu==='string'?normalized(params.tu):today;
  const to=typeof params.den==='string'?normalized(params.den):[shiftDate(today,30),MAX_DATE].sort()[0];
  const activity=isActivity(params.viec)?params.viec:'xuatHanh';
  let error='',days:PlannerDay[]=[],compared:PlannerDay[]=[];
  try{
    if((params.tu!==undefined&&typeof params.tu!=='string')||(params.den!==undefined&&typeof params.den!=='string')||(params.viec!==undefined&&!isActivity(params.viec)))throw Error('Kiểm tra lại khoảng ngày và công việc cần tìm.');
    const selected=comparisonDates(params.ngay);
    days=searchDays(from,to,activity);
    compared=selected.map(date=>days.find(d=>d.date===date)||plannerDay(date,activity));
  }catch(e){error=(e as Error).message;}
  return <main className="almanac-page planner-page site-container">
    <Breadcrumbs items={[{name:'Trang chủ',path:'/'},{name:'Xem ngày',path:'/xem-ngay'},{name:'Tìm ngày',path:'/xem-ngay/tim-ngay'}]}/>
    <header className="day-page-heading"><div><p className="day-eyebrow">CHỌN NGÀY THEO CÔNG VIỆC</p><h1>Tìm & so sánh ngày</h1><p>Chọn khoảng thời gian, đọc căn cứ, rồi lưu những ngày bạn cân nhắc.</p></div><Link className="planner-link" href="/tai-khoan#ngay-da-luu">Ngày đã lưu ↗</Link></header>
    <AlmanacPlanner key={`${from}:${to}:${activity}:${compared.map(d=>d.date).join(',')}:${error}`} from={from} to={to} activity={activity} days={days} compared={compared} error={error}/>
    <section className="day-card planner-method"><h2>Hiểu căn cứ trước khi chọn</h2><p>Kết quả dùng bảng nên/kiêng của 6tail lunar-typescript 1.8.6 và đối chiếu ngày kỵ dân gian, theo múi giờ Việt Nam (UTC+7). Ngày giao tiết được xét từng khoảng giờ. Không cộng điểm hoặc suy ra ngày xấu khi nguồn chưa ghi rõ.</p><p>Đây là thông tin lịch cổ truyền để tham khảo, chưa xét tuổi cá nhân và chưa có kiểm chứng khoa học về khả năng dự đoán. Giờ hoàng đạo được trình bày riêng, không tự thay đổi đánh giá công việc.</p><Link href="/xem-ngay#nguon-lich">Xem phương pháp, nguồn và giới hạn</Link></section>
  </main>;
}
