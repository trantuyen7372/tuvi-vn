import {SIM_SCORE_RULES,SIM_METHOD,simBandRange} from '@/lib/sim-method';
import type {SimAnalysis} from '@/lib/sim-compatibility';

export default function SimScoreGuide({result}:{result?:SimAnalysis}){
  return <details className={result?'sim-score-method':'sim-source sim-score-guide'}>
    <summary>{result?'Xem công thức chấm điểm':'Cách chấm thang 100 điểm'}</summary><div>
      <p><b>{SIM_METHOD.scoreLabel}:</b> dùng để so sánh các dãy số trên cùng một bản mệnh. Trọng số và mức đánh giá do trang quy ước, chưa được kiểm chứng về khả năng dự đoán may rủi.</p>
      <p><b>Ngũ hành, tối đa {SIM_SCORE_RULES.elementMax} điểm:</b> chấm 9 chữ số sau số 0 mở đầu. Mỗi vị trí được tối đa 10 điểm theo quan hệ với mệnh năm sinh.</p>
      <p>Ngũ hành được ưu tiên vì cùng một dãy số có thể tương sinh với mệnh này và tương khắc với mệnh khác. Chẵn/lẻ chỉ mô tả bản thân dãy số nên đóng góp tối đa 10 điểm.</p>
      <ul>{(Object.keys(SIM_SCORE_RULES.points) as (keyof typeof SIM_SCORE_RULES.points)[]).map(key=><li key={key}>{SIM_SCORE_RULES.labels[key]}: {SIM_SCORE_RULES.points[key]} điểm mỗi chữ số.</li>)}</ul>
      {result&&<ul className="sim-score-calculation">{result.score.rows.filter(row=>row.count>0).map(row=><li key={row.relation}>{row.label}: {row.count} × {row.perDigit} = <b>{row.points} điểm</b>.</li>)}</ul>}
      <p><b>Chẵn/lẻ, tối đa {SIM_SCORE_RULES.balanceMax} điểm:</b> đếm số chẵn và số lẻ trong 9 vị trí được chấm rồi tra bảng dưới đây.</p>
      <ul>{SIM_SCORE_RULES.balanceByMinorityCount.map((points,count)=><li key={count}>{count} chẵn và {9-count} lẻ (hoặc ngược lại) được {points} điểm.</li>)}</ul>
      {result&&<><p>Phần được chấm có {result.parity.even} chẵn, {result.parity.odd} lẻ, chênh {result.score.difference}, nên được {result.score.balancePoints} điểm cân bằng.</p><p className="sim-score-total">Tổng: {result.score.elementPoints} + {result.score.balancePoints} = {result.score.total}/100 điểm.</p></>}
      <ul className="sim-score-bands">{SIM_SCORE_RULES.bands.map((band,index)=><li key={band.min}>{simBandRange(index)} điểm: {band.title.toLocaleLowerCase('vi-VN')}.</li>)}</ul>
      <p>Số nút được trình bày riêng, không cộng điểm. Số 0 sau vị trí mở đầu nhận {SIM_SCORE_RULES.points.neutral} điểm ngũ hành và được đếm là số chẵn. Đây là thang tham khảo của website, không phải phần trăm hợp tuổi hay tiêu chuẩn phong thủy thống nhất.</p>
    </div>
  </details>;
}
