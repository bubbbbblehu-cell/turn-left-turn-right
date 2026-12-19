"use client";

import { useEffect, useRef, useState } from "react";
import { SignalEarth, storyCount, signalStories } from "../signal-earth";
import "./walk.css";
import "./street.css";
import {useEncounter} from "./encounter";
import { journey } from "./journey";
import { GuestWalker, LightPhoto, type Guest } from "./guests";

const signals = [
  { name:"柏林", file:"berlin-green", crop:[0,0,260,260], speed:104, stride:34, facing:1 },
  { name:"纽约", file:"new-york", crop:[14,21,25,42], speed:158, stride:41, facing:1 },
  { name:"东京", file:"tokyo", crop:[120,585,260,345], speed:76, stride:25, facing:-1 }
] as const;

// Isolate the original lit pictogram from its housing at high resolution.
async function sprite(index:number) {
  const {file,crop}=signals[index];
  const img=new Image();
  img.src="/characters/"+file+".svg";
  await img.decode();
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=192;
  const ctx=canvas.getContext("2d")!;
  const width=192*crop[2]/crop[3];
  ctx.drawImage(img,crop[0],crop[1],crop[2],crop[3],(192-width)/2,0,width,192);
  const data=ctx.getImageData(0,0,192,192);
  for(let i=0;i<data.data.length;i+=4){
    const p=data.data;
    if(index && p[i]<200) p[i+3]=0;
    p[i]=p[i+1]=p[i+2]=255;
  }
  ctx.putImageData(data,0,0);
  return canvas;
}

function Walker({index,free}:{index:number;free:boolean}){
  const actor=useRef<HTMLButtonElement>(null);
  const picture=useRef<HTMLCanvasElement>(null);
  const [out,setOut]=useState(false);
  const [ready,setReady]=useState(false);
  const [failed,setFailed]=useState(false);
  const start=useRef(0);
  const jump=useRef(-1000);
  const signal=signals[index];
  useEffect(()=>{
    let trip:ReturnType<typeof journey>|undefined;
    let alive=true, frame=0;
    sprite(index).then(source=>{
      if(!alive)return;
      const button=actor.current!;
      const ctx=picture.current!.getContext("2d")!;
      ctx.drawImage(source,0,0);
      setReady(true);
      if(!out)return;
      const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;

      if(free)trip=journey(button,index,signal.speed);
      function animate(now:number){
        const t=Math.max(0,(now-start.current)/1000);
        const origin=button.parentElement!;
        const road=origin.parentElement!;
        const left=road.offsetWidth<=900?30:Math.max(450,road.offsetWidth*.31);
        const right=road.offsetWidth-29;
        const x0=origin.offsetLeft+origin.offsetWidth/2;
        const distance=right-left;
        const travel=Math.max(0,t-.62)*signal.speed;
        const landing=road.offsetWidth<=900 ? Math.min(distance-10,x0-left-24) : 22+index*34;
        const offset=(landing+travel)%(2*distance);
        const dir=offset<distance?1:-1;
        const enter=Math.min(1,t/.62);
        let phase=travel/signal.stride*Math.PI;
        const hop=Math.max(0,1-Math.abs(now-jump.current-260)/260);
        const x=left+Math.min(offset,2*distance);
        const ground=road.clientHeight-origin.offsetTop-origin.offsetHeight/2-29;
        const y=ground*enter-28*Math.sin(enter*Math.PI)-4*Math.abs(Math.sin(phase))-34*hop*(2-hop);
        const scale=1+.32*enter;
        if(trip)phase=trip.move(t,hop*(2-hop),reduced);
        else button.style.transform=reduced?
          `translate(${left+distance*(.12+index*.37)-x0}px,${ground}px)`:
          `translate(${(x-x0)*enter}px,${y}px) scale(${scale*dir*signal.facing},${scale})`;
        if(reduced)return;
        ctx.clearRect(0,0,192,192);
        // Keep the upper silhouette intact. Swing each leg through the hip.
        ctx.drawImage(source,0,0,192,105,0,0,192,105);
        for(const side of [-1,1]){
          const sx=side<0?0:96;
          ctx.save();
          ctx.translate(96,105);
          ctx.rotate(side*(1-Math.cos(phase))*(index===0?.37:.18));
          ctx.drawImage(source,sx,105,96,87,sx-96,0,96,87);
          ctx.restore();
        }
        frame=requestAnimationFrame(animate);
      }
      frame=requestAnimationFrame(animate);
    }).catch(()=>{if(alive)setFailed(true)});
    return ()=>{alive=false;trip?.dispose();cancelAnimationFrame(frame)};
  },[out,index,signal,free]);
  return <div className="lamp">
    <button disabled={!ready} aria-pressed={out} aria-label={(out?"召回":"放出")+signal.name+"小人"} onClick={()=>{
      start.current=performance.now();
      if(out)actor.current!.style.transform="";
      setOut(!out);
    }}>{failed?"不可用":out?"↩":""}</button>
    <button ref={actor} className="pedestrian" hidden={!out && !ready} tabIndex={out?0:-1} aria-hidden={!out} aria-label={signal.name+"跳一下"} onClick={()=>jump.current=performance.now()}>
      <canvas ref={picture} width="192" height="192"/>
    </button>
    <span>{signal.name}</span>
  </div>;
}

