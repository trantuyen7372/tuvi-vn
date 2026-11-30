const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {run,verifyReference,sourceStatus,referenceStatus}=require('./compare-almanac-sources.cjs');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'tuvi-sources-'));
try{
  assert.match(verifyReference().commit,/^[a-f0-9]{40}$/);
  assert.equal(sourceStatus(['开市'],[],['开市']),'recommended');
  assert.equal(sourceStatus(['开市'],['开市'],['开市']),'mixed');
  assert.equal(sourceStatus(['诸事不宜'],[],['开市']),'avoid');
  assert.equal(sourceStatus(['诸事不忌'],[],['开市']),'unknown');
  assert.equal(sourceStatus(['馀事勿取'],[],['开市']),'avoid');
  assert.equal(referenceStatus({yi:['修造'],ji:[]},'dongTho'),null,'Do not equate different construction terms');
  assert.equal(referenceStatus({yi:['剃头'],ji:[]},'catToc'),null,'Do not equate head shaving with haircutting');
  assert.equal(referenceStatus({yi:['纳财'],ji:[]},'cauTai'),null);
  const offset=run('2030-02-01','2030-02-05',path.join(root,'offset'),true);
  assert.equal(offset.days,5);assert.equal(offset.modes['8char'].excluded.lunarMismatch,4);
  const offsetRows=JSON.parse(fs.readFileSync(path.join(root,'offset/details.json')));
  const tet=offsetRows.find(r=>r.date==='2030-02-02');
  assert.deepEqual(tet.vietnamLunar,[2030,1,1,false]);
  assert.equal(tet.modes['8char'].excludedReason,'lunarMismatch');
  assert.notDeepEqual(tet.vietnamLunar,tet.modes['8char'].reference.lunar);
  const boundary=run('2026-12-06','2026-12-08',path.join(root,'boundary'),true);
  assert.equal(boundary.modes['8char'].excluded.boundary,1);
  const rows=JSON.parse(fs.readFileSync(path.join(root,'boundary/details.json')));
  assert.equal(rows.find(r=>r.date==='2026-12-07').modes['8char'].excludedReason,'boundary');
  const lunarMode=run('2026-02-05','2026-02-06',path.join(root,'lunar-mode'),true);
  assert.equal(lunarMode.modes['cnlunar'].excluded.ruleMonthMismatch,2);
  assert.equal(lunarMode.modes['8char'].comparableDates,2);
  const upper=run('2100-12-28','2100-12-31',path.join(root,'upper'),true);
  assert.equal(upper.modes['8char'].excluded.error,4,'Record upstream range errors, never call them agreement');
  assert.equal(upper.modes['8char'].comparableDates,0);
  const {getAlmanacDay}=require('../lib/almanac.ts');
  assert.equal(getAlmanacDay('2100-12-31').solarDate,'2100-12-31','Reference failure cannot break the website');
  for(const summary of [offset,boundary,lunarMode,upper])for(const mode of Object.values(summary.modes)){
    assert.equal(mode.comparableDates+Object.values(mode.excluded).reduce((a,b)=>a+b,0),summary.days);
    for(const stats of Object.values(mode.byActivity)){
      assert.equal(stats.same+stats.different,stats.compared);assert.ok(stats.opposite<=stats.different);
      if(stats.mapping==='unavailable')assert.equal(stats.compared,0);
    }
  }
  assert.equal(boundary.coverage.cauTai.yi,0);assert.equal(boundary.coverage.cauTai.ji,0);
  for(const [id,c] of Object.entries(boundary.coverage))if(id!=='cauTai')assert.ok(c.yi>0&&c.ji>0,id);
  assert.throws(()=>run('1900-01-01','1900-01-02',root,true));
  console.log('PASS Pinned reference checksums, faithful work mappings, Vietnam lunar mismatch, exact boundary exclusion, rule-month modes, coverage and comparable denominators');
}finally{fs.rmSync(root,{recursive:true,force:true});}
