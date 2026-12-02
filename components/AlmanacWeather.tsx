'use client';
import {useEffect,useId,useState} from 'react';
import {WEATHER_LOCATIONS,weatherLocation} from '@/lib/weather-locations';
import {weatherCondition,weatherTime,weatherWindow,type WeatherForecast,type WeatherResult,type WeatherSlot} from '@/lib/weather-display';
import {formatVietnamDate,vietnamToday} from '@/lib/almanac-date';
import './almanac-weather.css';

const STORAGE_KEY='tuvi.weather.location.v1';
const decimal=(value:number)=>value.toLocaleString('vi-VN',{maximumFractionDigits:1});
function Rain({slot}:{slot:WeatherSlot}) {
  if(slot.precipitationMm===null||!slot.until)return <span>Chưa có dữ liệu mưa</span>;
  const nextDay=vietnamToday(new Date(slot.at))!==vietnamToday(new Date(slot.until));
  return <span>{decimal(slot.precipitationMm)} mm <small>{weatherTime(slot.at)}–{weatherTime(slot.until)}{nextDay?' hôm sau':''}</small></span>;
}
function WeatherSymbol({symbol}:{symbol:string|null}) {
  const clear=symbol?.startsWith('clearsky'),sunny=symbol&&/^(clearsky|fair|partlycloudy)/.test(symbol)&&!symbol.endsWith('_night');
  const rain=symbol&&/(rain|sleet)/.test(symbol),snow=symbol?.includes('snow');
  return <svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {sunny&&<><circle cx="23" cy="21" r="10"/><path d="M23 4v4m0 26v4M6 21h4m26 0h4M11 9l3 3m18 18 3 3M11 33l3-3M32 12l3-3"/></>}
    {clear&&!sunny&&<path d="M42 42a20 20 0 0 1-19-30 20 20 0 1 0 19 30Z"/>}
    {!clear&&<path d="M18 43h31a9 9 0 0 0 1-18 13 13 0 0 0-24-1 10 10 0 0 0-8 19Z" fill="var(--giay)"/>}
    {rain&&<path d="m22 49-3 7m15-7-3 7m15-7-3 7"/>}
    {snow&&<path d="M23 50v8m-4-4h8m13-4v8m-4-4h8"/>}
    {symbol==='fog'&&<path d="M17 50h35M22 56h25"/>}
  </svg>;
}
function Forecast({forecast}:{forecast:WeatherForecast}) {
  const middle=forecast.slots.reduce((best,slot)=>Math.abs(Number(weatherTime(slot.at).slice(0,2))-12)<Math.abs(Number(weatherTime(best.at).slice(0,2))-12)?slot:best);
  return <div className="weather-forecast">
    <div className="weather-overview"><div><strong>{decimal(forecast.temperatureMinC)}{forecast.temperatureMaxC!==forecast.temperatureMinC&&<>–{decimal(forecast.temperatureMaxC)}</>}<span>°C</span></strong><p>Nhiệt độ tại các mốc dự báo</p></div><WeatherSymbol symbol={middle.symbol}/></div>
    <p className="weather-condition">{weatherCondition(middle.symbol)} <span>· mốc {weatherTime(middle.at)}</span></p>
    <p className="weather-coverage">{forecast.slots.length===1?`Có dữ liệu tại ${weatherTime(forecast.slots[0].at)}.`:`Các mốc có dữ liệu: ${weatherTime(forecast.slots[0].at)}–${weatherTime(forecast.slots.at(-1)!.at)}.`} Nhiệt độ trên không phải mức thấp/cao tuyệt đối của cả ngày.</p>
    <details className="weather-hours"><summary>Xem dự báo theo giờ <span>{forecast.slots.length} mốc</span></summary>
      <ul>{forecast.slots.map(slot=><li key={slot.at}>
        <div className="weather-slot-heading"><time dateTime={slot.at}>{weatherTime(slot.at)}</time><b>{decimal(slot.temperatureC)}°C</b><span>{weatherCondition(slot.symbol)}</span></div>
        <div className="weather-slot-details"><span>Gió {decimal(slot.windKmh)} km/h</span><div><Rain slot={slot}/></div></div>
      </li>)}</ul>
      <p className="weather-caption">Lượng mưa tính cho khoảng giờ ghi bên cạnh, không phải tổng cả ngày. Mốc giờ có thể cách nhau 1 hoặc 6 giờ tùy thời điểm dự báo.</p>
    </details>
    <p className="weather-updated">Nguồn cập nhật lúc {weatherTime(forecast.updatedAt)} ngày {formatVietnamDate(vietnamToday(new Date(forecast.updatedAt)))}.</p>
  </div>;
}

