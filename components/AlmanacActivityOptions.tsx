import {ACTIVITY_GROUPS, ACTIVITY_RULES} from '@/lib/almanac-activities';

/** Shared by both forms: exact same names, grouping and supported activities. */
export default function AlmanacActivityOptions({value}:{value:string}){
  return <>{ACTIVITY_GROUPS.map(group=><optgroup key={group.label} label={group.label}>
    {group.ids.map(id=><option key={id} value={id}>{ACTIVITY_RULES[id].label}</option>)}
  </optgroup>)}{value==='cauTai'&&<option value="cauTai">Cầu tài — chưa có bảng ngày riêng</option>}</>;
}
