// The music of the missions in the real mixer. Usage: node tests/musik.mjs http://localhost:8231/
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {action,create,harder,missions,step} from '../engine.js'
import {files,pieces} from '../partitur.js'
import {mood,piece} from '../stimmung.js'
missions.forEach((m,i)=>{
  assert.equal(!!pieces[piece(m)],i>0&&i<20,m.name);if(harder[i])assert.equal(piece(harder[i]),piece(m))
})
for(const k in pieces)for(const f of files(pieces[k]))assert(existsSync(new URL('../klang/musik/'+f+'.mp3',import.meta.url)),f)
// In a level without guards all states come one after the other. A guard that looks along the way home: nobody is safe there.
const states=rows=>{
  const g=create({rows}),seen=[];action(g,1,0)
  for(let i=0;i<1500&&!g.result;i++){if(g.taken.size&&!g.path.length)action(g,0,2);step(g);const m=mood(g);if(m!==seen.at(-1))seen.push(m)}
  return seen
}
const long=['S*'+'.'.repeat(28),'#'.repeat(29)+'.','E'+'.'.repeat(29)]
assert.deepEqual(states(long),['weg','kerne','ziel','schluss'])
assert(!states([...long,'#'.repeat(9)+'7'+'#'.repeat(20)]).includes('ziel'))
const require=createRequire(import.meta.url)
const {chromium}=(()=>{try{return require('playwright')}catch{return createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')}})()
const url=process.argv[2]||'http://localhost:8231/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--autoplay-policy=no-user-gesture-required','--disable-webgl']})
try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('/klang/'))errors.push(r.url())})
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort())
  await page.addInitScript(()=>{
    for(const k of ['film','dach','film1','r1','r2','film2','r3','dach2','zwei','hebel'])localStorage.setItem('heist2.'+k,'true');for(let i=0;i<20;i++)localStorage.setItem('heist2.won'+i,'true')
    window.starts=[];const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...a){window.starts.push(this.buffer?.duration||0);return start.apply(this,a)}
  })
  await page.goto(url+'?test');await page.waitForFunction(()=>window.heist)
  const status=()=>page.evaluate(async()=>(await import('./audio.js')).chapterStatus())
  // Not with waitForFunction: it does not wait for a promise, any promise counts as true.
  const until=async(what,test,ms=12000)=>{let s;for(const end=Date.now()+ms;Date.now()<end;await page.waitForTimeout(100)){s=await status();if(s&&test(s))return s}assert.fail(what+' '+JSON.stringify(s))}
  const reach=(state,ms)=>until(state,s=>s.state===state,ms)
  const open=async n=>{await page.click('[data-id=missions]');await page.click('dialog [data-id=mission-'+n+']')}
  await open(11);await until('it begins on the start screen',s=>s.state==='weg'&&s.gains['kapitel/gespraech-weg']>.5,20000);await page.click('[data-id=start]');await page.click('[data-id=skip]')
  await page.waitForFunction(()=>window.heist().tick>0)
  let s=await until('the loop is there',s=>s.state==='weg'&&s.gains['kapitel/gespraech-weg']>.65,20000)
  assert.equal(s.gains['kapitel/gespraech-alle'],0)
  await page.evaluate(()=>{const g=heist.game();for(let i=0;i<g.total;i++)g.taken.add(2048+i)})
  assert.equal(await page.evaluate(async()=>{const g=heist.game(),n=starts.length;g.guards=[];g.events.push('alert');await new Promise(r=>setTimeout(r,300));return starts.slice(n).filter(d=>Math.abs(d-.96)<.01||Math.abs(d-1.6)<.01).length}),0,'one alarm, not two')
  const from=s.t,bar=240/84;s=await reach('kerne')
  assert.ok(Math.abs((s.at-from)/bar-Math.round((s.at-from)/bar))<1e-6,'not on a bar line '+JSON.stringify([from,s]))
  await page.waitForTimeout(6500);s=await status()
  assert.ok(s.gains['kapitel/gespraech-trieb']>.78&&s.gains['kapitel/gespraech-alle']>.3,JSON.stringify(s))
  await page.evaluate(()=>heist.win());await reach('schluss');await page.waitForTimeout(2600);s=await status()
  assert.ok(s.gains['kapitel/gespraech-schluss']>1.1,JSON.stringify(s))
  assert.ok(!(s.gains['kapitel/gespraech-weg']>.01),'the old key goes on: '+JSON.stringify(s))
  await page.waitForSelector('[data-id=retry]',{timeout:20000});await page.waitForTimeout(1000);await page.click('[data-id=retry]')
  await until('a new attempt',s=>s.state==='weg'&&s.voices===3&&s.gains['kapitel/gespraech-weg']>.6)
  // Missions 2 and 3: with the last core the theme begins at its beginning, at once, and what was there is gone
  await page.goto(url+'?test');await page.waitForFunction(()=>window.heist);await open(1);await page.click('[data-id=start]');await page.click('[data-id=skip]')
  await page.waitForFunction(()=>window.heist().tick>0);await until('the flight music',s=>s.state==='weg'&&s.gains.grund>.3,20000)
  const c=await page.evaluate(async()=>{const a=await import('./audio.js'),g=heist.game();g.guards=[];for(let i=0;i<g.total;i++)g.taken.add(2048+i);for(let i=0;i<40&&a.chapterStatus().state!=='kerne';i++)await new Promise(r=>setTimeout(r,50));const s=a.chapterStatus();return {...s}})
  assert.equal(c.state,'kerne');await page.waitForTimeout(4000);s=await status()
  assert.ok(s.state==='kerne'||s.state==='ziel',JSON.stringify(s));if(s.state==='kerne')assert.ok(s.voices===4&&s.gains['kapitel/flug-alle']>.5,JSON.stringify(s))
  assert.deepEqual(errors,[])
  console.log('music of the missions: way, last core, ending, new attempt')
}finally{await browser.close()}
