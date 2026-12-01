'use client';
import {useEffect,useRef,useState} from 'react';
import {AUTH_CHANGED,AUTH_STORAGE_KEY,BEFORE_CUSTOMER_LOGIN} from '@/lib/customers/client';
import {formatVietnamDate,vietnamToday} from '@/lib/almanac-date';
import {parseRangeDate} from '@/lib/almanac-ranges';
import {parseLunarRule,lunarRuleLabel,type LunarReminderRule,type LunarOccurrence,type SavedLunarReminder} from '@/lib/lunar-reminder-rule';
import {saveLunarDraft,takeLunarDraft} from '@/lib/lunar-reminder-draft';
import {buildLunarCalendar} from '@/lib/lunar-reminder-ical';
import type {ReminderDays} from '@/lib/almanac-ical';
import './lunar-reminders.css';

const emptyRule=():LunarReminderRule=>({title:'',kind:'annual',day:1,month:1,leapPolicy:'regular',missingDay:'skip'});
interface Preview {occurrences:LunarOccurrence[];until:string}
export default function LunarReminders({initialRule,initialFrom}:{initialRule?:LunarReminderRule;initialFrom?:string}={}){
  const [rule,setRule]=useState<LunarReminderRule>(emptyRule),[editing,setEditing]=useState<string>(),[rules,setRules]=useState<SavedLunarReminder[]>([]);
  const [refreshing,setRefreshing]=useState(true),[loggedIn,setLoggedIn]=useState<boolean|null>(null),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[listError,setListError]=useState(''),[message,setMessage]=useState('');
  const [from,setFrom]=useState(''),[years,setYears]=useState(3),[reminder,setReminder]=useState<ReminderDays>(1),[preview,setPreview]=useState<Preview>();
  const previewRequest=useRef<AbortController|null>(null),authSequence=useRef(0),identityGeneration=useRef(0),owner=useRef<string|null>(null),initialized=useRef(false),listRequest=useRef<AbortController|null>(null),mounted=useRef(false),downloadSequence=useRef(0);
  function invalidate(){previewRequest.current?.abort();downloadSequence.current++;setPreview(undefined);setMessage('');setError('');}
  function change(patch:Partial<LunarReminderRule>){invalidate();setRule(r=>({...r,...patch}));}
  function clearPrivate(){identityGeneration.current++;setRules([]);setEditing(undefined);setRule(emptyRule());setBusy(false);invalidate();}
  async function load(){
    listRequest.current?.abort();const controller=new AbortController();listRequest.current=controller;
    const seq=++authSequence.current;setRefreshing(true);
    try{const r=await fetch('/api/account/lunar-reminders',{cache:'no-store',signal:controller.signal});const data=await r.json();if(!mounted.current||controller.signal.aborted||seq!==authSequence.current)return;
      if(r.status===401){if(owner.current)clearPrivate();owner.current=null;setRules([]);setLoggedIn(false);setListError('');return;}
      if(!r.ok)throw Error(data.error);
      if(typeof data.customerId!=='string'||!Array.isArray(data.reminders))throw Error('Không thể kiểm tra tài khoản. Vui lòng thử lại.');
      if(owner.current&&owner.current!==data.customerId)clearPrivate();
      owner.current=data.customerId;setLoggedIn(true);setRules(data.reminders);setListError('');
    }catch(e){if(mounted.current&&!controller.signal.aborted&&seq===authSequence.current)setListError((e as Error).message);}
    finally{if(mounted.current&&seq===authSequence.current)setRefreshing(false);}
  }
  useEffect(()=>{
    mounted.current=true;setReady(true);
    if(!initialized.current){
      initialized.current=true;let draft=null;try{draft=takeLunarDraft(window.sessionStorage);}catch{}
      if(draft){setRule(draft.rule);setFrom(draft.from);setYears(draft.years);setReminder(draft.reminder);setMessage('Đã khôi phục bản nháp nhắc lịch. Bạn có thể tiếp tục xem trước hoặc lưu.');}
      else {if(initialRule)setRule(initialRule);setFrom(formatVietnamDate(initialFrom||vietnamToday()));}
    }
    void load();
    const refresh=()=>{void load();},auth=()=>{if(owner.current)clearPrivate();setLoggedIn(null);void load();},storage=(e:StorageEvent)=>{if(e.key===AUTH_STORAGE_KEY)auth();};
    window.addEventListener('focus',refresh);window.addEventListener(AUTH_CHANGED,auth);window.addEventListener('storage',storage);
    return()=>{mounted.current=false;authSequence.current++;listRequest.current?.abort();previewRequest.current?.abort();downloadSequence.current++;window.removeEventListener('focus',refresh);window.removeEventListener(AUTH_CHANGED,auth);window.removeEventListener('storage',storage);};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps
  function keepDraftForLogin(event:{preventDefault:()=>void}){
    try{if(saveLunarDraft(window.sessionStorage,{rule,from,years,reminder}))return;}catch{}
    event.preventDefault();setError('Trình duyệt không cho lưu bản nháp tạm. Hãy đăng nhập ở tab khác rồi quay lại tab này để giữ nội dung đang nhập.');
  }
  useEffect(()=>{
    const remember=(event:Event)=>{if(loggedIn!==true)keepDraftForLogin(event);};
    window.addEventListener(BEFORE_CUSTOMER_LOGIN,remember);
    return()=>window.removeEventListener(BEFORE_CUSTOMER_LOGIN,remember);
  },[rule,from,years,reminder,loggedIn]); // eslint-disable-line react-hooks/exhaustive-deps
  async function calculate(){
    invalidate();const controller=new AbortController();previewRequest.current=controller;setBusy(true);
    try{const date=parseRangeDate(from);if(!date)throw Error('Nhập ngày bắt đầu theo định dạng ngày/tháng/năm.');const r=await fetch('/api/almanac/lunar-reminders/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rule:parseLunarRule(rule),from:date,years}),signal:controller.signal});const data=await r.json();if(!r.ok)throw Error(data.error);if(!controller.signal.aborted)setPreview(data);
    }catch(e){if(!controller.signal.aborted)setError((e as Error).message);}finally{if(previewRequest.current===controller){setBusy(false);previewRequest.current=null;}}
  }
  async function save(){
    const seq=identityGeneration.current;setBusy(true);setError('');setMessage('');
    try{const r=await fetch('/api/account/lunar-reminders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...parseLunarRule(rule),...(editing?{id:editing}:{})})});const data=await r.json();if(!r.ok)throw Error(data.error);
      if(mounted.current&&seq===identityGeneration.current){setEditing(data.reminder.id);setMessage('Đã lưu lịch nhắc vào tài khoản. Để nhận thông báo, hãy tải file và nhập vào ứng dụng lịch của bạn.');await load();}
    }catch(e){if(mounted.current&&seq===identityGeneration.current)setError((e as Error).message);}finally{if(mounted.current&&seq===identityGeneration.current)setBusy(false);}
  }
  async function remove(id:string){
    if(!confirm('Xóa nhắc lịch khỏi tài khoản? Sự kiện đã nhập vào ứng dụng lịch cần xóa tại ứng dụng đó.'))return;
    const seq=identityGeneration.current;setBusy(true);setError('');
    try{const r=await fetch('/api/account/lunar-reminders',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});const data=await r.json();if(!r.ok)throw Error(data.error);if(seq===identityGeneration.current&&mounted.current){if(editing===id){setEditing(undefined);setRule(emptyRule());invalidate();}await load();setMessage('Đã xóa lịch nhắc.');}}
    catch(e){if(mounted.current&&seq===identityGeneration.current)setError((e as Error).message);}finally{if(mounted.current&&seq===identityGeneration.current)setBusy(false);}
  }
  async function download(){
    if(!preview)return;const seq=downloadSequence.current;setError('');
    try{const file=await buildLunarCalendar(rule,preview.occurrences,{ruleId:editing,reminderDays:reminder});if(!mounted.current||seq!==downloadSequence.current)return;
      const url=URL.createObjectURL(new Blob([file],{type:'text/calendar;charset=utf-8'})),anchor=document.createElement('a');anchor.href=url;anchor.download='nhac-lich-am-viet-nam.ics';document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage('Đã tạo file. Nhập vào ứng dụng lịch và kiểm tra quyền thông báo để nhận nhắc.');
    }catch(e){if(mounted.current)setError((e as Error).message);}
  }
  return <section id="nhac-lich-am" className="lunar-reminders" aria-labelledby="lunar-reminders-title">
    <header><p className="site-eyebrow">LỊCH ÂM VIỆT NAM · UTC+7</p><h2 id="lunar-reminders-title">Nhắc lịch âm định kỳ</h2><p>Lưu ngày giỗ, ngày kỷ niệm, rằm hoặc mùng 1. Xem trước ngày dương rồi nhập file vào lịch điện thoại.</p></header>
    <div className="lunar-reminder-layout"><form className="lunar-rule-form" onSubmit={e=>{e.preventDefault();void calculate();}}>
      <h3>{editing?'Sửa lịch nhắc':'Tạo lịch nhắc mới'}</h3>
      <label>Tên nhắc lịch<input required maxLength={100} value={rule.title} onChange={e=>change({title:e.target.value})} placeholder="Ví dụ: Ngày giỗ gia đình"/></label>
      <label>Lặp theo<select aria-label="Lặp theo" value={rule.kind} onChange={e=>change({kind:e.target.value as LunarReminderRule['kind']})}><option value="annual">Một ngày âm lịch hằng năm</option><option value="first">Mùng 1 hằng tháng</option><option value="full">Rằm (ngày 15) hằng tháng</option></select></label>
      {rule.kind==='annual'?<><div className="lunar-field-pair"><label>Ngày âm<select aria-label="Ngày âm" value={rule.day} onChange={e=>change({day:Number(e.target.value)})}>{Array.from({length:30},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label><label>Tháng âm<select aria-label="Tháng âm" value={rule.month} onChange={e=>change({month:Number(e.target.value)})}>{Array.from({length:12},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label></div>
        <label>Khi có tháng nhuận<select aria-label="Khi có tháng nhuận" value={rule.leapPolicy} onChange={e=>change({leapPolicy:e.target.value as LunarReminderRule['leapPolicy']})}><option value="regular">Chỉ nhắc trong tháng thường</option><option value="both">Nhắc cả tháng thường và tháng nhuận</option><option value="leap">Chỉ nhắc trong tháng nhuận</option></select></label>
        {rule.day===30&&<label>Nếu tháng không có ngày 30<select aria-label="Nếu tháng không có ngày 30" value={rule.missingDay} onChange={e=>change({missingDay:e.target.value as LunarReminderRule['missingDay']})}><option value="skip">Bỏ qua lần đó</option><option value="last">Nhắc vào ngày 29 (cuối tháng)</option></select></label>}
      </>:<p className="lunar-help">Nhắc mỗi tháng âm lịch, gồm cả tháng nhuận.</p>}
      <div className="lunar-field-pair"><label>Bắt đầu (ngày/tháng/năm)<input required maxLength={10} inputMode="numeric" value={from} placeholder="01/12/2026" onChange={e=>{invalidate();setFrom(e.target.value);}}/></label><label>Thời hạn xuất lịch<select aria-label="Thời hạn xuất lịch" value={years} onChange={e=>{invalidate();setYears(Number(e.target.value));}}><option value={1}>1 năm</option><option value={3}>3 năm</option><option value={5}>5 năm</option></select></label></div>
      <div className="lunar-actions"><button className="btn" disabled={!ready||busy}>Xem trước ngày nhắc</button>{loggedIn&&<button className="btn-outline" type="button" disabled={busy} onClick={()=>void save()}>{editing?'Lưu thay đổi':'Lưu vào tài khoản'}</button>}{editing&&<button type="button" className="btn-outline" disabled={busy} onClick={()=>{invalidate();setEditing(undefined);setRule(emptyRule());}}>Tạo lịch khác</button>}</div>
      {loggedIn===false&&<p className="lunar-help">Bạn có thể xem trước và tải lịch ngay. <a href="/dang-nhap?next=%2Fxem-ngay%2Fnhac-lich-am" onClick={keepDraftForLogin}>Đăng nhập để lưu lịch nhắc</a>.</p>}
      <noscript><p>Bật JavaScript để tính và xuất nhắc lịch âm.</p></noscript>
    </form><div className="lunar-reminder-preview" aria-live="polite">
      <h3>Ngày nhắc sắp tới</h3>
      {!preview?<p>Chọn ngày âm và bấm “Xem trước ngày nhắc” để xem các ngày dương tương ứng.</p>:<><p><b>{rule.title}</b> · {lunarRuleLabel(parseLunarRule(rule))}</p><p>{preview.occurrences.length} lần · {from}–{formatVietnamDate(preview.until)}</p>
        {preview.occurrences.length?<><ol className="lunar-occurrences">{preview.occurrences.map(o=><li key={o.date}><a href={`/xem-ngay/${o.date}?viec=xuatHanh`}>{formatVietnamDate(o.date)}</a><span>{o.lunarDay}/{o.lunarMonth}{o.leap?' nhuận':''}/{o.lunarYear} âm lịch{o.adjusted?' · thay ngày 30 bằng ngày 29':''}</span></li>)}</ol>
          <label>Nhắc trước<select aria-label="Nhắc trước" value={reminder} onChange={e=>setReminder(Number(e.target.value) as ReminderDays)}><option value={0}>Không báo trước</option>{([1,3,7] as const).map(n=><option key={n} value={n}>{n} ngày · 09:00 giờ Việt Nam</option>)}</select></label><button type="button" className="btn" onClick={()=>void download()}>Tải lịch nhắc (.ics)</button>
        </>:<p>Chưa có ngày nhắc nào trong khoảng này. Nếu đang chọn chỉ nhắc vào tháng nhuận, bạn có thể tăng thời hạn hoặc chọn thêm tháng thường.</p>}</>}
      <p className="lunar-help">File chỉ chứa các ngày trong thời hạn đã chọn (tối đa năm 2100). Cần nhập vào ứng dụng lịch và bật thông báo. Website không tự gửi email hay thông báo. Muốn kéo dài thời hạn, hãy xuất lịch mới.</p>
      {error&&<p role="alert" className="lunar-error">{error}</p>}{message&&<p role="status">{message}</p>}
    </div></div>
    <div className="lunar-saved" aria-busy={refreshing}><h3>Lịch nhắc đã lưu{loggedIn===null&&refreshing?' · Đang kiểm tra tài khoản…':''}</h3>{loggedIn===false&&<p>Đăng nhập để lưu và quản lý lịch nhắc. Bạn vẫn có thể xem trước và tải file lịch ở trên.</p>}{loggedIn&&!rules.length&&<p>Bạn chưa lưu lịch nhắc nào. Mỗi tài khoản có thể lưu tối đa 50 lịch nhắc riêng tư.</p>}
      {listError&&<p role="alert">{listError} <button type="button" className="btn-outline" onClick={()=>void load()}>Tải lại danh sách</button></p>}{rules.map(r=><article key={r.id}><div><h4>{r.title}</h4><p>{lunarRuleLabel(r)}</p></div><div className="lunar-actions"><button className="btn-outline" disabled={busy} type="button" onClick={()=>{invalidate();setRule(r);setEditing(r.id);document.getElementById('nhac-lich-am')?.scrollIntoView({block:'start'});}}>Sửa / Xuất lịch</button><button className="btn-outline" disabled={busy} type="button" onClick={()=>void remove(r.id)}>Xóa</button></div></article>)}
    </div><p className="lunar-help">Khi bạn sửa hoặc xóa lịch nhắc trên website, các sự kiện đã nhập vào lịch điện thoại vẫn được giữ nguyên. Bạn cần cập nhật chúng trong ứng dụng lịch đang dùng. Tên lịch nhắc sẽ có trong file .ics bạn tải.</p>
  </section>;
}
