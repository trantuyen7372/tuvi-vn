import type { ReactNode } from 'react';
import { getAlmanacDay, getAlmanacMonth, vietnamToday, shiftDate, isAlmanacDate } from '@/lib/almanac';
import { publicMetadata } from '@/lib/seo';
import WorkPageLinks from './WorkPageLinks';
import './almanac-work.css';
import Breadcrumbs from './Breadcrumbs';
import StructuredData from './StructuredData';
import AlmanacWorkspace from './AlmanacWorkspace';
import {alternativeDays} from '@/lib/almanac-planner';
import AlmanacTodayRefresh from './AlmanacTodayRefresh';
import { formatVietnamDate, formatVietnamDateTime } from '@/lib/almanac-date';
import { ACTIVITY_RULES, SUPPORTED_ACTIVITIES, activityLabel, type ActivityId, type AssessmentStatus } from '@/lib/almanac-activities';
import {DEFAULT_ACTIVITY,type ActivityFilter} from '@/lib/almanac-navigation';
import {summarizeDay} from '@/lib/almanac-verdict';
import {compactAssessments,explanationContext} from '@/lib/almanac-explanation';

export function almanacMetadata(date: string, isToday = false) {
  const day = getAlmanacDay(date), label = formatVietnamDate(date);
  return publicMetadata(isToday ? '/xem-ngay' : `/xem-ngay/${date}`,
    `Xem ngày tốt xấu ${isToday ? 'hôm nay' : 'ngày'} ${label} – Lịch âm ${day.lunarText}`,
    `${isToday ? 'Lịch hôm nay' : 'Tra cứu ngày'} ${label}, ${day.lunarFullText.toLowerCase()}: Can Chi, giờ hoàng đạo, tiết khí, trực, sao, tuổi xung và hướng xuất hành theo lịch Việt Nam.`);
}

const FAQS = [
  ['Ngày hoàng đạo có tốt cho mọi công việc không?', 'Hoàng đạo là một yếu tố theo quan niệm truyền thống. Việc chọn ngày còn xét trực, sao, ngày kỵ và công việc cụ thể; các hệ thống có thể cho nhận định khác nhau.'],
  ['Tại sao có thể khác với lịch trên website khác?', 'Lịch Việt Nam dùng UTC+7. Ngoài khác biệt múi giờ, các bảng xem ngày có thể dùng tháng âm hoặc tháng tiết khí và những quy ước khác nhau. Phần nguồn giải thích quy ước của trang này.'],
  ['Giờ Tý 23:00–01:00 được hiểu thế nào?', 'Giờ Tý gồm hai phần nằm ở hai ngày dương. Bảng của một ngày ghi đoạn 00:00–01:00 và 23:00–24:00 thuộc ngày đang xem, với Can Chi giờ tính theo Can ngày đó.'],
  ['Bộ lọc công việc đã xét tuổi của tôi chưa?', 'Chưa. Bộ lọc tra công việc trong bảng nên/kiêng theo Can Chi ngày và tháng tiết khí, ngày kỵ dân gian được hiển thị như lưu ý riêng và không tự thay đổi kết luận. Những ý kiến khác nhau hoặc chưa ghi rõ trong bảng được hiển thị riêng. Tuổi xung, trực và sao được trình bày để đối chiếu, không tự cộng thành điểm tốt/xấu.'],
];

function Card({ id, title, children, className = '' }: { id: string; title: string; children: ReactNode; className?: string }) {
  return <section className={`day-card day-detail-card ${className}`} aria-labelledby={`${id}-title`}>
    <details className="day-disclosure"><summary><h2 id={`${id}-title`}>{title}</h2><span aria-hidden="true">+</span></summary><div className="day-disclosure-content" id={id}>{children}</div></details>
  </section>;
}

