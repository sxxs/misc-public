// Builds the overview of all levels from the game as it is in this folder: pictures in the browser, everything else from the code.
//   node werkzeug/uebersicht/bauen.mjs <folder>          all pictures, about a minute
//   node werkzeug/uebersicht/bauen.mjs <folder> 6 h6     words of all levels, but only these pictures again
// The folder then holds index.html, level.json, bilder/ and schrift/. It is for us only: never into this public repository.
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync,readFileSync,copyFileSync,existsSync} from 'node:fs'
import {join,normalize,extname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import texte from './texte.mjs'
import {levels,facts,mark,version} from './lesen.mjs'
import briefings from '../../briefings.js'
import {films} from '../../film.js'
import {encode} from '../../share.js'
const game=fileURLToPath(new URL('../../',import.meta.url)),here=fileURLToPath(new URL('./',import.meta.url))
const [out,...only]=process.argv.slice(2)
if(!out){console.log('Wohin? node werkzeug/uebersicht/bauen.mjs <Ordner> [Level ...]');process.exit(1)}
if(resolve(out).startsWith(resolve(game,'..')+'/')){console.log('Nicht in dieses Repository: Es ist öffentlich.');process.exit(1)}
execFileSync(process.execPath,[join(game,'tests/uebersicht.mjs')],{stdio:'inherit'}) // no page with words that are out of date
globalThis.LZString=createRequire(import.meta.url)('../../lib/lz-string.min.js')
const load=createRequire(import.meta.url);let chromium
for(const from of ['playwright','/opt/node22/lib/node_modules/playwright'])try{({chromium}=load(from));break}catch{}
if(!chromium)throw Error('Playwright fehlt.')
for(const d of ['bilder','schrift'])mkdirSync(join(out,d),{recursive:true})

const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'}
const server=createServer((q,a)=>{const f=join(game,normalize(decodeURIComponent(new URL(q.url,'http://x').pathname)));try{const b=readFileSync(f.endsWith('/')?f+'index.html':f);a.writeHead(200,{'content-type':types[extname(f)]||(f.endsWith('/')?'text/html':'application/octet-stream')}).end(b)}catch{a.writeHead(404).end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const all=levels(),W=1900,H=1400,pad=14,seen={},before=existsSync(join(out,'level.json'))?JSON.parse(readFileSync(join(out,'level.json'))).level:[]
const b=await chromium.launch({args:['--use-gl=swiftshader']});let titles={}
try{
  const errors=[],queue=[...all]
  await Promise.all([1,2,3].map(async()=>{ // three pictures at a time
  const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{for(let i=0;i<20;i++)localStorage.setItem('heist2.won'+i,'true');window.requestAnimationFrame=()=>1}) // the picture stands still
  await p.goto('http://127.0.0.1:'+server.address().port+'/?test');await p.waitForFunction(()=>window.heist,null,{polling:100});await p.waitForTimeout(1500)
  await p.addStyleTag({content:'body>*:not(:has(canvas)):not(canvas){visibility:hidden!important}dialog,header,.hud{display:none!important}'})
  titles=await p.evaluate(async()=>{const m=await import('./interlude.js');return Object.fromEntries(Object.keys(m.moments).map(n=>[n,m.titled(n)]))})
  while(queue.length){
    const {id}=queue.shift(),old=before.find(l=>l.id===id)
    if(only.length&&!only.includes(id)&&old?.karte===mark(all.find(l=>l.id===id).level)){seen[id]=old.bild;continue}
    const box=await p.evaluate(async([id,pad])=>{
      for(const d of document.querySelectorAll('dialog'))d.close()
      const e=await import('./engine.js'),{called}=await import('./flug.js'),v=heist.view,g=e.create(called(id))
      const whole=()=>{if(!v.veil)return;v.bounds=v.area;v.floor=v.veil.full;v.veil=null;v.haze.load(g,v.bounds,v.props);v.rimmed()} // here the way home is not hidden in the fog
      v.load(g);whole();v.words={right:0,bottom:0,head:0};v.fit();v.following=false;v.shot=null
      const {left,top,w,h}=v.bounds,s=Math.min((v.width-2*pad)/w,(v.height-2*pad)/h)
      v.scale=s;v.x=v.width/2-(left+w/2)*s;v.y=v.height/2-(top+h/2)*s
      v.draw(5,0);await new Promise(r=>setTimeout(r,400));v.load(g,false,true);whole();v.draw(5,0);v.draw(5.02,0)
      return {s,x:v.x,y:v.y,left,top,w,h}
    },[id,pad])
    const clip={x:Math.max(0,Math.floor(box.x+box.left*box.s-pad)),y:Math.max(0,Math.floor(box.y+box.top*box.s-pad))}
    clip.width=Math.min(W-clip.x,Math.ceil(box.w*box.s+2*pad));clip.height=Math.min(H-clip.y,Math.ceil(box.h*box.s+2*pad))
    const png=(await p.screenshot({clip})).toString('base64')
    for(const [dir,wide] of [['gross',1900],['klein',760]]){
      const url=await p.evaluate(async([png,wide])=>{const i=new Image();i.src='data:image/png;base64,'+png;await i.decode();const k=Math.min(1,wide/i.width),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/webp',.84)},[png,wide])
      writeFileSync(join(out,'bilder',id+'-'+dir+'.webp'),Buffer.from(url.split(',')[1],'base64'))
    }
    // Where a field is in the picture, in hundredths: x = (fx-fy)*a[0]+a[1], y = (fx+fy)*a[2]+a[3]
    const r=n=>+n.toFixed(4)
    seen[id]={w:clip.width,h:clip.height,a:[r(6000*box.s/clip.width),r(100*(box.x-clip.x)/clip.width),r(3000*box.s/clip.height),r(100*(box.y-clip.y)/clip.height)]}
  }
  }))
  if(errors.length)throw Error('Im Spiel: '+errors.join('; '))
}finally{await b.close();server.close()}

const said=id=>briefings.find(t=>t.id===id)?.lines.map(l=>l.text).join(' ')
const hints=({id,zug})=>{
  const n=id.replace(/\D/,'')-1,own=id[0]==='h'&&said('hp'+n+'a'),k=id[0]==='p'?zug===undefined?null:'zp'+zug:(own?'hp':'p')+n
  return k?briefings.filter(t=>t.id.startsWith(k)&&/^[a-z]$/.test(t.id.slice(k.length))&&t.lines).map(t=>t.lines.map(l=>l.text).join(' ')):[]
}
const after=id=>/^\d+$/.test(id)?[...Object.values(films).filter(f=>f.after===id-1).map(f=>f.title),...titles[id]?['Augenblick: '+titles[id]]:[]]:[]
const place='https://sxxs.github.io/misc-public/pocket-heist-2/'
const git=(...a)=>{try{return execFileSync('git',['-C',game,...a]).toString().trim()}catch{return ''}}
const list=all.map(l=>{const {karte,...t}=texte[l.id];return {id:l.id,name:l.name||l.level.name,art:l.art,...l.auch?{auch:l.auch}:{},...l.offen?{offen:true}:{},karte:mark(l.level),...t,...facts(l.level),tipps:hints(l),danach:after(l.id),
  spielen:l.id[0]==='p'?place+'?probe='+l.id.slice(1):place+'#'+encode({level:l.level}),bild:seen[l.id]}})
// `fluege` of a level is not filled yet: the page has a place for it. The flights carry the same fingerprint (`map` = karte).
writeFileSync(join(out,'level.json'),JSON.stringify({version:version(),commit:git('log','-1','--format=%h','--','.'),stand:git('log','-1','--format=%cI','--','.'),gebaut:new Date().toISOString(),level:list},null,1))
copyFileSync(join(here,'seite.html'),join(out,'index.html'))
for(const f of ['barlow-latin-500-normal','barlow-latin-700-normal','barlow-condensed-latin-700-normal'])copyFileSync(join(game,'lib',f+'.woff2'),join(out,'schrift',f+'.woff2'))
console.log(list.length+' Level, Version '+version()+', in '+out)
