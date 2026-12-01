const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS},
}).outputText,f);
const {assessActivities,ACTIVITY_RULES,activityLabel,SUPPORTED_ACTIVITIES}=require('../lib/almanac-activities.ts');
const {explainActivity,explanationContext,compactAssessments}=require('../lib/almanac-explanation.ts');
const {getAlmanacDay}=require('../lib/almanac.ts');
let passed=0;const test=(name,fn)=>{fn();passed++;console.log('PASS '+name);};
const period=(yi=[],ji=[],extra={})=>({from:'00:00:00',to:'24:00:00',month:'Canh Dần',yi,ji,...extra});

test('Phân biệt căn cứ thuận, kiêng riêng, điều kiêng chung và thiếu dữ liệu',()=>{
  const fixtures=[
    [period(['出行']), 'recommended', /nhóm nên làm/, 'favorable', ['Xuất hành']],
    [period([],['出行']), 'avoid', /ghi xuất hành trong nhóm nên tránh/, 'unfavorable', ['Xuất hành']],
    [period(['诸事不宜']), 'avoid', /kiêng khởi sự/, 'avoidStarting', true],
    [period([],['馀事勿取']), 'avoid', /chỉ cho làm những việc đã liệt kê/, 'onlyListed', true],
    [period(), 'unknown', /chưa có đủ căn cứ/, 'favorable', []],
  ];
  for(const [p,status,text,key,value] of fixtures){
    const a=assessActivities([p],[]).xuatHanh,e=explainActivity('xuatHanh',a);
    assert.equal(a.status,status);assert.match(e.summary,text);assert.deepEqual(a.periods[0].evidence[key],value);
    assert.ok(e.periods[0].facts.length);assert.doesNotMatch(JSON.stringify(e),/[\p{Script=Han}]/u);
  }
  const exception=assessActivities([period(['出行'],['馀事勿取'])],[]).xuatHanh;
  assert.equal(exception.status,'recommended');assert.equal(exception.periods[0].evidence.onlyListed,false);
});
test('Giữ cả hai căn cứ trái chiều, kể cả khi lệnh kiêng chung nằm trong mục nên làm',()=>{
  for(const p of [period(['出行'],['出行']),period(['出行','诸事不宜'])]){
    const a=assessActivities([p],[]).xuatHanh,e=explainActivity('xuatHanh',a);
    assert.equal(a.status,'mixed');assert.match(e.summary,/đồng thời/);assert.ok(e.periods[0].facts.length>=2);
    assert.doesNotMatch(e.summary,/không có mục kiêng/);
  }
});
test('Ngày giao tiết giữ chính xác kết quả và căn cứ cho cả hai khoảng',()=>{
  const a=getAlmanacDay('2026-12-07').assessments.xuatHanh,e=explainActivity('xuatHanh',a);
  assert.equal(a.status,'mixed');assert.equal(e.periods.length,2);assert.match(e.summary,/trước và sau/);
  assert.equal(e.periods[0].to,'09:52:31');assert.equal(e.periods[1].from,'09:52:31');
  assert.deepEqual(e.periods.map(p=>p.status),['recommended','avoid']);
  const same=assessActivities([period(['出行'],[],{to:'12:00:00'}),period(['出行'],[],{from:'12:00:00',month:'Tân Mão'})],[]).xuatHanh;
  assert.equal(same.status,'recommended');assert.match(explainActivity('xuatHanh',same).summary,/cả hai khoảng giờ/);
});
test('Lưu ý dân gian không đổi kết luận; Cầu tài cũ không bị luận thay bằng Thu nạp tài',()=>{
  const a=assessActivities([period(['出行','纳财'],['诸事不宜'])],['Tam Nương']);
  assert.equal(a.xuatHanh.status,'mixed');assert.ok(a.xuatHanh.cautions.length);
  assert.equal(a.cauTai.status,'unknown');assert.match(explainActivity('cauTai',a.cauTai).summary,/không dùng kết quả/);
  assert.deepEqual(a.cauTai.periods[0].evidence,{favorable:[],unfavorable:[],avoidStarting:false,onlyListed:false});
});
test('Đối chiếu chứng cứ với bảng nguồn thực; context chỉ chứa dữ liệu tiếng Việt cần hiển thị',()=>{
  for(const date of ['1900-01-01','2026-02-17','2026-12-02','2026-12-03','2026-12-07','2100-12-31']){
    const day=getAlmanacDay(date),context=explanationContext(day);
    assert.equal(context.canChiDay,day.canChiDay);assert.deepEqual(context.goodStars,day.goodStars);
    assert.equal('sourcePeriods' in context,false);assert.equal('assessments' in context,false);
    assert.doesNotMatch(JSON.stringify(context),/[\p{Script=Han}]/u);
    for(const id of SUPPORTED_ACTIVITIES){
      const a=day.assessments[id],e=explainActivity(id,a);
      for(let i=0;i<e.periods.length;i++){
        const p=day.sourcePeriods[i],codes=ACTIVITY_RULES[id].codes;
        assert.deepEqual(e.periods[i].evidence.favorable,p.yi.filter(c=>codes.includes(c)).map(activityLabel));
        assert.deepEqual(e.periods[i].evidence.unfavorable,p.ji.filter(c=>codes.includes(c)).map(activityLabel));
        assert.deepEqual(e.periods[i].status,a.periods[i].status);
      }
      assert.doesNotMatch(JSON.stringify(e),/[\p{Script=Han}]/u);
    }
  }
});
test('Dữ liệu giao diện bỏ chữ lặp, giữ đủ bằng chứng và cho cùng lời giải thích',()=>{
  for(const date of ['2026-12-01','2026-12-03','2026-12-07']){
    const day=getAlmanacDay(date),before=JSON.stringify(day.assessments),view=compactAssessments(day.assessments);
    for(const id of Object.keys(ACTIVITY_RULES)){
      assert.equal(view[id].status,day.assessments[id].status);
      assert.equal('cautions' in view[id],false);
      for(const p of view[id].periods)assert.equal('reasons' in p,false);
      const full=explainActivity(id,day.assessments[id]),compact=explainActivity(id,view[id]);
      assert.equal(compact.summary,full.summary);
      assert.deepEqual(compact.periods.map(p=>p.facts),full.periods.map(p=>p.facts));
    }
    assert.equal(JSON.stringify(day.assessments),before);
    assert.ok(Buffer.byteLength(JSON.stringify(view))<Buffer.byteLength(before));
  }
});
console.log(JSON.stringify({passed}));
