// The opening film: node tests/film.mjs <address> [folder for pictures]
// Needs Playwright and a browser that plays H.264. Under a minute.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
// python3 -m http.server knows no ranges, without them nobody can jump in a film.
let over=false // a film that is still being fetched when everything is done is no failure
async function ranged(r){
  const all=await (await r.fetch({headers:{}})).body(),from=+/bytes=(\d+)/.exec(r.request().headers().range||'')?.[1]||0
  return r.fulfill({status:206,contentType:'video/mp4',body:all.subarray(from),
    headers:{'Accept-Ranges':'bytes','Content-Range':'bytes '+from+'-'+(all.length-1)+'/'+all.length}})
}
const [address='http://localhost:8123/pocket-heist-2/',folder,only]=process.argv.slice(2)
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
async function open({route,store={},hash='',width=1180,height=820}={}){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.stack))
  let asked=0
  await context.route('**/film/**',r=>{asked++;return (async()=>(route||ranged)(r))().catch(e=>{if(!over)throw e})})
  await context.addInitScript(o=>{for(const k in o)localStorage.getItem('heist2.'+k)??localStorage.setItem('heist2.'+k,JSON.stringify(o[k]))},store)
  const enter=async()=>{await page.goto(address+'?test'+hash);await page.waitForFunction(()=>window.heist)}
  await enter()
  return {page,errors,enter,asked:()=>asked,
    picture:n=>folder&&page.screenshot({path:folder+'/'+n+'.png'}),
    running:()=>page.waitForFunction(()=>document.querySelector('#film video')?.currentTime>.2,null,{timeout:9000}),
    video:f=>page.$eval('#film video',f),
    gone:()=>page.waitForFunction(()=>!document.querySelector('#film'),null,{timeout:9000}),
    card:async()=>{await page.waitForSelector('dialog[open] .card',{timeout:9000});await page.waitForTimeout(700);await page.tap('.card [data-id=close]')}, // the save as a picture, offered after three of the films
    menu:()=>page.waitForSelector('dialog[open] [data-id=mission-0]',{timeout:9000})}
}
const upto=n=>Object.fromEntries([['film',true],['dach',true],...Array.from({length:n},(_,i)=>['won'+i,true])])
const tests={
  async thieves(){ // the first film between missions: after mission 6, at once, only once
    const t=await open({store:upto(5)}),{page}=t,seen=()=>page.evaluate(()=>localStorage.getItem('heist2.film1'))
    await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);assert(!await page.$('#film'),'not before mission 6')
    await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0)
    await page.evaluate(()=>window.heist.win());await page.waitForFunction(()=>window.heist().glory>1);await page.mouse.click(500,400)
    await page.waitForSelector('dialog[open] [data-id=mission-6]',{timeout:60000});assert.match(await page.textContent('dialog'),/Bravo/)
    await page.waitForTimeout(600);await page.tap('dialog [data-id=mission-6]');await t.running()
    await t.video(v=>{v.currentTime=5.6});await page.waitForFunction(()=>/Drei Felder voll/.test(document.querySelector('#film p').textContent));await t.picture('diebe')
    await t.video(v=>{v.currentTime=46.3});await page.waitForFunction(()=>localStorage.getItem('heist2.film1')==='true')
    await t.gone();await t.card();await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);assert(!await page.$('#film'))
    assert.equal(await seen(),'true');assert.deepEqual(t.errors,[])
  },
  async held(){ // stopped from outside, by headphones or a call: it waits for a tap and does not pass for broken
    const t=await open(),{page}=t
    await page.tap('[data-id=start]');await t.running();await t.video(v=>v.pause());await page.waitForFunction(()=>/Angehalten/.test(document.querySelector('#film .loading:not([hidden])')?.textContent))
    await page.waitForTimeout(4000);assert(await page.$('#film'),'still there');await t.picture('angehalten');const at=await t.video(v=>v.currentTime)
    await page.touchscreen.tap(400,300);await page.waitForFunction(a=>document.querySelector('#film video').currentTime>a+.3,at);assert(!await page.$('#film .loading:not([hidden])'))
    await t.video(v=>v.pause());await page.waitForSelector('#film.held');await page.keyboard.press('Space');await page.waitForFunction(a=>document.querySelector('#film video').currentTime>a+.8,at);assert(await page.$('#film'))
    await t.video(v=>v.pause());await page.waitForSelector('#film.held');await page.tap('#film button');await t.gone();assert.deepEqual(t.errors,[])
  },
  async roof(){ // the small scene after mission 3
    const t=await open({store:{film:true,suche:true,won0:true,won1:true}}),{page}=t
    await page.tap('[data-id=missions]');await t.menu();assert(!await page.$('dialog [data-id=see-dach]'),'not announced')
    await page.tap('dialog [data-id=mission-2]');await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);assert(!await page.$('#film'),'not before mission 3')
    await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0)
    await page.evaluate(()=>window.heist.win());await page.waitForFunction(()=>window.heist().glory>1);await page.mouse.click(500,400)
    await page.waitForSelector('dialog[open] [data-id=mission-3]',{timeout:60000});await page.waitForTimeout(600);await page.tap('dialog [data-id=mission-3]');await t.running()
    await t.video(v=>{v.currentTime=8});await page.waitForFunction(()=>/Da oben ist Weltall/.test(document.querySelector('#film p').textContent));await t.picture('dach')
    await t.video(v=>{v.currentTime=11.3});await page.waitForFunction(()=>localStorage.getItem('heist2.dach')==='true')
    await t.gone();await t.card();await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);assert(!await page.$('#film'))
    await t.enter();await page.tap('[data-id=missions]');await t.menu();assert(await page.$('dialog [data-id=see-dach]'));assert.deepEqual(t.errors,[])
  },
  async log(){ // the first page of the logbook: after mission 8, once
    const t=await open({store:{...upto(7),film1:true}}),{page}=t
    await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);assert(!await page.$('#film'),'not before mission 8')
    await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0)
    await page.evaluate(()=>window.heist.win());await page.waitForFunction(()=>window.heist().glory>1);await page.mouse.click(500,400)
    await page.waitForSelector('dialog[open] [data-id=mission-8]',{timeout:60000});await page.waitForTimeout(600);await page.tap('dialog [data-id=mission-8]')
    await page.waitForSelector('#film h2');assert.equal(await page.textContent('#film h2'),'Vor ein paar Tagen');await page.waitForTimeout(700);await page.keyboard.press('Enter');assert(await page.$('#film.carded'),'nothing skips the card');await t.picture('tafel');await t.running();assert(!await page.$('#film h2'))
    await t.video(v=>{v.currentTime=9.6});await page.waitForFunction(()=>/Noch eine Runde/.test(document.querySelector('#film p').textContent));await t.picture('logbuch')
    await t.video(v=>{v.currentTime=18.2});await page.waitForFunction(()=>localStorage.getItem('heist2.r1')==='true')
    await t.gone();await page.tap('[data-id=missions]');await t.menu();assert(await page.$('dialog [data-id=see-r1]'));assert.deepEqual(t.errors,[])
  },
  async power(){ // the second page of the logbook: after mission 10, once
    const t=await open({store:{...upto(9),film1:true,r1:true}}),{page}=t
    await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);assert(!await page.$('#film'),'not before mission 10')
    await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0)
    await page.evaluate(()=>window.heist.win());await page.waitForFunction(()=>window.heist().glory>1);await page.mouse.click(500,400)
    await page.waitForSelector('dialog[open] [data-id=mission-10]',{timeout:60000});await page.waitForTimeout(600);await page.tap('dialog [data-id=mission-10]');await t.running()
    await t.video(v=>{v.currentTime=9});await page.waitForFunction(()=>/Vera macht keine Fehler/.test(document.querySelector('#film p').textContent));await t.picture('strom')
    await t.video(v=>{v.currentTime=19.2});await page.waitForFunction(()=>localStorage.getItem('heist2.r2')==='true')
    await t.gone();await page.tap('[data-id=missions]');await t.menu();assert(await page.$('dialog [data-id=see-r2]'));assert.deepEqual(t.errors,[])
  },
  async lamps(){ // after mission 11, before the twelfth
    const t=await open({store:{...upto(10),film1:true,r1:true,r2:true}}),{page}=t
    await page.tap('[data-id=missions]');await t.menu();assert(!await page.$('dialog [data-id=see-film2]'),'not announced');await page.tap('dialog [data-id=mission-10]')
    await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);assert(!await page.$('#film'))
    await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0)
    await page.evaluate(()=>window.heist.win());await page.waitForFunction(()=>window.heist().glory>1);await page.mouse.click(500,400)
    await page.waitForSelector('dialog[open] [data-id=mission-11]',{timeout:60000});await page.waitForTimeout(600);await t.picture('ende11');await page.tap('dialog [data-id=mission-11]');await t.running()
    await t.video(v=>{v.currentTime=11.6});await page.waitForFunction(()=>/Also ist da niemand/.test(document.querySelector('#film p').textContent));await t.picture('lampen')
    await t.video(v=>{v.currentTime=52});await page.waitForFunction(()=>/Nur noch drei Kerne/.test(document.querySelector('#film p').textContent)&&localStorage.getItem('heist2.film2')==='true')
    await t.video(v=>{v.currentTime=v.duration-.3});await t.gone();await t.card();await page.tap('[data-id=missions]');await t.menu();assert(await page.$('dialog [data-id=see-film2]'));assert.deepEqual(t.errors,[])
  },
  async plan(){ // the third page of the logbook after mission 12, the scene on the roof after 13, though no mission follows yet
    const t=await open({store:{...upto(11),film1:true,r1:true,r2:true,film2:true,zwei:true}}),{page}=t
    const win=async()=>{
      await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);assert(!await page.$('#film'))
      await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0)
      await page.evaluate(()=>window.heist.win());await page.waitForFunction(()=>window.heist().glory>1);await page.mouse.click(500,400)
    }
    await win()
    await page.waitForSelector('dialog[open] [data-id=mission-12]',{timeout:60000});await page.waitForTimeout(1000);await page.tap('dialog [data-id=mission-12]');await t.running()
    await t.video(v=>{v.currentTime=12.6});await page.waitForFunction(()=>/Vera macht keine Fehler/.test(document.querySelector('#film p').textContent));await t.picture('plan')
    await t.video(v=>{v.currentTime=20.3});await page.waitForFunction(()=>localStorage.getItem('heist2.r3')==='true');await t.gone()
    await win()
    await page.waitForSelector('dialog[open] [data-id=mission-13]',{timeout:60000});await page.waitForTimeout(1000);await page.tap('dialog [data-id=mission-13]');await t.running()
    await t.video(v=>{v.currentTime=5});await page.waitForFunction(()=>/Ich feiere trotzdem/.test(document.querySelector('#film p').textContent));await t.picture('zwei-kerne')
    await t.video(v=>{v.currentTime=9.2});await page.waitForFunction(()=>localStorage.getItem('heist2.dach2')==='true')
    await t.gone();await page.waitForFunction(()=>window.heist().mode==='preview');await page.tap('[data-id=missions]');await t.menu();assert(await page.$('dialog [data-id=see-r3]')&&await page.$('dialog [data-id=see-dach2]'));assert.deepEqual(t.errors,[])
  },
  async late(){ // missions 14 to 20 with what lies between them, to the bonus at the end
    const t=await open({store:{...upto(13),film1:true,r1:true,r2:true,film2:true,r3:true,dach2:true,zwei:true}}),{page}=t
    const win=async()=>{
      await page.waitForFunction(()=>window.heist().mode==='preview');await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);assert(!await page.$('#film'))
      await page.tap('[data-id=skip]');await page.waitForFunction(()=>window.heist().tick>0)
      await page.evaluate(()=>window.heist.win());await page.waitForFunction(()=>window.heist().glory>1);await page.mouse.click(500,400)
    }
    const on=async id=>{await page.waitForSelector('dialog[open] [data-id='+id+']',{timeout:60000});await page.waitForTimeout(1000);await page.tap('dialog [data-id='+id+']')}
    await win();await on('mission-14');await t.running();await t.video(v=>{v.currentTime=20});await t.picture('versuche');await t.video(v=>{v.currentTime=v.duration-.3});await page.waitForFunction(()=>localStorage.getItem('heist2.r4')==='true');await t.gone()
    await win();await on('mission-15');await t.running();await t.video(v=>{v.currentTime=v.duration-.3});await page.waitForFunction(()=>localStorage.getItem('heist2.film3')==='true');await t.gone()
    await win();await on('mission-16') // nothing between these two
    await win();await on('mission-17');await t.running();await t.video(v=>{v.currentTime=v.duration-.3});await page.waitForFunction(()=>localStorage.getItem('heist2.r5')==='true');await t.gone()
    await win();await on('mission-18');await t.running();await t.video(v=>{v.currentTime=9});await page.waitForFunction(()=>/Ohne den Kern/.test(document.querySelector('#film p').textContent));await t.picture('fenster');await t.video(v=>{v.currentTime=v.duration-.3});await page.waitForFunction(()=>localStorage.getItem('heist2.film4')==='true');await t.gone()
    await win();await on('mission-19') // nothing between these two
    // The credits follow the last film at once, in the same video: an iPad would refuse the sound to another one.
    await win();await on('see-film5');await t.running();await t.video(v=>{v.id='same';v.currentTime=42});await page.waitForFunction(()=>document.querySelector('#film p').textContent==='Ruhe.');await t.picture('ruhe')
    await t.video(v=>{v.currentTime=v.duration-.3});await page.waitForFunction(()=>document.querySelector('#film').getAttribute('aria-label')==='Abspann'&&localStorage.getItem('heist2.film5')==='true');await t.running()
    assert(await t.video(v=>v.id==='same'&&(v.src.startsWith('blob:')||v.src.includes('abspann'))&&!v.muted));assert.equal(await page.evaluate(()=>localStorage.getItem('heist2.abspann')),null)
    await t.video(v=>{v.currentTime=29.5});await page.waitForFunction(()=>/Druckfehler/.test(document.querySelector('#film p').textContent));await t.picture('abspann')
    await t.video(v=>{v.currentTime=v.duration-.3});await page.waitForFunction(()=>localStorage.getItem('heist2.abspann')==='true');await t.gone()
    await t.menu();for(const id of ['r4','film3','r5','film4','film5','abspann'])assert(await page.$('dialog [data-id=see-'+id+']'),id);assert(await page.$('dialog [data-id=encore]'));await t.picture('alle-filme')
    // Seen again the film ends where it ends.
    await page.tap('dialog [data-id=see-film5]');await t.running();await t.video(v=>{v.currentTime=v.duration-.3});await t.gone();await t.menu();assert.deepEqual(t.errors,[])
  },
  async ending(){ // who had won the last mission before the last films were there gets them before the bonus, and a skip leads on
    const t=await open({store:{...upto(20),film1:true,r1:true,r2:true,film2:true,r3:true,dach2:true,r4:true,film3:true,r5:true,film4:true,zwei:true}}),{page}=t
    await page.tap('[data-id=missions]');await t.menu();await page.tap('dialog [data-id=encore]');await t.running();await page.waitForTimeout(500)
    await page.tap('#film button');await page.waitForFunction(()=>document.querySelector('#film').getAttribute('aria-label')==='Abspann');await t.running();await page.waitForTimeout(500)
    await page.tap('#film button');await t.gone();await page.waitForSelector('dialog[open] [data-id=zug-0]');await page.tap('dialog [data-id=missions]');await t.menu()
    for(const id of ['film5','abspann'])assert(await page.$('dialog [data-id=see-'+id+'].missed'),id)
    await page.tap('dialog [data-id=encore]');await page.waitForSelector('dialog[open] [data-id=zug-0]');assert(!await page.$('#film'),'only once');assert.deepEqual(t.errors,[])
  },
  async old(){ // who was further before the film existed gets it now, and keeps every mission
    const t=await open({store:{film:true,dach:true,won7:true}}),{page}=t
    await page.tap('[data-id=missions]');await t.menu();assert(!await page.isDisabled('dialog [data-id=mission-3]'));assert(!await page.$('dialog [data-id=see-film1]'))
    await page.tap('dialog [data-id=mission-7]');await t.running();await page.waitForTimeout(500);await page.tap('#film button');await t.gone();await t.card()
    // Skipped: marked in the list, though mission 6 was never won in this save. What was seen before the bookmark existed is not.
    await page.tap('[data-id=missions]');await t.menu();assert(await page.$('dialog [data-id=see-film1].missed'));assert.equal(await page.$$eval('dialog .missed',l=>l.length),1);await t.picture('film-lesezeichen');await page.tap('dialog [data-id=close]')
    await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);assert(!await page.$('#film'))
    assert.deepEqual(t.errors,[])
  },
  async card(){ // the save as a picture: after the films that follow missions 3, 6 and 11, also when they are skipped, once each
    for(const [n,id,width,height] of [[3,'dach',390,844],[6,'film1',844,390],[11,'film2',1180,820]]){
      const others=Object.fromEntries(['dach','film1','film2','r1','r2','suche','zwei'].filter(k=>k!==id).map(k=>[k,true]))
      const t=await open({width,height,store:{film:true,...Object.fromEntries(Array.from({length:n},(_,i)=>['won'+i,true])),...others}}),{page}=t
      const there=()=>page.$('dialog[open] .card'),given=()=>page.evaluate(()=>localStorage.getItem('heist2.karten'))
      assert.equal(await given(),null);await page.tap('[data-id=start]');await t.running();assert(!await there());await page.waitForTimeout(500)
      const {x,y}=await page.locator('#film button').boundingBox();await page.tap('#film button');await page.waitForSelector('dialog[open] .card')
      await page.touchscreen.tap(x+20,y+20);assert(await there(),'the second tap of a quick finger does not close it')
      await page.waitForFunction(()=>document.querySelector('.card img').naturalWidth===1800);await page.waitForTimeout(700);await t.picture('karte-'+id)
      assert(await page.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth}),'fits '+width)
      assert.equal(await given(),JSON.stringify([id]));await page.tap('.card [data-id=close]');await page.waitForFunction(()=>window.heist().briefing) // and on it goes
      // Even if the film comes again, the card does not.
      await page.evaluate(id=>localStorage.setItem('heist2.'+id,'false'),id);await t.enter();await page.tap('[data-id=start]');await t.running();await page.waitForTimeout(500);await page.tap('#film button')
      await page.waitForFunction(()=>window.heist().briefing);assert(!await there());assert.deepEqual(t.errors,[]);await page.context().close()
    }
  },
  async once(){
    const t=await open(),{page}=t
    await page.tap('[data-id=missions]');await t.menu();assert(!await page.$('#film'),'the list opens at once')
    assert(await page.isDisabled('dialog [data-id=mission-1]')&&!await page.isDisabled('dialog [data-id=mission-0]'),'missions open one after the other')
    assert(!await page.$('dialog [data-id=see-film1]'),'a later film is not announced')
    await t.enter()
    await page.tap('[data-id=start]');await t.running()
    assert(await t.video(v=>v.playsInline&&!v.muted),'inside the page and with sound')
    assert(!await page.$('dialog[open]'))
    // Subtitles come from the list in film.js.
    await t.video(v=>{v.currentTime=13.95})
    await page.waitForFunction(()=>/abgestürzt/.test(document.querySelector('#film p').textContent))
    await t.picture('film-quer')
    const b=await page.locator('#film button').boundingBox()
    assert(b.width>=44&&b.height>=44&&b.x+b.width<=1180&&b.y+b.height<=820,'button to skip')
    await page.tap('#film button');await page.waitForFunction(()=>window.heist().briefing);await t.gone();await t.picture('film-briefing')
    await t.enter();const before=t.asked()
    await page.tap('[data-id=start]');await page.waitForFunction(()=>window.heist().briefing);assert(!await page.$('#film'),'only once')
    await t.enter();await page.tap('[data-id=missions]');await t.menu();await t.picture('film-auswahl')
    assert.equal(t.asked(),before,'not even loaded')
    const intro=page.locator('dialog [data-id=see-film]')
    assert.match(await intro.getAttribute('aria-label'),/nachholen/)
    assert(await intro.evaluate(b=>b.classList.contains('missed')))
    // The button brings it back; it ends by itself in the list.
    await page.tap('dialog [data-id=see-film]');await t.running()
    await t.video(v=>{v.currentTime=v.duration-.3});await t.menu();await t.gone()
    assert(!await intro.evaluate(b=>b.classList.contains('missed')),'watched')
    await intro.tap();await t.running();await page.waitForTimeout(500)
    await page.tap('#film button');await t.menu();await t.gone()
    assert(!await intro.evaluate(b=>b.classList.contains('missed')),'skipping a replay')
    assert.deepEqual(t.errors,[])
  },
  async start(){ // the main button, a phone, no sound, keys
    const t=await open({store:{sound:false},width:390,height:844}),{page}=t
    await page.tap('[data-id=start]');await t.running()
    assert(await t.video(v=>v.muted),'follows the switch for the sound')
    await t.video(v=>{v.currentTime=29.6});await page.waitForTimeout(400);await t.picture('film-hoch')
    await page.waitForTimeout(200);await page.keyboard.press('Escape')
    await page.waitForFunction(()=>window.heist().briefing);await t.gone()
    await page.close()
    const u=await open();await u.page.tap('[data-id=start]');await u.running();await u.page.waitForTimeout(300)
    await u.page.keyboard.press(' ');await u.page.waitForFunction(()=>window.heist().briefing)
    assert.equal((await u.page.evaluate(()=>window.heist().tick)),0,'the key did not skip the briefing as well')
    await u.page.tap('[data-id=settings]');assert(await u.page.$('dialog [data-id=sound][title="Ton ausschalten"]'),'the sound is on again');await u.page.tap('dialog .close')
    assert.deepEqual([...t.errors,...u.errors],[])
  },
  async missing(){
    const t=await open({route:r=>r.fulfill({status:404,body:''})})
    await t.page.tap('[data-id=start]');await t.page.waitForFunction(()=>window.heist().briefing);await t.gone()
    await t.enter();await t.page.tap('[data-id=missions]');await t.menu()
    await t.page.tap('dialog [data-id=see-film]');await t.menu();await t.gone()
    assert.deepEqual(t.errors,[])
  },
  async stuck(){
    const t=await open({route:()=>{}})
    // Measured in the page, the machine that runs the tests may be slow.
    await t.page.evaluate(()=>new MutationObserver(()=>{
      const box=document.querySelector('#film')
      if(box)window.begun??=performance.now()
      if(box?.className==='over')window.took??=performance.now()-window.begun
    }).observe(document.body,{childList:true,subtree:true,attributes:true}))
    await t.page.tap('[data-id=start]')
    await t.page.waitForSelector('#film .loading',{timeout:2000}) // it says that it is being loaded
    await t.page.waitForFunction(()=>window.heist().briefing,null,{timeout:16000})
    const took=await t.page.evaluate(()=>window.took)
    assert(took>9500&&took<11500,'waits ten seconds, not '+took);await t.gone()
    assert.deepEqual(t.errors,[])
  },
  async broken(){ // the line fails in the middle: go on, but the story comes back next time
    const t=await open(),{page}=t,seen=()=>page.evaluate(()=>localStorage.getItem('heist2.film'))
    await page.tap('[data-id=start]');await t.running()
    await t.video(v=>{v.playbackRate=0}) // as good as no data
    await page.waitForFunction(()=>window.heist().briefing,null,{timeout:9000});await t.gone()
    assert.equal(await seen(),null)
    await t.enter();await page.tap('[data-id=start]');await t.running()
    await t.video(v=>{v.currentTime=29.5});await page.waitForFunction(()=>localStorage.getItem('heist2.film')==='true')
    assert.deepEqual(t.errors,[])
  },
  async link(){ // whoever comes for a level or a replay gets that
    const source=await open({store:{film:true}})
    const code=await source.page.evaluate(async()=>{
      const [{encode},{missions}]=await Promise.all([import('./share.js'),import('./engine.js')])
      return encode({level:missions[0]})
    })
    const t=await open({hash:'#'+code})
    assert.equal(t.asked(),0)
    await t.page.tap('[data-id=start]');await t.page.waitForFunction(()=>window.heist().mode==='play')
    assert(!await t.page.$('#film'))
    assert.deepEqual(t.errors,[])
  }
}
await Promise.all(Object.entries(tests).filter(([n])=>!only||n===only).map(async([name,f])=>{await f();console.log(name+' ok')}))
over=true;await browser.close()
