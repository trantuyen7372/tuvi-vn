'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {headingAnchor} from './reading-format';

function isOutsideDialog(e: React.MouseEvent<HTMLDialogElement>, el: HTMLDialogElement) {
  const r = el.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

export default function ReadingContents({text,readingKey}:{text:string;readingKey?:string}){
  const titles=useMemo(()=>[...new Set([...text.matchAll(/^## (.+)$/gm)].map(m=>m[1].trim()).filter(t=>/^[\p{L}\p{N}]/u.test(t)))],[text]);
  const [active,setActive]=useState(''),[open,setOpen]=useState(false),[resume,setResume]=useState(''),[floating,setFloating]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),contents=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    let disposed=false,frame=0,key='',last='';
    const ids=titles.map(headingAnchor);
    setResume('');setActive('');
    if(readingKey&&globalThis.crypto?.subtle)void crypto.subtle.digest('SHA-256',new TextEncoder().encode(readingKey)).then(buffer=>{
      if(disposed)return;
      key='tuvi-reading-position:'+Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,'0')).join('');
      try{const saved=localStorage.getItem(key);if(saved&&ids.includes(saved)&&!location.hash)setResume(saved);}catch{/* Bộ nhớ riêng tư có thể bị tắt. */}
    }).catch(()=>{});
    function update(save:boolean){
      setFloating((contents.current?.getBoundingClientRect().bottom??Infinity)<0);
      const headings=ids.map(id=>document.getElementById(id)).filter((h):h is HTMLElement=>!!h);
      const current=[...headings].reverse().find(h=>h.getBoundingClientRect().top<=130)||headings[0];
      if(!current)return;
      setActive(current.id);
      if(save&&key&&current.id!==last){last=current.id;try{localStorage.setItem(key,current.id);}catch{}}
    }
    function scroll(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;update(true);});}
    update(false);window.addEventListener('scroll',scroll,{passive:true});
    return()=>{disposed=true;cancelAnimationFrame(frame);window.removeEventListener('scroll',scroll);};
  },[titles,readingKey]);
  useEffect(()=>{if(open)dialog.current?.showModal();else dialog.current?.close();},[open]);
  function jump(id:string){setOpen(false);setResume('');location.hash=id;document.getElementById(id)?.focus({preventScroll:true});}
  const activeIdx = Math.max(0, titles.findIndex(t => headingAnchor(t) === active));
  const activeTitle = titles[activeIdx] || '';
  const progress = Math.round(((activeIdx + 1) / Math.max(1, titles.length)) * 100);
  const links=titles.map(t=>{const id=headingAnchor(t);return <a key={t} className={`inline-flex min-h-[40px] items-center rounded-lg px-2 py-1 transition hover:bg-[#f6ecda] ${active===id?'bg-[#f6ecda] font-bold text-son underline':'underline'}`} aria-current={active===id?'location':undefined} href={'#'+id} onClick={()=>{setOpen(false);setResume('');}}>{t}</a>;});
  if(titles.length<3)return null;
  return <>
    {resume&&<div className="no-print mt-4 rounded-lg border border-[#d9c7a3] bg-[#fffaf0] p-3 text-sm"><p>Lần trước bạn đang đọc: <strong>{titles.find(t=>headingAnchor(t)===resume)}</strong>.</p><button type="button" className="btn-outline mt-2" onClick={()=>jump(resume)}>Đọc tiếp vị trí đã lưu</button><button type="button" className="ml-3 min-h-[44px] underline" onClick={()=>setResume('')}>Bỏ qua</button></div>}
    <details ref={contents} className="reading-toc group no-print my-6 rounded-2xl border border-[#d8c5a6] bg-gradient-to-br from-[#fffefc] to-[#fbf5e7] p-5 shadow-sm transition-all duration-200 open:shadow-md">
      <summary className="cursor-pointer font-serif text-base font-bold text-[#2d2014] flex items-center justify-between select-none">
        <span className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f0e4d0] text-sm text-[#8c6729]">📜</span>
          <span>Mục lục bài luận</span>
          <span className="rounded-full bg-[#f3ebd9] border border-[#e2d5c0] px-2.5 py-0.5 text-xs font-sans font-medium text-[#7c6952]">{titles.length} phần</span>
        </span>
        <span className="text-[#8c6729] text-sm transition-transform duration-200 group-open:rotate-180" aria-hidden="true">⌄</span>
      </summary>
      <nav aria-label="Mục lục bài luận" className="mt-4 pt-4 border-t border-[#ebdcc7] grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
        {links}
      </nav>
    </details>
    <div hidden={!floating} className="reading-sticky-bar no-print fixed bottom-3 left-1/2 z-30 w-[min(620px,calc(100vw-1.5rem))] -translate-x-1/2 overflow-hidden rounded-2xl border border-[#cfa974] bg-[#fffdf8]/95 shadow-[0_10px_30px_rgba(43,33,24,0.18)] backdrop-blur-md">
      <div className="h-1 w-full bg-[#efe3cd]" aria-hidden="true">
        <div className="h-full bg-son transition-[width] duration-200" style={{width:`${progress}%`}}/>
      </div>
      <div className="flex items-center gap-1.5 p-1.5">
        <button
          ref={trigger}
          type="button"
          className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold text-son transition hover:bg-[#fbf3e4]"
          aria-haspopup="dialog"
          onClick={()=>setOpen(true)}
        >
          <span className="shrink-0 whitespace-nowrap">Mục lục · {activeIdx+1}/{titles.length}</span>
          {activeTitle && <span className="truncate font-normal text-[#5c4a35]">— {activeTitle}</span>}
        </button>
        <button
          type="button"
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#e2d2b5] bg-[#fbf5e7] text-sm font-bold text-[#793d2f] transition hover:border-son hover:text-son"
          aria-label="Lên đầu bài luận"
          title="Lên đầu bài luận"
          onClick={() => contents.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
        >
          ↑
        </button>
      </div>
    </div>
    <dialog
      ref={dialog}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClick={(e)=>{const el=e.currentTarget;if(e.target===el&&isOutsideDialog(e,el))setOpen(false);}}
      onCancel={()=>setOpen(false)}
      onClose={()=>{setOpen(false);trigger.current?.focus({preventScroll:true});}}
      aria-labelledby="reading-navigation-title"
      className="reading-toc-dialog no-print max-h-[82dvh] w-[calc(100%-1.5rem)] max-w-xl rounded-2xl border border-[#d9c7a3] bg-[#fffaf0] p-0 text-[#2b2118] shadow-2xl"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#eadbc0] bg-[#fffaf0] px-5 py-4">
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#8c6729]">Điều hướng bài luận</span>
          <h2 id="reading-navigation-title" className="font-serif text-lg font-bold text-son">Chọn phần muốn đọc ({titles.length} phần)</h2>
        </div>
        <button type="button" className="btn-outline min-h-[44px]" onClick={()=>setOpen(false)} autoFocus>Đóng</button>
      </div>
      <nav aria-label="Điều hướng nhanh bài luận" className="grid gap-1 p-4 text-sm">{links}</nav>
    </dialog>
  </>;
}
