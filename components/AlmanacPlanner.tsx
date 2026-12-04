'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import type {PlannerDay} from '@/lib/almanac-planner';
import {ACTIVITY_RULES,ASSESSMENT_LABELS,type ActivityId,type ActivityAssessment,type AssessmentStatus} from '@/lib/almanac-activities';
import {formatVietnamDate,formatVietnamDateTime,isAlmanacDate} from '@/lib/almanac-date';
import {almanacHref} from '@/lib/almanac-navigation';
import {SaveAlmanacDate} from './SavedAlmanacDates';
import {activityVerdict} from '@/lib/almanac-verdict';
import AlmanacRangePicker from './AlmanacRangePicker';
import AlmanacMeasurement from './AlmanacMeasurement';
import AlmanacReport from './AlmanacReport';
import AlmanacCalendarExport from './AlmanacCalendarExport';
import AlmanacActivityOptions from './AlmanacActivityOptions';
import AlmanacCautions from './AlmanacCautions';
import {RANGE_PRESETS,rangePreset} from '@/lib/almanac-ranges';
import {type Availability,filterAvailability,matchingHours,availabilityQuery} from '@/lib/almanac-availability';

function Reasons({assessment}:{assessment:ActivityAssessment}){
  return <div className="planner-reasons">{assessment.periods.map(p=><div key={p.from}>{assessment.periods.length>1&&<b>{p.from}–{p.to} · Tháng {p.month}</b>}<ul>{p.reasons.map(reason=><li key={reason}>{reason}</li>)}</ul></div>)}</div>;
}
export default function AlmanacPlanner({from,to,today,activity,days,compared,error,availability,initialFilter}:{today:string;from:string;to:string;activity:ActivityId;days:PlannerDay[];compared:PlannerDay[];error:string;availability:Availability;initialFilter:AssessmentStatus|'all'}){
  const router=useRouter();
  const[interactive,setInteractive]=useState(false);
  useEffect(()=>setInteractive(true),[]);
  const[fromText,setFromText]=useState(isAlmanacDate(from)?formatVietnamDate(from):from),[toText,setToText]=useState(isAlmanacDate(to)?formatVietnamDate(to):to);
  const[selected,setSelected]=useState(compared.map(d=>d.date)),[filter,setFilter]=useState(initialFilter),[message,setMessage]=useState(''),[copyMessage,setCopyMessage]=useState('');
  const available=filterAvailability(days,availability);
  const visible=available.filter(d=>filter==='all'||d.assessment.status===filter);
  const sameVerdict=compared.length>1&&compared.every(day=>day.assessment.status===compared[0].assessment.status);
  function toggle(date:string){setMessage('');if(selected.includes(date)){setSelected(selected.filter(d=>d!==date));return;}if(selected.length===3){setMessage('Đã chọn 3 ngày. Bỏ một ngày trước khi thêm ngày khác.');return;}setSelected([...selected,date]);}
  function resultsHref(start:string,end:string,status:AssessmentStatus|'all',anchor:string){
    const query=new URLSearchParams({tu:start,den:end,viec:activity,...availabilityQuery(availability),trangThai:status});
    selected.forEach(date=>query.append('ngay',date));
    return `/xem-ngay/tim-ngay?${query}#${anchor}`;
  }
  function compare(){router.push(resultsHref(from,to,filter,'so-sanh'));}
  const followingMonth=rangePreset('nextMonth',to);
  const weekends=availability.schedule==='weekends';
  return <>
    {!error&&<AlmanacMeasurement contextKey={`${from}:${to}:${activity}`} mode={compared.length>=2?'compare':'search'}/>}
    <form className="day-card planner-search" action="/xem-ngay/tim-ngay" method="get" aria-label="Tìm ngày theo khoảng thời gian">
      <div className="planner-presets" aria-label="Chọn nhanh khoảng ngày"><span>Tìm nhanh từ hôm nay</span>{RANGE_PRESETS.map(p=><button type="submit" formNoValidate name="khoang" value={p.id} key={p.id} disabled={!rangePreset(p.id,today)}>{p.label}</button>)}</div>
      <div className="planner-search-fields"><label>Từ ngày <span>(ngày/tháng/năm)</span><input name="tu" required maxLength={10} inputMode="numeric" placeholder="01/12/2026" value={fromText} onChange={e=>setFromText(e.target.value)}/></label>
        <label>Đến ngày <span>(ngày/tháng/năm)</span><input name="den" required maxLength={10} inputMode="numeric" placeholder="31/12/2026" value={toText} onChange={e=>setToText(e.target.value)}/></label>
        <label>Việc cần làm<select aria-label="Việc cần làm" name="viec" defaultValue={activity}><AlmanacActivityOptions value={activity}/></select></label>
      </div>
      <AlmanacRangePicker from={fromText} to={toText} today={today} disabled={!interactive} onApply={(start,end)=>{setFromText(formatVietnamDate(start));setToText(formatVietnamDate(end));}}/>
      <details className="planner-availability-options" open={availability.schedule!=='all'||availability.hours!=='all'||availability.excluded.length>0}><summary>Lọc theo lịch trình (tùy chọn)</summary><fieldset className="planner-availability"><legend>Lịch trình của bạn</legend><div className="availability-fields">
        <label>Ngày trong tuần<select aria-label="Ngày trong tuần" name="lich" defaultValue={availability.schedule}><option value="all">Tất cả các ngày</option><option value="weekdays">Thứ Hai–Thứ Sáu</option><option value="weekends">Cuối tuần (Thứ Bảy, Chủ Nhật)</option></select></label>
        <label>Khung giờ hoàng đạo<select aria-label="Khung giờ hoàng đạo" name="gio" defaultValue={availability.hours}><option value="all">Không lọc giờ</option><option value="daytime">Ban ngày · 06:00–18:00</option><option value="custom">Khung giờ tự chọn bên dưới</option></select></label>
        <label>Từ giờ (tự chọn)<select aria-label="Từ giờ (tự chọn)" name="batDau" defaultValue={availability.start}>{Array.from({length:24},(_,i)=><option key={i} value={i}>{String(i).padStart(2,'0')}:00</option>)}</select></label>
        <label>Đến giờ (tự chọn)<select aria-label="Đến giờ (tự chọn)" name="ketThuc" defaultValue={availability.end}>{Array.from({length:24},(_,i)=><option key={i+1} value={i+1}>{String(i+1).padStart(2,'0')}:00</option>)}</select></label>
        <label className="availability-excluded">Bỏ ngày bận<textarea name="ban" rows={2} maxLength={1600} defaultValue={availability.excluded.map(formatVietnamDate).join(', ')} placeholder="Ví dụ: 05/12/2026, 12/12/2026"/><span>Mỗi ngày cách nhau bằng dấu phẩy hoặc xuống dòng.</span></label>
      </div><p>Bộ lọc giúp tìm giờ hoàng đạo nằm trong khoảng bạn rảnh. Đánh giá tốt/xấu của ngày vẫn được giữ nguyên. Bấm “Tìm ngày” để áp dụng.</p></fieldset></details>
      <button className="btn planner-apply" type="submit">Tìm ngày</button>
      <input type="hidden" name="trangThai" value={filter}/>
      {selected.map(date=><input type="hidden" name="ngay" value={date} key={date}/>)}
      <p>Tìm tối đa 93 ngày mỗi lần · Lịch Việt Nam, UTC+7 · Chưa xét tuổi riêng.</p>
      {error&&<p role="alert" className="planner-error">{error}</p>}
    </form>
    {!error&&<>
      <section className="day-card planner-results" id="ket-qua" aria-labelledby="planner-results-title">
        <div className="day-panel-heading"><div><p className="day-eyebrow">KẾT QUẢ THEO THỜI GIAN</p><h2 id="planner-results-title">{ACTIVITY_RULES[activity].label}</h2><p>{formatVietnamDate(from)}–{formatVietnamDate(to)} · Trong khoảng này có {days.length} ngày</p></div>
          <div className="planner-filter"><label htmlFor="planner-status-filter">Hiển thị</label><select id="planner-status-filter" disabled={!interactive} value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}>
            <option value="all">Tất cả ({available.length})</option>{(['recommended','avoid','mixed','unknown'] as const).map(status=><option key={status} value={status}>{ASSESSMENT_LABELS[status]} ({available.filter(d=>d.assessment.status===status).length})</option>)}
          </select></div></div>
        <p className="planner-hint">Chọn 2–3 ngày để xem các điểm cần cân nhắc. Danh sách được sắp theo thời gian.</p>
        <p className="planner-hint">Có {available.length}/{days.length} ngày phù hợp lịch trình. <Link href="/xem-ngay/nhac-lich-am">Tạo nhắc lịch âm lặp lại →</Link></p>
        <p role="status" className="day-sr-only">Đang hiển thị {visible.length} ngày.</p>
        {!visible.length&&<div className="planner-empty">
          <h3>{available.length>0&&filter!=='all'?`Chưa có ngày nào thuộc nhóm “${ASSESSMENT_LABELS[filter]}”`:'Không có ngày nào khớp với lịch rảnh đã chọn'}</h3>
          <p>{available.length?'Bạn có thể xem nhận định cho những ngày còn lại hoặc tìm sang tháng khác.':'Bạn có thể đổi ngày bận, ngày trong tuần hoặc khung giờ để tìm lại.'}</p>
          <div className="planner-empty-actions">
            {available.length>0&&<Link prefetch={false} className="btn-outline" href={resultsHref(from,to,'all','ket-qua')} onNavigate={()=>setFilter('all')}>Xem {available.length} ngày{weekends?' cuối tuần':''} và lý do từng ngày</Link>}
            {followingMonth&&<Link prefetch={false} className="btn-outline" href={resultsHref(followingMonth.from,followingMonth.to,filter,'ket-qua')}>{weekends?'Tìm cuối tuần tháng sau':'Tìm trong tháng sau'}</Link>}
          </div>
        </div>}
        <div className="planner-day-list">{visible.map(d=><article key={d.date} className="planner-day" data-date={d.date}>
          <label className="planner-check"><input type="checkbox" aria-label={`So sánh ngày ${formatVietnamDate(d.date)}`} checked={selected.includes(d.date)} onChange={()=>toggle(d.date)} disabled={!interactive||(selected.length===3&&!selected.includes(d.date))}/><span className="day-sr-only">Chọn so sánh</span></label>
          <div className="planner-day-content"><div className="planner-day-heading"><div><h3><Link prefetch={false} href={almanacHref(d.date,activity)}>{formatVietnamDate(d.date)}</Link></h3><p>{d.weekday} · {d.canChi}</p></div><strong className={`planner-verdict is-${d.assessment.status}`} title={ASSESSMENT_LABELS[d.assessment.status]}><span aria-hidden="true">{activityVerdict(activity,d.assessment.status).symbol}</span> {activityVerdict(activity,d.assessment.status).title}</strong></div>
            <p className="planner-lunar">{d.lunar}</p><AlmanacCautions cautions={d.assessment.cautions}/>{d.boundary&&<p className="day-boundary-note">Ngày đổi tiết khí lúc {formatVietnamDateTime(d.boundary)}. Kết quả có thể khác nhau trước và sau thời điểm này.</p>}
            {availability.hours!=='all'&&<p className="planner-matching-hours"><b>Giờ hoàng đạo trong khung đã chọn:</b> {matchingHours(d,availability).join(' · ')} (UTC+7)</p>}
            <details className="planner-evidence"><summary>Xem giải thích</summary><Reasons assessment={d.assessment}/><Link prefetch={false} href={almanacHref(d.date,activity)}>Xem lịch ngày đầy đủ ↗</Link><AlmanacReport date={d.date} activity={activity} version={d.version}/></details>
            <SaveAlmanacDate date={d.date} activity={activity}/>
          </div>
        </article>)}</div>
      </section>
      <section id="so-sanh" className="day-card planner-comparison" aria-labelledby="compare-title">
        <div className="day-panel-heading"><div><p className="day-eyebrow">ĐỐI CHIẾU CÙNG CÔNG VIỆC</p><h2 id="compare-title">So sánh ngày · {ACTIVITY_RULES[activity].label}</h2></div>{compared.length>0&&<button className="btn-outline" type="button" disabled={!interactive} onClick={async()=>{try{await navigator.clipboard.writeText(window.location.href);setCopyMessage('Đã sao chép liên kết so sánh.');}catch{setCopyMessage('Sao chép địa chỉ trên thanh trình duyệt để chia sẻ.');}}}>Sao chép so sánh</button>}</div>
        <p role="status">{copyMessage}</p>
        {!compared.length?<p>Đánh dấu 2–3 ngày trong danh sách rồi bấm “So sánh đã chọn”. Bạn có thể đổi khoảng tìm kiếm để thêm ngày ở tháng khác.</p>:<>
          {compared.length===1&&<p>Bạn đã chọn một ngày. Hãy chọn thêm một hoặc hai ngày để so sánh.</p>}
          {compared.length>1&&<section className="planner-differences" aria-label="Điểm khác nhau giữa các ngày">
            <p>{sameVerdict?`Cả ${compared.length} ngày đều có cùng nhận định cho việc ${ACTIVITY_RULES[activity].label.toLocaleLowerCase('vi-VN')}. Bạn có thể chọn theo lịch rảnh và giờ tổ chức.`:'Các ngày có nhận định khác nhau cho công việc bạn chọn.'}</p>
            <ul>{compared.map(day=>{
              const slots=matchingHours(day,availability);
              const fits=filterAvailability([day],availability).length>0;
              return <li key={day.date}><b>{day.weekday}, {formatVietnamDate(day.date)}</b> · {ASSESSMENT_LABELS[day.assessment.status]}
                {!fits?' · Ngoài lịch trình đã chọn':''}{availability.hours!=='all'&&slots.length>0?` · Giờ hoàng đạo trùng giờ rảnh: ${slots.join(', ')}`:''}
              </li>;
            })}</ul>
          </section>}
          <div className="planner-compare-grid">{compared.map(d=><article key={d.date} className="planner-compare-day">
            <h3>{formatVietnamDate(d.date)}</h3><p>{d.weekday} · {d.canChi}</p><strong className={`planner-verdict is-${d.assessment.status}`} title={ASSESSMENT_LABELS[d.assessment.status]}><span aria-hidden="true">{activityVerdict(activity,d.assessment.status).symbol}</span> {activityVerdict(activity,d.assessment.status).title}</strong><AlmanacCautions cautions={d.assessment.cautions}/>
            <dl><div><dt>Âm lịch</dt><dd>{d.lunar}</dd></div><div><dt>Giải thích cho việc {ACTIVITY_RULES[activity].label.toLowerCase()}</dt><dd><Reasons assessment={d.assessment}/></dd></div>
              <div><dt>Giao tiết trong ngày</dt><dd>{d.boundary?formatVietnamDateTime(d.boundary)+' (UTC+7)':'Không đổi tháng tiết khí trong ngày'}</dd></div>
              <div><dt>Giờ hoàng đạo (tham khảo)</dt><dd><ul>{d.hours.map(h=><li key={h}>{h}</li>)}</ul></dd></div></dl>
            <Link prefetch={false} className="planner-link" href={almanacHref(d.date,activity)}>Xem lịch ngày đầy đủ ↗</Link><SaveAlmanacDate date={d.date} activity={activity}/>
          </article>)}</div><AlmanacCalendarExport entries={compared.map(d=>({date:d.date,activity}))} label="Xuất các ngày so sánh"/><p className="planner-hint">Bộ quy tắc: {compared[0].version}. Giờ hoàng đạo không bảo đảm phù hợp mọi công việc.</p>
        </>}
      </section>
      {selected.length>0&&<div className="planner-selection" aria-label="Ngày đang chọn để so sánh"><div><b>Đã chọn {selected.length}/3 ngày</b><div className="planner-selection-dates">{selected.map(date=><button type="button" key={date} aria-label={`Bỏ ngày ${formatVietnamDate(date)}`} onClick={()=>toggle(date)}>{formatVietnamDate(date)} <span aria-hidden="true">×</span></button>)}</div></div><button className="btn" type="button" disabled={!interactive||selected.length<2} onClick={compare}>So sánh đã chọn</button><p role="status">{message||'Chọn tối đa 3 ngày.'}</p></div>}
      <noscript><p className="planner-empty">Bạn vẫn có thể tìm ngày và đọc giải thích. Bật JavaScript để chọn so sánh hoặc lưu vào tài khoản.</p></noscript>
    </>}
  </>;
}
