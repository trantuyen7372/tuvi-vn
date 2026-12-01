'use client';
import {createContext,useContext,useEffect,useId,useState,type ReactNode} from 'react';
import type {ActivityId} from '@/lib/almanac-activities';
import {formatVietnamDate} from '@/lib/almanac-date';
const Selection=createContext<{id:string;dates:string[];ready:boolean;toggle:(date:string)=>void}|null>(null);
export function CompareWorkDate({date}:{date:string}){
  const selection=useContext(Selection);if(!selection)return null;
  const checked=selection.dates.includes(date);
  return <label className="work-compare-check"><input type="checkbox" name="ngay" value={date} form={selection.id} checked={checked} onChange={()=>selection.toggle(date)} disabled={selection.ready&&selection.dates.length===3&&!checked}/> So sánh {formatVietnamDate(date)}</label>;
}
export default function ActivityComparison({from,to,activity,children}:{from:string;to:string;activity:ActivityId;children:ReactNode}){
  const id=useId(),[dates,setDates]=useState<string[]>([]),[ready,setReady]=useState(false),[error,setError]=useState('');
  useEffect(()=>setReady(true),[]);
  function toggle(date:string){setError('');setDates(current=>current.includes(date)?current.filter(d=>d!==date):current.length<3?[...current,date]:current);}
  return <Selection.Provider value={{id,dates,ready,toggle}}>{children}<form id={id} className={`work-compare-bar ${dates.length?'has-selection':''}`} action="/xem-ngay/tim-ngay#so-sanh" method="get" onSubmit={event=>{const count=new FormData(event.currentTarget).getAll('ngay').length;if(count<2||count>3){event.preventDefault();setError('Chọn 2–3 ngày để so sánh.');}}}>
    <input type="hidden" name="tu" value={from}/><input type="hidden" name="den" value={to}/><input type="hidden" name="viec" value={activity}/>
    <div><strong>{dates.length?`Đã chọn ${dates.length}/3 ngày`:'So sánh các phương án'}</strong><p>Đánh dấu 2–3 ngày ở danh sách rồi mở bảng đối chiếu.</p></div><button className="btn" type="submit" disabled={ready&&dates.length<2}>So sánh ngày đã chọn</button>{dates.length>0&&<button type="button" className="btn-outline" onClick={()=>setDates([])}>Bỏ chọn</button>}{error&&<p role="alert">{error}</p>}
  </form></Selection.Provider>;
}
