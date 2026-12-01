import {body,json,failure} from '@/lib/commerce/http';
import {sameOrigin,limit} from '@/lib/commerce/security';
import {clientKey} from '@/lib/customers/auth';
import {lunarOccurrences} from '@/lib/lunar-reminders';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(req:Request){try{sameOrigin(req);limit(`lunar-preview:${clientKey(req)}`,60,60000);const b=await body(req);return json(lunarOccurrences(b.rule,b.from,b.years));}catch(e){return failure(e);}}
