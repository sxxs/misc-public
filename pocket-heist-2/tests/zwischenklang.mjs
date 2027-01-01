// Run with the static game server, e.g. node tests/zwischenklang.mjs http://localhost:8231/
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const require=createRequire(import.meta.url)
const {chromium}=(()=>{try{return require('playwright')}catch{return createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')}})()
const url=process.argv[2]||'http://localhost:8231/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-webgl','--autoplay-policy=no-user-gesture-required']})
try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/probe',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Probe</title>'}))
  await page.goto(url+'probe')
  const result=await page.evaluate(async()=>{
    const audio=await import('./audio.js'),scene=await import('./interlude.js')
    ;(await import('./laden.js')).begin() // app.js does it once the first screen is there
    const started=[],stopped=new Set(),proto=AudioBufferSourceNode.prototype
    const start=proto.start,stop=proto.stop
    proto.start=function(...args){started.push(this);return start.apply(this,args)}
    proto.stop=function(...args){stopped.add(this);return stop.apply(this,args)}
    const keys=['suchlicht','zaehler','leer','schalter','standby','blende','streu','versiegen','sinken','sieg','dreh1','taste']
    const names=new Map()
    await audio.load()
    audio.prepareInsert(keys)
    for(let i=0;i<60&&names.size<keys.length;i++){
      for(const key of keys){
        const n=started.length
        audio.sound(key,{volume:.025})
        if(started.length>n)names.set(started.at(-1).buffer,key)
      }
      if(names.size<keys.length)await new Promise(r=>setTimeout(r,50))
    }
    const select=from=>started.slice(from).map(s=>names.get(s.buffer)).filter(Boolean)
    const runs={}
    for(const n of [1,2,4,7,9,19]){
      const view={},from=started.length
      let done=false
      const m=scene.moment(n,view,{begun(){},done(){done=true}})
      for(let j=0;j<600&&!done;j++){
        if(view.search){
          view.search.cores=[1,2,3]
          view.search.found=[1.6,2.3,3.35].filter(t=>t<=view.search.t).length
        }
        m.step(.025)
        if(n===19||[...document.images].some(img=>!img.complete))await new Promise(r=>setTimeout(r,20))
      }
      if(!done)throw Error('unfinished '+n)
      runs[n]=select(from)
    }
    const bank=audio.insertSounds(),from=started.length
    bank.play('streu',.3)
    const paper=started.at(-1)
    bank.stop();bank.stop();bank.play('leer',.3)
    audio.enable(false)
    const muted=audio.insertSounds()
    muted.play('zaehler',.5);muted.stop()
    return {runs,ready:names.size===keys.length,skip:stopped.has(paper),after:select(from)}
  })
  assert.ok(result.ready)
  assert.deepEqual(result.runs,{
    1:['standby','versiegen','leer'],
    2:['suchlicht','suchlicht','suchlicht','schalter'],
    4:['streu','sieg','versiegen','leer'],
    7:[...Array(8).fill('zaehler'),'leer'],
    9:['standby','blende','standby','standby'],
    19:['standby','sinken','blende','dreh1']
  })
  assert.ok(result.skip)
  assert.deepEqual(result.after,['streu'])
  assert.deepEqual(errors,[])
  console.log('Six inserts, skip, mute and periscope playback OK')
}finally{await browser.close()}
