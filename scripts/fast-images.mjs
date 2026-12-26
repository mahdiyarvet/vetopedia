import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
const out='public/fast'
await mkdir(out,{recursive:true})
async function small(source,name,width,quality){
 const result=await sharp('public/'+source+'.webp').resize({width,withoutEnlargement:true})
   .webp({quality,alphaQuality:75,effort:5}).toFile(out+'/'+name+'.webp')
 console.log(name,result.width,result.size)
}
for(const w of [420,660,960]) await small('images/animals-clear','animals-'+w,w,76)
await small('images/atlas','atlas',460,78)
for(const file of ['bearded-dragon-2','rabbit-1'])await small('photos/'+file,file,480,74)
