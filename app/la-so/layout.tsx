import type { Metadata } from 'next';
import { DEFAULT_OG_IMAGE, SITE_NAME } from '@/lib/seo';

const title = 'Lá số Tử Vi Đẩu Số online miễn phí';
const description = 'Xem lá số Tử Vi 12 cung, 14 chính tinh, Tứ Hóa, đại hạn và vận hạn lưu niên theo ngày giờ sinh.';

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: SITE_NAME,
    title: `${title} | ${SITE_NAME}`,
    description,
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary',
    title: `${title} | ${SITE_NAME}`,
    description,
    images: [DEFAULT_OG_IMAGE.url],
  },
};
export default function Layout({children}:{children:React.ReactNode}){return children;}
