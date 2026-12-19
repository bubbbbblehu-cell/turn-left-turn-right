import { useEffect, useRef, type PointerEvent } from "react";

const hello:Record<string,string>={
  "berlin-ampelmann":"Na, alles klar?", "london-pride":"You alright?",
  "vienna-couples":"Servus!", "prague-ztohoven":"Ahoj!",
  "utrecht-miffy":"Hoi!", "mainz-det":"Gude!", "munich-pumuckl":"Grüß dich!",
  "rotterdam-panda":"Hé, hoi!", "edinburgh-pride":"Hiya!",
  "trier-marx":"Hallo!", "wellington-carmen":"Kia ora!",
  "hameln-pied-piper":"Moin!", pingtung:"呷飽未？", melbourne:"G’day, mate!",
  bonn:"Tach!", aarhus:"Hej!", odense:"Hejsa!", friedberg:"Ei Gude!"
};
function pose(button:HTMLElement,x:number,y:number,angle=0){
  const home=button.parentElement!.getBoundingClientRect();
  return `translate(${x-home.left-25}px,${y-home.top-25}px) rotate(${angle}deg)`;
}
function companion(root:HTMLElement,actor:HTMLElement,x:number,y:number){
  let target:HTMLElement|undefined, distance=65;
  for(const other of root.querySelectorAll<HTMLElement>(".guest button")){
    if(other===actor)continue;
    const rect=other.getBoundingClientRect();
    const d=Math.hypot(rect.left+rect.width/2-x,rect.top+rect.height/2-y);
    if(d<distance){distance=d;target=other}
  }
  return target;
}

export function useEncounter(say:(line:{id:string;text:string}|null)=>void,reset:number,running:boolean){
  const drag=useRef<{actor:HTMLElement;pointer:number;x:number;y:number;moving:boolean;original:string;target?:HTMLElement} | null>(null);
  const cancel=useRef<()=>void>(()=>{});
  const skipClick=useRef(false);
  useEffect(()=>{
    function stop(){
      cancel.current();
      const d=drag.current;
      if(d){
        d.target?.removeAttribute("data-near");
        d.actor.style.transform=d.original;
        d.actor.removeAttribute("data-lift");
        drag.current=null;
      }
    }
    window.addEventListener("resize",stop);
    return ()=>{stop();window.removeEventListener("resize",stop)};
  },[reset,running]);

  function down(e:PointerEvent<HTMLElement>){
    if(!e.isPrimary||e.button!==0||running)return;
    skipClick.current=false;
    const actor=(e.target as Element).closest<HTMLElement>(".guest button");
    if(!actor)return;
    actor.setPointerCapture(e.pointerId);
    drag.current={actor,pointer:e.pointerId,x:e.clientX,y:e.clientY,moving:false,original:actor.style.transform};
  }
  function move(e:PointerEvent<HTMLElement>){
    const d=drag.current;
    if(!d||d.pointer!==e.pointerId)return;
    if(!d.moving){
      if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;
      cancel.current();
      say(null);
      d.moving=skipClick.current=true;
      d.actor.dataset.lift="true";
    }
    d.x=Math.min(innerWidth-28,Math.max(28,e.clientX));
    d.y=Math.min(e.currentTarget.getBoundingClientRect().top-22,Math.max(35,e.clientY));
    d.actor.style.transform=pose(d.actor,d.x,d.y-9);
    const next=companion(e.currentTarget,d.actor,d.x,d.y);
    if(d.target!==next){
      d.target?.removeAttribute("data-near");
      d.target=next;
      if(next)next.dataset.near="true";
    }
  }
  function end(e:PointerEvent<HTMLElement>){
    const d=drag.current;
    if(!d||d.pointer!==e.pointerId)return;
    drag.current=null;
    if(!d.moving)return;
    const {actor,target}=d;
    target?.removeAttribute("data-near");
    actor.removeAttribute("data-lift");
    const lifted=actor.style.transform;
    actor.style.transform=d.original;
    if(e.type!=="pointerup")return;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rect=target?.getBoundingClientRect();
    const cx=rect?Math.max(62,Math.min(innerWidth-62,rect.left+rect.width/2)):d.x;
    const cy=Math.max(68,Math.min(e.currentTarget.getBoundingClientRect().top-32,rect?rect.top+rect.height/2:d.y+38));
    const pair=target?[actor,target]:[actor];
    const ids=pair.map(b=>b.parentElement!.dataset.guest!);
    const heart=ids.includes("pingtung")||ids.includes("vienna-couples");
    const music=ids.includes("hameln-pied-piper");
    const duration=target?2740:800;
    const animations=pair.map((button,i)=>{
      button.dataset.meeting="true";
      const sign=i?1:-1;
      const x=target?cx+sign*29:d.x;
      const at=(lift=0,angle=0)=>({transform:pose(button,x,cy-lift,angle)});
      const frames=target?[
        {transform:i?getComputedStyle(button).transform:lifted},at(),at(6),at(),
        ...[0,1].flatMap(turn=>[at(turn===i?10:2,sign*(music?18:10)),at(),at(),at(),at()]),
        at(),at()
      ]:[{transform:i?getComputedStyle(button).transform:lifted},at(),at(11),at(),at(3),at()];
      return button.animate(reduced?[at(),at()]:frames,{duration,fill:"forwards",easing:"linear"});
    });
    const timers:number[]=[];
    if(target){
      if(heart||music)actor.dataset.charm=heart?"♥":"♫";
      ids.forEach((id,i)=>timers.push(window.setTimeout(()=>say({id,text:hello[id]??"Hi!"}),300+1050*i)));
    }
    function clear(){
      timers.forEach(clearTimeout);
      animations.forEach(a=>a.cancel());
      pair.forEach(b=>{delete b.dataset.meeting;delete b.dataset.charm});
      cancel.current=()=>{};
    }
    cancel.current=clear;
    timers.push(window.setTimeout(()=>{
      if(target)say(null);
      const positions=pair.map(b=>getComputedStyle(b).transform);
      clear();
      if(!reduced){
        const returns=pair.map((button,i)=>
          button.animate([{transform:positions[i]},{}],{duration:520,easing:"ease-in-out"}));
        cancel.current=()=>returns.forEach(a=>a.cancel());
      }
    },duration));
  }
  return {onPointerDown:down,onPointerMove:move,onPointerUp:end,onPointerCancel:end,onLostPointerCapture:end,
    onClickCapture(e:React.MouseEvent<HTMLElement>){
      if(skipClick.current&&e.detail){e.stopPropagation();skipClick.current=false}
      else if((e.target as Element).closest("button"))cancel.current();
    }};
}
