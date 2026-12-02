import type {Metadata} from 'next';

// URL xuất bản đã được chủ website xác nhận; không lấy URL preview localhost.
export const SITE_ORIGIN='https://xemtuvionline.vn';
export const SITE_NAME='Xem Tử Vi Online';
export const DEFAULT_OG_IMAGE={
  url:new URL('/og-cover.png',SITE_ORIGIN).href,
  width:1200,
  height:630,
  alt:'Lập lá số Tử Vi Đẩu Số online miễn phí – '+SITE_NAME,
};
export function publicMetadata(path:string,title:string,description:string):Metadata{
  const url=new URL(path,SITE_ORIGIN).href;
  return {title,description,alternates:{canonical:url},
    openGraph:{type:'website',locale:'vi_VN',siteName:SITE_NAME,url,title,description,images:[DEFAULT_OG_IMAGE]},
    twitter:{card:'summary',title,description,images:[DEFAULT_OG_IMAGE.url]}};
}
export function breadcrumbData(items:{name:string;path:string}[]){
  return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map((item,index)=>({
    '@type':'ListItem',position:index+1,name:item.name,item:new URL(item.path,SITE_ORIGIN).href,
  }))};
}
