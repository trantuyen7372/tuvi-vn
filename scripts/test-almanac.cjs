const fs = require('node:fs'), assert = require('node:assert/strict'), ts = require('typescript');
require.extensions['.ts'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText, file);
const { getAlmanacDay, getAlmanacMonth, vietnamToday, shiftDate, isAlmanacDate } = require('../lib/almanac.ts');
const { vietnamLunar, solarTerm, sourcePeriods, sourceMonthAt } = require('../lib/vietnamese-calendar.ts');
const { LunarUtil, Solar } = require('lunar-typescript');
const { STAR_NAMES, tabooDays, khongMinhDay } = require('../lib/almanac-rules.ts');
const { formatVietnamDate, formatVietnamDateTime, dateFromVietnamFields } = require('../lib/almanac-date.ts');
const { ACTIVITY_NAMES, ACTIVITY_RULES, SUPPORTED_ACTIVITIES, ACTIVITY_GROUPS, assessActivities } = require('../lib/almanac-activities.ts');
const checks = [];
function test(name, fn) { fn(); checks.push(name); console.log('PASS ' + name); }

test('Kết luận nhanh phân biệt việc tốt, kiêng, trái chiều và thiếu dữ liệu, không cộng điểm',()=>{
  const {summarizeDay,activityVerdict,calendarRating}=require('../lib/almanac-verdict.ts');
  const ids=SUPPORTED_ACTIVITIES;
  const fixture=status=>Object.fromEntries(ids.map(id=>[id,{status,periods:[]}]));
  for(const status of ['recommended','avoid','mixed','unknown']){
    const result=summarizeDay(fixture(status));assert.equal(result.status,status);assert.equal(result.groups[status].length,ids.length);
  }
  const input=fixture('unknown');input.xuatHanh.status='recommended';input.cuoiHoi.status='avoid';
  const result=summarizeDay(input);assert.equal(result.status,'mixed');assert.deepEqual(result.groups.recommended,['xuatHanh']);assert.deepEqual(result.groups.avoid,['cuoiHoi']);assert.equal(result.groups.unknown.length,ids.length-2);
  assert.match(activityVerdict('xuatHanh','recommended').title,/Ngày tốt cho xuất hành/);
  assert.match(activityVerdict('cuoiHoi','avoid').title,/Ngày nên tránh cưới gả/);
  assert.match(activityVerdict('khaiTruong','unknown').title,/Ngày bình thường/);
  assert.match(activityVerdict('xuatHanh','mixed').description,/thay đổi theo giờ/);
  assert.equal(calendarRating('recommended','xuatHanh').label,'Ngày tốt');
  assert.equal(calendarRating('avoid','cuoiHoi').label,'Ngày xấu');
  assert.equal(calendarRating('mixed','all').label,'Ngày bình thường');
  assert.match(calendarRating('mixed','all').description,/tùy công việc/);
  assert.match(calendarRating('mixed','xuatHanh').description,/điểm thuận lợi.*điều cần tránh/);
  assert.equal(calendarRating('unknown','all').label,'Ngày bình thường');
  assert.equal(calendarRating('unknown','all').short,'BT');
  assert.equal(calendarRating('recommended','xuatHanh').context,'Cho việc: Xuất hành');
});

test('Ngày giờ hiển thị theo Việt Nam, giữ nguyên ngày ISO để tính toán', () => {
  assert.equal(formatVietnamDate('2026-02-01'),'01/02/2026');
  assert.equal(formatVietnamDateTime('2026-11-22 14:23'),'14:23 ngày 22/11/2026');
  assert.equal(dateFromVietnamFields('1','2','2026'),'2026-02-01');
  assert.equal(dateFromVietnamFields('29','02','2024'),'2024-02-29');
  for(const values of [['31','02','2026'],['29','02','2026'],['1','1','1899'],['1','13','2026'],['1x','2','2026']]) {
    assert.equal(dateFromVietnamFields(...values),null);
  }
});

