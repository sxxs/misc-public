// Real touch events in a browser: node tests/touch.mjs <address> [folder for pictures]
// Needs Playwright. About a minute; a name as third argument runs one part.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const [address='http://localhost:8123/pocket-heist-2/',folder,only]=process.argv.slice(2)
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
async function open(width=1180,height=820,won=0){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/140.0 Safari/537.36',isMobile:true}),page=await context.newPage(),errors=[]
  await context.addInitScript(n=>{for(const k of ['film','dach','film1','r1','r2','film2'])localStorage.setItem('heist2.'+k,'true');for(let i=0;i<n;i++)localStorage.setItem('heist2.won'+i,'true')},won) // the films have a test of their own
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
async function signal(){
  const {page,until,errors,picture}=await open(390,844)
  await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing')
  await page.tap('[data-id=skip]');await until(s=>s.tick>0,'playing')
  await page.tap('#cloak');await page.waitForSelector('#cloak.active')
  await picture('tarnung')
  await page.evaluate(()=>{const g=window.heist.game();g.noticed=true;g.cloak=0})
  await page.tap('#cloak')
  assert.match(await page.textContent('#toast'),/lädt die Tarnung nicht auf/)
  await page.evaluate(()=>{
    const g=window.heist.game(),b=g.guards[0]
    g.other={drone:{t:'S',second:true,x:b.cx,y:b.cy},path:[],still:0}
    g.giver={...g.player};g.awake=g.tick-300;g.alarm=39
  })
  await page.waitForSelector('dialog[open] [data-id=retry]')
  assert.match(await page.textContent('dialog'),/andere Drohne war zu nah/)
  await page.tap('[data-id=retry]');await until(s=>!s.result&&s.tick>0,'retry')
  assert.deepEqual(errors,[]);console.log('signal ok')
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
async function adapt(){ // seen: a sign and a word. Two first tries won: one more guard. Two failures: back again, and a little help
  const {page,see,until,errors,picture}=await open(1180,820,3),game=f=>page.evaluate(f)
  const go=async()=>{await until(s=>s.briefing,'briefing');await page.waitForTimeout(400);await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')}
  const lose=async()=>{await game(()=>{const g=window.heist.game();g.wary=2;g.alarm=99});await page.waitForSelector('dialog[open] [data-id=retry]',{timeout:20000})}
  assert.equal((await see()).guards,5);await page.tap('[data-id=start]');await go()
  await game(()=>{const g=window.heist.game();g.alarm=11;g.spot=undefined;const t=setInterval(()=>{if(g.wary)return clearInterval(t);g.alarm=11},5)})
  await page.waitForFunction(()=>window.heist.game().wary>0);assert.match(await page.textContent('#toast'),/bemerkt/)
  await page.waitForTimeout(900);await picture('wachsam')
  await game(()=>window.heist.win());await page.waitForSelector('dialog[open] [data-id=mission-4]',{timeout:30000})
  assert.deepEqual(await game(()=>JSON.parse(localStorage.getItem('heist2.form'))),{even:1,seen:1})
  // After the easy version the hard one can be chosen; afterwards the dialog says which one it was.
  await page.waitForTimeout(500);await picture('leicht-geschafft');assert(!await page.$('dialog .hard'));await page.tap('dialog [data-id=hard-3]')
  await until(s=>s.guards===6,'chosen');await page.tap('[data-id=start]');await go()
  await lose();await page.waitForTimeout(400);await page.tap('dialog [data-id=retry]');await until(s=>s.tick>0,'again');await lose();await page.waitForTimeout(400);await page.tap('dialog [data-id=retry]')
  await until(s=>s.tick>0&&s.guards===6,'what was chosen stays')
  await game(()=>window.heist.win());await page.waitForSelector('dialog[open] [data-id=mission-4]',{timeout:30000});assert.match(await page.textContent('dialog'),/Schwere Fassung/);assert(!await page.$('dialog [data-id=hard-3]'))
  await page.waitForTimeout(500);await picture('schwer-geschafft');await page.tap('dialog [data-id=home]');await page.tap('[data-id=missions]');await page.waitForSelector('dialog [data-id=mission-3]')
  assert.match(await page.textContent('dialog [data-id=mission-3]'),/schwer/);await page.tap('dialog [data-id=mission-3]');await until(s=>s.guards===5,'the list decides anew')
  await game(()=>localStorage.setItem('heist2.form','{"even":2,"seen":1}'))
  await page.waitForTimeout(500);await page.tap('[data-id=missions]');await page.tap('dialog [data-id=mission-3]')
  await until(s=>s.guards===6,'one more guard');await page.waitForTimeout(900);await picture('eine-mehr')
  await page.tap('[data-id=start]');await until(s=>/sehr schnell/.test(s.text),'her own briefing');await go()
  assert.equal(await game(()=>window.heist.game().strict),1)
  await lose();await page.waitForTimeout(500);await page.tap('dialog [data-id=retry]');await until(s=>s.tick>0,'second');assert.equal((await see()).guards,6)
  await lose();await page.waitForTimeout(500);await page.tap('dialog [data-id=retry]');await until(s=>s.tick>0,'third')
  assert.deepEqual(await game(()=>{const g=window.heist.game();return [g.guards.length,g.strict,g.mercy,g.wary]}),[5,0,1,-1])
  assert.deepEqual(errors,[]);console.log('adapt ok')
}
async function title(){ // the first screen goes on where one was; all missions and films fit on one screen; on a phone little stands in the way
  // Silent until the first touch, like Safari.
  for(const [w,h] of [[1180,820],[844,390],[390,844],[820,1180]]){
    const {page,until,errors,picture}=await open(w,h,8);await page.addInitScript(()=>{const A=window.AudioContext;window.AudioContext=class extends A{constructor(...x){super(...x);this.suspend()}get state(){return this.woken?super.state:'suspended'}resume(){this.woken=true;return super.resume()}};window.S=[];const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){S.push(this.buffer.duration);return o.apply(this,a)}});await page.goto(address+'?test&titel');await page.waitForSelector('#title h1')
    assert(await page.isVisible('#title.asleep .tap')&&!await page.isVisible('#title [data-id=go]'));await picture('tippen'+w)
    await page.touchscreen.tap(30,h/2);await page.waitForSelector('#title [data-id=go]') // anywhere on the screen
    assert.match(await page.textContent('#title'),/Weiter\s*Mission 09/);await page.waitForTimeout(600);await picture('titel'+w)
    await page.waitForFunction(()=>window.S.some(d=>Math.abs(d-45.9)<.1)) // its own music, at once
    const under=await page.evaluate(()=>{const f=document.querySelector('#title footer').getBoundingClientRect();return [...document.querySelectorAll('#title .aside button')].some(b=>b.getBoundingClientRect().bottom>f.top)});assert(!under,'the last line is free at '+w)
    assert.equal(await page.getAttribute('#title footer a','href'),'impressum.html')
    await page.tap('#title [data-id=help]');await page.waitForTimeout(300);assert.match(await page.textContent('dialog'),/Version \d+\.\d+\.\d+ /);await picture('hilfe'+w);await page.tap('dialog [data-id=close]');await page.waitForTimeout(200)
    await page.tap('#title [data-id=missions]');await page.waitForSelector('dialog .map')
    const [all,high,cut]=await page.evaluate(()=>{const d=document.querySelector('dialog');return [d.scrollHeight,d.clientHeight,[...d.querySelectorAll('.tile')].filter(t=>t.scrollHeight>t.clientHeight+1).map(t=>t.innerText)]})
    assert(all<=high+1,'scrolls at '+w+': '+all+' > '+high);assert.deepEqual(cut,[],'cut off at '+w);await picture('karte'+w)
    assert.deepEqual(await page.$$eval('.map .reel',l=>l.map(b=>b.dataset.id)),['see-dach','see-film1','see-r1'])
    await page.tap('dialog [data-id=close]');await page.waitForTimeout(300)
    await page.tap('#title [data-id=go]');await until(s=>s.briefing,'straight to the briefing');assert(await page.isHidden('#title'))
    await page.waitForTimeout(500);await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    if(Math.min(w,h)<500)assert(await page.evaluate(()=>document.querySelector('.brief').getBoundingClientRect().height)<30,'one small line')
    await page.waitForTimeout(300);await picture('flug'+w);await page.tap('[data-id=pause]');await page.tap('dialog [data-id=mute]');assert.match(await page.textContent('dialog'),/Ton einschalten/)
    assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('title ok')
}
async function pair(){ // mission 11: wake the empty guard with a tap, switch, both to the exit
  for(const [w,h] of [[1180,820],[390,844],[844,390]]){
    const {page,until,errors,picture,still}=await open(w,h,10)
    await page.tap('[data-id=start]');await until(s=>s.briefing&&s.text,'briefing');assert(await page.isHidden('[data-id=swap]').catch(()=>true))
    await page.waitForTimeout(300);await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    const game=f=>page.evaluate(f),tap=async(x,y)=>{await still();const p=await page.evaluate(([x,y])=>window.heist().where(x,y),[x,y]);await page.touchscreen.tap(...p)}
    await game(()=>{const g=window.heist.game();g.guards=[];Object.assign(g.player,{x:8,y:8});g.path=[]});await page.waitForTimeout(900)
    assert(await page.isHidden('[data-id=swap]'))
    await tap(11,8);await page.waitForFunction(()=>/Drei leere Felder/.test(document.querySelector('#toast').textContent));assert(await game(()=>!window.heist.game().other))
    await game(()=>{for(let i=0;i<5;i++)window.heist.game().taken.add(3000+i)});await page.waitForTimeout(400);await picture('haken'+w)
    await tap(11,8);await page.waitForFunction(()=>window.heist.game().other);assert.match(await page.textContent('#toast'),/Umschalten/)
    const b=await page.locator('[data-id=swap]').boundingBox();assert(b.height>=40&&b.x>=0&&b.x+b.width<=w&&b.y+b.height<=h,'button at '+w)
    await page.waitForFunction(()=>{const g=window.heist.game();return g.tick-g.awake>200});await picture('wach'+w)
    await page.tap('[data-id=swap]');assert(await game(()=>window.heist.game().player.second));await page.waitForTimeout(300)
    await tap(10,8);assert(await game(()=>!window.heist.game().player.second),'a tap on the other drone switches too')
    // One alone at the exit, then both.
    await game(()=>{const g=window.heist.game();Object.assign(g.player,{x:15,y:1})});await tap(14,1);await page.waitForFunction(()=>/andere Drohne/.test(document.querySelector('#toast').textContent));await picture('allein'+w)
    await game(()=>{const g=window.heist.game();Object.assign(g.other.drone,{x:15,y:1})});await page.tap('[data-id=swap]');await tap(14,1)
    await page.waitForFunction(()=>window.heist().glory>.6,null,{timeout:30000});await picture('jubel'+w)
    await page.waitForFunction(()=>window.heist().glory>1);await page.touchscreen.tap(w/2,h/2);await page.waitForSelector('dialog[open] [data-id=retry]',{timeout:60000});await page.waitForTimeout(400);await picture('ende'+w)
    assert(await game(()=>localStorage.getItem('heist2.won10')==='true'));assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('pair ok')
}
async function swipe(){ // a quick swipe is one field, a resting finger flies on; Safari on the iPad drops the full screen: pause, one tap back
  const {page,until,errors,picture}=await open(1180,820,3);await page.addInitScript(()=>Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5}));await page.reload();await page.waitForFunction(()=>window.heist);const cdp=await page.context().newCDPSession(page)
  const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p[0],y:p[1]}]:[]})
  const see=()=>page.evaluate(()=>window.heist()),wait=n=>page.waitForTimeout(n)
  await page.tap('[data-id=missions]');await page.tap('dialog [data-id=mission-0]');await wait(400);await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await wait(500);await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs');await wait(300)
  const far=async(ms,sx,sy)=>{
    // Inside the page, a slow test machine would stretch the swipe.
    const [took,a]=await page.evaluate(([ms,sx,sy])=>new Promise(done=>{
      const el=document.querySelector('#world'),fire=(t,k)=>el.dispatchEvent(new PointerEvent(t,{pointerId:7,pointerType:'touch',bubbles:true,clientX:600+k*72*sx,clientY:500+k*36*sy}))
      const a=window.heist().player,t0=performance.now();fire('pointerdown',0)
      const go=()=>{const k=Math.min(1,(performance.now()-t0)/ms);fire('pointermove',k);if(k<1)return setTimeout(go,8);const took=performance.now()-t0;fire('pointerup',1);done([took,a])}
      go()
    }),[ms,sx,sy])
    let b;for(let last;;last=b){await wait(400);b=(await see()).player;if(b.every(v=>v%1===0)&&last&&last[0]===b[0]&&last[1]===b[1])break}
    if(took>190)return 1 // too slow to be a swipe
    return Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])
  }
  for(const ms of [40,90,140])for(const s of [-1,1])assert.equal(await far(ms,1,s),1,'one field after '+ms+' ms')
  await page.tap('[data-id=retry]');await until(s=>s.tick>0&&s.tick<200,'again');await wait(300)
  let most=0 // whichever way is free
  for(const [x,y] of [[640,480],[560,480],[560,520],[640,520]]){
    const a=(await see()).player;await touch('touchStart',[600,500]);await touch('touchMove',[x,y]);await wait(800);await touch('touchEnd');await wait(500)
    const b=(await see()).player;most=Math.max(most,Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]))
  }
  assert(most>=2,'a resting finger flies on '+most)
  await page.tap('[data-id=full]');await page.waitForFunction(()=>document.fullscreenElement);await wait(400)
  await page.evaluate(()=>document.exitFullscreen());await page.waitForSelector('dialog [data-id=again]');await wait(300);await picture('gefallen')
  const t=(await see()).tick;await wait(400);assert.equal((await see()).tick,t,'waits')
  await page.tap('dialog [data-id=again]');await page.waitForFunction(()=>document.fullscreenElement);await until(s=>s.tick>t,'goes on')
  await page.tap('[data-id=full]');await wait(500);assert(!await page.$('dialog[open]'),'left on purpose: no question')
  await page.tap('[data-id=full]');await wait(500);await page.evaluate(()=>document.exitFullscreen());await page.tap('dialog [data-id=install]');await wait(300);await picture('mitnehmen')
  const code=await page.$eval('#code',c=>c.value);assert.match(code,/won0/)
  const other=await open(1180,820);await other.page.tap('[data-id=load]');await other.page.fill('#code',code);await other.page.tap('dialog [data-id=import]');await other.page.waitForSelector('#title h1')
  assert.match(await other.page.textContent('#title'),/Mission 04/);assert.deepEqual([...errors,...other.errors],[])
  console.log('swipe ok')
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
async function save(){ // how far somebody is goes from one device to another, typed or as a link, and only ever adds
  for(const [w,h] of [[390,844],[844,390],[1180,820]]){
    const a=await open(w,h,5);await a.page.tap('[data-id=missions]');await a.page.tap('dialog [data-id=saving]');await a.page.waitForTimeout(300);await a.picture('stand'+w)
    const code=await a.page.inputValue('#code');assert.match(code,/^STAND(-\w{1,4})+$/)
    assert(await a.page.evaluate(()=>{const c=document.querySelector('#code'),d=document.querySelector('dialog');return c.scrollWidth<=c.clientWidth&&d.scrollWidth<=d.clientWidth}),'fits '+w)
    const b=await open(w,h);await b.page.evaluate(()=>localStorage.setItem('heist2.won7','true'))
    await b.page.tap('[data-id=missions]');await b.page.tap('dialog [data-id=saving]')
    await b.page.fill('#other',code.slice(0,-1)+(code.endsWith('7')?'8':'7'));await b.page.tap('[data-id=adopt]');assert.match(await b.page.textContent('dialog .error'),/Tippfehler/)
    await b.page.fill('#other',code.toLowerCase().replaceAll('-',' '));await b.page.tap('[data-id=adopt]');await b.page.waitForSelector('#title [data-id=go]')
    const won=()=>b.page.evaluate(()=>Object.keys(localStorage).filter(k=>/won/.test(k)).sort().join());assert.equal(await won(),[0,1,2,3,4,7].map(i=>'heist2.won'+i).join())
    const c=await open(w,h);await c.page.evaluate(h=>location.hash=h,code);await c.page.waitForSelector('#title [data-id=go]')
    assert(await c.page.evaluate(()=>localStorage.getItem('heist2.won4')==='true'&&!location.hash))
    for(const t of [a,b,c]){assert.deepEqual(t.errors,[]);await t.page.context().close()}
  }
  console.log('save ok')
}
await Promise.all([play,signal,edit,save,key,back,cheer,adapt,title,swipe,load,pair].filter(f=>!only||f.name===only).map(f=>f()))
await browser.close()
