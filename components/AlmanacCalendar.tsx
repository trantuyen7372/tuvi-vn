'use client';

import Link from 'next/link';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import { CALENDAR_RATING,calendarRating } from '@/lib/almanac-verdict';
import type { AlmanacDay } from '@/lib/almanac';
import { ACTIVITY_RULES, SUPPORTED_ACTIVITIES, type ActivityId, type AssessmentStatus } from '@/lib/almanac-activities';
import { almanacHref, type ActivityFilter } from '@/lib/almanac-navigation';
import {dateFromVietnamFields} from '@/lib/almanac-date';

export type CalendarDay = Pick<AlmanacDay, 'solarDate' | 'solarDay' | 'lunarDay' | 'lunarMonth' | 'isLeapMonth' | 'isHoangDao' | 'canChiDay'> & { statuses: Record<ActivityId, AssessmentStatus>;overviewStatus:AssessmentStatus };

export default function AlmanacCalendar({ days, selectedDate, today, previousMonth, nextMonth, filter }: {
  days: CalendarDay[]; selectedDate: string; today: string; previousMonth: string | null; nextMonth: string | null;
  filter: ActivityFilter;
}) {
  const [showCanChi,setShowCanChi]=useState(true),router=useRouter();
  const year = Number(selectedDate.slice(0, 4)), month = Number(selectedDate.slice(5, 7));
  const padding = (new Date(`${days[0].solarDate}T12:00:00Z`).getUTCDay() + 6) % 7;
  const matches = days.filter(d => filter === 'all' || d.statuses[filter] === 'recommended');
  return <section className="day-card month-card" aria-labelledby="month-heading" id="lich-thang">
    <div className="month-heading"><div><p className="day-eyebrow">CHỌN NGÀY KHÁC</p><h2 id="month-heading">Tháng {month} <span>/ {year}</span></h2></div>
      <div className="month-buttons">
        {previousMonth ? <Link prefetch={false} href={almanacHref(previousMonth,filter,'lich-thang')} aria-label="Tháng trước">‹</Link> : <span aria-hidden="true">‹</span>}
        {nextMonth ? <Link prefetch={false} href={almanacHref(nextMonth,filter,'lich-thang')} aria-label="Tháng sau">›</Link> : <span aria-hidden="true">›</span>}
      </div>
    </div>
    <form className="month-picker" action="/xem-ngay" method="get" aria-label="Chọn tháng và năm" onSubmit={event=>{
      event.preventDefault();const data=new FormData(event.currentTarget);
      const target=dateFromVietnamFields('01',String(data.get('thang')),String(data.get('nam')));
      if(target)router.push(almanacHref(target,filter,'lich-thang'));
    }}>
      <input type="hidden" name="ngay" value="01"/><input type="hidden" name="viec" value={filter}/>
      <div><label className="day-sr-only" htmlFor="calendar-month">Tháng của lịch</label><select id="calendar-month" name="thang" defaultValue={String(month)}>{Array.from({length:12},(_,i)=><option value={i+1} key={i}>Tháng {i+1}</option>)}</select></div>
      <div><label className="day-sr-only" htmlFor="calendar-year">Năm của lịch</label><input id="calendar-year" type="number" name="nam" required min={1900} max={2100} step={1} defaultValue={year}/></div>
      <button type="submit">Xem tháng</button>
    </form>
    <p className="month-active-filter">{filter === 'all' ? `Tổng quan ${SUPPORTED_ACTIVITIES.length} công việc` : `Đang xem: ${ACTIVITY_RULES[filter].label}`}<a href="#calendar-rating-title">{filter === 'all' ? 'Chọn công việc' : 'Đổi công việc'}</a></p>
    <div className="month-week" aria-hidden="true">{['T2','T3','T4','T5','T6','T7','CN'].map(d => <span key={d}>{d}</span>)}</div>
    <div className="month-days">
      {Array.from({length: padding}, (_,i) => <span key={`empty-${i}`} />)}
      {days.map(d => {
        const match = filter === 'all' || d.statuses[filter] === 'recommended';
        const status=filter==='all'?d.overviewStatus:d.statuses[filter],rating=calendarRating(status,filter);
        return <Link prefetch={false} href={almanacHref(d.solarDate,filter)} key={d.solarDate}
          title={`${rating.label} · ${rating.context}${status==='mixed'?' · Tùy việc/cần cân nhắc':''}`}
          className={`month-day has-verdict is-${status} ${new Date(d.solarDate+'T12:00:00Z').getUTCDay()===0?'is-sunday':''} ${d.solarDate === selectedDate ? 'is-selected' : ''} ${d.solarDate === today ? 'is-today' : ''} ${!match ? 'is-muted' : ''}`}
          aria-current={d.solarDate === selectedDate ? 'date' : undefined}
          aria-label={`${d.solarDay}/${month}/${year}, âm lịch ${d.lunarDay}/${d.lunarMonth}${d.isLeapMonth ? ' nhuận' : ''}, ${d.isHoangDao ? 'hoàng đạo' : 'hắc đạo'}${d.solarDate === today ? ', hôm nay' : ''}, ${rating.label}, ${rating.context}`}>
          <b>{d.solarDay}</b><small>{d.lunarDay === 1 ? `${d.lunarDay}/${d.lunarMonth}${d.isLeapMonth ? 'n' : ''}` : d.lunarDay}</small>
          {showCanChi&&<span className="month-can-chi">{d.canChiDay}</span>}
          <span className={`month-rating is-${status}`}>{rating.short}</span>
          <i className={`is-${status}`} aria-hidden="true" />
        </Link>;
      })}
    </div>
    <label className="month-display-option"><input type="checkbox" checked={showCanChi} onChange={e=>setShowCanChi(e.target.checked)}/> Hiện Can Chi ngày</label>
    <div className="month-legend month-verdict-legend">{(['recommended','avoid','mixed'] as const).map(status=><span key={status}><i className={`is-${status}`}/>{status==='mixed'?'Bình thường (BT)':CALENDAR_RATING[status].label}</span>)}</div>
    <p className="month-note" role="status">{filter === 'all' ? 'BT: bình thường; nguồn chưa ghi riêng hoặc có nhận định cần cân nhắc. Chọn công việc để xem căn cứ.' : `${matches.length} ngày được ghi tốt cho việc này. BT là bình thường; xem căn cứ nếu nguồn chưa ghi riêng hoặc có ý kiến khác nhau.`}</p>
  </section>;
}
