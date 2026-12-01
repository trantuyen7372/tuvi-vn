import AlmanacPage, { almanacMetadata } from '@/components/AlmanacPage';
import { vietnamToday, isAlmanacDate } from '@/lib/almanac';
import { notFound, redirect } from 'next/navigation';
import { dateFromVietnamFields } from '@/lib/almanac-date';
import { almanacHref, parseActivity } from '@/lib/almanac-navigation';

export const dynamic = 'force-dynamic';
export function generateMetadata() { return almanacMetadata(vietnamToday(), true); }
export default async function XemNgayPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { date, ngay, thang, nam, viec } = await searchParams;
  const activity = parseActivity(Array.isArray(viec)?viec[0]:viec);
  if (date !== undefined) {
    if (typeof date !== 'string' || !isAlmanacDate(date)) notFound();
    redirect(almanacHref(date,activity));
  }
  if (ngay !== undefined || thang !== undefined || nam !== undefined) {
    if (typeof ngay !== 'string' || typeof thang !== 'string' || typeof nam !== 'string') notFound();
    const selected = dateFromVietnamFields(ngay, thang, nam);
    if (!selected) notFound();
    redirect(almanacHref(selected,activity));
  }
  return <AlmanacPage date={vietnamToday()} activity={activity} isToday />;
}
