// Real touch events in a browser: node tests/touch.mjs <address> [folder for pictures]
// Needs Playwright. About a minute; a name as third argument runs one part.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const [address='http://localhost:8123/pocket-heist-2/',folder,only]=process.argv.slice(2)
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
async function open(width=1180,height=820,won=0){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),page=await context.newPage(),errors=[]
  await context.addInitScript(n=>{for(const k of ['film','dach','film1'])localStorage.setItem('heist2.'+k,'true');for(let i=0;i<n;i++)localStorage.setItem('heist2.won'+i,'true')},won) // the films have a test of their own
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url()))errors.push(r.status()+' '+r.url())})
  await page.goto(address+'?test')
  await page.waitForFunction(()=>window.heist)
  const cdp=await context.newCDPSession(page)
  const touch=(type,...p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p.map(([x,y],id)=>({x,y,id}))})
  const see=()=>page.evaluate(()=>window.heist())
  const until=async(f,what)=>{for(let i=0;i<60;i++){const s=await see();if(f(s))return s;await page.waitForTimeout(150)}assert.fail(what+' '+JSON.stringify(await see()))}
  const still=async()=>{for(let a=[0],b;;a=b){await page.waitForTimeout(250);b=(await see()).camera;if(b.every((v,i)=>Math.abs(v-a[i])<1))return}} // the camera has arrived
  return {page,touch,see,until,still,errors,picture:n=>folder&&page.screenshot({path:folder+'/'+n+'.png'})}
}
async function play(){
  const {page,touch,see,until,still,errors,picture}=await open()
  await page.tap('[data-id=start]')
  let s=await until(s=>s.briefing&&s.text,'briefing speaks')
  assert.equal(s.tick,0)
  await page.waitForTimeout(1500);await picture('briefing')
  await page.tap('[data-id=skip]')
  s=await until(s=>s.tick>0&&s.following,'mission runs')
  await still()
  const a=await see()
  // Two fingers: the camera is free, the thief stays.
  await touch('touchStart',[500,400]);await touch('touchStart',[500,400],[600,400])
  for(let i=1;i<=8;i++)await touch('touchMove',[500-i*20,400+i*5],[600-i*20,400+i*5])
  await touch('touchEnd')
  const b=await see()
  assert(!b.following&&Math.abs(b.camera[0]-a.camera[0]+160)<12,'pan '+(b.camera[0]-a.camera[0]))
  assert.deepEqual(b.player,a.player)
  await page.waitForTimeout(500);assert.deepEqual((await see()).camera,b.camera,'the view stays where it was put')
  await picture('umsehen')
  // Pinch.
  await touch('touchStart',[500,400]);await touch('touchStart',[500,400],[600,400])
  for(let i=1;i<=6;i++)await touch('touchMove',[500-i*8,400],[600+i*8,400])
  await touch('touchEnd')
  assert((await see()).camera[2]>b.camera[2]*1.25,'pinch zooms')
  await page.tap('[data-id=ride]')
  assert((await see()).following)
  await page.waitForTimeout(1500)
  // Drag with one finger: the thief flies up right until the finger is lifted.
  const start=await see()
  await touch('touchStart',[600,500]);await touch('touchMove',[620,490]);await touch('touchMove',[650,475])
  s=await until(s=>s.player[1]<=start.player[1]-1.4,'stick moves the thief')
  await picture('stick')
  assert(s.following)
  await touch('touchEnd')
  await page.waitForTimeout(700);const c=await see();await page.waitForTimeout(400);assert.deepEqual((await see()).player,c.player,'stops after the finger is gone')
  // A tap on a field: back to following, and there.
  const [x,y]=await page.evaluate(()=>window.heist().where(1,5))
  await page.touchscreen.tap(x,y)
  await until(s=>s.player[0]===1&&s.player[1]===5,'tap flies there')
  assert.deepEqual(errors,[]);console.log('play ok')
}
async function edit(){
  const {page,touch,see,until,errors,picture}=await open()
  await page.tap('[data-id=editor]')
  await until(s=>s.mode==='edit','editor')
  const rows=(await see()).rows
  const swipe=async(...f)=>{ // f: one or two starting points, all move by 120/40
    await touch('touchStart',f[0]);if(f[1])await touch('touchStart',...f)
    for(let i=1;i<=6;i++)await touch('touchMove',...f.map(([x,y])=>[x+i*20,y+i*7]))
    await touch('touchEnd')
  }
  let a=await see();await swipe([420,600]);let b=await see()
  assert.deepEqual(b.rows,rows,'the hand paints nothing');assert(b.camera[0]-a.camera[0]>90,'one finger pans')
  await page.tap('[data-id="brush-#"]')
  a=await see();await swipe([700,420],[800,420]);b=await see()
  assert.deepEqual(b.rows,rows,'two fingers paint nothing');assert(b.camera[0]-a.camera[0]>90,'two fingers pan')
  // The first finger has begun a stroke already when the second one lands.
  const [px,py]=await page.evaluate(()=>window.heist().where(4,5))
  await touch('touchStart',[px,py]);await touch('touchMove',[px+30,py+15]);await touch('touchMove',[px+60,py+30])
  assert.notDeepEqual((await see()).rows,rows,'one finger paints')
  await touch('touchStart',[px+60,py+30],[px+200,py])
  assert.deepEqual((await see()).rows,rows,'the stroke is taken back');await touch('touchEnd')
  await touch('touchStart',[px,py]);await touch('touchMove',[px+30,py+15]);await touch('touchMove',[px+60,py+30]);await touch('touchEnd')
  b=await see();assert.equal(b.rows[5].slice(4,6),'##');await page.waitForTimeout(500);await picture('editor')
  await page.tap('[data-id=undo]');assert.deepEqual((await see()).rows,rows)
  // Turn and move a drone with the hand.
  await page.tap('[data-id=brush-pan]')
  const at=(x,y)=>page.evaluate(([x,y])=>window.heist().where(x,y),[x,y])
  const [gx,gy]=await at(4,4);const t=rows[4][4];assert.equal(t,'5')
  await page.touchscreen.tap(gx,gy);await page.tap('[data-id=turn]')
  assert.equal((await see()).rows[4][4],"6")
  const [hx,hy]=await at(5,4)
  await touch('touchStart',[gx,gy]);await touch('touchMove',[gx+20,gy+10]);await touch('touchMove',[hx,hy]);await touch('touchEnd')
  assert.equal((await see()).rows[4].slice(4,6),".6")
  await page.waitForTimeout(400);await picture('hand')
  assert.deepEqual(errors,[]);console.log('edit ok')
}
// The seventh mission: a tap on a socket puts the key in, the button takes it out, flying past does nothing.
async function key(){
  const {page,touch,see,until,still,errors,picture}=await open(390,844,6)
  await page.tap('[data-id=missions]');await page.tap('[data-id=mission-6]');await page.tap('[data-id=start]')
  await until(s=>s.briefing&&s.text,'briefing speaks');await page.tap('[data-id=skip]')
  await until(s=>s.tick>0,'mission runs')
  const tap=async(x,y)=>{await still();const [a,b]=await page.evaluate(([x,y])=>window.heist().where(x,y),[x,y]);await page.touchscreen.tap(a,b);return until(s=>s.player[0]===x&&s.player[1]===y,'flies to '+x+','+y)}
  const word=()=>page.textContent('#key strong'),button=()=>page.isVisible('[data-id=use]')
  await tap(5,7);await tap(7,7);await page.waitForTimeout(300);assert.equal(await word(),'dabei');assert(!await button());await picture('schluessel')
  await tap(4,6);await tap(1,6);await page.waitForTimeout(300);assert.equal(await word(),'steckt');assert(await button());await picture('fassung')
  const box=q=>page.locator(q).boundingBox(),all=await Promise.all(['use','cloak','restart','pause'].map(k=>box('[data-id='+k+']')))
  all.forEach((a,i)=>all.slice(i+1).forEach(b=>assert(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,'buttons overlap')))
  await page.tap('[data-id=use]');await page.waitForTimeout(300);assert.equal(await word(),'dabei')
  await tap(1,7);assert(!await button())
  await touch('touchStart',[200,500]);await touch('touchMove',[215,492]);await touch('touchMove',[250,475]) // the stick: up right, over the socket
  await until(s=>s.player[1]<=5,'the stick passes');await touch('touchEnd');await page.waitForTimeout(500)
  assert.equal(await word(),'dabei','flying past changes nothing')
  assert.deepEqual(errors,[]);console.log('key ok')
}
// The ninth mission on a phone and on a tablet: from behind the first guard gives up three cores at once and falls asleep.
async function back(){
  for(const [w,h] of [[390,844],[1180,820]]){
    const {page,see,until,errors,picture}=await open(w,h,9),name=n=>picture(n+w)
    const apart=async()=>{ // no two buttons share a place
      const all=await page.$$eval('main button',l=>l.map(b=>b.getBoundingClientRect()).filter(r=>r.width).map(r=>[r.left,r.top,r.right,r.bottom]))
      all.forEach((a,i)=>{assert(a[0]>=0&&a[2]<=w&&a[3]<=h,'button outside');all.slice(i+1).forEach(b=>assert(a[2]<=b[0]+1||b[2]<=a[0]+1||a[3]<=b[1]+1||b[3]<=a[1]+1,'buttons overlap '+a+' '+b))})
    }
    await page.tap('[data-id=missions]');await page.tap('[data-id=mission-9]');await page.waitForTimeout(700);await name('zehn');await apart()
    await page.tap('[data-id=missions]');await page.tap('[data-id=mission-8]');await page.waitForTimeout(500);await name('neun');await apart()
    await page.tap('[data-id=start]');await until(s=>s.briefing&&s.text,'briefing speaks');await page.tap('[data-id=skip]');await until(s=>s.tick>60,'mission runs')
    assert.equal(await page.textContent('#cores strong'),'0 / 6');await page.waitForTimeout(700);await apart();await name('anfang')
    const [x,y]=await page.evaluate(()=>window.heist().where(1,1)); // the guard itself
    await page.touchscreen.tap(x,y)
    await until(s=>s.taken===3,'the guard is emptied');for(const n of [1,2,3,4,5]){await name('leeren'+n+'-');await page.waitForTimeout(250)}
    await page.waitForTimeout(200);assert.equal(await page.textContent('#cores strong'),'3 / 6')
    assert.deepEqual((await see()).player,[1,2],'stays behind it')
    const [a,b]=await page.evaluate(()=>window.heist().where(2,4));await page.touchscreen.tap(a,b);await until(s=>s.player[1]===4,'flies on');await page.waitForTimeout(2500);await name('schlaeft')
    assert.equal((await see()).result,undefined);assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('back ok')
}
// The editor gives a guard three cores and takes them back.
async function cheer(){ // whoever taps during the cheering still gets BRAVO and hears Vera, also on a slow line
  const {page,until,errors,picture}=await open(1180,820,1)
  await page.route('**/stimme/s1.mp3*',async r=>{await new Promise(f=>setTimeout(f,4000));await r.continue()})
  await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.waitForTimeout(700)
  await page.tap('[data-id=skip]');await until(s=>s.tick>0,'mission runs')
  await page.evaluate(()=>{
    let from;window.word=0;window.heard=0
    const look=()=>{
      if(document.querySelector('#glory h2')){from??=performance.now();window.word=performance.now()-from}
      if(window.heist().voice>.02)window.heard++
      requestAnimationFrame(look)
    }
    look();window.heist.win()
  })
  await until(s=>s.glory>1,'cheering');await page.touchscreen.tap(500,400);await page.touchscreen.tap(520,410)
  await page.waitForSelector('#glory h2',{timeout:9000});await page.waitForTimeout(500);await picture('bravo')
  await page.waitForSelector('dialog[open] [data-id=mission-2]',{timeout:20000})
  await page.waitForFunction(()=>window.heard>5,null,{timeout:9000})
  assert(await page.evaluate(()=>window.word)>900,'BRAVO can be read');assert.deepEqual(errors,[]);console.log('cheer ok')
}
async function load(){
  for(const [w,h] of [[390,844],[1180,820]]){
    const {page,see,until,errors,picture}=await open(w,h)
    await page.tap('[data-id=editor]');await until(s=>s.mode==='edit','editor');await page.waitForTimeout(300)
    const [x,y]=await page.evaluate(()=>window.heist().where(4,4));await page.touchscreen.tap(x,y);await page.tap('[data-id=fill]')
    assert.deepEqual((await see()).backs,[[4,4,'***']]);await page.waitForTimeout(400);await picture('fuellen'+w)
    await page.tap('[data-id=fill]');assert.equal((await see()).backs,undefined)
    await page.tap('[data-id=undo]');assert.deepEqual((await see()).backs,[[4,4,'***']])
    assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('load ok')
}
await Promise.all([play,edit,key,back,cheer,load].filter(f=>!only||f.name===only).map(f=>f()))
await browser.close()
