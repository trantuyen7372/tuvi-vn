import Link from 'next/link';
import {WORK_PAGES} from '@/lib/almanac-work-pages';
export default function WorkPageLinks({current}:{current?:string}){return <nav className="work-page-links" aria-label="Xem ngày theo công việc">{WORK_PAGES.map(work=><Link prefetch={false} key={work.slug} href={`/xem-ngay/${work.slug}`} aria-current={current===work.slug?'page':undefined}>{work.name}</Link>)}<Link prefetch={false} href="/doi-ngay-am-duong">Đổi âm / dương ↗</Link></nav>;}
