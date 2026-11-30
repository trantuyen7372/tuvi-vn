'use client';
import './almanac-report.css';
import {useEffect,useId,useRef,useState} from 'react';
import {ACTIVITY_RULES} from '@/lib/almanac-activities';
import {REPORT_CATEGORIES,type ReportCategory} from '@/lib/almanac-feedback';
import type {ActivityFilter} from '@/lib/almanac-navigation';
import {formatVietnamDate} from '@/lib/almanac-date';
export default function AlmanacReport({date,activity,version}:{date:string;activity:ActivityFilter;version:string}){
  const prefix=useId(),submission=useRef<{key:string;id:string}|null>(null);
  const[interactive,setInteractive]=useState(false),[category,setCategory]=useState<ReportCategory>('assessment'),[message,setMessage]=useState(''),[sourceUrl,setSourceUrl]=useState(''),[website,setWebsite]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState('');
  useEffect(()=>setInteractive(true),[]);
  async function send(){
    setBusy(true);setError('');
    try{
      const input={date,activity,version,category,message:message.trim(),sourceUrl:sourceUrl.trim(),website};
      const key=JSON.stringify(input);
      if(submission.current?.key!==key)submission.current={key,id:[...crypto.getRandomValues(new Uint8Array(12))].map(n=>n.toString(16).padStart(2,'0')).join('')};
      const response=await fetch('/api/almanac/reports',{method:'POST',headers:{'Content-Type':'application/json'},referrerPolicy:'no-referrer',body:JSON.stringify({...input,submissionId:submission.current!.id})});
      const result=await response.json();if(!response.ok)throw Error(result.error||'Không gửi được phản hồi. Vui lòng thử lại.');
      setReceipt(result.id);setMessage('');setSourceUrl('');
    }catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  return <details className="almanac-report"><summary>Báo sai thông tin ngày này</summary><div>
    <p className="almanac-report-context"><b>{formatVietnamDate(date)}</b> · {activity==='all'?'Tổng quan các công việc':ACTIVITY_RULES[activity].label}<small>Phiên bản đang hiển thị: {version}</small></p>
    {receipt?<div role="status"><h3>Đã nhận phản hồi</h3><p>Mã phản hồi: <b>{receipt}</b>. Nội dung sẽ được quản trị viên kiểm tra.</p><button type="button" className="btn-outline" onClick={()=>{setReceipt('');submission.current=null;}}>Gửi phản hồi khác</button></div>:<form method="post" action="/api/almanac/reports" onSubmit={e=>{e.preventDefault();void send();}}>
      <label htmlFor={prefix+'-category'}>Thông tin cần kiểm tra</label><select id={prefix+'-category'} disabled={!interactive||busy} value={category} onChange={e=>setCategory(e.target.value as ReportCategory)}>{Object.entries(REPORT_CATEGORIES).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select>
      <label htmlFor={prefix+'-message'}>Mô tả điểm bạn thấy sai</label><textarea id={prefix+'-message'} required minLength={20} maxLength={1500} rows={4} disabled={!interactive||busy} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Thông tin nào khác với nguồn bạn đối chiếu? Hãy ghi rõ để chúng tôi kiểm tra."/>
      <small>{message.length}/1500 ký tự · Không gửi email, ngày giờ sinh, mật khẩu hoặc ghi chú riêng tư.</small>
      <label htmlFor={prefix+'-source'}>Liên kết nguồn đối chiếu <span>(không bắt buộc)</span></label><input id={prefix+'-source'} type="url" maxLength={500} disabled={!interactive||busy} value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="https://..."/>
      <div className="almanac-report-trap" aria-hidden="true"><label htmlFor={prefix+'-website'}>Website</label><input id={prefix+'-website'} tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/></div>
      <p className="almanac-report-privacy">Ngày, công việc và phiên bản quy tắc được đính kèm tự động. Nội dung phản hồi chỉ dành cho quản trị, được giữ tối đa 180 ngày trong hệ thống hoạt động.</p>
      <button type="submit" className="btn-outline" disabled={!interactive||busy}>{busy?'Đang gửi…':'Gửi phản hồi'}</button>
      <noscript><p>Bật JavaScript để gửi phản hồi.</p></noscript>
    </form>}
    {error&&<p role="alert" className="almanac-report-error">{error}</p>}
  </div></details>;
}