export default function AlmanacWeather({date,today}:{date:string;today:string}) {
  const id=useId(),[location,setLocation]=useState('ha-noi'),[hydrated,setHydrated]=useState(false),[attempt,setAttempt]=useState(0);
  const [result,setResult]=useState<WeatherResult>(),[error,setError]=useState<{key:string;message:string}>();
  const key=`${date}:${location}`,reason=weatherWindow(date,today),current=result?.date===date&&result.location.id===location?result:undefined;
  useEffect(()=>{
    try{const saved=localStorage.getItem(STORAGE_KEY);if(saved&&weatherLocation(saved))setLocation(saved);}catch{}
    setHydrated(true);
  },[]);
  useEffect(()=>{
    if(!hydrated||!location||reason)return;
    const controller=new AbortController();let timedOut=false;
    const timer=setTimeout(()=>{timedOut=true;controller.abort();},15000);
    setError(undefined);
    void(async()=>{
      try{
        const response=await fetch(`/api/weather?${new URLSearchParams({location,date})}`,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'}),data=await response.json();
        if(!response.ok)throw Error('Chưa tải được dự báo. Bạn có thể thử lại sau ít phút.');
        if(data.date!==date||data.location?.id!==location||!['ready','unavailable'].includes(data.status)||(data.status==='ready'&&(!Array.isArray(data.slots)||!data.slots.length)))throw Error('Dự báo chưa khớp với ngày và địa điểm đang xem.');
        if(!controller.signal.aborted)setResult(data);
      } catch(e){if(timedOut||!controller.signal.aborted)setError({key,message:timedOut?'Tải dự báo lâu hơn dự kiến. Bạn có thể thử lại.':(e as Error).message});}
      finally{clearTimeout(timer);}
    })();
    return()=>{clearTimeout(timer);controller.abort();};
  },[date,location,key,reason,attempt,hydrated]);
  function choose(value:string){
    setLocation(value);
    try{if(value)localStorage.setItem(STORAGE_KEY,value);else localStorage.removeItem(STORAGE_KEY);}catch{}
  }
  return <section id="thoi-tiet-ngay" className="day-card almanac-weather" aria-labelledby={id+'-title'}>
    <header><div><p className="day-eyebrow">CHUẨN BỊ CHO KẾ HOẠCH</p><h2 id={id+'-title'}>Thời tiết ngày {formatVietnamDate(date)}</h2></div><span className="weather-zone">UTC+7</span></header>
    <label className="weather-location" htmlFor={id+'-location'}>Địa điểm dự báo<select id={id+'-location'} value={location} disabled={!hydrated} onChange={e=>choose(e.target.value)}><option value="">Chọn địa điểm</option>{WEATHER_LOCATIONS.map(place=><option value={place.id} key={place.id}>{place.name}</option>)}</select></label>
    <noscript><p className="weather-empty">Bật JavaScript để chọn địa điểm và xem dự báo thời tiết.</p></noscript>
    {reason?<p className="weather-empty" role="status">{reason==='past'?'Không có dự báo thời tiết cho ngày đã qua.':'Chưa có dự báo cho ngày này. Bạn hãy xem lại khi gần ngày thực hiện.'}</p>
      :!location?<p className="weather-empty">Chọn địa điểm để xem nhiệt độ, lượng mưa và gió, rồi cân nhắc cùng kế hoạch của bạn.</p>
      :error?.key===key?<div className="weather-error" role="alert"><p>{error.message}</p><button type="button" className="day-text-button" onClick={()=>{setError(undefined);setResult(undefined);setAttempt(n=>n+1);}}>Thử lại dự báo</button></div>
      :!current?<p className="weather-empty" role="status">Đang tải dự báo cho {weatherLocation(location)?.name}…</p>
      :current.status==='ready'?<Forecast forecast={current}/>
      :<p className="weather-empty" role="status">Chưa có dự báo cho ngày này tại {current.location.name}. Dữ liệu hiện có từ {formatVietnamDate(current.availableFrom)} đến {formatVietnamDate(current.availableUntil)}.</p>}
    <footer><p>Dự báo tại điểm đại diện của địa điểm đã chọn, có thể thay đổi khi gần ngày thực hiện. Thời tiết được xem riêng, không thay đổi đánh giá tốt/xấu theo lịch cổ truyền.</p><p>Nguồn: <a href="https://api.met.no/doc/locationforecast/HowTO" target="_blank" rel="noreferrer">MET Norway</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Đã quy đổi giờ Việt Nam, gió sang km/h và Việt hóa mô tả.</p></footer>
  </section>;
}
