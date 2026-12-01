import { ACTIVITY_RULES, SUPPORTED_ACTIVITIES, type ActivityId, type ActivityAssessment, type AssessmentStatus } from './almanac-activities';

/** Presentation only: keep all verdicts tied to the existing source assessments. */
export const VERDICT_STATUS: Record<AssessmentStatus,{label:string;symbol:string;description:string}> = {
  recommended:{label:'Nên làm',symbol:'✓',description:'Theo lịch cổ truyền, đây là ngày thuận lợi cho công việc bạn chọn.'},
  avoid:{label:'Nên tránh',symbol:'×',description:'Theo lịch cổ truyền, bạn nên chọn ngày khác cho công việc này.'},
  mixed:{label:'Cần cân nhắc',symbol:'!',description:'Có điểm thuận lợi nhưng cũng có điều cần tránh, hoặc kết quả thay đổi theo giờ. Bạn nên xem kỹ phần giải thích trước khi quyết định.'},
  unknown:{label:'Bình thường',symbol:'≈',description:'Lịch tham khảo chưa nêu rõ việc này nên làm hay nên tránh trong ngày.'},
};

/** Compact calendar labels, never a new score or a substitute for source data. */
export const CALENDAR_RATING:Record<AssessmentStatus,{label:string;short:string;symbol:string}>={
  recommended:{label:'Ngày tốt',short:'Tốt',symbol:'✓'},
  avoid:{label:'Ngày xấu',short:'Xấu',symbol:'×'},
  mixed:{label:'Ngày bình thường',short:'BT',symbol:'≈'},
  unknown:{label:'Ngày bình thường',short:'BT',symbol:'≈'},
};
function workDescription(activity:ActivityId,status:AssessmentStatus){
  const actions:Partial<Record<ActivityId,string>>={cuoiHoi:'tổ chức lễ cưới',nhapTrach:'làm lễ nhập trạch',damHoi:'làm lễ dạm hỏi',dinhUoc:'làm lễ đính ước',napTai:'thu nạp tài'};
  const work=actions[activity]||ACTIVITY_RULES[activity].label.toLocaleLowerCase('vi-VN');
  if(status==='recommended')return `Theo lịch cổ truyền, đây là ngày thuận lợi để ${work}.`;
  if(status==='avoid')return `Theo lịch cổ truyền, bạn nên chọn ngày khác để ${work}.`;
  if(status==='unknown')return `Lịch tham khảo chưa nêu rõ ngày này có phù hợp để ${work} hay không.`;
  return VERDICT_STATUS.mixed.description;
}
export function calendarRating(status:AssessmentStatus,activity:ActivityId|'all'){
  const context=activity==='all'?`Tổng quan ${SUPPORTED_ACTIVITIES.length} công việc`:`Cho việc: ${ACTIVITY_RULES[activity].label}`;
  const description=activity==='all'?summarizeStatusDescription(status):workDescription(activity,status);
  return {...CALENDAR_RATING[status],status,context,description};
}
function summarizeStatusDescription(status:AssessmentStatus){
  if(status==='recommended')return 'Theo lịch cổ truyền, các công việc trong danh sách đều thuận lợi. Chọn một việc để xem chi tiết.';
  if(status==='avoid')return 'Theo lịch cổ truyền, bạn nên chọn ngày khác cho các công việc trong danh sách. Chọn từng việc để xem lý do.';
  if(status==='mixed')return 'Mức độ phù hợp tùy công việc. Cùng một ngày có thể tốt cho việc này nhưng cần tránh việc khác; hãy chọn việc bạn định làm để xem chi tiết.';
  return 'Lịch tham khảo chưa nêu rõ những công việc này nên làm hay nên tránh trong ngày. Bạn có thể xem thêm từng việc để biết chi tiết.';
}
export function activityVerdict(activity:ActivityId,status:AssessmentStatus){
  const work=ACTIVITY_RULES[activity].label.toLocaleLowerCase('vi-VN');
  const title={recommended:`Ngày tốt cho ${work}`,avoid:`Ngày nên tránh ${work}`,mixed:`Cần cân nhắc khi ${work}`,unknown:`Ngày bình thường cho ${work}`}[status];
  return {...VERDICT_STATUS[status],title,status,description:workDescription(activity,status)};
}
export function summarizeDay(assessments:Record<ActivityId,Pick<ActivityAssessment,'status'>>){
  const ids=SUPPORTED_ACTIVITIES;
  const groups=Object.fromEntries((Object.keys(VERDICT_STATUS) as AssessmentStatus[]).map(status=>[status,ids.filter(id=>assessments[id].status===status)])) as Record<AssessmentStatus,ActivityId[]>;
  const n=ids.length;
  let status:AssessmentStatus='mixed',title:string,description:string;
  if(groups.recommended.length===n){status='recommended';title='Ngày thuận lợi cho các việc trong danh sách';description=summarizeStatusDescription(status);}
  else if(groups.avoid.length===n){status='avoid';title='Nên chọn ngày khác cho các việc này';description=summarizeStatusDescription(status);}
  else if(groups.unknown.length===n){status='unknown';title='Ngày bình thường';description=summarizeStatusDescription(status);}
  else if(groups.recommended.length){title='Mức độ phù hợp tùy công việc';description='Có việc thuận lợi, có việc cần tránh hoặc chưa rõ. Chọn việc bạn định làm để xem chi tiết.';}
  else{title='Chưa có công việc nào được đánh giá tốt';description='Các công việc trong danh sách có thể cần tránh, cần cân nhắc hoặc chưa rõ mức độ phù hợp. Chọn từng việc để xem lý do.';}
  return {status,title,description,groups};
}
