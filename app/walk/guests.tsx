"use client";

import {useEffect,useRef,useState} from "react";
import {journey} from "./journey";

import {bounds} from "./bounds";
import cropData from "./crops.json";

const crops:Record<string,number[]>=cropData;
type Story={id:string;city:string;image:string;title:string};
export type Guest={opening?:boolean;story:Story;mask:HTMLCanvasElement;x:number;y:number;size:number;slot:number};

function extract(photo:HTMLImageElement,id:string,box:number[]){
  const [x,y,w,h]=box;
  const width=w*photo.naturalWidth/220,height=h*photo.naturalHeight/220;
  const mask=document.createElement("canvas");
  const scale=160/Math.max(width,height);
  mask.width=Math.round(width*scale);
  mask.height=Math.round(height*scale);
  const ctx=mask.getContext("2d")!;
  ctx.drawImage(photo,x*photo.naturalWidth/220,y*photo.naturalHeight/220,width,height,0,0,mask.width,mask.height);
  const pixels=ctx.getImageData(0,0,mask.width,mask.height);
  const p=pixels.data;
  const red=id==="prague-ztohoven"||id==="utrecht-miffy";
  // Integrate the lit area across the LED pitch before rebuilding a soft edge.
  const profiles:Record<string,[number,number]>={
    "vienna-couples":[6,.081], "edinburgh-pride":[4,.13], "london-pride":[3,.25],
    "munich-pumuckl":[3,.23],"berlin-ampelmann":[3,.28],"utrecht-miffy":[2,.30],
    "hameln-pied-piper":[2,.24],odense:[3,.22],aarhus:[2,.36],bonn:[2,.46],
    "trier-marx":[3,.49],melbourne:[2,.42]
  };
  const [radius,cut]=profiles[id]??[2,.45];
  const {width:cols,height:rows}=mask;
  const alpha=new Float32Array(cols*rows),work=new Float32Array(alpha.length);
  for(let i=0;i<alpha.length;i++){
    const r=p[i*4],g=p[i*4+1],b=p[i*4+2],u=(i%cols+.5)/cols,v=(Math.floor(i/cols)+.5)/rows;
    let lit=g>100&&g>r*1.23||g>200&&b>160;
    switch(id){
      case "bonn":lit=Math.hypot((u-.5)*2.36,(v-.49)*2.36)<1&&g<61;break;
      case "friedberg":lit=r>146&&g>215;break;
      case "melbourne":lit=g>158&&g>r*1.2&&(v<.88||u<.39||u>.69);break;
      case "aarhus":lit=g>188&&b>148&&v<.93&&u>.08;break;
      case "berlin-ampelmann":lit=g>136&&b>100;break;
      case "pingtung":lit=g>148&&g>r*1.55&&g>b*1.3;break;
      case "rotterdam-panda":lit=g>155;break;
      case "wellington-carmen":lit=g>169&&b>150;break;
      case "mainz-det":lit=g>182&&r>85;break;
      case "trier-marx":lit=g>189&&b>98;break;
      case "edinburgh-pride":lit=g>183&&g>r*1.18;break;
      case "vienna-couples":lit=g>78&&g>r*1.2;break;
      default:if(red)lit=r>115&&r>g*1.22||r>208&&g>170;
    }
    alpha[i]=Number(lit);
  }
  for(let i=0;i<alpha.length;i++){
    for(let j=Math.max(-radius,-(i%cols));j<=Math.min(radius,cols-1-i%cols);j++)work[i]+=alpha[i+j];
  }
  for(let i=0;i<alpha.length;i++){
    let sum=0;
    for(let j=-radius;j<=radius;j++)sum+=work[i+j*cols]||0;
    const coverage=sum/((radius*2+1)**2);
    p[i*4]=red?196:4;p[i*4+1]=red?46:121;p[i*4+2]=red?57:84;
    p[i*4+3]=255*(.5+(coverage-cut)/Math.min(.26,cut));
  }
  ctx.putImageData(pixels,0,0);
  if(id==="melbourne")ctx.clearRect(0,rows*.955,cols*.19,rows*.05);
  if(id==="vienna-couples"){
    // The wide LED spacing leaves gaps even after filtering. Trace the two
    // facing figures and the small heart in normalized photo coordinates.
    ctx.clearRect(0,0,cols,rows);
    ctx.scale(cols/100,rows/100);
    ctx.fillStyle=ctx.strokeStyle="#047954";
    ctx.lineCap=ctx.lineJoin="round";
    for(const x of [32,66]){
      ctx.beginPath();ctx.arc(x,17,8,0,Math.PI*2);ctx.fill();
    }
    ctx.lineWidth=12;
    ctx.stroke(new Path2D("M30 32L27 56 12 78M28 55L35 65 29 82 M64 32L66 55 61 81M66 53L79 64 79 82"));
    ctx.fill(new Path2D("M59 29L47 58 79 62 69 29Z M49 14C31 3 49 0 49 6C54 -1 62 5 49 14"));
    ctx.lineWidth=6;
    ctx.stroke(new Path2D("M31 33L45 42 58 32M66 32L88 42"));
  }
  return mask;
}

