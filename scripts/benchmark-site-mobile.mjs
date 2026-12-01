import fs from 'node:fs';
import path from 'node:path';
import {chromium,expect} from '@playwright/test';

const base=process.env.PERF_BASE_URL||'http://localhost:3106';
const runs=Number(process.env.PERF_RUNS||3);
if(!Number.isInteger(runs)||runs<1||runs>10)throw Error('PERF_RUNS must be between 1 and 10');
const output=process.env.PERF_OUTPUT||'outputs/performance/mobile.json';
const cases=[
  {name:'home',path:'/',ready:'h1'},
  {name:'day',path:'/xem-ngay/2026-12-07?viec=xuatHanh',ready:'.day-reasoning-summary'},
  {name:'work',path:'/xem-ngay/cuoi-hoi?thang=12&nam=2026',ready:'.work-calendar-day'},
];
const median=values=>{const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;};
const round=value=>Math.round(value*10)/10;
const browser=await chromium.launch({executablePath:chromium.executablePath(),headless:true});
const samples=[];
try {
  for(const item of cases)for(let run=0;run<runs;run++){
    const context=await browser.newContext({viewport:{width:375,height:812},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh',serviceWorkers:'block',extraHTTPHeaders:{DNT:'1','Sec-GPC':'1'}});
    try {
      const page=await context.newPage(),cdp=await context.newCDPSession(page),resources=new Map(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
      cdp.on('Network.responseReceived',e=>resources.set(e.requestId,{type:e.type,mime:e.response.mimeType,status:e.response.status,url:e.response.url,bytes:0}));
      cdp.on('Network.loadingFinished',e=>{const r=resources.get(e.requestId);if(r)r.bytes=e.encodedDataLength;});
      await page.addInitScript(()=>{
        window.__labVitals={lcp:null,cls:0};
        new PerformanceObserver(list=>{for(const e of list.getEntries())window.__labVitals.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});
        new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__labVitals.cls+=e.value;}).observe({type:'layout-shift',buffered:true});
      });
      const response=await page.goto(base+item.path,{waitUntil:'load',timeout:60000});
      expect(response.status()).toBe(200);await page.locator(item.ready).first().waitFor({state:'visible'});
      await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1200);
      const metrics=await page.evaluate(()=>{
        const n=performance.getEntriesByType('navigation')[0],paint=performance.getEntriesByName('first-contentful-paint')[0];
        return {ttfbMs:n.responseStart,fcpMs:paint?.startTime??null,lcpMs:window.__labVitals.lcp,cls:window.__labVitals.cls,
          htmlDecodedBytes:n.decodedBodySize,overflow:document.documentElement.scrollWidth>innerWidth};
      });
      // Isolate transferred assets for navigation, before measurement POSTs and interactions.
      const all=[...resources.values()],bytes=type=>all.filter(r=>r.type===type).reduce((sum,r)=>sum+r.bytes,0);
      let filterResponseMs=null;
      if(item.name==='day'){
        const start=performance.now();await page.locator('#day-activity').selectOption('cuoiHoi');
        await expect(page.locator('#ket-luan-ngay .day-reasoning')).toHaveAttribute('data-activity','cuoiHoi');
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        filterResponseMs=performance.now()-start;
      }
      expect(metrics.overflow).toBe(false);expect(errors).toEqual([]);
      expect(all.filter(r=>r.url.startsWith(base)&&r.status>=500)).toEqual([]);
      samples.push({page:item.name,run:run+1,...metrics,htmlTransferBytes:bytes('Document'),jsTransferBytes:bytes('Script'),cssTransferBytes:bytes('Stylesheet'),filterResponseMs});
      console.log(JSON.stringify(samples.at(-1)));
    } finally {await context.close();}
  }
} finally {await browser.close();}
const summary=cases.map(({name})=>{
  const rows=samples.filter(s=>s.page===name),metrics={};
  for(const key of ['ttfbMs','fcpMs','lcpMs','cls','htmlDecodedBytes','htmlTransferBytes','jsTransferBytes','cssTransferBytes','filterResponseMs']){
    const values=rows.map(r=>r[key]).filter(v=>v!==null);metrics[key]=values.length?(key==='cls'?median(values):round(median(values))):null;
  }
  return {page:name,...metrics};
});
const report={scope:'Synthetic local Chromium measurements; not field Core Web Vitals or INP. Filter time includes Playwright automation and is diagnostic only.',
  environment:{viewport:'375x812',cpuSlowdown:4,latencyMs:150,downloadMbps:1.6,uploadMbps:.75,coldBrowserCache:true,runsPerPage:runs},
  finished:new Date().toISOString(),summary,samples};
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,summary},null,2));
