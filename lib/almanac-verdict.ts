import { ACTIVITY_RULES, SUPPORTED_ACTIVITIES, type ActivityId, type ActivityAssessment, type AssessmentStatus } from './almanac-activities';

/** Presentation only: keep all verdicts tied to the existing source assessments. */
export const VERDICT_STATUS: Record<AssessmentStatus,{label:string;symbol:string;description:string}> = {
  recommended:{label:'Tốt cho việc này',symbol:'✓',description:'Bảng nên/kiêng ghi thuận cho công việc này. Xem thêm lưu ý dân gian riêng nếu có.'},
  avoid:{label:'Nên tránh việc này',symbol:'×',description:'Có điều kiêng cho công việc này. Nên cân nhắc chọn ngày khác theo bảng tra.'},
  mixed:{label:'Cần cân nhắc',symbol:'!',description:'Có cả căn cứ thuận và kiêng, hoặc kết quả thay đổi trong ngày. Chưa thể coi là một ngày tốt trọn ngày cho việc này.'},
  unknown:{label:'Bình thường',symbol:'≈',description:'Nguồn chưa ghi riêng nên hay kiêng công việc này; trang hiển thị Bình thường để tham khảo.'},
};

/** Compact calendar labels, never a new score or a substitute for source data. */
export const CALENDAR_RATING:Record<AssessmentStatus,{label:string;short:string;symbol:string}>={
  recommended:{label:'Ngày tốt',short:'Tốt',symbol:'✓'},
  avoid:{label:'Ngày xấu',short:'Xấu',symbol:'×'},
  mixed:{label:'Ngày bình thường',short:'BT',symbol:'≈'},
  unknown:{label:'Ngày bình thường',short:'BT',symbol:'≈'},
};
export function calendarRating(status:AssessmentStatus,activity:ActivityId|'all'){
  const context=activity==='all'?`Tổng quan ${SUPPORTED_ACTIVITIES.length} công việc`:`Cho việc: ${ACTIVITY_RULES[activity].label}`;
  const description=status==='mixed'
    ? activity==='all'
      ? 'Bình thường ở đây nghĩa là tùy công việc. Chọn một việc để xem kết luận và căn cứ; nhãn này không có nghĩa mọi việc đều thuận.'
      : 'Bình thường ở đây là cần cân nhắc: có căn cứ thuận và kiêng, hoặc kết quả đổi trong ngày. Chưa thể xem là ngày tốt trọn ngày cho việc này.'
    :activity==='all'?summarizeStatusDescription(status):VERDICT_STATUS[status].description;
  return {...CALENDAR_RATING[status],status,context,description};
}
function summarizeStatusDescription(status:Exclude<AssessmentStatus,'mixed'>){
  if(status==='recommended')return 'Các công việc đang xét đều được bảng tra ghi thuận. Chọn việc cụ thể để đọc căn cứ.';
  if(status==='avoid')return 'Các công việc đang xét đều có điều kiêng trong bảng tra. Chọn việc cụ thể để đọc căn cứ.';
  return 'Nguồn chưa ghi riêng nên hay kiêng cho các công việc đang xét; trang hiển thị Bình thường để tham khảo.';
}
export function activityVerdict(activity:ActivityId,status:AssessmentStatus){
  const work=ACTIVITY_RULES[activity].label.toLowerCase();
  const title={recommended:`Ngày tốt cho ${work}`,avoid:`Ngày nên kiêng ${work}`,mixed:`Cần cân nhắc việc ${work}`,unknown:`Ngày bình thường cho ${work}`}[status];
  return {...VERDICT_STATUS[status],title,status};
}
export function summarizeDay(assessments:Record<ActivityId,ActivityAssessment>){
  const ids=SUPPORTED_ACTIVITIES;
  const groups=Object.fromEntries((Object.keys(VERDICT_STATUS) as AssessmentStatus[]).map(status=>[status,ids.filter(id=>assessments[id].status===status)])) as Record<AssessmentStatus,ActivityId[]>;
  const n=ids.length;
  let status:AssessmentStatus='mixed',title:string,description:string;
  if(groups.recommended.length===n){status='recommended';title='Ngày tốt cho các việc đang xét';description=`Cả ${n} công việc đều được bảng tra ghi thuận. Chọn việc cụ thể để xem căn cứ.`;}
  else if(groups.avoid.length===n){status='avoid';title='Ngày nên kiêng các việc đang xét';description=`Cả ${n} công việc đều có điều kiêng. Nên chọn ngày khác cho những việc được liệt kê bên dưới.`;}
  else if(groups.unknown.length===n){status='unknown';title='Ngày bình thường theo nguồn hiện tại';description=`Nguồn chưa ghi riêng nên hay kiêng cho ${n} công việc; trang hiển thị Bình thường để tham khảo.`;}
  else if(groups.recommended.length){title='Có việc tốt, cần chọn đúng việc';description='Ngày này có công việc được ghi thuận; các việc khác có thể cần kiêng, cân nhắc hoặc chưa đủ dữ liệu.';}
  else{title='Chưa có việc nào được đánh giá tốt';description='Các công việc đang xét có điều kiêng, căn cứ khác nhau hoặc chưa rõ. Chọn việc cụ thể để biết nên cân nhắc điều gì.';}
  return {status,title,description,groups};
}
