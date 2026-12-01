'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { dateFromVietnamFields } from '@/lib/almanac-date';
import { almanacHref, DEFAULT_ACTIVITY, type ActivityFilter } from '@/lib/almanac-navigation';

export default function AlmanacDatePicker({ date, activity = DEFAULT_ACTIVITY }: { date: string; activity?: ActivityFilter }) {
  const [year, month, day] = date.split('-');
  const [fields, setFields] = useState({ day, month, year }), [error, setError] = useState('');
  const router = useRouter();
  const update = (name: keyof typeof fields, value: string) => {
    setFields(previous => ({ ...previous, [name]: value }));
    setError('');
  };
  return <form className="day-picker" method="get" action="/xem-ngay" onSubmit={event => {
    event.preventDefault();
    const value = dateFromVietnamFields(fields.day, fields.month, fields.year);
    if (!value) { setError('Ngày không tồn tại. Vui lòng kiểm tra lại ngày, tháng và năm.'); return; }
    setError(''); router.push(almanacHref(value,activity));
  }}>
    <fieldset aria-describedby={error ? 'date-error' : undefined}>
      <input type="hidden" name="viec" value={activity} />
      <legend>Ngày cần xem <span>(dương lịch)</span></legend>
      <div className="day-picker-row"><div className="day-picker-parts">
        <div><label htmlFor="almanac-day">Ngày</label><select id="almanac-day" name="ngay" value={fields.day} onChange={e => update('day', e.target.value)}>
          {Array.from({length:31}, (_,i) => <option key={i} value={String(i+1).padStart(2,'0')}>{String(i+1).padStart(2,'0')}</option>)}
        </select></div>
        <div><label htmlFor="almanac-month">Tháng</label><select id="almanac-month" name="thang" value={fields.month} onChange={e => update('month', e.target.value)}>
          {Array.from({length:12}, (_,i) => <option key={i} value={String(i+1).padStart(2,'0')}>{String(i+1).padStart(2,'0')}</option>)}
        </select></div>
        <div><label htmlFor="almanac-year">Năm</label><select id="almanac-year" name="nam" value={fields.year} onChange={e => update('year', e.target.value)}>
          {Array.from({length:201}, (_,i) => <option key={i} value={1900+i}>{1900+i}</option>)}
        </select></div>
      </div><button type="submit">Xem ngày</button></div>
    </fieldset>
    {error && <p id="date-error" role="alert">{error}</p>}
  </form>;
}
