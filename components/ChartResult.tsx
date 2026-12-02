'use client';
import {useRef,useState} from 'react';
import ChartBoard from './ChartBoard';
import Reading from './Checkout';
import PatternsCard from './PatternsCard';
import StarNotes from './StarNotes';
import FreePreview from './FreePreview';
import StarCatalogSheet from './StarCatalogSheet';
import ShareWidget from './ShareWidget';
import MonthlyTransitView from './MonthlyTransitView';
import { exportChartAsPng } from '@/lib/chart-image-export';
import type {ChartView,PalaceView} from '@/lib/tuvi';
import {FIVE_ELEMENTS,starElement} from '@/lib/five-elements';
import {TrackChartCreated} from './FunnelTracker';

const PALACE_ORDER = [
  'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
  'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Nữ', 'Phu Thê', 'Huynh Đệ',
];

function isOutsideDialog(e: React.MouseEvent<HTMLDialogElement>, el: HTMLDialogElement) {
  const r = el.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

function PalaceDetail({
  chart,
  name,
  onAnchorClick,
}: {
  chart: ChartView;
  name: string | null;
  onAnchorClick?: () => void;
}) {
  const p = chart.palaces.find((x) => x.name === name);
  if (!p) return <p className="text-sm text-[#8a7a62]">Bấm vào một cung trên lá số để xem chi tiết.</p>;
  return (
    <div className="text-sm">
      <div className="flex items-center justify-between border-b border-[#eadbc0] pb-2 mb-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#8c6729]">Cung Vị Đang Chọn</span>
          <h3 className="font-serif text-xl font-bold text-son">Cung {p.name} · {p.stem} {p.branch}</h3>
        </div>
        {p.isBody && <span className="rounded bg-son px-2 py-0.5 text-xs font-semibold text-white shadow-sm">Thân cư</span>}
      </div>

      <div className="space-y-3">
        <div>
          <span className="text-xs font-bold text-[#63503b] block mb-1">Chính tinh:</span>
          {p.major.length ? (
            <div className="flex flex-wrap gap-1.5">
              {p.major.map((s) => {
                const el = starElement(s.name);
                const elStyle = el ? FIVE_ELEMENTS[el] : null;
                return (
                  <span
                    key={s.name}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#dfceb1] bg-white px-2.5 py-1 text-xs font-bold shadow-sm"
                    style={{ color: elStyle ? elStyle.color : '#8f1818' }}
                  >
                    <span>{s.name}</span>
                    {s.brightness && <span className="text-[10px] font-semibold text-[#8a7a62]">({s.brightness})</span>}
                    {s.mutagen && <span className="rounded bg-son px-1 text-[9px] font-bold text-white leading-4">Hóa {s.mutagen}</span>}
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="inline-block rounded-md bg-[#faf3e6] px-2.5 py-1 text-xs italic text-[#8a7a62]">Vô chính diệu (mượn sao cung xung chiếu)</span>
          )}
        </div>

        {p.minor.length > 0 && (
          <div>
            <span className="text-xs font-bold text-[#63503b] block mb-1">Phụ tinh:</span>
            <div className="flex flex-wrap gap-1">
              {p.minor.map((s) => {
                const el = starElement(s.name);
                const elStyle = el ? FIVE_ELEMENTS[el] : null;
                return (
                  <span
                    key={s.name}
                    className="inline-flex items-center gap-1 rounded-md border border-[#e5d8c1] bg-[#fffdfa] px-2 py-0.5 text-[11px] font-medium"
                    style={{ color: elStyle ? elStyle.color : '#5c4a35' }}
                  >
                    <span>{s.name}</span>
                    {s.brightness && <span className="text-[9px] text-[#8a7a62]">({s.brightness})</span>}
                    {s.mutagen && <span className="rounded bg-son px-1 text-[8.5px] font-bold text-white">Hóa {s.mutagen}</span>}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {p.adjective.length > 0 && (
          <div>
            <span className="text-xs font-bold text-[#63503b] block mb-1">Tạp diệu:</span>
            <div className="flex flex-wrap gap-1">
              {p.adjective.map((s) => (
                <span key={s.name} className="rounded bg-[#f5ede0] border border-[#e8ddcb] px-1.5 py-0.5 text-[10px] text-[#6b5842]">
                  {s.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 border-t border-[#eadbc0] pt-2 text-xs">
          <div><span className="text-[#8a7a62]">Tràng sinh:</span> <b className="text-[#3b2d1f]">{p.changsheng}</b></div>
          <div><span className="text-[#8a7a62]">Bác sĩ:</span> <b className="text-[#3b2d1f]">{p.boshi}</b></div>
          <div><span className="text-[#8a7a62]">Đại hạn:</span> <b className="text-son">{p.decadal[0]}–{p.decadal[1]} tuổi</b>{p.isDecadalNow ? ' (đang đi)' : ''}</div>
          {p.yearlyName && <div><span className="text-[#8a7a62]">Lưu niên:</span> <b className="text-[#b5894c]">{p.yearlyName}</b></div>}
        </div>
      </div>

      <a
        className="mt-4 block rounded-lg border border-[#d9c7a3] bg-gradient-to-r from-[#fffdfa] to-[#fbf4e6] p-3 text-son font-medium underline shadow-sm transition-colors hover:border-[#b5894c]"
        href="#mo-bai-luan"
        onClick={onAnchorClick}
      >
        Xem cách luận tổ hợp sao tại {p.name} cùng các lớp hạn →
      </a>
      <StarNotes palace={p.name} stars={p.major.map((s) => s.name)} />
    </div>
  );
}

function MobilePalaceCards({
  palaces,
  selected,
  onSelect,
}: {
  palaces: PalaceView[];
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 lg:hidden" role="list" aria-label="Danh sách 12 cung lá số">
      {palaces.map((p) => {
        const isSelected = selected === p.name;
        return (
          <button
            key={p.branch}
            type="button"
            role="listitem"
            aria-pressed={isSelected}
            onClick={() => onSelect(p.name)}
            className={`flex min-h-[124px] flex-col rounded-xl border p-3 text-left transition ${
              isSelected
                ? 'border-son bg-gradient-to-b from-[#fff3da] to-[#fffaf0] ring-2 ring-son/70 shadow-sm'
                : 'border-[#dac6a3] bg-[#fffefb] active:bg-[#fff6e6]'
            } ${p.isYearlyNow ? 'outline outline-2 -outline-offset-4 outline-[#c58b18]' : ''}`}
          >
            <div className="flex items-start justify-between gap-1.5 border-b border-[#eadbc0]/80 pb-1.5">
              <div className="min-w-0">
                <span className="block font-serif text-sm font-bold uppercase text-son">{p.name}</span>
                <span className="text-[11px] text-[#786752]">{p.stem} {p.branch}</span>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {p.isBody && <span className="rounded bg-son px-1.5 py-0.5 text-[10px] font-semibold text-white">Thân</span>}
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${p.isDecadalNow ? 'bg-son text-white' : 'bg-[#f3ead8] text-[#5c4d3a]'}`}>
                  {p.decadal[0]}–{p.decadal[1]}
                </span>
              </div>
            </div>
            <div className="my-2 flex flex-wrap gap-1">
              {p.major.length ? (
                p.major.map((s) => {
                  const el = starElement(s.name);
                  return (
                    <span key={s.name} className="inline-flex items-center gap-0.5 text-xs font-bold" style={{ color: el ? FIVE_ELEMENTS[el].color : '#6b5b45' }}>
                      {s.name}
                      {s.brightness && <span className="text-[10px] font-normal text-[#8a7a62]">({s.brightness[0]})</span>}
                      {s.mutagen && <span className="rounded bg-son px-1 text-[9px] font-bold text-white">{s.mutagen}</span>}
                    </span>
                  );
                })
              ) : (
                <span className="text-xs italic text-[#8a7a62]">Vô chính diệu</span>
              )}
            </div>
            <div className="mt-auto flex items-center justify-between pt-1 text-[11px] text-[#786752]">
              <span>{p.minor.length} phụ tinh</span>
              <span className="font-semibold text-son">Chi tiết →</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default function ChartResult({chart}:{chart:ChartView}){
  const [selected,setSelected]=useState<string|null>('Mệnh');
  const [mobileView,setMobileView]=useState<'grid'|'cards'>('grid');
  const [overviewMore,setOverviewMore]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const sheetDialog=useRef<HTMLDialogElement>(null);
  const menh=chart.palaces.find(p=>p.name==='Mệnh');
  const body=chart.palaces.find(p=>p.isBody);
  const decade=chart.palaces.find(p=>p.isDecadalNow);

  const orderedPalaces = [...chart.palaces].sort((a, b) => {
    const ia = PALACE_ORDER.indexOf(a.name);
    const ib = PALACE_ORDER.indexOf(b.name);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  function selectOnPage(name: string) {
    setSelected(name);
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && !dialog.current?.open) {
      sheetDialog.current?.showModal();
    }
  }

  function stepPalace(delta: number) {
    const idx = orderedPalaces.findIndex((p) => p.name === selected);
    const nextIdx = ((idx === -1 ? 0 : idx) + delta + orderedPalaces.length) % orderedPalaces.length;
    setSelected(orderedPalaces[nextIdx].name);
  }

  const currentPalaceIndex = Math.max(0, orderedPalaces.findIndex((p) => p.name === selected));

  return (
    <main className="chart-page mx-auto max-w-6xl px-4 py-6">
      <TrackChartCreated/><div className="chart-page-heading no-print"><div><p className="site-eyebrow">LÁ SỐ CỦA BẠN</p><h1>Khám phá lá số Tử Vi</h1></div><p>Chọn một cung để xem các sao và lớp vận hạn.</p></div>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <a href="/" className="btn-outline">← Lập lá số khác</a><a href="#mo-bai-luan" className="btn">Đọc luận giải của tôi →</a>
        <div className="text-xs text-[#8a7a62]">
          Viền vàng: cung Lưu niên Mệnh năm {chart.year} · Số đỏ: đại hạn đang đi
        </div>
      </div>
      <section className="chart-overview" aria-labelledby="chart-overview-title">
        <p className="site-eyebrow">BẮT ĐẦU ĐỌC LÁ SỐ</p><h2 id="chart-overview-title">Nhìn nhanh lá số của bạn</h2>
        <dl><div><dt>Cung Mệnh</dt><dd>{menh?.major.length?menh.major.map(s=>s.name).join(', '):'Vô chính diệu'}{menh&&<span>Tại {menh.branch}</span>}</dd></div><div><dt>Thân cư</dt><dd>{body?.name||'—'}<span>Đọc cùng cung Mệnh</span></dd></div><div><dt>Đại hạn năm {chart.year}</dt><dd>{decade?`${decade.decadal[0]}–${decade.decadal[1]} tuổi`:'Chưa có trong phạm vi lá số'}{decade&&<span>Tại cung {decade.name}</span>}</dd></div></dl>
        <p className="hidden sm:block">Đây là các mốc trên lá số. Đọc phần tổng quan bên dưới để hiểu cách các sao và cung phối hợp.</p>
        <button
          type="button"
          className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-son underline underline-offset-4 sm:hidden"
          aria-expanded={overviewMore}
          aria-controls="chart-overview-highlights"
          onClick={() => setOverviewMore((v) => !v)}
        >
          {overviewMore ? 'Thu gọn 3 điểm cốt lõi ↑' : 'Xem nhanh 3 điểm cốt lõi ↓'}
        </button>
        <div id="chart-overview-highlights" className={`${overviewMore ? 'mt-2 grid' : 'hidden'} sm:mt-4 sm:grid border-t border-[#ebdcc7] pt-3 grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs`}>
          <div className="rounded-lg bg-[#fffdfa] border border-[#e8dcc8] p-2.5">
            <span className="font-bold text-son block">✦ Cốt cách bản mệnh</span>
            <span className="text-[#5c4a35] mt-0.5 block leading-relaxed">
              Mệnh đóng tại {chart.menhBranch}, chủ tinh {menh?.major.map(s=>s.name).join(' & ')||'Vô chính diệu'}; định hình tố chất và tư duy cốt lõi.
            </span>
          </div>
          <div className="rounded-lg bg-[#fffdfa] border border-[#e8dcc8] p-2.5">
            <span className="font-bold text-son block">✦ Cung vị trợ lực (Thân)</span>
            <span className="text-[#5c4a35] mt-0.5 block leading-relaxed">
              Thân cư {body?.name||'Mệnh'} tại {chart.thanBranch}; điểm tựa hành động và cơ duyên phát triển về sau.
            </span>
          </div>
          <div className="rounded-lg bg-[#fffdfa] border border-[#e8dcc8] p-2.5">
            <span className="font-bold text-son block">✦ Trọng tâm năm {chart.year}</span>
            <span className="text-[#5c4a35] mt-0.5 block leading-relaxed">
              {decade ? `Đang trong đại hạn ${decade.decadal[0]}–${decade.decadal[1]} tuổi tại ${decade.name}` : `Xem lưu niên năm ${chart.year}`}; giai đoạn cần định hình chiến lược.
            </span>
          </div>
        </div>
      </section>
      <div className="chart-tools no-print">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="inline-flex rounded-xl border border-[#d8c5a6] bg-[#f5ecdc] p-1 lg:hidden" role="group" aria-label="Chế độ xem lá số trên điện thoại">
            <button
              type="button"
              aria-pressed={mobileView === 'grid'}
              onClick={() => setMobileView('grid')}
              className={`min-h-[40px] flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${mobileView === 'grid' ? 'bg-son text-white shadow-sm' : 'text-[#5c4a35]'}`}
            >
              Bàn lá số 4×4
            </button>
            <button
              type="button"
              aria-pressed={mobileView === 'cards'}
              onClick={() => setMobileView('cards')}
              className={`min-h-[40px] flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${mobileView === 'cards' ? 'bg-son text-white shadow-sm' : 'text-[#5c4a35]'}`}
            >
              Thẻ 12 cung (dễ đọc)
            </button>
          </div>
          <p>{mobileView === 'cards' ? 'Chạm vào từng thẻ cung để mở bảng sao và đại hạn chi tiết.' : 'Vuốt ngang để xem đủ 12 cung. Chạm một cung để mở chi tiết.'}</p>
        </div>
        <div className="chart-tools-actions">
          <button type="button" className="btn-outline" onClick={() => exportChartAsPng(chart)}>
            Tải ảnh lá số <span aria-hidden="true">⤓</span>
          </button>
          <ShareWidget
            title={`Lá số Tử Vi ${chart.input.name || ''}`}
            text={`Cung Mệnh tại ${chart.menhBranch}, Thân cư ${chart.thanBranch} · Năm xem hạn ${chart.year}`}
            label="Chia sẻ"
          />
          <button type="button" className="btn-outline" onClick={()=>dialog.current?.showModal()} aria-haspopup="dialog">
            Phóng to lá số <span aria-hidden="true">⤢</span>
          </button>
        </div>
      </div>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className={mobileView === 'cards' ? 'hidden min-w-0 lg:block' : 'min-w-0'}>
          <ChartBoard chart={chart} selected={selected} onSelect={selectOnPage} />
        </div>
        {mobileView === 'cards' && (
          <MobilePalaceCards palaces={orderedPalaces} selected={selected} onSelect={selectOnPage} />
        )}
        <aside className="chart-detail no-print">
          <PalaceDetail chart={chart} name={selected} />
        </aside>
      </div>
      <StarCatalogSheet chart={chart} />
      <MonthlyTransitView chart={chart} />
      <div className="mt-6"><FreePreview input={chart.input}/></div>
      <div id="mo-bai-luan" tabIndex={-1} className="mt-6 scroll-mt-5"><Reading input={chart.input}/></div>
      <div className="mt-6"><PatternsCard patterns={chart.patterns}/></div>

      <dialog
        ref={sheetDialog}
        className="palace-sheet no-print"
        aria-labelledby="palace-sheet-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        onClick={(event) => {
          const el = event.currentTarget;
          if ((event.target === el && isOutsideDialog(event, el)) || (event.target instanceof Element && event.target.closest('a[href^="#"]'))) {
            el.close();
          }
        }}
      >
        <div className="palace-sheet-header">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8c6729]">Chi tiết cung · {currentPalaceIndex + 1}/12</span>
            <h2 id="palace-sheet-title" className="font-serif text-lg font-bold text-son">Cung {selected || 'Mệnh'}</h2>
          </div>
          <button type="button" className="btn-outline min-h-[44px] px-3 py-1.5 text-xs" onClick={() => sheetDialog.current?.close()} autoFocus>
            Đóng <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="palace-sheet-body">
          <PalaceDetail chart={chart} name={selected} onAnchorClick={() => sheetDialog.current?.close()} />
        </div>
        <div className="palace-sheet-nav">
          <button type="button" className="btn-outline min-h-[44px] flex-1 text-xs" onClick={() => stepPalace(-1)}>
            ← Cung trước
          </button>
          <button type="button" className="btn-outline min-h-[44px] flex-1 text-xs" onClick={() => stepPalace(1)}>
            Cung sau →
          </button>
        </div>
      </dialog>

      <dialog
        ref={dialog}
        className="chart-dialog"
        aria-labelledby="expanded-chart-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        onClick={event=>{
          const el = event.currentTarget;
          if((event.target===el && isOutsideDialog(event, el))||(event.target instanceof Element&&event.target.closest('a[href^="#"]')))el.close();
        }}
      >
        <div className="chart-dialog-heading"><div><h2 id="expanded-chart-title">Lá số 12 cung</h2><p>Vuốt ngang để xem các cung. Chọn cung để đọc chi tiết ngay bên dưới.</p></div><button type="button" className="btn-outline" onClick={()=>dialog.current?.close()} autoFocus>Đóng <span aria-hidden="true">×</span></button></div>
        <ChartBoard chart={chart} selected={selected} onSelect={setSelected}/>
        <div className="chart-detail"><PalaceDetail chart={chart} name={selected}/></div>
      </dialog>
    </main>
  );
}
