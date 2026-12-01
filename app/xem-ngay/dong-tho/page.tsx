import AlmanacWorkPage,{workPageMetadata} from '@/components/AlmanacWorkPage';
export const dynamic='force-dynamic';
export const metadata=workPageMetadata('dong-tho');
export default function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){return <AlmanacWorkPage slug="dong-tho" searchParams={searchParams}/>;}
