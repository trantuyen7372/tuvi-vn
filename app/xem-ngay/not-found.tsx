import Link from 'next/link';
export default function DayNotFound() {
  return <main className="site-container almanac-page"><h1>Không tìm thấy ngày cần xem</h1><p>Vui lòng chọn ngày dương lịch hợp lệ trong khoảng 1900–2100.</p><p><Link href="/xem-ngay">Xem lịch hôm nay</Link></p></main>;
}
