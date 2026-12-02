const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,f);
const {normalizeSimPhone,simBirthYear,analyzeSim,simRelation,maskSimPhone,SIM_ELEMENTS,SIM_SCORE_RULES,simScoreLevel,simScoreConclusion}=require('../lib/sim-compatibility.ts');
const {vietnamLunar}=require('../lib/vietnamese-calendar.ts');
const {buildSimReading,buildSimConclusion}=require('../lib/sim-reading.ts');
let passed=0;const test=(name,fn)=>{fn();passed++;console.log('PASS '+name);};
test('Chuẩn hóa số Việt Nam và mã +84 cho cùng kết quả; đầu vào khác phạm vi bị từ chối',()=>{
  for(const value of ['0912 345 678','0912.345.678','(0912) 345-678','+84 912 345 678','0084912345678','84912345678','０９１２３４５６７８'])assert.equal(normalizeSimPhone(value),'0912345678');
  for(const value of ['', 'abc0912345678','01234567890','0292123456','+12025550123','+840912345678','091234567','09123456789','0912<script>345678','0'.repeat(41)])assert.throws(()=>normalizeSimPhone(value));
  const a=analyzeSim('0916161616',simBirthYear(1989)),b=analyzeSim('+84916161616',simBirthYear(1989));assert.deepEqual(a,b);
});
test('Chu kỳ 60 năm và ranh giới Tết dùng đúng năm âm Việt Nam',()=>{
  for(const year of [1899,1900,1984,1989,1990,2025,2026,2100]){
    const b=simBirthYear(year);assert.ok(b.napAm);assert.ok(SIM_ELEMENTS.includes(b.element));if(year+60<=2100)assert.equal(simBirthYear(year+60).napAm,b.napAm);
  }
  assert.equal(simBirthYear(1984).napAm,'Hải Trung Kim');assert.equal(simBirthYear(1989).element,'Mộc');assert.equal(simBirthYear(1990).canChi,'Canh Ngọ');assert.equal(simBirthYear(2026).element,'Thủy');
  assert.equal(vietnamLunar('2026-02-16').year,2025);assert.equal(vietnamLunar('2026-02-17').year,2026);
  assert.equal(simBirthYear(vietnamLunar('1900-01-01').year).year,1899);
  for(const year of [1898,2101,1990.5,NaN,Infinity])assert.throws(()=>simBirthYear(year));
});
test('Giữ chiều sinh–khắc riêng biệt; mọi cặp ngũ hành có một quan hệ xác định',()=>{
  assert.equal(simRelation('Thủy','Mộc'),'supports');assert.equal(simRelation('Mộc','Thủy'),'outgoing');assert.equal(simRelation('Kim','Mộc'),'opposes');assert.equal(simRelation('Mộc','Kim'),'controlled');
  for(const a of SIM_ELEMENTS){const kinds=SIM_ELEMENTS.map(b=>simRelation(a,b));assert.equal(new Set(kinds).size,5);assert.equal(simRelation(a,a),'same');}
});
test('Nhóm nổi trội quyết định lời giải thích; bằng nhau không bị gán một hành tùy tiện',()=>{
  const birth=simBirthYear(1989),support=analyzeSim('0916161616',birth),conflict=analyzeSim('0999999999',birth),tie=analyzeSim('0912345678',birth);
  assert.equal(support.dominant[0].element,'Thủy');assert.equal(support.verdict.tone,'supportive');assert.match(support.explanation,/Thủy sinh Mộc/);
  assert.equal(conflict.verdict.tone,'caution');assert.match(conflict.explanation,/Kim khắc Mộc/);
  assert.equal(tie.dominant.length,4);assert.match(tie.verdict.title,/Chưa nghiêng rõ/);
  assert.equal(analyzeSim('0927272727',birth).dominant[0].relation,'outgoing');assert.equal(analyzeSim('0955555555',birth).dominant[0].relation,'controlled');
});
test('Số 0 trung tính, chẵn/lẻ và số nút phân biệt tiền tố và chín chữ số được chấm',()=>{
  for(const phone of ['0912345678','0900000000','0916161616','0999999999']){
    const r=analyzeSim(phone,simBirthYear(1990));assert.equal(r.distribution.reduce((s,g)=>s+g.count,0)+r.neutral,9);assert.equal(r.parity.even+r.parity.odd,9);
    assert.equal(r.total,[...phone].reduce((s,c)=>s+Number(c),0));assert.equal(r.buttons,r.total%10);assert.equal(r.digits[0].digit,0);assert.equal(r.digits[0].element,null);
  }
  const zero=analyzeSim('0900000000',simBirthYear(1990));assert.equal(zero.neutral,8);assert.equal(zero.parity.even,8);assert.equal(maskSimPhone('0912345678'),'091••••678');
});
test('Điểm tham khảo đúng các ví dụ sinh–khắc, cân bằng và năm âm trước/sau Tết',()=>{
  for(const [phone,expected,element,balance] of [['0916161616',90,80,10],['0999999999',0,0,0],['0912345678',56,46,10],['0938383838',74,64,10],['0927272727',42,32,10],['0955555555',16,16,0]]){
    const r=analyzeSim(phone,simBirthYear(1989));assert.equal(r.score.total,expected);assert.equal(r.score.elementPoints,element);assert.equal(r.score.balancePoints,balance);
    assert.equal(r.score.rows.reduce((sum,row)=>sum+row.count,0),9);assert.equal(r.score.rows.reduce((sum,row)=>sum+row.points,0),element);
  }
  assert.equal(analyzeSim('0916161616',simBirthYear(2025)).score.total,12);
  assert.equal(analyzeSim('0916161616',simBirthYear(2026)).score.total,84);
  assert.equal(analyzeSim('0961616161',simBirthYear(1989)).score.total,90);
  for (const phone of ['0911111122', '0966666612']) {
    const result = analyzeSim(phone, simBirthYear(1989));
    assert.equal(Math.min(result.parity.even, result.parity.odd), 2);
    assert.equal(result.score.balancePoints, 5);
  }
  for(const [value,label]of [[0,'Thấp'],[39,'Thấp'],[40,'Trung bình'],[59,'Trung bình'],[60,'Khá'],[79,'Khá'],[80,'Cao'],[100,'Cao']])assert.equal(simScoreLevel(value),label);
  for(const value of [-1,101,NaN,4.5])assert.throws(()=>simScoreLevel(value));
});
test('Thang 90/10 có giới hạn, chi tiết cộng đúng tổng trên nhiều mẫu và mọi mệnh',()=>{
  assert.equal(SIM_SCORE_RULES.elementMax+SIM_SCORE_RULES.balanceMax,100);
  for(let i=0;i<250;i++)for(const year of [1984,1989,1990,2025,2026]){
    const phone='09'+String((i*7907)%100000000).padStart(8,'0'),r=analyzeSim(phone,simBirthYear(year)),s=r.score;
    assert.ok(Number.isInteger(s.total)&&s.total>=0&&s.total<=100);assert.ok(s.elementPoints>=0&&s.elementPoints<=90);assert.ok(s.balancePoints>=0&&s.balancePoints<=10);
    assert.equal(s.total,s.elementPoints+s.balancePoints);assert.equal(s.rows.reduce((sum,row)=>sum+row.count,0),9);assert.equal(s.rows.reduce((sum,row)=>sum+row.points,0),s.elementPoints);
    assert.equal(r.distribution.reduce((sum,group)=>sum+group.points,0)+r.neutral*5,s.elementPoints);assert.equal(s.version,'ha-do-90-10-v2');
  }
});
test('Luận giải bám sát năm sinh, đủ hai chiều sinh–khắc, nhóm ngang nhau và dãy nhiều số 0',()=>{
  const birth=simBirthYear(1989),support=buildSimReading(analyzeSim('0916161616',birth));
  assert.match(support.birth,/1989.*Kỷ Tỵ.*Đại Lâm Mộc.*Mộc/);
  assert.match(support.summary,/90\/100.*80\/90.*10\/10/);
  assert.match(support.overview,/8\/9.*1\/9/);
  assert.match(support.groups.find(g=>g.relation==='supports').explanation,/Thủy sinh Mộc/);
  assert.match(support.groups.find(g=>g.relation==='supports').evidence,/số 1 \(4 lần\), số 6 \(4 lần\).*8 chữ số × 10 điểm = 80/);
  const tie=buildSimReading(analyzeSim('0912345678',birth));assert.equal(tie.groups.length,5);
  for(const [relation,text]of [['supports','Thủy sinh Mộc'],['same','Mộc cùng hành'],['outgoing','Mộc sinh Hỏa'],['controlled','Mộc khắc Thổ'],['opposes','Kim khắc Mộc']])assert.ok(tie.groups.find(g=>g.relation===relation).explanation.includes(text));
  assert.match(tie.dominant,/không có một hành nổi trội duy nhất.*56\/100/);
  assert.match(support.balance,/4 chữ số chẵn và 5 chữ số lẻ.*đủ 10\/10/);
  const conflict=buildSimReading(analyzeSim('0999999999',birth));assert.match(conflict.overview,/Không có chữ số.*9\/9/);assert.match(conflict.balance,/0 chữ số chẵn và 9 chữ số lẻ.*nghiêng về số lẻ.*0\/10.*10 điểm/);
  const zeros=buildSimReading(analyzeSim('0900000000',birth));assert.match(zeros.overview,/số 0 chiếm 8\/9.*không có nghĩa/);assert.match(zeros.zero,/8 chữ số 0, đóng góp 40 điểm/);
  assert.doesNotMatch(buildSimReading(analyzeSim('0900012340',birth)).overview,/phần lớn dãy/);
  assert.match(support.buttons,/là 37.*là 7.*7 nút.*không cộng vào điểm 90\/100/);
  const other=buildSimReading(analyzeSim('0916161616',simBirthYear(2025)));assert.match(other.birth,/2025.*Ất Tỵ.*Hỏa/);assert.match(other.summary,/12\/100/);assert.match(other.groups.find(g=>g.element==='Thủy').explanation,/Thủy khắc Hỏa/);
});
test('Kết luận theo đúng điểm tổng, nhất quán ở ranh giới và giữ các yếu tố trái chiều',()=>{
  for(const [score,title]of [[0,'Mức phù hợp thấp'],[39,'Mức phù hợp thấp'],[40,'Mức phù hợp trung bình'],[59,'Mức phù hợp trung bình'],[60,'Mức phù hợp khá'],[79,'Mức phù hợp khá'],[80,'Mức phù hợp cao'],[100,'Mức phù hợp cao']])assert.equal(simScoreConclusion(score).title,title);
  for(const score of [-1,101,NaN,4.5])assert.throws(()=>simScoreConclusion(score));
  const birth=simBirthYear(1989),high=analyzeSim('0916161616',birth),low=analyzeSim('0999999999',birth),tie=analyzeSim('0912345678',birth),zeros=analyzeSim('0900000000',birth);
  const a=buildSimConclusion(high);assert.equal(a.title,'Mức phù hợp cao');assert.match(a.summary,/90\/100.*Mộc.*Kỷ Tỵ/);assert.ok(a.positives.some(text=>text.includes('8 chữ số thuộc hành Thủy')));assert.ok(a.cautions.some(text=>text.includes('Kim khắc mệnh Mộc')));
  const b=buildSimConclusion(low);assert.equal(b.title,'Mức phù hợp thấp');assert.equal(b.positives.length,0);assert.ok(b.cautions.some(text=>text.includes('chỉ đạt 0/10')));
  assert.equal(tie.score.conclusion.title,'Mức phù hợp trung bình');assert.equal(tie.verdict.title,'Chưa nghiêng rõ về một hành');
  assert.equal(zeros.score.conclusion.title,'Mức phù hợp trung bình');assert.ok(buildSimConclusion(zeros).cautions.some(text=>text.includes('8/9 chữ số là số 0')));
  assert.ok(buildSimConclusion(analyzeSim('0955555555',birth)).cautions.some(text=>text.includes('2 điểm mỗi chữ số, thấp hơn mức 8–10 điểm')));
  assert.equal(analyzeSim('0916161616',simBirthYear(2025)).score.conclusion.title,'Mức phù hợp thấp');assert.equal(analyzeSim('0916161616',simBirthYear(2026)).score.conclusion.title,'Mức phù hợp cao');
});
console.log(JSON.stringify({passed}));
