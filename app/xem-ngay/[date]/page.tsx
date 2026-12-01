import { notFound } from 'next/navigation';
import AlmanacPage, { almanacMetadata } from '@/components/AlmanacPage';
import { isAlmanacDate } from '@/lib/almanac';

import {parseActivity} from '@/lib/almanac-navigation';
type Props = { params: Promise<{ date: string }>;searchParams:Promise<Record<string,string|string[]|undefined>> };
// Refresh the "today" marker for each request, including historic date pages.
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Props) {
  const { date } = await params;
  if (!isAlmanacDate(date)) notFound();
  return almanacMetadata(date);
}
export default async function XemNgayDatePage({ params,searchParams }: Props) {
  const { date } = await params;
  if (!isAlmanacDate(date)) notFound();
  const {viec}=await searchParams;
  return <AlmanacPage date={date} activity={parseActivity(Array.isArray(viec)?viec[0]:viec)} />;
}
