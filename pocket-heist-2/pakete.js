// Pictures that are always needed together travel in one file: 160 small ones need a round trip each, and on a phone with bad reception
// that takes longer than all their bytes. Made by `node werkzeug/pakete.mjs` from art/*.webp, run it after changing one of them
// (tests/laden.mjs checks that). Format: length of the index in four bytes, the index [[name,bytes],...] as JSON, then the files.
const turns=(name,from,to)=>Array.from({length:to-from+1},(_,i)=>name+(i+from))
export const packs={
  basis:['block','base','crate'],
  hero:turns('hero',0,15),
  zwei:[...turns('zwei',0,15),'haengt14'],
  rund:turns('rund',0,15),
  modul:[...turns('modul',0,15),...turns('modulauf',3,13),'modulteil'],
  kette:[...turns('kopf',0,47),...[0,1,2,3].flatMap(d=>turns('raupe'+d+'_',0,11))],
  tor:['D','P','E','G'].flatMap(k=>['0x','0y','1x','1y'].map(e=>'tor'+k+e)),
  post:['rohrow','rohrns','rohrso','rohrsw','rohrno','mundno','mundws','klappe0','klappe1','fan0','fan1','fan2',...turns('riegel',0,3),...turns('deckel',0,8),'hebel0','hebel1','hebel2','glas'],
  luft:[...turns('luefter',0,3),...turns('laeufer',0,5)],
  aus:[...[2,6,10,14].map(i=>'rundaus'+i),...turns('kopfaus',0,15),...turns('modulaus',0,15),...turns('modulleer',3,13)]
}
const home=new Map(Object.entries(packs).flatMap(([p,keys])=>keys.map(k=>[k,p])))
export const packOf=key=>home.get(key)
export function unpack(buffer){ // {name: Blob}
  const n=new DataView(buffer).getUint32(0),index=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n)));let at=4+n
  return Object.fromEntries(index.map(([k,size])=>{const b=new Blob([new Uint8Array(buffer,at,size)],{type:'image/webp'});at+=size;return [k,b]}))
}
