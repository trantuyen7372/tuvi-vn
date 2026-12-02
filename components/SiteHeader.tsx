'use client';
import {usePathname} from 'next/navigation';
import {useRef} from 'react';
import BrandLogo from './BrandLogo';
import CustomerNavigation from './CustomerNavigation';

const links=[
  {href:'/#lap-la-so',label:'Lập lá số',path:'/'},
  {href:'/bai-luan-mau',label:'Bài luận mẫu',path:'/bai-luan-mau'},
  {href:'/xem-ngay',label:'Xem ngày',path:'/xem-ngay'},
  {href:'/huong-dan',label:'Hướng dẫn',path:'/huong-dan'},
  {href:'/sao',label:'14 chính tinh',path:'/sao'},
];
const utilities=[
  {href:'/doi-ngay-am-duong',label:'Đổi ngày âm dương'},
  {href:'/hop-tuoi',label:'Xem hợp tuổi'},
  {href:'/sim-hop-tuoi',label:'Sim hợp tuổi'},
  {href:'/xin-xam',label:'Xin xăm'},
];

export default function SiteHeader(){
  const pathname=usePathname();
  const menu=useRef<HTMLDetailsElement>(null);
  const current=(path:string)=>pathname===path||(path!=='/'&&pathname.startsWith(path+'/'));
  const utilityLinks=utilities.map(link=><a key={link.href} href={link.href} aria-current={current(link.href)?'page':undefined}>{link.label}</a>);
  return <header className="site-header no-print">
    <div className="site-header-inner">
      <BrandLogo/>
      <nav aria-label="Điều hướng chính" className="site-navigation">
        <div className="site-nav-links">{links.map(link=><a key={link.href} href={link.href} aria-current={current(link.path)?'page':undefined}>{link.label}</a>)}
          <details className="site-utilities" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false;}} onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus();}}}>
            <summary>Tiện ích</summary><div>{utilityLinks}</div>
          </details>
        </div>
        <details className="site-mobile-menu" ref={menu} onKeyDown={event=>{if(event.key==='Escape'&&menu.current){menu.current.open=false;menu.current.querySelector('summary')?.focus();}}}>
          <summary>Khám phá <span aria-hidden="true">⌄</span></summary>
          <div className="site-mobile-menu-links">{links.slice(1).map(link=><a key={link.href} href={link.href} aria-current={current(link.path)?'page':undefined} onClick={()=>{if(menu.current)menu.current.open=false;}}>{link.label}<span aria-hidden="true">↗</span></a>)}<a href="/phuong-phap">Phương pháp và nguồn <span aria-hidden="true">↗</span></a><div className="site-utility-label">Tiện ích</div>{utilityLinks}</div>
        </details>
        <span className="site-nav-account"><CustomerNavigation/></span>
      </nav>
    </div>
  </header>;
}
