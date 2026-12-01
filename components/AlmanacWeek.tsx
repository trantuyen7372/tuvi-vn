import Link from 'next/link';
import type {CalendarDay} from './AlmanacCalendar';
import {almanacHref, type ActivityFilter} from '@/lib/almanac-navigation';
import {formatVietnamDate} from '@/lib/almanac-date';
import {calendarRating} from '@/lib/almanac-verdict';

const WEEKDAYS=['CN','T2','T3','T4','T5','T6','T7'];

export default function AlmanacWeek({days,date,today,activity}:{days:CalendarDay[];date:string;today:string;activity:ActivityFilter}){
  return <nav className="day-week-strip" aria-label="Chọn nhanh ngày trong tuần">
    {days.map(day=>{
      const weekday=WEEKDAYS[new Date(day.solarDate+'T12:00:00Z').getUTCDay()];
      const status=activity==='all'?day.overviewStatus:day.statuses[activity],rating=calendarRating(status,activity);
      return <Link prefetch={false} key={day.solarDate} href={almanacHref(day.solarDate,activity)}
        className={`day-week-item ${day.solarDate===date?'is-selected':''} is-${status}`}
        title={`${rating.label} · ${rating.context}${status==='mixed'?' · Tùy việc/cần cân nhắc':''}`}
        aria-current={day.solarDate===date?'date':undefined}
        aria-label={`${weekday}, ${formatVietnamDate(day.solarDate)}, âm lịch ${day.lunarDay}/${day.lunarMonth}${day.isLeapMonth?' nhuận':''}${day.solarDate===today?', hôm nay':''}, ${rating.label}, ${rating.context}`}>
        <span>{day.solarDate===today?'Nay':weekday}</span><b>{day.solarDay}</b>
        <small>{rating.short}</small>
      </Link>;
    })}
  </nav>;
}
