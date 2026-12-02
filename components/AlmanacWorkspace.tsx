'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ACTIVITY_RULES, ACTIVITY_GROUPS, SUPPORTED_ACTIVITIES, ASSESSMENT_LABELS, type ActivityId } from '@/lib/almanac-activities';
import { almanacHref, parseActivity } from '@/lib/almanac-navigation';
import { formatVietnamDate, isAlmanacDate, shiftDate, MAX_DATE } from '@/lib/almanac-date';
import AlmanacCalendar, { type CalendarDay } from './AlmanacCalendar';
import AlmanacDatePicker from './AlmanacDatePicker';
import AlmanacVerdict from './AlmanacVerdict';
import AlmanacMeasurement from './AlmanacMeasurement';
import AlmanacWeek from './AlmanacWeek';
import AlmanacDayRating from './AlmanacDayRating';
import AlmanacWeather from './AlmanacWeather';
import {calendarRating,summarizeDay} from '@/lib/almanac-verdict';
import type {AlternativeDays} from '@/lib/almanac-planner';
import {explainActivity,type ActivityAssessmentView,type AlmanacExplanationContext} from '@/lib/almanac-explanation';

function Reasons({ assessment, activity }: { assessment: ActivityAssessmentView;activity:ActivityId }) {
  return <div className="day-assessment-reasons">{explainActivity(activity,assessment).periods.map(period => <div key={period.from}>
    {assessment.periods.length > 1 && <p className="day-period-label">{period.from}–{period.to} · Tháng tiết khí {period.month}</p>}
    <ul>{period.facts.map(reason => <li key={reason}>{reason}</li>)}</ul>
  </div>)}</div>;
}

