// Fixed representative points, verified against Wikidata P625 (CC0), 2026-12-01.
// These are places, not a list of current administrative provinces.
export const WEATHER_LOCATIONS = [
  {id:'ha-noi',name:'Hà Nội',latitude:21.0245,longitude:105.8411,wikidata:'Q1858'},
  {id:'ho-chi-minh',name:'TP. Hồ Chí Minh',latitude:10.7755,longitude:106.7019,wikidata:'Q1854'},
  {id:'da-nang',name:'Đà Nẵng',latitude:16.0694,longitude:108.2097,wikidata:'Q25282'},
  {id:'hai-phong',name:'Hải Phòng',latitude:20.8,longitude:106.6666,wikidata:'Q72818'},
  {id:'can-tho',name:'Cần Thơ',latitude:10.0372,longitude:105.7883,wikidata:'Q11840144'},
  {id:'hue',name:'Huế',latitude:16.4638,longitude:107.5866,wikidata:'Q36399'},
  {id:'ha-long',name:'Hạ Long',latitude:20.9516,longitude:107.0852,wikidata:'Q36077'},
  {id:'nha-trang',name:'Nha Trang',latitude:12.245,longitude:109.1916,wikidata:'Q19491'},
  {id:'da-lat',name:'Đà Lạt',latitude:11.94,longitude:108.4375,wikidata:'Q25281'},
  {id:'quy-nhon',name:'Quy Nhơn',latitude:13.7695,longitude:109.2313,wikidata:'Q36081'},
  {id:'vung-tau',name:'Vũng Tàu',latitude:10.4041,longitude:107.1416,wikidata:'Q21194'},
  {id:'phu-quoc',name:'Phú Quốc',latitude:10.2288,longitude:103.9572,wikidata:'Q146695'},
] as const;
export type WeatherLocation=typeof WEATHER_LOCATIONS[number];
export function weatherLocation(id:string):WeatherLocation|undefined {
  return WEATHER_LOCATIONS.find(location=>location.id===id);
}
