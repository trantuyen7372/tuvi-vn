'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { AlmanacDay } from '@/lib/almanac';
import { ACTIVITY_RULES, ASSESSMENT_LABELS, type ActivityId, type ActivityAssessment, type AssessmentStatus } from '@/lib/almanac-activities';
import { almanacHref, parseActivity } from '@/lib/almanac-navigation';
import { formatVietnamDate, isAlmanacDate, shiftDate } from '@/lib/almanac-date';
import AlmanacCalendar, { type CalendarDay } from './AlmanacCalendar';
import AlmanacDatePicker from './AlmanacDatePicker';

const STATUS_COPY: Record<AssessmentStatus, string> = {
  recommended: 'Bảng nguồn ghi thuận cho công việc này, không có ý kiến trái ngược trong các điều kiện đang xét.',
  avoid: 'Có điều kiêng trong bảng nguồn hoặc ngày kỵ dân gian. Xem căn cứ bên dưới trước khi cân nhắc.',
  mixed: 'Các bảng đối chiếu hoặc các khoảng trước/sau giao tiết cho nhận định khác nhau. Cần đọc từng căn cứ.',
  unknown: 'Nguồn chưa ghi rõ công việc này. Kết quả này không có nghĩa là ngày xấu.',
};
const STATUS_SHORT: Record<AssessmentStatus, string> = {
  recommended: 'Thuận', avoid: 'Nên kiêng', mixed: 'Khác ý kiến', unknown: 'Chưa rõ',
};
function Reasons({ assessment }: { assessment: ActivityAssessment }) {
  return <div className="day-assessment-reasons">{assessment.periods.map(period => <div key={period.from}>
    {assessment.periods.length > 1 && <p className="day-period-label">{period.from}–{period.to} · Tháng tiết khí {period.month}</p>}
    <ul>{period.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
  </div>)}</div>;
}

export default function AlmanacWorkspace({ date, today, isToday, days, previousMonth, nextMonth, assessments, boundary, overview, quickInfo }: {
  date: string; today: string; isToday: boolean; days: CalendarDay[];
  previousMonth: string | null; nextMonth: string | null;
  assessments: AlmanacDay['assessments']; boundary: string | null; overview: ReactNode; quickInfo: ReactNode;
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
  const counts = Object.fromEntries((Object.keys(STATUS_SHORT) as AssessmentStatus[]).map(status => [status,
    Object.values(assessments).filter(a => a.status === status).length])) as Record<AssessmentStatus,number>;
  const suggestions = activity === 'all' ? [] : days.filter(d => d.solarDate > date && d.statuses[activity] === 'recommended').slice(0,3);
  function changeActivity(value: string) {
    const filter = parseActivity(value);
    const url = new URL(window.location.href);
    if (filter === 'all') url.searchParams.delete('viec'); else url.searchParams.set('viec',filter);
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
    <noscript><style>{'.day-workspace-aside{display:block!important;position:static!important}.day-calendar-toggle{display:none!important}'}</style></noscript>
    <section className="day-toolbar" aria-label="Chọn ngày tra cứu">
      <AlmanacDatePicker key={date} date={date} activity={activity} />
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
    <div className="day-workspace">
      <div className="day-workspace-main">
        {overview}
        <section className="day-card day-assessment-panel" id="danh-gia-cong-viec" aria-labelledby="assessment-title">
          <div className="day-panel-heading"><div><p className="day-eyebrow">KẾT QUẢ TRA CỨU</p><h2 id="assessment-title">Ngày này phù hợp việc gì?</h2></div><a href="#cach-loc-ngay" className="day-help-link">Cách đánh giá</a></div>
          <div className="day-activity-select"><label htmlFor="day-activity">Việc cần xem</label><select id="day-activity" value={activity} onChange={e=>changeActivity(e.target.value)}>
            <option value="all">Tổng quan các công việc</option>
            {(Object.keys(ACTIVITY_RULES) as ActivityId[]).map(id=><option key={id} value={id}>{ACTIVITY_RULES[id].label}</option>)}
          </select></div>
          {boundary && <p className="day-boundary-note">{boundary}</p>}
          <p className="day-sr-only" role="status">{activity === 'all' ? 'Đang xem tổng quan 7 công việc.' : `${ACTIVITY_RULES[activity].label}: ${ASSESSMENT_LABELS[assessments[activity].status]}`}</p>
          {selected && activity !== 'all' ? <div className={`day-focused-result is-${selected.status}`}>
            <div className="day-focused-heading"><h3>{ACTIVITY_RULES[activity].label}</h3><span className={`day-status is-${selected.status}`}>{ASSESSMENT_LABELS[selected.status]}</span></div>
            <p>{STATUS_COPY[selected.status]}</p><h4>Căn cứ đối chiếu</h4><Reasons assessment={selected} />
            <div className="day-suggestions"><h4>Ngày thuận tiếp theo trong tháng</h4>
              {suggestions.length ? <div>{suggestions.map(d=><Link prefetch={false} key={d.solarDate} href={almanacHref(d.solarDate,activity)}>{formatVietnamDate(d.solarDate)}</Link>)}</div>
                : <p>Chưa có ngày được ghi thuận sau ngày đang xem trong tháng này.{nextMonth && <> <Link prefetch={false} href={almanacHref(nextMonth,activity)}>Tra tháng sau</Link>.</>}</p>}
            </div>
            <button className="day-text-button" type="button" onClick={()=>changeActivity('all')}>Xem lại tất cả công việc</button>
          </div> : <>
            <div className="day-result-counts" aria-label="Tổng hợp trạng thái">{(Object.keys(STATUS_SHORT) as AssessmentStatus[]).map(status=><div key={status} className={`is-${status}`}><b>{counts[status]}</b><span>{STATUS_SHORT[status]}</span></div>)}</div>
            <div className="day-assessment-grid">{(Object.keys(ACTIVITY_RULES) as ActivityId[]).map(id=>{
              const assessment=assessments[id];
              return <details key={id} className={`day-assessment is-${assessment.status}`}>
                <summary><b>{ACTIVITY_RULES[id].label}</b><span className={`day-status is-${assessment.status}`}>{ASSESSMENT_LABELS[assessment.status]}</span><i aria-hidden="true">+</i></summary>
                <Reasons assessment={assessment} /><button className="day-text-button" type="button" onClick={()=>changeActivity(id)}>Tìm ngày khác cho việc này</button>
              </details>;
            })}</div>
          </>}
          <p className="day-assessment-note">Tham khảo theo bảng lịch cổ truyền, chưa xét tuổi riêng. Trạng thái “chưa đủ dữ liệu” không có nghĩa là ngày xấu.</p>
        </section>
        {quickInfo}
      </div>
      <aside id="workspace-calendar" className={`day-workspace-aside ${calendarOpen ? 'is-open' : ''}`} aria-label="Tra cứu trong tháng">
        <AlmanacCalendar days={days} selectedDate={date} today={today} previousMonth={previousMonth} nextMonth={nextMonth} filter={activity} />
        <section className="day-reading-key"><h2>Đọc kết quả thế nào?</h2><p>Chọn một công việc để đối chiếu với lịch tháng. Mở từng kết quả để xem căn cứ.</p><ul><li><span className="day-key-mark is-recommended" />Thuận: bảng ghi nên làm.</li><li><span className="day-key-mark is-avoid" />Nên kiêng: có điều cần tránh.</li><li><span className="day-key-mark is-mixed" />Khác ý kiến: cần xem từng căn cứ.</li><li><span className="day-key-mark is-unknown" />Chưa rõ: nguồn chưa ghi đủ.</li></ul><a href="#nguon-lich">Xem phương pháp và nguồn</a></section>
      </aside>
    </div>
  </>;
}
