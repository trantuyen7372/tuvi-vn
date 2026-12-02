export const dynamic='force-dynamic';
import CustomerAuth from '@/components/CustomerAuth';
export const metadata={
  title:'Đăng nhập tài khoản',
  description:'Đăng nhập tài khoản Xem Tử Vi Online để mở lại lịch sử lá số, bài luận đã lưu và ngày đã chọn.',
  robots:{index:false,follow:false},
};
export default function Page(){return <CustomerAuth mode="login"/>;}
