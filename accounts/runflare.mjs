import {readFileSync} from 'node:fs'
import {membersServer} from './server.mjs'

process.umask(0o077)
const mount='/members-data'
if(!readFileSync('/proc/self/mountinfo','utf8').split('\n').some(line=>line.split(' ')[4]===mount)){
  throw Error('Persistent volume /members-data is missing')
}
const origin='https://vetopedia.ir'
const file=mount+'/accounts.sqlite'
const providers=JSON.parse(process.env.VET_PROVIDERS||'[]')
const port=Number(process.env.PORT||3000)
membersServer({origin,file,providers,proxy:process.env.TRUST_ONE_PROXY==='1'})
  .listen(port,'0.0.0.0',()=>console.log('Member service ready on port '+port))
