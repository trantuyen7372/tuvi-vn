import fs from 'node:fs';
import { chromium, expect } from '@playwright/test';
const base=process.env.BASE_URL||'http://localhost:3100', out='outputs/almanac';
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:chromium.executablePath(),headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'en-US',timezoneId:'America/Los_Angeles'});
await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort());
const page=await context.newPage(), errors=[], checks=[];
async function selectDate(target, date) {
  const [year,month,day]=date.split('-');
  await target.getByLabel('Ngày',{exact:true}).selectOption(day);
  await target.getByLabel('Tháng',{exact:true}).selectOption(month);
  await target.getByLabel('Năm',{exact:true}).selectOption(year);
}
page.on('pageerror',e=>errors.push(e.message));
page.on('console',message=>{if(/hydration|hydrating|minified react error|did not match/i.test(message.text()))errors.push(message.text());});
page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=500)errors.push(`${r.status()} ${new URL(r.url()).pathname}`);});
const pass=name=>{checks.push(name);console.log('PASS '+name);};
try{
  await page.goto(base+'/xem-ngay/2026-11-30');
  await expect(page.locator('h1')).toContainText('30/11/2026');
  await expect(page.locator('.day-lunar')).toContainText('Mậu Thân');
  expect(await page.locator('.day-hours-table>div').count()).toBe(12);
  expect(await page.locator('.day-travel-grid>div').count()).toBe(6);
  await expect(page.locator('#tong-quan')).toContainText('14:23 ngày 22/11/2026');
  await expect(page.locator('#tong-quan')).not.toContainText('2026-11-22');
  await page.evaluate(()=>document.fonts.ready);
  const typography=await page.locator('h1').evaluate(el=>({family:getComputedStyle(el).fontFamily,loaded:[...document.fonts].filter(f=>f.family.includes('Be Vietnam Almanac')&&f.status==='loaded').length}));
  expect(typography.family).toContain('Be Vietnam Almanac');expect(typography.loaded).toBeGreaterThan(0);
  pass('Font tiếng Việt tải từ website khi Google Fonts bị chặn; trình duyệt tiếng Anh vẫn dùng ngày/tháng/năm và giờ Việt Nam');
  pass('URL cố định hiển thị đúng ngày, đủ bảng giờ và thông tin âm lịch');
  for(const [date,activity,status,title] of [
    ['2026-12-03','xuatHanh','recommended','Ngày tốt cho xuất hành'],
    ['2026-02-17','cuoiHoi','avoid','Ngày nên kiêng cưới gả'],
    ['2026-12-02','khaiTruong','unknown','Chưa rõ tốt xấu cho khai trương'],
    ['2026-12-07','xuatHanh','mixed','Cần cân nhắc việc xuất hành'],
  ]){
    await page.goto(`${base}/xem-ngay/${date}?viec=${activity}`);
    await expect(page.locator('#day-verdict-title')).toHaveText(title);
    await expect(page.locator('#ket-luan-ngay')).toHaveClass(new RegExp('is-'+status));
    const order=await page.evaluate(()=>document.querySelector('#ket-luan-ngay').compareDocumentPosition(document.querySelector('.day-sheet')));
    expect(order&4).toBeTruthy();
    await expect(page.locator('.month-verdict-legend')).toContainText('Chưa rõ tốt xấu');
    await page.locator('#ket-luan-ngay').screenshot({path:`${out}/verdict-${status}.png`});
  }
  await expect(page.locator('.day-verdict-periods')).toContainText('09:52:31');
  await expect(page.locator('.day-verdict-periods')).toContainText('Tốt cho việc này');
  await expect(page.locator('.day-verdict-periods')).toContainText('Nên tránh việc này');
  await page.goto(base+'/xem-ngay/2026-12-03');
  expect(await page.locator('.day-verdict-group a').count()).toBe(24);
  expect(await page.locator('#day-activity optgroup').count()).toBe(5);
  expect(await page.locator('#day-activity option').count()).toBe(25);
  expect(await page.locator('#day-activity option[value=cauTai]').count()).toBe(0);
  for(const [id,label] of [['damHoi','Dạm hỏi'],['dinhUoc','Đính ước'],['suaNha','Tu sửa nhà'],['catNoc','Cất nóc, gác đòn dông'],['chuyenChoO','Chuyển chỗ ở'],['keGiuong','Kê giường'],['lapCua','Lắp cửa'],['lamBep','Làm bếp'],['lapKheUoc','Lập khế ước'],['napTai','Thu, nạp tài'],['muaTaiSan','Mua tài sản'],['teLe','Tế lễ'],['cauPhuc','Cầu phúc'],['anViBanTho','An vị bàn thờ'],['nhapHoc','Nhập học'],['nhamChuc','Nhậm chức'],['catToc','Cắt tóc'],['donNha','Quét dọn nhà']]){
    await page.locator('#day-activity').selectOption(id);
    await expect(page.locator('.day-focused-heading h3')).toHaveText(label);
    await expect(page.locator('.month-active-filter')).toContainText(label);
    expect(new URL(page.url()).searchParams.get('viec')).toBe(id);
  }
  await page.goto(base+'/xem-ngay/2026-11-30?viec=donNha');
  await expect(page.locator('#ket-luan-ngay .day-folklore-note')).toContainText('Tam Nương');
  await expect(page.locator('#ket-luan-ngay .day-folklore-note')).toContainText('không tự đổi kết luận');
  for(const date of ['2026-12-02','2026-11-30']){
    await page.goto(base+`/xem-ngay/${date}?viec=cauTai`);
    await expect(page.locator('#day-verdict-title')).toHaveText('Chưa rõ tốt xấu cho cầu tài');
    await expect(page.locator('.day-focused-result')).toContainText('không có dữ liệu riêng cho Cầu tài');
  }
  await page.goto(base+'/xem-ngay/2026-12-03');
  pass('24 công việc chia 5 nhóm, 18 mục mới đồng bộ kết quả/URL/lịch; cảnh báo dân gian riêng và URL Cầu tài cũ không suy diễn');
  await page.locator('.day-verdict-group a').filter({hasText:'Xuất hành'}).click();
  await expect(page.locator('#day-verdict-title')).toHaveText('Ngày tốt cho xuất hành');
  await page.setViewportSize({width:390,height:900});
  await page.locator('#ket-luan-ngay').scrollIntoViewIfNeeded();
  await page.screenshot({path:`${out}/verdict-mobile.png`});
  await page.goto(base+'/xem-ngay/2026-11-30');
  pass('Kết luận nhanh đứng trước lịch ngày, nêu rõ 4 trạng thái, chọn việc trực tiếp và tách trước/sau giao tiết');
  for(const width of [320,390,768,1024,1440]){
    await page.setViewportSize({width,height:1000});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if(width<=850){
      await expect(page.locator('#workspace-calendar')).toBeHidden();
      await expect(page.getByRole('button',{name:'Chọn trên lịch tháng',exact:true})).toBeVisible();
    }else await expect(page.locator('#workspace-calendar')).toBeVisible();
    await page.screenshot({path:`${out}/day-${width}.png`,fullPage:width===390||width===1440});
  }
  await page.setViewportSize({width:390,height:1000});
  await page.getByRole('button',{name:'Chọn trên lịch tháng',exact:true}).click();
  await expect(page.locator('#workspace-calendar')).toBeVisible();
  await page.screenshot({path:`${out}/calendar-mobile.png`});
  await page.getByRole('button',{name:'Đóng lịch tháng',exact:true}).click();
  await expect(page.locator('#workspace-calendar')).toBeHidden();
  await page.getByRole('button',{name:'Chọn trên lịch tháng',exact:true}).click();
  await page.getByRole('link',{name:'Tháng sau',exact:true}).click();
  await expect(page).toHaveURL(/2026-12-01#lich-thang$/);
  await expect(page.locator('#workspace-calendar')).toBeVisible();
  await expect(page.getByRole('button',{name:'Đóng lịch tháng',exact:true})).toHaveAttribute('aria-expanded','true');
  await page.goto(base+'/xem-ngay/2026-11-30');
  await page.getByRole('link',{name:'Cách đánh giá',exact:true}).click();
  await expect(page.locator('#cach-loc-ngay table')).toBeVisible();
  pass('5 kích thước không tràn ngang; lịch mobile mở/đóng và chuyển tháng được; liên kết giải thích mở đúng nội dung');
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(base+'/xem-ngay/2026-02-17');
  await expect(page.locator('.day-work-group')).toHaveCount(5);
  await page.locator('.day-work-group>summary').filter({hasText:'Cưới hỏi'}).click();
  const wedding=page.locator('#danh-gia-cong-viec .day-assessment').filter({has:page.locator('summary>b',{hasText:'Cưới gả'})});
  await expect(wedding.locator('summary')).toContainText('Nên kiêng theo bảng tra');
  await wedding.locator('summary').click();await expect(wedding).toContainText('Bảng kiêng ghi: Cưới gả');
  await page.goto(base+'/xem-ngay/2026-12-02');
  await page.locator('.day-work-group>summary').filter({hasText:'Kinh doanh'}).click();
  const opening=page.locator('#danh-gia-cong-viec .day-assessment').filter({has:page.locator('summary>b',{hasText:'Khai trương'})});
  await expect(opening.locator('summary')).toContainText('Chưa đủ dữ liệu');
  await page.goto(base+'/xem-ngay/2026-02-04');
  await expect(page.locator('.day-boundary-note')).toContainText('Kỷ Sửu');
  await expect(page.locator('.day-boundary-note')).toContainText('Canh Dần');
  expect(await page.locator('#nen-kieng .day-source-period').count()).toBe(2);
  await page.locator('.day-work-group>summary').first().click();
  await page.locator('#danh-gia-cong-viec .day-assessment').first().locator('summary').click();
  expect(await page.locator('#danh-gia-cong-viec .day-assessment').first().locator('ul').count()).toBe(2);
  for(const width of [320,768,1440]){
    await page.setViewportSize({width,height:1000});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  pass('Ngày bị nguồn kiêng không được gợi ý; thiếu dữ liệu hiển thị riêng; ngày giao tiết có đủ hai khoảng và lý do');
  await page.goto(base+'/xem-ngay/2026-11-30');
  await page.setViewportSize({width:1440,height:1000});
  await page.getByLabel('Việc cần xem',{exact:true}).selectOption('cuoiHoi');
  await expect(page.locator('.day-focused-result')).toContainText('Cưới gả');
  await expect(page.locator('.month-active-filter')).toContainText('Cưới gả');
  await expect(page).toHaveURL(/viec=cuoiHoi/);
  await expect(page.locator('.month-note[role=status]')).toContainText('ngày được ghi tốt');
  await page.getByRole('link',{name:'Tháng sau',exact:true}).click();
  await expect(page).toHaveURL(/\/xem-ngay\/2026-12-01\?viec=cuoiHoi#lich-thang$/);
  await expect(page.locator('h1')).toContainText('01/12/2026');
  await page.getByRole('link',{name:'Ngày trước',exact:true}).click();
  await expect(page).toHaveURL(/\/xem-ngay\/2026-11-30\?viec=cuoiHoi$/);
  await page.goBack();await expect(page.locator('h1')).toContainText('01/12/2026');
  await page.goForward();await expect(page.locator('h1')).toContainText('30/11/2026');
  await expect(page.getByLabel('Việc cần xem',{exact:true})).toHaveValue('cuoiHoi');
  pass('Chọn công việc đồng bộ kết quả và lịch; giữ bộ lọc khi chuyển ngày, tháng và back/forward');
  await selectDate(page,'2026-02-31');
  await page.getByRole('button',{name:'Xem ngày',exact:true}).click();
  await expect(page.locator('#date-error')).toContainText('Ngày không tồn tại');
  await expect(page).toHaveURL(/\/xem-ngay\/2026-11-30\?viec=cuoiHoi$/);
  await selectDate(page,'2025-07-25');
  await page.getByRole('button',{name:'Xem ngày',exact:true}).click();
  await expect(page).toHaveURL(/\/xem-ngay\/2025-07-25\?viec=cuoiHoi$/);
  await expect(page.locator('.day-lunar')).toContainText('nhuận');
  await page.reload();await expect(page.locator('.day-lunar')).toContainText('nhuận');
  await expect(page.getByLabel('Việc cần xem',{exact:true})).toHaveValue('cuoiHoi');
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__almanacCopied=text;}}}));
  await page.getByRole('button',{name:'Sao chép liên kết',exact:true}).click();
  expect(await page.evaluate(()=>window.__almanacCopied)).toBe(base+'/xem-ngay/2025-07-25?viec=cuoiHoi');
  await page.getByRole('button',{name:'Xem lại tất cả công việc',exact:true}).click();
  await expect(page.getByLabel('Việc cần xem',{exact:true})).toHaveValue('all');
  await expect(page).not.toHaveURL(/viec=/);
  const groupSummary=page.locator('.day-work-group>summary').first();await groupSummary.focus();await page.keyboard.press('Enter');
  const summary=page.locator('.day-assessment-grid summary').first();await summary.focus();await page.keyboard.press('Enter');
  await expect(page.locator('.day-assessment-grid details').first().locator('.day-assessment-reasons')).toBeVisible();
  pass('Bộ chọn ngày chặn ngày sai, reload giữ bộ lọc; sao chép đúng liên kết; về tổng quan và mở lý do bằng bàn phím');
  await page.goto(base+'/xem-ngay/2026-12-03?viec=xuatHanh');
  await expect(page.locator('.day-focused-result')).toContainText('Thuận theo bảng tra');
  await page.locator('.day-assessment-panel').screenshot({path:`${out}/focused-result.png`});
  await expect(page.locator('.day-suggestions a').first()).toBeVisible();
  await page.locator('.day-suggestions a').first().click();
  await expect(page.getByLabel('Việc cần xem',{exact:true})).toHaveValue('xuatHanh');
  await expect(page.locator('.day-focused-result')).toContainText('Thuận theo bảng tra');
  pass('Gợi ý ngày thuận tiếp theo mở đúng ngày và giữ công việc đã chọn');
  await page.goto(base+'/xem-ngay/2026-12-31?viec=xuatHanh');
  const alternative=page.locator('.day-alternatives a').first();await expect(alternative).toContainText('2027');await expect(alternative.locator('small')).toContainText('Bảng nên làm ghi');
  await alternative.click();await expect(page.getByLabel('Việc cần xem',{exact:true})).toHaveValue('xuatHanh');await expect(page.locator('#day-verdict-title')).toHaveText('Ngày tốt cho xuất hành');
  await page.goto(base+'/xem-ngay/2100-12-31?viec=xuatHanh');await expect(page.locator('.day-alternatives')).toContainText('ngày cuối');await expect(page.locator('.day-alternatives a')).toHaveCount(0);
  pass('Gợi ý ngày thay thế xuyên năm có lý do đúng công việc và dừng tại giới hạn năm 2100');
  for(const date of ['2026-02-30','1899-12-31','2101-01-01','constructor']){
    const response=await context.request.get(base+'/xem-ngay/'+date);
    expect(response.status(),date).toBe(404);
    expect(await response.text()).toContain('Không tìm thấy ngày cần xem');
  }
  pass('Ngày sai, ngoài phạm vi và slug đặc biệt trả HTTP 404');
  await page.goto(base+'/xem-ngay/1900-01-01');
  await expect(page.getByRole('link',{name:'Ngày trước',exact:true})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Tháng trước',exact:true})).toHaveCount(0);
  await page.goto(base+'/xem-ngay/2100-12-31');
  await expect(page.getByRole('link',{name:'Ngày sau',exact:true})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Tháng sau',exact:true})).toHaveCount(0);
  pass('Điều hướng không vượt biên 1900–2100');
  await page.goto(base+'/xem-ngay');
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  expect(await page.getByLabel('Ngày',{exact:true}).inputValue()).toBe(today.slice(8));
  expect(await page.getByLabel('Tháng',{exact:true}).inputValue()).toBe(today.slice(5,7));
  expect(await page.getByLabel('Năm',{exact:true}).inputValue()).toBe(today.slice(0,4));
  await page.goto(base+'/');
  const widget=page.locator('[aria-labelledby=today-almanac-heading]');
  await expect(widget).toContainText(today.split('-').reverse().join('/'));
  pass('Trình duyệt múi giờ Mỹ vẫn nhận đúng hôm nay Việt Nam ở trang lịch và trang chủ');
  const nojs=await browser.newContext({javaScriptEnabled:false,locale:'en-US'});
  const plain=await nojs.newPage();await plain.goto(base+'/xem-ngay/2026-11-30?viec=cuoiHoi');
  await expect(plain.getByLabel('Việc cần xem',{exact:true})).toHaveValue('cuoiHoi');
  await plain.getByRole('link',{name:'Đủ 12 giờ',exact:true}).click();
  await expect(plain.locator('#gio-trong-ngay')).toBeVisible();
  await expect(plain.locator('#gio-trong-ngay')).toContainText('Nhâm Tý');
  await expect(plain.locator('#sao-trong-ngay')).toContainText('Mẫu Thương');
  await plain.getByRole('link',{name:'Ngày sau',exact:true}).click();
  await expect(plain.locator('h1')).toContainText('01/12/2026');
  await selectDate(plain,'2024-02-10');
  await plain.getByRole('button',{name:'Xem ngày',exact:true}).click();
  await expect(plain).toHaveURL(/\/xem-ngay\/2024-02-10\?viec=cuoiHoi$/);
  await expect(plain.locator('h1')).toContainText('10/02/2024');await nojs.close();
  pass('HTML ban đầu đủ nội dung, chuyển ngày và gửi form hoạt động khi tắt JavaScript');
  expect(errors).toEqual([]);pass('Không có lỗi JavaScript, hydration hoặc HTTP 5xx');
}catch(error){process.exitCode=1;console.error(error);await page.screenshot({path:`${out}/failure.png`,fullPage:true}).catch(()=>{});}
finally{fs.writeFileSync(`${out}/report.json`,JSON.stringify({passed:!process.exitCode,checks,errors},null,2)+'\n');await browser.close();}
