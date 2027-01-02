// The flights of the beta: from the browser through the real server into the evaluation. node tests/flug.mjs <address> [folder for pictures]
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtempSync,writeFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {missions,create,action,step} from '../engine.js'
import {mark,named,called} from '../flug.js'
import {solve} from './solve.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright')
const [address,folder]=process.argv.slice(2),origin=new URL(address).origin,here=p=>fileURLToPath(new URL('../werkzeug/server/'+p,import.meta.url))
const dir=mkdtempSync(tmpdir()+'/flug-'),port=8700+Math.floor(Math.random()*90),env={...process.env,FLUG_DB:dir+'/flug.db',FLUG_PORT:port,FLUG_FROM:origin,FLUG_TOKEN:dir+'/token.sha256'}
const server=spawn('python3',['-I',here('flug.py'),'serve'],{env,stdio:['ignore','inherit','pipe']}),to='http://127.0.0.1:'+port+'/flug'
let said='';server.stderr.on('data',d=>said+=d)
const wait=ms=>new Promise(r=>setTimeout(r,ms)),rows=()=>execFileSync('python3',['-I',here('flug.py'),'export'],{env}).toString().split('\n').filter(Boolean).map(JSON.parse)
let browser
try{
  for(let i=0;;i++)try{assert.equal((await fetch(to)).status,200);break}catch(e){if(i>50)throw e;await wait(100)}
  for(const m of ["1","h4","p2","p5"])assert.equal(named(called(m)),m)
  assert.equal(named({...missions[0]}),undefined,'a level somebody built has no name')
  // The server takes exactly what flug.js sends.
  const post=async(o,from=origin)=>(await fetch(to,{method:'POST',headers:from?{origin:from}:{},body:typeof o==='string'?o:JSON.stringify(o)})).status
  const g=create(missions[0]);let quit
  const go=()=>{step(g);if(g.tick===400)quit={ticks:400,moves:[...g.log],end:'quit'}}
  for(const [t,x,y] of solve(missions[0],[[0,5],[6,1],[8,8],[10,2]],24,create(missions[0]))){while(g.tick<t&&!g.result)go();action(g,x,y);go()}
  while(g.path.length&&!g.result)go()
  assert.equal(g.result,'win')
  const one={run:'abcdefghijkl',flight:1,version:'2.19.0',mission:'1',map:mark(missions[0]),end:'win',ticks:g.tick,rules:g.rules,steering:'stelle',moves:g.log}
  assert.equal(await post({...one,...quit}),204);assert.equal(await post(one),204);assert.equal(await post({...one,...quit}),204)
  assert.deepEqual(rows().map(r=>[r.end,r.ticks]),[['win',g.tick]],'the end replaces what was sent on the way, never the other way round')
  assert.equal(await post({...one,flight:2,ticks:g.tick-1,moves:g.log}),204) // invented: does not fly like that
  for(const bad of [{...one,name:'x'},{...one,run:'<b>'},{...one,moves:[[0,'x',1]]},{...one,ticks:-1},{...one,flight:true},{...one,mission:'1\n'},[],'{','['.repeat(50000)])assert.equal(await post(bad),400,JSON.stringify(bad).slice(0,60))
  assert.equal(await post(one,'https://example.org'),403);assert.equal(await post(one,''),403);assert.equal(await post('x'.repeat(64001)),413)
  for(const screen of ['iPhone','handy','handy-schief','',null,390])assert.equal(await post({...one,screen}),400,String(screen))
  assert.equal(rows().length,2);assert.deepEqual(Object.keys(rows()[0]).sort(),['day','end','flight','id','map','mission','moves','rules','run','screen','steering','ticks','version'])
  assert.equal(rows()[0].screen,null,'a page from before 2.20.2')
  // Fetching the flights: only with the token, and never without a hash on the server.
  const get=async(query='',token='secret')=>{const r=await fetch(to+'/export'+query,{headers:token?{authorization:'Bearer '+token}:{}});return [r.status,await r.text()]}
  assert.equal((await get())[0],401,'no hash, no flights');writeFileSync(dir+'/token.sha256','\n');assert.equal((await get('',''))[0],401);assert.equal((await get())[0],401)
  writeFileSync(dir+'/token.sha256',createHash('sha256').update('secret').digest('hex')+'\n')
  assert.equal((await get('',''))[0],401);assert.equal((await get('','wrong'))[0],401);assert.equal((await get('?token=secret',''))[0],401)
  const end='{"end":true}\n'
  assert.deepEqual(await get(),[200,rows().map(r=>JSON.stringify(r)+'\n').join('')+end]);assert.deepEqual(await get('?mission=1,h6'),await get());assert.deepEqual(await get('?mission=p4'),[200,end])
  for(const q of ['?mission=','?mission=1;2','?mission=1%27','?mission=1&mission=2','?other=1','?x'])assert.equal((await get(q))[0],400,q)
  // The game.
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const open=async(w,h,flug)=>{
    const page=await (await browser.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true})).newPage(),sent=[],errors=[]
    page.on('request',r=>{if(r.url().startsWith(to))sent.push({...JSON.parse(r.postData()),heads:r.headers()})});page.on('pageerror',e=>errors.push(e.stack))
    await page.addInitScript(f=>{if(f)window.FLUG=f;localStorage.setItem('heist2.film','true');localStorage.setItem('heist2.sound','false')},flug)
    await page.goto(address+'?test&titel');await page.waitForFunction(()=>window.heist);await page.waitForSelector('#title [data-id=go]')
    return {page,sent,errors,picture:n=>folder&&page.screenshot({path:folder+'/'+n+w+'.png'})}
  }
  { // the note of the beta makes the last lines high: nothing above may run into them, on any screen, with the line of the mission too
    const {page,errors}=await open(402,670,to);await page.evaluate(()=>localStorage.setItem('heist2.won0','true'));await page.reload();await page.waitForSelector('#title p')
    for(const [w,h] of [[320,454],[320,568],[375,553],[375,667],[402,670],[402,714],[402,874],[568,320],[667,375],[844,390],[700,600],[1024,768],[1180,820]]){
      await page.setViewportSize({width:w,height:h})
      const [high,low,foot,end]=await page.evaluate(()=>{const at=e=>e.getBoundingClientRect(),q=s=>[...document.querySelectorAll('#title '+s)];return [at(q('.by')[0]).top,Math.max(...q('.aside button').map(b=>at(b).bottom)),Math.min(...q('footer>*').map(e=>at(e).top)),Math.max(...q('footer>*').map(e=>at(e).bottom))]})
      assert(high>=0&&low<=foot&&end<=h,'the first screen at '+w+'x'+h+': '+[high,low,foot,end])
    }
    assert.deepEqual(errors,[]);await page.context().close()
  }
  const start=async page=>{await page.tap('#title [data-id=go]');await page.waitForFunction(()=>window.heist().briefing);await page.waitForTimeout(500);await page.tap('[data-id=skip]')}
  const ticks=(page,n)=>page.waitForFunction(n=>window.heist().tick>n,n,{timeout:60000})
  await Promise.all([[390,844],[320,568],[844,390],[1180,820]].map(async([w,h])=>{
    const {page,errors,picture}=await open(w,h,to)
    assert.match(await page.textContent('#title .beta'),/BETAVERSION\s*Spielverläufe werden ohne Namen/);assert.equal(await page.getAttribute('#title .beta a','href'),'datenschutz.html#spielverlaeufe');await picture('beta')
    const over=await page.evaluate(()=>{const f=document.querySelector('#title footer').getBoundingClientRect();return [...document.querySelectorAll('#title button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().bottom>f.top+1).map(b=>b.dataset.id)});assert.deepEqual(over,[],'covered at '+w)
    await page.tap('#title [data-id=settings]');await page.waitForTimeout(300);await picture('senden')
    if(h>600)assert(await page.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollHeight<=d.clientHeight+1}),'settings scroll at '+w)
    await page.tap('dialog [data-id=senden]');assert.match(await page.textContent('dialog [data-id=senden]'),/aus/);assert.match(await page.textContent('#title .beta'),/keine Spielverläufe/)
    await page.reload();await page.waitForSelector('#title .beta');assert.match(await page.textContent('#title .beta'),/keine Spielverläufe/);assert.deepEqual(errors,[]);await page.context().close()
  }))
  const on=async()=>{ // given up, hidden and won: one flight each
    const {page,sent,errors}=await open(1180,820,to);await start(page);await ticks(page,320)
    const hide=()=>page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden})
    await hide();await page.waitForTimeout(500);assert.equal(sent.length,1);assert.equal(sent[0].end,'quit')
    await hide();await page.waitForTimeout(300);assert.equal(sent.length,1,'nothing new, nothing sent')
    await page.evaluate(()=>window.heist.win());await page.waitForTimeout(800);assert.deepEqual(sent.map(s=>[s.flight,s.end]).at(-1),[1,'win'])
    assert(!sent.some(s=>s.heads.referer||s.heads.cookie));assert(sent.every(s=>s.heads.origin!=='null'));assert.deepEqual(errors,[])
    assert.equal(rows().find(r=>r.run===sent[0].run).screen,'tablet-quer')
    const all=rows().filter(r=>r.run===sent[0].run);assert.deepEqual(all.map(r=>[r.flight,r.end,r.mission]),[[1,'win','1']])
    await page.goto(address+'datenschutz.html#spielverlaeufe');const text=await page.textContent('main');for(const s of ['180 Tagen','Zufallszahl','Abschalten'])assert(text.includes(s),s)
  }
  const kind=async(options,want)=>{ // what kind of screen, turned while the page is open too
    const page=await (await browser.newContext(options)).newPage();await page.goto(address+'?test')
    const see=()=>page.evaluate(async()=>(await import('./flug.js')).screening());assert.equal(await see(),want)
    const {width,height}=options.viewport;await page.setViewportSize({width:height,height:width});assert.notEqual(await see(),want);await page.context().close()
  }
  const finger={hasTouch:true,isMobile:true}
  await kind({viewport:{width:390,height:844},...finger},'handy-hoch');await kind({viewport:{width:844,height:390},...finger},'handy-quer');await kind({viewport:{width:820,height:1180},...finger},'tablet-hoch');await kind({viewport:{width:1440,height:900}},'rechner-quer')
  const off=async(flug,keep)=>{
    const {page,sent}=await open(1180,820,flug);if(!flug)assert.equal(await page.$('.beta'),null)
    if(keep){await page.tap('#title [data-id=settings]');await page.tap('dialog [data-id=senden]');await page.tap('dialog .close');await page.waitForTimeout(300)}
    else {await page.tap('#title [data-id=settings]');assert.equal(await page.$('dialog [data-id=senden]'),null);await page.tap('dialog .close');await page.waitForTimeout(300)}
    await start(page);await ticks(page,320);await page.evaluate(()=>window.heist.win());await page.waitForTimeout(800);assert.equal(sent.length,0)
  }
  await Promise.all([on(),off(to,true),off('',false)])
  writeFileSync(dir+'/fluege.jsonl',rows().map(r=>JSON.stringify(r)).join('\n'))
  const all=execFileSync('node',[here('auswerten.mjs'),dir+'/fluege.jsonl','1']).toString();console.log(all.replace(/#PH2R-\S+/g,'#PH2R-…'))
  assert.match(all,/je Gerät: Tablet 1 von 1/);assert.match(all,/3 Flüge in 2 Sitzungen/);assert.match(all,/#PH2R-/);assert.match(all,/2 Flüge nicht nachgeflogen/) // the invented one and the win without a flight
  { // invented: waits at the lock for ever, the evaluation must not wait with it
    const l=missions[2],g=create(l)
    for(const [t,x,y] of solve(l,[[15,6]],2)){while(g.tick<t&&!g.result)step(g);action(g,x,y)}
    while(!g.pinPrompt&&!g.result)step(g)
    assert(g.pinPrompt);writeFileSync(dir+'/schloss.jsonl',JSON.stringify({...one,day:'2026-01-01',mission:'3',map:mark(l),end:'quit',ticks:g.tick+500,moves:g.log}))
    assert.match(execFileSync('node',[here('auswerten.mjs'),dir+'/schloss.jsonl','3'],{timeout:20000}).toString(),/1 Flüge nicht nachgeflogen/)
    // The PIN was closed first, then typed: the server takes the flight, and it flies again. Nothing else gets in as a PIN.
    action(g,'pin','');action(g,15,6);while(!g.pinPrompt&&!g.result)step(g)
    action(g,'pin',l.pin);for(let i=0;i<20;i++)step(g)
    const real={...one,run:'pinpinpinpin',mission:'3',map:mark(l),end:g.result||'quit',ticks:g.tick,moves:g.log}
    assert.deepEqual(g.log.filter(m=>m[1]==='pin').map(m=>m[2]),['',l.pin]);assert.equal(await post(real),204)
    for(const p of ['abc','4171','41','417\n',417,null,['417']])assert.equal(await post({...real,moves:[[1,'pin',p]]}),400,String(p))
    writeFileSync(dir+'/schloss.jsonl',(await get('?mission=3'))[1]);const lock=execFileSync('node',[here('auswerten.mjs'),dir+'/schloss.jsonl','3'],{timeout:20000}).toString()
    assert.match(lock,/1 Flüge:/);assert.doesNotMatch(lock,/nicht nachgeflogen/)
  }
  assert.equal(said,'');console.log('flug ok')
}finally{await browser?.close();server.kill()}
