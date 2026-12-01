import {solarFromVietnamLunar,vietnamLunar} from './vietnamese-calendar';
import {parseRangeDate} from './almanac-ranges';
import {isAlmanacDate} from './almanac-date';
export function convertCalendar(params:Record<string,unknown>,today:string){
  if(!isAlmanacDate(today))throw Error('Ngày mặc định ngoài phạm vi lịch hỗ trợ.');
  const direction=params.huong??'duong-am';
  if(direction!=='duong-am'&&direction!=='am-duong')throw Error('Chọn chiều đổi dương sang âm hoặc âm sang dương.');
  for(const key of ['ngayDuong','ngayAm','thangAm','namAm','nhuan'])if(params[key]!==undefined&&typeof params[key]!=='string')throw Error('Mỗi trường đổi lịch chỉ được có một giá trị.');
  let solarDate:string;
  if(direction==='duong-am'){
    if(params.ngayDuong!==undefined&&typeof params.ngayDuong!=='string')throw Error('Ngày dương không hợp lệ.');
    const parsed=parseRangeDate(params.ngayDuong as string??today);
    if(!parsed)throw Error('Nhập ngày dương có thật theo ngày/tháng/năm, trong khoảng 1900–2100.');
    solarDate=parsed;
  }else{
    const fallback=vietnamLunar(today),values=[params.ngayAm??String(fallback.day),params.thangAm??String(fallback.month),params.namAm??String(fallback.year)];
    if(values.some(v=>typeof v!=='string'||!/^\d{1,4}$/.test(v))||![undefined,'0','1'].includes(params.nhuan as string|undefined))throw Error('Kiểm tra ngày, tháng, năm âm và lựa chọn tháng nhuận.');
    solarDate=solarFromVietnamLunar({day:Number(values[0]),month:Number(values[1]),year:Number(values[2]),leap:params.nhuan==='1'});
  }
  return {direction,solarDate,lunar:vietnamLunar(solarDate)};
}