test('Mặc định Xuất hành; lựa chọn Tổng quan vẫn được giữ khi chia sẻ và chuyển ngày/tháng',()=>{
  const {parseActivity,almanacHref,DEFAULT_ACTIVITY}=require('../lib/almanac-navigation.ts');
  assert.equal(DEFAULT_ACTIVITY,'xuatHanh');
  for(const input of [undefined,null,''])assert.equal(parseActivity(input),'xuatHanh');
  assert.equal(parseActivity('all'),'all');assert.equal(parseActivity('cuoiHoi'),'cuoiHoi');
  assert.equal(almanacHref(null),'/xem-ngay?viec=xuatHanh');
  for(const id of ['all','xuatHanh','cuoiHoi']){
    const url=new URL(almanacHref('2026-12-01',id,'lich-thang'),'https://example.invalid');
    assert.equal(parseActivity(url.searchParams.get('viec')),id);assert.equal(url.hash,'#lich-thang');
  }
});

test('24 công việc có dữ liệu thực, chia nhóm duy nhất; URL Cầu tài cũ vẫn đọc được mà không suy diễn',()=>{
  const {parseActivity}=require('../lib/almanac-navigation.ts');
  assert.equal(SUPPORTED_ACTIVITIES.length,24);
  assert.deepEqual([...ACTIVITY_GROUPS.flatMap(g=>g.ids)].sort(),[...SUPPORTED_ACTIVITIES].sort());
  for(const id of SUPPORTED_ACTIVITIES)assert.equal(parseActivity(id),id);
  for(const id of ['constructor','__proto__','toString'])assert.equal(parseActivity(id),'all');
  const supported=Object.fromEntries(SUPPORTED_ACTIVITIES.map(id=>[id,{yi:0,ji:0}]));
  const pillars=Array.from({length:60},(_,i)=>LunarUtil.GAN[i%10+1]+LunarUtil.ZHI[i%12+1]);
  for(const m of pillars)for(const d of pillars){
    const yi=LunarUtil.getDayYi(m,d),ji=LunarUtil.getDayJi(m,d);
    assert.ok(!yi.includes('求财')&&!ji.includes('求财'));
    for(const id of SUPPORTED_ACTIVITIES){
      if(ACTIVITY_RULES[id].codes.some(c=>yi.includes(c)))supported[id].yi++;
      if(ACTIVITY_RULES[id].codes.some(c=>ji.includes(c)))supported[id].ji++;
    }
  }
  for(const [id,coverage] of Object.entries(supported))assert.ok(coverage.yi>0&&coverage.ji>0,`${id} has real Yi and Ji evidence`);
  const evaluate=(yi,ji=[])=>assessActivities([{from:'00:00:00',to:'24:00:00',month:'Canh Dần',yi,ji}],['Tam Nương']);
  assert.equal(evaluate(['纳采']).damHoi.status,'recommended');assert.equal(evaluate(['纳采']).cuoiHoi.status,'unknown');
  assert.equal(evaluate(['订盟']).dinhUoc.status,'recommended');assert.equal(evaluate(['安床']).nhapTrach.status,'unknown');
  assert.equal(evaluate(['安床']).keGiuong.status,'recommended');assert.equal(evaluate(['移徙']).chuyenChoO.status,'recommended');
  assert.equal(evaluate(['祭祀']).teLe.status,'recommended');assert.equal(evaluate([],['祭祀']).teLe.status,'avoid');
  assert.equal(evaluate(['纳财']).napTai.status,'recommended');
  for(const yi of [['诸事不宜'],['馀事勿取'],['求财'],['纳财']])assert.equal(evaluate(yi).cauTai.status,'unknown');
  assert.equal(parseActivity('cauTai'),'cauTai');
});

test('Bảng công việc: giữ nghĩa chính xác, không suy đoán từ mục gần giống', () => {
  for(const code of LunarUtil.YI_JI) assert.ok(ACTIVITY_NAMES[code], code);
  const evaluate=(yi,ji=[],taboos=[])=>assessActivities([{from:'00:00:00',to:'24:00:00',month:'Canh Dần',yi,ji}],taboos);
  assert.equal(evaluate(['破土']).dongTho.status,'unknown','Đào huyệt không phải động thổ xây dựng');
  assert.equal(evaluate(['纳财']).cauTai.status,'unknown','Nạp tài không tự suy ra cầu tài');
  assert.equal(evaluate(['纳采','订盟']).cuoiHoi.status,'unknown','Dạm hỏi không tự suy ra cưới gả');
  assert.equal(evaluate(['移徙']).xuatHanh.status,'unknown','Chuyển nhà không tự suy ra xuất hành');
  assert.equal(evaluate(['动土']).dongTho.status,'recommended');
  assert.equal(evaluate(['起基动土']).dongTho.status,'recommended');
});

