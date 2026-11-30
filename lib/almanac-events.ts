export const ALMANAC_EVENTS=['almanac_view','almanac_search','almanac_compare','almanac_save','almanac_export'] as const;
export type AlmanacEvent=typeof ALMANAC_EVENTS[number];
export const ALMANAC_EVENT_LABELS:Record<AlmanacEvent,string>={
  almanac_view:'Xem ngày',almanac_search:'Xem kết quả tìm ngày',almanac_compare:'So sánh từ 2 ngày',almanac_save:'Lưu ngày thành công',almanac_export:'Tạo file lịch (.ics)',
};