const lines:Record<string,string>={
  "berlin-ampelmann":"进不了夜店？我这儿放行。",
  "london-pride":"请小心，工资和房租之间的空隙。",
  "vienna-couples":"手给我。没说要对你笑。",
  "prague-ztohoven":"卡夫卡上班，我蹲班。",
  "utrecht-miffy":"耳朵算车高吗？",
  "mainz-det":"广告结束了，我还没下班。",
  "munich-pumuckl":"隐身失败，头发又亮了。",
  "rotterdam-panda":"猫没来，爪打卡了。",
  "edinburgh-pride":"八月的爱丁堡，连路口都在演。",
  "trier-marx":"全世界的行人，等一个灯。",
  "wellington-carmen":"伞先到古巴街了，我还在等灯。",
  "hameln-pied-piper":"我一吹，导航就说跟着走。",
  pingtung:"屏东这么热，你还让我跪多久？",
  melbourne:"等了个红灯，换了三个季节。",
  bonn:"命运敲了四下。外卖放门口了。",
  aarhus:"维京人也得找停车位。",
  odense:"国王过街了。衣服没来。",
  friedberg:"胯过了，脚还在这边。",
};

const morePhotos:Record<string,{url:string;label:string}>={
  bonn:{url:"https://meikemeilen.de/streetart-in-bonn-wuerdigt-beethoven/",label:"看贝多芬正面照 ↗"},
  friedberg:{url:"https://www.fnp.de/lokales/wetteraukreis/friedberg-ort28695/elvis-ampel-friedberg-hueftschwung-gruen-10806342.html",label:"看猫王舞步特写 ↗"}
};

function Speech({id,text}:{id:string;text:string}){
  const bubble=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const el=bubble.current!;
    const speaker=el.closest(".walk-demo")?.querySelector<HTMLElement>('[data-guest="'+id+'"] .pedestrian');
    if(!speaker)return;
    let frame=0;
    const width=el.offsetWidth;
    function follow(){
      const r=speaker!.getBoundingClientRect();
      const center=r.left+r.width/2;
      const x=Math.min(innerWidth-width-8,Math.max(8,center-width/2));
      const below=r.top<52;
      el.classList.toggle("below",below);
      el.style.setProperty("--tip",Math.min(width-16,Math.max(12,center-x))+"px");
      el.style.transform="translate("+x+"px,"+(below?r.bottom+4:r.top-44)+"px)";
      frame=requestAnimationFrame(follow);
    }
    follow();
    return ()=>cancelAnimationFrame(frame);
  },[id,text]);
  return <div className="speech" role="status" ref={bubble}>{text}</div>;
}

// Short captions for the walkers, without the archive's animation instructions.
const captions:Record<string,string>={
  "berlin-ampelmann":"认出那顶宽檐帽了吗？红灯时，他张开双臂拦住行人，绿灯时，他迈开大步。两德统一后，这位来自东德的行人灯小人留在了柏林街头。",
  "london-pride":"伦敦为骄傲节设计了七种图案。特拉法加广场附近约五十盏绿灯里，有人牵着手过街，也能看到不同的性别符号。",
  "prague-ztohoven":"艺术团体 Ztohoven 悄悄换掉了街头的行人图案。有人拄着拐杖，有人干脆躺下了。这些出格的姿势来自一次街头艺术行动。",
  "edinburgh-pride":"爱丁堡骄傲游行期间，沿途三十五盏绿灯换上四种图案。只有在游行封路的那段时间里，行人才能遇见它们。",
  "utrecht-miffy":"米菲的创作者迪克·布鲁纳来自乌得勒支。在这里等红灯时，可以和米菲一起看灯箱下方的白色光点一格格熄灭。",
  pingtung:"在屏东，同一个路口就能看完一场求婚。红灯时，小人单膝跪地。等灯转绿，你就知道对方的回答了。两个人牵着手，一起走过马路。",
  melbourne:"在弗林德斯街车站外，绿灯亮起时，迈步过街的剪影穿着裙子。这个小变化提醒人们，画一个代表所有行人的符号时，我们习惯画成谁？",
  bonn:"看看灯里那一头蓬松的头发。波恩把出生在这里的贝多芬画成了简洁的肖像，让行人在路口也能认出这位作曲家。",
  odense:"欧登塞是安徒生的故乡。这里的绿灯把童话作家的身影留在了路口，每当行人出发，他也跟着走一段。",
  aarhus:"看看绿灯小人的手里，他过街还带着一把小斧头。奥胡斯用这个细节，让人一眼认出维京人的身影。",
  friedberg:"弗里德贝格把猫王的招牌舞姿放进了行人灯。绿灯亮起，路人往前走，灯里的他却像踩着节拍跳起舞来。"
};