export default function AlmanacPage({ date, isToday = false, activity=DEFAULT_ACTIVITY }: { date: string; isToday?: boolean;activity?:ActivityFilter }) {
  const day = getAlmanacDay(date), today = vietnamToday();
  const label = formatVietnamDate(date);
  const first = `${date.slice(0, 7)}-01`;
  const previousMonth = shiftDate(first, -1).slice(0,7) + '-01';
  const nextMonth = shiftDate(first, 32).slice(0,7) + '-01';
  const toCalendarDay = (d: ReturnType<typeof getAlmanacDay>) => ({
    solarDate: d.solarDate, solarDay: d.solarDay, lunarDay: d.lunarDay, lunarMonth: d.lunarMonth,
    isLeapMonth: d.isLeapMonth, isHoangDao: d.isHoangDao, canChiDay:d.canChiDay,
    overviewStatus:summarizeDay(d.assessments).status,
    statuses: Object.fromEntries(Object.entries(d.assessments).map(([key,value]) => [key,value.status])) as Record<ActivityId, AssessmentStatus>,
  });
  const days = getAlmanacMonth(day.solarYear, day.solarMonth).map(toCalendarDay);
  const weekStart=shiftDate(date,-((new Date(date+'T12:00:00Z').getUTCDay()+6)%7));
  const week=Array.from({length:7},(_,i)=>shiftDate(weekStart,i)).filter(isAlmanacDate)
    .map(value=>days.find(d=>d.solarDate===value)||toCalendarDay(getAlmanacDay(value)));
  const allHours = [...day.gioHoangDao, ...day.gioHacDao].sort((a,b) => {
    const names = ['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
    return names.indexOf(a.branch) - names.indexOf(b.branch);
  });
  const timeline=[{hour:allHours[0],duration:1,range:'00:00–01:00'},
    ...allHours.slice(1).map((hour,i)=>({hour,duration:2,range:`${String(i*2+1).padStart(2,'0')}:00–${String(i*2+3).padStart(2,'0')}:00`})),
    {hour:allHours[0],duration:1,range:'23:00–24:00'}];
  return <main className="almanac-page day-calendar-page site-container">
    <AlmanacTodayRefresh today={today} />
    <Breadcrumbs items={[{name:'Trang chủ',path:'/'},{name:'Xem ngày',path:'/xem-ngay'}, ...(!isToday ? [{name:label,path:`/xem-ngay/${date}`}] : [])]} />
    <header className="day-page-heading"><div><p className="day-eyebrow">LỊCH VẠN NIÊN</p>
      <h1>Xem ngày tốt xấu <span>{isToday ? 'hôm nay' : 'ngày'} {label}</span></h1>
      <p>Lịch âm dương Việt Nam, giờ hoàng đạo và ngày phù hợp cho từng công việc.</p></div><span className="day-timezone">Giờ Việt Nam · UTC+7</span>
    </header>
    <WorkPageLinks/>
    <AlmanacWorkspace explanation={explanationContext(day)} cautions={day.assessments.xuatHanh.cautions} version={day.assessmentVersion} alternatives={activity==='all'?null:alternativeDays(date,activity)} key={date} date={date} today={today} isToday={isToday} days={days} week={week} assessments={compactAssessments(day.assessments)}
      previousMonth={isAlmanacDate(previousMonth) ? previousMonth : null} nextMonth={isAlmanacDate(nextMonth) ? nextMonth : null}
      boundary={day.monthBoundary ? `Ngày giao tiết: tháng tiết khí đổi từ ${day.monthBoundary.before} sang ${day.monthBoundary.after} lúc ${formatVietnamDateTime(day.monthBoundary.at)} (giờ Việt Nam). Xem căn cứ trong từng khoảng.` : null}
      overview={<section className="day-sheet" aria-label={`Lịch ngày ${label}`}>
        <div className="day-sheet-heading"><span>LỊCH NGÀY</span><span>{label}</span></div>
        <div className="day-sheet-body"><div className="day-solar"><p>{day.dayOfWeek}</p><strong>{String(day.solarDay).padStart(2,'0')}</strong><span>Tháng {day.solarMonth}/{day.solarYear}</span></div>
          <div className="day-lunar"><p>Âm lịch</p><strong>{String(day.lunarDay).padStart(2,'0')}<span>tháng {day.lunarMonth}{day.isLeapMonth && ' nhuận'}</span></strong>
            <p className="day-lunar-year">Năm {day.canChiYear} · Ngày {day.canChiDay}</p>
            <span className={`day-badge ${day.isHoangDao ? 'is-good' : ''}`}>{day.dayType} · {day.hoangDaoStar}</span>
          </div></div>
        <dl className="day-hero-facts"><div><dt>Can Chi ngày</dt><dd>{day.canChiDay}</dd></div><div><dt>Can Chi tháng</dt><dd>{day.canChiMonth}</dd></div><div><dt>Can Chi năm</dt><dd>{day.canChiYear}</dd></div><div><dt>Tiết khí</dt><dd>{day.term.name}</dd></div><div><dt>Thập nhị trực</dt><dd>{day.truc.name}</dd></div><div><dt>Nạp âm</dt><dd>{day.elementNapAm}</dd></div></dl>
        <div className="day-sheet-hours"><h2>Giờ hoàng đạo <a href="#gio-trong-ngay">Xem đủ 12 giờ</a></h2><div>{day.gioHoangDao.map(hour=><span key={hour.branch}><b>{hour.branch}</b> {hour.branch==='Tý'?'00–01h, 23–24h':hour.timeRange.replaceAll(':00','')+'h'}</span>)}</div></div>
        <p className="day-sheet-note">Chọn công việc bên dưới để xem ngày này nên làm gì.</p>
      </section>}
      quickInfo={<section className="day-card day-quick-hours" aria-labelledby="quick-hours-title"><div className="day-card-heading"><div><p className="day-eyebrow">THAM KHẢO TRONG NGÀY</p><h2 id="quick-hours-title">Giờ hoàng đạo & hướng xuất hành</h2></div><a href="#gio-trong-ngay">Đủ 12 giờ</a></div>
        <div className="day-hour-timeline"><p>24 giờ trong ngày · giờ Việt Nam</p><div className="day-hour-scale" aria-hidden="true">{['00h','06h','12h','18h','24h'].map(t=><span key={t}>{t}</span>)}</div><div className="day-hour-track" role="img" aria-label="Phân bố giờ hoàng đạo và hắc đạo từ 00 giờ đến 24 giờ. Giờ Tý được tách ở hai đầu ngày; các khung giờ thuận được liệt kê bên dưới.">{timeline.map(slot=><span key={slot.range} style={{flex:slot.duration}} className={slot.hour.isHoangDao?'is-good':''} title={`${slot.range} · ${slot.hour.canChi} · ${slot.hour.star}`}/>)}</div><div className="day-hour-legend"><span><i className="is-good"/>Hoàng đạo</span><span><i/>Hắc đạo</span></div></div>
        <div className="day-hour-chips">{day.gioHoangDao.map(hour=><div key={hour.branch}><b>{hour.canChi}</b><span>{hour.timeRange}</span></div>)}</div>
        <div className="day-quick-pair"><div><span>Hỷ thần</span><b>{day.directions.joy}</b></div><div><span>Tài thần</span><b>{day.directions.wealth}</b></div><div><span>Can Chi đối xung</span><b>{day.tuoiXung.join(', ')}</b></div></div>
      </section>} />
    <nav className="day-section-nav" aria-label="Mục lục xem ngày">{[
      ['danh-gia-cong-viec','Theo công việc'],['tong-quan','Tổng quan'],['nen-kieng','Nên & kiêng'],['gio-trong-ngay','Giờ tốt xấu'],['sao-trong-ngay','Sao trong ngày'],['xuat-hanh','Xuất hành'],['nguon-lich','Phương pháp & nguồn'],
    ].map(([id,text]) => <a key={id} href={`#${id}`}>{text}</a>)}</nav>
    <div className="day-details-heading"><h2>Thông tin đối chiếu</h2><p>Mở từng mục khi cần tra cứu sâu hơn.</p></div>
    <div className="day-details-grid">
      <Card id="tong-quan" title="Lịch âm dương & tiết khí">
        <dl className="day-facts"><div><dt>Dương lịch</dt><dd>{day.dayOfWeek}, {label}</dd></div><div><dt>Âm lịch</dt><dd>{day.lunarFullText}</dd></div><div><dt>Can Chi</dt><dd>Ngày {day.canChiDay}, tháng {day.canChiMonth}, năm {day.canChiYear}</dd></div><div><dt>Tiết khí</dt><dd>{day.term.name}<small>Từ {formatVietnamDateTime(day.term.start)} đến {formatVietnamDateTime(day.term.end)} (giờ Việt Nam)</small></dd></div></dl>
        <p className="day-caption">Tờ lịch hiển thị tiết khí tại 12:00 giờ Việt Nam. Khi đổi tháng tiết khí trong ngày, bảng nên/kiêng và đánh giá công việc được tách trước/sau thời điểm giao tiết.</p>
      </Card>
      <Card id="ngu-hanh" title="Ngũ hành & tuổi xung">
        <div className="day-feature-value">{day.elementNapAm}<span>Hành {day.element}</span></div>
        <p>Ngày {day.canChiDay} có địa chi xung với tuổi {day.conflictBranch}. Can Chi đối xung được nguồn 6tail ghi là <b>{day.tuoiXung.join(', ')}</b>.</p>
        <p>{day.harmony}</p><p className="day-caption">Nạp âm là ngũ hành của cặp Can Chi ngày; không phải đánh giá mức tốt xấu cho bản mệnh riêng.</p>
      </Card>
      <Card id="nen-kieng" title="Việc nên làm và nên tránh" className="day-wide">
        {day.sourcePeriods.map(period => <div className="day-source-period" key={period.from}>
          <p className="day-caption">{period.from}–{period.to} · Can Chi ngày {day.canChiDay} · Tháng tiết khí {period.month}</p>
          <div className="day-activity-columns"><div><h3 className="day-good-text">Nên làm</h3><ul>{period.yi.map((code,i) => <li key={`${code}-${i}`}>{activityLabel(code)}</li>)}</ul></div><div><h3 className="day-caution-text">Nên tránh</h3><ul>{period.ji.map((code,i) => <li key={`${code}-${i}`}>{activityLabel(code)}</li>)}</ul></div></div>
        </div>)}
        <details className="day-explanation"><summary>Vì sao có những gợi ý này?</summary><ul>{day.activityReasons.map(reason => <li key={reason}>{reason}</li>)}</ul><p>Bản dịch giữ riêng động thổ xây dựng với đào huyệt; cầu tài với thu/nạp tài. Ngày kỵ dân gian được hiển thị như lưu ý riêng; chưa đủ căn cứ để áp dụng một điều kiêng cho mọi công việc. <a href="#cach-loc-ngay">Xem đầy đủ quy tắc đang áp dụng</a>.</p></details>
      </Card>
      <Card id="ngay-ky" title="Ngày kỵ dân gian">
        {day.taboos.length ? <ul className="day-rule-list">{day.taboos.map(t => <li key={t.name}><b>{t.name}</b><p>{t.description}</p></li>)}</ul> : <p>Không trùng Tam Nương, Nguyệt Kỵ hoặc Dương Công kỵ nhật theo bảng đang áp dụng.</p>}
        <p className="day-caption">Ngày kỵ được tra theo ngày và tháng âm lịch, kể cả tháng nhuận. Không có ngày kỵ trong ba bảng này không đồng nghĩa mọi việc đều tốt. Các lưu ý này không tự thay đổi kết luận của bảng nên/kiêng khi chưa xác minh phạm vi áp dụng theo từng việc.</p>
      </Card>
      <Card id="truc-tu" title="Thập nhị trực & Nhị thập bát tú">
        <h3>Trực {day.truc.name}</h3><p>{day.truc.meaning}</p>
        <h3>Sao {day.sao28.name} · {day.sao28.animal}</h3><p>{day.sao28.meaning}</p>
        <p className="day-caption">Trực trên tờ lịch được xác định tại 12:00 giờ Việt Nam; sao Nhị thập bát tú được tra theo chu kỳ ngày. Đánh giá công việc dùng bảng nên/kiêng riêng, không suy diễn từ mức cát/hung chung của trực hoặc sao.</p>
      </Card>
      <Card id="gio-trong-ngay" title="12 giờ trong ngày" className="day-wide">
        <p>6 giờ hoàng đạo và 6 giờ hắc đạo, sắp theo thứ tự từ Tý đến Hợi.</p>
        <div className="day-hours-table">{allHours.map(hour => <div key={hour.branch} className={hour.isHoangDao ? 'is-good' : ''}><div><b>{hour.canChi}</b><span>{hour.timeRange}</span></div><div><b>{hour.star}</b><span>{hour.isHoangDao ? 'Hoàng đạo' : 'Hắc đạo'}</span></div></div>)}</div>
        <p className="day-caption">Giờ Tý được hiểu là 00:00–01:00 và 23:00–24:00 trong ngày đang xem. Trang dùng quy ước đổi Can Chi ngày lúc 00:00.</p>
      </Card>
      <Card id="sao-trong-ngay" title="Cát tinh & hung tinh" className="day-wide">
        <div className="day-activity-columns"><div><h3 className="day-good-text">Cát tinh</h3><div className="day-star-tags">{day.goodStars.length ? day.goodStars.map(s => <span key={s}>{s}</span>) : <p>Không có cát tinh trong bảng tra ngày này.</p>}</div></div><div><h3 className="day-caution-text">Hung tinh</h3><div className="day-star-tags is-caution">{day.badStars.length ? day.badStars.map(s => <span key={s}>{s}</span>) : <p>Không có hung tinh trong bảng tra ngày này.</p>}</div></div></div>
        <p className="day-caption">Tên sao Việt hóa từ bảng lịch truyền thống của 6tail/lunar-typescript, tra theo tháng tiết khí tại 12:00 giờ Việt Nam và Can Chi ngày. Đây là bảng nguồn riêng, có thể khác các bản Ngọc Hạp Thông Thư.</p>
      </Card>
      <Card id="xuat-hanh" title="Hướng xuất hành">
        <dl className="day-facts"><div><dt>Hỷ thần</dt><dd>{day.directions.joy}</dd></div><div><dt>Tài thần</dt><dd>{day.directions.wealth}</dd></div></dl>
        <p>Các hướng được tra theo thiên can ngày {day.canChiDay.split(' ')[0]}, theo quan niệm xuất hành truyền thống.</p>
        <h3>Ngày xuất hành theo Khổng Minh</h3>
        <p><b>{day.khongMinh.name}</b> · {day.khongMinh.good === null ? 'Chưa kết luận' : day.khongMinh.good ? 'Thuận' : 'Thận trọng'}</p>
        <p>{day.khongMinh.meaning}</p>
      </Card>
      <Card id="banh-to" title="Bành Tổ bách kỵ">
        {day.pengZu.map(p => <p key={p}>{p}</p>)}
        <p className="day-caption">Các điều kiêng được ghi nhận như phong tục cổ truyền để tìm hiểu văn hóa.</p>
      </Card>
      <Card id="gio-xuat-hanh" title="Giờ xuất hành theo Lý Thuần Phong" className="day-wide">
        <p>Một hệ thống riêng với giờ hoàng đạo, gồm sáu trạng thái luân phiên theo tháng âm, ngày âm và chi giờ.</p>
        <div className="day-travel-grid">{day.travelHours.slice(0,6).map((hour,i) => <div key={hour.branch} className={hour.good ? 'is-good' : ''}><div><b>{hour.name}</b><span>{hour.good ? 'Thuận' : 'Thận trọng'}</span></div><strong>{hour.timeRange} · {day.travelHours[i+6].timeRange}</strong><p>{hour.meaning}</p></div>)}</div>
      </Card>
    </div>
    <section className="day-source-block" aria-labelledby="source-title"><details className="day-source-disclosure"><summary><div><h2 id="source-title">Phương pháp & nguồn dữ liệu</h2><p>Xem cách tính lịch và các tài liệu được sử dụng.</p></div><span aria-hidden="true">+</span></summary><div className="day-guide" id="nguon-lich"><div><p className="day-eyebrow">HIỂU CÁCH TRA CỨU</p><h3 className="day-guide-title">Nguồn dữ liệu & cách xem ngày</h3><p>Lịch âm và tiết khí được tính bằng thiên văn. Phần tốt/xấu là cách phân loại theo quy ước cổ truyền, không phải dự báo đã được kiểm chứng khoa học về kết quả công việc.</p><a href="/phuong-phap">Phương pháp của website</a></div>
      <div className="day-guide-content"><h3>Quy ước được áp dụng</h3><p>Lịch âm được tính từ thời điểm sóc và trung khí tại UTC+7. Can Chi năm đổi theo năm âm lịch; Can Chi tháng trên tờ lịch dùng tháng âm. Trực và bảng cát/hung tinh trên tờ lịch dùng tháng tiết khí tại 12:00. Bảng nên/kiêng và đánh giá công việc dùng thời điểm đổi tháng tiết khí thực tế trong ngày. Phạm vi tra cứu: 1900–2100, quy đổi theo UTC+7 hiện đại.</p><h3>Nguồn tính toán và bảng tra</h3><ul><li><a href="https://github.com/6tail/lunar-typescript" target="_blank" rel="noreferrer">6tail/lunar-typescript 1.8.6 (MIT)</a>: thuật toán thiên văn ShouXing, chu kỳ sao, phương hướng và bảng cát/hung tinh. Lịch âm Việt Nam được tính riêng theo UTC+7 từ thời điểm thiên văn của thư viện.</li><li>Bảng nên làm/kiêng làm được tra trực tiếp từ dữ liệu lunar-typescript 1.8.6 theo Can Chi ngày và tháng tiết khí, rồi dịch thuật ngữ sang tiếng Việt. Các quy tắc hoàng/hắc đạo, giờ tốt và ngày kỵ được mã hóa riêng theo quy ước được nêu trên trang; không thay thế bảng nên/kiêng bằng diễn giải theo tên trực.</li><li>Giờ Lý Thuần Phong: lấy (tháng âm + ngày âm + chỉ số giờ − 2) chia dư 6; giờ Tý có chỉ số 0, thứ tự Đại An, Tốc Hỷ, Lưu Niên, Xích Khẩu, Tiểu Cát, Không Vong.</li><li>Kiểm tra lịch âm: đối chiếu ngày sóc với <a href="https://eclipse.gsfc.nasa.gov/phase/phases2001.html" target="_blank" rel="noreferrer">bảng pha Mặt Trăng NASA</a> sau khi quy đổi UTC+7. Phép đối chiếu này kiểm tra lịch âm, không kiểm chứng tính may rủi.</li><li>Ngày xuất hành Khổng Minh: đối chiếu bảng của <a href="https://fengshuikiman.net/wp/tu-xem-ngay-xuat-hanh-theo-khong-minh/" target="_blank" rel="noreferrer">Kim An</a> và <a href="https://lich365.net/lich-khong-minh.html" target="_blank" rel="noreferrer">Lịch 365</a>. Ngày 30 áp dụng mục riêng của bảng; trường hợp nguồn không thống nhất được ghi rõ.</li></ul>
        <details className="day-filter-method"><summary>Bộ lọc xác định ngày phù hợp như thế nào?</summary><div id="cach-loc-ngay">
          <p>Tra công việc đúng nghĩa trong bảng nên làm và kiêng làm theo Can Chi ngày, tháng tiết khí. Riêng ngày giao tiết đổi tháng, tra cả hai khoảng và giữ nguyên những khác biệt.</p>
          <table><caption>Thuật ngữ dùng cho bộ lọc công việc</caption><thead><tr><th scope="col">Công việc</th><th scope="col">Mục tra trong nguồn</th></tr></thead><tbody>
            {SUPPORTED_ACTIVITIES.map(id=><tr key={id}><th scope="row">{ACTIVITY_RULES[id].label}</th><td>{ACTIVITY_RULES[id].codes.map(activityLabel).join(' / ')}</td></tr>)}
          </tbody></table>
          <ul><li><b>Nên làm:</b> nguồn ghi nên làm, không có mục kiêng trái ngược trong cùng bảng; điều kiện phải đúng ở cả hai khoảng nếu đổi tháng tiết khí.</li><li><b>Nên tránh:</b> nguồn ghi kiêng hoặc có lệnh hạn chế chung mà không có ý kiến thuận ngược lại.</li><li><b>Cần cân nhắc:</b> mục nên/kiêng trong bảng trái nhau; hoặc nhận định thay đổi trước/sau giao tiết.</li><li><b>Bình thường (nguồn chưa ghi riêng):</b> bảng không ghi rõ công việc và không có điều hạn chế đang áp dụng.</li></ul><p>Nhãn trên lịch: Ngày tốt là trạng thái thuận; Ngày xấu là có điều kiêng. Bình thường (BT) là cách hiển thị trạng thái cần cân nhắc hoặc tùy công việc, không có nghĩa mọi việc đều thuận. Khi nguồn chưa ghi riêng nên/kiêng, trang cũng hiển thị Bình thường và nêu rõ trong căn cứ. Nhãn tổng quan dùng đúng kết quả của 24 công việc, không cộng điểm hoặc đếm sao để xếp hạng.</p><p>24 công việc có mục tra thực tế trong bảng ngày được chia theo nhóm. Cưới gả, dạm hỏi và đính ước được xét riêng; giao dịch khác với lập khế ước; nhập trạch khác với chuyển chỗ ở. Mục Cầu tài cũ chưa có dữ liệu ngày riêng nên hiển thị Bình thường kèm chú thích nguồn chưa ghi riêng, kể cả khi gặp điều kiêng chung; không tự thay bằng Thu, nạp tài.</p><p>Tam Nương, Nguyệt Kỵ và Dương Công kỵ nhật được trình bày như lưu ý dân gian riêng. Chưa xác minh phạm vi kiêng theo từng việc nên không dùng để kết luận mọi việc đều xấu.</p><p><a href="https://github.com/OPN48/cnlunar" target="_blank" rel="noreferrer">cnlunar (MIT)</a> được dùng để đối chiếu nội bộ theo phiên bản cố định, chưa dùng để quyết định kết quả trên trang. Bộ này theo lịch Trung Quốc/Hồng Kông và có quy ước tháng khác; độ khớp giữa hai bộ không được coi là độ chính xác.</p><p>Cát tinh, hung tinh, hoàng/hắc đạo và các phép xuất hành được hiển thị để đối chiếu; không cộng trừ thành điểm số tự đặt. Chưa xét tuổi riêng và chưa xác minh theo một ấn bản cổ thư Việt Nam độc lập.</p>
        </div></details><p className="day-caption">Trang tham khảo về cấu trúc: <a href="https://lichngaytot.com/xem-ngay-tot-xau.html" target="_blank" rel="noreferrer">Lịch Ngày Tốt</a>. Các bảng nguồn khác nhau được trình bày riêng; website không lấy dữ liệu trực tiếp từ trang tham khảo khi bạn tra cứu.</p></div>
    </div></details></section>
    <section className="day-faq" aria-labelledby="day-faq-title"><h2 id="day-faq-title">Giải đáp khi xem ngày</h2>{FAQS.map(([q,a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
    <StructuredData data={{'@context':'https://schema.org','@type':'FAQPage', mainEntity:FAQS.map(([q,a]) => ({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}} />
  </main>;
}
