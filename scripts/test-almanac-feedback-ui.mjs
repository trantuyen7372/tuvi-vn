import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {chromium,expect} from '@playwright/test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,file);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'tuvi-feedback-ui-')),base='http://localhost:3102',out='outputs/almanac-feedback',password='AlmanacReviewFixture!2026';
process.env.TUVI_DB_PATH=path.join(temp,'test.sqlite');
const{run,db}=require('../lib/commerce/db.ts'),{createSession}=require('../lib/customers/auth.ts');
run('INSERT INTO customers VALUES (?,?,?,1,?,?)','feedback-ui','customer@example.invalid','test-only','active',Date.now());const customerToken=createSession('feedback-ui');
fs.mkdirSync(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--port','3102'],{env:{...process.env,SITE_URL:base,ADMIN_PASSWORD:password,ADMIN_TOTP_SECRET:'',FUNNEL_ANALYTICS_ENABLED:'1',ANTHROPIC_API_KEY:'',RESEND_API_KEY:'',SMTP_PASSWORD:'',PAYMENTS_ENABLED:'0'},stdio:['ignore','pipe','pipe']});
let logs='';for(const stream of [server.stdout,server.stderr])stream.on('data',b=>{logs=(logs+b).slice(-8000);});
let browser,page;const checks=[],errors=[],events=[],publicBodies=[];const pass=name=>{checks.push(name);console.log('PASS '+name);};
try{
  for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Preview stopped: '+logs);try{if((await fetch(base+'/api/auth/me',{signal:AbortSignal.timeout(5000)})).ok)break;}catch{}if(i===99)throw Error('Preview unavailable');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({executablePath:chromium.executablePath(),headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'en-US',timezoneId:'America/Los_Angeles'});await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//,r=>r.abort());
  page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/hydration|hydrating|minified react error|did not match/i.test(m.text()))errors.push(m.text());});page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=500)errors.push(r.status()+' '+r.url());});
  page.on('request',r=>{if(r.url()===base+'/api/events'&&r.method()==='POST')events.push(JSON.parse(r.postData()));if(r.url()===base+'/api/almanac/reports'&&r.method()==='POST')publicBodies.push(JSON.parse(r.postData()));});
  await page.goto(base+'/xem-ngay/2026-12-07?viec=xuatHanh&utm_source=google&privateMarker=PRIVATE_QUERY');
  const form=page.locator('#ket-luan-ngay .almanac-report');await form.locator('summary').click();
  await expect(form).toContainText('07/12/2026');await expect(form).toContainText('Xuất hành');
  await form.getByLabel('Thông tin cần kiểm tra',{exact:true}).selectOption('hours');
  const privateMessage='Tôi thấy mốc giao tiết cần đối chiếu lại. <script>window.__reportInjected=1</script>';
  await form.getByLabel('Mô tả điểm bạn thấy sai',{exact:true}).fill(privateMessage);await form.getByLabel('Liên kết nguồn đối chiếu',{exact:false}).fill('https://example.org/calendar');
  for(const width of [320,390]){await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);}
  await form.screenshot({path:out+'/public-report-mobile.png'});
  await form.getByRole('button',{name:'Gửi phản hồi',exact:true}).click();await expect(form.getByRole('status')).toContainText('Đã nhận phản hồi');
  const reportId=publicBodies[0].submissionId;expect(reportId).toMatch(/^[a-f0-9]{24}$/);expect(publicBodies[0].date).toBe('2026-12-07');expect(publicBodies[0].activity).toBe('xuatHanh');expect(publicBodies[0].version).toContain('yi-ji-6tail');
  expect((await context.request.get(base+'/api/almanac/reports?id='+reportId)).status()).toBe(405);expect((await context.request.get(base+'/api/admin/almanac')).status()).toBe(401);
  pass('Báo sai từ ngày và công việc đang xem, tự đính kèm phiên bản, nhận mã phản hồi và không có đường đọc công khai');
  await context.addCookies([{name:'tuvi_customer',value:customerToken,url:base,httpOnly:true,sameSite:'Lax'}]);await page.setViewportSize({width:1440,height:1000});await page.reload();
  const save=page.locator('#luu-ngay .planner-save');await save.locator('summary').click();await save.getByLabel('Ghi chú riêng tư',{exact:true}).fill('PRIVATE_SAVED_NOTE');await save.getByRole('button',{name:'Lưu vào tài khoản',exact:true}).click();await expect(save.getByRole('status')).toContainText('Đã lưu');
  expect((await context.request.get(base+'/api/admin/almanac')).status()).toBe(401);
  await page.getByRole('link',{name:'Tìm & so sánh ngày →',exact:true}).click();
  const boxes=page.locator('.planner-check input');await expect(boxes.first()).toBeEnabled();await boxes.nth(0).check();await boxes.nth(1).check();await page.getByRole('button',{name:'So sánh đã chọn',exact:true}).click();await expect(page.locator('.planner-compare-day')).toHaveCount(2);
  const exporter=page.locator('#so-sanh .almanac-export');await exporter.locator('summary').click();const download=page.waitForEvent('download');await exporter.getByRole('button',{name:'Tải file lịch (.ics)',exact:true}).click();await(await download).saveAs(out+'/measured-export.ics');
  await expect.poll(()=>events.some(e=>e.event==='almanac_export')).toBe(true);
  for(const e of events){expect(Object.keys(e).sort()).toEqual(['event','source']);expect(['direct','google','facebook','tiktok','zalo','email','other']).toContain(e.source);expect(JSON.stringify(e)).not.toMatch(/PRIVATE_|script|example\.org|2026-12-07/);}
  pass('Thực hiện tìm, so sánh, lưu và tải lịch; sự kiện chỉ mang tên bước và nguồn, không mang ngày, nội dung phản hồi hay ghi chú');
  const adminContext=await browser.newContext({viewport:{width:1440,height:1100},locale:'vi-VN'});await adminContext.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//,r=>r.abort());const adminPage=await adminContext.newPage();adminPage.on('pageerror',e=>errors.push(e.message));
  await adminPage.goto(base+'/quan-tri');await adminPage.getByLabel('Mật khẩu quản trị').fill(password);await adminPage.getByRole('button',{name:'Đăng nhập',exact:true}).click();await expect(adminPage.locator('h1')).toHaveText('Tổng quan vận hành');
  await adminPage.getByRole('link',{name:'Xem ngày & phản hồi',exact:true}).click();const section=adminPage.locator('#admin-almanac');await expect(section.locator('.admin-almanac-issue')).toHaveCount(1);
  await expect.poll(async()=>{const r=await adminContext.request.get(base+'/api/admin/almanac');const j=await r.json();return j.analytics.steps.every(s=>s.visits===1);}).toBe(true);
  const adminData=await(await adminContext.request.get(base+'/api/admin/almanac')).json();expect(adminData.analytics.sessions).toBe(1);expect(adminData.analytics.sources[0].source).toBe('google');
  await expect(section.locator('.admin-almanac-outcomes article')).toHaveCount(5);
  await expect(section.locator('.admin-almanac-outcomes article').first()).toContainText('100%');
  expect(adminData.analytics.usage).toEqual({viewOnly:0,savedOrExported:1,completedAfterSearch:1,searchAndCompare:1,compareAndSave:1});
  const issue=section.locator('.admin-almanac-issue');await expect(issue).toContainText(privateMessage);expect(await adminPage.evaluate(()=>window.__reportInjected)).toBeUndefined();
  await issue.locator('.admin-issue-snapshot summary').click();await expect(issue.locator('.admin-issue-snapshot')).toContainText('09:52:31');
  await section.screenshot({path:out+'/admin-overview.png'});
  await issue.getByLabel('Trạng thái xử lý',{exact:true}).selectOption('reviewing');await issue.getByLabel('Ghi chú kiểm tra (nội bộ)',{exact:true}).fill('Đang đối chiếu bảng tiết khí và múi giờ Việt Nam.');await issue.getByRole('button',{name:'Lưu kết quả kiểm tra',exact:true}).click();await expect(section.locator('.admin-almanac-issue')).toHaveCount(0);
  await section.getByLabel('Trạng thái phản hồi',{exact:true}).selectOption('reviewing');await section.getByRole('button',{name:'Áp dụng bộ lọc xem ngày',exact:true}).click();await expect(issue).toHaveCount(1);await expect(issue.getByLabel('Ghi chú kiểm tra (nội bộ)',{exact:true})).toHaveValue('Đang đối chiếu bảng tiết khí và múi giờ Việt Nam.');
  await issue.getByLabel('Trạng thái xử lý',{exact:true}).selectOption('resolved');await issue.getByLabel('Ghi chú kiểm tra (nội bộ)',{exact:true}).fill('Đã kiểm tra mốc giao tiết theo nguồn, giữ nguyên quy tắc hiện hành.');await issue.getByRole('button',{name:'Lưu kết quả kiểm tra',exact:true}).click();await expect(issue).toHaveCount(0);
  await section.getByLabel('Trạng thái phản hồi',{exact:true}).selectOption('resolved');await section.getByRole('button',{name:'Áp dụng bộ lọc xem ngày',exact:true}).click();await expect(issue).toHaveCount(1);await expect(issue.locator('.admin-issue-status')).toHaveText('Đã xử lý');
  pass('Quản trị xem đủ 5 bước theo phiên và nguồn; kiểm tra snapshot, chuyển trạng thái và lưu ghi chú; HTML người gửi chỉ hiển thị như văn bản');
  const current=(await(await adminContext.request.get(base+'/api/admin/almanac?status=all')).json()).reports.items[0];
  const concurrent=await adminContext.request.patch(base+'/api/admin/almanac',{headers:{Origin:base},data:{id:current.id,status:'resolved',revision:current.revision,note:'Bản cập nhật từ phiên quản trị khác phải được giữ lại.'}});expect(concurrent.status()).toBe(200);
  await issue.getByLabel('Ghi chú kiểm tra (nội bộ)',{exact:true}).fill('Nội dung cũ không được ghi đè bản cập nhật mới.');await issue.getByRole('button',{name:'Lưu kết quả kiểm tra',exact:true}).click();await expect(issue.getByRole('alert')).toContainText('đã được cập nhật');
  await issue.getByRole('button',{name:'Tải lại danh sách',exact:true}).click();await expect(issue.getByLabel('Ghi chú kiểm tra (nội bộ)',{exact:true})).toHaveValue('Bản cập nhật từ phiên quản trị khác phải được giữ lại.');
  for(const width of [320,390,768,1440]){await adminPage.setViewportSize({width,height:1100});expect(await adminPage.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);if(width===390)await section.screenshot({path:out+'/admin-mobile.png'});}
  pass('Hai phiên quản trị không ghi đè nhau; bộ lọc và thẻ phản hồi không tràn ngang ở 320–1440px');
  const optout=await browser.newContext({extraHTTPHeaders:{DNT:'1'}});await optout.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//,r=>r.abort());await optout.addInitScript(()=>Object.defineProperty(navigator,'doNotTrack',{get:()=> '1'}));const optPage=await optout.newPage(),optEvents=[];optPage.on('request',r=>{if(r.url()===base+'/api/events')optEvents.push(r.url());});
  await optPage.goto(base+'/xem-ngay/2026-12-03?viec=xuatHanh');const optReport=optPage.locator('#ket-luan-ngay .almanac-report');await optReport.locator('summary').click();await optReport.getByLabel('Mô tả điểm bạn thấy sai',{exact:true}).fill('Tôi đang đối chiếu một thông tin trong lịch và cần kiểm tra lại.');await optReport.getByRole('button',{name:'Gửi phản hồi',exact:true}).click();await expect(optReport.getByRole('status')).toContainText('Đã nhận phản hồi');expect(optEvents).toHaveLength(0);expect((await optout.cookies()).some(c=>c.name==='tuvi_visit')).toBe(false);await optout.close();
  pass('Trình duyệt chọn DNT không gửi thống kê hoặc nhận cookie đo lường, vẫn gửi báo sai bình thường');
  await adminContext.clearCookies();await section.getByRole('button',{name:'Áp dụng bộ lọc xem ngày',exact:true}).click();await expect(adminPage.locator('h1')).toHaveText('Đăng nhập quản trị');await expect(adminPage.locator('.admin-almanac-issue')).toHaveCount(0);
  pass('Hết phiên quản trị trở về đăng nhập và gỡ nội dung phản hồi khỏi giao diện');
  expect(errors).toEqual([]);pass('Không có lỗi JavaScript, hydration hoặc HTTP 5xx');fs.writeFileSync(out+'/report.json',JSON.stringify({passed:checks.length,checks},null,2)+'\n');
}catch(e){if(page)await page.screenshot({path:out+'/failure.png',fullPage:true}).catch(()=>{});throw e;}
finally{if(browser)await browser.close();server.kill('SIGTERM');await new Promise(resolve=>{if(server.exitCode!==null)return resolve();server.once('exit',resolve);setTimeout(()=>{server.kill('SIGKILL');resolve();},3000).unref();});db().close();fs.rmSync(temp,{recursive:true,force:true});}