export default function AlmanacWorkspace({ date, today, isToday, days, week, previousMonth, nextMonth, assessments, boundary, overview, quickInfo, alternatives, version, explanation, cautions }: {
  date: string; today: string; isToday: boolean; days: CalendarDay[]; week:CalendarDay[]; alternatives: AlternativeDays|null; version:string;
  previousMonth: string | null; nextMonth: string | null;
  assessments: Record<ActivityId,ActivityAssessmentView>; boundary: string | null; overview: ReactNode; quickInfo: ReactNode;
  cautions?:string[];
  explanation:AlmanacExplanationContext;
}) {
  const searchParams = useSearchParams();
  const activity = parseActivity(searchParams.get('viec'));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  useEffect(() => {
    if (window.location.hash === '#lich-thang') setCalendarOpen(true);
  }, [date]);
  useEffect(() => {
    if (calendarOpen && window.location.hash === '#lich-thang') document.getElementById('lich-thang')?.scrollIntoView({block:'start'});
  }, [calendarOpen]);
  const previous = shiftDate(date,-1), next = shiftDate(date,1);
  const selected = activity === 'all' ? null : assessments[activity];
  const plannerHref=`/xem-ngay/tim-ngay?tu=${date}&den=${[shiftDate(date,30),MAX_DATE].sort()[0]}&viec=${activity==='all'?'xuatHanh':activity}`;
  const rating=calendarRating(selected?selected.status:summarizeDay(assessments).status,activity);
  function changeActivity(value: string) {
    const filter = parseActivity(value);
    const url = new URL(window.location.href);
    url.searchParams.set('viec',filter);
    window.history.replaceState(null,'',`${url.pathname}${url.search}${url.hash}`);
  }
  async function shareDate() {
    const url = new URL(almanacHref(date,activity),window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url); setCopied(true); setShareMessage('Đã sao chép liên kết ngày và công việc đang xem.');
      setTimeout(()=>setCopied(false),2500);
    } catch {
      setShareMessage('Có thể sao chép địa chỉ trên thanh trình duyệt để chia sẻ ngày và công việc đang xem.');
    }
  }
  return <>
    <AlmanacMeasurement contextKey={`${date}:${activity}`}/>
    <noscript><style>{'.day-workspace-aside{display:block!important;position:static!important}.day-calendar-toggle{display:none!important}'}</style></noscript>
    <AlmanacDayRating date={date} activity={activity} assessments={assessments} onActivityChange={changeActivity} cautions={cautions} plannerHref={plannerHref}/>
    <nav className="day-view-nav" aria-label="Tra cứu lịch"><Link prefetch={false} href={almanacHref(null,activity)} aria-current={isToday?'page':undefined}>Lịch hôm nay</Link>
      {isAlmanacDate(shiftDate(today,1))&&<Link prefetch={false} href={almanacHref(shiftDate(today,1),activity)}>Ngày mai</Link>}
      <a href="#lich-thang" onClick={()=>setCalendarOpen(true)}>Lịch tháng</a>
      {activity==='xuatHanh'&&<a href="#thoi-tiet-ngay">Thời tiết</a>}
      <Link prefetch={false} href={plannerHref}>Tìm ngày theo việc</Link>
    </nav>
    <section className="day-toolbar" aria-label="Chọn ngày tra cứu">
      <details className="day-date-search"><summary><span>Chọn ngày</span><strong>{formatVietnamDate(date)}</strong><i aria-hidden="true">⌄</i></summary>
        <div><AlmanacDatePicker key={date} date={date} activity={activity} /></div>
      </details>
      <div className="day-toolbar-actions"><nav className="day-navigation" aria-label="Chuyển ngày">
        {isAlmanacDate(previous) ? <Link prefetch={false} href={almanacHref(previous,activity)} aria-label="Ngày trước">‹</Link> : <span className="is-disabled" aria-hidden="true">‹</span>}
        <Link prefetch={false} href={almanacHref(null,activity)} aria-current={isToday ? 'page' : undefined}>Hôm nay</Link>
        {isAlmanacDate(next) ? <Link prefetch={false} href={almanacHref(next,activity)} aria-label="Ngày sau">›</Link> : <span className="is-disabled" aria-hidden="true">›</span>}
      </nav><button type="button" className="day-share-button" onClick={shareDate}>{copied ? 'Đã sao chép' : 'Sao chép liên kết'}</button></div>
      <button type="button" className="day-calendar-toggle" aria-expanded={calendarOpen} aria-controls="workspace-calendar" onClick={()=>setCalendarOpen(!calendarOpen)}>
        {calendarOpen ? 'Đóng lịch tháng' : 'Chọn trên lịch tháng'}<span aria-hidden="true">{calendarOpen ? '−' : '+'}</span>
      </button>
      <span className="day-sr-only" role="status">{shareMessage}</span>
    </section>
    <AlmanacWeek days={week} date={date} today={today} activity={activity}/>
    <div className="day-calendar-layout">
      <div className={`day-overview is-${rating.status}`}><div className="day-overview-rating"><b>{rating.symbol} {rating.label}</b><span>{rating.context}</span></div>{overview}
        <Link className="day-lunar-reminder" href={`/xem-ngay/nhac-lich-am?date=${date}`}>Tạo nhắc lịch cho ngày âm này →</Link>
      </div>
      <aside id="workspace-calendar" className={`day-workspace-aside ${calendarOpen ? 'is-open' : ''}`} aria-label="Tra cứu trong tháng">
        <AlmanacCalendar days={days} selectedDate={date} today={today} previousMonth={previousMonth} nextMonth={nextMonth} filter={activity} />
      </aside>
    </div>
    <div className="day-workspace">
      <div className="day-workspace-main">
        <AlmanacVerdict explanation={explanation} cautions={cautions} version={version} alternatives={alternatives} date={date} activity={activity} assessments={assessments} onActivityChange={changeActivity}/>
        <section className="day-card day-assessment-panel" id="danh-gia-cong-viec" aria-labelledby="assessment-title">
          <div className="day-panel-heading"><div><p className="day-eyebrow">KẾT QUẢ TRA CỨU</p><h2 id="assessment-title">Nên làm gì trong ngày này?</h2></div><a href="#cach-loc-ngay" className="day-help-link">Cách đánh giá</a></div>
          {boundary && <p className="day-boundary-note">{boundary}</p>}
          <p className="day-sr-only" role="status">{activity === 'all' ? `Đang xem tổng quan ${SUPPORTED_ACTIVITIES.length} công việc.` : `${ACTIVITY_RULES[activity].label}: ${ASSESSMENT_LABELS[assessments[activity].status]}`}</p>
          {selected && activity !== 'all' ? <div className={`day-focused-result is-${selected.status}`}>
            <div className="day-focused-heading"><h3>{ACTIVITY_RULES[activity].label}</h3><span className={`day-status is-${selected.status}`}>{ASSESSMENT_LABELS[selected.status]}</span></div>
            <a className="day-help-link" href="#giai-thich-ngay">Đọc căn cứ đánh giá ở trên ↑</a>
            <button className="day-text-button" type="button" onClick={()=>changeActivity('all')}>Xem lại tất cả công việc</button>
          </div> : <>
            {ACTIVITY_GROUPS.map(group=><details className="day-work-group" key={group.label}>
              <summary><strong>{group.label}</strong><span>{group.ids.length} công việc</span><i aria-hidden="true">+</i></summary>
              <div className="day-assessment-grid">{group.ids.map(id=>{
              const assessment=assessments[id];
              return <details key={id} className={`day-assessment is-${assessment.status}`}>
                <summary><b>{ACTIVITY_RULES[id].label}</b><span className={`day-status is-${assessment.status}`}>{ASSESSMENT_LABELS[assessment.status]}</span><i aria-hidden="true">+</i></summary>
                <Reasons assessment={assessment} activity={id}/><button className="day-text-button" type="button" onClick={()=>changeActivity(id)}>Tìm ngày khác cho việc này</button>
              </details>;
              })}</div>
            </details>)}
          </>}
          <p className="day-assessment-note">Kết quả dựa trên lịch cổ truyền và chưa xét tuổi của bạn. Với ngày bình thường, hãy mở phần giải thích để biết vì sao chưa có kết luận rõ ràng.</p>
        </section>
      </div>
      <aside className="day-workspace-tools" aria-label="Giờ và tiện ích xem ngày">
        {activity==='xuatHanh'&&<AlmanacWeather date={date} today={today}/>}
        {quickInfo}
        <section className="day-card day-planner-entry"><div><h2>Tìm ngày cho một công việc</h2><p>Tra một khoảng thời gian, so sánh và lưu ngày kèm ghi chú.</p></div><Link className="btn-outline" href={`/xem-ngay/tim-ngay?tu=${date}&den=${[shiftDate(date,30),MAX_DATE].sort()[0]}&viec=${activity==='all'?'xuatHanh':activity}`}>Tìm & so sánh ngày →</Link><Link href="/xem-ngay/nhac-lich-am">Nhắc ngày giỗ, rằm & mùng 1 →</Link></section>
        <section className="day-reading-key"><h2>Đọc kết quả thế nào?</h2><p>Chọn việc bạn định làm để xem mức độ phù hợp trong ngày và trên lịch tháng.</p><ul><li><span className="day-key-mark is-recommended" />Nên làm: phù hợp theo lịch cổ truyền.</li><li><span className="day-key-mark is-avoid" />Nên tránh: nên cân nhắc chọn ngày khác.</li><li><span className="day-key-mark is-mixed" />Cần cân nhắc: có điểm chưa thống nhất hoặc khác nhau theo giờ.</li><li><span className="day-key-mark is-unknown" />Bình thường: chưa có thông tin rõ ràng cho việc này.</li></ul><a href="#nguon-lich">Cách xem ngày và nguồn tham khảo</a></section>
      </aside>
    </div>
  </>;
}
