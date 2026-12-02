import Breadcrumbs from '@/components/Breadcrumbs';
import SimCompatibilityForm from '@/components/SimCompatibilityForm';
import {publicMetadata} from '@/lib/seo';
import {vietnamToday} from '@/lib/almanac-date';
import {vietnamLunar} from '@/lib/vietnamese-calendar';
import SimScoreGuide from '@/components/SimScoreGuide';
import SimMethodSources from '@/components/SimMethodSources';
import './sim.css';

export const dynamic='force-dynamic';
export const metadata=publicMetadata('/sim-hop-tuoi','Xem sim hợp tuổi – Chấm điểm và giải thích theo năm sinh',
  'Chấm điểm sim tham khảo trên thang 100 theo ngũ hành Hà Đồ và cân bằng chẵn/lẻ. Giải thích từng tiêu chí, nạp âm và số nút; không lưu số điện thoại.');
const FAQS=[
  ['Điểm sim 100 được tính ra sao?','Tổng điểm gồm ngũ hành với bản mệnh, tối đa 90 điểm, và cân bằng chẵn/lẻ, tối đa 10 điểm. Kết quả có bảng điểm từng nhóm chữ số và công thức để bạn kiểm tra. Đây là thang tham khảo riêng của website, không phải phần trăm hợp tuổi hay xác suất gặp may.'],
  ['Điểm số và kết luận có ý nghĩa gì?','Điểm thể hiện mức phù hợp theo phương pháp của website, kèm các yếu tố thuận lợi và cần lưu ý. Đây không phải mức độ chính xác hay phần trăm hợp tuổi được kiểm chứng. Các mức và công thức được công khai ở phần “Cách chấm thang 100 điểm”.'],
  ['Sinh gần Tết nên nhập năm nào?','Nếu nhập năm sinh âm lịch, hãy dùng đúng năm âm của bạn. Nếu chỉ biết ngày dương, chọn “Đổi từ ngày sinh dương lịch”; trang tính lịch Việt Nam UTC+7 để xác định năm âm. Người sinh trước Tết có thể thuộc năm âm trước đó.'],
  ['Vì sao kết quả khác trang xem sim khác?','Các trang có thể dùng Hà Đồ, Lạc Thư, số cuối, quẻ Dịch hoặc cách cộng điểm khác nhau. Trang này dùng một bảng Hà Đồ cố định, giữ số 0 trung tính và chấm 9 chữ số sau số 0 mở đầu theo nạp âm năm sinh. Hành xuất hiện nhiều nhất được nhận xét riêng, không thay cho điểm tổng.'],
  ['Trang có xét đủ Bát Tự, cung phi hoặc quẻ Dịch không?','Chưa. Công cụ chỉ đối chiếu với nạp âm năm sinh, không lập Bát Tự, xét dụng thần, cung phi hay quẻ Dịch. Giới tính và giờ sinh không tham gia phép đối chiếu này.'],
  ['Số điện thoại và ngày sinh có được lưu không?','Không. Phần tính chạy trong trình duyệt, không gửi dữ liệu biểu mẫu lên máy chủ, không thêm vào URL và không lưu vào tài khoản hoặc bộ nhớ thiết bị. Bạn có thể bấm “Xóa dữ liệu đã nhập” sau khi xem.'],
  ['Trang có xác minh số đang hoạt động không?','Không. Công cụ kiểm tra số di động Việt Nam theo định dạng và dữ liệu đầu số, không tra cứu thuê bao, nhà mạng hiện tại hoặc trạng thái hoạt động. Số có định dạng hợp lệ không đồng nghĩa đã có người sử dụng.'],
  ['SIM có yếu tố khắc mệnh thì có cần đổi không?','Kết quả chỉ mô tả quan hệ theo quy ước của công cụ, không chứng minh SIM ảnh hưởng đến tài lộc, sức khỏe hay công việc. Hãy ưu tiên nhu cầu liên lạc, độ dễ nhớ và chi phí thực tế khi chọn số.'],
];
export default function SimHopTuoi(){
  const today=vietnamToday(),currentLunarYear=vietnamLunar(today).year;
  return <main className="sim-page site-container">
    <Breadcrumbs items={[{name:'Trang chủ',path:'/'},{name:'Sim hợp tuổi',path:'/sim-hop-tuoi'}]}/>
    <header className="sim-hero"><div><p className="site-eyebrow">SỐ ĐIỆN THOẠI · NGŨ HÀNH · NĂM SINH</p><h1>Xem sim có hợp tuổi bạn không?</h1><p>Chấm 9 chữ số sau số 0 mở đầu theo nạp âm năm sinh. Điểm trên thang 100 được tính theo phương pháp riêng của website, có giải thích từng tiêu chí và kết luận để tham khảo.</p><span className="sim-hero-note">Hà Đồ · Nạp âm năm sinh · Công thức công khai</span></div><svg viewBox="0 0 100 130" width="100" height="130" fill="none" aria-hidden="true"><rect x="17" y="4" width="66" height="118" rx="13" stroke="currentColor" strokeWidth="2"/><path d="M37 12h26M43 112h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><circle cx="50" cy="60" r="23" stroke="currentColor" strokeWidth="1.5"/><path d="m50 39 6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2Z" stroke="currentColor" strokeWidth="1.5"/></svg></header>
    <SimCompatibilityForm today={today} currentLunarYear={currentLunarYear}/>
    <section className="sim-method" id="cach-tinh-sim" aria-labelledby="sim-method-title"><p className="site-eyebrow">HIỂU CÁCH ĐỐI CHIẾU</p><h2 id="sim-method-title">Công cụ tính như thế nào?</h2>
      <div className="sim-method-grid"><section><h3>1. Xác định mệnh năm sinh</h3><p>Tra nạp âm theo Can Chi của năm âm lịch. Khi nhập ngày dương, đổi sang lịch Việt Nam UTC+7 trước khi lấy năm âm; mốc đổi năm là Tết, không phải ngày 01/01 hoặc tiết Lập Xuân.</p></section><section><h3>2. Phân loại các chữ số</h3><p>Theo bảng Hà Đồ: 1, 6 thuộc Thủy; 2, 7 thuộc Hỏa; 3, 8 thuộc Mộc; 4, 9 thuộc Kim; 5 thuộc Thổ. Hà Đồ dùng số 10, không phải chữ số 0; công cụ để 0 trung tính, không tự đổi 0 thành 10.</p></section><section><h3>3. Giải thích quan hệ</h3><p>Đếm các chữ số đã phân loại. Nếu một hành xuất hiện nhiều nhất, đối chiếu hành đó với bản mệnh; nếu bằng nhau thì giữ các hành ngang nhau. Đây là quy ước mô tả của trang, không phải công thức cổ truyền xác định vận mệnh của SIM.</p></section></div>
      <SimScoreGuide/>
      <SimMethodSources/>
    </section>
    <section className="sim-faq" aria-labelledby="sim-faq-title"><h2 id="sim-faq-title">Câu hỏi khi xem sim hợp tuổi</h2>{FAQS.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
    <nav className="sim-related" aria-label="Công cụ liên quan"><a href="/hop-tuoi">Đối chiếu hai tuổi →</a><a href="/xem-ngay">Xem ngày theo công việc →</a><a href="/#lap-la-so">Lập lá số Tử Vi →</a></nav>
  </main>;
}
