import { ACTIVITY_RULES, SUPPORTED_ACTIVITIES, type ActivityId, type ActivityAssessment, type AssessmentStatus } from './almanac-activities';

/** Presentation only: keep all verdicts tied to the existing source assessments. */
export const VERDICT_STATUS: Record<AssessmentStatus,{label:string;symbol:string;description:string}> = {
  recommended:{label:'Tốt cho việc này',symbol:'✓',description:'Bảng nên/kiêng ghi thuận cho công việc này. Xem thêm lưu ý dân gian riêng nếu có.'},
  avoid:{label:'Nên tránh việc này',symbol:'×',description:'Có điều kiêng cho công việc này. Nên cân nhắc chọn ngày khác theo bảng tra.'},
  mixed:{label:'Cần cân nhắc',symbol:'!',description:'Có cả căn cứ thuận và kiêng, hoặc kết quả thay đổi trong ngày. Chưa thể coi là một ngày tốt trọn ngày cho việc này.'},
  unknown:{label:'Chưa rõ tốt xấu',symbol:'?',description:'Nguồn chưa ghi rõ nên hay kiêng công việc này. Chưa đủ căn cứ để gọi là ngày tốt hoặc ngày xấu.'},
};
export function activityVerdict(activity:ActivityId,status:AssessmentStatus){
  const work=ACTIVITY_RULES[activity].label.toLowerCase();
  const title={recommended:`Ngày tốt cho ${work}`,avoid:`Ngày nên kiêng ${work}`,mixed:`Cần cân nhắc việc ${work}`,unknown:`Chưa rõ tốt xấu cho ${work}`}[status];
  return {...VERDICT_STATUS[status],title,status};
}
export function summarizeDay(assessments:Record<ActivityId,ActivityAssessment>){
  const ids=SUPPORTED_ACTIVITIES;
  const groups=Object.fromEntries((Object.keys(VERDICT_STATUS) as AssessmentStatus[]).map(status=>[status,ids.filter(id=>assessments[id].status===status)])) as Record<AssessmentStatus,ActivityId[]>;
  const n=ids.length;
  let status:AssessmentStatus='mixed',title:string,description:string;
  if(groups.recommended.length===n){status='recommended';title='Ngày tốt cho các việc đang xét';description=`Cả ${n} công việc đều được bảng tra ghi thuận. Chọn việc cụ thể để xem căn cứ.`;}
  else if(groups.avoid.length===n){status='avoid';title='Ngày nên kiêng các việc đang xét';description=`Cả ${n} công việc đều có điều kiêng. Nên chọn ngày khác cho những việc được liệt kê bên dưới.`;}
  else if(groups.unknown.length===n){status='unknown';title='Chưa rõ ngày tốt hay xấu';description=`Chưa có đủ dữ liệu cho ${n} công việc. Không nên suy ra tốt xấu chỉ từ hoàng đạo hoặc số sao.`;}
  else if(groups.recommended.length){title='Có việc tốt, cần chọn đúng việc';description='Ngày này có công việc được ghi thuận; các việc khác có thể cần kiêng, cân nhắc hoặc chưa đủ dữ liệu.';}
  else{title='Chưa có việc nào được đánh giá tốt';description='Các công việc đang xét có điều kiêng, căn cứ khác nhau hoặc chưa rõ. Chọn việc cụ thể để biết nên cân nhắc điều gì.';}
  return {status,title,description,groups};
}
