import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {chromium,expect} from '@playwright/test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,file);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'tuvi-planner-ui-'));
process.env.TUVI_DB_PATH=path.join(temp,'test.sqlite');
const{run}=require('../lib/commerce/db.ts'),{createSession}=require('../lib/customers/auth.ts');
run('INSERT INTO customers VALUES (?,?,?,1,?,?)','planner-ui','planner@example.invalid','test-only','active',Date.now());
const token=createSession('planner-ui');
const base='http://localhost:3101',out='outputs/almanac-planner';fs.mkdirSync(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--port','3101'],{env:{...process.env,SITE_URL:base},stdio:['ignore','pipe','pipe']});
let log='';server.stdout.on('data',b=>{log=(log+b).slice(-6000);});server.stderr.on('data',b=>{log=(log+b).slice(-6000);});
let browser;const errors=[],checks=[];const pass=name=>{checks.push(name);console.log('PASS '+name);};
try{
  for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Preview server stopped: '+log);try{if((await fetch(base+'/xem-ngay/tim-ngay',{signal:AbortSignal.timeout(5000)})).ok)break;}catch{}if(i===99)throw Error('Preview server unavailable');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({executablePath:chromium.executablePath(),headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'en-US',timezoneId:'America/Los_Angeles'});
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//,route=>route.abort());
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/hydration|hydrating|minified react error|did not match/i.test(m.text()))errors.push(m.text());});page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=500)errors.push(r.status()+' '+r.url());});
  await page.goto(base+'/xem-ngay/2026-12-01?viec=xuatHanh');
  await page.getByRole('link',{name:'Tìm & so sánh ngày →'}).click();await expect(page.locator('h1')).toHaveText('Tìm & so sánh ngày');
  await expect(page.getByLabel('Từ ngày')).toHaveValue('01/12/2026');await expect(page.getByLabel('Việc cần làm')).toHaveValue('xuatHanh');
  await page.getByLabel('Từ ngày').fill('01/12/2026');await page.getByLabel('Đến ngày').fill('31/12/2026');await page.getByRole('button',{name:'Tìm ngày',exact:true}).click();
  await expect(page.locator('#planner-results-title')).toHaveText('Xuất hành');await expect(page.locator('.planner-results')).toContainText('Đã đối chiếu 31 ngày');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
  await page.getByLabel('Hiển thị',{exact:true}).selectOption('all');await expect(page.locator('.planner-day')).toHaveCount(31);
  await page.locator('.planner-day').first().getByText('Xem căn cứ',{exact:true}).click();await expect(page.locator('.planner-day').first().locator('.planner-reasons')).toBeVisible();
  pass('Từ trang lịch vào tìm kiếm, ngày hiển thị kiểu Việt Nam trong locale Mỹ, lọc đủ 31 ngày và mở căn cứ');
  const checkboxes=page.locator('.planner-check input');await checkboxes.first().focus();await page.keyboard.press('Space');for(let i=1;i<3;i++)await checkboxes.nth(i).check();await expect(checkboxes.nth(3)).toBeDisabled();
  await page.getByRole('button',{name:'So sánh đã chọn',exact:true}).click();await expect(page.locator('.planner-compare-day')).toHaveCount(3);await expect(page.locator('.planner-compare-day').first()).toContainText('Căn cứ cho xuất hành');
  const comparisonURL=page.url();
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__plannerCopied=text;}}}));
  await page.getByRole('button',{name:'Sao chép so sánh',exact:true}).click();expect(await page.evaluate(()=>window.__plannerCopied)).toBe(comparisonURL);
  await page.reload();await expect(page.locator('.planner-compare-day')).toHaveCount(3);await expect(page.locator('.planner-selection')).toContainText('Đã chọn 3/3 ngày');
  await page.getByRole('button',{name:'Bỏ ngày 02/12/2026'}).click();await page.getByRole('button',{name:'Bỏ ngày 03/12/2026'}).click();
  await page.getByLabel('Từ ngày').fill('01/01/2027');await page.getByLabel('Đến ngày').fill('15/01/2027');await page.getByRole('button',{name:'Tìm ngày',exact:true}).click();
  await expect(page.locator('.planner-selection')).toContainText('01/12/2026');await page.getByLabel('Hiển thị',{exact:true}).selectOption('all');await page.locator('.planner-check input').first().check();
  await page.getByRole('button',{name:'So sánh đã chọn',exact:true}).click();await expect(page.locator('.planner-compare-day')).toHaveCount(2);await expect(page.locator('.planner-compare-day').last()).toContainText('01/01/2027');
  pass('Giới hạn 3 lựa chọn, chia sẻ/tải lại giữ so sánh, giữ ngày đã chọn khi đổi tháng và đối chiếu xuyên tháng');
  await page.goto(comparisonURL);
  const guestSave=page.locator('.planner-compare-day').first().locator('.planner-save');await guestSave.locator('summary').click();await expect(guestSave).toContainText('Đăng nhập để lưu ngày');
  const loginURL=await guestSave.getByRole('link',{name:'Đăng nhập để lưu ngày'}).getAttribute('href');expect(decodeURIComponent(loginURL)).toContain('/xem-ngay/tim-ngay');
  await context.addCookies([{name:'tuvi_customer',value:token,url:base,httpOnly:true,sameSite:'Lax'}]);await page.reload();
  const save=page.locator('.planner-compare-day').first().locator('.planner-save');await save.locator('summary').click();await save.getByLabel('Ghi chú riêng tư').fill('Trao đổi với gia đình <script>không chạy</script>');
  await save.getByRole('button',{name:'Lưu vào tài khoản',exact:true}).click();await expect(save.getByRole('status')).toHaveText('Đã lưu ngày và ghi chú riêng tư.');
  await page.goto(base+'/tai-khoan#ngay-da-luu');await expect(page.locator('#ngay-da-luu')).toContainText('Trao đổi với gia đình <script>không chạy</script>');
  const saved=page.locator('#ngay-da-luu article').first();await saved.locator('.planner-save summary').click();await saved.getByLabel('Ghi chú riêng tư').fill('Ghi chú đã cập nhật');await saved.getByRole('button',{name:'Cập nhật ghi chú',exact:true}).click();await expect(saved).toContainText('Ghi chú đã cập nhật');await page.reload();await expect(page.locator('#ngay-da-luu')).toContainText('Ghi chú đã cập nhật');
  page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Xóa ngày đã lưu',exact:true}).click();await expect(page.locator('#ngay-da-luu article')).toHaveCount(0);
  pass('Khách thấy đăng nhập đúng đường dẫn quay lại; tài khoản lưu, sửa, tải lại và xóa ghi chú; nội dung HTML hiển thị như văn bản');
  const second=await browser.newContext();const unauthorized=await second.request.get(base+'/api/account/dates');expect(unauthorized.status()).toBe(401);expect(unauthorized.headers()['cache-control']).toContain('no-store');await second.close();
  await page.goto(base+'/xem-ngay/tim-ngay?tu=2026-12-01&den=2026-12-31&viec=xuatHanh&ngay=2026-12-01&ngay=2026-12-07');
  await page.getByLabel('Hiển thị',{exact:true}).selectOption('all');
  for(const width of [320,390,768,1024,1440]){
    await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if(width===390||width===1440)await page.screenshot({path:`${out}/search-${width}.png`,fullPage:width===1440});
  }
  await page.setViewportSize({width:1440,height:1100});await page.locator('#so-sanh').scrollIntoViewIfNeeded();await page.screenshot({path:`${out}/comparison-1440.png`});
  await page.setViewportSize({width:390,height:844});await page.locator('#so-sanh').scrollIntoViewIfNeeded();await page.screenshot({path:`${out}/comparison-390.png`});
  pass('Không tràn ngang ở 5 kích thước 320–1440px, so sánh hiển thị trên điện thoại, API riêng tư');
  for(const query of ['tu=2026-02-30&den=2026-03-01','tu=2026-12-31&den=2026-12-01','tu=2026-01-01&den=2026-12-31','viec=__proto__','ngay=2026-02-30','ngay=2026-01-01&ngay=2026-01-02&ngay=2026-01-03&ngay=2026-01-04']){
    await page.goto(base+'/xem-ngay/tim-ngay?'+query);await expect(page.locator('.planner-error[role=alert]')).toBeVisible();await expect(page.locator('.planner-day')).toHaveCount(0);
  }
  pass('URL sai ngày, khoảng đảo ngược/quá rộng, công việc lạ và hơn 3 ngày đều báo lỗi có thể sửa');
  const noJS=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});const fallback=await noJS.newPage();await fallback.goto(base+'/xem-ngay/tim-ngay?tu=2026-12-01&den=2026-12-07&viec=xuatHanh');await fallback.getByLabel('Từ ngày').fill('01/01/2027');await fallback.getByLabel('Đến ngày').fill('15/01/2027');await fallback.getByRole('button',{name:'Tìm ngày',exact:true}).click();await expect(fallback.locator('.planner-results')).toContainText('Đã đối chiếu 15 ngày');await noJS.close();
  pass('Tìm ngày vẫn hoạt động bằng form GET khi tắt JavaScript');
  expect(errors).toEqual([]);pass('Không có lỗi JavaScript, hydration hoặc HTTP 5xx');
  fs.writeFileSync(out+'/report.json',JSON.stringify({passed:checks.length,checks},null,2)+'\n');
}finally{if(browser)await browser.close();server.kill('SIGTERM');await new Promise(r=>{if(server.exitCode!==null)return r();server.once('exit',r);setTimeout(()=>{server.kill('SIGKILL');r();},3000).unref();});fs.rmSync(temp,{recursive:true,force:true});}
