import {admin,sameOrigin,limit} from '@/lib/commerce/security';
import {body,json,failure} from '@/lib/commerce/http';
import {almanacReport,safelyMeasure} from '@/lib/funnel';
import {adminAlmanacFilters,listAlmanacReports,updateAlmanacReport,RETENTION_DAYS} from '@/lib/almanac-reports';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:Request){
  try{admin(req);}catch{return json({error:'Cần đăng nhập quản trị.'},401);}
  try{const filters=adminAlmanacFilters(req);let analytics:ReturnType<typeof almanacReport>|null=null;
    safelyMeasure(()=>{analytics=almanacReport(filters.start,filters.end);});
    return json({analytics,reports:listAlmanacReports(filters),retentionDays:RETENTION_DAYS});
  }catch(e){return failure(e);}
}
export async function PATCH(req:Request){
  try{admin(req);}catch{return json({error:'Cần đăng nhập quản trị.'},401);}
  try{sameOrigin(req);limit('admin-almanac-update',120,3600000);return json(updateAlmanacReport(await body(req)));}catch(e){return failure(e);}
}
