export default function AlmanacCautions({cautions}:{cautions?:string[]}){
  if(!cautions?.length)return null;
  return <aside className="day-folklore-note" aria-label="Lưu ý dân gian riêng">
    <b>Lưu ý dân gian</b>{cautions.map(text=><p key={text}>{text}</p>)}
  </aside>;
}
