// Run with npx tsx scripts/signal-thumbs.ts after updating the source photos.
import sharp from "sharp";
import {signalStories} from "../app/signal-earth";
import {writeFile,mkdir,stat} from "node:fs/promises";
import {bounds} from "../app/walk/bounds";

const folder="public/signal-thumbs";
await mkdir(folder,{recursive:true});
const crops:Record<string,number[]>={};
let original=0, optimized=0;
for(const {id,image} of [...signalStories,{id:"pingtung-walk",image:"/signal-stories/pingtung-walk.jpg"}]){
  const file="public"+image;
  const {data,info}=await sharp(file).rotate().toBuffer({resolveWithObject:true});
  const {width,height}=info;
  const [x,y,w,h]=bounds[id==="pingtung-walk"?"pingtung":id];
  const cx=(x+w/2)*width/220, cy=(y+h/2)*height/220;
  const size=Math.min(width,height,Math.round(Math.max(Math.min(width,height)*.32,Math.max(w*width,h*height)/220*2.55)));
  const left=Math.max(0,Math.min(width-size,Math.round(cx-size/2)));
  const top=Math.max(0,Math.min(height-size,Math.round(cy-size/2)));
  const full=["pingtung","pingtung-walk","friedberg"].includes(id);
  const thumb=sharp(data);
  if(!full){
    thumb.extract({left,top,width:size,height:size});
    crops[id]=[(x*width-left*220)/size,(y*height-top*220)/size,w*width/size,h*height/size].map(n=>+n.toFixed(4));
  }
  const output=await thumb.resize(512,512,{fit:"inside",withoutEnlargement:true}).webp({quality:89,smartSubsample:true}).toFile(folder+"/"+id+".webp");
  const input=(await stat(file)).size;
  original+=input; optimized+=output.size;
  console.log(id,input,output.size);
}
await writeFile("app/walk/crops.json",JSON.stringify(crops,null,2)+"\n");
console.log({original,optimized});