export function LightPhoto({story,release,invited,opening,delay,onFailure,onView}:{onView?:(id:string)=>void;delay?:number;onFailure?:()=>void;opening:boolean;story:Story;release:(guest:Guest)=>void;invited:boolean}){
  const [ready,setReady]=useState(false);
  const [original,setOriginal]=useState(false);
  const [failed,setFailed]=useState(false);
  const proposal=story.id==="pingtung";
  const [walking,setWalking]=useState(false);
  const id=walking?"pingtung-walk":story.id;
  const trigger=useRef<HTMLButtonElement>(null);
  const overlay=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    if(!ready || !invited || matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const visitor=document.querySelector<HTMLElement>(".guest:has(.guide) .pedestrian");
    const photo=overlay.current?.parentElement;
    if(!visitor||!photo)return;
    const rect=photo.getBoundingClientRect();
    const home=visitor.parentElement!.getBoundingClientRect();
    const x=Math.max(0,rect.left-64)-home.left;
    const y=rect.top+rect.height*.52-home.top;
    const knock=visitor.animate([0,1,0,1,0].map(t=>({
      transform:"translate("+(x+t*9)+"px,"+(y-t*4)+"px) rotate("+(t*12)+"deg)"
    })),{duration:560,easing:"ease-in-out",iterations:Infinity});
    return ()=>knock.cancel();
  },[invited,ready]);
  useEffect(()=>{
    if(!ready||!(opening||walking||delay!==undefined))return;
    const timer=setTimeout(()=>trigger.current?.click(),walking?delay===undefined?950:550:delay??1100);
    return ()=>clearTimeout(timer);
  },[ready,opening,walking,delay]);
  return <button ref={trigger} type="button" className={"light-photo "+story.id+(walking?" walking":"")} aria-label={failed?"重新加载"+story.city+"照片":"放出"+story.city+"信号"} aria-busy={!ready&&!failed} disabled={!ready&&!failed}
    onClick={()=>{
      if(failed){setOriginal(false);setFailed(false);return}
      if(proposal&&!walking){setReady(false);setOriginal(false);setWalking(true);return}
      const mask=overlay.current!;
      const rect=mask.getBoundingClientRect();
      release({opening,story,mask,x:rect.left+rect.width/2,y:rect.bottom,size:Math.max(rect.width,rect.height)/40,slot:0});
    }}>
    {!ready&&<span className="photo-status" role="status">{failed?"加载失败，点此重试":"正在加载…"}</span>}
    {!failed&&<img fetchPriority="high" onError={()=>{
      if(!original)setOriginal(true);
      else if(onFailure)onFailure();
      else setFailed(true);
    }} key={id+String(original)} src={original?(walking?"/signal-stories/pingtung-walk.jpg":story.image):`/signal-thumbs/${id}.webp`} alt={story.title} onLoad={event=>{
      const photo=event.currentTarget;
      onView?.(story.id);
      const mask=overlay.current!;
      if(proposal&&!walking){setReady(true);return}
      const box=(!original&&crops[id])||bounds[story.id];
      const source=extract(photo,story.id,box);
      const [x,y,w,h]=box;
      const unit=Math.max(photo.naturalWidth,photo.naturalHeight);
      const rw=photo.naturalWidth/unit,rh=photo.naturalHeight/unit;
      // Keep the image and its clickable glyph in the same crop, even on resize.
      if(original&&!opening&&delay===undefined&&story.id!=="friedberg"){
        const aspect=photo.naturalWidth/photo.naturalHeight;
        const crop=Math.min(1,Math.max(.32,Math.max(w*aspect,h)/220*2.25));
        const height=Math.max(1,1/aspect)/crop;
        const width=height*aspect;
        const shift=(length:number,center:number)=>Math.min(0,Math.max(1-length,.5-length*center/220));
        const left=shift(width,x+w/2),top=shift(height,y+h/2);
        const place=(el:HTMLElement,l:number,t:number,a:number,b:number)=>{
          Object.assign(el.style,{left:l*100+"%",top:t*100+"%",width:a*100+"%",height:b*100+"%"});
        };
        place(photo,left,top,width,height);
        place(mask,left+width*x/220,top+height*y/220,width*w/220,height*h/220);
      }
      mask.width=source.width;mask.height=source.height;
      mask.getContext("2d")!.drawImage(source,0,0);
      if(!original||opening||delay!==undefined||story.id==="friedberg")Object.assign(mask.style,{left:((1-rw)/2+x/220*rw)*100+"%",top:((1-rh)/2+y/220*rh)*100+"%",width:w/220*rw*100+"%",height:h/220*rh*100+"%"});
      setReady(true);
    }}/> }
    <canvas ref={overlay} className={invited?"invited":""}/>
  </button>;
}

