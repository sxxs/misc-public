// The game over bad lines: node tests/laden.mjs [part] [folder for pictures]
// Brings its own server (werkzeug/netz.mjs), needs Playwright and a browser that plays H.264. The parts run one after the other, because
// they measure time, about two minutes; a name runs one part. What is measured is printed, the limits are in LIMITS.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {serve} from '../werkzeug/netz.mjs'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const root=fileURLToPath(new URL('..',import.meta.url)),[only,folder]=process.argv.slice(2)
// Seconds. paint: the first picture with the name of the game. title: one can go on. film: from the tap until it plays. FEEDBACK: in milliseconds,
// until something moves or it is said that it is being loaded (promised are 300, the rest is for the machine of the tests).
const LIMITS={gut:{paint:.8,title:2.5,film:1.5},schwach:{paint:1.2,title:5,film:4},miserabel:{paint:2.5,title:14,film:45}},FEEDBACK=450
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function open(net,{store={},query='?test&titel',ready=true,init,width=844,height=390}={}){
  const line=await serve(root,net),context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];page.setDefaultTimeout(15000)
  page.on('pageerror',e=>errors.push(e.stack||e.message))
  await context.addInitScript(o=>{for(const k in o)localStorage.getItem('heist2.'+k)??localStorage.setItem('heist2.'+k,JSON.stringify(o[k]))},store)
  if(init)await context.addInitScript(init)
  const went=page.goto(line.url+query).catch(()=>{})
  if(ready)await page.waitForFunction(()=>window.heist,null,{timeout:30000})
  return {line,page,errors,went,asked:p=>line.log.filter(e=>p.test(e.path)),picture:n=>folder&&page.screenshot({path:folder+'/'+n+'.png'}),
    loading:()=>page.evaluate(()=>window.heist.loading()),
    async enter(){if(await page.isVisible('#title .tap'))await page.tap('#title .tap')},
    async close(){assert.deepEqual(errors,[]);await context.close();line.close()}}
}
const upto=n=>Object.fromEntries(Array.from({length:n},(_,i)=>['won'+i,true])),films=Object.fromEntries(['film','dach','film1','r1','r2','film2','r3','dach2','r4','film3','r5','film4','film5','abspann','zwei','hebel','kasten','suche','fest','liste','gesichter','richtung'].map(k=>[k,true]))
// Measured inside the page: when the film is there, when something is said, when it plays, and how often it stands still afterwards.
const observe=()=>{
  const s=window.film={stops:0};let last=0,still=0
  const look=()=>{
    const v=document.querySelector('#film video'),now=performance.now()
    if(v){
      s.from??=now
      if(v.currentTime>0)s.plays??=now;else if((b=>b.height>20&&b.height<120&&Math.abs(b.x+b.width/2-innerWidth/2)<4)(document.querySelector('#film .loading').getBoundingClientRect()))s.said??=now
      if(s.plays){if(v.currentTime!==last){last=v.currentTime;still=now;s.held=false}else if(now-still>600&&!s.held&&!v.ended){s.held=true;s.stops++}}
      s.at=v.currentTime;s.src=v.src;s.word=document.querySelector('#film .loading').textContent
    }
    requestAnimationFrame(look)
  };look()
}
const parts={
  async start(){ // a first visit: how soon one sees something, and how soon one can go on
    await Promise.all(['gut','schwach','miserabel'].map(async net=>{
      const t=await open(net,{ready:false}),from=Date.now(),l=LIMITS[net]
      await t.page.waitForSelector('#title [data-id=go]',{state:'attached',timeout:40000})
      const title=(Date.now()-from)/1000,paint=await t.page.evaluate(()=>performance.getEntriesByName('first-contentful-paint')[0]?.startTime/1000)
      console.log('  '+net+': erstes Bild '+paint.toFixed(1)+' s, Startbildschirm '+title.toFixed(1)+' s, '+(t.line.sent/1e6).toFixed(2)+' MB')
      assert(paint<l.paint,net+' first picture '+paint);assert(title<l.title,net+' title '+title);await t.picture('titel-'+net);await t.close()
    }))
  },
  async film(){ // the opening for somebody who taps as soon as there is something to tap
    await Promise.all(['gut','schwach','miserabel'].map(async net=>{
      const t=await open(net,{init:observe}),{page}=t;await t.enter();await wait(400);await page.tap('[data-id=go]')
      await wait(450);await t.picture('film-'+net)
      await page.waitForFunction(()=>window.film.plays,null,{timeout:60000});await wait(6000)
      const s=await page.evaluate(()=>window.film),begins=(s.plays-s.from)/1000,sign=Math.min(s.said??1/0,s.plays)-s.from
      console.log('  '+net+': Zeichen nach '+Math.round(sign)+' ms, der Film läuft nach '+begins.toFixed(1)+' s, '+s.stops+' Stillstände')
      assert(sign<FEEDBACK,net+' says nothing for '+sign);assert(begins<LIMITS[net].film,net+' '+begins);assert.equal(s.stops,0,net+" stands still "+JSON.stringify(s))
      if(net!=='gut')assert(t.asked(/film\/klein\/vorspann/).length&&!t.asked(/film\/vorspann/).length,'the small one')
      await page.tap('#film button');await page.waitForFunction(()=>window.heist().briefing,null,{timeout:20000});await t.close()
    }))
  },
  async patient(){ // who reads the first screen for a moment gets the film at once, from the device
    const t=await open('schwach',{init:observe}),{page}=t
    await page.waitForFunction(()=>window.heist.loading().reels.film?.ready,null,{timeout:25000})
    await t.enter();await wait(400);await page.tap('[data-id=go]');await page.waitForFunction(()=>window.film.plays);const s=await page.evaluate(()=>window.film)
    assert(s.src.startsWith('blob:'));assert(s.plays-s.from<800,'begins after '+(s.plays-s.from));console.log('  nach kurzem Warten beginnt er nach '+Math.round(s.plays-s.from)+' ms');await t.close()
  },
  async measured(){ // a good line: the first piece of the small film measures it, then the large one comes
    const t=await open('gut'),{page}=t;await page.waitForFunction(()=>window.heist.loading().reels.film?.ready,null,{timeout:20000})
    const s=await t.loading();assert.equal(s.reels.film.little,false);assert(!s.weak);await t.close()
    const u=await open('gut',{init:()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}})});await wait(3000)
    assert.equal(u.asked(/film\//).length,0,'who saves data gets no film in advance');await u.close()
  },
  async map(){ // a guard that has not come yet: the level is not shown and not flown, and it is said
    const t=await open('frei',{store:{...films,...upto(1)},query:'?test',ready:false});let shut=true;t.line.fails=p=>shut&&/art\/(pakete\/)?(rund|kopf|raupe|kette)/.test(p)&&'stall'
    const {page}=t,state=()=>page.evaluate(()=>({tick:window.heist().tick,hidden:getComputedStyle(document.querySelector('#world')).visibility,word:document.querySelector('#load').hidden?'':document.querySelector('#load').textContent,here:window.heist.view.here}))
    await page.waitForFunction(()=>window.heist);await page.waitForFunction(()=>!document.querySelector('#load').hidden,null,{timeout:3000});await t.picture('karte-laedt')
    await page.tap('[data-id=start]');await wait(1200);if(await page.$('[data-id=skip]'))await page.tap('[data-id=skip]');await wait(800)
    let s=await state();assert(s.here<1);assert.equal(s.tick,0,'it waits');assert.equal(s.hidden,'hidden');assert.match(s.word,/Karte wird geladen/)
    shut=false;t.line.fails=p=>/art\/(pakete\/)?(rund|kopf|raupe|kette)/.test(p)&&refuse;let refuse=false
    await page.reload();await page.waitForFunction(()=>window.heist?.view.here===1);await page.tap('[data-id=start]');await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0);assert.equal((await state()).hidden,'visible')
    // Refused again and again: a button, and it helps.
    refuse=true;await page.reload();await page.waitForSelector('#load [data-id=again-map]',{timeout:20000});await t.picture('karte-fehlt');refuse=false
    await page.tap('[data-id=again-map]');await page.waitForFunction(()=>window.heist.view.here===1&&document.querySelector('#load').hidden,null,{timeout:5000});await t.close()
  },
  async needs(){ // what is drawn in a level is on the list of what it waits for, in every level there is
    const t=await open('frei',{query:'?test'}),{page}=t
    await page.waitForFunction(()=>!window.heist.loading().running.length&&!window.heist.loading().waiting,null,{timeout:30000})
    execFileSync('node',[root+'werkzeug/pakete.mjs','--check']) // the packs hold what is in art/
    const bad=await page.evaluate(async()=>{
      const [{missions,harder,create,step,action},{default:proben},{default:zugabe}]=await Promise.all(['engine','proben','zugabe'].map(f=>import('./'+f+'.js')))
      const view=window.heist.view,out=[],draw=CanvasRenderingContext2D.prototype.drawImage;let used
      CanvasRenderingContext2D.prototype.drawImage=function(i,...a){const m=/^\w+$/.exec(i?.alt||'');if(m)used?.add(m[0]);return draw.call(this,i,...a)}
      for(const [name,l] of [...missions.map((l,i)=>[i+1,l]),...Object.entries(harder).map(([i,l])=>[+i+1+'s',l]),...proben.map((p,i)=>['p'+(i+1),p.level]),...zugabe.map((z,i)=>['z'+(i+1),z.level])]){
        const g=create(l);view.load(g);const list=new Set(view.must);used=window.heist.names.used=new Set()
        for(let k=0;k<6;k++){view.draw(k*1.7,.05);for(let i=0;i<50&&!g.result;i++)step(g);view.fit()}
        if(g.other||g.two)action(g,'swap');view.draw(12,.05)
        const missing=[...used].filter(k=>!list.has(k)&&!/aus\d|leer|hoch|^pose(hero|zwei|rund|modul|modulauf|modulhoch|tor)$|^(rad|buerste|wischer|kreuz|huelse|portal|ladung|rohrtuch|muetze|schal|kessel|leine|becher|tisch|bord|dose|schrank|bank|waage|tafel|kasten|fest)/.test(k))
        if(missing.length)out.push(name+': '+missing.join(' '))
      }
      window.heist.names.used=null
      return out
    });assert.deepEqual(bad,[]);await t.close()
  },
  async ahead(){ // on the way home the film comes, then the next mission: nobody waits at the door
    const t=await open('schwach',{store:{...upto(2),film:true,kasten:true,suche:true},query:'?test',init:observe}),{page}=t // mission 3, a film follows
    await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing,null,{timeout:20000});await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0)
    await page.evaluate(()=>{window.heist.game().guards=[]});await wait(300)
    assert.equal(t.asked(/film\//).length,0,'not before');await page.evaluate(()=>{const g=window.heist.game();for(let i=0;i<g.total;i++)g.taken.add(2048+i)})
    const from=Date.now();await page.waitForFunction(()=>window.heist.loading().reels.dach?.ready,null,{timeout:40000});console.log('  der nächste Film ist nach '+((Date.now()-from)/1000).toFixed(1)+' s da, der Weg nach Hause dauert etwa zwölf')
    assert(t.asked(/film\/klein\/dach\.mp4/).length);await page.evaluate(()=>window.heist.win());await page.waitForSelector('dialog[open] [data-id=mission-3]',{timeout:30000});await wait(900)
    await page.tap('dialog [data-id=mission-3]');await page.waitForFunction(()=>window.film.plays,null,{timeout:5000});const s=await page.evaluate(()=>window.film);assert(s.plays-s.from<800,'begins after '+(s.plays-s.from))
    await wait(600);await page.tap('#film button');await wait(900);if(await page.$('.card [data-id=close]'))await page.tap('.card [data-id=close]')
    const begun=Date.now();await page.waitForFunction(()=>window.heist.view.here===1,null,{timeout:8000});console.log('  die nächste Karte danach nach '+((Date.now()-begun)/1000).toFixed(1)+' s');await t.close()
  },
  async mute(){ // no sound arrives at all: everything can be played, nothing fails
    const t=await open('frei',{store:{...films,...upto(8)},query:'?test',ready:false});t.line.fails=p=>/klang\//.test(p)
    const {page}=t;await page.waitForFunction(()=>window.heist);await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().text,null,{timeout:9000});await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>60)
    await page.evaluate(()=>window.heist.win());await page.waitForSelector('dialog[open] .primary',{timeout:30000});await t.close()
  },
  async music(){ // the piece of a mission begins with its first track, long before all of it is there
    const t=await open({down:6e6,rtt:60},{store:{...films,...upto(6)},query:'?test'}),{page}=t,status=()=>page.evaluate(async()=>(await import('./audio.js')).chapterStatus())
    await page.tap('header [data-id=missions]');await page.tap('dialog [data-id=mission-6]')
    const from=Date.now();let s;while(!(s=await status())&&Date.now()-from<40000)await wait(200);assert.equal(s?.state,'weg')
    const begins=(Date.now()-from)/1000,voices=s.voices;s=null
    while((s=await status()).voices<3&&Date.now()-from<60000)await wait(300)
    console.log('  bei 6 Mbit/s beginnt das Stück nach '+begins.toFixed(1)+' s mit '+voices+' Spur, nach '+((Date.now()-from)/1000).toFixed(1)+' s sind alle da');assert.equal(s.voices,3);await t.close()
  }
}
for(const [name,f] of Object.entries(parts))if(!only||only===name){await f();console.log(name+' ok')}
await browser.close()
