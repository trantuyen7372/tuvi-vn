import {NAP_AM} from './nap-am';
import {mod} from './almanac-date';
import type {FiveElement} from './five-elements';
import {parsePhoneNumberFromString} from 'libphonenumber-js/mobile';
import {SIM_SCORE_RULES,simScoreBand} from './sim-method';
export {SIM_SCORE_RULES} from './sim-method';

export const SIM_ELEMENTS:FiveElement[]=['Thủy','Hỏa','Mộc','Kim','Thổ'];
// Ha Do: 1/6 Water, 2/7 Fire, 3/8 Wood, 4/9 Metal, 5/10 Earth.
// A modern phone's 0 is not the classical number 10: leave it unassigned.
export const SIM_DIGIT_ELEMENTS:(FiveElement|null)[]=[null,'Thủy','Hỏa','Mộc','Kim','Thổ','Thủy','Hỏa','Mộc','Kim'];
const GENERATES:Record<FiveElement,FiveElement>={Mộc:'Hỏa',Hỏa:'Thổ',Thổ:'Kim',Kim:'Thủy',Thủy:'Mộc'};
const CONTROLS:Record<FiveElement,FiveElement>={Mộc:'Thổ',Thổ:'Thủy',Thủy:'Hỏa',Hỏa:'Kim',Kim:'Mộc'};
const STEMS=['Giáp','Ất','Bính','Đinh','Mậu','Kỷ','Canh','Tân','Nhâm','Quý'];
const BRANCHES=['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
export type SimRelation='same'|'supports'|'opposes'|'outgoing'|'controlled';
export function simScoreLevel(total:number){
  return simScoreBand(total).level;
}
export function simScoreConclusion(total:number){
  const {title,tone}=simScoreBand(total);return {title,tone};
}
export function simRelation(digitElement:FiveElement,birthElement:FiveElement):SimRelation {
  if(digitElement===birthElement)return 'same';
  if(GENERATES[digitElement]===birthElement)return 'supports';
  if(CONTROLS[digitElement]===birthElement)return 'opposes';
  if(GENERATES[birthElement]===digitElement)return 'outgoing';
  return 'controlled';
}
export function simRelationText(element:FiveElement,birth:FiveElement):string {
  const relation=simRelation(element,birth);
  return {same:`${element} cùng hành với bản mệnh.`,supports:`${element} sinh ${birth}: hành của chữ số sinh cho bản mệnh.`,
    opposes:`${element} khắc ${birth}: hành của chữ số khắc bản mệnh.`,outgoing:`${birth} sinh ${element}: bản mệnh sinh cho hành của chữ số.`,
    controlled:`${birth} khắc ${element}: bản mệnh khắc hành của chữ số.`}[relation];
}
export function normalizeSimPhone(raw:string):string {
  if(raw.length>40)throw Error('Nhập số di động Việt Nam gồm 10 chữ số.');
  const value=raw.normalize('NFKC').trim();
  if(!value||!/^[+\d\s().-]+$/.test(value))throw Error('Chỉ nhập chữ số, dấu cách, dấu chấm, gạch nối hoặc mã +84.');
  let phone=value.replace(/[\s().-]/g,'');
  const international=/^(?:\+84|0084|84)([35789]\d{8})$/.exec(phone);
  if(international)phone='0'+international[1];
  if(!/^0[35789]\d{8}$/.test(phone))throw Error('Dùng số di động Việt Nam 10 chữ số, bắt đầu bằng 03, 05, 07, 08 hoặc 09; có thể nhập dạng +84.');
  const parsed=parsePhoneNumberFromString(phone,'VN');
  if(!parsed||parsed.country!=='VN'||!parsed.isValid()||parsed.getType()!=='MOBILE')throw Error('Đầu số này chưa phù hợp với dữ liệu số di động Việt Nam. Kiểm tra lại số bạn nhập.');
  return phone;
}
export function simBirthYear(year:number){
  if(!Number.isInteger(year)||year<1899||year>2100)throw Error('Năm sinh âm lịch phải nằm trong khoảng 1899–2100.');
  const canChi=`${STEMS[mod(year-4,10)]} ${BRANCHES[mod(year-4,12)]}`,napAm=NAP_AM[canChi];
  if(!napAm)throw Error('Chưa xác định được nạp âm của năm sinh.');
  return {year,canChi,napAm:napAm.name,element:napAm.element};
}
export type SimBirthProfile=ReturnType<typeof simBirthYear> & {solarDate?:string;lunarLabel?:string};
export function analyzeSim(raw:string,birth:SimBirthProfile){
  const phone=normalizeSimPhone(raw),digits=[...phone].map((char,index)=>({index,digit:Number(char),element:SIM_DIGIT_ELEMENTS[Number(char)]}));
  const scoredDigits=digits.slice(1);
  const distribution=SIM_ELEMENTS.map(element=>{const members=scoredDigits.filter(d=>d.element===element),relation=simRelation(element,birth.element),perDigit=SIM_SCORE_RULES.points[relation];
    return {element,digits:members,count:members.length,relation,explanation:simRelationText(element,birth.element),perDigit,points:members.length*perDigit};});
  const highest=Math.max(...distribution.map(group=>group.count)),dominant=distribution.filter(group=>group.count===highest);
  const unique=dominant.length===1?dominant[0]:null;
  const summaries:Record<SimRelation,{title:string;tone:'supportive'|'caution'|'neutral'}>={
    same:{title:'Có yếu tố cùng hành với bản mệnh',tone:'supportive'},supports:{title:'Có yếu tố hỗ trợ bản mệnh',tone:'supportive'},
    opposes:{title:'Có yếu tố khắc bản mệnh',tone:'caution'},outgoing:{title:'Bản mệnh sinh cho hành nổi trội',tone:'neutral'},
    controlled:{title:'Bản mệnh khắc hành nổi trội',tone:'caution'},
  };
  const verdict=unique?summaries[unique.relation]:{title:'Chưa nghiêng rõ về một hành',tone:'neutral' as const};
  const explanation=unique?`${unique.element} xuất hiện ${unique.count} lần, nhiều nhất trong các chữ số đã phân loại. ${unique.explanation}`
    :`Các hành ${dominant.map(group=>group.element).join(', ')} cùng xuất hiện ${highest} lần. Vì không có một hành nổi trội duy nhất, trang không chọn một quan hệ sinh–khắc để đại diện cho cả dãy số.`;
  const total=digits.reduce((sum,d)=>sum+d.digit,0),even=scoredDigits.filter(d=>d.digit%2===0).length;
  const odd=scoredDigits.length-even;
  const neutral=scoredDigits.filter(d=>d.element===null).length;
  const elementPoints=distribution.reduce((sum,group)=>sum+group.points,0)+neutral*SIM_SCORE_RULES.points.neutral;
  const difference=Math.abs(even-odd);
  const balancePoints=SIM_SCORE_RULES.balanceByMinorityCount[Math.min(even,odd)];
  const scoreTotal=elementPoints+balancePoints;
  const scoreRows=(Object.keys(SIM_SCORE_RULES.points) as (SimRelation|'neutral')[]).map(relation=>{
    const count=relation==='neutral'?neutral:distribution.filter(group=>group.relation===relation).reduce((sum,group)=>sum+group.count,0);
    return {relation,label:SIM_SCORE_RULES.labels[relation],count,perDigit:SIM_SCORE_RULES.points[relation],points:count*SIM_SCORE_RULES.points[relation]};
  });
  return {phone,birth,digits,distribution,dominant,verdict,explanation,neutral,
    parity:{even,odd},total,buttons:total%10,
    score:{version:SIM_SCORE_RULES.version,total:scoreTotal,level:simScoreLevel(scoreTotal),conclusion:simScoreConclusion(scoreTotal),elementPoints,balancePoints,difference,rows:scoreRows}};
}
export type SimAnalysis=ReturnType<typeof analyzeSim>;
export function maskSimPhone(phone:string){return phone.slice(0,3)+'••••'+phone.slice(-3);}
