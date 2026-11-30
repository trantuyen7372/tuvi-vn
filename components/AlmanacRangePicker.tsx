'use client';
import {useRef,useState} from 'react';
import {formatVietnamDate,isAlmanacDate,MIN_DATE,MAX_DATE,shiftDate} from '@/lib/almanac-date';
import {parseRangeDate,validateRange} from '@/lib/almanac-ranges';
export default function AlmanacRangePicker({from,to,today,disabled,onApply}:{from:string;to:string;today:string;disabled:boolean;onApply:(from:string,to:string)=>void}){
  const toggleButton=useRef<HTMLButtonElement>(null);
  const close=()=>{setOpen(false);toggleButton.current?.focus();};
  const[open,setOpen]=useState(false),[month,setMonth]=useState(today.slice(0,7)+'-01'),[start,setStart]=useState(today),[end,setEnd]=useState(today),[target,setTarget]=useState<'from'|'to'>('from'),[error,setError]=useState('');
  const nextMonth=shiftDate(month,32).slice(0,7)+'-01',previousMonth=shiftDate(month,-1).slice(0,7)+'-01';
  const last=shiftDate(nextMonth,-1),count=Number(last.slice(8));
  const padding=(new Date(month+'T12:00:00Z').getUTCDay()+6)%7;
  function toggle(){
    if(!open){const initial=parseRangeDate(from)||today,finish=parseRangeDate(to);setStart(initial);setEnd(finish&&finish>=initial?finish:initial);setMonth(initial.slice(0,7)+'-01');setTarget('from');setError('');}
    setOpen(!open);
  }
  function pick(date:string){
    setError('');
    if(target==='from'){setStart(date);setEnd(date);setTarget('to');}
    else if(date<start){setStart(date);setEnd(date);}
    else setEnd(date);
  }
  return <div className="planner-range-picker"><button ref={toggleButton} type="button" className="planner-picker-toggle" disabled={disabled} aria-expanded={open} aria-controls="range-picker-panel" onClick={toggle}>Chọn trên lịch <span aria-hidden="true">{open?'−':'+'}</span></button>
    {open&&<div id="range-picker-panel" className="planner-picker-panel">
      <div className="planner-picker-targets"><button type="button" aria-pressed={target==='from'} onClick={()=>setTarget('from')}>Ngày bắt đầu<b>{formatVietnamDate(start)}</b></button><button type="button" aria-pressed={target==='to'} onClick={()=>setTarget('to')}>Ngày kết thúc<b>{formatVietnamDate(end)}</b></button></div>
      <p className="planner-picker-instruction" role="status">{target==='from'?'Chọn ngày bắt đầu.':'Chọn ngày kết thúc, tối đa 93 ngày mỗi khoảng.'}</p>
      <div className="planner-picker-month"><button type="button" aria-label="Lịch khoảng ngày: tháng trước" disabled={!isAlmanacDate(previousMonth)} onClick={()=>setMonth(previousMonth)}>‹</button><h3>Tháng {Number(month.slice(5,7))}/{month.slice(0,4)}</h3><button type="button" aria-label="Lịch khoảng ngày: tháng sau" disabled={!isAlmanacDate(nextMonth)} onClick={()=>setMonth(nextMonth)}>›</button></div>
      <div className="planner-picker-week" aria-hidden="true">{['T2','T3','T4','T5','T6','T7','CN'].map(d=><span key={d}>{d}</span>)}</div>
      <div className="planner-picker-days" role="group" aria-label={`Ngày trong tháng ${Number(month.slice(5,7))}/${month.slice(0,4)}`}>
        {Array.from({length:padding},(_,i)=><span key={'padding'+i}/>)}
        {Array.from({length:count},(_,i)=>{const date=month.slice(0,8)+String(i+1).padStart(2,'0');return <button type="button" key={date} aria-label={`Chọn ${formatVietnamDate(date)}`} aria-pressed={date===start||date===end} className={`${date>=start&&date<=end?'is-in-range':''} ${date===start||date===end?'is-endpoint':''}`} disabled={date<MIN_DATE||date>MAX_DATE} onClick={()=>pick(date)}>{i+1}</button>;})}
      </div>
      {error&&<p role="alert" className="planner-error">{error}</p>}
      <div className="planner-picker-actions"><button type="button" className="btn-outline" onClick={close}>Đóng lịch</button><button type="button" className="btn" onClick={()=>{try{validateRange(start,end);onApply(start,end);close();}catch(e){setError((e as Error).message);}}}>Áp dụng khoảng ngày</button></div>
    </div>}
  </div>;
}
