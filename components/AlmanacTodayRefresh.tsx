'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { vietnamToday } from '@/lib/almanac-date';

export default function AlmanacTodayRefresh({ today }: { today: string }) {
  const router = useRouter();
  useEffect(() => {
    const check = () => { if (vietnamToday() !== today) router.refresh(); };
    check(); const timer = setInterval(check, 30000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, [today, router]);
  return null;
}
