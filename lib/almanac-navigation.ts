import { ACTIVITY_RULES, type ActivityId } from './almanac-activities';

export type ActivityFilter = ActivityId | 'all';
export function parseActivity(value: unknown): ActivityFilter {
  return typeof value === 'string' && Object.hasOwn(ACTIVITY_RULES,value) ? value as ActivityId : 'all';
}
export function almanacHref(date: string | null, activity: ActivityFilter = 'all', hash = '') {
  return `/xem-ngay${date ? `/${date}` : ''}${activity === 'all' ? '' : `?viec=${activity}`}${hash ? `#${hash}` : ''}`;
}
