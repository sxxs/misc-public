// Real touch events in a browser: node tests/touch.mjs <address> [folder for pictures]
// Needs Playwright. About a minute; a name as third argument runs one part.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
import briefings from '../briefings.js'
import {missions} from '../engine.js'
import zugabe,{OUT} from '../zugabe.js'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const [address='http://localhost:8123/pocket-heist-2/',folder,only]=process.argv.slice(2)
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
async function open(width=1180,height=820,won=0){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/140.0 Safari/537.36',isMobile:true}),page=await context.newPage(),errors=[]
  await context.addInitScript(n=>{for(const k of ['film','dach','film1','r1','r2','film2','r3','dach2','zwei'])localStorage.setItem('heist2.'+k,'true');if(n>14)for(const k of ['r4','film3','r5','film4','film5'])localStorage.setItem('heist2.'+k,'true');for(let i=0;i<n;i++)localStorage.setItem('heist2.won'+i,'true')},won) // the films have a test of their own
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url()))errors.push(r.status()+' '+r.url())})
  await page.goto(address+'?test')
  await page.waitForFunction(()=>window.heist)
  const cdp=await context.newCDPSession(page)
  const touch=(type,...p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p.map(([x,y],id)=>({x,y,id}))})
  const see=()=>page.evaluate(()=>window.heist())
  const until=async(f,what)=>{for(let i=0;i<60;i++){const s=await see();if(f(s))return s;await page.waitForTimeout(150)}assert.fail(what+' '+JSON.stringify(await page.evaluate(()=>window.heist.game().log))+JSON.stringify(await see())+errors.join())}
  const still=async()=>{for(let a=[0],b;;a=b){await page.waitForTimeout(250);b=(await see()).camera;if(b.every((v,i)=>Math.abs(v-a[i])<1))return}} // the camera has arrived
  // Two minutes without anything new: her button blinks, and only a call brings the hint. ready does what has to be done just before.
  const asks=async(text,keep)=>{
    await page.evaluate(()=>{window.heist.quiet();document.querySelector('#toast .radio')?.remove();window.heist.stuck().t=119.8;const g=window.heist.game();g.tick+=240})
    await page.waitForSelector('.vera-call.ringing',{timeout:25000});await page.tap('.vera-call',{force:true});await until(s=>s.briefing&&s.text?.includes(text),'she tells '+text)
    if(!keep){await page.tap('[data-id=skip]');await until(s=>!s.briefing,'hangs up')}
  }
  return {page,touch,see,until,still,errors,asks,picture:n=>folder&&page.screenshot({path:folder+'/'+n+'.png'})}
}
// The tracks of a patrol run while it drives and stand still while it stands: which of their pictures are drawn.
async function tracks(){
  const {page,until,errors}=await open()
  await page.evaluate(()=>{const draw=CanvasRenderingContext2D.prototype.drawImage;window.seen=new Set;CanvasRenderingContext2D.prototype.drawImage=function(i,...a){const m=/raupe\d_\d+/.exec(i.alt||'');if(m)window.seen.add(m[0]);return draw.call(this,i,...a)}})
  await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'flies')
  const drawn=(from,to)=>page.evaluate(([from,to])=>new Promise(done=>{const b=window.heist.game().guards.find(b=>b.length),all=120+42*b.length,at=()=>window.heist.game().tick%all
    const look=()=>{const t=at();if(t<from||t>=to){if(window.on){window.on=false;return done([...window.seen])}window.seen.clear()}else window.on=true;requestAnimationFrame(look)};look()}),[from,to])
  const n=await page.evaluate(()=>68+42*window.heist.game().guards.find(b=>b.length).length)
  const runs=await drawn(20,n-20),rests=await drawn(n+10,n+45)
  assert(runs.length>=8,'the tracks run: '+runs);assert.equal(rests.length,1,'and stand: '+rests)
  assert.deepEqual(errors,[]);await page.context().close();console.log('tracks ok')
}
// Between the turnstiles of mission 7 a tap leads only to the next fork, and both wrong ones end in a corner. The crane of mission 11 waits for whoever is in its way.
// Mission 2: the arms in the store of plates. Who flies over a plate makes it dusty, the arm lifts its pad and begins again. The way home is long enough for the bright music.
async function polish(){
  const {page,until,errors}=await open(1180,820,1);await page.tap('[data-id=missions]');await page.tap('dialog [data-id=mission-1]');await page.tap('[data-id=start]');await page.tap('[data-id=skip]');await until(s=>!s.briefing,'flies')
  const arm=(x,y)=>page.evaluate(k=>{const s=window.heist.view.loose.stands.get(k);return [s.up,s.clean]},y*32+x),to=(x,y)=>page.evaluate(async([x,y])=>(await import('./engine.js')).action(window.heist.game(),x,y),[x,y])
  await page.evaluate(()=>{const g=window.heist.game();g.guards=[];for(const o of g.objects)if(o.t==='*')g.taken.add(o.y*32+o.x);g.path=[];g.player.x=8;g.player.y=17})
  await page.waitForFunction(()=>!window.heist.view.veil,null,{timeout:20000});await page.waitForTimeout(600);assert.equal((await arm(9,18))[0],0,'it polishes')
  await to(10,18);await until(s=>s.player[0]===10&&s.player[1]===18,'on the plate');await page.waitForTimeout(700);const [up,clean]=await arm(9,18);assert(up===1&&clean<.1,'it makes room, the plate is dusty '+[up,clean])
  await to(5,20);await until(s=>s.player[0]===5,'away');await page.waitForTimeout(1500);const [u,c]=await arm(9,18);assert(u===0&&c>clean,'it begins again '+[u,c])
  await to(4,22);await until(s=>s.player[0]===4&&s.player[1]===22,'the last aisle');await page.waitForTimeout(400);assert.equal((await arm(7,21))[0],1,'the last one makes room early')
  await to(10,22);await page.waitForFunction(()=>window.heist.game().result==='win');assert.deepEqual(errors,[]);await page.context().close();console.log('polish ok')
}
// Mission 3: the board in the waiting hall shows arrows in all directions, and the way only when she is nearly there.
async function board(){
  const {page,until,errors}=await open(1180,820,2);await page.tap('[data-id=missions]');await page.tap('dialog [data-id=mission-2]');await page.tap('[data-id=start]');await page.tap('[data-id=skip]');await until(s=>!s.briefing,'flies')
  const shown=()=>page.evaluate(()=>window.heist.view.loose.stands.get(20).at),to=(x,y)=>page.evaluate(async([x,y])=>(await import('./engine.js')).action(window.heist.game(),x,y),[x,y])
  await page.evaluate(()=>{const g=window.heist.game();g.guards=[];for(const o of g.objects)if(o.t==='*')g.taken.add(o.y*32+o.x);g.path=[];g.player.x=17;g.player.y=9})
  // The hall lies in the fog: no tap leads there, nothing points at the exit, and it comes out when she is behind the open gate.
  const known=()=>page.evaluate(()=>{const v=window.heist.view;return [v.hides(23,0),v.shown({t:'E',x:23,y:0}).x]})
  assert.deepEqual(await known(),[true,17]);await page.waitForTimeout(600);await page.evaluate(()=>window.heist.view.look({x:20,y:2}))
  await page.waitForTimeout(1500);const at=await page.evaluate(()=>window.heist.view.screen({x:20,y:2}));await page.touchscreen.tap(...at);assert.deepEqual(await page.evaluate(()=>window.heist.game().path),[],'a tap into the fog');assert.deepEqual(await known(),[true,17],'the gate is shut')
  await page.waitForFunction(()=>localStorage.getItem('heist2.f2')==='true',null,{timeout:40000})
  await page.evaluate(()=>{const g=window.heist.game();g.unlocked=true;g.path=[];g.player.x=17;g.player.y=5});await page.waitForTimeout(500);assert.deepEqual(await known(),[true,17],'not before the plate with the arrow');await to(17,2);await page.waitForFunction(()=>!window.heist.view.veil,null,{timeout:20000});assert.deepEqual(await known(),[false,23])
  await page.waitForTimeout(400);const a=await shown();await to(19,6);await until(s=>s.player[0]===19&&s.player[1]===6,'in the hall');await page.waitForTimeout(1700);const b=await shown()
  assert.notDeepEqual(b,a,'it rattles');assert(new Set(b).size>4,'in all directions '+b)
  await to(22,2);await until(s=>s.player[0]===22&&s.player[1]===2,'nearly there');await page.waitForTimeout(1900);assert.deepEqual(await shown(),Array(8).fill(0),'now they all know')
  await to(23,0);await page.waitForFunction(()=>window.heist.game().result==='win');assert.deepEqual(errors,[]);await page.context().close();console.log('board ok')
}
async function queue(){
  const {page,see,until,still,errors,picture}=await open(1180,820,6),game=f=>page.evaluate(f)
  await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'flies')
  await game(()=>{const g=window.heist.game();g.guards.forEach(b=>b.asleep=1);for(let k=0;g.taken.size<g.total;k++)g.taken.add(5000+k);g.player.x=14;g.player.y=13;g.path=[]})
  await page.waitForFunction(()=>!window.heist.view.veil,null,{timeout:20000});await page.waitForTimeout(600)
  const at=async()=>(await see()).player.slice(0,2).join(),quiet=async()=>{for(let a='',b;;a=b){b=await at();if(a===b)return b;await page.waitForTimeout(250)}}
  const tap=async(x,y)=>{await page.evaluate(()=>window.heist.view.fit());await still();const p=await page.evaluate(([x,y])=>window.heist().where(x,y),[x,y]);await page.touchscreen.tap(...p);await page.waitForTimeout(400);return quiet()} // the whole map, nothing covered
  assert.equal(await tap(21,22),'14,14','as far as the first fork');assert.match(await page.textContent('#toast'),/selbst suchen/)
  assert.equal(await tap(21,22),'14,14','no further');await picture('labyrinth')
  assert.equal(await tap(18,16),'18,16','the wrong one');assert.equal(await tap(16,14),'16,14','back')
  assert.equal(await tap(11,16),'11,16','the right one');assert.equal(await tap(21,22),'14,18','the second fork');assert.equal(await tap(21,22),'14,18');assert.equal(await tap(20,20),'20,20');assert.equal(await tap(15,18),'15,18')
  assert.equal(await tap(14,18),'14,18');assert.equal(await tap(11,20),'11,20');assert.equal(await tap(18,22),'18,22');await game(()=>{window.heist.view.following=true});await still();await page.touchscreen.tap(...await game(()=>window.heist().where(22,22)));await page.waitForFunction(()=>window.heist.game().result==='win',null,{timeout:20000})
  assert.deepEqual(errors,[]);await page.context().close()
  const c=await open(1180,820,10);await c.page.tap('[data-id=start]');await c.until(s=>s.briefing,'briefing');await c.page.tap('[data-id=skip]');await c.until(s=>s.tick>0,'flies')
  const crane=()=>c.page.evaluate(()=>window.heist.view.loose.gantry.y),runs=()=>c.page.evaluate(()=>new Promise(done=>{const ys=[],t=setInterval(()=>{ys.push(window.heist.view.loose.gantry.y);if(ys.length>130){clearInterval(t);done(ys)}},100)}))
  const ys=await runs();assert(Math.min(...ys)<2.1&&Math.max(...ys)>6.9,'to and fro '+Math.min(...ys)+' '+Math.max(...ys))
  await c.page.evaluate(()=>{const g=window.heist.game();g.guards.forEach(b=>b.asleep=1);g.player.x=18;g.player.y=4;g.path=[]});const zs=await runs();assert(Math.max(...zs.slice(-40))-Math.min(...zs.slice(-40))<.05,'it waits');assert(Math.abs(await crane()-4)>.9,'before her')
  assert.deepEqual(c.errors,[]);await c.page.context().close();console.log('queue ok')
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
  // Drag with one finger: the thief flies down right until the finger is lifted.
  const start=await see()
  await touch('touchStart',[600,500]);await touch('touchMove',[620,510]);await touch('touchMove',[650,525])
  s=await until(s=>s.player[0]>=start.player[0]+1.4,'stick moves the thief')
  await picture('stick')
  assert(s.following)
  await touch('touchEnd')
  await page.waitForTimeout(700);const c=await see();await page.waitForTimeout(400);assert.deepEqual((await see()).player,c.player,'stops after the finger is gone')
  // A tap on the first core, on the crystal itself: around the crate, and it is taken.
  await page.tap('[data-id=fit]');await still();const [x,y]=await page.evaluate(()=>{const v=window.heist().where(0,5);return [v[0],v[1]-40*window.heist.view.scale]})
  await page.touchscreen.tap(x,y)
  s=await until(s=>s.taken===1,'tap flies there');assert(s.following);assert.deepEqual(s.player,[0,5])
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
  assert.match(await page.textContent('#toast'),/lädt der nächste Kern sie nicht auf/)
  await page.evaluate(()=>{
    const g=window.heist.game(),b=g.guards[0]
    g.other={drone:{t:'S',second:true,x:b.cx,y:b.cy},path:[],still:0}
    g.giver={...g.player};g.awake=g.tick-300;g.alarm=39
  })
  await page.waitForSelector('dialog[open] [data-id=retry]')
  assert.match(await page.textContent('dialog'),/zu nah an die wartende Drohne/);await page.waitForTimeout(300);await picture('wartende')
  await page.waitForTimeout(200);await page.tap('[data-id=retry]');await until(s=>!s.result&&s.tick>0,'retry')
  await page.evaluate(()=>{ // seen from afar while a gate is open: the gate is only the second thing to check
    const g=window.heist.game();g.other={drone:{t:'S',second:true,...g.player},path:[],still:0};g.giver={...g.player};g.awake=g.tick-300
    g.level.rows[0]=g.level.rows[0][0]+'G'+g.level.rows[0].slice(2);g.cables.set(1,2);g.plugged.add(2);g.watched=g.other.drone;g.contact=false;g.alarm=999 // a key in a socket alone is no open gate: in mission 10 it feeds a charging point
  })
  await page.waitForSelector('dialog[open] [data-id=retry]')
  assert.match(await page.textContent('dialog'),/wartende Drohne stand im Licht. Bring sie in Deckung.* Und sieh nach, welches Tor/)
  assert.deepEqual(errors,[]);console.log('signal ok')
}
// The moment of being caught: the picture stands before the dialog comes, a tap shortens it and presses nothing.
async function caught(){
  const {page,see,until,errors,picture}=await open(390,844,3),wait=t=>page.waitForTimeout(t)
  await page.evaluate(()=>{ // times are taken in the page, the machine of the tests is slow
    window.seen=[];const d=document.querySelector('dialog'),show=d.showModal
    d.showModal=function(){window.seen.push(['dialog',performance.now()]);show.call(d)}
    const v=window.heist.view,freeze=v.freeze;v.freeze=function(h){if(h)window.seen.push(['hold',performance.now()]);freeze.call(v,h);if(h)window.kept={guard:h.guard&&[h.guard.x,h.guard.y],trap:h.trap,to:!!h.to,other:h.drone===window.heist.game().other?.drone}}
    window.lose=(how,drone='player')=>{ // a guard with the drone right in front of it, or a wire
      const g=window.heist.game(),b=g.guards[0];window.seen=[];g.path=[]
      const p=drone==='player'?g.player:(g.other={drone:{t:'S',second:true,x:0,y:0},path:[],still:0},g.giver={...g.player},g.awake=g.tick-300,g.other.drone)
      if(how==='wire'){g.level.rows=g.level.rows.map((r,y)=>[...r].map((t,x)=>x===p.x&&y===p.y?'T':t).join(''));g.tick=Math.ceil(g.tick/210)*210+1;return}
      for(const r of g.guards)if(r!==b)r.asleep=-600
      p.x=b.cx+.8*Math.cos(b.angle);p.y=b.cy+.8*Math.sin(b.angle);g.alarm=30;g.wary=2
    }
  })
  const span=()=>page.evaluate(()=>(window.seen.find(s=>s[0]==='dialog')[1]-window.seen.find(s=>s[0]==='hold')[1])/1000)
  const dialog=()=>page.waitForSelector('dialog[open] [data-id=retry]'),shut=async()=>assert(!await page.$('dialog[open]'))
  const again=async()=>{await wait(500);await page.tap('dialog [data-id=retry]');await until(s=>!s.result&&s.tick>20&&!s.briefing,'again')}
  const fails=()=>page.evaluate(()=>+localStorage.getItem('heist2.fehl1'))
  await page.tap('[data-id=missions]');await page.tap('dialog [data-id=mission-1]');await wait(400);await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await wait(500);await page.tap('[data-id=skip]');await until(s=>s.tick>20,'playing')
  await page.evaluate(()=>lose('guard'));await until(s=>s.hold!==undefined,'the picture stands');const t=(await see()).tick
  await picture('erwischt');await dialog();let d=await span();assert(d>.5&&d<1.25,'the dialog comes after '+d) // one slow frame more on a slow machine
  assert.equal((await see()).tick,t,'no time runs');const kept=await page.evaluate(()=>[window.kept,window.heist.game().guards[0].x,window.heist.game().guards[0].y]);assert.deepEqual(kept[0].guard,kept.slice(1),'the guard that caught');assert.equal(await fails(),1)
  // Right after the dialog came no button can be pressed, a moment later it can.
  await again()
  // The waiting drone, far outside the picture: the camera goes there.
  await page.evaluate(()=>{const v=window.heist.view;v.pan(-2000,-2000)});await page.evaluate(()=>lose('guard','other'));await dialog()
  let k=await page.evaluate(()=>{const g=window.heist.game(),d=g.other.drone,b=g.guards[0];return {...window.kept,at:[window.heist().where(d.x,d.y),window.heist().where(b.cx,b.cy)]}})
  assert(k.to&&k.other);for(const [x,y] of k.at)assert(x>20&&x<370&&y>90&&y<740,'both in the picture '+k.at);assert.equal(await fails(),2)
  await again()
  // A tap in the middle, where the button will be: the dialog comes sooner and stays, a second tap at once does nothing either.
  await page.evaluate(()=>{window.ends=0;const v=window.heist.view,f=v.freeze;v.freeze=function(h){f.call(v,h);if(h){const e=setInterval(()=>{if(h.end>.8)return;clearInterval(e);window.ends=h.end},1)}}})
  await page.evaluate(()=>{ // the taps come from the page itself, at a fixed time after the drone was caught
    const v=window.heist.view,f=v.freeze,tap=()=>{const e=document.elementFromPoint(195,500);for(const t of ['pointerdown','pointerup','click'])(document.querySelector('dialog[open] [data-id=retry]')||e).dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,clientX:195,clientY:500,pointerId:7,pointerType:'touch'}))}
    const d=document.querySelector('dialog'),show=d.showModal;d.showModal=function(){show.call(d);window.tapped=true;setTimeout(tap,60);setTimeout(tap,200)}
    v.freeze=function(h){f.call(v,h);if(h)setTimeout(tap,100)}
    lose('wire')
  })
  await dialog();d=await span();assert(d<.7,'shortened '+d);assert(d>.3,'but still to be seen '+d);await wait(600)
  assert(await page.$('dialog[open] [data-id=retry]'),'the tap pressed no button');assert.match(await page.textContent('dialog'),/Kurzschluss/);assert((await page.evaluate(()=>window.kept)).trap)
  assert.equal(await fails(),3);await page.reload();await page.waitForFunction(()=>window.heist);await shut()
  // R does not wait for the dialog, and the failure still counts.
  await page.evaluate(()=>localStorage.setItem('heist2.angebot1','true'));await page.tap('[data-id=missions]');await page.tap('dialog [data-id=mission-1]');await wait(400);await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await wait(500);await page.tap('[data-id=skip]');await until(s=>s.tick>20,'playing')
  await page.evaluate(()=>{const v=window.heist.view,f=v.freeze;v.freeze=function(h){f.call(v,h);if(h)setTimeout(()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:'r',bubbles:true})),50)};const g=window.heist.game();g.wary=2;g.alarm=99})
  await page.waitForFunction(()=>+localStorage.getItem('heist2.fehl1')===4);await until(s=>!s.result&&s.tick>0&&s.hold===undefined,'R');await shut()
  // The ring under the drone: full, dark when the charge is gone, and with the next core six pieces one after the other.
  await page.evaluate(()=>window.heist.game().guards.forEach(b=>b.asleep=-600))
  const ring=()=>page.evaluate(()=>window.heist.view.ring);assert.equal(await ring(),1)
  await page.keyboard.press(' ');await wait(300);await page.evaluate(()=>window.heist.game().cloak=2);await wait(500);assert((await ring())<=0,'dark');await picture('ring-leer')
  const steps=await page.evaluate(()=>new Promise(done=>{const v=window.heist.view,draw=v.draw,all=[];v.draw=function(t){draw.call(v,t,1/60);all.push(v.ring);if(v.ring===1){v.draw=draw;done(all)}};window.heist.game().charge=1}))
  assert(steps.length>20&&steps.length<50&&steps.some(r=>r>.3&&r<.7),'lights up in '+steps.length+' frames')
  assert.deepEqual(errors,[]);console.log('caught ok')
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
  await tap(2,9);await page.waitForTimeout(300);assert.equal(await word(),'dabei');assert(!await button());await picture('schluessel')
  await tap(3,9);await page.waitForTimeout(300);assert.equal(await word(),'steckt');assert(await button());await picture('fassung')
  const box=q=>page.locator(q).boundingBox(),all=await Promise.all(['use','cloak','brief','pause'].map(k=>box('[data-id='+k+']')))
  all.forEach((a,i)=>all.slice(i+1).forEach(b=>assert(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,'buttons overlap')))
  await page.tap('[data-id=use]');await page.waitForTimeout(300);assert.equal(await word(),'dabei')
  await tap(3,8);assert(!await button())
  await touch('touchStart',[200,500]);await touch('touchMove',[185,507]);await touch('touchMove',[150,525]) // the stick: down left, over the socket
  await until(s=>s.player[1]>=11,'the stick passes');await touch('touchEnd');await page.waitForTimeout(500)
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
  assert(await page.evaluate(()=>window.word)>900,'BRAVO can be read');assert.deepEqual(errors,[])
  // The harder version of mission 4 is celebrated in full, but only at the first win.
  const hard=await open(1180,820,3)
  await hard.page.evaluate(()=>localStorage.setItem('heist2.fassung3','1'));await hard.page.reload();await hard.page.waitForFunction(()=>window.heist)
  for(const word of ['Voller Erfolg','Bravo']){
    await hard.page.waitForSelector('[data-id=start]');await hard.page.tap('[data-id=start]');await hard.until(s=>s.briefing||s.tick>0,'starts')
    if((await hard.page.evaluate(()=>window.heist())).briefing)await hard.page.tap('[data-id=skip]')
    await hard.until(s=>s.tick>0,'runs');await hard.page.evaluate(()=>window.heist.win())
    await hard.page.waitForSelector('dialog[open] h2',{timeout:30000});assert.equal(await hard.page.textContent('dialog[open] h2'),word)
    await hard.page.reload();await hard.page.waitForFunction(()=>window.heist);await hard.page.tap('[data-id=missions]');await hard.page.tap('dialog [data-id=mission-3]')
  }
  assert.deepEqual(hard.errors,[]);console.log('cheer ok')
}
async function between(){ // the box after mission 1, the search after 2, the core too many after 4, her list after 7, two faces after 9, the wrong way after 19: seen once by whoever watches, never in the way of a tapping finger
  const box=t=>t.page.evaluate(()=>document.querySelector('#moment:not(.over)')?.className),kept=(t,k)=>t.page.evaluate(k=>localStorage.getItem('heist2.'+k),k)
  const won=async t=>{await t.page.evaluate(()=>window.heist.win());await t.page.waitForSelector('dialog[open] .primary',{timeout:30000})}
  for(const [n,name,words] of [[1,'kasten',['Drei Kerne reichen. Morgen hole ich dich ab.','Sie sind weg. Merkwürdig.']],[2,'suche',['Nur noch drei Kerne, dann hole ich dich ab.']],
    [4,'fest',['Morgen hole ich dich ab. Wenn die Kerne dann noch da sind.','Bis jetzt waren sie immer weg.']],[7,'liste',['Ab jetzt zähle ich alles. Wegen des Diebs.','Bis jetzt komme ich auf null.']],[9,'gesichter',['Sie schnarchen nicht. Meine Drohne auch nicht.','Zufall.']],[19,'richtung',['Merkwürdig.']]]){
    // Who watches.
    const a=await open(1180,820,n-1);await won(a);const said=await a.page.textContent('dialog .said');assert(!words.some(w=>said.includes(w)),'only the joke in the dialog: '+said)
    if(n>2&&n<19)assert.match(said,{4:/Das wird länger gefeiert\.“$/,7:/Das ergibt sechs\.“$/,9:/Zwei Wachen schlafen jetzt\.“$/}[n])
    await a.page.evaluate(()=>{window.lines=[];const look=()=>{const t=document.querySelector('#moment p')?.textContent;if(t&&!window.lines.includes(t))window.lines.push(t);requestAnimationFrame(look)};look()})
    await a.page.tap('dialog .primary');await a.until(s=>s.between,'moment '+name);assert.equal(await box(a),name)
    if(n===7)await a.page.waitForFunction(()=>[...document.querySelectorAll('.screen strong')].map(b=>b.textContent).join()==='7,1,0',null,{timeout:30000})
    await a.page.setViewportSize({width:820,height:1180}) // turned in the middle of it
    await a.page.waitForFunction(()=>!window.heist().between,null,{timeout:30000});assert.deepEqual(await a.page.evaluate(()=>window.lines),words)
    assert.equal(await kept(a,name),'true');assert.equal(await a.page.evaluate(()=>document.body.className.includes('searching')||!!window.heist.view.search),false)
    await a.page.waitForTimeout(500);await a.page.tap('[data-id=start]');await a.until(s=>s.briefing,'briefing after '+name)
    // The second time nothing.
    await a.page.evaluate(()=>location.reload());await a.page.waitForTimeout(500);await a.page.waitForFunction(()=>window.heist);await a.page.tap('[data-id=start]');await a.until(s=>s.briefing,'at once');assert.equal(await box(a),undefined)
    assert.deepEqual(a.errors,[]);await a.page.context().close()
    // The second of two quick taps does not end it. A later tap does, and the same tap presses nothing behind it. Then a key.
    for(const how of ['tap','key']){
      const b=await open(390,844,n-1);await won(b);await b.page.tap('dialog .primary');await b.until(s=>s.between,'moment')
      await b.page.touchscreen.tap(200,500);await b.page.keyboard.press('Enter');assert((await b.see()).between,'still there after a second tap');await b.page.waitForTimeout(2200)
      const at=await b.page.evaluate(()=>{const r=document.querySelector('[data-id=start]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})
      if(how==='tap')await b.page.touchscreen.tap(...at);else await b.page.keyboard.press('Enter')
      const s=await b.see();assert(!s.between&&!s.briefing&&s.mode==='preview','gone at once, nothing pressed');await b.page.waitForTimeout(500);assert(!(await b.see()).briefing)
      await b.page.tap('[data-id=start]');await b.until(s=>s.briefing,'briefing');assert.deepEqual(b.errors,[]);await b.page.context().close()
    }
    // Who is further, or plays the mission again, does not see it.
    const c=await open(1180,820,n+1);await c.page.tap('[data-id=missions]');await c.page.tap('dialog [data-id=mission-'+n+']');await c.page.waitForTimeout(500);assert(!(await c.see()).between);await c.page.context().close()
  }
  console.log('between ok')
}
async function glances(){ // the same moments in the list of missions, and what a finger can do right after a mission
  // In the list of missions: only what is behind somebody, once more and back to the list. On the first screen, during a mission's preview and in the editor.
  const spots=t=>t.page.$$eval('.map .glance',l=>l.map(b=>+b.dataset.id.slice(8)))
  for(const [w,h] of [[390,844],[844,390],[820,1180],[1180,820]].filter(([w])=>!process.env.WIDTH||+process.env.WIDTH===w)){
    for(const [won,all] of [[0,[]],[1,[1]],[4,[1,2,4]],[6,[1,2,4]]].slice(w===390?0:3)){const t=await open(w,h,won);await t.page.tap('[data-id=missions]');assert.deepEqual(await spots(t),all,'after '+won);await t.page.context().close()}
    const t=await open(w,h,12);await t.page.tap('[data-id=missions]');assert.deepEqual(await spots(t),[1,2,4,7,9])
    const [all,high,small]=await t.page.evaluate(()=>{const d=document.querySelector('dialog'),hit=(b,x,y)=>document.elementFromPoint(x,y)?.closest('button')===b;return [d.scrollHeight,d.clientHeight,[...d.querySelectorAll('.link .reel')].filter(b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return ![[-21.5,0],[21.5,0],[0,-21.5],[0,21.5]].every(([p,q])=>hit(b,x+p,y+q))}).map(b=>b.dataset.id)]})
    assert(all<=high+1,'scrolls at '+w);assert.deepEqual(small,[],'44 pixels for a finger at '+w);await t.picture('liste'+w)
    // With twenty missions it still fits.
    const long=await t.page.evaluate(()=>{const m=document.querySelector('.map'),old=[...m.children];for(let i=m.querySelectorAll('.tile').length;i<20;i++)m.append(old[i%7+3].cloneNode(true));const d=document.querySelector('dialog');return d.scrollHeight-d.clientHeight})
    if(Math.min(w,h)>500)assert(long<=1,'twenty at '+w+': '+long)
    await t.picture('liste20-'+w);assert.deepEqual(t.errors,[]);await t.page.context().close()
  }
  const e=await open(1180,820,12);await e.page.tap('[data-id=missions]')
  for(const n of [1,2,4,7,9]){
    const was=(await e.see()).camera;await e.page.tap('[data-id=glimpse-'+n+']');await e.until(s=>s.between,'again '+n)
    if(n===2)await e.page.waitForFunction(()=>window.heist.view.search?.found===window.heist.view.search?.cores?.length,null,{timeout:30000})
    if(n%2){await e.page.waitForTimeout(1800);await e.page.touchscreen.tap(600,400)}await e.page.waitForFunction(()=>!window.heist().between,null,{timeout:30000});await e.page.waitForSelector('dialog[open] .map')
    assert.deepEqual((await e.see()).camera,was);assert.equal((await e.see()).mode,'preview');assert.equal(await e.page.evaluate(()=>document.body.className),'');await e.page.waitForTimeout(700);assert(await e.page.isVisible('dialog .map'),'the tap pressed nothing') // for 600 ms after a moment the game swallows every tap
  }
  // From the first screen and from the editor the search still finds its own map, and what was there comes back.
  for(const [id,cls,mode] of [['title','welcome','preview'],['editor','','edit']]){
    await e.page.tap('dialog [data-id=close]');await e.page.tap(id==='title'?'header [data-id=title]':'#title [data-id=editor]');await e.page.waitForTimeout(500)
    await e.page.tap(id==='title'?'#title [data-id=missions]':'nav [data-id=missions]');await e.page.waitForTimeout(700);await e.page.tap('[data-id=glimpse-2]')
    await e.page.waitForFunction(()=>window.heist.view.search?.cores?.length>2&&window.heist.view.search.found===window.heist.view.search.cores.length,null,{timeout:60000});await e.picture('suche-'+id)
    await e.page.waitForFunction(()=>!window.heist().between,null,{timeout:60000});await e.page.waitForSelector('dialog[open] .map');assert.equal(await e.page.evaluate(()=>document.body.className),cls);assert.equal((await e.see()).mode,mode);await e.page.waitForTimeout(700)
  }
  assert.deepEqual(e.errors,[]);await e.page.context().close()
  // The buttons beside the way on wait for a moment, after a failure nothing waits.
  const d=await open(390,844,0);await d.page.evaluate(()=>{window.heist.win();const t=setInterval(()=>{const b=document.querySelector('dialog[open] [data-id=retry]');if(!b)return;clearInterval(t);b.click();window.early=document.querySelector('dialog').open},10)})
  await d.page.waitForFunction(()=>window.early!==undefined,null,{timeout:30000});assert.equal(await d.page.evaluate(()=>window.early),true,'the dialog stays');await d.page.waitForTimeout(900);await d.page.tap('dialog [data-id=retry]');await d.until(s=>s.mode==='play','then it reacts')
  // Turning the device while a dialog is open: the map behind it is drawn again.
  await d.page.waitForTimeout(400);if((await d.see()).briefing)await d.page.tap('[data-id=skip]');await d.until(s=>s.tick>0,'runs');await d.page.tap('[data-id=pause]');await d.page.waitForSelector('dialog[open]')
  await d.page.setViewportSize({width:844,height:390});await d.page.waitForTimeout(400);await d.picture('gedreht')
  const seen=await d.page.evaluate(()=>{const c=document.querySelector('#world'),p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<p.length;i+=4)n+=p[i]>0;return n/(p.length/4)})
  assert(seen>.05,'map is there '+seen);assert.deepEqual(d.errors,[]);console.log('glances ok')
}
async function adapt(){ // seen: a sign and a word. Two of three first tries won: the harder version. Failures never change what can be seen
  const {page,see,until,errors,picture}=await open(1180,820,3),game=f=>page.evaluate(f),kept=k=>page.evaluate(k=>JSON.parse(localStorage.getItem('heist2.'+k)),k)
  const go=async()=>{await until(s=>s.briefing,'briefing');await page.waitForTimeout(400);await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')}
  const lose=async()=>{await game(()=>{const g=window.heist.game();g.wary=2;g.alarm=99});await page.waitForSelector('dialog[open] [data-id=retry]',{timeout:20000});await page.waitForTimeout(400)}
  const again=async()=>{await lose();await page.tap('dialog [data-id=retry]')},resting=()=>game(()=>window.heist.game().guards.filter(b=>b.asleep).length)
  assert.equal((await see()).guards,5);await page.tap('[data-id=start]');await go()
  await game(()=>{const g=window.heist.game();g.alarm=11;g.spot=undefined;const t=setInterval(()=>{if(g.wary)return clearInterval(t);g.alarm=11},5)})
  await page.waitForFunction(()=>window.heist.game().wary>0);assert.match(await page.textContent('#toast'),/bemerkt/)
  await page.waitForTimeout(900);await picture('wachsam')
  await game(()=>window.heist.win());await page.waitForSelector('dialog[open] [data-id=mission-4]',{timeout:30000})
  assert.deepEqual(await kept('form'),{last:[1],seen:1})
  // After the easy version the hard one can be chosen, and the other way round; the dialog says which one it was.
  await page.waitForTimeout(900);await picture('leicht-geschafft');assert(!await page.$('dialog .hard'));await page.tap('dialog [data-id=hard-3]')
  await until(s=>s.guards===6,'chosen');await page.tap('[data-id=start]');await go()
  await again();await until(s=>s.tick>0,'again');await again();await until(s=>s.tick>0&&s.guards===6,'what was chosen stays')
  assert.deepEqual(await game(()=>{const g=window.heist.game();return [g.mercy,g.wary]}),[1,-1],'a little help without a word')
  await game(()=>window.heist.win());await page.waitForSelector('dialog[open] [data-id=norm-3]',{timeout:30000});assert.match(await page.textContent('dialog'),/Schwere Fassung/);assert(!await page.$('dialog [data-id=hard-3]'))
  assert.deepEqual((await kept('form')).last,[1],'only a mission that is new counts')
  await page.waitForTimeout(900);await picture('schwer-geschafft');await page.tap('dialog [data-id=home]');await page.tap('[data-id=missions]');await page.waitForSelector('dialog [data-id=mission-3]')
  assert.equal(await page.getAttribute('dialog [data-id=fassung-3]','aria-checked'),'true');assert.match(await page.getAttribute('dialog [data-id=fassung-3]','aria-label'),/geschafft/);await page.tap('dialog [data-id=mission-3]');await until(s=>s.guards===6,'the version from last time')
  // Two of the last three: mission 6 comes with one more guard. A save from before 2.14 is understood.
  for(const [form,n] of [[{even:1,seen:0},4],[{last:[1,0,1],seen:1},5],[{even:2,seen:1},5]]){
    await game(()=>localStorage.setItem('heist2.won4','true'));await page.evaluate(f=>localStorage.setItem('heist2.form',JSON.stringify(f)),form)
    await page.tap('[data-id=missions]');await page.tap('dialog [data-id=mission-5]');await until(s=>s.guards===n,'guards '+JSON.stringify(form)+' '+n);await page.waitForTimeout(300)
  }
  await page.tap('[data-id=start]');await go();assert.equal(await game(()=>window.heist.game().strict),1);await picture('eine-mehr')
  await again();await until(s=>s.tick>0,'second');assert.deepEqual((await kept('form')).last,[1,1,0]);await again();await until(s=>s.tick>0,'third');assert.equal((await see()).guards,5);assert.equal(await resting(),0)
  // The third failure: she asks, nobody sleeps, and the version stays. Whoever declines is never asked again.
  await again();await until(s=>s.briefing&&s.tick===0&&/Sicherheitslücke/.test(s.text),'she asks');assert.equal(await resting(),0);await page.tap('[data-id=skip]');await until(s=>s.tick>60,'runs')
  for(let i=0;i<4;i++){await again();const s=await until(s=>s.tick>0,'runs at once '+i);assert(!s.briefing&&s.guards===5);assert.equal(await resting(),0)}
  await game(()=>window.heist.win());await page.waitForSelector('dialog[open] [data-id=mission-6]',{timeout:30000});assert(!/Pause/.test(await page.textContent('dialog')))
  assert.deepEqual(errors,[]);console.log('adapt ok')
}
async function phone(){ // after three failures: she asks once. Key 6 calls a guard, any tap ends the call, and the guard sleeps until the mission is won
  for(const [w,h] of [[1180,820],[390,844],[844,390]]){
    const {page,see,until,errors,picture}=await open(w,h,10),game=f=>page.evaluate(f),kept=k=>page.evaluate(k=>JSON.parse(localStorage.getItem('heist2.'+k)),k),wait=n=>page.waitForTimeout(n)
    await game(()=>localStorage.setItem('heist2.fehl10','1'))
    const resting=()=>game(()=>window.heist.game().guards.filter(b=>b.asleep).length),clear=()=>game(()=>[...document.querySelectorAll('.vera button,.keys button')].map(b=>b.getBoundingClientRect()).every((a,i,all)=>a.left>=0&&a.top>=0&&a.right<=innerWidth&&a.bottom<=innerHeight&&a.height>=40&&all.slice(i+1).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1)))
    const lose=async()=>{await game(()=>{const g=window.heist.game();g.wary=2;g.alarm=99});await page.waitForSelector('dialog[open] [data-id=retry]',{timeout:20000});await wait(400);await page.tap('dialog [data-id=retry]')}
    // Before that the key has no function, and says so.
    await page.tap('[data-id=start]');await until(s=>s.briefing&&s.text,'briefing');await wait(300);await page.tap('[data-id="dial-#"]');await wait(300)
    assert(!/Wache/.test(await page.textContent('.keys')));await page.tap('[data-id=dial-6]');await until(s=>/keine Funktion/.test(s.text),'the old joke');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    await lose();await until(s=>s.tick>0,'second');await lose()
    await until(s=>s.briefing&&/Sicherheitslücke/.test(s.text),'she asks');await wait(1300);await picture('angebot'+w);assert(await clear(),'buttons at '+w)
    const [a,b]=await Promise.all(['.ways [data-id="dial-#"]','.ways [data-id=skip]'].map(q=>page.locator(q).boundingBox()));assert(Math.abs(a.width-b.width)<1&&Math.abs(a.height-b.height)<1,'equally large')
    await page.touchscreen.tap(w*.3,h*.35);await wait(200);assert((await see()).briefing,'a tap beside the buttons is no answer')
    if(w===844){await page.keyboard.press('6')} // straight from the question
    else{
      await page.tap('[data-id="dial-#"]');await until(s=>/Du kennst die Tasten/.test(s.text),'her short menu');await wait(400);assert(await page.isVisible('.keys .new[data-id=dial-6]'));assert.match(await page.textContent('[data-id=dial-6]'),/Wache/);await picture('taste'+w);assert(await clear(),'keys at '+w)
      await page.tap('[data-id=dial-6]')
    }
    await page.touchscreen.tap(w*.3,h*.35);await until(s=>/tutet/.test(s.text),'it rings');assert((await see()).briefing,'a second tap of a quick finger is too early');assert.equal(await resting(),0,'still awake');await picture('tutet'+w)
    if(w===1180){ // listen to all of it
      const heard=[];for(let i=0;i<400&&(await see()).briefing;i++){const t=(await see()).text;const asleep=await game(()=>-(window.heist.game().guards.find(b=>b.asleep)?.asleep||0));assert(asleep<85||asleep>270,'no bright eyes before their time');if(t&&heard.at(-1)!==t){heard.push(t);await wait(500);await picture('anruf'+heard.length)}await wait(80)}
      assert.deepEqual(heard,briefings.find(b=>b.id==='c1').lines.map(l=>l.text))
    }else{await until(s=>/Hier ist Vera/.test(s.text),'she speaks');await picture('anruf'+w);await wait(1000);w===844?await page.keyboard.press('x'):await page.touchscreen.tap(w*.3,h*.35)}
    await until(s=>s.tick>0,'the mission runs');assert.equal(await resting(),1);assert.deepEqual(await game(()=>[window.heist.game().log.slice(0,2),window.heist.game().guards.find(b=>b.asleep).asleep]),[[[0,'mercy',2],[0,'rest',3]],-600]);await wait(500);await picture('schlaeft'+w)
    // It sleeps on in the next try, without a word. Another call only after three more failures, a short one; then nobody is left.
    await lose();await until(s=>s.tick>0,'next');assert.equal(await resting(),1)
    const dial=async()=>{await page.tap('[data-id=pause]');await page.tap('dialog [data-id=home]');await wait(300);await page.tap('[data-id=start]');await until(s=>s.briefing&&s.text,'briefing');await page.tap('[data-id="dial-#"]');await wait(300);await page.tap('[data-id=dial-6]')}
    await dial();await until(s=>/keine Wache ans Telefon/.test(s.text),'nobody');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    if(w===1180){
      await lose();await until(s=>s.tick>0,'five');await lose();await until(s=>s.tick>0&&!s.briefing,'six, no question')
      await dial();await until(s=>/tutet\. Piep/.test(s.text),'the short call');await until(s=>/wieder abgenommen/.test(s.text),'again');await picture('nochmal');await until(s=>s.tick>0,'runs by itself');assert.equal(await resting(),2)
      await lose();await lose();await lose();await until(s=>s.tick>0,'nine');await dial();await until(s=>/keine Wache ans Telefon/.test(s.text),'nobody left');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    }
    // Won: nobody talks about it, and everybody is awake again.
    await game(()=>window.heist.win());await page.waitForSelector('dialog[open] [data-id=retry]',{timeout:60000});assert(!/Pause|Anruf|schläft/.test(await page.textContent('dialog')))
    assert.deepEqual(await kept('anruf10'),[]);await wait(900);await page.tap('dialog [data-id=retry]');await until(s=>s.tick>0,'once more');assert.equal(await resting(),0)
    assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('phone ok')
}
async function choice(){ // the switch on a tile of the map: it only changes the version, and what was chosen stays
  for(const [w,h] of [[1180,820],[1024,768],[844,390],[390,844],[375,667]]){
    const {page,see,until,errors,picture}=await open(w,h,6),kept=k=>page.evaluate(k=>JSON.parse(localStorage.getItem('heist2.'+k)),k),wait=n=>page.waitForTimeout(n)
    await page.evaluate(()=>{localStorage.setItem('heist2.schwer3','true');localStorage.setItem('heist2.form','{"last":[1,1,1],"seen":0}')})
    const on=i=>page.getAttribute('.map [data-id=fassung-'+i+']','aria-checked'),name=i=>page.textContent('.map [data-id=mission-'+i+'] span')
    await page.tap('[data-id=missions]');await page.waitForSelector('dialog .map')
    assert.deepEqual(await page.$$eval('.strip',l=>l.map(b=>b.dataset.id)),[3,5,6].map(i=>'fassung-'+i),'open missions only')
    assert.deepEqual([await on(5),await on(6)],['false','true'],'without a choice the tile shows what would come');assert.equal(await name(6),'Zwei Schlüssel, vier Tore')
    const size=await page.evaluate(()=>[...document.querySelectorAll('.strip')].map(b=>b.offsetHeight));assert(size.every(n=>n>=(w>1000?44:36)),'high enough '+size)
    for(let i=0;i<5;i++)await page.tap('[data-id=fassung-6]',{delay:0}) // tapped in a hurry
    assert.equal(await on(6),'false');assert.equal(await name(6),'Ein Kern, zwei Tore');assert(await page.isVisible('dialog .map'),'starts nothing')
    await page.focus('[data-id=fassung-5]');await page.keyboard.press('Space');assert.equal(await on(5),'true');assert.equal(await page.getAttribute('[data-id=fassung-5]','role'),'switch')
    // Two fingers at once, on the tile and on its switch: nothing breaks.
    const cdp=await page.context().newCDPSession(page),[p,q]=await page.evaluate(()=>['mission-5','fassung-5'].map(k=>{const r=document.querySelector('.map [data-id='+k+']').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}))
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:0},{...q,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(300);assert(await page.isVisible('dialog .map'))
    const [all,high,cut]=await page.evaluate(()=>{const d=document.querySelector('dialog');return [d.scrollHeight,d.clientHeight,[...d.querySelectorAll('.tile,.go,.strip')].filter(t=>t.scrollHeight>t.clientHeight+1||t.scrollWidth>t.clientWidth+1).map(t=>t.innerText)]})
    assert(all<=high+1,'scrolls at '+w);assert.deepEqual(cut,[],'cut off at '+w);await wait(200);await picture('schalter'+w)
    // The map behind the list follows, the rest of the tile starts what was chosen, and winning on or failing never changes the choice.
    await page.tap('dialog [data-id=close]');await until(s=>s.rows.join()===missions[6].rows.join(),'the chosen map behind it')
    await page.tap('[data-id=missions]');await page.tap('dialog [data-id=mission-5]');await until(s=>s.guards===5,'harder by hand');await page.evaluate(()=>{localStorage.setItem('heist2.form','{"last":[0,0,0],"seen":0}')})
    await page.tap('[data-id=missions]');assert.deepEqual([await on(5),await on(6)],['true','false'])
    // Each version has a mark of its own: only the harder one was won here.
    await page.evaluate(()=>{for(const k of ['won6','schwer6','nurschwer6'])localStorage.setItem('heist2.'+k,'true')});await page.tap('dialog [data-id=close]');await page.tap('[data-id=missions]')
    assert.deepEqual(await page.evaluate(()=>[3,5,6].map(i=>[!!document.querySelector('.map [data-id=mission-'+i+'] em'),!!document.querySelector('.map [data-id=fassung-'+i+'] svg')])),[[true,true],[true,false],[false,true]])
    assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('choice ok')
}
async function hint(){ // two minutes of flying without anything new, over all tries: a hint on the radio, another one later, both again in the pause menu
  for(const [w,h] of [[1180,820],[390,844],[844,390]]){
    const {page,see,until,errors,picture,asks}=await open(w,h,1),late=t=>page.evaluate(t=>{window.heist.stuck().t=t},t),said=()=>page.textContent('#toast .radio')
    await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.waitForTimeout(400);await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    await page.tap('[data-id=pause]');assert.match(await page.textContent('dialog [data-id=brief]'),/^Vera anrufen/);await page.tap('dialog .stack [data-id=close]')
    await late(100);await page.waitForTimeout(400);const t=await page.evaluate(()=>window.heist.stuck().t);assert(t>100&&t<110);assert(!await page.evaluate(()=>localStorage.getItem('heist2.tipp1')),'no hint before two minutes');await page.waitForTimeout(700)
    await page.evaluate(()=>window.heist.game().taken.add(9999));await page.waitForTimeout(300);assert(await page.evaluate(()=>window.heist.stuck().t<5),'something new sets it back');await page.evaluate(()=>window.heist.game().taken.delete(9999))
    await late(119.9);await page.evaluate(()=>{window.heist.game().alarm=5});await until(s=>s.tick>260,'a while')
    await page.waitForFunction(()=>/Vera:.*Ruf an/.test(document.querySelector('#toast').textContent),null,{timeout:20000});await page.waitForTimeout(700);await picture('frage'+w)
    assert(!await page.evaluate(()=>localStorage.getItem('heist2.tipp1')),'she only asks');assert(await page.isVisible('.vera-call.ringing'))
    assert(await page.evaluate(()=>+getComputedStyle(document.querySelector('#wire')).opacity>.9),'the line leads to her button')
    const a=(await see()).tick;await page.waitForTimeout(300);assert((await see()).tick>a,'the game goes on')
    await page.evaluate(()=>{window.heist.game().charge=0});await page.tap('#cloak');await page.waitForTimeout(200);assert.match(await page.textContent('#toast .hint'),/^Tarnung leer/);assert.match(await said(),/^Vera/,'both can be read');await picture('zweizeilig'+w)
    const [box,...bars]=await page.evaluate(()=>['#toast','[data-id=pause]','[data-id=retry]','[data-id=restart]','[data-id=cloak]'].map(q=>document.querySelector(q)?.getBoundingClientRect()).filter(r=>r?.width).map(r=>[r.left,r.top,r.right,r.bottom]))
    assert(box[0]>=0&&box[2]<=w&&box[3]<=h,'the hint is on the screen');for(const b of bars)assert(box[2]<=b[0]||b[2]<=box[0]||box[3]<=b[1]||b[3]<=box[1],'covers a button at '+w)
    const [first,second]=['p1a','p1b'].map(id=>briefings.find(b=>b.id===id).lines[0].text),list=()=>page.$$eval('dialog .says span',l=>l.map(e=>e.textContent))
    await page.tap('.vera-call',{force:true});await until(s=>s.briefing&&s.text===first,'the first hint');await page.waitForTimeout(600);await picture('tipp'+w);const held=(await see()).tick
    await page.waitForTimeout(300);assert.equal((await see()).tick,held,'the flight waits');await page.tap('[data-id=skip]');await until(s=>s.tick>held,'goes on')
    assert(!await page.isVisible('.vera-call.ringing'));await page.tap('.vera-call',{force:true});assert.deepEqual(await list(),[first]);await page.tap('dialog [data-id=hint]');await until(s=>s.briefing&&s.text===first,'the last one again');await page.tap('[data-id=skip]');await until(s=>!s.briefing,'on')
    await asks(second)
    await page.tap('[data-id=pause]');await page.tap('dialog [data-id=brief]');assert.deepEqual(await list(),[first,second]);await picture('tipp-liste'+w)
    assert(await page.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollHeight<=d.clientHeight+1&&[...d.querySelectorAll('.says')].every(b=>b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth)}),'fits '+w)
    await page.tap('dialog [data-id=close]');assert(await page.isVisible('dialog .stack [data-id=close]'),'back in the pause');await page.tap('dialog .stack [data-id=close]')
    assert.equal(await page.evaluate(()=>localStorage.getItem('heist2.tipp1')),'2');assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('hint ok')
}
async function twelve(){ // two from the start: the way over by button, by the drone itself and by its face at the edge; a plug opens the gate of the other
  for(const [w,h] of [[1180,820],[390,844],[844,390]]){
    const {page,see,until,errors,picture,still}=await open(w,h,11),game=f=>page.evaluate(f);await page.evaluate(()=>localStorage.removeItem('heist2.zwei'))
    const tap=async(x,y)=>{await still();const p=await page.evaluate(([x,y])=>window.heist().where(x,y),[x,y]);await page.touchscreen.tap(...p);return until(s=>s.player[0]===x&&s.player[1]===y,'flies to '+x+','+y)}
    await page.waitForTimeout(500);await picture('zwoelf'+w)
    await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.waitForTimeout(400);await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    assert.match(await page.textContent('#toast'),/Umschalten/);assert(await page.isVisible('[data-id=swap].new'));await still();await picture('zwoelf-anfang'+w)
    const first=(await see()).player;await page.tap('[data-id=swap]');await still();assert.notDeepEqual((await see()).player,first);assert(!await page.$('[data-id=swap].new'))
    await tap(15,1);await tap(17,0)
    assert(await game(()=>window.heist.game().plugged.size===1));assert.match(await page.textContent('#toast'),/Eingesteckt/);await page.waitForTimeout(400);await picture('zwoelf-steckt'+w)
    // Her gate is open. Flown far off, the other one shows at the edge.
    assert.match(await page.textContent('#toast'),/unter Strom/);await tap(16,2);assert.equal(await page.textContent('#key strong'),'steckt')
    await game(()=>{window.heist.game().guards=[];Object.assign(window.heist.game().player,{x:20,y:3});window.heist.game().path=[]});await still();await page.waitForTimeout(500)
    const badge=await game(()=>window.heist.view.badge);await picture('zwoelf-rand'+w)
    if(badge){await page.touchscreen.tap(...badge);await page.waitForTimeout(300);assert.deepEqual((await see()).player,first,'the face at the edge switches')}else assert(w>1000,'a face at the edge')
    assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('twelve ok')
}
async function lure(){ // mission 13: the lure calls, falls silent and calls again, for whoever stands on it
  const {page,until,errors,picture,still}=await open(1180,820,12),game=f=>page.evaluate(f)
  await page.waitForTimeout(500);await picture('dreizehn');await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.waitForTimeout(400);await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
  await game(()=>{const g=window.heist.game();g.guards=[];Object.assign(g.player,{x:9,y:3});g.path=[]});await page.waitForTimeout(400)
  const tap=async()=>{await still();const p=await game(()=>window.heist().where(10,3));await page.touchscreen.tap(...p)}
  await tap();await page.waitForFunction(()=>window.heist.game().lure);assert.match(await page.textContent('#toast'),/Köder ruft/);await page.waitForTimeout(1200);await picture('koeder-ruft')
  const start=await game(()=>window.heist.game().lure.start);await page.waitForFunction(()=>window.heist.game().tick>window.heist.game().lure.until,null,{timeout:30000});await page.waitForTimeout(250);await picture('koeder-bereit')
  await tap();await page.waitForFunction(s=>window.heist.game().lure?.start>s,start,{timeout:15000})
  assert.deepEqual(errors,[]);console.log('lure ok')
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
    assert.equal(await page.getAttribute('#title footer>span a','href'),'impressum.html')
    await page.tap('#title [data-id=help]');await page.waitForTimeout(300);assert.match(await page.textContent('dialog'),/Version \d+\.\d+\.\d+/);await picture('hilfe'+w);await page.tap('dialog [data-id=close]');await page.waitForTimeout(200)
    await page.tap('#title [data-id=missions]');await page.waitForSelector('dialog .map')
    const [all,high,cut]=await page.evaluate(()=>{const d=document.querySelector('dialog');return [d.scrollHeight,d.clientHeight,[...d.querySelectorAll('.tile')].filter(t=>t.scrollHeight>t.clientHeight+1).map(t=>t.innerText)]})
    assert(all<=high+1,'scrolls at '+w+': '+all+' > '+high);assert.deepEqual(cut,[],'cut off at '+w);await picture('karte'+w)
    assert.deepEqual(await page.$$eval('.map .reel:not(.glance)',l=>l.map(b=>b.dataset.id)),['see-dach','see-film1','see-r1'])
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
    const {page,until,errors,picture,still,asks}=await open(w,h,10)
    await page.tap('[data-id=start]');await until(s=>s.briefing&&s.text,'briefing');assert(await page.isHidden('[data-id=swap]').catch(()=>true))
    await page.waitForTimeout(300);await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    const game=f=>page.evaluate(f),tap=async(x,y)=>{await still();const p=await page.evaluate(([x,y])=>window.heist().where(x,y),[x,y]);await page.touchscreen.tap(...p)}
    await game(()=>{const g=window.heist.game();g.guards=[];Object.assign(g.player,{x:8,y:8});g.path=[]});await page.waitForTimeout(900)
    assert(await page.isHidden('[data-id=swap]'))
    await tap(11,8);await page.waitForFunction(()=>/Drei leere Felder/.test(document.querySelector('#toast').textContent));assert(await game(()=>!window.heist.game().other))
    const exit=()=>page.textContent('.exit span'),late=()=>game(()=>{window.heist.stuck().t=120}),given=()=>game(()=>localStorage.getItem('heist2.tipp10'));assert.equal(await exit(),'Zum Ausgang')
    await asks('Im unteren Raum');assert.equal(await given(),'1')
    await game(()=>{for(let i=0;i<5;i++)window.heist.game().taken.add(3000+i)});await page.waitForTimeout(400);await picture('haken'+w)
    // When already adjacent the tap wakes her immediately. The hint and the
    // switch appear on the next game update. Neither should erase Vera's words.
    await tap(11,8);await page.waitForFunction(()=>/Umschalten/.test(document.querySelector('#toast .hint')?.textContent)&&/Warum hältst du an/.test(document.querySelector('#toast .radio')?.textContent))
    await page.waitForSelector('[data-id=swap]',{state:'visible',timeout:3000}) // the button comes with the next update of the line at the top
    await picture('funk'+w)
    const b=await page.locator('[data-id=swap]').boundingBox();assert(b.height>=40&&b.x>=0&&b.x+b.width<=w&&b.y+b.height<=h,'button at '+w)
    await page.waitForFunction(()=>{const g=window.heist.game();return g.tick-g.awake>200});await picture('wach'+w)
    // She is awake: nobody needs to hear how to wake her. With all cores the controls name the way out, before that nothing is said.
    assert.equal(await exit(),'Zum Ausgang');await late();await page.waitForFunction(()=>/Beide Drohnen müssen zum Ausgang/.test(document.querySelector('#toast .hint')?.textContent),null,{timeout:30000});await picture('beide'+w)
    await game(()=>{localStorage.setItem('heist2.tipp10','2');document.querySelector('#toast .hint')?.remove()});await late();await page.waitForFunction(()=>/Beide Drohnen/.test(document.querySelector('#toast .hint')?.textContent),null,{timeout:30000});await game(()=>localStorage.setItem('heist2.tipp10','1')) // also for whoever has heard both hints
    await game(()=>window.heist.game().taken.delete(3004));await late();await page.waitForTimeout(700);assert(!/wecken/.test(await page.textContent('#toast')));assert.equal(await given(),'1');await game(()=>{window.heist.game().taken.add(3004);window.heist.stuck().t=0})
    await page.tap('[data-id=swap]');assert(await game(()=>window.heist.game().player.second));await page.waitForTimeout(300)
    await tap(10,8);assert(await game(()=>!window.heist.game().player.second),'a tap on the other drone switches too')
    // One alone at the exit, then both.
    await game(()=>{const g=window.heist.game();Object.assign(g.player,{x:20,y:12})});await tap(20,13);await page.waitForFunction(()=>/fehlt noch die andere Drohne/.test(document.querySelector('#toast').textContent));await picture('allein'+w)
    await game(()=>{const g=window.heist.game();Object.assign(g.other.drone,{x:20,y:12})});await page.tap('[data-id=swap]');await tap(20,13)
    const past=t=>page.waitForFunction(t=>window.heist().glory>t||document.querySelector('dialog[open] [data-id=retry]'),t,{timeout:60000}) // a slow machine may miss the cheering, then the tap must not hit the dialog
    await past(.6);await picture('jubel'+w);await past(1);await page.touchscreen.tap(w/2,6);await page.waitForSelector('dialog[open] [data-id=retry]',{timeout:60000});await page.waitForTimeout(400);await picture('ende'+w)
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
  // A guard may have caught the drone already: then the button is in the dialog.
  const again=async()=>{await wait(300);if(!await page.$('dialog[open]'))await page.tap('[data-id=pause]');await page.waitForSelector('dialog[open]');await wait(300)
    await page.tap('dialog [data-id=retry],dialog [data-id=restart]');await until(s=>s.tick>0&&s.tick<200,'again');await wait(300)}
  for(const ms of [40,90,140]){
    for(const s of [1,-1])assert.equal(await far(ms,s,s),1,'one field after '+ms+' ms') // to the right and back, a crate stands in the other corner
    await again() // before the guard comes
  }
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
  const code=await page.$eval('#code',c=>c.value);assert.match(code,/^STAND-/)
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
async function guide(){ // the help: cards to swipe, small live pictures, nothing in it that was not met yet
  const state=p=>p.evaluate(()=>window.heist.guide()),wait=(p,t)=>p.waitForTimeout(t)
  const arrives=async(p,n)=>{for(let i=0;i<40;i++){if((await state(p)).now===n&&await p.evaluate(n=>{const t=document.querySelector('.cards');return Math.abs(t.scrollLeft-n*t.clientWidth)<2},n))return wait(p,200);await wait(p,100)}assert.fail('card '+n+' '+JSON.stringify(await state(p)))}
  for(const [w,h] of [[390,844],[844,390],[820,1180],[1180,820],[320,568]]){
    const {page,touch,errors,picture}=await open(w,h,13)
    await page.evaluate(()=>{localStorage.setItem('heist2.ruecken','true');localStorage.setItem('heist2.angerufen','true')})
    await page.tap('[data-id=title]');if(await page.$('#title.asleep'))await page.tap('[data-id=wake]')
    await page.tap('#title [data-id=help]');await arrives(page,0)
    assert.equal(await page.textContent('dialog h2'),'Spielhilfe');assert.match(await page.textContent('.credits'),/Impressum.*Datenschutz.*Version \d+\.\d+\.\d+/)
    const all=(await state(page)).cards;assert.equal(all.length,7);assert.deepEqual(all.at(-1),['zuzweit','bauen']);assert(all.flat().includes('zwei'))
    const box=await (await page.$('.cards section figure')).boundingBox(),y=box.y+box.height/2,swipe=async d=>{
      const x=box.x+box.width*(d>0?.8:.2);await touch('touchStart',[x,y]);for(let i=1;i<=8;i++){await touch('touchMove',[x-d*box.width*.075*i,y]);await wait(page,16)}await touch('touchEnd')}
    await swipe(1);await arrives(page,1);await swipe(1);await arrives(page,2);await swipe(1);await arrives(page,3);assert.equal((await state(page)).topic,'ecke','swiping leaves no subject out');await swipe(-1);await arrives(page,2);await swipe(-1);await arrives(page,1)
    await page.tap('.cards section:nth-child(2) .next');await arrives(page,2);await page.keyboard.press('ArrowRight');await arrives(page,3);await page.keyboard.press('ArrowLeft');await arrives(page,2)
    if(w===390){ // the arrow alone leads through everything, and back again
      const {pages}=await state(page);assert.deepEqual(pages,all.flat());await page.tap('.tabs [data-id=karte-0]');await arrives(page,0)
      for(let n=1;n<pages.length;n++){await page.tap('.cards section:nth-child('+n+') .next');await arrives(page,n);const s=await state(page);assert.equal(s.topic,pages[n]);assert(all[s.card].includes(s.topic));assert(await page.evaluate(n=>[...document.querySelectorAll('.cards canvas')].filter(c=>c.width&&c.width!==300).length<=6&&document.querySelectorAll('.cards section')[n].querySelector('canvas').width>0,n),'picture '+n)}
      assert(await page.isDisabled('.cards section:nth-child('+pages.length+') .next'));await page.keyboard.press('ArrowLeft');await arrives(page,pages.length-2)
    }
    for(let i=0;i<7;i++){
      await page.tap('.tabs [data-id=karte-'+i+']');const first=all.flat().indexOf(all[i][0]);await arrives(page,first)
      for(const [j,k] of all[i].entries()){
        const n=first+j;if(j){await page.tap('.cards section:nth-child('+n+') [data-id=thema-'+k+']');await arrives(page,n)}
        const m=await page.evaluate(i=>{
          const d=document.querySelector('dialog'),s=document.querySelectorAll('.cards section')[i],r=s.getBoundingClientRect(),t=document.querySelector('.cards').getBoundingClientRect(),e=d.getBoundingClientRect()
          return {down:d.scrollHeight-d.clientHeight,side:d.scrollWidth-d.clientWidth,cut:s.querySelector('.text').getBoundingClientRect().bottom-t.bottom,off:Math.abs(r.left-t.left),out:e.bottom-innerHeight,head:e.top,on:s.querySelector('[aria-pressed=true]')?.dataset.id,
            small:[...d.querySelectorAll('.head button,.themen button,.tabs button,.close')].filter(b=>b.offsetHeight<44||b.offsetWidth<44).length,words:s.querySelector('.text').textContent.split(/\s+/).length}
        },n)
        assert(all[i].length<2||m.on==='thema-'+k);assert(m.down<=(h===568?60:0)&&m.side<=0&&m.cut<1&&m.off<3&&m.out<=0&&m.head>=0&&!m.small,[w,h,k]+' '+JSON.stringify(m));assert(m.words<=37,k+' '+m.words)
      }
    }
    await picture('hilfe'+w);await page.tap('dialog [data-id=close]');await wait(page,300);assert.equal((await state(page)).on,false,'nothing goes on behind a closed dialog')
    assert.deepEqual(errors,[]);await page.context().close()
  }
  // Somebody new sees nothing of what comes later; in a mission the help opens at what the drone stands in front of, and time stops.
  const {page,see,until,errors}=await open(390,844)
  await page.evaluate(()=>localStorage.removeItem('heist2.zwei'));await page.tap('[data-id=help]');await arrives(page,0);assert.deepEqual((await state(page)).cards,[['ziel'],['fliegen'],['kiste','entdeckt'],['tarnung'],['strom'],['tipp'],['zuzweit','bauen']])
  assert.doesNotMatch(await page.textContent('dialog'),/Schlüssel|Köder|Rücken|Umschalten|Zahlentor|Anruf/);await page.tap('dialog [data-id=close]')
  await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.tap('[data-id=skip]');await until(s=>s.tick>5,'playing')
  await page.evaluate(()=>{const g=window.heist.game(),t=g.objects.find(o=>o.t==='T');for(const b of g.guards)b.asleep=-600;Object.assign(g.player,{x:t.x-1,y:t.y+1});document.querySelector('[data-id=help]').click()})
  await arrives(page,5);const {tick}=await see();await wait(page,500);assert.equal((await see()).tick,tick,'the mission waits')
  await page.tap('dialog [data-id=close]');await until(s=>s.tick>tick,'goes on');assert.equal(await page.evaluate(()=>window.heist.view.ring),1)
  // Straight to the last card, without having seen the others: from the editor, and from the first card.
  await page.tap('[data-id=editor]');await page.evaluate(()=>document.querySelector('[data-id=draft],[data-id=current]')?.click());await page.waitForSelector('.tools');await page.tap('[data-id=help]');await arrives(page,8)
  assert.equal(await page.evaluate(()=>window.heist.guide().topic),'bauen');const {n}=await state(page);await wait(page,400);assert((await state(page)).n!==n,'the picture moves');await page.tap('dialog [data-id=close]')
  await page.reload();await page.waitForFunction(()=>window.heist);await page.tap('[data-id=help]');await page.tap('.tabs [data-id=karte-6]');await arrives(page,8)
  // The small scenes obey the rules: nobody is caught in them, and what they show does happen.
  const ends=await page.evaluate(async()=>{
    const {scenes}=await import('./help.js'),{create,step,positionGuards}=await import('./engine.js'),out={}
    for(const [k,s] of Object.entries(scenes)){
      if(s.double)for(const [at,to,,level,moves,edit] of s.films){ // the flights of the two players
        if(edit)continue
        const g=create(level);g.tick=s.from;positionGuards(g);out[k]=[]
        for(let n=0;n<to-at&&!g.result;n++){for(const [t,what] of moves)if(t===n)what(g);step(g);out[k].push(...g.events);g.events=[]}
      }
      if(!s.room||s.edit)continue
      const g=create(s.room);g.tick=s.from||0;positionGuards(g);out[k]=new Set()
      for(let n=0;n<s.end&&!g.result;n++){for(const [at,what] of s.do)if(at===n)what(g);step(g);for(const e of g.events)out[k].add(e);g.events=[]}
      out[k]=[...out[k]]
    }
    return out
  })
  for(const [k,e] of Object.entries(ends))assert(!e.includes('caught')&&!e.includes('trap')&&(k==='entdeckt'||!e.includes('alert')),k+' '+e)
  for(const [k,e] of [['ziel','win'],['kiste','collect'],['ecke','collect'],['entdeckt','wary'],['tarnung','cloak'],['tarnung','collect'],['strom','collect'],['schalter','open'],['koeder','lure'],['koeder','collect'],['pin','open'],['schluessel','plug'],['schluessel','collect'],['ruecken','drain'],['zwei','win'],['zuzweit','win']])assert(ends[k].includes(e),k+' '+e+' '+ends[k])
  // The moment somebody is recognised is large enough to be seen, inside the picture. The tools never cover the drone.
  await page.tap('.tabs [data-id=karte-2]');await arrives(page,2);await page.tap('.cards section:nth-child(3) [data-id=thema-entdeckt]');await page.waitForFunction(()=>window.heist.guide().n>=43&&window.heist.guide().n<60,null,{polling:16})
  const bar=await page.evaluate(()=>{const b=[...document.querySelectorAll('.balken')].find(b=>!b.closest('section').inert),r=b.getBoundingClientRect(),f=b.closest('figure').getBoundingClientRect();return {w:r.width,full:b.firstChild.offsetWidth/b.clientWidth,seen:+b.style.opacity,inside:r.top>f.top&&r.left>f.left&&r.right<f.right}})
  assert(bar.w>=90&&bar.full>.6&&bar.seen&&bar.inside,JSON.stringify(bar));await page.tap('dialog [data-id=close]')
  // Passing on a level: the link is the golden button, the code comes after it, and what is shared is the link.
  for(const can of [true,false]){
    await page.evaluate(can=>{Object.defineProperty(navigator,'share',{value:can?async d=>{window.shared=d}:undefined,configurable:true});document.querySelector('[data-id=share]').click()},can)
    const order=await page.$$eval('dialog .stack button',b=>b.map(x=>x.dataset.id+(x.classList.contains('primary')?'!':'')));assert.deepEqual(order,can?['send!','url','copy']:['url!','copy'])
    if(can){await page.tap('dialog [data-id=send]');assert.match(await page.evaluate(()=>window.shared.url),/^http.*#PH2-/)}
    await page.tap('dialog [data-id=close]')
  }
  assert.deepEqual(errors,[]);await page.context().close();console.log('guide ok')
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
    const c=await open(w,h);await c.page.evaluate(h=>location.hash=h,code);await c.page.tap('dialog [data-id=take]');await c.page.waitForSelector('#title [data-id=go]')
    assert(await c.page.evaluate(()=>localStorage.getItem('heist2.won4')==='true'))
    for(const t of [a,b,c]){assert.deepEqual(t.errors,[]);await t.page.context().close()}
  }
  console.log('save ok')
}
// The save outside of localStorage: in the address, asked for before anything is added, and as a picture.
async function stand(){
  const won=p=>p.evaluate(()=>Object.keys(localStorage).filter(k=>/won/.test(k)).sort().map(k=>k.slice(10)).join()),hash=p=>p.evaluate(()=>location.hash)
  const go=async(t,h,query='?test&titel')=>{await t.page.goto(address+'impressum.html');await t.page.goto(address+query+h);await t.page.waitForFunction(()=>window.heist)}
  const asks=async p=>await p.isVisible('dialog[open] [data-id=take]')
  // After a win the address has it. The storage is emptied, one tap brings everything back.
  const a=await open(1180,820);await a.page.evaluate(()=>{window.asked=0;navigator.storage.persist=()=>{window.asked++;return Promise.reject(Error())}})
  assert.equal(await hash(a.page),'');await a.page.evaluate(()=>window.heist.win());await a.page.waitForSelector('dialog[open] .primary',{timeout:30000})
  const one=await hash(a.page);assert.match(one,/^#STAND-/);assert.equal(await a.page.evaluate(()=>window.asked),1)
  assert.equal(await a.page.evaluate(async h=>(await import('./save.js')).unpack(h).includes('won0'),one),true)
  await go(a,one);assert(!await asks(a.page)&&await a.page.isVisible('#title [data-id=go]'),'the own address: nothing to see')
  await a.page.evaluate(()=>localStorage.clear());await a.page.reload();await a.page.waitForSelector('dialog[open] [data-id=take]');await a.picture('frage')
  assert.match(await a.page.textContent('dialog'),/1 Mission geschafft.*Weiter bei Mission 2.*Von vorn/);await a.page.waitForTimeout(400);await a.page.mouse.click(20,400);await a.page.keyboard.press('Escape');assert(await asks(a.page),'wants an answer')
  assert.equal(await won(a.page),'','nothing is added before');assert(!await a.page.$('#film'))
  await a.page.tap('[data-id=take]');assert.equal(await won(a.page),'0');assert.equal(await hash(a.page),one)
  assert(await a.page.isVisible('#title [data-id=go]'),'one tap is enough');assert.match(await a.page.textContent('#title'),/Mission 02/)
  // A friend's link on a device without a save, and on one that has less.
  const code=await a.page.evaluate(async()=>'#'+(await import('./save.js')).pack(k=>/^won[0-6]$|^schwer3$|^film$/.test(k)))
  const b=await open(390,844);await go(b,code);assert.match(await b.page.textContent('dialog'),/7 Missionen geschafft.*Weiter bei Mission 8/);await b.page.waitForTimeout(300);await b.picture('frage390')
  await b.page.tap('[data-id=stay]');assert.equal(await won(b.page),'');assert.equal(await hash(b.page),'');assert.match(await b.page.textContent('#title'),/Spielen/);await b.page.reload();await b.page.waitForSelector('#title h1');assert(!await asks(b.page))
  await go(b,code);await b.page.tap('[data-id=take]');assert.equal(await won(b.page),'0,1,2,3,4,5,6')
  const c=await open(844,390);await c.page.evaluate(()=>{for(const i of [0,1,8])localStorage.setItem('heist2.won'+i,'true')})
  await go(c,code);assert.match(await c.page.textContent('dialog'),/7 Missionen.*3 Missionen/);await c.page.waitForTimeout(300);await c.picture('frage844')
  await c.page.reload();await c.page.waitForSelector('dialog[open] [data-id=take]');assert.equal(await hash(c.page),code,'no answer yet, the address waits')
  await c.page.tap('[data-id=stay]');assert.equal(await won(c.page),'0,1,8');const own=await hash(c.page);assert(own&&own!==code)
  await c.page.evaluate(h=>location.hash=h,code);await c.page.waitForSelector('dialog[open] [data-id=take]');await c.page.tap('[data-id=take]');assert.equal(await won(c.page),'0,1,2,3,4,5,6,8')
  await go(c,code);assert(!await asks(c.page)&&await c.page.isVisible('#title h1'),'has more');assert.notEqual(await hash(c.page),code)
  await c.page.goto(address+'impressum.html');await c.page.goto(address+'?test&titel'+code.slice(0,-1)+(code.endsWith('7')?'8':'7'),{waitUntil:'commit'});await c.page.waitForFunction(()=>/stimmt nicht/.test(document.querySelector('#toast')?.textContent),null,{polling:100});await c.page.waitForFunction(()=>window.heist);assert(await c.page.isVisible('#title h1'))
  // Links to a level and a replay work as before, trial levels leave the address alone.
  const links=await c.page.evaluate(async()=>{const [{encode},{missions,RULES}]=await Promise.all([import('./share.js'),import('./engine.js')]);return [encode({level:{...missions[0],name:'Von dir'}}),encode({level:missions[0],moves:[[1,2,2]],ticks:90,rules:RULES})]})
  for(const [i,l] of links.entries()){await go(c,'#'+l);assert.equal((await c.see()).mode,i?'replay':'preview');assert(await c.page.isHidden('#title')&&!await asks(c.page));assert.equal(await hash(c.page),'');if(!i)assert.match(await c.page.textContent('main'),/Von dir/)}
  await go(c,'','?probe=1&test');await c.page.waitForTimeout(200);assert.equal(await hash(c.page),'')
  // The card from the dialog of the save: a real picture that is shared, or downloaded where nothing can be shared.
  for(const [w,h] of [[390,844],[844,390],[820,1180],[1180,820]].filter(([w])=>!process.env.WIDTH||+process.env.WIDTH===w)){
    const d=await open(w,h,8);await d.page.tap('[data-id=missions]');await d.page.tap('dialog [data-id=saving]');await d.page.tap('dialog [data-id=card]');await d.page.waitForSelector('.card .primary:not(:disabled)')
    await d.page.waitForFunction(()=>document.querySelector('.card img').naturalWidth===1800);await d.page.waitForTimeout(300);await d.picture('karte-dialog'+w)
    assert(await d.page.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth}),'fits '+w)
    if(w===390){
      await d.page.evaluate(()=>{navigator.canShare=()=>true;navigator.share=async x=>{window.shared=[x.files[0].type,x.files[0].size,navigator.userActivation.isActive]}});await d.page.tap('[data-id=keepCard]')
      const [type,size,tap]=await d.page.evaluate(()=>window.shared);assert(type==='image/png'&&size>3e5&&tap)
    }else if(w===1180){
      await d.page.evaluate(()=>{navigator.canShare=undefined});const [file]=await Promise.all([d.page.waitForEvent('download'),d.page.tap('[data-id=keepCard]')]);assert.equal(file.suggestedFilename(),'Einheit-Eins-Spielstand.png')
      if(folder)await file.saveAs(folder+'/karte.png')
    }
    await d.page.tap('.card [data-id=saving]');assert(await d.page.isVisible('#code'));assert.deepEqual(d.errors,[]);await d.page.context().close()
  }
  for(const t of [a,b,c])assert.deepEqual(t.errors,[]);console.log('stand ok')
}
async function settings(){ // everything on one screen, kept, silent with two taps, and back to where one was
  for(const [w,h] of [[390,844],[844,390],[820,1180],[1180,820]].filter(([w])=>!process.env.WIDTH||+process.env.WIDTH===w)){
    const {page,see,until,touch,errors,picture}=await open(w,h,2),wait=n=>page.waitForTimeout(n),kept=k=>page.evaluate(k=>JSON.parse(localStorage.getItem('heist2.'+k)),k)
    const fits=what=>page.evaluate(()=>{const d=document.querySelector('dialog'),r=d.getBoundingClientRect(),all=[...d.querySelectorAll('button,input')].map(b=>b.getBoundingClientRect());return d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth+1&&r.top>=0&&r.bottom<=innerHeight&&all.every(a=>a.height>=44&&a.left>=0&&a.right<=innerWidth)}).then(ok=>assert(ok,what+' fits at '+w))
    // From the first screen and back to it.
    await page.goto(address+'?test&titel');await page.waitForSelector('#title h1');if(await page.$('#title.asleep'))await page.tap('[data-id=wake]')
    await page.tap('#title [data-id=settings]');await wait(300);await fits('settings');await picture('einst-titel'+w)
    await page.tap('dialog [data-id=sound]');assert.equal(await kept('sound'),false,'silent after two taps');assert(await page.$('dialog [data-id=sound][title="Ton einschalten"]'))
    // The finger on the handle.
    const drag=async(k,to)=>{const b=await page.locator('[data-laut='+k+']').boundingBox(),y=b.y+b.height/2,at=v=>b.x+22+(b.width-44)*v/100,from=await page.$eval('[data-laut='+k+']',e=>+e.value)
      await touch('touchStart',[at(from),y]);for(let i=1;i<=8;i++){await touch('touchMove',[at(from+(to-from)*i/8),y]);await wait(40)}await touch('touchEnd')}
    await drag('musik',30);await drag('klang',100);assert.equal(await kept('sound'),true,'moving a slider turns the sound on')
    const hears=()=>page.evaluate(()=>{window.heard=0;setInterval(()=>{if(window.heist().voice>.02)window.heard++},30)});await hears()
    await drag('vera',50);await page.waitForFunction(()=>window.heard>3,null,{timeout:9000})
    for(const [word,choice] of [['alle','alle'],['wenige','wenige'],['automatisch','auto']]){await page.tap('[data-id=effekte]');assert((await page.textContent('[data-id=effekte]')).includes(word));assert.equal(await kept('effekte'),choice)}
    let v=await kept('laut');assert(Math.abs(v.musik-30)<6&&Math.abs(v.vera-50)<6&&v.klang>94,JSON.stringify(v))
    await page.tap('dialog .close');assert(await page.isVisible('#title [data-id=go]'),'back on the first screen')
    await page.reload();await page.waitForSelector('#title h1');if(await page.$('#title.asleep'))await page.tap('[data-id=wake]')
    await page.tap('#title [data-id=settings]');assert.deepEqual(await page.$$eval('[data-laut]',l=>l.map(e=>+e.value)),[v.musik,v.vera,v.klang])
    await page.tap('dialog [data-id=usual]');assert.deepEqual(await kept('laut'),{musik:75,vera:75,klang:75})
    await page.keyboard.press('Escape');await wait(100);assert(!await page.$('dialog[open]'))
    // Over the briefing, in flight and in the pause.
    await page.tap('#title [data-id=go]');await until(s=>s.briefing&&s.text,'briefing')
    if(await page.isVisible('header [data-id=settings]')){await page.tap('header [data-id=settings]');await wait(300);await page.tap('dialog .close');await hears();await page.waitForFunction(()=>window.heard>3,null,{timeout:9000});assert((await see()).briefing,'she goes on')}
    await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    if(await page.isVisible('header [data-id=settings]')){await page.tap('header [data-id=settings]');const t=(await see()).tick;await wait(300);assert.equal((await see()).tick,t,'stands still');await page.tap('dialog .close');await until(s=>s.tick>t,'flies on')}
    await page.tap('[data-id=pause]');await wait(200);await fits('pause');await picture('pause'+w);await page.tap('dialog [data-id=settings]');await wait(200);await fits('settings');await picture('einst-pause'+w)
    const t=(await see()).tick;await page.tap('dialog .close');assert.equal(await page.textContent('dialog h2'),'Pause');await wait(200);assert.equal((await see()).tick,t);await page.tap('dialog [data-id=close]');await until(s=>s.tick>t,'flies on')
    assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('settings ok')
}
async function headings(){
  const {page,errors}=await open(1080,720,11)
  await page.waitForSelector('.brief h1')
  assert.equal(await page.getAttribute('.brief h1','aria-label'),'Mission 12 '+missions[11].name)
  // The number stands beside the name: a title that breaks pushes the objectives onto the drones.
  await page.setViewportSize({width:1180,height:820});await page.evaluate(()=>document.fonts.ready)
  assert(await page.evaluate(()=>{const h=document.querySelector('.brief h1');return h.offsetHeight<1.5*parseFloat(getComputedStyle(h).lineHeight)}),'title of 12 in one line')
  assert.equal(await page.textContent('.exit span'),'Zum Ausgang')
  assert.equal(await page.getAttribute('nav [aria-current=true]','data-id'),'missions')
  for(const [id,title] of [['replays','Meine Flüge'],['help','Spielhilfe'],['load','Code laden'],['share','Level teilen'],['missions','Missionen']]){
    await page.tap('[data-id='+id+']')
    await page.getByRole('dialog',{name:title,exact:true}).waitFor()
    assert.equal(await page.locator('dialog .overline').count(),0)
    if(id!=='missions')await page.tap('dialog .close')
  }
  await page.evaluate(()=>document.fonts.ready)
  for(const [width,height] of [[320,568],[390,844],[568,320],[667,375],[740,360],[844,390],[1180,820]]){
    await page.setViewportSize({width,height})
    const overlaps=await page.locator('dialog').evaluate(d=>{
      const items=[...d.querySelectorAll('h2,.first button,.close,.aside button,.map')]
      const boxes=items.map(e=>{
        const r=document.createRange()
        r.selectNodeContents(e)
        return e.tagName==='H2'?r.getBoundingClientRect():e.getBoundingClientRect()
      })
      return items.filter((_,i)=>boxes.slice(0,i).some(b=>{
        const a=boxes[i]
        return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
      })).map(e=>e.className||e.innerText)
    })
    assert.deepEqual(overlaps,[],'mission menu overlaps at '+width)
  }
  assert.deepEqual(errors,[])
  await page.context().close()
  console.log('headings ok')
}
async function caps(){ // the keyboard: quick taps in a row, and the keys on the floor for whoever flies with it
  const {page,see,until,errors,picture}=await open(1280,800),wait=t=>page.waitForTimeout(t),shown=()=>page.evaluate(()=>window.heist.view.keys)
  const keys=async(...l)=>{for(const k of l){await page.keyboard.down(k);await wait(40);await page.keyboard.up(k);await wait(45)}await wait(1100);return (await see()).player.join()}
  await page.goto(address+'?probe=8&test');await page.waitForFunction(()=>window.heist);await wait(500);await page.click('[data-id=start]');await until(s=>s.mode==='play','starts');await wait(3500)
  assert.equal(await shown(),null,'not before a key was used')
  assert.equal(await keys('ArrowDown','ArrowDown','ArrowRight'),'15,3');await page.waitForFunction(()=>window.heist.view.keys?.k===1,null,{timeout:15000});const k=await shown();assert(k.k===1&&!k.letters&&k.open.length===4);await picture('tasten')
  assert.equal(await keys('w'),'15,2');await page.waitForFunction(()=>window.heist.view.keys?.k===1,null,{timeout:15000});assert((await shown()).letters);await picture('buchstaben')
  await page.keyboard.down('s');await wait(150);assert.equal(await shown(),null,'gone as soon as she flies');await page.keyboard.up('s')
  assert.deepEqual(errors,[]);await page.context().close();console.log('caps ok')
}
// Number gates in stages: three signs with one digit each, and digits that only glow while the other drone stands on them.
async function ciphers(){
  const {page,see,errors,picture}=await open(390,844),wait=t=>page.waitForTimeout(t),game=f=>page.evaluate(f)
  const begin=async n=>{await page.goto(address+'?probe='+n+'&test');await page.waitForFunction(()=>window.heist);await wait(500);await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist.game().tick>5,null,{timeout:20000})}
  const put=(x,y)=>page.evaluate(([x,y])=>{const g=window.heist.game();Object.assign(g.player,{x,y:y-1});g.path=[{x,y}]},[x,y])
  await begin(13);await game(()=>{window.heist.game().guards.length=0}) // nobody is to catch her on a slow machine
  const pin=await game(()=>window.heist.game().pin);assert(/^\d{3}$/.test(pin)&&new Set(pin).size===3)
  await put(2,1);await page.waitForFunction(()=>window.heist.game().known.size===1);assert(await game(()=>!window.heist.game().note));await wait(100);assert((await page.textContent('#toast')).includes(pin[0]+' · _ · _'),await page.textContent('#toast'))
  await wait(300);await picture('ziffer-eine')
  await put(8,7);await page.waitForFunction(()=>window.heist.game().known.size===2);await wait(100);assert((await page.textContent('#toast')).includes('_ · '+pin[1]+' · _'),'only the digit that is found here')
  await put(5,7);await wait(300);await picture('ziffern-gelesen');await put(8,7);await page.waitForFunction(()=>!window.heist.game().path.length);await wait(100);assert((await page.textContent('#toast')).includes('_ · '+pin[1]+' · _'),'again')
  await put(13,11);await page.waitForSelector('dialog .pin',{timeout:8000});assert.match(await page.textContent('dialog'),/fehlen noch Ziffern/);assert(!/\d · |· \d/.test(await page.textContent('body')),'the gate shows no digit');await picture('ziffern-tor');await page.keyboard.press('Escape');await wait(400)
  await begin(15);const held=await game(()=>window.heist.game().pin)
  await put(1,1);await page.waitForSelector('dialog .pin',{timeout:8000});assert.match(await page.textContent('dialog'),/dunkel/);assert(!(await page.textContent('dialog')).includes(held.split('').join(' · ')))
  await picture('ziffern-dunkel');for(const d of held)await page.tap('[data-id=digit-'+d+']');await page.tap('[data-id=digit-ok]');assert.match(await page.textContent('dialog .error'),/dunkel/);await page.keyboard.press('Escape');await wait(400)
  await page.evaluate(()=>Object.assign(window.heist.game().other.drone,{x:18,y:3}));await put(1,1);await page.waitForSelector('dialog .pin',{timeout:8000});assert.match(await page.textContent('dialog'),/leuchten/);assert(!(await page.textContent('dialog')).includes(held.split('').join(' · ')),'the gate shows no digits');await picture('ziffern-hell')
  for(const d of held)await page.tap('[data-id=digit-'+d+']');await page.tap('[data-id=digit-ok]');await wait(200);assert(await game(()=>window.heist.game().unlocked))
  assert.deepEqual(errors,[]);await page.context().close();console.log('ciphers ok')
}
// The hand over the big core: it shows the tap once, where the tap also works.
async function grasp(){
  for(const [width,height] of [[1180,820],[390,844]]){
    const {page,see,until,errors,picture}=await open(width,height),wait=t=>page.waitForTimeout(t),n=width<500?'klein':'gross',game=f=>page.evaluate(f)
    const finger=()=>game(()=>+document.querySelector('.grasp').style.opacity),key=async k=>{await page.keyboard.press(k);await wait(700)},lifted=()=>game(()=>!!window.heist.game().core.by)
    await page.goto(address+'?probe=8&test');await page.waitForFunction(()=>window.heist);await wait(500);await page.tap('[data-id=start]');await until(s=>s.mode==='play','starts');await wait(3500)
    await key('ArrowLeft');await wait(1200);assert.deepEqual((await see()).player,[13,1]);assert.equal(await finger(),0,'not beside it')
    await key('ArrowLeft');await key('ArrowLeft');assert.deepEqual((await see()).player,[11,1]);assert(!await lifted(),'flying over it lifts nothing');await wait(1200);assert.equal(await finger(),0)
    await key('ArrowRight');assert.deepEqual((await see()).player,[12,1]);await page.waitForFunction(()=>+document.querySelector('.grasp').style.opacity>.95);await picture('hand-'+n)
    const [fx,fy]=await (await page.waitForFunction(()=>{const e=document.querySelector('.grasp'),m=new DOMMatrix(e.style.transform);return e.classList.contains('down')&&[m.e,m.f]})).jsonValue()
    await page.touchscreen.tap(fx,fy);await wait(700);assert(await lifted(),'the tap where the hand points lifts it');assert.equal(await finger(),0)
    await page.keyboard.press('e');await wait(2500);assert(!await lifted(),'back in its place');assert.equal(await finger(),0,'only once')
    assert.deepEqual(errors,[]);await page.context().close();console.log('grasp '+width+' ok')
  }
}
// The fourth and the fifth trial level, solved with real taps on a phone and on a tablet: fields, openings of the tube, levers, buttons.
async function post(){ // the longest part: WIDTH=390 or 1180 runs one half, so that both can run side by side
  for(const [width,height] of [[1180,820],[390,844]].filter(([w])=>!process.env.WIDTH||+process.env.WIDTH===w)){
    const {page,see,until,still,errors,picture}=await open(width,height),wait=t=>page.waitForTimeout(t),n=width<500?'klein':'gross'
    const game=f=>page.evaluate(f),ready=async(f,what,max=90)=>{for(let i=0;i<max*5;i++){if(await game(f))return;await wait(200)}assert.fail(what+' '+JSON.stringify(await game(()=>window.heist.game().log))+JSON.stringify(await see())+errors.join())}
    const calm=()=>ready(()=>{const g=window.heist.game();return g.result||!g.path.length&&!g.other.path.length&&g.use===null},'arrives')
    const place=([x,y,high=0])=>page.evaluate(([x,y,high])=>{const [a,b]=window.heist().where(x,y),v=b-high*window.heist.view.scale;return [a,v,document.elementFromPoint(a,v)?.id==='world'&&a>8&&a<innerWidth-8]},[x,y,high])
    const tap=async p=>{await still();let [x,y,free]=await place(p);for(let i=0;i<4&&!free;i++){await page.tap(await page.locator('[data-id=fit]').isVisible()?'[data-id=fit]':'[data-id=out]');await still();[x,y,free]=await place(p)}assert(free,'covered '+p+' at '+width);await page.touchscreen.tap(x,y);await wait(150)}
    const start=async(k,aim=/Riegel/,not=/Kern|Ausgang/)=>{
      await page.goto(address+'?probe='+k+'&test');await page.waitForFunction(()=>window.heist);await wait(500)
      await page.tap('[data-id=start]');await until(s=>s.mode==='play','starts');await ready(()=>window.heist.view.following||!window.heist.view.shot,'the goal was shown')
      assert.match(await page.textContent('.brief'),aim);assert.doesNotMatch(await page.textContent('.brief'),not)
    }
    let flown='S'
    const go=async(way,extra={})=>{for(const m of way){
      if(extra[m]){await extra[m]();continue}
      const [w,...p]=m.split(' ');if(w!==flown){await page.tap('[data-id=swap]');flown=w}
      await tap(p[0].split(',').map(Number));await calm()
      const s=await see();assert.notEqual(s.result,'caught',m+' '+JSON.stringify(await game(()=>[window.heist.game().log,window.heist.game().post])))
    }}
    const won=async(end=/Bravo[^]*Der Riegel ist offen/,not=/Vera|Kern|Ausgang/)=>{
      await ready(()=>window.heist.game().result==='win','won');await page.waitForSelector('dialog[open] [data-id=watch]',{timeout:60000});await wait(900)
      const text=await page.textContent('dialog');assert.match(text,end);assert.doesNotMatch(text,not)
    }
    // From one trial level to the next without typing an address.
    await page.goto(address+'?probe=3&test');await page.waitForFunction(()=>window.heist);await page.tap('[data-id=probe-3]');await wait(300)
    assert.match(await page.textContent('h1'),/Rohrpost/);assert.match(page.url(),/probe=4/);await page.tap('[data-id=probe-4]');await wait(300);assert.match(await page.textContent('h1'),/Blickkontakt/)
    for(const k of [5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20]){await page.tap('[data-id=probe-'+k+']');await wait(300);assert.match(page.url(),new RegExp('probe='+(k+1)+'\\b'))}
    assert.equal(await page.locator('[data-id=probe-21]').count(),0);for(const k of [19,18,17,16,15,14,13,12,11,10,9,8,7,6,5,4]){await page.tap('[data-id=probe-'+k+']');await wait(300)}const {height:h}=await page.locator('[data-id=probe-3]').boundingBox();assert(h>=44)
    // An opening is tapped at its bowl on the wall (90 above the floor) or at the round hole.
    await start(4);const left='0,3,83',right='17,2,83',hole='0,3,24'
    await go(['S 2,3','S 1,1','Z 2,5','Z '+left,'S 10,6','Z 1,1','Z '+hole]);await ready(()=>window.heist.game().noise,'it rattles '+JSON.stringify(await game(()=>[window.heist.game().log,window.heist.game().post,window.heist.game().keys,window.heist.game().other.keys,[...window.heist.game().plugged]])),8);await picture('post-klappert-'+n)
    await page.tap('[data-id=pause]');await wait(300);const t=(await see()).tick;await wait(500);assert.equal((await see()).tick,t);await page.tap('dialog [data-id=close]')
    await go(['S 17,4','S '+right,'S 10,6','Z '+left,'Z 1,6','S 12,6']);await won();await picture('post-riegel-'+n)
    await page.tap('[data-id=watch]');await until(s=>s.mode==='replay'&&s.tick>60,'replay runs')
    await page.evaluate(()=>{const g=window.heist.game();window.first=g.log.length});await page.tap('[data-id=restart]');await until(s=>s.mode==='replay','again')
    // Two that look at each other. First the room before.
    await start(5);flown='S'
    const pairs=k=>()=>ready(k===1?()=>window.heist.game().guards.filter(b=>b.tie&&b.x<10).length>1:()=>window.heist.game().guards.filter(b=>b.tie&&b.x<10).length>3,'pairs '+k)
    const extra={tried:()=>ready(()=>window.heist.game().guards.at(-1).tie,'the first two meet'),home:()=>ready(()=>!window.heist.game().guards.some(b=>b.trip&&!b.tie),'home'),one:pairs(1),two:pairs(2)}
    await wait(3500);await still();await tap([10,12]);await ready(()=>/Das ging daneben/.test(document.body.textContent),'seen, flies back',30);await calm();assert.deepEqual((await see()).player,[11,8]);assert(!(await see()).result)
    await go(['S 10,8','tried'],extra);await wait(900);await picture('post-vorraum-'+n)
    await page.tap('[data-id=restart]');await until(s=>s.player[0]===12&&s.player[1]===12,'begins behind the first room');await page.tap('[data-id=pause]');await page.tap('[data-id=anew]');await until(s=>s.player[0]===11&&s.player[1]===8,'from the very beginning')
    flown='S';await go(['S 10,8','tried','S 10,12','Z 11,12','Z 1,10','Z 3,1','S 8,9','Z 3,2','one','home','Z 9,2','two','S 6,9','Z 4,8'],extra)
    await ready(()=>window.heist.game().hold>90,'held');assert.match(await page.textContent('#bolt'),/noch \d s/);await picture('post-hebel-'+n);await won();await picture('post-offen-'+n)
    await page.tap('[data-id=retry]');await until(s=>s.mode==='play'&&s.player[1]===12&&!s.result,'again behind the first room')
    // The big core keeps every gate open: pulled, all four shut, and on a small screen the camera shows all of it for a moment.
    await start(9,/Großen Kern in die Luke/,/Ausgang/);flown='S';await go(['S 1,9']);await ready(()=>/Vier Tore gehen zu/.test(document.body.textContent),'says what shuts',10)
    await go(['Z 17,4','Z 18,4','Z 7,4','S 1,5','Z 7,4','Z 17,4','S 2,4','Z 17,7']);await picture('post-neun-'+n);await go(['S 2,4','Z 17,8','S 1,0']);await won(/Bravo[^]*Der große Kern ist in der Luke/,/Vera|Ausgang/)
    // Handed on through hatches, tapped at their upper opening.
    await start(10,/Großen Kern einsetzen/,/Ausgang/);flown='S';assert.match(await page.textContent('#big'),/dabei/)
    await go(['S 1,0','S 2,0,60','Z 3,0','Z 2,0,60','Z 4,3','S 1,8','Z 9,5','Z 9,6,60','Z 4,11','Z 9,7','Z 9,6,60','Z 4,12']);await picture('post-klappen-'+n);await go(['S 2,15','Z 10,13','Z 10,14,60','S 10,15','S 10,14,60','S 6,16']);await won(/Bravo[^]*Der große Kern steckt/,/Vera|Ausgang/)
    // One pair is parted again.
    const all=k=>()=>ready(k===1?()=>window.heist.game().guards.filter(b=>b.tie).length>1:()=>window.heist.game().guards.filter(b=>b.tie).length>3,'pairs '+k),more={...extra,one:all(1),two:all(2),later:()=>wait(6500)}
    await start(11);flown='S';await go(['S 2,1','one','Z 5,2','later','S 4,8','S 4,11','Z 5,2','one','home','S 2,1','two'],more);await picture('post-paare-'+n);await go(['S 2,8','Z 6,8']);await won()
    // Behind the small room, and after a new start there too.
    await start(12);flown='S';await go(['S 8,12','S 2,5']);await page.tap('[data-id=restart]');await until(s=>s.player[0]===3&&s.player[1]===4,'begins behind the door');flown='S'
    await go(['S 2,3','S 1,1','Z 1,5','Z '+hole,'S 10,6','Z 1,1','Z '+hole]);await picture('post-tuer-'+n);await go(['S 17,4','S '+right,'S 10,6','Z '+left,'Z 1,6','S 12,6']);await won()
    // Nothing of it is kept.
    assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>/runs|won|form|fehl/.test(k))),[])
    assert.deepEqual(errors,[]);await page.context().close();console.log('post '+width+' ok')
  }
}
async function late(){ // missions 14 to 18: seen as a whole, telephone, hints, what Vera says once, the end without an exit
  await Promise.all([[1180,820],[390,844]].map(async([w,h])=>{for(const n of [13,14,15,16,17]){
    const {page,see,until,errors,picture,asks}=await open(w,h,n),game=(f,a)=>page.evaluate(f,a),said=()=>page.textContent('#toast .radio')
    await game(()=>{for(const k of ['r4','film3','r5'])localStorage.setItem('heist2.'+k,'true')})
    await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.waitForTimeout(500)
    await page.tap('[data-id="dial-#"]');await page.waitForFunction(()=>window.heist().text?.includes('Ausführliche'));await page.keyboard.press(n===17?'5':'2')
    const topic=n===17?'t5m':'t2'+'lgpb'[n-13],first=briefings.find(b=>b.id===topic).lines[0].text;await page.waitForFunction(t=>window.heist().text===t,first)
    await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs');await page.waitForTimeout(1500);await picture('mission-'+(n+1)+'-'+w)
    assert.equal(await page.textContent('.exit span'),['Zum Ausgang','Zum Ausgang','Schlüssel in den Riegel stecken','Beide Hebel halten, bis der Ring voll ist','Großen Kern unter das Loch bringen'][n-13])
    if(n===17){ // without the core the glass freezes over, she says so once, and it thaws again
      await game(()=>window.heist.act('use',9*32+1));await page.waitForFunction(()=>window.heist.game().ice>=1&&localStorage.getItem('heist2.f17')==='true',null,{timeout:20000});await page.waitForTimeout(900);await picture('eis-'+w)
      await game(()=>window.heist.act('use',9*32+1));await page.waitForFunction(()=>window.heist.game().ice===0,null,{timeout:20000})
    }
    // The first hint. In front of the door of 16 it is the one about the small room.
    const id=n===15?'p15v':'p'+n+'a',text=briefings.find(b=>b.id===id).lines[0].text
    await asks(text)
    if(n===14){ // somebody waits in front of the pane that fogs by itself
      await page.waitForFunction(()=>!document.querySelector('#toast .radio')?.textContent.trim(),null,{timeout:15000}).catch(()=>{})
      await game(()=>{const g=window.heist.game();Object.assign(g.other.drone,{x:8,y:11});g.other.still=130})
      await page.waitForFunction(()=>localStorage.getItem('heist2.f14')==='true',null,{timeout:20000})
    }
    assert(!(await see()).result)
    await game(()=>window.heist.win());await until(s=>s.glory>.2,'success');await page.waitForFunction(()=>window.heist().glory>3.2);await page.mouse.click(w/2,h/2)
    await page.waitForSelector('dialog[open]',{timeout:20000});await page.waitForTimeout(1000);await picture('sieg-'+(n+1)+'-'+w)
    const dialog=await page.textContent('dialog'),s=briefings.find(b=>b.id==='s'+(n+1)),words=s.lines.slice(0,s.cut).map(l=>l.text).join(' ')
    assert(dialog.includes(words),dialog);assert(!/undefined/.test(dialog),dialog)
    assert(await game(()=>{const d=document.querySelector('dialog');return d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth}),'fits')
    assert.deepEqual(errors,[]);await page.context().close()
  }}))
}
// Mission 19: the cloak lies on the floor. In the cold rime settles on her, near the big core it does not, and there it fills again.
async function rime(){
  await Promise.all([[1180,820],[390,844]].map(async([w,h])=>{
    const {page,until,errors,picture,asks}=await open(w,h,18),game=(f,a)=>page.evaluate(f,a),label=()=>page.textContent('#cloak span'),arrived=()=>page.waitForFunction(()=>!window.heist.game().path.length,null,{timeout:20000})
    await game(()=>{for(const k of ['r4','film3','r5','film4','film5'])localStorage.setItem('heist2.'+k,'true')})
    await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    assert.equal(await label(),'Verlegt');await page.tap('#cloak');await page.waitForFunction(()=>/verlegt/.test(document.querySelector('#toast').textContent));assert(!await game(()=>window.heist.game().cloak))
    await picture('tarnung-liegt-'+w)
    await game(()=>{window.heist.act('swap');window.heist.act(5,0)});await arrived();await page.waitForFunction(()=>localStorage.getItem('heist2.f18')==='true',null,{timeout:40000});assert.equal(await label(),'Tarnung')
    await page.tap('#cloak');await page.waitForFunction(()=>window.heist.game().cape.rime===1,null,{timeout:9000});assert.equal(await label(),'Getarnt');await picture('reif-'+w)
    await page.waitForFunction(()=>localStorage.getItem('heist2.f18b')==='true',null,{timeout:20000});await page.waitForFunction(()=>!window.heist.game().cloak,null,{timeout:20000});await page.waitForTimeout(200);assert.equal(await label(),'Leer')
    await page.tap('#cloak');await page.waitForFunction(()=>/Wo es warm ist/.test(document.querySelector('#toast').textContent))
    for(const id of ['p18c','p18d','p18a'])await asks(briefings.find(b=>b.id===id).lines[0].text) // both about the cloak, then those about the other switches
    await game(()=>{const g=window.heist.game(),o=g.other.drone;g.core.at=null;g.core.by=o;Object.assign(o,{x:5,y:1})});await page.waitForFunction(()=>window.heist.game().charge===1,null,{timeout:20000})
    await game(()=>window.heist.act(3,1));await arrived();await page.tap('#cloak');await game(()=>window.heist.act(1,8));await page.waitForTimeout(700);await picture('warm-'+w);await arrived()
    assert.deepEqual(await game(()=>[window.heist.game().result||'',window.heist.game().switches.size]),['',1]);assert.deepEqual(errors,[]);await page.context().close()
  }));console.log('rime ok')
}
// The first bonus level: the light fails soon after the start, stays away and comes back with the success. A coarse picture shows the same fields.
async function dark(){
  const {page,until,errors,picture}=await open(844,390,20),game=(f,a)=>page.evaluate(f,a),black=()=>game(()=>window.heist.view.night?.k1||0)
  await page.goto(address+'?test&zugabe');await page.waitForSelector('dialog [data-id=zug-0]');await page.tap('dialog [data-id=zug-0]');await page.waitForTimeout(400);assert.equal(await black(),0)
  await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');assert.equal(await black(),0,'light while Vera talks');await page.tap('[data-id=skip]')
  await until(s=>s.tick>170,'flies');assert.equal(await black(),1,'the light has failed');await picture('dunkel')
  const [n,other]=await game(async()=>{
    const {Night,shining}=await import('./dunkel.js'),{solid}=await import('./engine.js'),g=window.heist.game(),v=window.heist.view,c=document.createElement('canvas').getContext('2d'),free=g.objects.filter(o=>!solid(g,o.x,o.y))
    const A=new Night(g,v.bounds),B=new Night(g,v.bounds),at=(q,o)=>{const d=q.dark,s=v.screen(o),k=d.width/v.width,x=Math.round(s[0]*k),y=Math.round(s[1]*k);return x<0||y<0||x>=d.width||y>=d.height?null:d.getContext('2d').getImageData(x,y,1,1).data[3]/255}
    let n=0,other=0
    for(const s of free.filter((_,i)=>i%4===0)){const heads=[[{x:s.x,y:s.y,t:'S'},0]];A.draw(c,v,heads,shining(g),0,null,false);B.draw(c,v,heads,shining(g),0,null,true);for(const o of free){const a=at(A,o),b=at(B,o);if(a===null)continue;n++;if(Math.abs(a-b)>.15)other++}}
    return [n,other]
  })
  assert(n>300&&other<n*.04,'both pictures show the same: '+other+' of '+n)
  await game(()=>window.heist.win());await until(s=>s.glory>1.2,'success');assert.equal(await black(),0,'the light is back')
  await page.goto(address+'?test&probe=19');await page.waitForFunction(()=>window.heist);await page.tap('[data-id=start]');await until(s=>s.tick>170,'flies');assert.equal(await black(),0,'no other level')
  assert.deepEqual(errors,[]);await page.context().close();console.log('dark ok')
}
async function encore(){ // after the last mission: maps that were cut out of the game, the first one open, all of them by the address, with her words, a hint and a mark of their own
  await Promise.all([[1024,768],[375,667],[844,390]].map(async([w,h])=>{
    const {page,see,until,errors,picture,asks}=await open(w,h,20),game=(f,a)=>page.evaluate(f,a),fits=()=>game(()=>{const d=document.querySelector('dialog');return d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth&&[...d.querySelectorAll('.tile,.go')].every(t=>t.scrollHeight<=t.clientHeight+1&&t.scrollWidth<=t.clientWidth+1)})
    await game(()=>{for(const k of ['r4','film3','r5','film4','film5','abspann','zwei'])localStorage.setItem('heist2.'+k,'true');localStorage.setItem('heist2.funk18','0')})
    await page.tap('[data-id=missions]');await page.waitForSelector('dialog [data-id=encore]');assert.equal(await page.locator('dialog [data-id^=mission-]').count(),20);assert(await fits(),'20 missions and the bonus at '+w);await picture('karte-20-'+w)
    // The last mission leads there.
    await page.tap('dialog [data-id=mission-19]');await page.waitForTimeout(400);await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    const won=async()=>{await game(()=>window.heist.win());await until(s=>s.glory>.2,'success');await page.waitForFunction(()=>window.heist().glory>4,null,{timeout:20000}).catch(()=>{});await page.mouse.click(w/2,h/2);await page.waitForSelector('dialog[open]',{timeout:20000});await page.waitForTimeout(1000)}
    await won();assert(await page.isVisible('dialog .primary[data-id=encore]'));await page.tap('dialog [data-id=encore]')
    assert.equal(await page.locator('dialog .tile').count(),zugabe.length);assert(await fits(),'the bonus at '+w);await picture('zugabe-'+w)
    // Only the first one is open, the address opens all of them.
    assert.deepEqual(await game(()=>[...document.querySelectorAll('dialog .tile')].map(b=>b.disabled)),zugabe.map((z,i)=>i>=OUT));for(const z of zugabe.slice(OUT))assert(!(await page.textContent('dialog')).includes(z.name))
    await page.tap('dialog [data-id=zug-0]');await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs');await won();assert.equal(await page.locator('dialog [data-id=zug-1]').count(),0)
    await game(()=>{localStorage.removeItem('heist2.zug6');history.replaceState(null,'',location.search+'&zugabe')});await page.tap('dialog [data-id=encore]');assert.equal(await page.locator('dialog .tile:disabled').count(),0);assert(await fits(),'all of them at '+w);await picture('zugabe-alle-'+w)
    for(const n of w===1024?[1,2]:w===375?[0,4]:[3,5]){
      await page.tap('dialog [data-id=zug-'+n+']');await page.waitForTimeout(300);assert.equal(await page.textContent('h1'),zugabe[n].name);assert.deepEqual((await see()).rows,zugabe[n].level.rows)
      await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');const b=briefings.find(b=>b.id==='z'+n);await page.waitForFunction(t=>window.heist().text===t,b.lines[0].text);await page.waitForTimeout(700);await picture('zugabe-'+n+'-funk')
      await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs');if(zugabe[n].level.pin)assert.equal(new Set(await game(()=>window.heist.game().pin)).size,3)
      await page.waitForTimeout(700);await picture('zugabe-'+n)
      const tip=briefings.find(b=>b.id==='zp'+n+'a').lines[0].text
      await asks(tip)
      await won();const said=await page.textContent('dialog');for(const l of briefings.find(b=>b.id==='zs'+n).lines)assert(said.includes(l.text),said)
      assert.equal(await game(k=>localStorage.getItem('heist2.'+k),zugabe[n].key),'true');assert(await fits(),'the end at '+w);assert.equal(await page.locator('dialog [data-id=zug-'+(n+1)+']').count(),+(n<zugabe.length-1))
      await page.tap('dialog [data-id=encore]');assert(await page.isVisible('dialog [data-id=zug-'+n+'] em'))
    }
    await page.tap('dialog [data-id=missions]');assert.equal(await page.locator('dialog [data-id=mission-19]').count(),1)
    assert.deepEqual(errors,[]);await page.context().close()
  }))
  // Played by its address before it is reached, a mission keeps nothing and brings no film with it. ?zugabe opens the bonus.
  const {page,errors}=await open(1024,768,2);await page.goto(address+'?mission=20&test');await page.waitForFunction(()=>window.heist);await page.waitForTimeout(400);await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().mode==='play');assert(!await page.isVisible('#film video').catch(()=>false))
  await page.evaluate(()=>window.heist.win());await page.waitForSelector('dialog[open]',{timeout:20000});assert.equal(await page.evaluate(()=>localStorage.getItem('heist2.won19')),null);assert.equal(await page.locator('dialog [data-id=encore]').count(),0)
  await page.goto(address+'?zugabe&test');await page.waitForSelector('dialog [data-id=zug-4]');assert.deepEqual(errors,[]);await page.context().close()
}
// Rohrpost: a hint for each of its steps, and everything she said can be heard again: in flight, after a failure
// and before the start.
async function again(){
  await Promise.all([[390,844],[844,390],[320,568],[1180,820]].map(async([w,h])=>{
    const {page,see,until,errors,picture,asks}=await open(w,h,15),game=(f,a)=>page.evaluate(f,a),line=id=>briefings.find(b=>b.id===id).lines[0].text,small=w<=590||h<=530
    // What was just changed has to be noticed first, it sets the time back.
    const hears=async(id,after)=>{const now=(await see()).tick;await page.waitForFunction(n=>window.heist().tick>n+4,now);await asks(line(id),true);if(after){await page.waitForTimeout(700);await picture(after+w)}await page.tap('[data-id=skip]');await until(s=>!s.briefing,'on')}
    const quiet=()=>game(()=>{document.querySelector('#toast .radio')?.remove();window.heist.quiet()}),eye='.vera-call'
    assert.equal(await page.locator('main [data-id=brief]').count(),0,'nothing said yet')
    await game(()=>{for(const k of ['r4','film3','r5'])localStorage.setItem('heist2.'+k,'true');localStorage.setItem('heist2.zwei','true')})
    await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    await page.waitForTimeout(300);await quiet();await hears('p15v')
    // The small room is done: nothing before two minutes.
    await game(()=>{const g=window.heist.game();Object.assign(g.player,{x:3,y:3});g.keys=1});await page.waitForTimeout(300);await quiet()
    await game(()=>{window.heist.stuck().t=100});await page.waitForTimeout(700);assert(!await page.$('#toast .radio'),'not yet')
    await game(()=>{window.heist.stuck().t=0});await hears('p15a','rohr-a');await quiet()
    // Every hint fits what is done already: the first key is through, then the second one rattles on the left, then the first is fetched.
    await game(()=>{const g=window.heist.game();g.guards.forEach(b=>b.asleep=0);g.keys=0;g.post=[{at:g.level.tube.length-1,moving:false}]});await page.waitForSelector('.vera-call.ringing');assert(!/Ruf an/.test(await page.textContent('#toast')),'a step done: the next one is free, without a word');await hears('p15b','rohr-b');await quiet()
    await game(()=>{window.heist.game().post.push({at:0,moving:false})});await page.waitForTimeout(300);await hears('p15d');await quiet()
    await game(()=>{const g=window.heist.game();g.post.shift();Object.assign(g.player,{x:10,y:6});g.keys=1});await page.waitForTimeout(300);await hears('p15e');await quiet()
    await page.tap(eye);await page.waitForSelector('dialog .says');const tick=(await see()).tick;const list=()=>page.$$eval('dialog .says span',l=>l.map(e=>e.textContent)),all=['p15v','p15a','p15b','p15d','p15e'].map(line)
    assert.deepEqual(await list(),all);await picture('vera-nochmal'+w);assert(await game(()=>[...document.querySelectorAll('dialog .says')].every(b=>b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth)))
    // One of them once more: her picture, the place, and the flight goes on where it was.
    await page.tap('[data-id=say-p15b]');await until(s=>s.briefing&&s.text===line('p15b'),'told again');await page.waitForTimeout(900);await picture('tipp-nochmal'+w);const t=(await see()).tick;assert(t>=tick&&t<tick+3,tick+' '+t);await page.waitForTimeout(300);assert.equal((await see()).tick,t,'no time runs')
    await page.tap('[data-id=skip]');await until(s=>!s.briefing&&s.tick>t,'goes on')
    await page.tap(eye);await page.tap('[data-id=rebrief]');await until(s=>s.briefing&&s.text===briefings.find(b=>b.id==='15a').lines[0].text,'the briefing');await page.tap('[data-id=skip]');await until(s=>!s.briefing,'on')
    // After a failure: closing the list leads back to the dialog, a hint begins a new try.
    await game(()=>{const g=window.heist.game();g.watched=g.player;g.seer=g.guards[0];g.alarm=999});await page.waitForSelector('dialog[open] [data-id=retry]');await page.waitForTimeout(500)
    await page.tap('dialog [data-id=brief]');assert.deepEqual(await list(),all);await page.tap('dialog [data-id=close]');assert(await page.isVisible('dialog [data-id=retry]'),'back')
    await page.tap('dialog [data-id=brief]');await page.tap('[data-id=say-p15a]');await until(s=>s.briefing&&s.tick===0&&s.text===line('p15a'),'after a failure');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'new try')
    // Before the start, and another mission has none of them.
    await page.tap('[data-id=pause]');await page.tap('dialog [data-id=home]');await page.waitForTimeout(400);await picture('vera-start'+w);await page.tap('main [data-id=brief]');assert.deepEqual(await list(),all)
    await page.tap('[data-id=say-p15e]');await until(s=>s.briefing&&s.text===line('p15e'),'before the start');await page.tap('[data-id=skip]');await until(s=>!s.briefing,'over');assert(await page.isVisible('[data-id=start]'))
    await page.tap('[data-id=missions]');await page.tap('dialog [data-id=mission-3]');await page.waitForTimeout(300);assert.equal(await page.locator('main [data-id=brief]').count(),0)
    assert.deepEqual(errors,[]);await page.context().close()
  }));console.log('again ok')
}
// Whoever skips the briefing hears what matters while flying, and can have all of it again without losing the flight.
async function skipper(){
  await Promise.all([[390,844],[844,390],[320,568],[1180,820]].map(async([w,h])=>{
    const {page,see,until,errors,picture}=await open(w,h,4),wait=t=>page.waitForTimeout(t),radio=()=>page.evaluate(()=>document.querySelector('#toast .radio')?.textContent||'')
    const set=briefings.find(b=>b.id==='4a'),line=i=>set.lines[i].text,small=w<=590||h<=530
    await page.tap('[data-id=start]');await until(s=>s.briefing&&s.text===line(0),'first line')
    await page.touchscreen.tap(w*.5,h*.3);await until(s=>s.briefing&&s.text===line(1),'a tap turns the page')
    await page.tap('[data-id=skip]');await until(s=>s.tick>0,'flies at once')
    await page.waitForFunction(t=>document.querySelector('#toast .radio')?.textContent.includes(t),line(set.gist[0]));await picture('kurz-'+w)
    await page.waitForFunction(t=>document.querySelector('#toast .radio')?.textContent.includes(t),line(set.gist[1]),{timeout:20000})
    // The number of the mission is to be seen at every size, and the button is large enough for a finger.
    const q='.vera-call';assert.match(await page.locator(small?'.lot b':'.brief h1 b').innerText(),/05/)
    assert(await page.evaluate(([q,small])=>{const r=document.querySelector(q).getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return [0,18].every(d=>document.elementFromPoint(x,y+d)?.closest('[data-id=brief]'))},[q,small]),'a finger hits it')
    const before=await page.evaluate(()=>window.heist.game().guards.map(b=>b.angle))
    await page.tap(q);await page.tap('[data-id=rebrief]');await until(s=>s.briefing&&s.text===line(0),'the same one again');const t=(await see()).tick;assert(t>0);assert.equal(await radio(),'')
    await wait(400);assert.equal((await see()).tick,t,'no time runs');assert.equal((await page.evaluate(()=>window.heist.game().guards.map(b=>b.angle))).length,before.length)
    await page.tap('[data-id=skip]');await until(s=>s.tick>t,'goes on');await wait(300);assert.equal(await radio(),'','nothing twice')
    await page.tap('[data-id=pause]');await page.tap('dialog [data-id=brief]');await page.tap('[data-id=rebrief]');await until(s=>s.briefing&&s.tick>t,'from the pause');await page.tap('[data-id=skip]');await until(s=>!s.briefing,'on')
    await page.evaluate(()=>{const g=window.heist.game();g.watched=g.player;g.seer=g.guards[0];g.alarm=999});await page.waitForSelector('dialog[open] [data-id=retry]');await wait(500)
    assert(await page.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollHeight<=d.clientHeight+1}),'the dialog fits')
    assert.equal(await page.locator('dialog [data-id=brief]').count(),0,'no menu without a hint in it');await page.tap('dialog [data-id=rebrief]');await until(s=>s.briefing&&s.tick===0,'after a failure');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'new try')
    // A mission that was won is not explained unasked.
    await page.evaluate(()=>localStorage.setItem('heist2.won4','true'));await page.tap('[data-id=pause]');await page.tap('dialog [data-id=home]');await wait(400);await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.tap('[data-id=skip]');await until(s=>s.tick>60,'runs');assert.equal(await radio(),'')
    assert.deepEqual(errors,[]);await page.context().close()
  }));console.log('skipper ok')
}
// Calling her has to be learnt once: in mission 3 the sign is empty until she was called.
async function calls(){
  await Promise.all([[320,568],[375,667],[390,844],[430,932],[667,375],[844,390],[1024,768],[1180,820]].map(async([w,h])=>{
    const {page,see,until,errors,picture}=await open(w,h,2),game=(f,a)=>page.evaluate(f,a),toast=()=>page.textContent('#toast'),text=id=>briefings.find(b=>b.id===id).lines[0].text
    const sign=()=>game(()=>{const g=window.heist.game(),n=g.objects.find(o=>o.t==='N');g.guards.length=0;g.player.x=n.x-.05;g.player.y=n.y;g.path=[{x:n.x,y:n.y}]})
    await game(()=>localStorage.setItem('heist2.suche','true'))
    await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.waitForTimeout(300);await page.tap('[data-id=skip]');await until(s=>s.tick>0,'runs')
    const box=q=>page.locator(q).boundingBox(),b=await box('.vera-call'),near=await box('[data-id=pause]');assert(b.width>=64&&b.height>=44&&b.x>near.x+near.width+1&&b.y+b.height<=h)
    for(const q of ['#cloak','[data-id=out]','.left [data-id=restart]'])if(await page.isVisible(q)){const o=await box(q);assert(o.x>=b.x+b.width||o.x+o.width<=b.x||o.y>=b.y+b.height||o.y+o.height<=b.y,q+' at '+w)}
    // The gate before anybody has read the sign: no field for digits nobody can know.
    await game(()=>{const g=window.heist.game();g.pinPrompt=true;g.events.push('pin')});await page.waitForFunction(()=>/drei Ziffern/.test(document.querySelector('#toast .hint')?.textContent));assert(!(await page.isVisible('dialog')));assert(!await game(()=>window.heist.game().pinPrompt))
    await sign();await page.waitForFunction(t=>document.querySelector('#toast .radio')?.textContent.includes(t),text('k1'));assert(!/\d · \d/.test(await toast()),'no digits')
    const t=await box('#toast');assert(t.x>=0&&t.x+t.width<=w&&t.y+t.height<=b.y+1,'the message stands above her button at '+w)
    await page.waitForFunction(()=>+document.querySelector('.pointer').style.opacity>.5);await picture('anruf-'+w)
    await page.tap('.vera-call',{force:true});await until(s=>s.briefing&&s.text===text('k2'),'she answers');await page.waitForTimeout(500);await picture('ziffern-'+w)
    await page.tap('[data-id=skip]');await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes([...window.heist.game().pin].reverse().join(' · ')));assert(!await page.isVisible('.vera-call.ringing'))
    // Nothing is new now: the menu. The telephone, and its key 6 does not call a guard in the middle of a flight.
    await page.tap('.vera-call',{force:true});assert.equal(await page.locator('dialog .calls .pick').count(),3);assert(await page.isDisabled('[data-id=hint]'));await picture('menue-'+w)
    assert(await game(()=>{const d=document.querySelector('dialog');return d.scrollHeight<=d.clientHeight+1&&[...d.querySelectorAll('.pick')].every(b=>b.scrollWidth<=b.clientWidth+1&&b.offsetHeight>=44)}),'fits '+w)
    await game(()=>localStorage.setItem('heist2.angerufen','true'));await page.tap('[data-id=phone]');await until(s=>/Ausführliche/.test(s.text),'the telephone');await page.tap('[data-id=dial-6]');await page.waitForTimeout(500)
    assert(!(await see()).text?.includes(text('c1')));await page.tap('[data-id=skip]');await until(s=>!s.briefing,'hung up');assert(!await game(()=>window.heist.game().log.some(m=>m.includes('rest'))))
    // The next attempt is as it always was.
    await page.tap('[data-id=pause]');await page.tap('dialog [data-id=restart]');await until(s=>s.tick<200&&s.tick>0,'again');await sign();await page.waitForFunction(()=>/\d · \d · \d/.test(document.querySelector('#toast').textContent))
    // They are only at the sign, as long as one stays and whenever one comes back. The gate does not show them.
    if(w===390||w===1180){
      const code=await game(()=>[...window.heist.game().pin].reverse().join(' · '));await page.waitForTimeout(4000);assert((await toast()).includes(code),'as long as she stays')
      const gate=()=>game(()=>{const g=window.heist.game();g.path=[];g.player.x-=1;g.pinPrompt=true;g.events.push('pin')})
      await gate();await page.waitForSelector('dialog .pin');assert(!(await page.textContent('body')).includes(code),'the gate shows no digits');assert.match(await page.textContent('dialog'),/die letzte zuerst/);await picture('tor-'+w)
      for(const d of '000')await page.tap('[data-id=digit-'+d+']');await page.tap('[data-id=digit-ok]');assert.match(await page.textContent('dialog .error'),/noch einmal/);await picture('tor-falsch-'+w)
      assert(await game(()=>{const d=document.querySelector('dialog');return d.scrollHeight<=d.clientHeight+1}),'fits');await page.keyboard.press('Escape');await page.waitForTimeout(300)
      await sign();await page.waitForFunction(c=>document.querySelector('#toast').textContent.includes(c),code)
    }
    if(w===390){ // after a failure, as long as there is no hint, the briefing and in it the telephone begin a new try
      await game(()=>{const g=window.heist.game();g.watched=g.player;g.seer=g.guards[0];g.alarm=999});await page.waitForSelector('dialog[open] [data-id=retry]');await page.waitForTimeout(900)
      await page.tap('dialog [data-id=rebrief]');await until(s=>s.briefing,'the briefing after a failure');await page.tap('[data-id="dial-#"]');await until(s=>/Du kennst die Tasten/.test(s.text)&&s.tick===0,'the telephone after a failure');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'flies')
    }
    if(w===1180){await page.keyboard.press('v');assert(await page.isVisible('dialog .calls'),'key V')}
    assert.deepEqual(errors,[]);await page.context().close()
  }));console.log('calls ok')
}
async function talks(){ // key 0 goes on with the story, and gold shows what is new
  const all=['t6','t6b','t6c','t6d','t6e','t6f','t6g'],won=[0,3,6,9,11,15,20],line=(id,i)=>briefings.find(b=>b.id===id).lines.at(i).text
  await Promise.all(all.map(async(id,i)=>{
    const [w,h]=[[390,844],[1180,820],[320,568],[844,390]][i%4],{page,until,errors,picture}=await open(w,h,won[i])
    const gold=()=>page.$$eval('.keys .fresh',l=>l.map(b=>b.dataset.id.slice(5))),kept=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('heist2.telefon')||'[]'))
    await page.evaluate(l=>{localStorage.setItem('heist2.telefon',JSON.stringify(l));localStorage.setItem('heist2.zeichen','true');for(const k of ['kasten','suche','fest','liste','gesichter','richtung'])localStorage.setItem('heist2.'+k,'true')},i?['t0',...all.slice(0,i),'t3']:[])
    await page.tap('[data-id=start]');await until(s=>s.briefing&&s.text,'briefing');await page.tap('[data-id="dial-#"]')
    await until(s=>s.text===line(i?'t0k':'t0',0),'the menu, short for whoever knows it');assert((await gold()).includes('0'));await page.waitForTimeout(300);await picture('gold-'+id+'-'+w)
    await page.tap('[data-id=dial-0]');await until(s=>s.text===line(id,0),'call '+id);assert(!(await kept()).includes(id),'not heard yet')
    if(id==='t6d'){await page.waitForFunction(t=>window.heist().text===t,line(id,-1));await page.tap('[data-id=dial-3]');await until(s=>s.text===line('t6u',0),'every answer is right')}
    else{await page.waitForFunction(id=>localStorage.getItem('heist2.telefon').includes('"'+id+'"'),id,{timeout:90000});await page.waitForTimeout(100)} // heard with its last line; on a slow machine that line may be gone before it was looked at
    await picture('ruf-'+id+'-'+w);assert((await kept()).includes(id));assert(!(await gold()).includes('0'),'nothing new any more')
    if(id==='t6f'){await page.waitForTimeout(7000);await until(s=>s.text===line(id,-1)&&s.briefing,'she stays on the line');assert(await page.evaluate(()=>window.heist().voice<.02),'and is silent')}
    await page.tap('[data-id=dial-0]');await until(s=>s.text===line(id,0),'the last one again')
    await page.tap('[data-id=skip]');await until(s=>!s.briefing,'hangs up')
    if(w!==320){await page.tap('.vera-call',{force:true});await page.waitForSelector('dialog .calls');await picture('menue-'+id+'-'+w)}
    assert.deepEqual(errors,[]);await page.context().close()
  }));console.log('talks ok')
}
// Whoever comes for the first time: every tap starts, a hand shows how to fly, and on a phone held upright all of the map is seen first.
async function first(){
  for(const [w,h] of [[390,664],[1180,820],[844,390]]){
    const {page,until,errors,picture}=await open(w,h,0),tall=w<h
    await page.evaluate(()=>document.querySelector('#title').classList.add('asleep'));await page.goto(address+'?test&titel');await page.waitForSelector('#title h1')
    await page.evaluate(()=>document.querySelector('#title').classList.add('asleep')) // sound is allowed in this browser, so it does not begin there
    const foot=await page.locator('#title footer').boundingBox(),link=await page.locator('#title footer a').first().boundingBox()
    assert(await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y).closest('a'),[link.x+link.width/2,link.y+link.height/2]),'the links work')
    await page.touchscreen.tap(w/2,foot.y+4);await page.waitForFunction(()=>!document.querySelector('#title').classList.contains('asleep'),null,{timeout:3000})
    await page.waitForTimeout(400);await page.tap('#title [data-id=go]');await until(s=>s.briefing,'briefing');await page.waitForTimeout(500);await page.tap('[data-id=skip]');await until(s=>s.tick>0,'flies')
    const cores=()=>page.evaluate(()=>{const v=window.heist.view,g=window.heist.game();return g.objects.filter(o=>o.t==='*').filter(o=>{const [x,y]=v.screen(o);return x>0&&x<innerWidth&&y>60&&y<innerHeight}).length})
    if(tall){for(let i=0;i<12&&await cores()<3;i++)await page.waitForTimeout(200);assert.equal(await cores(),3,'all of it first');await picture('erst-karte-'+w)}
    await until(s=>s.following,'then to her');await page.waitForFunction(()=>+document.querySelector('.grasp').style.opacity>.9,null,{timeout:20000});await page.waitForTimeout(1200);await picture('erst-hand-'+w)
    if(tall){const y=await page.evaluate(()=>{return window.heist.view.screen(window.heist.game().player)[1]});assert(y>h*.44&&y<h*.62,'in the middle, not above it: '+y)}
    const at=await page.evaluate(()=>{const g=window.heist.game(),o=g.objects.filter(o=>o.t==='*').sort((a,b)=>Math.hypot(a.x-g.player.x,a.y-g.player.y)-Math.hypot(b.x-g.player.x,b.y-g.player.y))[0];return window.heist.view.screen(o)})
    await page.touchscreen.tap(...at);await until(s=>s.taken===1,'the tap it shows brings the core');assert.equal(await page.evaluate(()=>+document.querySelector('.grasp').style.opacity),0,'the hand is gone')
    assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('first ok')
}
// The keys stand on the buttons for whoever used a key or a mouse last, and whatever cannot be done is answered.
async function keyring(){
  const {page,until,errors,picture}=await open(1180,820,11),wait=t=>page.waitForTimeout(t),toast=()=>page.evaluate(()=>document.querySelector('#toast .hint')?.textContent||''),caps=()=>page.$$eval('.playbar kbd',l=>l.filter(k=>k.offsetWidth).map(k=>k.textContent).join())
  const say=async(k,t)=>{await page.keyboard.press(k);await wait(80);assert.match(await toast(),t,k);assert(await page.evaluate(()=>document.querySelector('.denied').classList.contains('no')&&document.querySelector('#toast .no')),'seen '+k)}
  const pick=async n=>{await page.evaluate(()=>{localStorage.removeItem('heist2.zwei');for(const k of ['kasten','suche','fest','liste','gesichter','richtung','lampen','r3'])localStorage.setItem('heist2.'+k,'true')});await page.tap('[data-id=missions]');await page.tap('dialog [data-id=mission-'+n+']');await wait(300);await page.tap('[data-id=start]');await until(s=>s.briefing,'briefing');await page.tap('[data-id=skip]');await until(s=>s.tick>0,'flies');await page.evaluate(()=>{window.heist.game().guards=[]})}
  await pick(0);await page.evaluate(()=>localStorage.removeItem('heist2.won10'))
  await page.evaluate(()=>window.heist.game().tick);assert.equal(await caps(),'','a finger: no keys')
  await page.keyboard.press('ArrowLeft');assert.equal(await caps(),'Esc,V,R,Leertaste','a key: they come');assert(!/Q|Drohne/.test(await caps()));await picture('tasten-1')
  await page.keyboard.press('q');await wait(80);assert(!/allein/.test(await toast()),'nothing gives the other drone away')
  await say('e',/nichts einzustecken/);await page.keyboard.press(' ');await until(()=>true);assert(await page.evaluate(()=>window.heist.game().cloak>0));await say(' ',/schon getarnt/);await picture('nein-1')
  await page.evaluate(()=>{const g=window.heist.game();g.cloak=0});await wait(300);await say(' ',/Tarnung leer/)
  await page.evaluate(()=>{const g=window.heist.game();g.charge=1});await page.mouse.click(600,400,{button:'right'});await wait(100);assert(await page.evaluate(()=>window.heist.game().cloak>0),'right click')
  await page.keyboard.press('Escape');await page.waitForSelector('.keylist');const list=await page.textContent('.keylist');assert.match(list,/Leertaste tarnen/);assert(!/wechseln|einstecken/.test(list));await wait(300);await picture('pause-tasten');await page.keyboard.press('Escape')
  await wait(300);await page.touchscreen.tap(600,300);assert.equal(await caps(),'','a finger again: they go')
  await pick(6);await page.keyboard.press('e');await wait(80);assert.match(await toast(),/keine Fassung/)
  // E while she still flies to the socket (and the arrow is still held): the key goes in when she arrives, and she stays there. Again E: out.
  const F=await page.evaluate(()=>{const g=window.heist.game(),o=g.objects.find(o=>o.t==='F');g.guards.forEach(b=>b.asleep=1);g.path=[];g.keys=1;g.player.x=o.x-1;g.player.y=o.y;return o.y*32+o.x}),full=()=>page.evaluate(k=>{const g=window.heist.game();return [g.plugged.has(k),g.keys,g.player.y*32+g.player.x===k,g.path.length]},F)
  await wait(300);// pressed inside the page: on a slow machine she would be past the socket before a key from outside arrives
  const inFlight=twice=>page.evaluate(twice=>new Promise(done=>{const key=(t,key)=>document.body.dispatchEvent(new KeyboardEvent(t,{key,bubbles:true,cancelable:true}));key('keydown','ArrowRight');const look=()=>window.heist.game().path.length?(key('keydown','e'),setTimeout(()=>{key('keyup','ArrowRight');done()},700),twice&&again()):requestAnimationFrame(look);
const again=()=>{const g=window.heist.game();let end=0;const see=()=>{if(!end&&g.plugged.size)end=g.tick+6;if(end&&g.tick>=end)key('keydown','e');else requestAnimationFrame(see)};see()};look()}),twice)
  await inFlight(false)
  assert(!/anhalten/.test(await toast()),'not refused');await wait(500)
  assert.deepEqual(await full(),[true,0,true,0],'plugged on arrival');await page.keyboard.press('e');await wait(200);assert.deepEqual(await full(),[false,1,true,0],'out again')
  await page.evaluate(()=>{const g=window.heist.game(),o=g.objects.find(o=>o.t==='F');g.path=[];g.player.x=o.x-1});await wait(300);await inFlight(true);await wait(500)
  assert.deepEqual(await full(),[true,0,true,0],'pressed once more right after it went in: it stays in')
  await page.evaluate(()=>{const g=window.heist.game(),o=g.objects.find(o=>o.t==='F');g.path=[];g.keys=1;g.player.x=o.x;g.player.y=o.y});await wait(300);assert.match(await caps(),/Leertaste,E/);await picture('tasten-7')
  await page.evaluate(()=>localStorage.setItem('heist2.won10','true'));await pick(11);await page.keyboard.press('ArrowLeft');await wait(200);assert.match(await caps(),/Q/);await picture('tasten-12');const other=await page.evaluate(()=>window.heist.game().other.drone.x);await page.keyboard.press('q');assert.equal(await page.evaluate(()=>window.heist.game().player.x),other,'Q changes')
  assert.deepEqual(errors,[]);await page.context().close();console.log('keyring ok')
}
// A core behind a gate has to be fetched later: three taps on it, and Vera says nothing. On a crate she does.
async function barred(){
  for(const n of [5,6]){
    const {page,errors}=await open(1180,820,n),radio=()=>page.evaluate(()=>document.querySelector('#toast .radio')?.textContent||'')
    await page.evaluate(n=>localStorage.setItem('heist2.won'+n,'true'),n) // or the lines of the skipped briefing follow
    await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing,null,{timeout:60000});await page.waitForTimeout(300);await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0)
    await page.evaluate(()=>{window.heist.game().guards.length=0;window.heist.view.fit()});await page.waitForTimeout(600)
    const tap=async k=>{const p=await page.evaluate(k=>{const v=window.heist.view,g=window.heist.game(),rows=window.heist().rows,all=[];rows.forEach((r,y)=>[...r].forEach((t,x)=>{if(k==='crate'?t==='B':t==='*'||t==='k')all.push({x,y})}))
      const r=document.querySelector('canvas').getBoundingClientRect()
      for(const o of all){const [x,y]=v.screen(o),q=v.target(x,y);if(v.hides(o.x,o.y)||x<20||y<90||x>r.width-20||y>r.height-170||q.x!==o.x||q.y!==o.y)continue
        if(k==='crate'||!window.heist.reach(o.x,o.y))return [x,y]}},k);if(!p)return false
      for(let i=0;i<3;i++){await page.touchscreen.tap(...p);await page.waitForTimeout(200)}return true}
    await page.evaluate(()=>window.heist.quiet());const found=await tap('core')
    assert(found,'there is one');assert.match(await page.textContent('#toast .hint'),/Kein freier Weg/);assert.equal(await radio(),'','mission '+(n+1)+': the core is fetched later')
    await page.evaluate(()=>window.heist.quiet());if(await tap('crate'))assert((await radio()).startsWith('Vera'),'a crate: '+await page.textContent('#toast')+JSON.stringify(await page.evaluate(()=>[window.heist().tick,window.heist.game().alarm,window.heist.game().result])))
    assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('barred ok')
}
// Mislaid from 13 on. It is found in 19, after that nobody can look for it any more.
async function mislaid(){
  for(const [n,word,toast] of [[17,'Verlegt',/verlegt/],[19,'Defekt',/Reparatur/]]){
    const {page,errors}=await open(1180,820,n);await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing,null,{timeout:60000});await page.waitForTimeout(300);await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0)
    assert.equal(await page.textContent('#cloak span'),word);await page.tap('#cloak');await page.waitForTimeout(100);assert.match(await page.textContent('#toast'),toast);assert.deepEqual(errors,[]);await page.context().close()
  }
  console.log('mislaid ok')
}
// What cannot be done is tried again and again: from the third time on Vera has a word, then she is silent for a while, never the same twice.
async function nags(){
  const {page,errors,picture}=await open(390,844,0),wait=t=>page.waitForTimeout(t),radio=()=>page.evaluate(()=>document.querySelector('#toast .radio')?.textContent||'')
  await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);await wait(300);await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0)
  await page.evaluate(()=>{const g=window.heist.game();g.guards.length=0;g.charge=0;g.cloak=0});await wait(300)
  const press=async n=>{for(let i=0;i<n;i++){await page.keyboard.press(' ');await wait(120)}},still=()=>page.evaluate(()=>document.querySelector('#toast .radio')?.remove()),line=id=>briefings.find(b=>b.id===id).lines[0].text
  await page.waitForFunction(()=>!document.querySelector('#toast .radio'),null,{timeout:60000});await page.evaluate(()=>window.heist.quiet())
  await press(2);assert.equal(await radio(),'','twice: only the sign');await press(1);assert((await radio()).includes(line('n1b')),'nobody sees her here, so not the first line: '+await radio());await picture('absage-390')
  await still();await press(5);assert.equal(await radio(),'','then not for a while');await wait(3500) // she has finished
  await page.evaluate(()=>window.heist.quiet());await press(3);assert.equal(await radio(),'','the only line that fits is not said twice running')
  await still();await page.evaluate(()=>{window.heist.quiet();window.heist.game().cloak=1e4});await press(2);assert.equal(await radio(),'','something else counts anew')
  await press(1);assert((await radio()).includes(line('n2a')))
  // What stands there without sound until she is called is not pushed away.
  await wait(3500);await page.evaluate(()=>{window.heist.quiet();document.querySelector('#toast .radio').textContent='Ruf an.'});await press(3);assert.equal(await radio(),'Ruf an.');assert.deepEqual(errors,[]);await page.context().close();console.log('nags ok')
}
await Promise.all([first,keyring,nags,barred,mislaid,talks,tracks,polish,board,queue,calls,skipper,again,dark,encore,headings,play,signal,caught,edit,save,stand,key,back,cheer,between,glances,adapt,phone,choice,hint,twelve,lure,title,swipe,load,pair,guide,settings,grasp,caps,ciphers,post,late,rime].filter(f=>!only||f.name===only).map(f=>f()))
await browser.close()
