import {buildSimReading} from '@/lib/sim-reading';
import type {SimAnalysis} from '@/lib/sim-compatibility';

export default function SimReading({result}:{result:SimAnalysis}){
  const reading=buildSimReading(result);
  return <section className="sim-reading" aria-labelledby="sim-reading-title">
    <p className="site-eyebrow">HIỂU KẾT QUẢ CỦA BẠN</p>
    <h3 id="sim-reading-title">Vì sao dãy số này được {result.score.total}/100 điểm?</h3>
    <div className="sim-reading-overview"><p>{reading.summary}</p><p>{reading.overview}</p></div>
    <section className="sim-reading-birth"><h4>Mệnh dùng để đối chiếu</h4><p>{reading.birth}</p></section>
    <h4>Từng nhóm chữ số ảnh hưởng thế nào?</h4>
    <div className="sim-reading-groups">{reading.groups.map(group=><section className={`sim-reading-group is-${group.relation}`} key={group.element}>
      <h5>{group.title}</h5><p>{group.explanation}</p><p className="sim-reading-evidence">{group.evidence}</p>
    </section>)}</div>
    <p className="sim-reading-dominant">{reading.dominant}</p>
    <div className="sim-reading-details">
      <section><h4>Cân bằng chẵn/lẻ đóng góp bao nhiêu?</h4><p>{reading.balance}</p></section>
      <section><h4>Số 0 và số nút có vai trò gì?</h4><p>{reading.zero}</p><p>{reading.buttons}</p></section>
    </div>
    <p className="sim-reading-takeaway">Nếu thử một số khác, hãy giữ nguyên thông tin năm sinh để so sánh trên cùng bản mệnh. Đọc cả điểm ngũ hành và chẵn/lẻ: hai dãy có thể bằng tổng điểm nhưng khác các yếu tố sinh–khắc bên trong.</p>
  </section>;
}