function StoryDialog({story,dismiss}:{story:typeof signalStories[number];dismiss:()=>void}){
  const photo=morePhotos[story.id];
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={ref} className="walker-story" aria-labelledby="walker-title"
    onCancel={dismiss} onKeyDown={e=>e.stopPropagation()}
    onClick={e=>{if(e.target===e.currentTarget)dismiss()}}>
    <article>
      <header><span>{story.country} / {story.city}　·　{story.period}</span>
        <button type="button" aria-label="关闭故事" onClick={dismiss}>×</button>
      </header>
      <h2 id="walker-title">{story.id==="berlin-ampelmann"?"柏林的宽檐帽小人":story.title}</h2>
      <figure>
        <img src={story.image} alt={story.city+"的行人信号灯"}/>
        <figcaption>
          <svg aria-hidden="true" viewBox="0 0 82 44" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M78 39C74 18 55 9 45 18C34 28 57 34 51 19Q43 3 4 12M14 3L4 12L16 17"/>
          </svg>
          {lines[story.id]}
        </figcaption>
      </figure>
      <div className="walker-copy">
        <p>{captions[story.id]??story.summary+story.detail}</p>
        {photo&&<a className="more-photo" href={photo.url} target="_blank" rel="noreferrer">{photo.label}</a>}
        <footer><small>{story.credit}</small><a href={story.sourceUrl} target="_blank" rel="noreferrer">查看出处 ↗</a></footer>
      </div>
    </article>
  </dialog>;
}

