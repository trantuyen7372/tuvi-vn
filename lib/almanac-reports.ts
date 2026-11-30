import {all,get,run,transaction} from './commerce/db';
import {hash} from './commerce/security';
import {AccessError} from './customers/order-access';
import {getAlmanacDay} from './almanac';
import {ACTIVITY_RULES} from './almanac-activities';
import {isAlmanacDate,vietnamToday,shiftDate} from './almanac-date';
import {parseRangeDate} from './almanac-ranges';
import {REPORT_CATEGORIES,REPORT_STATUSES,type ReportStatus,type AlmanacIssue} from './almanac-feedback';
const RETENTION_DAYS=180,PAGE_SIZE=20;
const columns='id,date,activity,shown_version,rule_version,category,message,source_url,snapshot,status,review_note,revision,created,updated';
export function pruneAlmanacReports(now=Date.now()){run('DELETE FROM almanac_reports WHERE created<?',now-RETENTION_DAYS*86400000);}
function text(value:unknown,min:number,max:number,label:string){
  if(typeof value!=='string'||value.trim().length<min||value.trim().length>max)throw Error(`${label} cần từ ${min} đến ${max} ký tự.`);
  return value.trim();
}
export function reportInput(input:Record<string,unknown>){
  if(!input||Array.isArray(input)||Object.keys(input).some(key=>!['submissionId','date','activity','version','category','message','sourceUrl','website'].includes(key)))throw Error('Dữ liệu phản hồi không hợp lệ.');
  const {submissionId,date,activity,version,category}=input;
  if(typeof submissionId!=='string'||! /^[a-f0-9]{24}$/.test(submissionId))throw Error('Mã gửi phản hồi không hợp lệ.');
  if(typeof date!=='string'||!isAlmanacDate(date))throw Error('Ngày phản hồi không hợp lệ.');
  if(typeof activity!=='string'||(activity!=='all'&&!Object.hasOwn(ACTIVITY_RULES,activity)))throw Error('Công việc phản hồi không hợp lệ.');
  if(typeof version!=='string'||! /^[a-zA-Z0-9._-]{1,80}$/.test(version))throw Error('Phiên bản quy tắc không hợp lệ.');
  if(typeof category!=='string'||!Object.hasOwn(REPORT_CATEGORIES,category))throw Error('Chọn nhóm thông tin cần kiểm tra.');
  if(input.website!==undefined&&input.website!=='')throw Error('Không thể nhận phản hồi này.');
  const message=text(input.message,20,1500,'Mô tả');
  const sourceUrl=input.sourceUrl===undefined?'':text(input.sourceUrl,0,500,'Liên kết nguồn');
  if(sourceUrl){let url:URL;try{url=new URL(sourceUrl);}catch{throw Error('Liên kết nguồn không hợp lệ.');}
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error('Nguồn phải là liên kết HTTP(S), không chứa thông tin đăng nhập.');}
  return {submissionId,date,activity,version,category,message,sourceUrl};
}
export function submitAlmanacReport(input:ReturnType<typeof reportInput>){
  pruneAlmanacReports();
  const fingerprint=hash(JSON.stringify({...input,submissionId:undefined}));
  const existing=get<{submission_hash:string}>('SELECT submission_hash FROM almanac_reports WHERE id=?',input.submissionId);
  if(existing){if(existing.submission_hash!==fingerprint)throw new AccessError('Mã gửi đã dùng cho phản hồi khác. Vui lòng tải lại trang.',409);return {id:input.submissionId,duplicate:true};}
  const day=getAlmanacDay(input.date),now=Date.now();
  const assessments=input.activity==='all'?day.assessments:{[input.activity]:day.assessments[input.activity as keyof typeof day.assessments]};
  const snapshot={lunar:day.lunarFullText,canChi:day.canChiDay,assessments,boundary:day.monthBoundary};
  // Ignore concurrent identical retries; a conflicting payload is rejected below.
  const inserted=run('INSERT OR IGNORE INTO almanac_reports(id,submission_hash,date,activity,shown_version,rule_version,category,message,source_url,snapshot,created,updated) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',input.submissionId,fingerprint,input.date,input.activity,input.version,day.assessmentVersion,input.category,input.message,input.sourceUrl,JSON.stringify(snapshot),now,now);
  const stored=get<{submission_hash:string}>('SELECT submission_hash FROM almanac_reports WHERE id=?',input.submissionId)!;
  if(stored.submission_hash!==fingerprint)throw new AccessError('Mã gửi đã dùng cho phản hồi khác.',409);
  return {id:input.submissionId,duplicate:Number(inserted.changes)===0};
}
export function adminAlmanacFilters(req:Request){
  const query=new URL(req.url).searchParams,today=vietnamToday();
  if([...query.keys()].some(key=>!['from','to','status','page'].includes(key)))throw Error('Bộ lọc không hợp lệ.');
  if(['from','to','status','page'].some(key=>query.getAll(key).length>1))throw Error('Bộ lọc bị lặp.');
  const from=parseRangeDate(query.get('from')||shiftDate(today,-29)),to=parseRangeDate(query.get('to')||today);
  if(!from||!to||from>to)throw Error('Khoảng ngày lọc không hợp lệ.');
  const start=Date.parse(from+'T00:00:00+07:00'),end=Date.parse(to+'T23:59:59.999+07:00');
  if(end-start>=366*86400000)throw Error('Mỗi lần xem tối đa 366 ngày.');
  const status=query.get('status')||'open',pageValue=query.get('page')||'1';
  if(status!=='all'&&!Object.hasOwn(REPORT_STATUSES,status))throw Error('Trạng thái không hợp lệ.');
  if(! /^[1-9]\d{0,4}$/.test(pageValue))throw Error('Trang danh sách không hợp lệ.');
  return {start,end,status,page:Number(pageValue),from,to};
}
export function listAlmanacReports(filters:ReturnType<typeof adminAlmanacFilters>){
  pruneAlmanacReports();const{start,end,status,page}=filters;
  const total=get<{n:number}>("SELECT COUNT(*) n FROM almanac_reports WHERE created BETWEEN ? AND ? AND (?='all' OR status=?)",start,end,status,status)!.n;
  const rows=all<Omit<AlmanacIssue,'snapshot'>&{snapshot:string}>(`SELECT ${columns} FROM almanac_reports WHERE created BETWEEN ? AND ? AND (?='all' OR status=?) ORDER BY created DESC,id LIMIT ? OFFSET ?`,start,end,status,status,PAGE_SIZE,(page-1)*PAGE_SIZE);
  const counts=Object.fromEntries(Object.keys(REPORT_STATUSES).map(status=>[status,0])) as Record<ReportStatus,number>;
  for(const row of all<{status:ReportStatus;n:number}>('SELECT status,COUNT(*) n FROM almanac_reports WHERE created BETWEEN ? AND ? GROUP BY status',start,end))counts[row.status]=row.n;
  return {items:rows.map(row=>({...row,snapshot:JSON.parse(row.snapshot) as AlmanacIssue['snapshot']})),total,page,pageSize:PAGE_SIZE,counts};
}
export function updateAlmanacReport(input:Record<string,unknown>){
  if(!input||Array.isArray(input)||Object.keys(input).some(key=>!['id','status','note','revision'].includes(key)))throw Error('Dữ liệu cập nhật không hợp lệ.');
  const {id,status,revision}=input;
  if(typeof id!=='string'||! /^[a-f0-9]{24}$/.test(id)||typeof status!=='string'||!Object.hasOwn(REPORT_STATUSES,status)||typeof revision!=='number'||!Number.isSafeInteger(revision)||revision<0)throw Error('Mã, trạng thái hoặc phiên bản cập nhật không hợp lệ.');
  const note=text(input.note,status==='resolved'||status==='dismissed'?10:0,1000,'Ghi chú kiểm tra');
  transaction(()=>{
    const row=get<{status:ReportStatus;revision:number}>('SELECT status,revision FROM almanac_reports WHERE id=?',id);
    if(!row)throw new AccessError('Không tìm thấy phản hồi.',404);
    if(row.revision!==revision)throw new AccessError('Phản hồi đã được cập nhật ở nơi khác. Tải lại danh sách trước khi lưu.',409);
    run('UPDATE almanac_reports SET status=?,review_note=?,revision=revision+1,updated=? WHERE id=? AND revision=?',status,note,Date.now(),id,revision);
    run('INSERT INTO audit_log(action,target,detail,created) VALUES (?,?,?,?)','almanac-report-update',id,JSON.stringify({from:row.status,to:status,revision:revision+1}),Date.now());
  });return {ok:true};
}
export {RETENTION_DAYS};
