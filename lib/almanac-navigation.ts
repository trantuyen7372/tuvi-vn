import type { ActivityId } from './almanac-activities';

export type ActivityFilter = ActivityId | 'all';
const FILTERS = ['khaiTruong','cuoiHoi','xuatHanh','dongTho','nhapTrach','giaoDich','cauTai'];
export function parseActivity(value: unknown): ActivityFilter {
  return typeof value === 'string' && FILTERS.includes(value) ? value as ActivityId : 'all';
}
export function almanacHref(date: string | null, activity: ActivityFilter = 'all', hash = '') {
  return `/xem-ngay${date ? `/${date}` : ''}${activity === 'all' ? '' : `?viec=${activity}`}${hash ? `#${hash}` : ''}`;
}
