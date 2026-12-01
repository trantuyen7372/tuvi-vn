'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import type {AlternativeDays} from '@/lib/almanac-planner';
import type {ActivityId} from '@/lib/almanac-activities';
import {formatVietnamDate} from '@/lib/almanac-date';
import {almanacHref} from '@/lib/almanac-navigation';
export default function AlmanacAlternatives({date,version,activity,alternatives}:{date:string;version:string;activity:ActivityId;alternatives:AlternativeDays|null}){
  const key=`${date}:${activity}:${version}`;
  const cache=useRef(new Map<string,AlternativeDays>());
  const [result,setResult]=useState(alternatives),[error,setError]=useState<{key:string;message:string}>(),[attempt,setAttempt]=useState(0);
  const matches=(value:AlternativeDays|null)=>value?.date===date&&value.activity===activity&&value.version===version;
  const current=matches(result)?result:matches(alternatives)?alternatives:null;
  useEffect(()=>{
    const controller=new AbortController();
    if(alternatives)cache.current.set(`${alternatives.date}:${alternatives.activity}:${alternatives.version}`,alternatives);
    const saved=cache.current.get(key);if(saved){setResult(saved);return;}
    setError(undefined);
    void(async()=>{try{
      const query=new URLSearchParams({date,viec:activity,v:version});
      const response=await fetch(`/api/almanac/alternatives?${query}`,{signal:controller.signal,credentials:'omit'}),data=await response.json();
      if(!response.ok)throw Error(data.error||'Không thể tải gợi ý. Vui lòng thử lại.');
      if(data.date!==date||data.activity!==activity||data.version!==version||!Array.isArray(data.days))throw Error('Gợi ý không khớp ngày và công việc đang xem.');
      if(!controller.signal.aborted){cache.current.set(key,data);setResult(data);}
    }catch(e){if(!controller.signal.aborted)setError({key,message:(e as Error).message});}})();
    return()=>controller.abort();
  },[key,date,activity,version,alternatives,attempt]);
  return <div className="day-suggestions day-alternatives" aria-busy={!current&&error?.key!==key}>
    <h3>Những ngày tốt sắp tới</h3>
    {!current?error?.key===key?<p role="alert">{error.message} <button type="button" className="day-text-button" onClick={()=>setAttempt(n=>n+1)}>Thử lại</button></p>:<p role="status">Đang tìm ngày tốt cho công việc đang chọn…</p>:<>
      <p>{current.searched===0?'Đã đến ngày cuối trong phạm vi lịch 1900–2100.':`Gợi ý những ngày sau ngày đang xem, đến ${formatVietnamDate(current.until)}.`}</p>
      {current.days.length?<div className="day-alternative-list">{current.days.map(day=><Link prefetch={false} key={day.date} href={almanacHref(day.date,activity)}><b>{formatVietnamDate(day.date)}</b><span>{day.weekday}</span><small>{day.reason}{day.boundary?' Ngày giao tiết có thể khác nhau theo giờ; hãy xem chi tiết.':''}</small></Link>)}</div>:current.searched>0&&<p className="day-alternative-empty">Chưa tìm thấy ngày tốt cho việc này trong khoảng trên. Bạn có thể mở trang tìm ngày để xem thêm các lựa chọn.</p>}
    </>}
  </div>;
}
