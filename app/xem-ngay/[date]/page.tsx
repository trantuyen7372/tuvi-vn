import { notFound } from 'next/navigation';
import AlmanacPage, { almanacMetadata } from '@/components/AlmanacPage';
import { isAlmanacDate } from '@/lib/almanac';

type Props = { params: Promise<{ date: string }> };
// Refresh the "today" marker for each request, including historic date pages.
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Props) {
  const { date } = await params;
  if (!isAlmanacDate(date)) notFound();
  return almanacMetadata(date);
}
export default async function XemNgayDatePage({ params }: Props) {
  const { date } = await params;
  if (!isAlmanacDate(date)) notFound();
  return <AlmanacPage date={date} />;
}
