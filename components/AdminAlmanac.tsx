'use client';
import {useEffect,useId,useState} from 'react';
import type {almanacReport} from '@/lib/funnel';
import {ALMANAC_EVENT_LABELS} from '@/lib/almanac-events';
import {REPORT_CATEGORIES,REPORT_STATUSES,type AlmanacIssue,type ReportStatus} from '@/lib/almanac-feedback';
import {ACTIVITY_RULES,ASSESSMENT_LABELS} from '@/lib/almanac-activities';
import {formatVietnamDate,vietnamToday,shiftDate} from '@/lib/almanac-date';
import {parseRangeDate} from '@/lib/almanac-ranges';
import {almanacHref} from '@/lib/almanac-navigation';
interface Data {analytics:ReturnType<typeof almanacReport>|null;reports:{items:AlmanacIssue[];total:number;page:number;pageSize:number;counts:Record<ReportStatus,number>};retentionDays:number}
const sourceNames:Record<string,string>={direct:'Trực tiếp / nội bộ',google:'Google',facebook:'Facebook',tiktok:'TikTok',zalo:'Zalo',email:'Email',other:'Nguồn khác'};
function Analytics({report}:{report:Data['analytics']}){
  if(!report)return <p role="status">Chưa lấy được thống kê xem ngày. Bạn vẫn có thể xử lý phản hồi bên dưới.</p>;
  const stepCount=(event:string)=>report.steps.find(step=>step.event===event)?.visits||0;
  const usage=report.usage;
  const outcomes=usage?[
    {label:'Lưu hoặc tạo file lịch',count:usage.savedOrExported,total:report.sessions,base:'phiên sử dụng'},
    {label:'Tìm ngày rồi lưu hoặc tạo file lịch',count:usage.completedAfterSearch,total:stepCount('almanac_search'),base:'phiên tìm ngày'},
    {label:'Có tìm và so sánh',count:usage.searchAndCompare,total:stepCount('almanac_search'),base:'phiên tìm ngày'},
    {label:'Có so sánh và lưu',count:usage.compareAndSave,total:stepCount('almanac_compare'),base:'phiên so sánh'},
    {label:'Chỉ xem, chưa thao tác thêm',count:usage.viewOnly,total:report.sessions,base:'phiên sử dụng'},
  ]:[];
  return <div className="admin-almanac-analytics">
    <div className="admin-almanac-heading"><div><h3>Phiên sử dụng xem ngày</h3><p>Các phiên bắt đầu trong khoảng lọc; mỗi thao tác chỉ tính một lần trong phiên.</p></div><b>{report.sessions}</b></div>
    {!report.enabled&&<p className="admin-notice">Đang tắt thu thập hành trình. Số liệu cũ vẫn hiển thị trong thời hạn lưu.</p>}
    <div className="admin-almanac-outcomes">{outcomes.map(item=><article key={item.label}><h4>{item.label}</h4><strong>{item.total?(item.count/item.total*100).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':'—'}</strong><p>{item.count.toLocaleString('vi-VN')} / {item.total.toLocaleString('vi-VN')} {item.base}</p></article>)}</div>
    {outcomes.length>0&&<p className="admin-almanac-caption">Tỷ lệ “có cả” chỉ tính các thao tác trong cùng một phiên, không xác nhận thứ tự thực hiện. Mục “Tìm ngày rồi lưu hoặc tạo file lịch” dùng thời điểm ghi nhận lần đầu của mỗi thao tác. Một phiên có cả lưu và tạo file vẫn chỉ tính một lần.</p>}
    <ol className="admin-almanac-steps">{report.steps.map(step=>{const percent=report.sessions?Math.round(step.visits/report.sessions*1000)/10:0;return <li key={step.event}><div><span>{ALMANAC_EVENT_LABELS[step.event]}</span><b>{step.visits} phiên <small>· {report.sessions?percent+'%':'—'}</small></b></div><progress max={100} value={Math.min(percent,100)} aria-label={ALMANAC_EVENT_LABELS[step.event]}/></li>;})}</ol>
    <p className="admin-almanac-caption">Các bước có thể diễn ra độc lập, không nhất thiết theo thứ tự. “Lưu” được xác nhận từ máy chủ; “tạo file” không có nghĩa là đã nhập lịch hoặc nhận thông báo. Dữ liệu có thể thiếu do chặn đo lường, DNT/GPC hoặc tắt JavaScript; được giữ tối đa {report.retentionDays} ngày.</p>
    <details className="admin-almanac-breakdown"><summary>Xem theo ngày và nguồn truy cập</summary>
      {report.days.length?<div className="admin-almanac-table" role="region" aria-label="Thống kê xem ngày theo ngày Việt Nam" tabIndex={0}><table><thead><tr>{['Ngày (Việt Nam)','Phiên','Tìm','So sánh','Lưu','Tạo file'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{report.days.map(d=><tr key={d.day}><td>{formatVietnamDate(d.day)}</td><td>{d.visits}</td><td>{d.searches}</td><td>{d.compares}</td><td>{d.saves}</td><td>{d.exports}</td></tr>)}</tbody></table></div>:<p>Chưa có phiên được ghi nhận trong khoảng này.</p>}
      {report.sources.length>0&&<div className="admin-almanac-table" role="region" aria-label="Thống kê xem ngày theo nguồn" tabIndex={0}><table><thead><tr>{['Nguồn','Phiên','Tìm','So sánh','Lưu','Tạo file'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{report.sources.map(d=><tr key={d.source}><td>{sourceNames[d.source]}</td><td>{d.visits}</td><td>{d.searches}</td><td>{d.compares}</td><td>{d.saves}</td><td>{d.exports}</td></tr>)}</tbody></table></div>}
    </details>
  </div>;
}
function IssueCard({issue,onSaved,onRefresh,onUnauthorized}:{issue:AlmanacIssue;onSaved:()=>void;onRefresh:()=>void;onUnauthorized:()=>void}){
  const prefix=useId(),[status,setStatus]=useState(issue.status),[note,setNote]=useState(issue.review_note),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function update(){setBusy(true);setError('');try{
    const response=await fetch('/api/admin/almanac',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:issue.id,status,note,revision:issue.revision})});
    const result=await response.json();if(response.status===401)onUnauthorized();if(!response.ok)throw Error(result.error||'Không lưu được kết quả kiểm tra.');onSaved();
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}}
  return <article className="admin-almanac-issue" aria-labelledby={prefix+'-heading'}>
    <header><div><h3 id={prefix+'-heading'}>{formatVietnamDate(issue.date)} · {issue.activity==='all'?'Tổng quan':ACTIVITY_RULES[issue.activity].label}</h3><p>{REPORT_CATEGORIES[issue.category]} · Nhận {new Date(issue.created).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</p></div><span className={`admin-issue-status is-${issue.status}`}>{REPORT_STATUSES[issue.status]}</span></header>
    <p className="admin-almanac-message">{issue.message}</p>
    {issue.source_url&&<p><a href={issue.source_url} target="_blank" rel="noreferrer noopener">Mở nguồn do người gửi cung cấp ↗</a></p>}
    <div className="admin-almanac-context"><span>Mã: {issue.id}</span><span>Phiên bản người gửi: {issue.shown_version}</span><span>Phiên bản máy chủ: {issue.rule_version}</span></div>
    {issue.shown_version!==issue.rule_version&&<p className="admin-notice">Trang người gửi đang dùng phiên bản khác. Bản đối chiếu bên dưới được máy chủ tính tại lúc nhận phản hồi.</p>}
    <details className="admin-issue-snapshot"><summary>Căn cứ máy chủ lưu tại lúc nhận</summary><p>{issue.snapshot.lunar} · Ngày {issue.snapshot.canChi}</p>{Object.entries(issue.snapshot.assessments).map(([id,assessment])=>assessment&&<div key={id}><h4>{ACTIVITY_RULES[id as keyof typeof ACTIVITY_RULES].label} · {ASSESSMENT_LABELS[assessment.status]}</h4>{assessment.periods.map(p=><div key={p.from}><b>{p.from}–{p.to} · {p.month}</b><ul>{p.reasons.map(reason=><li key={reason}>{reason}</li>)}</ul></div>)}</div>)}<a href={almanacHref(issue.date,issue.activity)} target="_blank" rel="noreferrer">Mở ngày theo quy tắc hiện hành ↗</a></details>
    <form className="admin-issue-review" onSubmit={e=>{e.preventDefault();void update();}}><label htmlFor={prefix+'-status'}>Trạng thái xử lý</label><select id={prefix+'-status'} className="input" disabled={busy} value={status} onChange={e=>setStatus(e.target.value as ReportStatus)}>{Object.entries(REPORT_STATUSES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
      <label htmlFor={prefix+'-note'}>Ghi chú kiểm tra (nội bộ)</label><textarea id={prefix+'-note'} className="input" rows={3} maxLength={1000} minLength={status==='resolved'||status==='dismissed'?10:0} required={status==='resolved'||status==='dismissed'} disabled={busy} value={note} onChange={e=>setNote(e.target.value)}/>
      <p>Khi đóng phản hồi, ghi rõ căn cứ và kết quả kiểm tra. Thay đổi trạng thái không tự sửa quy tắc lịch.</p><button className="btn-outline" disabled={busy}>{busy?'Đang lưu…':'Lưu kết quả kiểm tra'}</button>
    </form>{error&&<p className="admin-alert" role="alert">{error} <button type="button" onClick={onRefresh}>Tải lại danh sách</button></p>}
  </article>;
}
export default function AdminAlmanac({onUnauthorized}:{onUnauthorized:()=>void}){
  const today=vietnamToday();
  const[from,setFrom]=useState(formatVietnamDate(shiftDate(today,-29))),[to,setTo]=useState(formatVietnamDate(today)),[status,setStatus]=useState('open');
  const[query,setQuery]=useState(()=>new URLSearchParams({from:shiftDate(today,-29),to:today,status:'open',page:'1'}).toString()),[refresh,setRefresh]=useState(0),[data,setData]=useState<Data>(),[loading,setLoading]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');
    void(async()=>{try{const response=await fetch('/api/admin/almanac?'+query,{cache:'no-store',signal:controller.signal}),result=await response.json();if(response.status===401)onUnauthorized();if(!response.ok)throw Error(result.error||'Không lấy được dữ liệu xem ngày.');if(!controller.signal.aborted)setData(result);}catch(e){if(!controller.signal.aborted)setError((e as Error).message);}finally{if(!controller.signal.aborted)setLoading(false);}})();
    return()=>controller.abort();
  },[query,refresh]); // onUnauthorized only clears the parent session.
  function apply(){setError('');setNotice('');const start=parseRangeDate(from),end=parseRangeDate(to);if(!start||!end){setError('Nhập ngày có thật theo định dạng ngày/tháng/năm.');return;}setQuery(new URLSearchParams({from:start,to:end,status,page:'1'}).toString());setRefresh(n=>n+1);}
  function page(value:number){const next=new URLSearchParams(query);next.set('page',String(value));setQuery(next.toString());}
  return <section id="admin-almanac" className="admin-section admin-almanac" aria-labelledby="admin-almanac-title"><h2 id="admin-almanac-title">Xem ngày & phản hồi dữ liệu</h2><p className="admin-section-subtitle">Đo việc sử dụng và đối chiếu những thông tin người dùng báo sai.</p>
    <form className="admin-almanac-filters" onSubmit={e=>{e.preventDefault();apply();}}><div><label htmlFor="almanac-admin-from">Từ ngày (ngày/tháng/năm)</label><input className="input" id="almanac-admin-from" value={from} onChange={e=>setFrom(e.target.value)} inputMode="numeric" maxLength={10} required/></div><div><label htmlFor="almanac-admin-to">Đến ngày (ngày/tháng/năm)</label><input className="input" id="almanac-admin-to" value={to} onChange={e=>setTo(e.target.value)} inputMode="numeric" maxLength={10} required/></div><div><label htmlFor="almanac-admin-status">Trạng thái phản hồi</label><select className="input" id="almanac-admin-status" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Tất cả</option>{Object.entries(REPORT_STATUSES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div><button className="btn" disabled={loading}>Áp dụng bộ lọc xem ngày</button></form>
    {loading&&<p role="status">Đang tải thống kê và phản hồi…</p>}{error&&<p className="admin-alert" role="alert">{error} <button type="button" onClick={()=>setRefresh(n=>n+1)}>Thử lại</button></p>}{notice&&<p className="admin-notice" role="status">{notice}</p>}
    {data&&<><Analytics report={data.analytics}/><div className="admin-issue-heading"><h3>Phản hồi cần kiểm tra</h3><div>{Object.entries(data.reports.counts).map(([key,count])=><span key={key}>{REPORT_STATUSES[key as ReportStatus]}: <b>{count}</b></span>)}</div></div><p className="admin-almanac-caption">Lọc theo ngày nhận phản hồi, giờ Việt Nam. Nội dung và ghi chú kiểm tra lưu tối đa {data.retentionDays} ngày; không đưa vào thống kê hành vi.</p>
      <div className="admin-issue-list">{data.reports.items.map(issue=><IssueCard key={issue.id+':'+issue.revision} issue={issue} onUnauthorized={onUnauthorized} onRefresh={()=>setRefresh(n=>n+1)} onSaved={()=>{setNotice('Đã lưu kết quả kiểm tra.');setRefresh(n=>n+1);}}/>)}</div>
      {!data.reports.items.length&&<p className="admin-empty">Không có phản hồi phù hợp bộ lọc.</p>}
      <nav className="admin-issue-pagination" aria-label="Trang phản hồi"><button type="button" className="btn-outline" disabled={loading||data.reports.page<=1} onClick={()=>page(data.reports.page-1)}>Trang trước</button><span>Trang {data.reports.page}/{Math.max(1,Math.ceil(data.reports.total/data.reports.pageSize))} · {data.reports.total} phản hồi</span><button type="button" className="btn-outline" disabled={loading||data.reports.page*data.reports.pageSize>=data.reports.total} onClick={()=>page(data.reports.page+1)}>Trang sau</button></nav>
    </>}
  </section>;
}