export function GuestWalker({guest,guide,total,onStory,grouped}:{grouped:boolean;onStory:()=>void;total:number;guest:Guest;guide:boolean}){
  const actor=useRef<HTMLButtonElement>(null);
  const image=useRef<HTMLCanvasElement>(null);
  const jump=useRef(-1000);
  useEffect(()=>{
    const {mask,slot,story}=guest;
    const ctx=image.current!.getContext("2d")!;
    const button=actor.current!;
    const speed=74+(slot*23)%67;
    const previous=button.style.transform?button.getBoundingClientRect():null;
    const launch=grouped&&previous?{...guest,x:previous.left+previous.width/2,y:previous.bottom,size:1}:guest;
    const trip=journey(button,slot%3,speed,launch,grouped?total:0);
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    let start=performance.now(),held=0;
    function hold(){if(!held)held=performance.now()}
    function resume(){if(held)start+=performance.now()-held;held=0}
    button.addEventListener("pointerenter",hold);
    button.addEventListener("pointerleave",resume);
    function keyboardHold(){if(button.matches(":focus-visible"))hold()}
    button.addEventListener("focus",keyboardHold);
    button.addEventListener("blur",resume);
    const symbol=/pride|panda|prague|bonn|friedberg|odense|trier|wellington|utrecht|aarhus|mainz/.test(story.id);
    let frame=0;
    function move(now:number){
      if((held||button.dataset.lift||button.dataset.near||button.dataset.meeting)&&!reduced){frame=requestAnimationFrame(move);return}
      const t=Math.max(0,now-start)/1000;
      const hop=Math.max(0,1-Math.abs(now-jump.current-240)/240);
      const phase=trip.move(t,hop*(2-hop),reduced);
      const w=mask.width,h=mask.height;
      ctx.clearRect(0,0,160,160);
      ctx.save();
      ctx.translate(80,153);
      ctx.scale(.91,.91);
      ctx.rotate((symbol?.08:.035)*Math.sin(phase));
      if(!symbol&&phase){
        const hip=Math.floor(h*.59);
        ctx.drawImage(mask,0,0,w,hip+5,-w/2,-h,w,hip+5);
        const pairs=(story.id==="vienna-couples"||story.id==="pingtung")?2:1;
        for(let n=0;n<pairs;n++){
          for(const side of [-1,1]){
            const x=(n+(side===1?.5:0))*w/pairs;
            ctx.save();
            ctx.translate((n+.5)*w/pairs-w/2,hip-h);
            ctx.rotate(side*.105*(1-Math.cos(phase+n)));
            ctx.drawImage(mask,x,hip,w/(2*pairs),h-hip,side===1?0:-w/(2*pairs),0,w/(2*pairs),h-hip);
            ctx.restore();
          }
        }
      }else ctx.drawImage(mask,-w/2,-h);
      ctx.restore();
      if(!reduced)frame=requestAnimationFrame(move);
    }
    move(start);
    return ()=>{trip.dispose();cancelAnimationFrame(frame);
      button.removeEventListener("pointerenter",hold);
      button.removeEventListener("pointerleave",resume);
      button.removeEventListener("focus",keyboardHold);
      button.removeEventListener("blur",resume);};
  },[guest,grouped,total]);
  return <div data-guest={guest.story.id} className={"lamp guest "+guest.story.id} style={{left:`clamp(26px, ${(guest.slot+.5)*100/total}%, calc(100% - 26px))`}}>
    <button className="pedestrian" data-fixed={/pride|bonn|friedberg|odense|trier|wellington|prague/.test(guest.story.id)} ref={actor} aria-haspopup="dialog" aria-label={"查看"+guest.story.city+"的信号故事"} onClick={()=>{
      jump.current=performance.now();
      onStory();
    }}>
      <canvas ref={image} width="160" height="160" className={guide?"guide":""}/>
    </button>
  </div>;
}
