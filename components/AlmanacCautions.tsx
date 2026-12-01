export default function AlmanacCautions({cautions}:{cautions?:string[]}){
  if(!cautions?.length)return null;
  return <aside className="day-folklore-note" aria-label="Lưu ý theo quan niệm dân gian">
    <b>Lưu ý theo dân gian</b>{cautions.map(text=><p key={text}>{text}</p>)}
  </aside>;
}
