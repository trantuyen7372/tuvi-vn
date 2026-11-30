'use client';
import Link from 'next/link';
import AlmanacReport from './AlmanacReport';
import AlmanacAlternatives from './AlmanacAlternatives';
import AlmanacCalendarExport from './AlmanacCalendarExport';
import AlmanacActivityOptions from './AlmanacActivityOptions';
import AlmanacCautions from './AlmanacCautions';
import type {AlternativeDays} from '@/lib/almanac-planner';
import { ACTIVITY_RULES, type ActivityId, type ActivityAssessment, type AssessmentStatus } from '@/lib/almanac-activities';
import { activityVerdict, summarizeDay, VERDICT_STATUS } from '@/lib/almanac-verdict';
import { almanacHref, type ActivityFilter } from '@/lib/almanac-navigation';
import { formatVietnamDate, MAX_DATE, shiftDate } from '@/lib/almanac-date';

const GROUP_LABELS:Record<AssessmentStatus,string>={recommended:'Nên làm',avoid:'Nên tránh',mixed:'Cần cân nhắc',unknown:'Chưa rõ'};
export default function AlmanacVerdict({date,activity,assessments,onActivityChange,alternatives,version}:{
  version:string;alternatives:AlternativeDays;date:string;activity:ActivityFilter;assessments:Record<ActivityId,ActivityAssessment>;onActivityChange:(value:string)=>void;
}){
  const overall=summarizeDay(assessments);
  const selected=activity==='all'?null:assessments[activity];
  const verdict=activity==='all'?{...overall,symbol:VERDICT_STATUS[overall.status].symbol}:activityVerdict(activity,assessments[activity].status);
  const reasons=selected?.periods.length===1?[...new Set(selected.periods[0].reasons)].slice(0,2):[];
  return <section id="ket-luan-ngay" className={`day-verdict is-${verdict.status}`} aria-labelledby="day-verdict-title">
    <p className="day-verdict-eyebrow">KẾT LUẬN NHANH · {formatVietnamDate(date)}</p>
    <div className="day-verdict-answer" aria-live="polite" aria-atomic="true"><span className="day-verdict-symbol" aria-hidden="true">{verdict.symbol}</span><div><h2 id="day-verdict-title">{verdict.title}</h2><p>{verdict.description}</p></div></div>
    <div className="day-activity-select"><label htmlFor="day-activity">Việc cần xem</label><select id="day-activity" value={activity} onChange={e=>onActivityChange(e.target.value)}>
      <option value="all">Tổng quan các công việc</option><AlmanacActivityOptions value={activity}/>
    </select></div>
    <AlmanacCautions cautions={(selected||assessments.xuatHanh).cautions}/>
    {selected&&activity!=='all'?<>
      {reasons.length>0&&<div className="day-verdict-why"><h3>Vì sao?</h3><ul>{reasons.map(reason=><li key={reason}>{reason}</li>)}</ul></div>}
      {selected.periods.length>1&&<div className="day-verdict-periods"><h3>Kết quả theo từng khoảng giờ Việt Nam</h3>{selected.periods.map(p=><p key={p.from} className={`is-${p.status}`}><b>{p.from}–{p.to}</b><span>{VERDICT_STATUS[p.status].symbol} {VERDICT_STATUS[p.status].label}</span></p>)}</div>}
      <AlmanacAlternatives activity={activity} alternatives={alternatives}/>
      <div className="day-verdict-actions"><a href="#danh-gia-cong-viec">Xem đầy đủ căn cứ ↓</a><Link prefetch={false} href={`/xem-ngay/tim-ngay?tu=${date}&den=${[shiftDate(date,30),MAX_DATE].sort()[0]}&viec=${activity}`}>Tìm ngày tốt cho việc này →</Link></div>
      <AlmanacCalendarExport entries={[{date,activity}]}/>
    </>:<div className="day-verdict-groups">{(Object.keys(GROUP_LABELS) as AssessmentStatus[]).map(status=>overall.groups[status].length>0&&<div className={`day-verdict-group is-${status}`} key={status}><h3><span aria-hidden="true">{VERDICT_STATUS[status].symbol}</span>{GROUP_LABELS[status]}</h3><div>{overall.groups[status].map(id=><Link prefetch={false} key={id} href={almanacHref(date,id)} onClick={e=>{e.preventDefault();onActivityChange(id);}}>{ACTIVITY_RULES[id].label}<span aria-hidden="true"> ↗</span></Link>)}</div></div>)}</div>}
    <p className="day-verdict-note">Theo lịch cổ truyền · Chưa xét tuổi riêng. Hoàng đạo/hắc đạo không thay thế đánh giá theo công việc.</p>
    <AlmanacReport key={`${date}:${activity}`} date={date} activity={activity} version={version}/>
  </section>;
}
