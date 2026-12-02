import 'server-only';
import {SITE_ORIGIN} from './seo';
import {vietnamToday,shiftDate} from './almanac-date';
import {weatherWindow,type WeatherForecast,type WeatherResult,type WeatherSlot} from './weather-display';
import type {WeatherLocation} from './weather-locations';

const PROVIDER='https://api.met.no/weatherapi/locationforecast/2.0/compact';
const USER_AGENT=`XemTuViOnline/1.0 (+${SITE_ORIGIN}/chinh-sach/gioi-thieu)`;
type ForecastData={updatedAt:string;fetchedAt:string;slots:WeatherSlot[]};
type CacheEntry={data?:ForecastData;expires:number;lastModified?:string;retryAt:number};
const cache=new Map<string,CacheEntry>(),pending=new Map<string,Promise<ForecastData>>();
let queue:Promise<unknown>=Promise.resolve(),globalRetryAt=0;
export class WeatherUnavailableError extends Error {
  constructor(){super('Chưa tải được dự báo thời tiết. Bạn có thể thử lại sau ít phút.');}
}
const numberIn=(value:unknown,min:number,max:number):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
const timestamp=(value:unknown):value is string=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)&&Number.isFinite(Date.parse(value));
const fresh=(data:ForecastData,now:number)=>Date.parse(data.updatedAt)<=now+300000&&now-Date.parse(data.updatedAt)<86400000;

export function normalizeForecast(raw:unknown,now=Date.now()):ForecastData {
  const properties=(raw as {properties?:Record<string,unknown>})?.properties;
  const meta=properties?.meta as {updated_at?:unknown;units?:Record<string,unknown>}|undefined;
  if(!meta||!timestamp(meta.updated_at)||meta.units?.air_temperature!=='celsius'||meta.units?.wind_speed!=='m/s'||meta.units?.precipitation_amount!=='mm'||!Array.isArray(properties?.timeseries)||properties.timeseries.length<1||properties.timeseries.length>300)throw new WeatherUnavailableError();
  const slots:WeatherSlot[]=[],seen=new Set<string>();
  for(const point of properties.timeseries){
    const d=point?.data?.instant?.details;
    if(!timestamp(point?.time)||!d||!numberIn(d.air_temperature,-100,70)||!numberIn(d.wind_speed,0,150))throw new WeatherUnavailableError();
    const at=new Date(point.time).toISOString();
    if(seen.has(at))throw new WeatherUnavailableError();
    seen.add(at);
    const duration=point.data.next_1_hours?1:point.data.next_6_hours?6:0;
    const period=duration?point.data[`next_${duration}_hours`]:null;
    const amount=period?.details?.precipitation_amount,symbol=period?.summary?.symbol_code;
    if(amount!==undefined&&!numberIn(amount,0,2000))throw new WeatherUnavailableError();
    slots.push({at,temperatureC:d.air_temperature,windKmh:Math.round(d.wind_speed*36)/10,
      until:duration?new Date(Date.parse(point.time)+duration*3600000).toISOString():null,
      precipitationMm:amount===undefined?null:amount,symbol:typeof symbol==='string'&&/^[a-z_]{1,80}$/.test(symbol)?symbol:null});
  }
  slots.sort((a,b)=>a.at.localeCompare(b.at));
  const data={updatedAt:meta.updated_at,fetchedAt:new Date(now).toISOString(),slots};
  if(!fresh(data,now))throw new WeatherUnavailableError();
  return data;
}

async function download(location:WeatherLocation):Promise<ForecastData> {
  const now=Date.now(),old=cache.get(location.id);
  if(now<globalRetryAt||old&&now<old.retryAt)throw new WeatherUnavailableError();
  const url=new URL(PROVIDER);url.searchParams.set('lat',String(location.latitude));url.searchParams.set('lon',String(location.longitude));
  try {
    const response=await fetch(url,{headers:{'User-Agent':USER_AGENT,Accept:'application/json',...(old?.lastModified?{'If-Modified-Since':old.lastModified}:{})},cache:'no-store',signal:AbortSignal.timeout(8000),redirect:'error'});
    const expires=Date.parse(response.headers.get('expires')||'');
    const nextExpiry=Number.isFinite(expires)&&expires>now?expires:now+300000;
    if(response.status===429||response.status===403){
      const retry=response.headers.get('retry-after'),seconds=retry&&/^\d+$/.test(retry)?Number(retry)*1000:0,date=Date.parse(retry||'');
      globalRetryAt=Math.max(now+900000,seconds?now+seconds:Number.isFinite(date)?date:0);
    }
    let data:ForecastData;
    if(response.status===304&&old?.data)data=old.data;
    else {
      if(response.status!==200)throw new WeatherUnavailableError();
      if(Number(response.headers.get('content-length')||0)>1048576)throw new WeatherUnavailableError();
      data=normalizeForecast(await response.json(),now);
    }
    if(!fresh(data,now))throw new WeatherUnavailableError();
    cache.set(location.id,{data,expires:nextExpiry,lastModified:response.headers.get('last-modified')||old?.lastModified,retryAt:0});
    return data;
  } catch {
    cache.set(location.id,{...old,expires:old?.expires||0,retryAt:Date.now()+60000});
    throw new WeatherUnavailableError();
  }
}
async function forecast(location:WeatherLocation):Promise<ForecastData> {
  const existing=cache.get(location.id),now=Date.now();
  if(existing?.data&&now<existing.expires){if(!fresh(existing.data,now))throw new WeatherUnavailableError();return existing.data;}
  const running=pending.get(location.id);if(running)return running;
  // A fixed 12-location allowlist, shared request coalescing and a serial queue
  // keep upstream traffic bounded. No visitor IP, date, or birth data is sent.
  const request=queue.then(()=>download(location));
  queue=request.then(()=>new Promise(resolve=>setTimeout(resolve,600)),()=>new Promise(resolve=>setTimeout(resolve,600)));
  pending.set(location.id,request);
  try{return await request;}finally{pending.delete(location.id);}
}
export async function getWeather(location:WeatherLocation,date:string,now=new Date()):Promise<WeatherResult> {
  const today=vietnamToday(now),reason=weatherWindow(date,today),base={date,location:{id:location.id,name:location.name}};
  if(reason)return {...base,status:'unavailable',reason,availableFrom:today,availableUntil:shiftDate(today,9)};
  const data=await forecast(location),slots=data.slots.filter(slot=>vietnamToday(new Date(slot.at))===date);
  const availableFrom=vietnamToday(new Date(data.slots[0].at)),availableUntil=vietnamToday(new Date(data.slots.at(-1)!.at));
  if(!slots.length)return {...base,status:'unavailable',reason:'missing',availableFrom,availableUntil};
  return {...base,status:'ready',updatedAt:data.updatedAt,fetchedAt:data.fetchedAt,availableFrom,availableUntil,
    temperatureMinC:Math.min(...slots.map(s=>s.temperatureC)),temperatureMaxC:Math.max(...slots.map(s=>s.temperatureC)),slots} satisfies WeatherForecast;
}
