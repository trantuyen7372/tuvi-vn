'use client';
import './almanac-export.css';
import {useEffect,useId,useState} from 'react';
import {trackFunnel} from '@/lib/funnel-client';
import {buildCalendar,type CalendarEntry,type ReminderDays} from '@/lib/almanac-ical';
export default function AlmanacCalendarExport({entries,label='Thêm vào lịch cá nhân'}:{entries:CalendarEntry[];label?:string}){
  const reminderId=useId();
  const[interactive,setInteractive]=useState(false);
  useEffect(()=>setInteractive(true),[]);
  const[reminder,setReminder]=useState<ReminderDays>(0),[notes,setNotes]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  if(!entries.length)return null;
  function download(){
    setError('');setMessage('');
    try{
      const file=buildCalendar(entries,{reminderDays:reminder,includeNotes:notes});
      const url=URL.createObjectURL(new Blob([file],{type:'text/calendar;charset=utf-8'}));
      const anchor=document.createElement('a');anchor.href=url;anchor.download=`ngay-da-chon-${entries[0].date}${entries.length>1?'-nhieu-ngay':''}.ics`;
      document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      void trackFunnel('almanac_export');
      setMessage('Đã tạo file lịch. Mở file bằng ứng dụng lịch hoặc dùng chức năng nhập lịch của Google Calendar.');
    }catch(e){setError((e as Error).message);}
  }
  return <details className="almanac-export"><summary>{label}</summary><div>
    <p>Xuất {entries.length} ngày đã chọn thành sự kiện cả ngày để nhập vào Google Calendar, Apple Calendar hoặc ứng dụng hỗ trợ file .ics.</p>
    <label htmlFor={reminderId}>Nhắc trước</label><select id={reminderId} disabled={!interactive} value={reminder} onChange={e=>setReminder(Number(e.target.value) as ReminderDays)}><option value={0}>Không nhắc</option><option value={1}>1 ngày trước · 09:00 giờ Việt Nam</option><option value={3}>3 ngày trước · 09:00 giờ Việt Nam</option><option value={7}>7 ngày trước · 09:00 giờ Việt Nam</option></select>
    {entries.some(e=>e.note)&&<label className="almanac-export-notes"><input type="checkbox" disabled={!interactive} checked={notes} onChange={e=>setNotes(e.target.checked)}/>Kèm ghi chú riêng tư trong file lịch</label>}
    <button type="button" className="btn-outline" disabled={!interactive} onClick={download}>Tải file lịch (.ics)</button><small>Ứng dụng lịch quyết định việc bật thông báo sau khi nhập. Ngày này chưa được chốt giờ thực hiện.</small>
    <noscript><p>Bật JavaScript để tạo file lịch.</p></noscript>
    {message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}
  </div></details>;
}
