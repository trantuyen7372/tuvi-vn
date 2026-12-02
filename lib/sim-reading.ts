import {SIM_SCORE_RULES,type SimAnalysis,type SimRelation} from './sim-compatibility';

export function buildSimConclusion(result:SimAnalysis){
  const {birth,score,distribution,neutral,parity}=result;
  const positives:string[]=[],cautions:string[]=[];
  for(const group of distribution.filter(group=>group.count>0)){
    if(group.relation==='supports')positives.push(`${group.count} chữ số thuộc hành ${group.element} sinh mệnh ${birth.element}, đóng góp ${group.points} điểm ngũ hành.`);
    else if(group.relation==='same')positives.push(`${group.count} chữ số cùng hành ${birth.element} với bản mệnh, đóng góp ${group.points} điểm ngũ hành.`);
    else if(group.relation==='opposes')cautions.push(`${group.count} chữ số thuộc hành ${group.element} khắc mệnh ${birth.element}, nên nhóm này không có điểm ngũ hành.`);
    else cautions.push(`${group.count} chữ số thuộc hành ${group.element}: ${group.relation==='outgoing'?`${birth.element} sinh ${group.element}`:`${birth.element} khắc ${group.element}`}. Nhóm này nhận ${group.perDigit} điểm mỗi chữ số, thấp hơn mức ${SIM_SCORE_RULES.points.same}–${SIM_SCORE_RULES.points.supports} điểm của chữ số cùng hành hoặc sinh cho bản mệnh.`);
  }
  if(!distribution.some(group=>group.count>0&&(group.relation==='supports'||group.relation==='same')))cautions.unshift(`Không có chữ số thuộc hành sinh cho hoặc cùng hành với mệnh ${birth.element}.`);
  if(score.balancePoints>=8)positives.push(`${parity.even} số chẵn và ${parity.odd} số lẻ, ${score.difference===1?'cân bằng nhất':'gần cân bằng'}, đóng góp ${score.balancePoints}/10 điểm.`);
  else cautions.push(`Chẵn/lẻ lệch ${score.difference} chữ số, nên tiêu chí cân bằng chỉ đạt ${score.balancePoints}/10 điểm.`);
  if(neutral>=5)cautions.push(`${neutral}/9 chữ số là số 0 trung tính. Phần điểm này không thể hiện quan hệ tương sinh hay cùng hành với bản mệnh.`);
  return {title:score.conclusion.title,tone:score.conclusion.tone,positives,cautions,
    summary:`Dãy số đạt ${score.total}/100 điểm khi đối chiếu với mệnh ${birth.element}, năm ${birth.canChi} (${birth.year}). Theo phương pháp của website, kết luận là “${score.conclusion.title.toLocaleLowerCase('vi-VN')}”.`,
  };
}

