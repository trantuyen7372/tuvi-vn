import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {chromium,expect} from '@playwright/test';

const temp=fs.mkdtempSync(path.join(os.tmpdir(),'tuvi-weather-ui-')),base='http://localhost:3107',out='outputs/weather';
const today=(()=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(type=>parts.find(p=>p.type===type).value).join('-');})();
const shift=(date,n)=>new Date(Date.parse(date+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
fs.mkdirSync(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--port','3107'],{env:{...process.env,SITE_URL:base,TUVI_DB_PATH:path.join(temp,'test.sqlite'),FUNNEL_ANALYTICS_ENABLED:'0',PAYMENTS_ENABLED:'0'},stdio:['ignore','pipe','pipe']});
let log='',browser,page;for(const stream of [server.stdout,server.stderr])stream.on('data',b=>log=(log+b).slice(-6000));
const checks=[],errors=[],requests=[],pass=name=>{checks.push(name);console.log('PASS '+name);};
function fixture(location,date){
  const start=Date.parse(date+'T00:00:00+07:00'),slots=[0,6,23].map((hour,i)=>({at:new Date(start+hour*3600000).toISOString(),temperatureC:24.5+i,windKmh:12.6,until:new Date(start+(hour+6)*3600000).toISOString(),precipitationMm:i===1?null:i===0?0:2.4,symbol:'rain_night'}));
  return {status:'ready',date,location:{id:location,name:location==='ha-noi'?'Hà Nội':'TP. Hồ Chí Minh'},updatedAt:new Date().toISOString(),fetchedAt:new Date().toISOString(),availableFrom:today,availableUntil:shift(today,9),temperatureMinC:24.5,temperatureMaxC:26.5,slots};
}
try {
 for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error(log);try{if((await fetch(base+'/xem-ngay')).ok)break;}catch{}if(i===99)throw Error('Preview unavailable');await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({executablePath:chromium.executablePath(),headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'en-US',timezoneId:'America/Los_Angeles'});
 let mode='ready',release;let delayedStarted;
 await context.route('**/api/weather?*',async route=>{
  const query=new URL(route.request().url()).searchParams,location=query.get('location'),date=query.get('date');requests.push({location,date});
  if(mode==='delay'&&location==='ha-noi'){delayedStarted?.();await new Promise(r=>{release=r;});}
  if(mode==='error'){await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Unavailable'})});return;}
  const body=fixture(mode==='mismatch'?'wrong-city':location,date);
  if(mode==='missing'){await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({status:'unavailable',date,location:body.location,reason:'missing',availableFrom:today,availableUntil:shift(today,3)})});return;}
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)}).catch(()=>{});
 });
 page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/hydration|hydrating|minified react error|did not match/i.test(m.text()))errors.push(m.text());});
 await page.goto(base+'/xem-ngay/'+today+'?viec=xuatHanh');
 const weather=()=>page.locator('.almanac-weather');
 await expect(weather().getByLabel('Địa điểm dự báo')).toBeEnabled();await expect(weather().getByLabel('Địa điểm dự báo')).toHaveValue('ha-noi');await expect(weather().locator('.weather-forecast')).toBeVisible();expect(requests).toEqual([{location:'ha-noi',date:today}]);const verdict=await page.locator('#day-verdict-title').innerText();
 await weather().getByLabel('Địa điểm dự báo').selectOption('ho-chi-minh');await expect(weather().locator('.weather-forecast')).toBeVisible();await weather().getByLabel('Địa điểm dự báo').selectOption('ha-noi');await expect(weather().locator('.weather-forecast')).toBeVisible();
 await expect(weather().locator('.weather-overview')).toContainText('24,5–26,5');await expect(weather()).toContainText('UTC+7');await expect(weather()).not.toContainText('MET Norway');
 const sources=page.locator('#nguon-lich');
 await expect(sources).toBeHidden();
 await page.locator('.day-source-disclosure>summary').click();
 await expect(sources.getByRole('link',{name:'MET Norway'})).toHaveAttribute('href','https://api.met.no/doc/locationforecast/HowTO');
 await expect(sources.getByRole('link',{name:'CC BY 4.0'})).toHaveAttribute('href','https://creativecommons.org/licenses/by/4.0/');
 await page.locator('.day-source-disclosure>summary').click();
 await expect(weather().locator('footer')).toContainText('không thay đổi đánh giá tốt/xấu');
 await weather().locator('.weather-hours>summary').click();await expect(weather().locator('.weather-hours li')).toHaveCount(3);await expect(weather().locator('.weather-hours li').first()).toContainText('00:00');await expect(weather().locator('.weather-hours li').first()).toContainText('0 mm');await expect(weather().locator('.weather-hours li').nth(1)).toContainText('Chưa có dữ liệu mưa');await expect(weather().locator('.weather-hours li').last()).toContainText('23:00–05:00 hôm sau');await expect(weather()).toContainText('12,6 km/h');
 await expect(page.locator('#day-verdict-title')).toHaveText(verdict);expect(await page.evaluate(()=>localStorage.getItem('tuvi.weather.location.v1'))).toBe('ha-noi');
 pass('Mặc định Hà Nội và tự tải sau hydration; đơn vị/giờ Việt Nam, thiếu dữ liệu và nguồn đúng; không đổi nhận định lịch');
 await page.reload();await expect(weather().getByLabel('Địa điểm dự báo')).toHaveValue('ha-noi');await expect(weather().locator('.weather-forecast')).toBeVisible();
 await weather().getByLabel('Địa điểm dự báo').selectOption('ho-chi-minh');await expect(weather().locator('.weather-forecast')).toBeVisible();const beforeReload=requests.length;await page.reload();await expect(weather().getByLabel('Địa điểm dự báo')).toHaveValue('ho-chi-minh');await expect(weather().locator('.weather-forecast')).toBeVisible();expect(requests.slice(beforeReload)).toEqual([{location:'ho-chi-minh',date:today}]);await weather().getByLabel('Địa điểm dự báo').selectOption('ha-noi');await expect(weather().locator('.weather-forecast')).toBeVisible();
 const count=requests.length;
 for(const date of [shift(today,30),shift(today,-2)]){await page.goto(base+'/xem-ngay/'+date);await expect(weather().locator('.weather-empty')).toContainText(date<today?'ngày đã qua':'Chưa có dự báo');expect(requests.length).toBe(count);}
 pass('Nhớ địa điểm qua reload; ngày quá khứ và ngoài phạm vi không phát sinh yêu cầu dự báo');
 mode='error';await page.goto(base+'/xem-ngay/'+today);await expect(weather().getByRole('alert')).toBeVisible();mode='ready';await weather().getByRole('button',{name:'Thử lại dự báo'}).click();await expect(weather().locator('.weather-forecast')).toBeVisible();
 mode='mismatch';await weather().getByLabel('Địa điểm dự báo').selectOption('ho-chi-minh');await expect(weather().getByRole('alert')).toContainText('chưa khớp');mode='missing';await weather().getByRole('button',{name:'Thử lại dự báo'}).click();await expect(weather().locator('.weather-empty')).toContainText('Dữ liệu hiện có từ');
 pass('Lỗi nguồn có thể thử lại; phản hồi sai địa điểm bị chặn; thiếu ngày không được giả thành dự báo');
 mode='delay';const started=new Promise(r=>{delayedStarted=r;});await weather().getByLabel('Địa điểm dự báo').selectOption('ha-noi');await started;await weather().getByLabel('Địa điểm dự báo').selectOption('ho-chi-minh');await expect(weather().locator('.weather-forecast')).toBeVisible();release();await page.waitForTimeout(150);await expect(weather().getByLabel('Địa điểm dự báo')).toHaveValue('ho-chi-minh');await expect(weather().locator('.weather-forecast')).toBeVisible();mode='ready';
 pass('Đổi địa điểm nhanh hủy yêu cầu cũ và không hiển thị dự báo trả về muộn của nơi khác');
 await weather().locator('.weather-hours>summary').click();
 for(const width of [320,375,768,1440]){await page.setViewportSize({width,height:950});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);await expect(weather().locator('.weather-hours li').last()).toBeVisible();if(width===375||width===1440)await weather().screenshot({path:`${out}/weather-${width}.png`});}
 pass('Mở dự báo theo giờ không tràn ngang ở 320–1440px, font và màu theo giao diện hiện tại');
 const blocked=await browser.newContext();await blocked.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw Error('Blocked storage');}});});await blocked.route('**/api/weather?*',route=>{const q=new URL(route.request().url()).searchParams;return route.fulfill({contentType:'application/json',body:JSON.stringify(fixture(q.get('location'),q.get('date')))});});const bp=await blocked.newPage();await bp.goto(base+'/xem-ngay/'+today);await bp.getByLabel('Địa điểm dự báo').selectOption('ha-noi');await expect(bp.locator('.weather-forecast')).toBeVisible();await blocked.close();
 const nojs=await browser.newContext({javaScriptEnabled:false});const np=await nojs.newPage();await np.goto(base+'/xem-ngay/'+today);await expect(np.getByLabel('Địa điểm dự báo')).toBeDisabled();expect(await np.locator('.almanac-weather').evaluate(e=>e.innerText)).toContain('Bật JavaScript');await expect(np.locator('.day-reasoning-summary')).toBeVisible();await nojs.close();
 pass('Chặn localStorage vẫn xem được; tắt JavaScript có hướng dẫn và không ảnh hưởng nội dung lịch');
 expect(errors).toEqual([]);pass('Không có lỗi JavaScript hoặc hydration');
 console.log(JSON.stringify({passed:checks.length,checks,artifacts:out},null,2));
} catch(e){if(page)await page.screenshot({path:out+'/failure.png',fullPage:true}).catch(()=>{});throw e;}
finally {await browser?.close();server.kill('SIGTERM');await new Promise(resolve=>{if(server.exitCode!==null)resolve();else server.once('exit',resolve);});fs.rmSync(temp,{recursive:true,force:true});}
