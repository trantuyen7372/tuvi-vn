import type { MetadataRoute } from 'next';
import {WORK_PAGES} from '@/lib/almanac-work-pages';
import { STARS } from '@/lib/stars';
import { BOOKS } from '@/lib/classics';
import {SITE_ORIGIN} from '@/lib/seo';
import {GUIDES} from '@/lib/guides';
import { vietnamToday, shiftDate, isAlmanacDate } from '@/lib/almanac-date';

const BASE = SITE_ORIGIN;
export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  // Do not invent lastmod from the request time. Add it only when a page has
  // a maintained date for its last significant content update.
  const today = vietnamToday();
  return [
    { url: `${BASE}/`, changeFrequency: 'daily', priority: 1.0 },
    { url: `${BASE}/xem-ngay`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE}/xem-ngay/nhac-lich-am`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE}/doi-ngay-am-duong`, changeFrequency: 'monthly', priority: 0.7 },
    ...WORK_PAGES.map(work=>({url:`${BASE}/xem-ngay/${work.slug}`,changeFrequency:'monthly' as const,priority:0.8})),
    ...Array.from({length:15}, (_,i) => shiftDate(today, i - 7)).filter(isAlmanacDate).map(date => ({
      url: `${BASE}/xem-ngay/${date}`, changeFrequency: 'monthly' as const, priority: 0.6,
    })),
    { url: `${BASE}/xin-xam`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE}/hop-tuoi`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE}/sim-hop-tuoi`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE}/bai-luan-mau`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${BASE}/co-thu`, changeFrequency: 'weekly', priority: 0.85 },
    ...BOOKS.map((b) => ({ url: `${BASE}/co-thu/${b.slug}`, changeFrequency: 'monthly' as const, priority: 0.8 })),
    { url: `${BASE}/sao`, changeFrequency: 'weekly', priority: 0.85 },
    ...STARS.map((s) => ({ url: `${BASE}/sao/${s.slug}`, changeFrequency: 'monthly' as const, priority: 0.75 })),
    { url: `${BASE}/huong-dan`, changeFrequency: 'weekly', priority: 0.85 },
    ...GUIDES.map(guide => ({url: `${BASE}/huong-dan/${guide.slug}`, changeFrequency: 'monthly' as const, priority: 0.8 })),
    { url: `${BASE}/phuong-phap`, changeFrequency: 'monthly', priority: 0.6 },
    ...['dieu-khoan','bao-mat','hoan-tien','gioi-thieu'].map(slug=>({url:`${BASE}/chinh-sach/${slug}`, changeFrequency: 'yearly' as const, priority: 0.4 })),
  ];
}
