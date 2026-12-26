import {createServer} from 'vite'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {homedir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {membersServer} from '../accounts/server.mjs'

export async function startMembers(test=false,fixture){
 const host='127.0.0.1', port=test?4192:4186, apiPort=test?8792:8790
 const origin='http://'+host+':'+port
 const file=test?(fixture?.file||':memory:'):resolve(homedir(),'.vetopedia','accounts.sqlite')
 const api=membersServer({file,origin,providers:test?(fixture?.providers||[]):JSON.parse(process.env.VET_PROVIDERS||'[]')})
 api.listen(apiPort,host)
 await once(api,'listening')
 try{
   const site=await createServer({server:{host,port,strictPort:true},
     define:{'import.meta.env.VITE_MEMBERS_API':JSON.stringify('http://'+host+':'+apiPort)}})
   await site.listen()
   return {origin,async close(){await Promise.all([new Promise(resolve=>api.close(resolve)),site.close()])}}
 }catch(error){api.close();throw error}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 process.umask(0o077)
 const {origin}=await startMembers()
 console.log(origin+'/account/')
}
