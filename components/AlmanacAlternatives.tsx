import Link from 'next/link';
import type {AlternativeDays} from '@/lib/almanac-planner';
import type {ActivityId} from '@/lib/almanac-activities';
import {formatVietnamDate} from '@/lib/almanac-date';
import {almanacHref} from '@/lib/almanac-navigation';
export default function AlmanacAlternatives({activity,alternatives}:{activity:ActivityId;alternatives:AlternativeDays}){
  const days=alternatives.byActivity[activity];
  return <div className="day-suggestions day-alternatives"><h3>Ngày tốt gần nhất cho việc này</h3>
    <p>{alternatives.searched===0?'Đã đến ngày cuối trong phạm vi lịch 1900–2100.':`Tìm sau ngày đang xem đến ${formatVietnamDate(alternatives.until)}, có thể sang tháng hoặc năm tiếp theo.`}</p>
    {days.length?<div className="day-alternative-list">{days.map(day=><Link prefetch={false} key={day.date} href={almanacHref(day.date,activity)}><b>{formatVietnamDate(day.date)}</b><span>{day.weekday}</span><small>{day.assessment.periods[0].reasons[0]}{day.boundary?' Có giao tiết: xem căn cứ từng khoảng.':''}</small></Link>)}</div>:alternatives.searched>0&&<p className="day-alternative-empty">Chưa tìm thấy ngày được ghi thuận cho việc này trong khoảng trên. Các trạng thái khác vẫn có thể tra cứu ở trang tìm ngày.</p>}
  </div>;
}
