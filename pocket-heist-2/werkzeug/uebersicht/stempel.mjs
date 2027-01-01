// After the words in texte.mjs were read against the changed map: node werkzeug/uebersicht/stempel.mjs 6 h6, or beiwerk.
// Takes names only, never "all": each one has to be looked at.
import {readFileSync,writeFileSync} from 'node:fs'
import {levels,mark,decoration} from './lesen.mjs'
const file=new URL('texte.mjs',import.meta.url),all=levels(),ids=process.argv.slice(2);let s=readFileSync(file,'utf8')
if(!ids.length){console.log('Welches Level? Zum Beispiel: stempel.mjs 6 h6');process.exit(1)}
for(const id of ids){
  const now=id==='beiwerk'?decoration():mark(all.find(l=>l.id===id)?.level??(()=>{throw Error(id+' gibt es nicht')})())
  const re=id==='beiwerk'?/(export const beiwerk=')[^']*/:new RegExp('(\\n  '+id+":\\{karte:')[^']*")
  if(!re.test(s))throw Error('Für '+id+' steht noch nichts in texte.mjs.')
  s=s.replace(re,'$1'+now);console.log(id,now)
}
writeFileSync(file,s)
