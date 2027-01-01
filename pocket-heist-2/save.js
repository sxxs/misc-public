// How far somebody is, as a code short enough to be read from one screen and typed on another: STAND-7K3M-9QXA-B2.
// One bit per thing, so the order is part of the code: only ever append, films fill the places kept free for them.
const early=['intro2','ruecken','funk','film','dach','film1','r1','film2','r2','r3','dach2','r4','film3','r5','film4','film5','abspann','','','']
export const kept=[...early,...Array.from({length:24},(_,i)=>['won'+i,'schwer'+i]).flat(),...Array.from({length:12},(_,i)=>'zug'+i)]
const signs='0123456789ABCDEFGHJKMNPQRSTVWXYZ' // without I, L, O, U
const check=s=>{let n=7;for(const c of s)n=(n*37+signs.indexOf(c)+1)%1021;return signs[n>>5]+signs[n&31]}
export function pack(has){
  let n=0n,s=''
  kept.forEach((k,i)=>{if(k&&has(k))n|=1n<<BigInt(i)})
  for(;n;n>>=5n)s=signs[Number(n&31n)]+s
  return s?'STAND-'+(s+check(s)).match(/.{1,4}/g).join('-'):''
}
const mark=/^.*?(?:^|[#\s])STAND/is // at the beginning, behind a # in a link, or after other words
export const isSave=code=>mark.test(code)
export function unpack(code){
  const old=code.match(/STAND\.([\w.]+)/) // up to 2.13 a list of names
  if(old){
    const list=old[1].split('.')
    if(!list.every(k=>kept.includes(k)))throw Error('Ungültiger Spielstand.')
    return list
  }
  const all=code.toUpperCase().replace(mark,'').replace(/[^0-9A-Z]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1')
  const s=all.slice(0,-2)
  if(!s||all.length>200||/U/.test(all)||check(s)!==all.slice(-2))throw Error('Dieser Spielstand stimmt nicht. Vielleicht ein Tippfehler?')
  let n=0n
  for(const c of s)n=n<<5n|BigInt(signs.indexOf(c))
  if(n>>BigInt(kept.length))throw Error('Dieser Spielstand braucht eine neuere Version. Lade die Seite neu.')
  return kept.filter((k,i)=>k&&n>>BigInt(i)&1n)
}
