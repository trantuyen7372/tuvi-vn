const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,f);
const fixtures=require('./fixtures/sim-reference.json');
const {analyzeSim,simBirthYear,simRelation,normalizeSimPhone,SIM_DIGIT_ELEMENTS,SIM_SCORE_RULES}=require('../lib/sim-compatibility.ts');
const {vietnamLunar,vietnamToday}=require('../lib/vietnamese-calendar.ts');
const {Solar}=require('lunar-typescript');
function versionOf(name){
  let dir=path.dirname(require.resolve(name));
  while(dir!==path.dirname(dir)){
    const file=path.join(dir,'package.json');
    if(fs.existsSync(file)){const pkg=JSON.parse(fs.readFileSync(file,'utf8'));if(pkg.name===name)return pkg.version;}
    dir=path.dirname(dir);
  }
  throw Error(`Không đọc được phiên bản ${name}`);
}
const checks=[];const test=(name,fn)=>{fn();checks.push(name);console.log('PASS '+name);};
test('Mẫu tham chiếu: bảng Hà Đồ và đủ 25 quan hệ có chiều',()=>{
  assert.deepEqual(SIM_DIGIT_ELEMENTS,fixtures.digitElements);
  for(const row of fixtures.relationships)for(const [digit,expected]of Object.entries(row.expected))assert.equal(simRelation(digit,row.birth),expected,`${digit} / ${row.birth}`);
});
test('Mẫu tham chiếu: nạp âm các năm sinh, đủ năm hành và năm âm 1899',()=>{
  for(const row of fixtures.birthYears)assert.deepEqual(simBirthYear(row.year),row);
});
test('Mẫu tham chiếu: 13 phép tính tay, số 0, chiều sinh–khắc và điểm tối đa thực tế',()=>{
  assert.equal(SIM_SCORE_RULES.version,fixtures.version);
  for(const row of fixtures.scores){const result=analyzeSim(row.phone,simBirthYear(row.year));assert.deepEqual({element:result.score.elementPoints,balance:result.score.balancePoints,total:result.score.total},{element:row.element,balance:row.balance,total:row.total},row.note);}
});
test('Mẫu tham chiếu: ranh giới Tết, Lập Xuân và lịch Trung Quốc',()=>{
  for(const row of fixtures.calendar){const lunar=vietnamLunar(row.date);assert.equal(lunar.year,row.year,row.note);if(row.lunar)assert.deepEqual(lunar,row.lunar,row.note);if(row.chineseYear){const [y,m,d]=row.date.split('-').map(Number);assert.equal(Solar.fromYmd(y,m,d).getLunar().getYear(),row.chineseYear);assert.notEqual(lunar.year,row.chineseYear);}}
});
test('Mẫu tham chiếu: ngày sóc NASA được quy đổi UTC+7',()=>{
  for(const instant of fixtures.newMoonsUT)assert.equal(vietnamLunar(vietnamToday(new Date(instant))).day,1,instant);
});
test('Mẫu tham chiếu: đầu số di động theo metadata, không chỉ kiểm tra độ dài',()=>{
  for(const phone of fixtures.validPhones)assert.match(normalizeSimPhone(phone),/^0[35789]\d{8}$/);
  for(const phone of fixtures.invalidPrefixes){assert.match(phone,/^0[35789]\d{8}$/);assert.throws(()=>normalizeSimPhone(phone),/Đầu số/,phone);}
});
const out=path.resolve('outputs/sim');fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'reference-report.json'),JSON.stringify({scope:fixtures.description,passed:checks.length,checks,counts:{relationships:25,birthYears:fixtures.birthYears.length,scores:fixtures.scores.length,calendar:fixtures.calendar.length,newMoons:fixtures.newMoonsUT.length,validPhones:fixtures.validPhones.length,invalidPrefixes:fixtures.invalidPrefixes.length},versions:{score:SIM_SCORE_RULES.version,calendar:versionOf('lunar-typescript'),phone:versionOf('libphonenumber-js')},sources:fixtures.sources},null,2)+'\n');
console.log(JSON.stringify({passed:checks.length,report:'outputs/sim/reference-report.json'}));
