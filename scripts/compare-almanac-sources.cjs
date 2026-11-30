// Offline audit only. Agreement is not a measure of predictive accuracy.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const {spawnSync} = require('node:child_process'), ts = require('typescript');
require.extensions['.ts'] = (module,file) => module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS},
}).outputText,file);
const {getAlmanacDay,shiftDate,isAlmanacDate} = require('../lib/almanac.ts');
const {ACTIVITY_RULES,assessActivities} = require('../lib/almanac-activities.ts');
const {sourceMonthAt,julianDay,mod} = require('../lib/vietnamese-calendar.ts');
const {LunarUtil} = require('lunar-typescript');
const {ALMANAC_ASSESSMENT_VERSION} = require('../lib/almanac-version.ts');

function verifyReference(){
  const root=path.join(__dirname,'vendor/cnlunar');
  const provenance=JSON.parse(fs.readFileSync(path.join(root,'provenance.json'),'utf8'));
  for(const [file,sha] of Object.entries(provenance.sha256)){
    const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
    if(actual!==sha)throw Error('Reference checksum mismatch: '+file);
  }
  return provenance;
}
function sourceStatus(yi,ji,codes){
  const positive=codes.some(code=>yi.includes(code));
  const negative=codes.some(code=>ji.includes(code))||[...yi,...ji].some(code=>['诸事不宜','诸事不吉'].includes(code))
    ||([...yi,...ji].some(code=>['馀事勿取','余事勿取'].includes(code))&&!positive);
  return positive?(negative?'mixed':'recommended'):negative?'avoid':'unknown';
}
// Named components of compound upstream terms; no guessing between different acts.
const referenceCodes={damHoi:['纳采','纳采问名'],catNoc:['竖柱上梁'],
  chuyenChoO:['搬移'],lapKheUoc:['立券交易'],giaoDich:['立券交易'],
  nhamChuc:['上官','上官赴任'],donNha:['扫舍宇']};
// Upstream combines construction under 修造; comparing it with only 动土 would
// silently change the work's meaning. These jobs have no faithful counterpart.
const unavailableReference=new Set(['dongTho','dinhUoc','lapCua','lamBep','muaTaiSan','anViBanTho','catToc','cauTai']);
function referenceStatus(row,id){
  if(unavailableReference.has(id))return null;
  return sourceStatus(row.yi,row.ji,[...ACTIVITY_RULES[id].codes,...(referenceCodes[id]||[])]);
}
function run(from='2025-01-01',to='2027-12-31',directory='outputs/almanac-source-comparison',quiet=false){
  if(!isAlmanacDate(from)||!isAlmanacDate(to)||from>to||Number(from.slice(0,4))<1901)throw Error('Use an ordered range within 1901–2100.');
  const dates=[];for(let d=from;d<=to;d=shiftDate(d,1))dates.push(d);
  if(dates.length>3700)throw Error('Maximum 3700 days per audit.');
  const provenance=verifyReference();
  const result=spawnSync(process.env.PYTHON||'python3',['-I',path.join(__dirname,'cnlunar-reference.py')],{
    input:JSON.stringify(dates),encoding:'utf8',maxBuffer:64*1024*1024,timeout:120000,
  });
  if(result.error)throw result.error;
  if(result.status!==0)throw Error(result.stderr||'Reference runner failed');
  const reference=JSON.parse(result.stdout);
  if(reference.length!==dates.length||reference.some((r,i)=>r.date!==dates[i]))throw Error('Reference date mismatch');
  const ids=Object.keys(ACTIVITY_RULES), modes={};
  for(const mode of ['8char','cnlunar'])modes[mode]={comparableDates:0,excluded:{error:0,lunarMismatch:0,dayMismatch:0,boundary:0,monthMismatch:0,ruleMonthMismatch:0},byActivity:Object.fromEntries(ids.map(id=>[id,{mapping:unavailableReference.has(id)?'unavailable':referenceCodes[id]?'compound-or-alias':'exact',compared:0,same:0,different:0,opposite:0,unknownReference:0}]))};
  const details=[];
  for(const native of reference){
    const day=getAlmanacDay(native.date), month=sourceMonthAt(native.date,12*3600), jdn=julianDay(native.date);
    const dayPillar=LunarUtil.GAN[mod(jdn+9,10)+1]+LunarUtil.ZHI[mod(jdn+1,12)+1];
    const noon=day.sourcePeriods.find(p=>p.from<='12:00:00'&&p.to>'12:00:00');
    const sourceOnly=assessActivities([noon],[]), comparisons={};
    for(const mode of ['8char','cnlunar']){
      const stats=modes[mode], ref=native.modes?.[mode];
      const reason=native.error?'error':JSON.stringify(ref.lunar)!==JSON.stringify([day.lunarYear,day.lunarMonth,day.lunarDay,day.isLeapMonth])?'lunarMismatch'
        :ref.dayPillar!==dayPillar?'dayMismatch':day.monthBoundary?'boundary':ref.monthPillar!==month?'monthMismatch':ref.ruleMonthBranch!==month[1]?'ruleMonthMismatch':null;
      if(reason)stats.excluded[reason]++;else stats.comparableDates++;
      const activities={};
      for(const id of ids){
        const current=sourceOnly[id].status, other=ref?referenceStatus(ref,id):null;
        const opposite=(current==='recommended'&&other==='avoid')||(current==='avoid'&&other==='recommended');
        activities[id]={website:day.assessments[id].status,sourceOnly:current,reference:other};
        if(!reason&&other!==null){const s=stats.byActivity[id];s.compared++;s[current===other?'same':'different']++;if(opposite)s.opposite++;if(other==='unknown')s.unknownReference++;}
      }
      comparisons[mode]={excludedReason:reason,reference:ref,activities};
    }
    details.push({date:native.date,vietnamLunar:[day.lunarYear,day.lunarMonth,day.lunarDay,day.isLeapMonth],sourceMonth:month,dayPillar,boundary:day.monthBoundary,taboos:day.taboos.map(t=>t.name),error:native.error,modes:comparisons});
  }
  const coverage=Object.fromEntries(ids.map(id=>[id,{yi:0,ji:0}]));
  const pillars=Array.from({length:60},(_,i)=>LunarUtil.GAN[i%10+1]+LunarUtil.ZHI[i%12+1]);
  for(const month of pillars)for(const day of pillars){
    const yi=LunarUtil.getDayYi(month,day),ji=LunarUtil.getDayJi(month,day);
    for(const id of ids){if(ACTIVITY_RULES[id].codes.some(c=>yi.includes(c)))coverage[id].yi++;if(ACTIVITY_RULES[id].codes.some(c=>ji.includes(c)))coverage[id].ji++;}
  }
  const summary={from,to,days:dates.length,assessmentVersion:ALMANAC_ASSESSMENT_VERSION,referenceCommit:provenance.commit,
    meaning:'Source agreement only; neither source is ground truth. Native Chinese calendar is never substituted for Vietnam UTC+7. Statistics exclude incompatible contexts and jobs without faithful counterparts. Website folklore policy is reported separately from source-only comparisons.',referenceCodes,unavailableReference:[...unavailableReference],modes,coverage};
  fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,'summary.json'),JSON.stringify(summary,null,2)+'\n');
  fs.writeFileSync(path.join(directory,'details.json'),JSON.stringify(details,null,2)+'\n');
  if(!quiet)console.log(JSON.stringify(summary,null,2));return summary;
}
module.exports={verifyReference,sourceStatus,referenceStatus,run};
if(require.main===module)run(...process.argv.slice(2));
