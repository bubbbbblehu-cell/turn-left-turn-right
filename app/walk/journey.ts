type Spot = {x:number,y:number,angle:number}
const point=(x:number,y:number,angle=0):Spot=>({x,y,angle})

export function journey(button:HTMLElement,index:number,speed:number,launch?:{x:number;y:number;size:number;slot:number;opening?:boolean},groupSize=0) {
  const root=button.closest(".walk-demo")!;
  const box=(selector:string)=>root.querySelector(selector)?.getBoundingClientRect()??new DOMRect();
  const star=!groupSize&&launch?.opening?root.querySelector<HTMLElement>('[data-map-point="city-london"]'):null;
  const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let inviteTimer=0, stopTimer=0;
  if(star && !reducedMotion){
    inviteTimer=window.setTimeout(()=>star.classList.add("calling"),960);
    stopTimer=window.setTimeout(()=>star.classList.remove("calling"),6100);
  }
  function layout(){
    const lamp=button.parentElement!.getBoundingClientRect();
    const globe=box(".globe-shell"), title=box(".lyric-title"), search=box(".map-search");
    const road=box(".road"), bird=box(".street-detail b");
    const street=box(".street-detail i"), list=box(".city-shortcuts");
    const bottom=street.height?street.bottom-street.height*.27:road.top-5;
    const clamp=(x:number)=>Math.max(28,Math.min(innerWidth-28,x));
    const spot=(x:number,y:number,a=0)=>point(clamp(x),Math.max(52,Math.min(bottom,y)),a);
    const cx=globe.width?globe.left+globe.width/2:innerWidth*.6;
    const cy=globe.height?globe.top+globe.height/2:bottom*.55;
    const r=Math.max(0,Math.min(globe.width*.46,cy-60,bottom-cy));
    const orbit=(a:number)=>spot(cx+r*Math.sin(a),cy-r*Math.cos(a),a);
    const home=point(lamp.left+25,lamp.top+45);
    const first=spot(street.width?street.left+14:32,bottom), last=spot(bird.width?street.right-20:innerWidth-35,bottom);
    const t1=spot(title.left+12,title.top+3), t2=spot(title.left+Math.min(176,title.width-12),title.top+3);
    const s1=search.width?spot(search.left+16,search.top):t1,s2=search.width?spot(search.right-16,search.top):t2;
    const paths:{a:Spot,b:Spot,d:number,h:number,arc:boolean,steps:number}[]=[];
    let steps=0;
    let current=home;
    function go(to:Spot,h=0,d=0,arc=false){
      const length=Math.hypot(to.x-current.x,to.y-current.y);
      paths.push({a:current,b:to,h,d:d||Math.max(.15,length/speed),arc,steps});
      steps+=length;
      current=to;
    }
    const pause=(d:number)=>go(current,0,d);
    function globeWalk(dir:number){
      go(orbit(-dir*1.05),60,.84);
      for(let step=-11;step<=12;step++){
        go(orbit(step*dir*1.05/12),0,Math.max(.06,r*.0875/speed),true);
        if(step===0)pause(.65);
      }
    }
    if(groupSize&&launch){
      const compact=!list.width;
      const i=launch.slot;
      const seed=(i*7%13)/13;
      const size=Math.min(1.08,Math.max(.63,Math.min((bottom-title.bottom)/530,innerWidth/475)));
      const gap=42*size;
      const radius=Math.min(globe.width*.47,innerWidth*.45);
      const rim=(angle:number)=>spot(cx+radius*Math.sin(angle),cy-radius*Math.cos(angle),angle*.55);
      let from:Spot,to:Spot;
      if(i<5){
        // Stagger the walkers along the crossing, keeping the bird's end free.
        const start=street.width?street.left:innerWidth*.15;
        const lane=(street.width||innerWidth*.7)/5;
        from=spot(start+lane*(i+.24),bottom);
        to=spot(start+lane*(i+.76),bottom-4*seed);
      }else if(i<8){
        const angle=(i-6)*.52;
        from=rim(angle-.16);
        to=rim(angle+.16);
      }else if(i<12){
        const side=i%2?1:-1;
        const y=cy+radius*(i<10?-.33:.29);
        const margin=list.width?list.right+gap*.55:0;
        from=spot(Math.max(margin,cx+side*(radius+gap*.65)),y);
        to=spot(Math.max(margin,cx+side*(radius+gap*1.7)),y+gap*.6);
      }else if(i<14){
        const right=i===13;
        const x=right?title.right:title.left;
        const dir=right?1:-1;
        from=spot(x+dir*gap*.72,title.bottom);
        to=spot(x+dir*gap*1.85,title.bottom-9);
      }else if(!compact){
        const row=i-14;
        const y=list.top+list.height*(.15+row*.25);
        const x=list.left-gap*.4;
        from=spot(x,y);
        to=spot(x-gap*.9,y+gap*.33);
      }else{
        // On phones the index is hidden. Use the shoulders of the globe.
        const side=i%2?1:-1;
        const angle=i<16?.97:2.37;
        from=rim(side*(angle-.12));
        to=rim(side*(angle+.14));
      }
      if(i%3===1)[from,to]=[to,from];
      current=point(launch.x,launch.y);
      const intro=.6+seed*.31;
      go(from,34+seed*26,intro);
      const duration=.8+Math.hypot(to.x-from.x,to.y-from.y)/(48+seed*35);
      pause(.12+seed*.86);
      go(to,i%3===0?gap*.52:0,duration);
      pause(.38+seed*.95);
      go(from,i%3===1?gap*.44:0,duration*.84);
      pause(.3);
      return {home,paths,intro,total:paths.reduce((n,p)=>n+p.d,0),size};
    }
    const base=spot(street.width?street.left+street.width*(.18+.12*(launch?.slot??0)):home.x,bottom);
    if(launch){
      current=point(launch.x,launch.y);
      if(star && star.isConnected){
        go(base,36,.62);
        go(spot(base.x+30,bottom),7,.35);
        pause(.45);
        const rect=star.getBoundingClientRect();
        const x=rect.left+rect.width/2-30,y=rect.top+rect.height/2+20;
        go(spot(x-38,y),69,.65);
        go(spot(x,y),0,.31);
        for(let round=0;round<3;round++){
          for(let tap=0;tap<2;tap++){
            go(spot(x+9,y-3,.23),4,.14);
            go(spot(x,y),0,.14);
          }
          pause(1.04);
        }
      }
      const direction=launch.x<innerWidth/2?1:-1;
      if(!star)go(spot(launch.x+direction*65,Math.min(bottom,launch.y+90)),52+index*13,.46);
      go(base,28,.56);
      go(spot(base.x+direction*18,bottom),10,.18);
      go(base,3,.15);
    }else go(base,42,.48);
    const intro=paths.reduce((sum,p)=>sum+p.d,0);
    if(index===0){
      go(first);
      if(list.width){
        go(spot(list.left-32,list.bottom-12),25,.74);
        go(spot(list.left-30,list.top+30),28,1.35);
        pause(.6);
      }
      go(t1,44,.7);go(t2);pause(.85);globeWalk(1);go(last,25,.86);go(base);
    }else if(index===1){
      go(spot(cx,bottom));go(orbit(1.12),42,.66);
      go(s2,40,.74);go(s1);pause(.4);go(s2,30,.62);
      globeWalk(-1);go(base,50,.88);
    }else{
      go(last);globeWalk(-1);go(t2,30,.68);go(t1);pause(1.2);go(first,26,.88);go(base);
    }
    return {home,paths,intro,total:paths.reduce((n,p)=>n+p.d,0)};
  }
  let route=layout();
  const resize=new ResizeObserver(()=>{route=layout()});
  for(const selector of [".road",".globe-shell",".earth-workspace",".lyric-title",".map-search"])root.querySelectorAll(selector).forEach(node=>resize.observe(node));

  return {
    dispose:()=>{
      resize.disconnect();
      clearTimeout(inviteTimer);
      clearTimeout(stopTimer);
      star?.classList.remove("calling");
    },
    move(time:number,hop:number,reduced:boolean){
      const {paths,home,total,intro}=route;
      let t=time<intro?time:intro+(time-intro)%(total-intro);
      let dir=groupSize&&time>=intro?-Math.sign(paths[2].b.x-paths[2].a.x)||1:1;
      for(const {a,b,d,h,arc,steps} of paths){
        if(Math.abs(b.x-a.x)>.01)dir=Math.sign(b.x-a.x);
        if(t>d){t-=d;continue}
        const u=t/d, walking=!h&&a!==b;
        const phase=walking?(steps+t*speed)/32*Math.PI:0;
        const x=a.x+(b.x-a.x)*u;
        const y=a.y+(b.y-a.y)*u-h*4*u*(1-u)-hop*34-3*Math.abs(Math.sin(phase));
        const angle=arc?a.angle+(b.angle-a.angle)*u:a.angle*(1-u)+b.angle*u;
        const adult=route.size??(innerWidth<700?1:1.24);
        const size=launch?adult+(launch.size-adult)*Math.max(0,1-time/.38):adult;
        const target=reduced?paths[paths.length-1].b:point(x,y,angle);
        const bob=groupSize&&!reduced&&launch?Math.sin(time*3+launch.slot)*1.5:0;
        const dx=target.x-home.x,dy=Math.max(50,target.y)-home.y-bob;
        button.style.transform=`translate(${dx}px,${dy}px) rotate(${target.angle}rad) scale(${size*(button.dataset.fixed==="true"?1:star && time>2.06 && time<7.19?1:dir)*(!launch&&index===2?-1:1)},${size})`;
        return reduced?0:phase;
      }
      return 0;
    }
  };
}
