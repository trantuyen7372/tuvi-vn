'use client';
import Link from 'next/link';
import AlmanacReport from './AlmanacReport';
import AlmanacAlternatives from './AlmanacAlternatives';
import AlmanacCalendarExport from './AlmanacCalendarExport';
import AlmanacCautions from './AlmanacCautions';
import AlmanacExplanation from './AlmanacExplanation';
import type {ActivityAssessmentView,AlmanacExplanationContext} from '@/lib/almanac-explanation';
import type {AlternativeDays} from '@/lib/almanac-planner';
import { ACTIVITY_RULES, type ActivityId, type AssessmentStatus } from '@/lib/almanac-activities';
import { activityVerdict, summarizeDay, VERDICT_STATUS } from '@/lib/almanac-verdict';
import { almanacHref, type ActivityFilter } from '@/lib/almanac-navigation';
import { formatVietnamDate, MAX_DATE, shiftDate } from '@/lib/almanac-date';

const GROUP_LABELS:Record<AssessmentStatus,string>={recommended:'Nên làm',avoid:'Nên tránh',mixed:'Cần cân nhắc',unknown:'Bình thường'};
export default function AlmanacVerdict({date,activity,assessments,onActivityChange,alternatives,version,explanation,cautions}:{
  version:string;alternatives:AlternativeDays|null;date:string;activity:ActivityFilter;assessments:Record<ActivityId,ActivityAssessmentView>;onActivityChange:(value:string)=>void;
  explanation:AlmanacExplanationContext;
  cautions?:string[];
}){
  const overall=summarizeDay(assessments);
  const selected=activity==='all'?null:assessments[activity];
  const verdict=activity==='all'?{...overall,symbol:VERDICT_STATUS[overall.status].symbol}:activityVerdict(activity,assessments[activity].status);
  return <section id="ket-luan-ngay" className={`day-verdict is-${verdict.status}`} aria-labelledby="day-verdict-title">
    <p className="day-verdict-eyebrow">KẾT LUẬN NHANH · {formatVietnamDate(date)}</p>
    <div className="day-verdict-answer" aria-live="polite" aria-atomic="true"><span className="day-verdict-symbol" aria-hidden="true">{verdict.symbol}</span><div><h2 id="day-verdict-title">{verdict.title}</h2>{!selected&&<p>{verdict.description}</p>}</div></div>
    <AlmanacCautions cautions={cautions}/>
    {selected&&activity!=='all'?<>
      <AlmanacExplanation id="giai-thich-ngay" key={activity} activity={activity} assessment={selected} canChiDay={explanation.canChiDay} context={explanation}/>
      <AlmanacAlternatives date={date} version={version} activity={activity} alternatives={alternatives}/>
      <div className="day-verdict-actions"><a href="#danh-gia-cong-viec">Lưu ngày đang xem ↓</a><Link prefetch={false} href={`/xem-ngay/tim-ngay?tu=${date}&den=${[shiftDate(date,30),MAX_DATE].sort()[0]}&viec=${activity}`}>Tìm ngày tốt cho việc này →</Link></div>
      <AlmanacCalendarExport entries={[{date,activity}]}/>
    </>:<div className="day-verdict-groups">{(Object.keys(GROUP_LABELS) as AssessmentStatus[]).map(status=>overall.groups[status].length>0&&<div className={`day-verdict-group is-${status}`} key={status}><h3><span aria-hidden="true">{VERDICT_STATUS[status].symbol}</span>{GROUP_LABELS[status]}</h3><div>{overall.groups[status].map(id=><Link prefetch={false} key={id} href={almanacHref(date,id)} onClick={e=>{e.preventDefault();onActivityChange(id);}}>{ACTIVITY_RULES[id].label}<span aria-hidden="true"> ↗</span></Link>)}</div></div>)}</div>}
    <p className="day-verdict-note">Kết quả chưa xét tuổi hoặc ngày giờ sinh của bạn. Thông tin lịch cổ truyền mang tính tham khảo, chưa có kiểm chứng khoa học về khả năng dự đoán kết quả công việc.</p>
    <AlmanacReport key={`${date}:${activity}`} date={date} activity={activity} version={version}/>
  </section>;
}
