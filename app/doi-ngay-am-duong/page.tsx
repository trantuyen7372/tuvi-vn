import Link from 'next/link';
import {publicMetadata} from '@/lib/seo';
import {convertCalendar} from '@/lib/calendar-conversion';
import {vietnamLunar} from '@/lib/vietnamese-calendar';
import {getAlmanacDay} from '@/lib/almanac';
import {vietnamToday,formatVietnamDate,shiftDate,isAlmanacDate} from '@/lib/almanac-date';
import {almanacHref} from '@/lib/almanac-navigation';
import Breadcrumbs from '@/components/Breadcrumbs';
import StructuredData from '@/components/StructuredData';
import WorkPageLinks from '@/components/WorkPageLinks';
import '@/components/almanac-work.css';
export const dynamic='force-dynamic';
export const metadata=publicMetadata('/doi-ngay-am-duong','Đổi ngày âm dương hai chiều theo lịch Việt Nam','Chuyển ngày dương sang âm và âm sang dương theo UTC+7, kiểm tra tháng nhuận và ngày thiếu, nối sang xem ngày và nhắc lịch âm.');
const faqs:[string,string][]=[
  ['Đổi ngày âm dương có dùng múi giờ Việt Nam không?','Có. Công cụ dùng ngày sóc và tháng âm theo UTC+7, cùng bộ lịch với trang Xem ngày. Một số ngày có thể khác với lịch tính theo UTC+8.'],
  ['Khi nào cần chọn tháng nhuận?','Chỉ chọn khi ngày âm bạn có thuộc tháng nhuận. Tháng thường và tháng nhuận cùng số tháng có ngày dương khác nhau; công cụ sẽ báo lỗi nếu năm đó không có tháng nhuận bạn chọn.'],
  ['Vì sao ngày 30 âm lịch có thể không đổi được?','Một tháng âm chỉ có 29 hoặc 30 ngày. Nếu tháng đó chỉ có 29 ngày, công cụ báo rõ thay vì tự đổi sang ngày khác.'],
  ['Có dùng kết quả để nhắc ngày giỗ hoặc nhập ngày sinh không?','Có. Kết quả có liên kết tạo nhắc lịch âm và điền ngày sinh dương vào form lập lá số. Bạn vẫn cần nhập tên, giới tính, giờ sinh và kiểm tra lại thông tin trước khi lập lá số.'],
];
type Params=Record<string,string|string[]|undefined>;
export default async function Page({searchParams}:{searchParams:Promise<Params>}){
  const params=await searchParams,today=vietnamToday(),fallback=vietnamLunar(today);let converted:ReturnType<typeof convertCalendar>|null=null,error='';
  try{converted=convertCalendar(params,today);}catch(e){error=(e as Error).message;}
  const lunar=converted?.lunar??fallback,day=converted?getAlmanacDay(converted.solarDate):null;
  const value=(key:string,defaultValue:string)=>typeof params[key]==='string'?params[key] as string:defaultValue;
  const solarText=converted?formatVietnamDate(converted.solarDate):value('ngayDuong',formatVietnamDate(today));
  const dateHref=(date:string)=>`/doi-ngay-am-duong?${new URLSearchParams({huong:'duong-am',ngayDuong:formatVietnamDate(date)})}#ket-qua-doi-lich`;
  return <main className="calendar-converter site-container">
    <Breadcrumbs items={[{name:'Trang chủ',path:'/'},{name:'Đổi ngày âm dương',path:'/doi-ngay-am-duong'}]}/>
    <header className="work-heading"><p className="site-eyebrow">LỊCH VIỆT NAM · UTC+7</p><h1>Đổi ngày âm dương</h1><p>Đổi từ ngày dương sang ngày âm hoặc ngược lại, theo múi giờ Việt Nam. Nhớ chọn tháng nhuận nếu ngày âm của bạn thuộc tháng nhuận.</p><span className="work-zone">Ngày dương hỗ trợ: 01/01/1900–31/12/2100</span></header>
    <div className="conversion-forms">
      <form className="conversion-card" method="get" action="/doi-ngay-am-duong#ket-qua-doi-lich" aria-label="Đổi dương sang âm"><h2>Dương lịch → Âm lịch</h2><p>Dùng khi bạn có ngày trên lịch dương hoặc giấy tờ.</p><input type="hidden" name="huong" value="duong-am"/><label htmlFor="convert-solar">Ngày dương (ngày/tháng/năm)</label><input id="convert-solar" name="ngayDuong" required inputMode="numeric" maxLength={10} defaultValue={solarText} placeholder="01/12/2026"/><button className="btn" type="submit">Đổi sang âm lịch</button></form>
      <form className="conversion-card" method="get" action="/doi-ngay-am-duong#ket-qua-doi-lich" aria-label="Đổi âm sang dương"><h2>Âm lịch → Dương lịch</h2><p>Dùng khi tra ngày giỗ, sinh nhật âm lịch hoặc ngày lễ.</p><input type="hidden" name="huong" value="am-duong"/>
        <div className="conversion-lunar-fields"><label>Ngày âm<select aria-label="Ngày âm cần đổi" name="ngayAm" defaultValue={value('ngayAm',String(lunar.day))}>{Array.from({length:30},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label><label>Tháng âm<select aria-label="Tháng âm cần đổi" name="thangAm" defaultValue={value('thangAm',String(lunar.month))}>{Array.from({length:12},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label><label>Năm âm<input name="namAm" aria-label="Năm âm cần đổi" required type="number" min={1899} max={2100} defaultValue={value('namAm',String(lunar.year))}/></label></div>
        <label className="conversion-leap"><input type="checkbox" name="nhuan" value="1" defaultChecked={params.huong==='am-duong'?params.nhuan==='1':lunar.leap}/> Đây là tháng nhuận</label><button className="btn" type="submit">Đổi sang dương lịch</button>
      </form>
    </div>
    <section className="conversion-result" id="ket-qua-doi-lich" aria-labelledby="conversion-result-title">
      <p className="site-eyebrow">KẾT QUẢ CHUYỂN ĐỔI</p><h2 id="conversion-result-title">{converted?'Kết quả đổi ngày':'Kiểm tra lại ngày cần đổi'}</h2>
      {error&&<p role="alert" className="conversion-error">{error}</p>}
      {converted&&day&&<><div className="conversion-date-pair"><div><span>DƯƠNG LỊCH</span><strong>{formatVietnamDate(converted.solarDate)}</strong><p>{day.dayOfWeek}</p></div><span aria-hidden="true">⇄</span><div><span>ÂM LỊCH {lunar.leap?'· THÁNG NHUẬN':''}</span><strong>{lunar.day}/{lunar.month}/{lunar.year}</strong><p>{day.lunarFullText}</p></div></div>
        <dl className="conversion-facts"><div><dt>Can Chi ngày</dt><dd>{day.canChiDay}</dd></div><div><dt>Can Chi tháng</dt><dd>{day.canChiMonth}</dd></div><div><dt>Can Chi năm</dt><dd>{day.canChiYear}</dd></div><div><dt>Tiết khí</dt><dd>{day.term.name}</dd></div></dl>
        <div className="conversion-actions"><Link className="btn" href={almanacHref(converted.solarDate)}>Xem ngày này</Link><Link className="btn-outline" href={`/xem-ngay/nhac-lich-am?date=${converted.solarDate}`}>Tạo nhắc lịch âm</Link><Link className="btn-outline" href={`/?ngaySinh=${converted.solarDate}#lap-la-so`}>Dùng làm ngày sinh</Link></div>
        <nav className="conversion-day-nav" aria-label="Đổi ngày gần kề">{isAlmanacDate(shiftDate(converted.solarDate,-1))&&<Link href={dateHref(shiftDate(converted.solarDate,-1))}>← Lùi 1 ngày</Link>}<Link href={dateHref(today)}>Hôm nay</Link>{isAlmanacDate(shiftDate(converted.solarDate,1))&&<Link href={dateHref(shiftDate(converted.solarDate,1))}>Tiến 1 ngày →</Link>}</nav>
      </>}
    </section>
    <section className="conversion-method"><h2>Cách tính và phạm vi hỗ trợ</h2><p>Công cụ sử dụng dữ liệu thiên văn ShouXing trong lunar-typescript 1.8.6 để xác định sóc và tháng âm theo UTC+7. Đổi ngược tìm đúng tháng âm thường hoặc nhuận; không tự thay thế ngày 30 thiếu bằng ngày 29.</p><p>Năm âm 1899 chỉ hỗ trợ phần tương ứng với ngày dương từ 01/01/1900. Mốc giới hạn cuối là 31/12/2100 dương lịch.</p><Link href="/xem-ngay#nguon-lich">Xem nguồn, phương pháp và những khác biệt múi giờ →</Link></section>
    <section className="work-faq"><h2>Câu hỏi thường gặp</h2>{faqs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section><WorkPageLinks/>
    <StructuredData data={{'@context':'https://schema.org','@type':'FAQPage',mainEntity:faqs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}}/>
  </main>;
}
