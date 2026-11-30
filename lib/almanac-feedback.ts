import type {ActivityId,ActivityAssessment} from './almanac-activities';
export const REPORT_CATEGORIES={lunar:'Lịch âm, Can Chi',assessment:'Nhận định tốt xấu',hours:'Giờ và giao tiết',display:'Giao diện, ngày tháng',other:'Thông tin khác'} as const;
export const REPORT_STATUSES={open:'Mới',reviewing:'Đang kiểm tra',resolved:'Đã xử lý',dismissed:'Không xác nhận sai'} as const;
export type ReportCategory=keyof typeof REPORT_CATEGORIES;
export type ReportStatus=keyof typeof REPORT_STATUSES;
export interface ReportSnapshot {lunar:string;canChi:string;assessments:Partial<Record<ActivityId,ActivityAssessment>>;boundary:{at:string;before:string;after:string}|null}
export interface AlmanacIssue {id:string;date:string;activity:ActivityId|'all';shown_version:string;rule_version:string;category:ReportCategory;message:string;source_url:string;snapshot:ReportSnapshot;status:ReportStatus;review_note:string;revision:number;created:number;updated:number}
