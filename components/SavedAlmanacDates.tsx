'use client';
import './saved-almanac.css';
import {useEffect,useId,useRef,useState} from 'react';
import Link from 'next/link';
import type {SavedDate} from '@/lib/customers/saved-dates';
import {ACTIVITY_RULES,type ActivityId} from '@/lib/almanac-activities';
import {formatVietnamDate} from '@/lib/almanac-date';
import {almanacHref} from '@/lib/almanac-navigation';
import {AUTH_CHANGED,AUTH_STORAGE_KEY} from '@/lib/customers/client';
import AlmanacCalendarExport from './AlmanacCalendarExport';

export const SAVED_DATES_CHANGED='tuvi:saved-dates-changed';
async function request(method='GET',body?:unknown,signal?:AbortSignal){
  const response=await fetch('/api/account/dates',{method,cache:'no-store',signal,headers:method==='GET'?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  const result=await response.json();
  if(response.status===401)return null;
  if(!response.ok)throw Error(result.error||'Không thể lưu thay đổi. Vui lòng thử lại.');
  return result;
}
export function SaveAlmanacDate({date,activity}:{date:string;activity:ActivityId}){
  const noteId=useId();
  const[ready,setReady]=useState(false),[guest,setGuest]=useState(false),[note,setNote]=useState(''),[saved,setSaved]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[next,setNext]=useState(almanacHref(date,activity));
  useEffect(()=>{setNext(window.location.pathname+window.location.search+window.location.hash);},[]);
  async function load(){
    setBusy(true);setReady(false);setError('');setMessage('');
    try{const data=await request();setGuest(!data);if(data){const existing=data.dates.find((d:SavedDate)=>d.date===date&&d.activity===activity);setSaved(!!existing);setNote(existing?.note||'');}setReady(true);}
    catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  return <details className="planner-save" onToggle={e=>{if(e.currentTarget.open&&!busy)void load();}}>
    <summary>{saved?'Đã lưu · sửa ghi chú':'Lưu ngày & ghi chú'}</summary>
    <div>{busy&&!ready&&<p role="status">Đang kiểm tra tài khoản…</p>}
      {guest?<p><Link href={`/dang-nhap?next=${encodeURIComponent(next)}`}>Đăng nhập để lưu ngày</Link>. Ngày đã lưu được xem lại trong tài khoản.</p>:ready&&<form onSubmit={async e=>{
        e.preventDefault();setBusy(true);setError('');setMessage('');
        try{const data=await request('POST',{date,activity,note});if(!data){setGuest(true);return;}setSaved(true);setNote(data.saved.note);setMessage('Đã lưu ngày và ghi chú riêng tư.');window.dispatchEvent(new Event(SAVED_DATES_CHANGED));}
        catch(e){setError((e as Error).message);}finally{setBusy(false);}
      }}><label htmlFor={noteId}>Ghi chú riêng tư</label><textarea id={noteId} maxLength={500} rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="Ví dụ: Trao đổi với gia đình trước khi chốt"/><small>{note.length}/500 ký tự · {ACTIVITY_RULES[activity].label}</small><button className="btn-outline" disabled={busy}>{busy?'Đang lưu…':saved?'Cập nhật ghi chú':'Lưu vào tài khoản'}</button></form>}
      {error&&<p role="alert">{error} <button type="button" onClick={()=>void load()}>Thử lại</button></p>}{message&&<p role="status">{message}</p>}
    </div>
  </details>;
}

export default function SavedAlmanacDates(){
  const[dates,setDates]=useState<SavedDate[]>([]),[loading,setLoading]=useState(true),[guest,setGuest]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const mounted=useRef(false),sequence=useRef(0),identityGeneration=useRef(0),controller=useRef<AbortController|null>(null),owner=useRef<string|null>(null);
  function clearPrivate(){identityGeneration.current++;setDates([]);setMessage('');setBusy(false);}
  async function load(){
    controller.current?.abort();const active=new AbortController();controller.current=active;const seq=++sequence.current;
    try{const data=await request('GET',undefined,active.signal);if(!mounted.current||active.signal.aborted||seq!==sequence.current)return;
      if(data&&(typeof data.customerId!=='string'||!Array.isArray(data.dates)))throw Error('Không thể kiểm tra tài khoản. Vui lòng thử lại.');
      if(owner.current&&owner.current!==data?.customerId)clearPrivate();
      owner.current=data?.customerId||null;setGuest(!data);setDates(data?.dates||[]);setError('');
    }catch(e){if(mounted.current&&!active.signal.aborted&&seq===sequence.current)setError((e as Error).message);}
    finally{if(mounted.current&&seq===sequence.current)setLoading(false);}
  }
  useEffect(()=>{
    mounted.current=true;void load();const refresh=()=>void load(),auth=()=>{clearPrivate();setLoading(true);void load();},storage=(e:StorageEvent)=>{if(e.key===AUTH_STORAGE_KEY)auth();};
    window.addEventListener(SAVED_DATES_CHANGED,refresh);window.addEventListener(AUTH_CHANGED,auth);window.addEventListener('focus',refresh);window.addEventListener('storage',storage);
    return()=>{mounted.current=false;sequence.current++;controller.current?.abort();window.removeEventListener(SAVED_DATES_CHANGED,refresh);window.removeEventListener(AUTH_CHANGED,auth);window.removeEventListener('focus',refresh);window.removeEventListener('storage',storage);};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{if(!loading&&window.location.hash==='#ngay-da-luu')document.getElementById('ngay-da-luu')?.scrollIntoView({block:'start'});},[loading]);
  return <section id="ngay-da-luu" className="saved-dates-section rounded-xl border border-[#d9c7a3] bg-white p-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Ngày đã lưu <span className="text-sm font-normal">({dates.length}/100)</span></h2><Link className="btn-outline" href="/xem-ngay/tim-ngay">Tìm thêm ngày</Link></div>
    <p className="mt-3 text-sm">Ghi chú chỉ hiển thị trong tài khoản của bạn. Khi mở lại, kết quả dùng bộ quy tắc hiện hành.</p>
    {loading?<p role="status">Đang tải ngày đã lưu…</p>:guest?<p><Link href="/dang-nhap?next=%2Ftai-khoan">Đăng nhập để xem ngày đã lưu</Link>.</p>:!dates.length&&<p className="mt-3">Chưa lưu ngày nào. Tìm một công việc và chọn “Lưu ngày & ghi chú”.</p>}
    {error&&<p role="alert">{error} <button type="button" onClick={()=>void load()}>Thử lại</button></p>}{message&&<p role="status">{message}</p>}
    <AlmanacCalendarExport entries={dates} label="Xuất tất cả ngày đã lưu"/>
    <div className="mt-4 grid gap-4 md:grid-cols-2">{dates.map(d=><article key={d.id} className="min-w-0 rounded-lg border border-[#e2e7e3] p-4">
      <h3 className="font-bold"><Link href={almanacHref(d.date,d.activity)}>{formatVietnamDate(d.date)} · {ACTIVITY_RULES[d.activity].label}</Link></h3>
      <p className="my-3 whitespace-pre-wrap break-words text-sm">{d.note||'Chưa có ghi chú.'}</p>
      <div className="flex flex-wrap items-center gap-4"><Link className="underline" href={almanacHref(d.date,d.activity)}>Xem ngày</Link><Link className="underline" href={`/xem-ngay/tim-ngay?viec=${d.activity}&ngay=${d.date}#so-sanh`}>Đưa vào so sánh</Link></div>
      <AlmanacCalendarExport entries={[d]}/>
      <SaveAlmanacDate date={d.date} activity={d.activity}/>
      <button type="button" className="mt-3 text-sm text-son underline" disabled={busy} onClick={async()=>{if(!confirm('Xóa ngày và ghi chú đã lưu này?'))return;const generation=identityGeneration.current;setBusy(true);setMessage('');try{const data=await request('DELETE',{id:d.id});if(!mounted.current||generation!==identityGeneration.current)return;if(!data){clearPrivate();owner.current=null;setGuest(true);return;}setMessage('Đã xóa ngày và ghi chú.');await load();}catch(e){if(mounted.current&&generation===identityGeneration.current)setError((e as Error).message);}finally{if(mounted.current&&generation===identityGeneration.current)setBusy(false);}}}>Xóa ngày đã lưu</button>
    </article>)}</div>
  </section>;
}
