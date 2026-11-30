'use client';

import Link from 'next/link';
import { VERDICT_STATUS } from '@/lib/almanac-verdict';
import type { AlmanacDay } from '@/lib/almanac';
import { ASSESSMENT_LABELS, type ActivityId, type AssessmentStatus } from '@/lib/almanac-activities';
import { almanacHref, type ActivityFilter } from '@/lib/almanac-navigation';

export type CalendarDay = Pick<AlmanacDay, 'solarDate' | 'solarDay' | 'lunarDay' | 'lunarMonth' | 'isLeapMonth' | 'isHoangDao'> & { statuses: Record<ActivityId, AssessmentStatus> };
const ACTIVITIES = [
  ['all', 'Tất cả ngày'], ['khaiTruong', 'Khai trương'], ['cuoiHoi', 'Cưới hỏi'],
  ['xuatHanh', 'Xuất hành'], ['dongTho', 'Động thổ'], ['nhapTrach', 'Nhập trạch'],
  ['giaoDich', 'Ký kết'], ['cauTai', 'Cầu tài'],
] as const;

export default function AlmanacCalendar({ days, selectedDate, today, previousMonth, nextMonth, filter }: {
  days: CalendarDay[]; selectedDate: string; today: string; previousMonth: string | null; nextMonth: string | null;
  filter: ActivityFilter;
}) {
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
    <p className="month-active-filter">{filter === 'all' ? 'Lịch âm dương trong tháng' : `Đang xem: ${ACTIVITIES.find(a=>a[0]===filter)?.[1]}`}<a href="#ket-luan-ngay">{filter === 'all' ? 'Chọn công việc' : 'Đổi công việc'}</a></p>
    <div className="month-week" aria-hidden="true">{['T2','T3','T4','T5','T6','T7','CN'].map(d => <span key={d}>{d}</span>)}</div>
    <div className="month-days">
      {Array.from({length: padding}, (_,i) => <span key={`empty-${i}`} />)}
      {days.map(d => {
        const match = filter === 'all' || d.statuses[filter] === 'recommended';
        return <Link prefetch={false} href={almanacHref(d.solarDate,filter)} key={d.solarDate}
          title={filter==='all'?'Chọn ngày để xem tốt xấu theo công việc':VERDICT_STATUS[d.statuses[filter]].label}
          className={`month-day ${filter==='all'?'':`has-verdict is-${d.statuses[filter]}`} ${d.solarDate === selectedDate ? 'is-selected' : ''} ${d.solarDate === today ? 'is-today' : ''} ${!match ? 'is-muted' : ''}`}
          aria-current={d.solarDate === selectedDate ? 'date' : undefined}
          aria-label={`${d.solarDay}/${month}/${year}, âm lịch ${d.lunarDay}/${d.lunarMonth}${d.isLeapMonth ? ' nhuận' : ''}, ${d.isHoangDao ? 'hoàng đạo' : 'hắc đạo'}${d.solarDate === today ? ', hôm nay' : ''}${filter !== 'all' ? `, ${ASSESSMENT_LABELS[d.statuses[filter]]}` : ''}`}>
          <b>{d.solarDay}</b><small>{d.lunarDay === 1 ? `${d.lunarDay}/${d.lunarMonth}${d.isLeapMonth ? 'n' : ''}` : d.lunarDay}</small>
          <i className={filter==='all'?(d.isHoangDao ? 'is-auspicious' : ''):`is-${d.statuses[filter]}`} aria-hidden="true" />
        </Link>;
      })}
    </div>
    {filter==='all'?<div className="month-legend"><span><i /> Hoàng đạo</span><span>Chưa kết luận theo công việc</span></div>:<div className="month-legend month-verdict-legend">{(['recommended','avoid','mixed','unknown'] as const).map(status=><span key={status}><i className={`is-${status}`}/>{VERDICT_STATUS[status].label}</span>)}</div>}
    <p className="month-note" role="status">{filter === 'all' ? 'Chọn một ngày để xem kết quả chi tiết.' : `${matches.length} ngày được ghi tốt cho việc này. Các ngày khác vẫn có thể tra cứu.`}</p>
  </section>;
}
