// Cultural references describe the symbols. These weights and cutoffs are the
// website's own comparison rubric; no predictive validation is claimed.
export const SIM_METHOD={
  name:'Hà Đồ và nạp âm năm sinh',
  scoreLabel:'Điểm theo phương pháp của website',
  scope:'Đối chiếu nạp âm năm sinh; chưa xét Bát Tự, dụng thần, cung phi hay quẻ Dịch.',
} as const;

export const SIM_SCORE_RULES={
  version:'ha-do-90-10-v2',elementMax:90,balanceMax:10,
  balanceByMinorityCount:[0,3,5,8,10],
  points:{supports:10,same:8,outgoing:4,controlled:2,opposes:0,neutral:5},
  labels:{supports:'Chữ số sinh cho bản mệnh',same:'Cùng hành với bản mệnh',outgoing:'Bản mệnh sinh cho chữ số',controlled:'Bản mệnh khắc chữ số',opposes:'Chữ số khắc bản mệnh',neutral:'Số 0 trung tính'},
  bands:[
    {min:80,level:'Cao',title:'Mức phù hợp cao',tone:'supportive'},
    {min:60,level:'Khá',title:'Mức phù hợp khá',tone:'supportive'},
    {min:40,level:'Trung bình',title:'Mức phù hợp trung bình',tone:'neutral'},
    {min:0,level:'Thấp',title:'Mức phù hợp thấp',tone:'caution'},
  ],
} as const;

export function simScoreBand(total:number){
  if(!Number.isInteger(total)||total<0||total>100)throw Error('Điểm phải là số nguyên từ 0 đến 100.');
  return SIM_SCORE_RULES.bands.find(band=>total>=band.min)!;
}
export function simBandRange(index:number){
  const band=SIM_SCORE_RULES.bands[index];
  return index===0?`Từ ${band.min}`:`${band.min}–${SIM_SCORE_RULES.bands[index-1].min-1}`;
}

export const SIM_METHOD_SOURCES=[
  {id:'ha-do',title:'Tam Mệnh Thông Hội, quyển 1',url:'https://zh.wikisource.org/wiki/%E4%B8%89%E5%91%BD%E9%80%9A%E6%9C%83_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29/%E5%8D%B701',scope:'Tham khảo bảng Hà Đồ và nạp âm truyền thống; không quy định điểm cho số điện thoại.'},
  {id:'cycles',title:'Ngũ Hành Đại Nghĩa, quyển 2',url:'https://ctext.org/wiki.pl?chapter=218884&if=gb&remap=gb',scope:'Tham khảo quan hệ ngũ hành; không xác nhận thang điểm 90/10.'},
  {id:'calendar',title:'lunar-typescript',url:'https://github.com/6tail/lunar-typescript',scope:'Nền tính thiên văn. Website có lớp tính lịch Việt Nam UTC+7 riêng, không dùng trực tiếp lịch Trung Quốc để lấy năm sinh.'},
  {id:'moon',title:'NASA: bảng pha Mặt Trăng 2001–2100',url:'https://eclipse.gsfc.nasa.gov/phase/phases2001.html',scope:'Đối chiếu thời điểm sóc và ngày theo UTC+7; không kiểm chứng điểm phong thủy.'},
  {id:'phone',title:'libphonenumber-js',url:'https://github.com/catamphetamine/libphonenumber-js',scope:'Kiểm tra định dạng số di động theo dữ liệu đầu số; không xác minh số đang hoạt động hoặc chủ thuê bao.'},
  {id:'bazi',title:'Tài liệu Lunar về Bát Tự',url:'https://6tail.cn/calendar/lunar.bazi.html',scope:'Phân biệt mốc Lập Xuân của Bát Tự với mốc Tết của nạp âm năm âm lịch. Bát Tự chưa tham gia kết quả này.'},
] as const;
