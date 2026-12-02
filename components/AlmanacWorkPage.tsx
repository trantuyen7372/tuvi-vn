import Link from 'next/link';
import {notFound} from 'next/navigation';
import {WORK_PAGES,workMonth,matchesWorkStatus} from '@/lib/almanac-work-pages';
import {getAlmanacMonth} from '@/lib/almanac';
import {formatVietnamDate,vietnamToday,shiftDate,isAlmanacDate} from '@/lib/almanac-date';
import {calendarRating} from '@/lib/almanac-verdict';
import {almanacHref} from '@/lib/almanac-navigation';
import {publicMetadata} from '@/lib/seo';
import Breadcrumbs from './Breadcrumbs';
import StructuredData from './StructuredData';
import WorkPageLinks from './WorkPageLinks';
import ActivityComparison,{CompareWorkDate} from './ActivityComparison';
import {SaveAlmanacDate} from './SavedAlmanacDates';
import AlmanacExplanation from './AlmanacExplanation';
import {briefActivityReason} from '@/lib/almanac-explanation';
import AlmanacCalendarExport from './AlmanacCalendarExport';
import './almanac-work.css';
export function workPageMetadata(slug:string){const work=WORK_PAGES.find(w=>w.slug===slug)!;return publicMetadata(`/xem-ngay/${slug}`,work.title,work.description);}
type Params=Record<string,string|string[]|undefined>;
export default async function AlmanacWorkPage({slug,searchParams}:{slug:string;searchParams:Promise<Params>}){
  const work=WORK_PAGES.find(w=>w.slug===slug);if(!work)notFound();
  const params=await searchParams,today=vietnamToday();let range;
  try{range=workMonth(params,today);}catch{notFound();}
  const {year,month,from,to,status}=range,days=getAlmanacMonth(year,month),visible=days.filter(d=>matchesWorkStatus(d.assessments[work.activity].status,status));
  const recommended=days.filter(d=>d.assessments[work.activity].status==='recommended'),padding=(new Date(from+'T12:00:00Z').getUTCDay()+6)%7;
  const monthHref=(date:string,filter=status)=>`/xem-ngay/${slug}?${new URLSearchParams({thang:String(Number(date.slice(5,7))),nam:date.slice(0,4),trangThai:filter})}#ket-qua`;
  const previous=shiftDate(from,-1),next=shiftDate(to,1),planner=`/xem-ngay/tim-ngay?${new URLSearchParams({tu:from,den:to,viec:work.activity})}`;
  const wedding=work.activity==='cuoiHoi';
  const weekends=wedding?days.filter(day=>[0,6].includes(new Date(day.solarDate+'T12:00:00Z').getUTCDay())):[];
  const weddingExample=weekends.find(day=>day.assessments.cuoiHoi.status==='mixed')
    || weekends.find(day=>day.assessments.cuoiHoi.status==='recommended') || weekends[0];
  return <main className="almanac-page work-page site-container">
    <Breadcrumbs items={[{name:'Trang chủ',path:'/'},{name:'Xem ngày',path:'/xem-ngay'},{name:work.name,path:`/xem-ngay/${slug}`}]}/>
    <header className="work-heading"><p className="day-eyebrow">CHỌN NGÀY CHO KẾ HOẠCH CỦA BẠN</p><h1>{work.title}</h1><p>{work.intro}</p><span className="work-zone">Lịch Việt Nam · UTC+7 · 1900–2100 · Chưa xét tuổi riêng</span></header>
    {wedding&&<div className="work-wedding-actions"><a className="btn" href="#ket-qua">Chọn tháng cưới</a><Link className="btn-outline" prefetch={false} href={planner+'&lich=weekends&gio=daytime'}>Tìm ngày cưới cuối tuần</Link></div>}
    {!wedding&&<WorkPageLinks current={slug}/>}
    <details className="work-guide"><summary>Cách xem và chọn ngày</summary><div className="work-intro-grid"><section className="day-card work-scope"><h2>Trang này xem ngày cho việc gì?</h2><p>{work.scope}</p><p>Kết quả chưa xét tuổi cá nhân. Mỗi ngày tốt/xấu đều gắn với đúng công việc đang tra.</p></section><section className="day-card work-steps"><h2>Cách chọn ngày</h2><ol>{work.steps.map(step=><li key={step}>{step}</li>)}</ol></section></div></details>
    <section className="day-card work-month" id="ket-qua" aria-labelledby="work-month-title">
      <div className="work-month-heading"><div><p className="day-eyebrow">{work.name.toLocaleUpperCase('vi-VN')}</p><h2 id="work-month-title">Tháng {month}/{year}</h2><p>Có {recommended.length} ngày tốt cho {work.name.toLocaleLowerCase('vi-VN')}</p></div><div className="work-month-nav">{isAlmanacDate(previous)&&<Link prefetch={false} aria-label="Tháng trước" href={monthHref(previous)}>← Tháng trước</Link>}{isAlmanacDate(next)&&<Link prefetch={false} aria-label="Tháng sau" href={monthHref(next)}>Tháng sau →</Link>}</div></div>
      <form className="work-month-form" method="get" action={`/xem-ngay/${slug}#ket-qua`} aria-label="Chọn tháng và trạng thái"><label>Tháng<select aria-label="Tháng cần xem" name="thang" defaultValue={month}>{Array.from({length:12},(_,i)=><option value={i+1} key={i}>{i+1}</option>)}</select></label><label>Năm<input name="nam" aria-label="Năm cần xem" type="number" min={1900} max={2100} required defaultValue={year}/></label><label>Danh sách ngày<select name="trangThai" aria-label="Lọc nhận định" defaultValue={status}><option value="recommended">Ngày tốt</option><option value="avoid">Ngày nên tránh</option><option value="normal">Bình thường</option><option value="all">Tất cả các ngày</option></select></label><button className="btn">Xem kết quả</button></form>
      <div className="work-calendar" aria-label={`Lịch tháng ${month}/${year} cho ${work.name.toLocaleLowerCase('vi-VN')}`}><div className="work-week" aria-hidden="true">{['T2','T3','T4','T5','T6','T7','CN'].map(label=><b key={label}>{label}</b>)}</div><div className="work-calendar-days">{Array.from({length:padding},(_,i)=><span key={`pad-${i}`} aria-hidden="true"/>)}{days.map(day=>{const rating=calendarRating(day.assessments[work.activity].status,work.activity);return <Link prefetch={false} key={day.solarDate} href={almanacHref(day.solarDate,work.activity)} className={`work-calendar-day is-${rating.status} ${day.solarDate===today?'is-today':''}`} aria-label={`${formatVietnamDate(day.solarDate)} · Âm ${day.lunarText} · ${rating.label} cho ${work.name.toLocaleLowerCase('vi-VN')}`}><b>{day.solarDay}</b><small title={`Âm ${day.lunarText}`}>{day.lunarDay===1?`1/${day.lunarMonth}${day.isLeapMonth?'n':''}`:day.lunarDay}</small><span>{rating.short}</span></Link>;})}</div></div>
      <div className="work-legend"><span className="is-recommended">✓ Ngày tốt</span><span className="is-avoid">× Ngày nên tránh</span><span className="is-normal">≈ Bình thường</span></div><p className="work-note">Số nhỏ là ngày âm; “n” là tháng nhuận. Ngày bình thường có thể chưa có thông tin rõ ràng hoặc còn điểm cần cân nhắc. Mở từng ngày để xem giải thích.</p>
      <Link className="btn-outline" href={planner}>Lọc ngày bận & khung giờ →</Link>
    </section>
    {weddingExample&&<section className="day-card work-wedding-example">
      <h2>Chọn ngày cưới khi hai gia đình chỉ rảnh cuối tuần</h2>
      <p>Bạn có thể lọc thứ Bảy, Chủ nhật và giờ tổ chức ban ngày, rồi đối chiếu những ngày còn lại với lịch của hai gia đình và địa điểm đặt tiệc.</p>
      <p><Link prefetch={false} href={almanacHref(weddingExample.solarDate,'cuoiHoi')}>Ngày {formatVietnamDate(weddingExample.solarDate)}</Link> là một ví dụ về cách đọc kết quả trong tháng này. {briefActivityReason('cuoiHoi',weddingExample.assessments.cuoiHoi)}</p>
      <p>Nếu mục nên làm và mục kiêng có ý kiến khác nhau về lễ cưới, hãy mở phần giải thích của ngày đó. Khi kết quả đổi theo giờ giao tiết, hãy xem khoảng giờ diễn ra nghi lễ.</p>
    </section>}
    <section className="work-results" aria-labelledby="work-results-title"><div className="work-results-heading"><h2 id="work-results-title">{status==='recommended'?'Ngày tốt':status==='avoid'?'Ngày nên tránh':status==='normal'?'Ngày bình thường':'Tất cả các ngày'} cho {work.name.toLocaleLowerCase('vi-VN')}</h2><p>Hiển thị {visible.length}/{days.length} ngày · {formatVietnamDate(from)}–{formatVietnamDate(to)}</p></div>
      <ActivityComparison key={`${slug}:${from}:${status}`} from={from} to={to} activity={work.activity}>
        {!visible.length&&<div className="day-card work-empty"><h3>Chưa tìm thấy ngày phù hợp với bộ lọc</h3><p>Bạn có thể đổi tháng hoặc xem tất cả ngày để tìm phương án phù hợp hơn.</p><Link className="btn-outline" href={monthHref(from,'all')}>Xem tất cả ngày trong tháng</Link></div>}
        <div className="work-day-list">{visible.map(day=>{const assessment=day.assessments[work.activity],rating=calendarRating(assessment.status,work.activity);return <article key={day.solarDate} className="day-card work-day" data-date={day.solarDate}>
          <div className="work-day-heading"><div><h3><Link prefetch={false} href={almanacHref(day.solarDate,work.activity)}>{formatVietnamDate(day.solarDate)}</Link></h3><p>{day.dayOfWeek} · {day.canChiDay}</p></div><strong className={`work-verdict is-${assessment.status}`}>{rating.symbol} {rating.label}</strong></div><p>{day.lunarFullText}</p>
          <AlmanacExplanation compact activity={work.activity} assessment={assessment} canChiDay={day.canChiDay}/><CompareWorkDate date={day.solarDate}/>
          <p className="work-hours"><b>Giờ hoàng đạo (tham khảo):</b> {day.gioHoangDao.map(h=>`${h.branch} ${h.branch==='Tý'?'00–01h, 23–24h':h.timeRange}`).join(' · ')}</p><div className="work-day-actions"><Link prefetch={false} href={almanacHref(day.solarDate,work.activity)}>Xem chi tiết ngày ↗</Link></div><SaveAlmanacDate date={day.solarDate} activity={work.activity}/>
        </article>;})}</div>
      </ActivityComparison>
      {recommended.length>0&&<AlmanacCalendarExport entries={recommended.map(d=>({date:d.solarDate,activity:work.activity}))} label="Thêm các ngày tốt trong tháng vào lịch"/>}
    </section>
    <section className="day-card work-method"><h2>Kết quả được tính như thế nào?</h2><p>Trang dùng cùng bộ lịch Việt Nam UTC+7 và bảng nên/kiêng lunar-typescript 1.8.6 với trang Xem ngày. Ngày giao tiết được xét từng khoảng giờ; lưu ý ngày kỵ dân gian hiển thị riêng. Không cộng điểm và không dùng hoàng đạo để ghi đè kết quả công việc.</p><p>Đây là thông tin lịch cổ truyền để tham khảo, chưa có kiểm chứng khoa học về khả năng dự đoán kết quả công việc.</p><Link href="/xem-ngay#nguon-lich">Cách xem ngày và nguồn tham khảo →</Link></section>
    <section className="work-faq"><h2>Câu hỏi thường gặp</h2>{work.faqs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section><WorkPageLinks current={slug}/>
    <StructuredData data={{'@context':'https://schema.org','@type':'FAQPage',mainEntity:work.faqs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}}/>
  </main>;
}
