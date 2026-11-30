import {body,json,failure} from '@/lib/commerce/http';
import {sameOrigin,limit} from '@/lib/commerce/security';
import {clientKey} from '@/lib/customers/auth';
import {reportInput,submitAlmanacReport} from '@/lib/almanac-reports';
export const runtime='nodejs';
export async function POST(req:Request){
  try{sameOrigin(req);const input=reportInput(await body(req));
    limit(`almanac-report-minute:${clientKey(req)}`,5,60000);limit(`almanac-report-hour:${clientKey(req)}`,20,3600000);
    const result=submitAlmanacReport(input);return json(result,result.duplicate?200:201);
  }catch(e){return failure(e);}
}
