'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {analyzeSim,simBirthYear,normalizeSimPhone,maskSimPhone,SIM_SCORE_RULES,type SimAnalysis,type SimBirthProfile} from '@/lib/sim-compatibility';
import {dateFromVietnamFields,formatVietnamDate} from '@/lib/almanac-date';
import SimReading from '@/components/SimReading';
import SimConclusion from '@/components/SimConclusion';
import SimScoreGuide from '@/components/SimScoreGuide';
import {SIM_METHOD} from '@/lib/sim-method';

export default function SimCompatibilityForm({today,currentLunarYear}:{today:string;currentLunarYear:number}){
  const [phone,setPhone]=useState(''),[year,setYear]=useState(''),[date,setDate]=useState(''),[mode,setMode]=useState<'year'|'date'>('year');
  const [hydrated,setHydrated]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState<SimAnalysis>(),[revealed,setRevealed]=useState(false);
  const phoneInput=useRef<HTMLInputElement>(null),resultHeading=useRef<HTMLHeadingElement>(null),revision=useRef(0);
  useEffect(()=>setHydrated(true),[]);
  useEffect(()=>{if(result)resultHeading.current?.focus();},[result]);
  function invalidate(){revision.current++;setResult(undefined);setError('');setRevealed(false);setBusy(false);}
  async function submit(event:FormEvent){
    event.preventDefault();const attempt=++revision.current;setError('');setResult(undefined);setRevealed(false);setBusy(true);
    try{
      const canonical=normalizeSimPhone(phone);let birth:SimBirthProfile;
      if(mode==='year'){
        if(!/^\d{4}$/.test(year.trim()))throw Error('Nhập năm sinh âm lịch gồm 4 chữ số.');
        const value=Number(year);if(value>currentLunarYear)throw Error('Năm sinh không được nằm trong tương lai.');birth=simBirthYear(value);
      }else{
        const fields=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(date.trim());
        const solarDate=fields?dateFromVietnamFields(fields[1],fields[2],fields[3]):null;
        if(!solarDate)throw Error('Nhập ngày sinh có thật theo dạng ngày/tháng/năm, từ năm 1900.');
        if(solarDate>today)throw Error('Ngày sinh không được nằm trong tương lai.');
        const {vietnamLunar}=await import('@/lib/vietnamese-calendar');
        const lunar=vietnamLunar(solarDate);
        birth={...simBirthYear(lunar.year),solarDate,lunarLabel:`${lunar.day}/${lunar.month}/${lunar.year}${lunar.leap?' (tháng nhuận)':''}`};
      }
      if(attempt!==revision.current)return;
      setResult(analyzeSim(canonical,birth));
    }catch(e){if(attempt===revision.current)setError(e instanceof Error?e.message:'Chưa tính được kết quả. Kiểm tra lại dữ liệu bạn nhập.');}
    finally{if(attempt===revision.current)setBusy(false);}
  }
  function reset(){invalidate();setPhone('');setYear('');setDate('');phoneInput.current?.focus();}
  return <>
    <section className="sim-form-card" aria-labelledby="sim-form-title">
      <div><p className="site-eyebrow">THÔNG TIN ĐỐI CHIẾU</p><h2 id="sim-form-title">Nhập số điện thoại và năm sinh</h2><p>Chưa chắc năm sinh âm lịch? Chọn nhập ngày dương để trang đổi giúp bạn, nhất là khi sinh gần Tết.</p></div>
      <form onSubmit={submit} autoComplete="off">
        <fieldset disabled={!hydrated||busy}>
          <label htmlFor="sim-phone">Số di động Việt Nam<input ref={phoneInput} id="sim-phone" type="tel" inputMode="tel" autoComplete="off" maxLength={40} value={phone} onChange={e=>{invalidate();setPhone(e.target.value);}} placeholder="Ví dụ: 0912 345 678" aria-describedby="sim-phone-help" required/></label>
          <p id="sim-phone-help" className="sim-field-help">Nhập 10 chữ số hoặc dạng +84. Trang kiểm tra định dạng và đầu số theo dữ liệu số di động; không xác minh chủ thuê bao hay số đang hoạt động.</p>
          <label htmlFor="sim-birth-mode">Thông tin năm sinh<select id="sim-birth-mode" value={mode} onChange={e=>{invalidate();setMode(e.target.value as 'year'|'date');}}><option value="year">Tôi biết năm sinh âm lịch</option><option value="date">Đổi từ ngày sinh dương lịch</option></select></label>
          {mode==='year'?<label htmlFor="sim-birth-year">Năm sinh âm lịch<input id="sim-birth-year" type="number" inputMode="numeric" min={1899} max={currentLunarYear} step={1} value={year} onChange={e=>{invalidate();setYear(e.target.value);}} placeholder="Ví dụ: 1990" required/></label>
            :<label htmlFor="sim-birth-date">Ngày sinh dương lịch<input id="sim-birth-date" type="text" inputMode="numeric" maxLength={10} autoComplete="off" value={date} onChange={e=>{invalidate();setDate(e.target.value);}} placeholder="Ngày/tháng/năm" required/></label>}
          <button className="btn" type="submit">{busy?'Đang đối chiếu…':'Xem sim có hợp tuổi không'}</button>
        </fieldset>
        {error&&<p className="sim-error" role="alert">{error}</p>}
      </form>
      <noscript><p>Bật JavaScript để dùng công cụ. Số điện thoại và ngày sinh được tính ngay trên thiết bị của bạn.</p></noscript>
      <p className="sim-privacy">Tính trên trình duyệt · Không đưa số điện thoại hoặc ngày sinh lên URL · Không lưu dữ liệu biểu mẫu</p>
    </section>
    {result&&<section className={`sim-result is-${result.score.conclusion.tone}`} aria-labelledby="sim-result-title">
      <header><p className="site-eyebrow">KẾT LUẬN THEO PHƯƠNG PHÁP CỦA WEBSITE</p><h2 ref={resultHeading} tabIndex={-1} id="sim-result-title">{result.score.conclusion.title}</h2>
        <p className="sim-method-scope">{SIM_METHOD.scope}</p>
        <p className="sim-result-context">Đối chiếu với mệnh {result.birth.element} · Năm {result.birth.canChi} ({result.birth.year})</p>
        <section className="sim-score" aria-labelledby="sim-score-title">
          <div className="sim-score-summary"><div><h3 id="sim-score-title">{SIM_METHOD.scoreLabel}</h3><p>Mức {result.score.level.toLocaleLowerCase('vi-VN')} theo quy ước của website</p></div><div className="sim-score-number"><strong>{result.score.total}</strong><span>/100 điểm</span></div></div>
          <div className="sim-score-meter" role="meter" aria-label={SIM_METHOD.scoreLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.score.total} aria-valuetext={`${result.score.total} trên 100 điểm tham khảo`}><span style={{width:`${result.score.total}%`}}/></div>
          <dl className="sim-score-breakdown"><div><dt>Ngũ hành với bản mệnh</dt><dd><b>{result.score.elementPoints}</b> / {SIM_SCORE_RULES.elementMax}</dd></div><div><dt>Cân bằng chẵn/lẻ</dt><dd><b>{result.score.balancePoints}</b> / {SIM_SCORE_RULES.balanceMax}</dd></div></dl>
          <SimScoreGuide result={result}/>
          <p className="sim-score-note">Điểm dùng để so sánh theo cùng một cách tính, không phải phần trăm hợp tuổi hay xác suất may mắn. Số nút được trình bày riêng, không cộng vào tổng điểm.</p>
        </section>
        <p><b>Nhận xét về hành nổi trội: {result.verdict.title}.</b> {result.explanation}</p><div className="sim-number"><strong>{revealed?result.phone:maskSimPhone(result.phone)}</strong><button type="button" onClick={()=>setRevealed(v=>!v)}>{revealed?'Ẩn số':'Hiện số'}</button></div></header>
      <dl className="sim-birth-summary"><div><dt>Năm sinh âm lịch</dt><dd>{result.birth.year} · {result.birth.canChi}</dd></div><div><dt>Nạp âm</dt><dd>{result.birth.napAm} · Mệnh {result.birth.element}</dd></div></dl>
      {result.birth.solarDate&&<p className="sim-conversion-note">Ngày {formatVietnamDate(result.birth.solarDate)} dương lịch tương ứng {result.birth.lunarLabel} âm lịch. Trang dùng năm âm {result.birth.year} để tra nạp âm, không lấy thẳng năm dương.</p>}
      <SimReading result={result}/>
      <section aria-labelledby="sim-digits-title"><h3 id="sim-digits-title">Từng chữ số thuộc hành nào?</h3><div className="sim-digits">{result.digits.map(d=><div key={d.index}><b>{d.digit}</b><span>{d.index===0?'Mở đầu':d.element||'Trung tính'}</span></div>)}</div><p className="sim-field-help">Trang chấm 9 chữ số sau số 0 mở đầu. Số nút tính trên toàn bộ dãy.</p></section>
      <section aria-labelledby="sim-distribution-title"><h3 id="sim-distribution-title">Đối chiếu với mệnh {result.birth.element}</h3><div className="sim-table" role="region" aria-label="Bảng ngũ hành và quan hệ với bản mệnh" tabIndex={0}><table><thead><tr><th scope="col">Hành</th><th scope="col">Số lần</th><th scope="col">Chữ số</th><th scope="col">Quan hệ với bản mệnh</th><th scope="col">Điểm ngũ hành</th></tr></thead><tbody>{result.distribution.map(group=><tr key={group.element} className={result.dominant.some(d=>d.element===group.element)?'is-dominant':''}><th scope="row">{group.element}</th><td>{group.count}</td><td>{group.digits.length?group.digits.map(d=>d.digit).join(', '):'—'}</td><td>{group.explanation}</td><td>{group.count} × {group.perDigit} = <b>{group.points}</b></td></tr>)}<tr><th scope="row">Trung tính</th><td>{result.neutral}</td><td>{result.neutral?'0':'—'}</td><td>Số 0 chưa được gán ngũ hành.</td><td>{result.neutral} × {SIM_SCORE_RULES.points.neutral} = <b>{result.neutral*SIM_SCORE_RULES.points.neutral}</b></td></tr></tbody><tfoot><tr><th scope="row" colSpan={4}>Tổng điểm ngũ hành</th><td>{result.score.elementPoints}/{SIM_SCORE_RULES.elementMax}</td></tr></tfoot></table></div><p className="sim-field-help">Đã phân loại {9-result.neutral}/9 chữ số theo ngũ hành; {result.neutral} số 0 để trung tính. Hàng được nhấn là hành có số lần xuất hiện nhiều nhất.</p></section>
      <section aria-labelledby="sim-other-title"><h3 id="sim-other-title">Đặc điểm khác của dãy số</h3><div className="sim-facts"><div><b>{result.parity.even} chẵn · {result.parity.odd} lẻ</b><p>Theo cách gọi âm/dương của số: chẵn là âm, lẻ là dương. Tiêu chí cân bằng đóng góp {result.score.balancePoints}/{SIM_SCORE_RULES.balanceMax} điểm; không dùng để xác định lại mệnh năm sinh.</p></div><div><b>Tổng nút: {result.buttons}</b><p>Tổng các chữ số là {result.total}; lấy phần dư khi chia 10 được {result.buttons}. Nếu dư 0, trang ghi 0 nút, không tự đổi thành 10.</p></div></div></section>
      <SimConclusion result={result}/>
      <div className="sim-result-actions"><button type="button" className="btn-outline" onClick={()=>phoneInput.current?.focus()}>Thử số khác</button><button type="button" className="sim-clear" onClick={reset}>Xóa dữ liệu đã nhập</button></div>
      <p className="sim-limit">Đây là cách đối chiếu biểu tượng để tham khảo, chưa có kiểm chứng khoa học về khả năng dự đoán may rủi. Kết quả không phải căn cứ để định giá hoặc khuyên mua, đổi SIM.</p>
    </section>}
  </>;
}
