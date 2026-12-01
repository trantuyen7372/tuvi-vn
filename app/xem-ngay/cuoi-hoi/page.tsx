import AlmanacWorkPage,{workPageMetadata} from '@/components/AlmanacWorkPage';
export const dynamic='force-dynamic';
export const metadata=workPageMetadata('cuoi-hoi');
export default function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){return <AlmanacWorkPage slug="cuoi-hoi" searchParams={searchParams}/>;}
