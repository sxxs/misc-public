import {validate,create,RULES} from './engine.js'
const memory=new Map() // what could not be kept lasts as long as the page
export function store(key,obj){
  const text=JSON.stringify(obj)
  try{localStorage.setItem('heist2.'+key,text);memory.delete(key);return true}
  catch{memory.set(key,text);return false}
}
export function read(key,fallback){
  try{return JSON.parse(memory.has(key)?memory.get(key):localStorage.getItem('heist2.'+key))??fallback}
  catch{return fallback}
}
export function encode(payload){
  return (payload.moves?'PH2R-':'PH2-')+LZString.compressToEncodedURIComponent(JSON.stringify(payload))
}
export function decode(value){
  const code=value.trim().split('#').at(-1)
  if(!/^PH2R?-[A-Za-z0-9+$-]{1,64000}$/.test(code))throw Error('Das ist kein Code aus Einheit Eins.')
  let obj
  try{obj=JSON.parse(LZString.decompressFromEncodedURIComponent(code.slice(code.indexOf('-')+1)))}
  catch{throw Error('Der Code ist beschädigt.')}
  const problem=validate(obj?.level)
  if(problem)throw Error(problem)
  if(code.startsWith('PH2R-')){
    const valid=n=>Number.isSafeInteger(n)&&n>=0
    const {moves,ticks}=obj
    const before=i=>!moves[i][0]&&moves.slice(0,i).every(m=>/^(mercy|strict|rest)$/.test(m[1])) // what is settled before the first step
    const tired=n=>valid(n)&&moves.filter(m=>m?.[1]==='rest'&&m[2]===n).length===1&&(b=>b&&!b.back)(create(obj.level).guards[n])
    if(!valid(ticks)||ticks>5e6||!Array.isArray(moves)||moves.length>30000||
       moves.some((m,i)=>!Array.isArray(m)||m.length!==3||!valid(m[0])||m[0]>ticks||i&&m[0]<moves[i-1][0]||
         !(m[1]==='cloak'||/^(wake|swap)$/.test(m[1])&&obj.level.rows.some(r=>/[WZ]/.test(r))||/^(mercy|strict)$/.test(m[1])&&!i&&!m[0]&&[1,2,3].includes(m[2])&&m[1]+m[2]!=='strict3'||m[1]==='rest'&&before(i)&&tired(m[2])||m[1]==='use'&&valid(m[2])&&/[FOVMUKQR]/.test(obj.level.rows[m[2]>>5]?.[m[2]%32])||m[1]==='past'&&!!obj.level.porch&&!m[0]&&m[2]===1&&before(i)||m[1]==='pin'&&typeof m[2]==='string'&&m[2].length<=3||
           valid(m[1])&&valid(m[2])&&obj.level.rows[m[2]]?.[m[1]])))throw Error('Ungültiges Replay.')
    const rules=obj.rules??1
    if(!Number.isInteger(rules)||rules<1)throw Error('Ungültiges Replay.')
    if(rules>RULES)throw Error('Dieses Replay braucht eine neuere Version. Lade die Seite neu.')
    return {level:obj.level,moves,ticks,rules}
  }
  return {level:obj.level}
}