// Explain the existing rubric; this layer must never alter its scores or infer
// events, personality, or a need to buy/change a phone number.
export function buildSimReading(result:SimAnalysis){
  const {birth,distribution,score,parity,neutral}=result;
  const count=(relation:SimRelation)=>distribution.find(group=>group.relation===relation)?.count??0;
  const favorable=count('supports')+count('same'),opposing=count('opposes');
  const summary=`Dãy số đạt ${score.total}/100 điểm, ở mức ${score.level.toLocaleLowerCase('vi-VN')} theo thang tham khảo của trang. Trong đó, ngũ hành đóng góp ${score.elementPoints}/90 điểm và cân bằng chẵn/lẻ đóng góp ${score.balancePoints}/10 điểm.`;
  const overview=[
    favorable>0?`Có ${favorable}/9 chữ số thuộc hành sinh cho mệnh ${birth.element} hoặc cùng hành với bản mệnh.`:`Không có chữ số thuộc hành sinh cho mệnh ${birth.element} hoặc cùng hành với bản mệnh.`,
    opposing>0?`Đồng thời, ${opposing}/9 chữ số thuộc hành khắc mệnh ${birth.element}; phần này nhận 0 điểm ngũ hành.`:`Dãy số không có chữ số thuộc hành khắc mệnh ${birth.element}.`,
    neutral>=5?`Riêng số 0 chiếm ${neutral}/9 chữ số. Vì phần lớn dãy được giữ trung tính, điểm tổng không có nghĩa là phần lớn chữ số hợp mệnh.`:'',
  ].filter(Boolean).join(' ');
  const relationReading:Record<SimRelation,(element:string)=>string>={
    supports:element=>`${element} sinh ${birth.element}, nên chiều tương sinh đi từ hành của chữ số đến bản mệnh. Đây là nhóm được ưu tiên cao nhất trong cách tính của trang, với ${SIM_SCORE_RULES.points.supports} điểm cho mỗi chữ số.`,
    same:element=>`${element} cùng hành với bản mệnh. Trang xếp nhóm này vào yếu tố tương đồng, được ${SIM_SCORE_RULES.points.same} điểm mỗi chữ số; không đồng nhất “cùng hành” với “sinh cho mệnh”.`,
    outgoing:element=>`${birth.element} sinh ${element}: chiều tương sinh đi từ bản mệnh sang hành của chữ số. Vì khác với chiều chữ số sinh cho mệnh, nhóm này nhận ${SIM_SCORE_RULES.points.outgoing} điểm mỗi chữ số.`,
    controlled:element=>`${birth.element} khắc ${element}: bản mệnh khắc hành của chữ số. Đây là chiều ngược với “chữ số khắc mệnh”, được trang quy ước ${SIM_SCORE_RULES.points.controlled} điểm mỗi chữ số.`,
    opposes:element=>`${element} khắc ${birth.element}: chiều tương khắc đi từ hành của chữ số đến bản mệnh. Nhóm này nhận ${SIM_SCORE_RULES.points.opposes} điểm mỗi chữ số, nên có nhiều chữ số thuộc nhóm này thì phần điểm ngũ hành sẽ thấp.`,
  };
  const groups=distribution.filter(group=>group.count>0).map(group=>{
    const frequencies=[...new Set(group.digits.map(d=>d.digit))].map(digit=>`số ${digit} (${group.digits.filter(d=>d.digit===digit).length} lần)`).join(', ');
    return {element:group.element,relation:group.relation,count:group.count,points:group.points,
      title:`Hành ${group.element} · ${group.count}/9 chữ số`,
      evidence:`Gồm ${frequencies}. ${group.count} chữ số × ${group.perDigit} điểm = ${group.points} điểm ngũ hành.`,
      explanation:relationReading[group.relation](group.element)};
  });
  const dominant=result.dominant.length===1
    ?`Nhận xét “${result.verdict.title.toLocaleLowerCase('vi-VN')}” dựa vào hành ${result.dominant[0].element}, xuất hiện nhiều nhất với ${result.dominant[0].count} chữ số. Điểm tổng vẫn tính cả các nhóm còn lại, nên nhận xét này không có nghĩa mọi chữ số đều mang cùng một quan hệ với bản mệnh.`
    :`Các hành ${result.dominant.map(group=>group.element).join(', ')} cùng có ${result.dominant[0].count} chữ số, nên không có một hành nổi trội duy nhất. Điểm ${score.total}/100 vẫn được tính từ từng chữ số và chẵn/lẻ; việc các hành ngang nhau không tự làm dãy số trở thành hợp hoặc khắc mệnh.`;
  const balance=score.difference===1
    ?`Phần được chấm có ${parity.even} chữ số chẵn và ${parity.odd} chữ số lẻ, chỉ chênh nhau một chữ số nên nhận đủ ${score.balancePoints}/10 điểm ở tiêu chí này.`
    :`Phần được chấm có ${parity.even} chữ số chẵn và ${parity.odd} chữ số lẻ, nghiêng về số ${parity.even>parity.odd?'chẵn':'lẻ'}. Chênh lệch là ${score.difference}, nên nhận ${score.balancePoints}/10 điểm, thấp hơn mức cân bằng nhất là ${SIM_SCORE_RULES.balanceMax-score.balancePoints} điểm.`;
  return {summary,overview,groups,dominant,
    birth:`Năm âm lịch ${birth.year} là năm ${birth.canChi}, có nạp âm ${birth.napAm}, thuộc hành ${birth.element}. Vì vậy, mọi quan hệ sinh–khắc trong kết quả đều được đối chiếu với mệnh ${birth.element}. Đây là mệnh theo nạp âm năm sinh; chỉ thông tin này chưa đủ để xác định bạn thiếu hành nào hoặc cần bổ sung hành nào.`,
    balance:`${balance} Tỷ lệ này tính trên 9 chữ số sau số 0 mở đầu. Tiêu chí này chỉ xét sự phân bố của dãy số, không xác định người sinh năm ${birth.year} cần số chẵn hay số lẻ.`,
    zero:neutral===0?'Số 0 duy nhất là tiền tố mở đầu. Cả 9 chữ số được chấm đều có ngũ hành.':`Trong 9 chữ số được chấm có ${neutral} chữ số 0, đóng góp ${neutral*SIM_SCORE_RULES.points.neutral} điểm ngũ hành. Trang không gán số 0 vào một hành nên phần này không được gọi là sinh hay khắc mệnh. ${neutral} số 0 vẫn được tính vào tổng chữ số và chẵn/lẻ.`,
    buttons:`Tổng các chữ số là ${result.total}; phần dư khi chia 10 là ${result.buttons}, nên kết quả ghi ${result.buttons} nút. Số nút không cộng vào điểm ${score.total}/100 và không làm thay đổi các quan hệ với mệnh ${birth.element}.`,
  };
}
