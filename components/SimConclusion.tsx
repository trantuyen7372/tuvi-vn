import {buildSimConclusion} from '@/lib/sim-reading';
import type {SimAnalysis} from '@/lib/sim-compatibility';

export default function SimConclusion({result}:{result:SimAnalysis}){
  const conclusion=buildSimConclusion(result);
  return <section className={`sim-conclusion is-${conclusion.tone}`} aria-labelledby="sim-conclusion-title">
    <p className="site-eyebrow">KẾT LUẬN THAM KHẢO</p>
    <div className="sim-conclusion-heading"><h3 id="sim-conclusion-title">{conclusion.title}</h3><strong>{result.score.total}<span>/100 điểm</span></strong></div>
    <p className="sim-conclusion-summary">{conclusion.summary}</p>
    <div className="sim-conclusion-reasons">
      {conclusion.positives.length>0&&<div><h4>Điểm thuận lợi</h4><ul>{conclusion.positives.map(text=><li key={text}>{text}</li>)}</ul></div>}
      {conclusion.cautions.length>0&&<div><h4>Điểm cần lưu ý</h4><ul>{conclusion.cautions.map(text=><li key={text}>{text}</li>)}</ul></div>}
    </div>
    <p className="sim-conclusion-note">Kết luận tổng hợp ngũ hành (tối đa 90 điểm) và chẵn/lẻ (tối đa 10 điểm). Nhận xét về hành nổi trội và số nút là thông tin riêng; không thay thế điểm tổng.</p>
  </section>;
}
