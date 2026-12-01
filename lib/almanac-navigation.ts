import { ACTIVITY_RULES, type ActivityId } from './almanac-activities';

export type ActivityFilter = ActivityId | 'all';
export const DEFAULT_ACTIVITY:ActivityId='xuatHanh';
export function parseActivity(value: unknown): ActivityFilter {
  if(value===undefined||value===null||value==='')return DEFAULT_ACTIVITY;
  if(value==='all')return 'all';
  return typeof value === 'string' && Object.hasOwn(ACTIVITY_RULES,value) ? value as ActivityId : 'all';
}
export function almanacHref(date: string | null, activity: ActivityFilter = DEFAULT_ACTIVITY, hash = '') {
  return `/xem-ngay${date ? `/${date}` : ''}?viec=${activity}${hash ? `#${hash}` : ''}`;
}
