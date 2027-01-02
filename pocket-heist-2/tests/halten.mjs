// What must not stop the game: a key pressed twice, a picture that never comes, a browser that keeps nothing, one error in one picture.
// And what has to stay reachable: no button under another one on tablets and phones, the whole number pad sideways.
// node tests/halten.mjs <address> [folder for pictures] [part]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const [address='http://localhost:8123/pocket-heist-2/',folder,only]=process.argv.slice(2)
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
async function open({width=1280,height=720,won=0,touch=false,init,route,query='?test'}={}){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch}),page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.addInitScript(n=>{try{for(const k of ['film','dach','film1','r1','r2','film2','r3','dach2','r4','film3','r5','film4','intro2','zwei','zeichen','kasten'])localStorage.setItem('heist2.'+k,'true');for(let i=0;i<n;i++)localStorage.setItem('heist2.won'+i,'true')}catch{}},won)
  if(init)await context.addInitScript(init)
  if(route)await route(context)
  await page.goto(address+query)
  const ready=()=>page.waitForFunction(()=>window.heist&&!window.heist().between)
  const fly=async i=>{ // into mission i, the briefing skipped
    await page.click('[data-id=missions]');await page.click('dialog [data-id=mission-'+i+']');await page.click('[data-id=start]')
    await page.waitForFunction(()=>window.heist().briefing);await page.click('[data-id=skip]');await page.waitForFunction(()=>!window.heist().briefing&&window.heist().tick>5)
  }
  return {page,errors,ready,fly,picture:n=>folder&&page.screenshot({path:folder+'/'+n+'.png'}),close:()=>context.close()}
}
const shown=page=>page.evaluate(()=>document.querySelector('dialog').open&&document.querySelector('dialog h2').textContent)
const tests={
  async move(){ // the old address leads to the new one and the save comes along, with everything else answered from here
    const {pathname:here,origin}=new URL(address)
    const t=await open({won:0,query:'?test',route:async c=>{
      for(const host of ['https://sxxs.github.io/','https://nurnochdreikerne.de/'])await c.route(host+'**',async r=>{
        const u=new URL(r.request().url()),path=u.host==='sxxs.github.io'?u.pathname.replace('/misc-public/pocket-heist-2/',here):here+u.pathname.slice(1)
        if(u.pathname==='/flug')return r.fulfill({status:204})
        const a=await c.request.get(origin+path),body=await a.body()
        return r.fulfill({status:a.status(),contentType:a.headers()['content-type'],body:u.host==='sxxs.github.io'&&/stand\.js$/.test(path)?body.toString().replace('const MOVED=false','const MOVED=true'):body})
      })
    }}),{page}=t;await t.ready()
    await page.route('https://sxxs.github.io/misc-public/pocket-heist-2/leer',r=>r.fulfill({contentType:'text/html',body:''}))
    await page.goto('https://sxxs.github.io/misc-public/pocket-heist-2/leer');await page.evaluate(()=>{for(let i=0;i<5;i++)localStorage.setItem('heist2.won'+i,'true')})
    await page.goto('https://sxxs.github.io/misc-public/pocket-heist-2/?test');await page.waitForURL(u=>u.host==='nurnochdreikerne.de');await page.waitForSelector('dialog[open] [data-id=take]',{timeout:30000})
    assert.match(await page.textContent('dialog'),/Weiter bei Mission 6/);await page.waitForTimeout(600);await t.picture('umzug');await page.click('dialog [data-id=take]')
    await page.waitForFunction(()=>localStorage.getItem('heist2.won4')==='true')
    await page.goto('https://sxxs.github.io/misc-public/pocket-heist-2/?test');await page.waitForURL(u=>u.host==='nurnochdreikerne.de');await t.ready();assert.equal(await shown(page),false,'asked only once')
    assert.deepEqual(t.errors,[]);await t.close()
  },
  async escape(){ // pauses and goes on, and never closes what wants an answer
    const t=await open({won:1}),{page}=t;await t.ready();await t.fly(0)
    await page.keyboard.press('Escape');await page.waitForTimeout(300);assert.equal(await shown(page),'Pause')
    await page.keyboard.press('Escape');await page.waitForTimeout(300);assert.equal(await shown(page),false)
    await page.evaluate(()=>window.heist.win());await page.waitForSelector('dialog[open] [data-id^=mission-]',{timeout:20000})
    for(let i=0;i<4;i++){await page.keyboard.press('Escape');await page.waitForTimeout(150)}
    assert(await page.$('dialog[open] [data-id^=mission-]'),'the result stays');assert.deepEqual(t.errors,[]);await t.close()
  },
  async keys(){ // buttons reached with Tab
    const t=await open({won:1}),{page}=t;await t.ready()
    await page.focus('[data-id=start]');await page.keyboard.press('Space');await page.waitForFunction(()=>window.heist().briefing)
    await page.focus('[data-id="dial-#"]');await page.keyboard.press('Enter');await page.waitForSelector('.keys')
    assert((await page.evaluate(()=>window.heist())).briefing,'the telephone opens')
    await page.click('[data-id=dial-1]');await page.keyboard.press('Space');await page.waitForFunction(()=>!window.heist().briefing);assert.deepEqual(t.errors,[]);await t.close()
  },
  async moment(){ // the picture of a moment between two missions does not come: the next mission all the same
    const t=await open({won:1,init:()=>localStorage.removeItem('heist2.kasten'),route:c=>c.route('**/art/kasten*',r=>r.abort())}),{page}=t
    await page.waitForFunction(()=>window.heist);await page.click('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing,null,{timeout:20000});await t.close()
  },
  async nothing(){ // nothing can be kept: what was won counts until the page is closed, and mission 3 opens its gate
    const t=await open({init:()=>{Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}}}),{page}=t;await page.waitForFunction(()=>window.heist)
    const n=await page.evaluate(async()=>{const {store,read}=await import('./share.js');return [store('won0',true),read('won0',false)]});assert.deepEqual(n,[false,true]);await t.close()
  },
  async error(){ // one error in one picture
    const t=await open({won:1}),{page}=t;await t.ready();await t.fly(0)
    await page.evaluate(()=>{const v=window.heist.view,draw=v.draw;v.draw=function(...a){v.draw=draw;throw Error('once')}})
    await page.waitForTimeout(400);const from=(await page.evaluate(()=>window.heist())).tick;await page.waitForFunction(n=>window.heist().tick>n+20,from,{timeout:20000});assert.deepEqual(t.errors,['once']);await t.close()
  },
  async start(){ // a file is missing or the browser is too old: somebody says so
    for(const [what,f] of [['style.css',r=>r.abort()],['app.js',r=>r.fulfill({contentType:'text/javascript',body:'let let=1'})]]){
      const t=await open({route:c=>c.route('**/'+what+'?*',f)}),{page}=t
      await page.waitForFunction(()=>/abgebrochen|startet hier nicht/.test(document.querySelector('.boot')?.textContent),null,{timeout:15000});await t.picture('start-'+what);await t.close()
    }
  },
  async reach(){ // every button in flight can be pressed, with the button for the socket too
    for(const [width,height] of [[600,960],[744,1133],[820,1180],[1024,768],[1024,1366],[1180,820],[667,375],[844,390],[390,844]]){
      for(const i of [6,12,19]){
        const t=await open({width,height,won:20,touch:true}),{page}=t;await t.ready();await t.fly(i);await page.evaluate(()=>{const u=document.querySelector('[data-id=use]');if(u){u.hidden=false;Object.defineProperty(u,'hidden',{set(){},get:()=>false,configurable:true})}})
        const under=await page.evaluate(()=>[...document.querySelectorAll('main button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().width).flatMap(b=>{const r=b.getBoundingClientRect();return [.2,.5,.8].filter(k=>!b.contains(document.elementFromPoint(r.left+r.width*k,r.top+r.height/2))).map(k=>b.dataset.id+' '+k)}))
        await t.picture('tasten-'+width+'-'+(i+1));assert.deepEqual(under,[],width+'x'+height+' mission '+(i+1));await t.close()
      }
    }
  },
  async pad(){ // mission 3 sideways on a phone: the pad with its check mark and the word about a wrong number
    for(const [width,height] of [[667,375],[844,330],[844,390],[390,844]]){
      const t=await open({width,height,won:3,touch:true}),{page}=t;await t.ready();await t.fly(2)
      await page.evaluate(()=>{const g=window.heist.game();g.guards=[];g.player.x=14;g.player.y=6;g.path=[{x:15,y:6}]})
      await page.waitForSelector('dialog[open] .digits',{timeout:15000}).catch(()=>{throw Error('no pad')})
      const out=await page.evaluate(()=>{const d=document.querySelector('dialog').getBoundingClientRect();return [...document.querySelectorAll('dialog .digits button,dialog .error,dialog .pin')].filter(b=>{const r=b.getBoundingClientRect();return r.bottom>Math.min(d.bottom,innerHeight)+1}).length})
      await t.picture('ziffern-'+width+'x'+height);assert.equal(out,0,'pad at '+width+'x'+height);await t.close()
    }
  },
  async editor(){ // the tools for the other drone come after mission 11
    for(const won of [3,11]){const t=await open({won,init:won<11?()=>localStorage.removeItem('heist2.zwei'):undefined}),{page}=t;await t.ready();await page.click('[data-id=editor]');await page.waitForSelector('.palette');assert.equal(!!await page.$('[data-id=brush-Z]'),won>10);assert.deepEqual(t.errors,[]);await t.close()}
  }
}
try{for(const [name,f] of Object.entries(tests))if(!only||name===only){await f();console.log(name+' ok')}}finally{await browser.close()}
