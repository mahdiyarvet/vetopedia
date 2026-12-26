// Makes the white paper around a drawing see-through, so it sits on light and dark pages alike.
// node scripts/clear-background.mjs <picture> <result.webp> [width]
import sharp from 'sharp'
const [from,to,width]=process.argv.slice(2)
const {data,info:{width:w,height:h}}=await sharp(from).ensureAlpha().raw().toBuffer({resolveWithObject:true})
const floor=218 // darker than this belongs to the drawing
const pale=i=>Math.min(data[i*4],data[i*4+1],data[i*4+2])
const seen=new Uint8Array(w*h),queue=[]
const visit=i=>{if(!seen[i]&&pale(i)>=floor){seen[i]=1;queue.push(i)}}
for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x)}
for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
// Paper shut in by the drawing: large patches of flat white
const patch=new Uint8Array(w*h)
for(let start=0;start<w*h;start++)if(!patch[start]&&pale(start)>=251){
  const part=[start];patch[start]=1
  for(let n=0;n<part.length;n++){const i=part[n],x=i%w
    for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<w*h&&!patch[j]&&pale(j)>=251){patch[j]=1;part.push(j)}}
  if(part.length>w*h/1600)part.forEach(visit)
}
for(let i;(i=queue.pop())!==undefined;){
  const x=i%w
  if(x)visit(i-1);if(x<w-1)visit(i+1);if(i>=w)visit(i-w);if(i<w*(h-1))visit(i+w)
}
for(let i=0;i<w*h;i++)if(seen[i]){
  // Paper turns clear; a pale wash of colour keeps the colour and loses the white in it
  const alpha=Math.min(1,Math.max(0,(250-pale(i))/(250-floor)))
  for(let c=0;c<3;c++)data[i*4+c]=alpha?Math.max(0,Math.min(255,255-(255-data[i*4+c])/Math.max(alpha,.35))):255
  data[i*4+3]=Math.round(alpha*255)
}
// Cut at full size and shrink afterwards, which leaves soft edges
const cut=await sharp(data,{raw:{width:w,height:h,channels:4}}).png().toBuffer()
await sharp(cut).resize(width?+width:undefined).webp({quality:86,alphaQuality:90}).toFile(to)
