'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {isAlmanacDate} from '@/lib/almanac-date';
import { CANH_GIO, inputToQuery, validateInput, type BirthInput } from '@/lib/birth-input';

type InvalidField = 'day' | 'month' | 'yearB' | 'year';

export default function BirthForm({onCreated,submitLabel='Lập lá số',initialDate}:{onCreated?:(input:BirthInput)=>Promise<void>;submitLabel?:string;initialDate?:string}={}) {
  const router = useRouter();
  const thisYear = new Date().getFullYear();
  const preset=initialDate&&isAlmanacDate(initialDate)?initialDate.split('-'):null;
  const [f, setF] = useState({
    name: '',
    gender: 'nam' as BirthInput['gender'],
    calendar: 'duong' as BirthInput['calendar'],
    day: preset?String(Number(preset[2])):'',
    month: preset?String(Number(preset[1])):'',
    yearB: preset?.[0]||'',
    hour: '6',
    leap: false,
    year: String(Math.max(thisYear,Number(preset?.[0]||0))),
  });
  const [err, setErr] = useState('');
  const [invalidFields, setInvalidFields] = useState<Set<InvalidField>>(new Set());
  const [busy,setBusy]=useState(false);

  const dayRef = useRef<HTMLSelectElement>(null);
  const monthRef = useRef<HTMLSelectElement>(null);
  const yearBRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);

  const set = (k: keyof typeof f, v: string | boolean) => {
    setF((s) => ({ ...s, [k]: v }));
    if (err) {
      setErr('');
      setInvalidFields(new Set());
    }
  };

  function focusFirst(fields: InvalidField[]) {
    const first = fields[0];
    if (first === 'day') dayRef.current?.focus();
    else if (first === 'month') monthRef.current?.focus();
    else if (first === 'yearB') yearBRef.current?.focus();
    else if (first === 'year') yearRef.current?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setInvalidFields(new Set());

    const missing: InvalidField[] = [];
    const missingLabels: string[] = [];
    if (!f.day) { missing.push('day'); missingLabels.push('ngày sinh'); }
    if (!f.month) { missing.push('month'); missingLabels.push('tháng sinh'); }
    if (!f.yearB) { missing.push('yearB'); missingLabels.push('năm sinh'); }

    if (missing.length > 0) {
      setInvalidFields(new Set(missing));
      setErr(`Vui lòng nhập đầy đủ ${missingLabels.join(', ')}.`);
      focusFirst(missing);
      return;
    }

    setBusy(true);
    try {
      const date = `${f.yearB.padStart(4, '0')}-${f.month.padStart(2, '0')}-${f.day.padStart(2, '0')}`;
      const input = validateInput({ ...f, date, hour: Number(f.hour), year: Number(f.year) });
      if(onCreated)await onCreated(input);else router.push(`/la-so?${inputToQuery(input)}`);
    } catch (ex) {
      const message = (ex as Error).message;
      setErr(message);
      const bad: InvalidField[] = message.includes('Năm xem hạn')
        ? ['year']
        : message.includes('Năm sinh')
          ? ['yearB']
          : ['day', 'month', 'yearB'];
      setInvalidFields(new Set(bad));
      focusFirst(bad);
    }finally{setBusy(false);}
  }

  const nums = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const errorId = err ? 'birth-form-error' : undefined;
  const fieldClass = (field: InvalidField) =>
    invalidFields.has(field) ? 'input border-son ring-1 ring-son/30' : 'input';

  return (
    <form onSubmit={submit} noValidate className="birth-form space-y-4">
      <span className="birth-corner birth-corner-tl" aria-hidden="true" />
      <span className="birth-corner birth-corner-tr" aria-hidden="true" />
      <span className="birth-corner birth-corner-bl" aria-hidden="true" />
      <span className="birth-corner birth-corner-br" aria-hidden="true" />
      <div className="birth-form-heading"><div><p className="site-eyebrow">✦ BẢNG KHỞI LẬP MỆNH BÀN ✦</p><h2>Thông tin lập lá số</h2></div><span className="birth-form-badge">✦ Miễn phí</span></div>
      <div>
        <label htmlFor="birth-name" className="mb-1 block text-sm font-semibold">Họ và tên (không bắt buộc)</label>
        <input id="birth-name" name="ten" className="input" maxLength={60} autoComplete="name" enterKeyHint="next" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Nguyễn Văn A" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="birth-gender" className="mb-1 block text-sm font-semibold">Giới tính</label>
          <select id="birth-gender" name="gt" className="input" value={f.gender} onChange={(e) => set('gender', e.target.value)}>
            <option value="nam">Nam</option>
            <option value="nu">Nữ</option>
          </select>
        </div>
        <div>
          <label htmlFor="birth-calendar" className="mb-1 block text-sm font-semibold">Lịch</label>
          <select id="birth-calendar" name="lich" className="input" value={f.calendar} onChange={(e) => set('calendar', e.target.value)}>
            <option value="duong">Dương lịch</option>
            <option value="am">Âm lịch</option>
          </select>
        </div>
      </div>

      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-1 block text-sm font-semibold">Ngày sinh ({f.calendar === 'am' ? 'âm lịch' : 'dương lịch'}) <span className="text-son" aria-hidden="true">*</span></legend>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="birth-day" className="sr-only">Ngày sinh</label>
            <select
              ref={dayRef}
              id="birth-day"
              name="ngay"
              className={fieldClass('day')}
              value={f.day}
              onChange={(e) => set('day', e.target.value)}
              aria-invalid={invalidFields.has('day') || undefined}
              aria-describedby={invalidFields.has('day') ? errorId : undefined}
              required
            >
              <option value="">Ngày</option>
              {nums(1, f.calendar === 'am' ? 30 : 31).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="birth-month" className="sr-only">Tháng sinh</label>
            <select
              ref={monthRef}
              id="birth-month"
              name="thang"
              className={fieldClass('month')}
              value={f.month}
              onChange={(e) => set('month', e.target.value)}
              aria-invalid={invalidFields.has('month') || undefined}
              aria-describedby={invalidFields.has('month') ? errorId : undefined}
              required
            >
              <option value="">Tháng</option>
              {nums(1, 12).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="birth-year-born" className="sr-only">Năm sinh</label>
            <input
              ref={yearBRef}
              id="birth-year-born"
              name="namSinh"
              className={fieldClass('yearB')}
              inputMode="numeric"
              enterKeyHint="next"
              placeholder="Năm"
              value={f.yearB}
              onChange={(e) => set('yearB', e.target.value.replace(/\D/g, '').slice(0, 4))}
              aria-invalid={invalidFields.has('yearB') || undefined}
              aria-describedby={invalidFields.has('yearB') ? errorId : undefined}
              required
            />
          </div>
        </div>
        {f.calendar === 'am' && (
          <label className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-sm">
            <input type="checkbox" name="nhuan" checked={f.leap} onChange={(e) => set('leap', e.target.checked)} /> Tháng nhuận
          </label>
        )}
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="birth-hour" className="mb-1 block text-sm font-semibold">Giờ sinh</label>
          <select id="birth-hour" name="gio" className="input" value={f.hour} onChange={(e) => set('hour', e.target.value)}>
            {CANH_GIO.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
          <p className="mt-1 text-[11px] text-[#78644e]">
            <b>Giờ Tý (23h–01h):</b> Sinh 23h–24h tính sang ngày hôm sau.
          </p>
        </div>
        <div>
          <label htmlFor="birth-year" className="mb-1 block text-sm font-semibold">Năm xem hạn</label>
          <input
            ref={yearRef}
            id="birth-year"
            name="nam"
            className={fieldClass('year')}
            inputMode="numeric"
            enterKeyHint="done"
            value={f.year}
            onChange={(e) => set('year', e.target.value.replace(/\D/g, '').slice(0, 4))}
            aria-invalid={invalidFields.has('year') || undefined}
            aria-describedby={invalidFields.has('year') ? errorId : undefined}
          />
        </div>
      </div>

      <p className="birth-form-hint">Nhập ngày giờ sinh đã xác nhận để lập đúng lá số. Chỉ đánh dấu tháng nhuận khi dùng ngày âm lịch có tháng nhuận.</p>
      <p className="-my-2 flex flex-wrap gap-x-4 text-xs text-son">
        <a href="/huong-dan/nhap-ngay-am-hay-duong" className="inline-flex min-h-[44px] items-center underline underline-offset-2">Nhập ngày âm hay dương?</a>
        <a href="/huong-dan/khong-biet-gio-sinh" className="inline-flex min-h-[44px] items-center underline underline-offset-2">Chưa biết giờ sinh?</a>
      </p>
      {err && <p id="birth-form-error" role="alert" className="rounded-lg border border-son/30 bg-[#fff3f1] px-3 py-2 text-sm font-medium text-son">{err}</p>}
      <button className="btn w-full" type="submit" disabled={busy}>{busy?'Đang xử lý…':submitLabel}</button>
    </form>
  );
}
