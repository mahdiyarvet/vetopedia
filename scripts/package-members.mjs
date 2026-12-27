import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {zipSync,strToU8} from 'fflate'
const pkg={name:'vetopedia-members',version:'1.0.0',private:true,type:'module',main:'index.js',
  scripts:{start:'node index.js'},engines:{node:'>=24'}}
const files={
  'package.json':strToU8(JSON.stringify(pkg,null,2)),
  'index.js':readFileSync('accounts/runflare.mjs'),
  'server.mjs':readFileSync('accounts/server.mjs'),
  'care.mjs':readFileSync('accounts/care.mjs')
}
mkdirSync('.members',{recursive:true})
writeFileSync('.members/members.zip',zipSync(files))
