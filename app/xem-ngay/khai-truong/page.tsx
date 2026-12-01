import AlmanacWorkPage,{workPageMetadata} from '@/components/AlmanacWorkPage';
export const dynamic='force-dynamic';
export const metadata=workPageMetadata('khai-truong');
export default function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){return <AlmanacWorkPage slug="khai-truong" searchParams={searchParams}/>;}
