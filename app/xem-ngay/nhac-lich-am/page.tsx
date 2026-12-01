import {notFound} from 'next/navigation';
import {isAlmanacDate,vietnamToday} from '@/lib/almanac-date';
import {vietnamLunar} from '@/lib/vietnamese-calendar';
import type {LunarReminderRule} from '@/lib/lunar-reminder-rule';
import Breadcrumbs from '@/components/Breadcrumbs';
import LunarReminders from '@/components/LunarReminders';
import {publicMetadata} from '@/lib/seo';
export const metadata=publicMetadata('/xem-ngay/nhac-lich-am','Nhắc lịch âm: ngày giỗ, rằm và mùng 1','Tạo nhắc lịch âm Việt Nam, chọn tháng nhuận, xem trước ngày dương và xuất lịch nhiều năm cho điện thoại.');
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const {date}=await searchParams;
  if(date!==undefined&&(typeof date!=='string'||!isAlmanacDate(date)))notFound();
  const lunar=date?vietnamLunar(date):null,today=vietnamToday();
  const initialRule:LunarReminderRule|undefined=lunar?{title:`Nhắc ngày ${lunar.day}/${lunar.month} âm lịch`,kind:'annual',day:lunar.day,month:lunar.month,leapPolicy:lunar.leap?'leap':'regular',missingDay:'skip'}:undefined;
  return <main className="site-container py-6"><Breadcrumbs items={[{name:'Trang chủ',path:'/'},{name:'Xem ngày',path:'/xem-ngay'},{name:'Nhắc lịch âm',path:'/xem-ngay/nhac-lich-am'}]}/><h1 className="font-serif text-3xl font-bold text-son mt-6">Tạo nhắc lịch âm</h1><LunarReminders key={date||'blank'} initialRule={initialRule} initialFrom={date&&date>today?date:today}/></main>;
}
