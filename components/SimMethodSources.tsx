import {SIM_METHOD,SIM_METHOD_SOURCES} from '@/lib/sim-method';

export default function SimMethodSources(){
  return <details className="sim-source sim-method-sources"><summary>Nguồn tham khảo và cách website áp dụng</summary><div>
    <p><b>Phương pháp đang dùng: {SIM_METHOD.name}.</b> {SIM_METHOD.scope}</p>
    <p>Tương sinh: Mộc → Hỏa → Thổ → Kim → Thủy → Mộc. Tương khắc: Mộc → Thổ → Thủy → Hỏa → Kim → Mộc. Trang giữ riêng hai chiều: chữ số sinh cho mệnh khác với mệnh sinh cho chữ số; chữ số khắc mệnh khác với mệnh khắc chữ số.</p>
    <p><b>Quy ước riêng của website:</b> để số 0 trung tính; dùng số lần xuất hiện để mô tả hành nổi trội; chấm ngũ hành 90 điểm và chẵn/lẻ 10 điểm. Các nguồn truyền thống bên dưới không đưa ra cách chấm SIM này.</p>
    <ul>{SIM_METHOD_SOURCES.map(source=><li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a><p>{source.scope}</p></li>)}</ul>
    <p>Lớp chuyển lịch Việt Nam và bộ mẫu đối chiếu giúp kiểm tra phép tính. Việc tính đúng công thức không xác nhận dãy số làm thay đổi tài lộc, sức khỏe hay công việc. Xem thêm <a href="/doi-ngay-am-duong">đổi ngày âm dương</a> và <a href="/phuong-phap">phương pháp, nguồn nội dung</a>.</p>
  </div></details>;
}