test('Phân biệt thuận, kiêng, mâu thuẫn và thiếu dữ liệu; xử lý điều hạn chế chung', () => {
  const evaluate=(yi,ji=[],taboos=[])=>assessActivities([{from:'00:00:00',to:'24:00:00',month:'Canh Dần',yi,ji}],taboos);
  assert.equal(evaluate(['无'],['无']).cuoiHoi.status,'unknown');
  assert.equal(evaluate(['嫁娶']).cuoiHoi.status,'recommended');
  assert.equal(evaluate([],['嫁娶']).cuoiHoi.status,'avoid');
  assert.equal(evaluate(['嫁娶'],['嫁娶']).cuoiHoi.status,'mixed');
  assert.equal(evaluate(['嫁娶'],[],['Tam Nương']).cuoiHoi.status,'recommended');
  assert.match(evaluate(['嫁娶'],[],['Tam Nương']).cuoiHoi.cautions[0],/Tam Nương/);
  assert.equal(evaluate(['交易'],['立券']).giaoDich.status,'recommended');
  assert.equal(evaluate(['交易'],['立券']).lapKheUoc.status,'avoid');
  assert.equal(evaluate(['诸事不宜']).khaiTruong.status,'avoid');
  assert.equal(evaluate(['祭祀','馀事勿取']).khaiTruong.status,'avoid');
  assert.equal(evaluate(['开市','馀事勿取']).khaiTruong.status,'recommended');
});

test('Hồi quy: trực Thành và hoàng đạo không lấn át việc bị bảng nguồn kiêng', () => {
  const day=getAlmanacDay('2026-02-17');
  assert.equal(day.truc.name,'Thành'); assert.equal(day.isHoangDao,true);
  assert.ok(day.sourcePeriods[0].ji.includes('嫁娶'));
  assert.equal(day.assessments.cuoiHoi.status,'avoid');
  assert.equal(day.suitableFor.cuoiHoi,false); assert.equal(day.suitableFor.khaiTruong,false);
  assert.ok(day.assessments.cuoiHoi.periods[0].reasons.some(r=>r.includes('Nên tránh')));
});

