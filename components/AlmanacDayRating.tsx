import type {ActivityAssessment,ActivityId} from '@/lib/almanac-activities';
import type {ActivityFilter} from '@/lib/almanac-navigation';
import {calendarRating,summarizeDay} from '@/lib/almanac-verdict';
import {formatVietnamDate} from '@/lib/almanac-date';
import AlmanacActivityOptions from './AlmanacActivityOptions';

export default function AlmanacDayRating({date,activity,assessments,onActivityChange}:{date:string;activity:ActivityFilter;assessments:Record<ActivityId,ActivityAssessment>;onActivityChange:(id:string)=>void}){
  const status=activity==='all'?summarizeDay(assessments).status:assessments[activity].status;
  const rating=calendarRating(status,activity);
  const cautions=assessments[activity==='all'?'xuatHanh':activity].cautions;
  return <section className={`day-rating-banner is-${status}`} aria-labelledby="calendar-rating-title">
    <div className="day-rating-copy" aria-live="polite" aria-atomic="true">
      <p className="day-rating-date">NHẬN ĐỊNH NGÀY {formatVietnamDate(date)}</p>
      <div className="day-rating-headline"><span aria-hidden="true">{rating.symbol}</span><h2 id="calendar-rating-title">{rating.label}</h2></div>
      <p className="day-rating-context">{rating.context}{status==='mixed'&&<b> · {activity==='all'?'Tùy công việc':'Cần cân nhắc'}</b>}</p>
      <p className="day-rating-description">{rating.description}</p>
      <a className="day-rating-evidence" href="#ket-luan-ngay">{cautions?.length?'Xem đánh giá và lưu ý trong ngày':'Vì sao có đánh giá này?'}</a>
    </div>
    <div className="day-activity-select"><label htmlFor="day-activity">Việc cần xem</label><select id="day-activity" value={activity} onChange={e=>onActivityChange(e.target.value)}>
      <option value="all">Tổng quan các công việc</option><AlmanacActivityOptions value={activity}/>
    </select><p>Chọn việc để lịch tuần và lịch tháng cùng cập nhật.</p></div>
  </section>;
}
