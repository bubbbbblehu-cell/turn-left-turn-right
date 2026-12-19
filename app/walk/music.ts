import {useEffect,useRef} from "react";

// Eight-bar swing loop. Schedule against the audio clock so dragging the globe
// and rendering the photo masks cannot change the tempo.
export function useStreetMusic(enabled:boolean) {
  const controls=useRef<((on:boolean)=>void)|null>(null);
  useEffect(()=>{
    if(!enabled || !window.AudioContext)return;
    let context:AudioContext|undefined;
    let timer=0;
    let muted=true;
    function gesture(event:Event){
      if(muted || !event.isTrusted || document.hidden || (event.target as Element)?.closest?.(".sound-toggle"))return;
      start();
    }
    function start(){
      if(!context || context.state==="closed"){
        const ctx=context=new AudioContext();
        const bus=ctx.createGain();
        bus.gain.value=.09;
        bus.connect(ctx.destination);
        const note=(midi:number,t:number,length:number,level:number,kind:OscillatorType)=>{
          const voice=ctx.createOscillator(), gain=ctx.createGain();
          voice.type=kind;
          voice.frequency.value=440*2**((midi-69)/12);
          gain.gain.setValueAtTime(0,t);
          gain.gain.linearRampToValueAtTime(level,t+.018);
          gain.gain.exponentialRampToValueAtTime(.0001,t+length);
          voice.connect(gain).connect(bus);
          voice.start(t);
          voice.stop(t+length+.01);
        };
        const chords=[[48,64,67,71],[45,60,64,67],[50,65,69,72],[43,59,62,69],
                      [48,64,67,69],[45,60,64,71],[50,60,65,69],[43,59,65,69]];
        const melody=[76,79,0,81,79,0,74,0, 72,0,0,76,0,0,0,0,
                      74,77,0,81,84,0,81,0, 79,0,0,74,0,0,0,0,
                      76,0,79,0,0,81,83,0, 84,0,81,0,76,0,0,0,
                      77,0,74,0,0,72,74,0, 71,0,0,74,72,0,0,0];
        let step=0, next=ctx.currentTime+.05;
        const schedule=()=>{
          if(next<ctx.currentTime)next=ctx.currentTime+.02;
          while(next<ctx.currentTime+.45){
            const beat=step%8,[bass,...chord]=chords[Math.floor(step/8)];
            if(beat===0||beat===4)note(bass+(beat?7:0),next,.62,.34,"sine");
            if(beat===2||beat===6)chord.forEach((n,i)=>note(n,next+i*.015,.38,.082,"triangle"));
            if(melody[step])note(melody[step],next,.72,.14,"sine");
            next+=(beat%2?.42:.58)*.64;
            step=(step+1)%melody.length;
          }
        };
        schedule();
        timer=window.setInterval(schedule,150);
      }
      if(context.state!=="running")void context.resume().catch(()=>{});
    }
    controls.current=(on)=>{
      muted=!on;
      if(on)start();
      else void context?.suspend();
    };
    try { muted=localStorage.getItem("street-muted")!=="no"; } catch {}
    function visibility(){
      if(muted || document.hidden)void context?.suspend();
      else void context?.resume().catch(()=>{});
    }
    const events=["click","keydown","pointerup"];
    events.forEach(type=>document.addEventListener(type,gesture,true));
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      events.forEach(type=>document.removeEventListener(type,gesture,true));
      document.removeEventListener("visibilitychange",visibility);
      controls.current=null;
      clearInterval(timer);
      void context?.close();
    };
  },[enabled]);
  return (on:boolean)=>controls.current?.(on);
}
