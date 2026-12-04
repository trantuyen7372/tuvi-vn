require('./register-server-only.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript'),Module=require('node:module');
const originalResolve=Module._resolveFilename;
Module._resolveFilename=function(name,...args){return originalResolve.call(this,name.startsWith('@/')?path.join(process.cwd(),name.slice(2)):name,...args);};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,f);
const {weatherLocation,WEATHER_LOCATIONS}=require('../lib/weather-locations.ts');
const {weatherCondition,weatherTime,weatherWindow}=require('../lib/weather-display.ts');
const {mock}=require('node:test');
const originalFetch=global.fetch,originalNow=Date.now;
let clock=Date.parse('2026-12-01T16:30:00Z'),checks=[];
Date.now=()=>clock;
function fixture(){return {properties:{meta:{updated_at:'2026-12-01T15:00:00Z',units:{air_temperature:'celsius',wind_speed:'m/s',precipitation_amount:'mm'}},timeseries:[
  {time:'2026-12-01T16:00:00Z',data:{instant:{details:{air_temperature:23,wind_speed:5}},next_1_hours:{summary:{symbol_code:'rain_night'},details:{precipitation_amount:2}}}},
  {time:'2026-12-01T17:00:00Z',data:{instant:{details:{air_temperature:24,wind_speed:2.5}},next_1_hours:{summary:{symbol_code:'cloudy'},details:{precipitation_amount:0}}}},
  {time:'2026-12-02T16:00:00Z',data:{instant:{details:{air_temperature:25,wind_speed:3}},next_6_hours:{summary:{symbol_code:'rain'},details:{precipitation_amount:6}}}},
  {time:'2026-12-02T18:00:00Z',data:{instant:{details:{air_temperature:22,wind_speed:1}}}},
]}};}
function reload(){for(const file of ['../lib/weather.ts','../app/api/weather/route.ts'])delete require.cache[require.resolve(file)];return {service:require('../lib/weather.ts'),api:require('../app/api/weather/route.ts')};}
const response=(body=fixture(),status=200,extra={})=>new Response(status===304?null:JSON.stringify(body),{status,headers:{'Content-Type':'application/json',Expires:new Date(clock+600000).toUTCString(),'Last-Modified':'Tue, 01 Dec 2026 15:00:00 GMT',...extra}});
async function test(name,fn){await fn();checks.push(name);console.log('PASS '+name);}
async function main(){
 await test('Giờ Việt Nam, phạm vi ngày và tên thời tiết không suy diễn phần trăm mưa',()=>{
  assert.equal(weatherTime('2026-12-01T17:00:00Z'),'00:00');assert.equal(weatherWindow('2026-12-10','2026-12-01'),null);assert.equal(weatherWindow('2026-12-11','2026-12-01'),'future');assert.equal(weatherWindow('2026-11-30','2026-12-01'),'past');
  assert.equal(weatherCondition('rain_night'),'Mưa');assert.equal(weatherCondition('heavyrainandthunder_day'),'Mưa to, có dông');assert.equal(weatherCondition('unknown'),'Chưa có mô tả thời tiết');
  assert.equal(WEATHER_LOCATIONS.length,12);for(const name of ['constructor','toString','__proto__'])assert.equal(weatherLocation(name),undefined);
 });
 await test('Chuẩn hóa m/s sang km/h; giữ lượng mưa đúng 1/6 giờ và thiếu dữ liệu khác với 0',()=>{
  const {normalizeForecast}=reload().service,data=normalizeForecast(fixture(),clock);
  assert.equal(data.slots[0].windKmh,18);assert.equal(data.slots[0].precipitationMm,2);assert.equal(data.slots[1].precipitationMm,0);assert.equal(data.slots[3].precipitationMm,null);
  assert.equal(data.slots[2].until,'2026-12-02T22:00:00.000Z');assert.equal(data.slots[3].until,null);
  for(const mutate of [j=>j.properties.meta.units.wind_speed='km/h',j=>j.properties.meta.updated_at='2026-11-29T00:00:00Z',j=>j.properties.meta.updated_at='2026-12-02T00:00:00Z',j=>j.properties.timeseries[0].data.instant.details.wind_speed=-1,j=>j.properties.timeseries[0].data.next_1_hours.details.precipitation_amount=-2,j=>j.properties.timeseries.push(j.properties.timeseries[0])]){const j=fixture();mutate(j);assert.throws(()=>normalizeForecast(j,clock));}
 });
 await test('Cache và gộp yêu cầu dùng chung toàn bộ dự báo địa điểm, lọc ngày theo UTC+7',async()=>{
  const {getWeather}=reload().service,calls=[];global.fetch=async(url,options)=>{calls.push({url:String(url),options});await new Promise(r=>setTimeout(r,20));return response();};
  const place=weatherLocation('ha-noi'),now=new Date(clock);
  const [a,b]=await Promise.all([getWeather(place,'2026-12-01',now),getWeather(place,'2026-12-02',now)]);
  assert.equal(calls.length,1);assert.equal(a.slots.length,1);assert.equal(b.slots.length,2);assert.equal(b.temperatureMinC,24);assert.equal(b.temperatureMaxC,25);
  const url=new URL(calls[0].url);assert.equal(url.hostname,'api.met.no');assert.deepEqual([...url.searchParams.keys()].sort(),['lat','lon']);assert.ok(calls[0].options.headers['User-Agent'].includes('xemtuvionline.vn'));assert.equal(calls[0].options.headers.Cookie,undefined);
  await getWeather(place,'2026-12-03',now);assert.equal(calls.length,1);
  assert.equal((await getWeather(place,'2026-12-05',now)).reason,'missing');assert.equal(calls.length,1);
 });
 await test('Ngày quá khứ/tương lai và đầu vào sai không gọi nhà cung cấp',async()=>{
  const {service,api}=reload();let calls=0;global.fetch=async()=>{calls++;return response();};
  for(const date of ['1900-01-01','2100-12-31'])assert.equal((await service.getWeather(weatherLocation('ha-noi'),date,new Date(clock))).status,'unavailable');
  for(const q of ['date=2026-02-30&location=ha-noi','date=2026-12-01&location=constructor','date=2026-12-01&location=ha-noi&url=https://evil.invalid','date=2026-12-01&location=ha-noi&location=hue','location=ha-noi'])assert.equal((await api.GET(new Request('http://localhost/api/weather?'+q))).status,400);
  assert.equal(calls,0);
 });
 await test('Hết hạn dùng If-Modified-Since, nhận 304 giữ dấu thời gian của dữ liệu gốc',async()=>{
  const {getWeather}=reload().service,calls=[];global.fetch=async(url,o)=>{calls.push(o);return calls.length===1?response():response(null,304);};const place=weatherLocation('ha-noi');
  const first=await getWeather(place,'2026-12-02',new Date(clock));clock+=601000;
  const second=await getWeather(place,'2026-12-02',new Date(clock));assert.equal(calls.length,2);assert.equal(calls[1].headers['If-Modified-Since'],'Tue, 01 Dec 2026 15:00:00 GMT');assert.equal(first.updatedAt,second.updatedAt);assert.equal(first.fetchedAt,second.fetchedAt);
 });
 await test('429/403 làm chậm mọi địa điểm; 5xx, JSON hỏng và dữ liệu cũ không được ghi là dự báo mới',async()=>{
  for(const status of [429,403]){
   const {getWeather}=reload().service;let calls=0;global.fetch=async()=>{calls++;return response({},status,{'Retry-After':'3600'});};
   await assert.rejects(getWeather(weatherLocation('ha-noi'),'2026-12-02',new Date(clock)));
   await assert.rejects(getWeather(weatherLocation('hue'),'2026-12-02',new Date(clock)));assert.equal(calls,1);
  }
  for(const fail of [()=>response({},503),()=>new Response('not json',{status:200}),()=>response({...fixture(),properties:{...fixture().properties,meta:{...fixture().properties.meta,updated_at:'2026-11-29T00:00:00Z'}}})]){
   const {getWeather}=reload().service;let calls=0;global.fetch=async()=>{calls++;return fail();};await assert.rejects(getWeather(weatherLocation('ha-noi'),'2026-12-02',new Date(clock)));await assert.rejects(getWeather(weatherLocation('ha-noi'),'2026-12-02',new Date(clock)));assert.equal(calls,1);
  }
 });
 await test('API công khai trả dữ liệu đúng địa điểm, không cookie; lỗi nguồn không lộ chi tiết',async()=>{
  mock.timers.enable({apis:['Date'],now:clock});
  const {api}=reload();global.fetch=async()=>response();let r=await api.GET(new Request('http://localhost/api/weather?date=2026-12-02&location=hue'));assert.equal(r.status,200);assert.equal(r.headers.get('set-cookie'),null);assert.match(r.headers.get('x-robots-tag'),/noindex/);assert.equal(r.headers.get('cache-control'),'no-store');const data=await r.json();assert.equal(data.location.name,'Huế');assert.equal(data.slots.length,2);
  const failed=reload().api;global.fetch=async()=>{throw Error('PRIVATE NETWORK DETAIL');};r=await failed.GET(new Request('http://localhost/api/weather?date=2026-12-02&location=hue'));assert.equal(r.status,503);assert.equal(r.headers.get('retry-after'),'60');assert.ok(!(await r.text()).includes('PRIVATE'));
 });
 console.log(JSON.stringify({passed:checks.length,checks}));
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{mock.timers.reset();global.fetch=originalFetch;Date.now=originalNow;});