export default function WalkExperience({defaultDiscover=false}:{defaultDiscover?:boolean}){
  const [story,setStory]=useState<typeof signalStories[number]>();
  const [free,setFree]=useState(false);
  const [discover,setDiscover]=useState(defaultDiscover);
  const [replay,setReplay]=useState(0);
  const [guests,setGuests]=useState<Guest[]>([]);
  useEffect(()=>{
    const params=new URLSearchParams(location.search);
    const exploring=defaultDiscover || params.has("discover");
    setFree(exploring || params.has("roam"));
    setDiscover(exploring);
    if(exploring && params.has("story")){
      setStory(signalStories.find(item=>item.id===params.get("story")));
    }
  },[defaultDiscover]);
  // Warm the small photos two at a time. A direct click has higher priority.
  useEffect(()=>{
    if(!discover || (navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData)return;
    const ids=["berlin-ampelmann",...signalStories.map(s=>s.id).filter(id=>id!=="berlin-ampelmann"),"pingtung-walk"];
    let stopped=false;
    function next(){
      const id=ids.shift();
      if(!id||stopped)return;
      const img=new Image();
      img.fetchPriority="low";
      img.onload=img.onerror=next;
      img.src=`/signal-thumbs/${id}.webp`;
    }
    const timer=setTimeout(()=>{next();next()},150);
    return ()=>{stopped=true;clearTimeout(timer)};
  },[discover]);
  const [queue,setQueue]=useState<string[]>([]);
  const [failed,setFailed]=useState(false);
  const [speech,setSpeech]=useState<{id:string;text:string}|null>(null);
  const running=queue.length>0;
  const encounter=useEncounter(setSpeech,replay,running);
  const complete=guests.length===storyCount;
  const [seen,markSeen]=useState<Set<string>>(()=>new Set());
  function viewSignal(id:string){
    markSeen(current=>current.has(id)?current:new Set([...current,id]));
  }
  useEffect(()=>{if(story)viewSignal(story.id)},[story]);
  const found=new Set(guests.map(g=>g.story.id));
  function speak(id:string,text=lines[id]){
    setSpeech({id,text});
  }
  useEffect(()=>{
    if(!speech)return;
    const timer=setTimeout(()=>setSpeech(null),2700);
    return ()=>clearTimeout(timer);
  },[speech]);
  useEffect(()=>{
    const last=guests.at(-1);
    if(!last||running)return;
    const timer=setTimeout(()=>setSpeech(current=>current??{id:last.story.id,text:lines[last.story.id]}),1150);
    return ()=>clearTimeout(timer);
  },[guests,running]);
  function join(guest:Guest){
    setGuests(current=>{
      const old=current.find(g=>g.story.id===guest.story.id);
      return [...current.filter(g=>g!==old),{...guest,slot:old?.slot??current.length}];
    });
  }
  function finish(id:string){
    setQueue(q=>q.filter(item=>item!==id));
  }
  const parade=running?<div className="parade" onPointerDown={e=>e.stopPropagation()}>
    {queue.slice(0,3).map(id=>{
      const story=signalStories.find(s=>s.id===id)!;
      return <LightPhoto key={id} story={story} opening={false} invited={false}
        delay={420+signalStories.indexOf(story)%3*170}
        onFailure={()=>{setFailed(true);finish(id)}}
        release={guest=>{join(guest);finish(id)}}/>;
    })}
  </div>:null;
  return <div className={discover?"walk-demo roam discover"+(running||guests.length>6?" grouped":"")+(running?" gathering":""):free?"walk-demo roam":"walk-demo"}>
    <SignalEarth specialOnly={discover} seen={seen} parade={parade} replay={replay} renderPhoto={(story,close,opening)=>
      <LightPhoto onView={viewSignal} opening={opening} key={story.id+replay} story={story} invited={guests.length>0} release={guest=>{
        join(guest);
        close();
      }}/>}/>
    {story&&<StoryDialog story={story} dismiss={()=>setStory(undefined)}/>}
    <section className="road" aria-label="行人灯试玩" {...encounter}
      onPointerOver={event=>{
        if(event.pointerType!=="mouse"||running||event.currentTarget.querySelector("[data-meeting]"))return;
        const walker=(event.target as HTMLElement).closest<HTMLElement>("[data-guest]");
        if(walker?.dataset.guest&&!(event.relatedTarget instanceof Node&&walker.contains(event.relatedTarget)))speak(walker.dataset.guest);
      }}
      onFocus={event=>{
        const id=event.target.closest<HTMLElement>("[data-guest]")?.dataset.guest;
        if(id&&!running)speak(id);
      }}>
      {discover?<><div aria-live="polite" className="hint"><small>已唤醒</small>{guests.length} / {storyCount}</div>
        <div className="walk-tip" role="status">
          <span className="map-tip">{running?"绿灯亮了，大家出发！":failed&&!complete?"有照片没加载好，再试一次吧":complete?(seen.size===storyCount?"十八座城，星星都亮了！":"轻点读故事，拖到伙伴身边打招呼"):guests.length>1?"轻点读故事，拖到伙伴身边打招呼":"点空心星看照片，点小人读故事"}</span>
          <span className="photo-tip">轻点照片，让信号跳出来</span>
        </div>
        <button className="wake" disabled={running||complete} onClick={()=>{
          setSpeech(null);setFailed(false);
          setQueue(signalStories.filter(s=>!found.has(s.id)).map(s=>s.id));
        }}>{running?"唤醒中…":complete?"全部到齐 ✓":"全部唤醒"}</button>

        {speech&&!running&&!story&&<Speech {...speech}/>}
        {guests.map((guest,i)=><GuestWalker grouped={running||guests.length>6} onStory={()=>{setSpeech(null);setStory(signalStories.find(s=>s.id===guest.story.id))}} key={guest.story.id} guest={guest} total={storyCount} guide={i===guests.length-1}/>)}
        <button className="restart" onClick={()=>{setQueue([]);setFailed(false);setSpeech(null);setGuests([]);markSeen(new Set());setReplay(n=>n+1)}}>重新探索 ↺</button></>:<>
      <p>{free?"让小人逛逛主页":"放小人出来玩"}<small>点灯放出或召回 · 点小人跳跃</small></p>
      {signals.map((s,i)=><Walker key={s.file} index={i} free={free}/>)}
      {free&&<button className="release" onClick={e=>{const lamps=e.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>(".lamp button:first-child");const active=Array.from(lamps).every(l=>l.ariaPressed==="true");lamps.forEach(l=>{if(active||l.ariaPressed==="false")l.click()})}}>一起出发 / 召回</button>}
      </>}
      <i aria-hidden="true"/>
    </section>
  </div>;
}
