// Packs the pictures of pakete.js: node werkzeug/pakete.mjs        with --check it only says whether they are up to date
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {packs} from '../pakete.js'
const art=new URL('../art/',import.meta.url);mkdirSync(new URL('pakete/',art),{recursive:true})
let old=[]
for(const [name,keys] of Object.entries(packs)){
  const files=keys.map(k=>readFileSync(new URL(k+'.webp',art))),index=Buffer.from(JSON.stringify(keys.map((k,i)=>[k,files[i].length]))),size=Buffer.alloc(4);size.writeUInt32BE(index.length)
  const all=Buffer.concat([size,index,...files]),to=new URL('pakete/'+name+'.bin',art)
  if(existsSync(to)&&readFileSync(to).equals(all))continue
  old.push(name);if(!process.argv.includes('--check'))writeFileSync(to,all)
}
console.log(old.length?(process.argv.includes('--check')?'veraltet: ':'neu: ')+old.join(', '):'alles aktuell')
if(process.argv.includes('--check')&&old.length)process.exit(1)
