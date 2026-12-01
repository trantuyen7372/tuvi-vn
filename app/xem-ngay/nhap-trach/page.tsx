import AlmanacWorkPage,{workPageMetadata} from '@/components/AlmanacWorkPage';
export const dynamic='force-dynamic';
export const metadata=workPageMetadata('nhap-trach');
export default function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){return <AlmanacWorkPage slug="nhap-trach" searchParams={searchParams}/>;}