test('Đối chiếu đủ 60 ngày Can Chi × 12 giờ với bảng giờ nguồn', () => {
  const branches=['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
  const stems={'甲':'Giáp','乙':'Ất','丙':'Bính','丁':'Đinh','戊':'Mậu','己':'Kỷ','庚':'Canh','辛':'Tân','壬':'Nhâm','癸':'Quý'};
  for(let i=0;i<60;i++){
    const date=shiftDate('2026-01-01',i),day=getAlmanacDay(date),[y,m,d]=date.split('-').map(Number);
    for(const hour of [...day.gioHoangDao,...day.gioHacDao]){
      const index=branches.indexOf(hour.branch),source=Solar.fromYmdHms(y,m,d,index*2,0,0).getLunar();
      assert.equal(hour.isHoangDao,source.getTimeTianShenType()==='黄道',`${date} ${hour.branch}`);
      assert.equal(hour.canChi,`${stems[source.getTimeGan()]} ${hour.branch}`,`${date} ${hour.branch}`);
    }
    const source=Solar.fromYmd(y,m,d).getLunar();
    assert.equal(day.tuoiXung[0],`${stems[source.getDayChongGan()]} ${branches[['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'].indexOf(source.getDayChong())]}`);
  }
});

test('Ngày giao tiết tra cả hai tháng tại đúng múi giờ Việt Nam', () => {
  const day=getAlmanacDay('2026-02-04');
  assert.equal(day.monthBoundary.before,'Kỷ Sửu'); assert.equal(day.monthBoundary.after,'Canh Dần');
  assert.equal(day.sourcePeriods.length,2);
  assert.equal(sourceMonthAt('2026-02-04',2*3600),'己丑');
  assert.equal(sourceMonthAt('2026-02-04',4*3600),'庚寅');
  assert.equal(sourcePeriods('2026-11-30').periods.length,1);
  for(const [name,assessment] of Object.entries(day.assessments)){
    assert.equal(assessment.periods.length,2,name);
    if(assessment.periods[0].status!==assessment.periods[1].status)assert.equal(assessment.status,'mixed',name);
    if(assessment.status==='recommended')assert.ok(assessment.periods.every(p=>p.status==='recommended'));
  }
  const two=assessActivities([
    {from:'00:00:00',to:'03:02:08',month:'Kỷ Sửu',yi:['开市'],ji:[]},
    {from:'03:02:08',to:'24:00:00',month:'Canh Dần',yi:[],ji:['开市']},
  ],[]);
  assert.equal(two.khaiTruong.status,'mixed');
});

test('Đối chiếu độc lập 12 ngày sóc với bảng NASA, chuyển UT sang UTC+7', () => {
  // NASA/GSFC Fred Espenak, New Moon column, Universal Time.
  // https://eclipse.gsfc.nasa.gov/phase/phases2001.html (2025, 2026, 2030).
  const instants=['2025-01-29T12:36:00Z','2025-07-24T19:11:00Z','2025-08-23T06:06:00Z',
    '2026-01-18T19:52:00Z','2026-02-17T12:01:00Z','2026-05-16T20:01:00Z',
    '2026-08-12T17:37:00Z','2026-10-10T15:50:00Z','2026-11-09T07:02:00Z',
    '2030-02-02T16:07:00Z','2030-04-02T22:02:00Z','2030-08-28T23:07:00Z'];
  for(const instant of instants){
    const date=vietnamToday(new Date(instant)); assert.equal(vietnamLunar(date).day,1,instant);
    assert.ok([29,30].includes(vietnamLunar(shiftDate(date,-1)).day),instant);
  }
  assert.equal(vietnamToday(new Date('2030-02-02T16:07:00Z')),'2030-02-02');
});

test('Ngày không tồn tại và ngoài khoảng hỗ trợ bị chặn', () => {
  for (const value of ['2026-02-29','2026-04-31','2026-13-01','2026-00-10','2026-1-01','1899-12-31','2101-01-01','constructor','2026-11-30T00:00:00Z']) {
    assert.equal(isAlmanacDate(value), false, value); assert.throws(() => getAlmanacDay(value), RangeError);
  }
  assert.equal(isAlmanacDate('2000-02-29'), true);
  assert.throws(() => getAlmanacMonth(2026, 13), RangeError);
});
test('Tết và tháng nhuận Việt Nam, gồm ngày khác lịch Trung Quốc', () => {
  const fixtures = [
    ['2023-01-22',1,1,2023,false],['2024-02-10',1,1,2024,false],['2025-01-29',1,1,2025,false],
    ['2026-02-17',1,1,2026,false],['2030-02-02',1,1,2030,false],
    ['2025-07-25',1,6,2025,true],['2025-08-22',29,6,2025,true],['2025-08-23',1,7,2025,false],
    ['2019-03-06',1,2,2019,false],['2026-11-30',22,10,2026,false],
  ];
  for (const [date,day,month,year,leap] of fixtures) assert.deepEqual(vietnamLunar(date),{day,month,year,leap},date);
});
test('Đổi ngày và đổi năm theo giờ Việt Nam, độc lập múi giờ máy chạy', () => {
  assert.equal(vietnamToday(new Date('2026-11-30T16:59:59Z')), '2026-11-30');
  assert.equal(vietnamToday(new Date('2026-11-30T17:00:00Z')), '2026-12-01');
  assert.equal(vietnamToday(new Date('2026-12-31T17:00:00Z')), '2027-01-01');
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDate('2024-03-01', -1), '2024-02-29');
  const beforeTet = getAlmanacDay('2026-02-16');
  assert.equal(beforeTet.canChiYear,'Ất Tỵ'); assert.equal(getAlmanacDay('2026-02-17').canChiYear,'Bính Ngọ');
});
test('Đối chiếu ngày tham khảo 30/11/2026', () => {
  const day = getAlmanacDay('2026-11-30');
  assert.equal(day.canChiDay,'Mậu Thân'); assert.equal(day.canChiMonth,'Kỷ Hợi');
  assert.equal(day.isHoangDao,false); assert.equal(day.truc.name,'Thâu'); assert.equal(day.sao28.name,'Tất');
  assert.deepEqual(day.tuoiXung,['Nhâm Dần']); assert.deepEqual(day.directions,{joy:'Đông Nam',wealth:'Bắc'});
  assert.deepEqual(day.gioHoangDao.map(h=>h.branch),['Tý','Sửu','Thìn','Tỵ','Mùi','Tuất']);
  assert.equal(day.gioHoangDao[0].canChi,'Nhâm Tý');
  assert.equal(day.term.name,'Tiểu tuyết'); assert.equal(day.term.start,'2026-11-22 14:23');
  assert.equal(day.taboos[0].name,'Tam Nương'); assert.equal(day.khongMinh.name,'Thuần Dương');
  assert.deepEqual(day.travelHours.slice(0,6).map(h=>h.name),['Đại An','Tốc Hỷ','Lưu Niên','Xích Khẩu','Tiểu Cát','Không Vong']);
});
test('Tiết khí đổi đúng trước và sau giao tiết, đủ hai nửa năm', () => {
  assert.equal(solarTerm('2026-12-06').name,'Tiểu tuyết'); assert.equal(solarTerm('2026-12-07').name,'Đại tuyết');
  assert.equal(solarTerm('2026-06-22').name,'Hạ chí'); assert.equal(solarTerm('2026-01-01').name,'Đông chí');
});
test('Không có tên sao chưa Việt hóa; các bảng ngày kỵ và ngoại lệ xuất hành được xử lý', () => {
  for (const star of LunarUtil.SHEN_SHA.filter(s=>s!=='无')) assert.ok(STAR_NAMES[star],star);
  assert.ok(tabooDays(13,1).some(t=>t.name==='Tam Nương'));
  assert.ok(tabooDays(13,1).some(t=>t.name==='Dương Công kỵ nhật'));
  assert.ok(tabooDays(14,2).some(t=>t.name==='Nguyệt Kỵ'));
  assert.equal(khongMinhDay(30,2).name,'Thiên Thương'); assert.equal(khongMinhDay(30,3).name,'Thanh Long Túc');
  assert.equal(khongMinhDay(25,3).good,null);
});
test('Mỗi ngày đủ 6 giờ tốt và 6 giờ xấu, chu kỳ Can Chi hợp lệ và lưu ý ngày kỵ luôn được giữ', () => {
  for (const date of ['1900-01-01','2024-02-29','2025-07-25','2026-01-01','2026-02-17','2026-11-30','2100-12-31']) {
    const d = getAlmanacDay(date), hours = [...d.gioHoangDao,...d.gioHacDao];
    assert.equal(d.gioHoangDao.length,6,date); assert.equal(d.gioHacDao.length,6,date);
    assert.equal(new Set(hours.map(h=>h.branch)).size,12,date);
    assert.ok(hours.every(h=>h.canChi&&h.star!=='Hắc Đạo'&&h.timeRange));
    assert.ok(d.goodActivities.every(a=>!d.badActivities.includes(a)));
    if(d.taboos.length)assert.ok(Object.values(d.assessments).every(a=>a.cautions.length>0));
    const order=['Giáp','Ất','Bính','Đinh','Mậu','Kỷ','Canh','Tân','Nhâm','Quý'];
    const branches=['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
    for(const age of d.tuoiXung){const [s,b]=age.split(' ');assert.equal(order.indexOf(s)%2,branches.indexOf(b)%2);}
  }
});
test('Toàn bộ 1900–2100: tháng âm chỉ 29/30 ngày, ngày âm liên tục và tháng nhuận lặp số tháng', () => {
  let previous;
  for(let date='1900-01-01';date<='2100-12-31';date=shiftDate(date,1)) {
    const lunar=vietnamLunar(date); assert.ok(lunar.day>=1&&lunar.day<=30,date);
    if(previous){
      if(lunar.day===1){
        assert.ok([29,30].includes(previous.day),date);
        assert.equal(lunar.month,lunar.leap?previous.month:previous.month%12+1,date);
      }else assert.equal(lunar.day,previous.day+1,date);
    }
    previous=lunar;
  }
});
console.log(JSON.stringify({passed:true,checks:checks.length}));
