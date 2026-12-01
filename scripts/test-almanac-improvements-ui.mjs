import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {chromium,expect} from '@playwright/test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,file);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'tuvi-improvements-ui-'));
process.env.TUVI_DB_PATH=path.join(temp,'test.sqlite');
const{run}=require('../lib/commerce/db.ts'),{createSession}=require('../lib/customers/auth.ts');
run('INSERT INTO customers VALUES (?,?,?,1,?,?)','lunar-ui','lunar@example.invalid','test-only','active',Date.now());
const token=createSession('lunar-ui'),base='http://localhost:3103',out='outputs/almanac-improvements';fs.mkdirSync(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--port','3103'],{env:{...process.env,SITE_URL:base,FUNNEL_ANALYTICS_ENABLED:'0'},stdio:['ignore','pipe','pipe']});
let log='',browser;server.stdout.on('data',b=>log=(log+b).slice(-6000));server.stderr.on('data',b=>log=(log+b).slice(-6000));
const checks=[],errors=[],remoteFonts=[],pass=name=>{checks.push(name);console.log('PASS '+name);};
try{
  for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Preview stopped: '+log);try{if((await fetch(base+'/xem-ngay/nhac-lich-am',{signal:AbortSignal.timeout(5000)})).ok)break;}catch{}if(i===99)throw Error('Preview unavailable: '+log);await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({executablePath:chromium.executablePath(),headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'en-US',timezoneId:'America/Los_Angeles',acceptDownloads:true});
  context.on('request',r=>{if(/fonts\.(googleapis|gstatic)\.com/.test(r.url()))remoteFonts.push(r.url());});
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//,r=>r.abort());
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/hydration|hydrating|minified react error|did not match/i.test(m.text()))errors.push(m.text());});page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=500)errors.push(r.status()+' '+r.url());});
  await page.goto(base);await expect(page.locator('.today-rating')).toContainText('cho xuất hành');
  const todayLink=await page.locator('.today-rating a').getAttribute('href');await page.locator('.today-rating a').click();await expect(page.getByLabel('Việc cần xem',{exact:true})).toHaveValue('xuatHanh');
  const {getAlmanacDay}=require('../lib/almanac.ts'),{calendarRating}=require('../lib/almanac-verdict.ts');const date=todayLink.match(/\d{4}-\d{2}-\d{2}/)[0],rating=calendarRating(getAlmanacDay(date).assessments.xuatHanh.status,'xuatHanh');
  await expect(page.locator('.day-rating-banner')).toContainText(rating.label);
  await page.evaluate(()=>document.fonts.ready);expect(await page.evaluate(()=>document.fonts.check('400 16px "Be Vietnam Pro"'))).toBeTruthy();expect(await page.evaluate(()=>document.fonts.load('700 16px \"Noto Serif\"','Lịch âm Việt Nam').then(fonts=>fonts.length>0))).toBeTruthy();expect((await fetch(base+'/fonts/be-vietnam-pro/regular-latin.woff2')).headers.get('cache-control')).toContain('max-age=86400');expect(remoteFonts).toEqual([]);
  pass('Trang chủ và Xem ngày cùng nhận định xuất hành, font Việt Nam tự lưu trữ không gọi Google');
  await page.goto(base+'/xem-ngay/tim-ngay?tu=2026-12-01&den=2026-12-31&viec=xuatHanh');
  await page.getByText('Lọc theo lịch trình (tùy chọn)',{exact:true}).click();await page.getByLabel('Ngày trong tuần').selectOption('weekends');await page.getByLabel('Khung giờ hoàng đạo').selectOption('custom');await page.getByLabel('Từ giờ (tự chọn)').selectOption('9');await page.getByLabel('Đến giờ (tự chọn)').selectOption('17');await page.getByLabel('Bỏ ngày bận').fill('05/12/2026');await page.getByRole('button',{name:'Tìm ngày',exact:true}).click();
  await page.getByLabel('Hiển thị',{exact:true}).selectOption('all');await expect(page.locator('.planner-day')).toHaveCount(7);expect(await page.locator('.planner-day[data-date="2026-12-05"]').count()).toBe(0);await expect(page.locator('.planner-matching-hours').first()).toContainText('UTC+7');
  for(const el of await page.locator('.planner-day').all()){const d=await el.getAttribute('data-date');expect([0,6]).toContain(new Date(d+'T12:00:00Z').getUTCDay());}
  await page.locator('.planner-check input').nth(0).check();await page.locator('.planner-check input').nth(1).check();await page.getByRole('button',{name:'So sánh đã chọn',exact:true}).click();await expect(page.locator('.planner-compare-day')).toHaveCount(2);expect(new URL(page.url()).searchParams.get('lich')).toBe('weekends');expect(new URL(page.url()).searchParams.get('ban')).toBe('05/12/2026');
  await page.getByRole('button',{name:'7 ngày tới',exact:true}).click();await expect(page.getByLabel('Ngày trong tuần')).toHaveValue('weekends');await expect(page.getByLabel('Bỏ ngày bận')).toHaveValue('05/12/2026');
  pass('Bộ lọc loại đúng ngày bận, hiển thị giờ giao nhau, giữ lịch trình qua so sánh và chọn nhanh');
  const nojs=await browser.newContext({javaScriptEnabled:false,locale:'en-US'}),np=await nojs.newPage();
  await np.goto(base+'/xem-ngay/tim-ngay?tu=2026-12-01&den=2026-12-31&lich=weekdays&gio=daytime&ban=01%2F12%2F2026');await expect(np.locator('.planner-results')).toContainText('Có 22/31 ngày phù hợp lịch trình');await expect(np.getByLabel('Ngày trong tuần')).toHaveValue('weekdays');await np.getByRole('button',{name:'Tìm ngày',exact:true}).click();await expect(np.locator('.planner-results')).toContainText('Có 22/31 ngày phù hợp lịch trình');await nojs.close();
  pass('Lọc lịch trình hoạt động khi tắt JavaScript, định dạng ngày Việt Nam trong locale Mỹ');
  await page.goto(base+'/xem-ngay/nhac-lich-am');await expect(page.getByText('Bạn có thể xem trước và tải lịch ngay.',{exact:false})).toBeVisible();
  await page.getByLabel('Tên nhắc lịch',{exact:true}).fill('Giỗ gia đình');await page.getByLabel('Bắt đầu (ngày/tháng/năm)').fill('01/01/2030');await page.getByLabel('Thời hạn xuất lịch').selectOption('1');await page.getByRole('button',{name:'Xem trước ngày nhắc'}).click();await expect(page.locator('.lunar-occurrences')).toContainText('02/02/2030');
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Tải lịch nhắc (.ics)'}).click();const file=await download;const text=fs.readFileSync(await file.path(),'utf8').replace(/\r\n[ \t]/g,'');expect(text).toContain('DTSTART;VALUE=DATE:20300202');expect(text).toContain('TRIGGER;VALUE=DATE-TIME:20300201T020000Z');expect(text).not.toContain('RRULE');expect(text).toContain('CLASS:PRIVATE');
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await expect(page.getByLabel('Tên nhắc lịch',{exact:true})).toHaveValue('Giỗ gia đình');await expect(page.locator('.lunar-occurrences')).toContainText('02/02/2030');
  pass('Khách xem trước Tết 2030 đúng UTC+7, tải ICS có báo trước và giữ bản nháp khi đổi cửa sổ');
  await page.getByLabel('Ngày âm',{exact:true}).selectOption('30');await page.getByLabel('Tháng âm',{exact:true}).selectOption('6');await page.getByLabel('Khi có tháng nhuận').selectOption('leap');await page.getByLabel('Nếu tháng không có ngày 30').selectOption('last');await page.getByLabel('Bắt đầu (ngày/tháng/năm)').fill('01/06/2025');await page.getByRole('button',{name:'Xem trước ngày nhắc'}).click();await expect(page.locator('.lunar-occurrences')).toContainText('22/08/2025');await expect(page.locator('.lunar-occurrences')).toContainText('thay ngày 30 bằng ngày 29');
  await page.getByLabel('Lặp theo').selectOption('first');await page.getByRole('button',{name:'Xem trước ngày nhắc'}).click();await expect(page.locator('.lunar-occurrences')).toContainText('1/6 nhuận/2025');
  await page.screenshot({path:out+'/lunar-desktop.png',fullPage:true});
  pass('Tháng nhuận và ngày 30 thiếu được giải thích trong kết quả; mùng 1 gồm cả tháng nhuận');
  const auth=await browser.newContext({viewport:{width:1280,height:900}});await auth.addCookies([{name:'tuvi_customer',value:token,url:base}]);const ap=await auth.newPage();ap.on('pageerror',e=>errors.push(e.message));
  await ap.goto(base+'/xem-ngay/nhac-lich-am');await expect(ap.getByRole('button',{name:'Lưu vào tài khoản'})).toBeVisible();await ap.getByLabel('Tên nhắc lịch',{exact:true}).fill('Ngày giỗ riêng');await ap.getByRole('button',{name:'Lưu vào tài khoản'}).click();await expect(ap.locator('.lunar-saved article')).toHaveCount(1);await ap.reload();await expect(ap.locator('.lunar-saved article')).toContainText('Ngày giỗ riêng');await ap.getByRole('button',{name:'Sửa / Xuất lịch'}).click();await ap.getByLabel('Tên nhắc lịch',{exact:true}).fill('Ngày giỗ đã sửa');await ap.getByRole('button',{name:'Lưu thay đổi'}).click();await expect(ap.locator('.lunar-saved article')).toHaveCount(1);await expect(ap.locator('.lunar-saved article')).toContainText('Ngày giỗ đã sửa');
  ap.once('dialog',d=>d.accept());await ap.getByRole('button',{name:'Xóa',exact:true}).click();await expect(ap.locator('.lunar-saved article')).toHaveCount(0);await auth.close();
  pass('Tài khoản lưu, tải lại, sửa và xóa quy tắc qua API thật trong SQLite thử nghiệm');
  for(const width of [320,375,768,1440]){
    await page.setViewportSize({width,height:900});await page.goto(base+'/xem-ngay/nhac-lich-am');await page.getByLabel('Tên nhắc lịch',{exact:true}).fill('Nhắc gia đình Việt Nam');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.getByLabel('Lặp theo').selectOption('full');await page.getByRole('button',{name:'Xem trước ngày nhắc'}).click();await expect(page.locator('.lunar-occurrences li').first()).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();if(width===375)await page.screenshot({path:out+'/lunar-mobile.png',fullPage:true});
    await page.goto(base+'/xem-ngay/tim-ngay?tu=2026-12-01&den=2026-12-31&lich=weekends&gio=daytime');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();if(width===375)await page.screenshot({path:out+'/filters-mobile.png',fullPage:true});
  }
  pass('Nhắc lịch và bộ lọc không tràn ngang từ 320px đến desktop, không có lỗi JavaScript/hydration');
  expect(errors).toEqual([]);expect(remoteFonts).toEqual([]);console.log(JSON.stringify({passed:checks.length,tests:checks,artifacts:out},null,2));
}finally{await browser?.close();server.kill('SIGTERM');await new Promise(resolve=>{if(server.exitCode!==null)resolve();else server.once('exit',resolve);});fs.rmSync(temp,{recursive:true,force:true});}
