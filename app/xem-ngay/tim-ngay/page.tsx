import Link from 'next/link';
import {redirect} from 'next/navigation';
import Breadcrumbs from '@/components/Breadcrumbs';
import AlmanacPlanner from '@/components/AlmanacPlanner';
import {vietnamToday} from '@/lib/almanac-date';
import {parseRangeDate,rangePreset} from '@/lib/almanac-ranges';
import {searchDays,plannerDay,comparisonDates,isActivity} from '@/lib/almanac-planner';
import type {PlannerDay} from '@/lib/almanac-planner';
import {parseAvailability,availabilityQuery} from '@/lib/almanac-availability';
import {ASSESSMENT_LABELS,type AssessmentStatus} from '@/lib/almanac-activities';

export const dynamic='force-dynamic';
export const metadata={title:'Tìm và so sánh ngày theo công việc',description:'Tìm ngày phù hợp với việc bạn định làm, so sánh các lựa chọn và lưu ghi chú riêng tư.',robots:{index:false,follow:true},alternates:{canonical:'/xem-ngay/tim-ngay'}};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const params=await searchParams,today=vietnamToday();
  let from=typeof params.tu==='string'?parseRangeDate(params.tu)||params.tu:today;
  let to=typeof params.den==='string'?parseRangeDate(params.den)||params.den:rangePreset('30',today)!.to;
  const activity=isActivity(params.viec)?params.viec:'xuatHanh';
  const status=params.trangThai;
  const initialFilter=status==='all'||(typeof status==='string'&&Object.hasOwn(ASSESSMENT_LABELS,status))?status as AssessmentStatus|'all':'recommended';
  let availability=parseAvailability({});
  let error='',days:PlannerDay[]=[],compared:PlannerDay[]=[],presetDates:string[]|null=null;
  try{
    availability=parseAvailability(params);
    if((params.tu!==undefined&&typeof params.tu!=='string')||(params.den!==undefined&&typeof params.den!=='string')||(params.viec!==undefined&&!isActivity(params.viec)))throw Error('Kiểm tra lại khoảng ngày và công việc cần tìm.');
    const selected=comparisonDates(params.ngay);
    if(params.khoang!==undefined){
      const range=rangePreset(params.khoang,today);
      if(!range)throw Error('Khoảng ngày chọn nhanh không hợp lệ hoặc vượt năm 2100.');
      from=range.from;to=range.to;presetDates=selected;
    }else{
      days=searchDays(from,to,activity);
      compared=selected.map(date=>days.find(d=>d.date===date)||plannerDay(date,activity));
    }
  }catch(e){error=(e as Error).message;}
  if(presetDates&&!error){
    const query=new URLSearchParams({tu:from,den:to,viec:activity,...availabilityQuery(availability),trangThai:initialFilter});presetDates.forEach(date=>query.append('ngay',date));
    redirect(`/xem-ngay/tim-ngay?${query}`);
  }
  return <main className="almanac-page planner-page site-container">
    <Breadcrumbs items={[{name:'Trang chủ',path:'/'},{name:'Xem ngày',path:'/xem-ngay'},{name:'Tìm ngày',path:'/xem-ngay/tim-ngay'}]}/>
    <header className="day-page-heading"><div><p className="day-eyebrow">CHỌN NGÀY THEO CÔNG VIỆC</p><h1>Tìm & so sánh ngày</h1><p>Chọn khoảng thời gian và việc bạn định làm để tìm, so sánh và lưu ngày phù hợp.</p></div><Link className="planner-link" href="/tai-khoan#ngay-da-luu">Ngày đã lưu ↗</Link></header>
    <AlmanacPlanner today={today} initialFilter={initialFilter} key={`${from}:${to}:${activity}:${initialFilter}:${compared.map(d=>d.date).join(',')}:${JSON.stringify(availability)}:${error}`} from={from} to={to} activity={activity} days={days} compared={compared} error={error} availability={availability}/>
    <section className="day-card planner-method"><h2>Kết quả được tính như thế nào?</h2><p>Kết quả dùng bảng nên/kiêng của 6tail lunar-typescript 1.8.6; ngày kỵ dân gian hiển thị như lưu ý riêng, theo múi giờ Việt Nam (UTC+7). Ngày giao tiết được xét từng khoảng giờ. Không cộng điểm hoặc suy ra ngày xấu khi nguồn chưa ghi rõ.</p><p>Đây là thông tin lịch cổ truyền để tham khảo, chưa xét tuổi cá nhân và chưa có kiểm chứng khoa học về khả năng dự đoán. Giờ hoàng đạo được trình bày riêng, không tự thay đổi đánh giá công việc.</p><Link href="/xem-ngay#nguon-lich">Cách xem ngày và nguồn tham khảo</Link></section>
  </main>;
}
