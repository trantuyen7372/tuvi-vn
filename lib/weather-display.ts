import {vietnamToday,shiftDate} from './almanac-date';

export interface WeatherSlot {
  at:string;temperatureC:number;windKmh:number;
  until:string|null;precipitationMm:number|null;symbol:string|null;
}
interface WeatherBase {date:string;location:{id:string;name:string}}
export interface WeatherForecast extends WeatherBase {
  status:'ready';updatedAt:string;fetchedAt:string;availableFrom:string;availableUntil:string;
  temperatureMinC:number;temperatureMaxC:number;slots:WeatherSlot[];
}
export interface WeatherUnavailable extends WeatherBase {
  status:'unavailable';reason:'past'|'future'|'missing';availableFrom:string;availableUntil:string;
}
export type WeatherResult=WeatherForecast|WeatherUnavailable;
export function weatherWindow(date:string,today=vietnamToday()):'past'|'future'|null {
  return date<today?'past':date>shiftDate(today,9)?'future':null;
}
const timeFormatter=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function weatherTime(iso:string):string {return timeFormatter.format(new Date(iso));}
const CONDITIONS:Record<string,string>={
  clearsky:'Trời quang',fair:'Ít mây',partlycloudy:'Mây rải rác',cloudy:'Nhiều mây',fog:'Sương mù',
  lightrain:'Mưa nhẹ',rain:'Mưa',heavyrain:'Mưa to',lightrainshowers:'Mưa rào nhẹ',rainshowers:'Mưa rào',heavyrainshowers:'Mưa rào to',
  lightsleet:'Mưa tuyết nhẹ',sleet:'Mưa tuyết',heavysleet:'Mưa tuyết nhiều',lightsleetshowers:'Mưa tuyết rào nhẹ',sleetshowers:'Mưa tuyết rào',heavysleetshowers:'Mưa tuyết rào nhiều',
  lightsnow:'Tuyết nhẹ',snow:'Tuyết',heavysnow:'Tuyết nhiều',lightsnowshowers:'Tuyết rào nhẹ',snowshowers:'Tuyết rào',heavysnowshowers:'Tuyết rào nhiều',
};
export function weatherCondition(symbol:string|null):string {
  if(!symbol)return 'Chưa có mô tả thời tiết';
  const base=symbol.replace(/_(day|night|polartwilight)$/,'');
  if(base.endsWith('andthunder'))return `${CONDITIONS[base.slice(0,-10)]||'Có mưa'}, có dông`;
  return CONDITIONS[base]||'Chưa có mô tả thời tiết';
}
