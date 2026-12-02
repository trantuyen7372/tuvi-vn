import {ACTIVITY_RULES, type ActivityId, type ActivityAssessment} from './almanac-activities';
import type {AlmanacDay} from './almanac';

export type ActivityAssessmentView = Pick<ActivityAssessment,'status'> & {
  periods:Omit<ActivityAssessment['periods'][number],'reasons'>[];
};
export function compactAssessments(assessments:Record<ActivityId,ActivityAssessment>):Record<ActivityId,ActivityAssessmentView> {
  return Object.fromEntries(Object.entries(assessments).map(([id,a])=>[id,{
    status:a.status,periods:a.periods.map(({reasons,...period})=>period),
  }])) as Record<ActivityId,ActivityAssessmentView>;
}

// Send only the translated context needed by the interactive explanation.
export type AlmanacExplanationContext = Pick<AlmanacDay,
  'canChiDay' | 'isHoangDao' | 'hoangDaoStar' | 'truc' | 'sao28' | 'goodStars' | 'badStars' | 'monthBoundary'>;
export function explanationContext(day:AlmanacDay):AlmanacExplanationContext {
  const {canChiDay,isHoangDao,hoangDaoStar,truc,sao28,goodStars,badStars,monthBoundary}=day;
  return {canChiDay,isHoangDao,hoangDaoStar,truc,sao28,goodStars,badStars,monthBoundary};
}

export function briefActivityReason(activity:ActivityId, assessment:ActivityAssessmentView) {
  const work=ACTIVITY_RULES[activity].label.toLocaleLowerCase('vi-VN');
  if(activity==='cauTai') return 'Lịch cổ truyền được dùng ở đây chưa có mục riêng cho cầu tài.';
  const periods=assessment.periods;
  if(periods.length>1 && periods.some(p=>p.status!==periods[0].status))
    return `Ngày đổi tiết lúc ${periods[1].from}. Kết quả cho việc ${work} khác nhau trước và sau thời điểm này.`;
  if(assessment.status==='unknown') return `Lịch cổ truyền chưa nêu rõ nên làm hay nên tránh ${work} trong ngày này.`;
  if(assessment.status==='recommended') return `Lịch cổ truyền ghi ${work} trong mục nên làm của ngày này.`;
  const specific=periods.some(p=>p.evidence.unfavorable.length>0);
  const restriction=specific?`lịch cũng ghi kiêng ${work}`:'có điều kiêng chung áp dụng cho việc này';
  if(assessment.status==='mixed') return `Mục nên làm có ghi ${work}, nhưng ${restriction}.`;
  if(specific) return `Lịch cổ truyền ghi ${work} trong mục nên tránh của ngày này.`;
  if(periods.some(p=>p.evidence.avoidStarting)) return 'Lịch cổ truyền khuyên tránh khởi sự các việc trong ngày này.';
  return `Lịch cổ truyền chỉ khuyên làm một số việc trong ngày này. Danh sách đó không có việc ${work}.`;
}

/** Explain existing source evidence; never infer a verdict from star counts or prose. */
export function explainActivity(activity:ActivityId, assessment:ActivityAssessmentView) {
  const work=ACTIVITY_RULES[activity].label.toLocaleLowerCase('vi-VN');
  const differentPeriods=new Set(assessment.periods.map(p=>p.status)).size>1;
  const hasSpecificTaboo=assessment.periods.some(p=>p.evidence.unfavorable.length>0);
  const avoidStarting=assessment.periods.some(p=>p.evidence.avoidStarting);
  const onlyListed=assessment.periods.some(p=>p.evidence.onlyListed);
  const restrictions=[
    ...(hasSpecificTaboo?[`ghi ${work} trong nhóm nên tránh`]:[]),
    ...(avoidStarting?['có điều kiêng khởi sự các việc']:[]),
    ...(onlyListed?['chỉ cho làm những việc đã liệt kê, không có công việc bạn chọn']:[]),
  ].join('; ');
  const title={recommended:`Vì sao ngày này tốt cho ${work}?`,avoid:`Vì sao nên tránh ${work} trong ngày này?`,
    mixed:`Vì sao cần cân nhắc việc ${work}?`,unknown:`Vì sao ngày này được ghi là bình thường?`}[assessment.status];
  let summary:string;
  if(activity==='cauTai') summary='Nguồn lịch hiện chưa có mục tra riêng cho cầu tài. Thu nạp tài và khai trương là những việc khác, nên không dùng kết quả của chúng để kết luận thay.';
  else if(differentPeriods) summary='Ngày này có thời điểm đổi tháng tiết khí. Khi tra bảng lịch trước và sau thời điểm đó, kết quả cho công việc bạn chọn khác nhau, nên cần xem riêng từng khoảng giờ.';
  else if(assessment.status==='recommended') summary=`Bảng lịch ghi ${work} trong nhóm nên làm, không có mục kiêng trái ngược hoặc điều kiêng chung đang áp dụng${assessment.periods.length>1?' ở cả hai khoảng giờ':''}. Đây là căn cứ để xếp ngày này vào nhóm tốt cho việc bạn chọn.`;
  else if(assessment.status==='avoid') summary=`Bảng lịch ${restrictions}, trong khi không ghi ${work} trong nhóm nên làm. Vì vậy, bạn nên cân nhắc một ngày khác.`;
  else if(assessment.status==='mixed') summary=`Bảng lịch ghi ${work} trong nhóm nên làm nhưng đồng thời ${restrictions}. Trang giữ lại cả hai căn cứ để bạn cân nhắc trước khi chọn ngày.`;
  else summary=`Bảng lịch không ghi rõ nên làm hay nên tránh ${work}, cũng không có điều kiêng chung đang áp dụng. Vì vậy, ngày được ghi là “Bình thường”; chưa có đủ căn cứ để gọi đây là ngày tốt cho việc này.`;

  const periods=assessment.periods.map(period=>{
    const e=period.evidence, facts:string[]=[];
    if(activity==='cauTai') facts.push('Chưa có mục tra riêng cho cầu tài trong bảng nguồn.');
    else {
      if(e.favorable.length) facts.push(`Mục nên làm có ghi: ${e.favorable.join(', ')}.`);
      if(e.unfavorable.length) facts.push(`Mục nên tránh có ghi: ${e.unfavorable.join(', ')}.`);
      if(e.avoidStarting) facts.push('Bảng lịch có điều kiêng khởi sự các việc. Điều này được giữ lại khi đánh giá công việc bạn chọn.');
      if(e.onlyListed) facts.push('Bảng lịch chỉ cho làm những việc đã nêu trong mục nên làm. Công việc bạn chọn không nằm trong danh sách đó.');
      if(period.status==='recommended') facts.push('Không có mục kiêng cho việc này hoặc điều kiêng chung trái ngược trong cùng khoảng giờ.');
      if(period.status==='unknown') facts.push('Không có mục nên làm, mục nên tránh hay điều kiêng chung áp dụng cho việc này.');
    }
    return {...period,facts};
  });
  return {title,summary,periods};
}
