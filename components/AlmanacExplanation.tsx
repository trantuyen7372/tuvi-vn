import {type ActivityId, type ActivityAssessment, ASSESSMENT_LABELS} from '@/lib/almanac-activities';
import {explainActivity, type AlmanacExplanationContext} from '@/lib/almanac-explanation';
import {formatVietnamDateTime} from '@/lib/almanac-date';
import AlmanacCautions from './AlmanacCautions';
import './almanac-explanation.css';

export default function AlmanacExplanation({activity,assessment,canChiDay,context,compact=false}:{
  activity:ActivityId;assessment:ActivityAssessment;canChiDay:string;context?:AlmanacExplanationContext;compact?:boolean;
}) {
  const explanation=explainActivity(activity,assessment);
  return <div className={`day-reasoning${compact?' is-compact':''}`} data-activity={activity}>
    {!compact&&<h3>{explanation.title}</h3>}
    <p className="day-reasoning-summary">{explanation.summary}</p>
    {!compact&&assessment.periods.length>1&&<div className="day-verdict-periods"><h4>Kết quả theo từng khoảng giờ Việt Nam</h4>{assessment.periods.map(period=><p key={period.from} className={`is-${period.status}`}><b>{period.from}–{period.to}</b><span>{ASSESSMENT_LABELS[period.status]}</span></p>)}</div>}
    <details className="day-reasoning-evidence">
      <summary>Căn cứ và cách đánh giá</summary>
      <div className="day-reasoning-content">
        <p>Tra bảng theo Can Chi ngày <b>{canChiDay}</b> và tháng tiết khí của từng khoảng giờ dưới đây, theo giờ Việt Nam (UTC+7).</p>
        {explanation.periods.map(period=><section className="day-reasoning-period" key={period.from}>
          <h4>{period.from}–{period.to} · Tháng {period.month}</h4>
          <p className={`day-reasoning-status is-${period.status}`}>{ASSESSMENT_LABELS[period.status]}</p>
          <ul>{period.facts.map(fact=><li key={fact}>{fact}</li>)}</ul>
        </section>)}
        <p className="day-reasoning-source">Nguồn đối chiếu: bảng nên làm, kiêng làm của <a href="https://github.com/6tail/lunar-typescript" target="_blank" rel="noreferrer">lunar-typescript 1.8.6</a>. Bảng nguồn cung cấp các mục nên/kiêng, chưa giải thích đầy đủ quy tắc cổ thư đứng sau từng mục.</p>
        {compact&&<AlmanacCautions cautions={assessment.cautions}/>}
      </div>
    </details>
    {context&&<details className="day-reasoning-context">
      <summary>Đối chiếu hoàng đạo, trực và sao trong ngày</summary>
      <div className="day-reasoning-content">
        <p>Các yếu tố dưới đây giúp bạn đọc thêm về ngày đang xem. Kết luận cho công việc vẫn dựa trên bảng nên/kiêng ở trên; các sao không được cộng trừ thành điểm tốt/xấu.</p>
        <dl className="day-reasoning-factors">
          <div><dt>{context.isHoangDao?'Ngày hoàng đạo':'Ngày hắc đạo'} · {context.hoangDaoStar}</dt><dd>{context.isHoangDao?'Hoàng đạo là cách phân loại ngày theo lịch cổ truyền. Một ngày hoàng đạo vẫn có thể có việc nên tránh.':'Hắc đạo là cách phân loại ngày theo lịch cổ truyền. Không dùng nhãn này để kết luận mọi công việc đều xấu.'}</dd></div>
          <div><dt>Trực {context.truc.name}</dt><dd>{context.truc.meaning} Đây là ý nghĩa khái quát của trực, không thay thế mục tra cho từng công việc.</dd></div>
          <div><dt>Sao {context.sao28.name} · Nhị thập bát tú</dt><dd>Theo cách diễn giải truyền thống: {context.sao28.meaning} Đây là bảng tham khảo riêng, có thể khác với kết quả cho công việc đang chọn.</dd></div>
          <div><dt>Cát tinh</dt><dd>{context.goodStars.length?context.goodStars.join(', '):'Bảng tra không ghi cát tinh cho ngày này.'}</dd></div>
          <div><dt>Hung tinh</dt><dd>{context.badStars.length?context.badStars.join(', '):'Bảng tra không ghi hung tinh cho ngày này.'}</dd></div>
        </dl>
        <p className="day-reasoning-source">Trực và danh sách cát/hung tinh được tra theo tháng tiết khí tại 12:00 giờ Việt Nam. Chưa dùng các tên sao này để suy ra điều nên/kiêng cho từng việc.</p>
        {context.monthBoundary&&<p className="day-reasoning-boundary">Tháng tiết khí đổi từ {context.monthBoundary.before} sang {context.monthBoundary.after} lúc {formatVietnamDateTime(context.monthBoundary.at)}. Thông tin trực, cát tinh và hung tinh ở đây là mốc 12:00; hãy đọc các khoảng giờ trong phần căn cứ khi chọn thời điểm làm việc.</p>}
      </div>
    </details>}
    {!compact&&<p className="day-reasoning-limit">Kết quả chưa xét tuổi hoặc ngày giờ sinh của bạn. Đây là thông tin lịch cổ truyền để tham khảo, chưa có kiểm chứng khoa học về khả năng dự đoán kết quả công việc.</p>}
  </div>;
}
