// Real Web Audio decoder and game mixer. Usage: node tests/audio.mjs http://localhost:8231/
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readdirSync} from 'node:fs'
import {execSync} from 'node:child_process'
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
    localStorage.setItem('heist2.film','true')
    window.starts=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      window.starts.push({source:this,when:args[0]})
      return start.apply(this,args)
    }
  })
  await page.goto(url+'?test')
  await page.waitForFunction(()=>window.heist)
  await page.click('[data-id=start]')
  await page.click('[data-id=skip]')
  await page.waitForFunction(()=>window.heist().tick>0)
  const files=readdirSync(new URL('../klang/sfx/',import.meta.url)).filter(s=>s.endsWith('.mp3')).map(s=>s.slice(0,-4))
  const result=await page.evaluate(async keys=>{
    const audio=await import('./audio.js')
    await audio.load()
    audio.loadMore()
    const missing=new Set(keys)
    for(let i=0;missing.size&&i<60;i++){
      for(const k of missing){
        const n=starts.length
        audio.sound(k,{volume:.025})
        if(starts.length>n)missing.delete(k)
      }
      if(missing.size)await new Promise(r=>setTimeout(r,100))
    }
    const stems=starts.filter(({source:s})=>s.loop&&s.buffer.duration>60)
    audio.machines(true,.6,[{volume:.6,pan:-.3}],[{volume:1,pan:.5}])
    audio.rattle(true,.4,.5)
    audio.rattle(false,.4,.5)
    audio.draught(.4,.1)
    audio.music('play',1)
    const loops=starts.map(e=>e.source).filter(s=>s.loop)
    return {missing:[...missing],stems:stems.map(({source:s,when})=>[s.buffer.length,when]),loops:loops.length,
      bad:loops.filter(s=>s.loopStart!==.1||Math.abs(s.loopEnd+.1-s.buffer.duration)>.00001).length}
  },files)
  assert.deepEqual(result.missing,[])
  assert.equal(result.stems.length,3)
  assert.equal(new Set(result.stems.map(s=>s.join())).size,1)
  assert.ok(result.loops>=16,JSON.stringify(result))
  assert.equal(result.bad,0)
  // A locked title screen must start the relay exactly once, even with an asynchronous resume.
  const wake=await page.evaluate(async()=>{
    const audio=await import('./audio.js')
    await audio.firstPiece()
    audio.sound('wecken',{volume:.025})
    const relay=starts.at(-1).source.buffer
    const ctx=starts.at(-1).source.context
    await ctx.suspend()
    const n=starts.length
    audio.unlock(true)
    await ctx.resume()
    const result=starts.slice(n).filter(({source:s})=>s.buffer===relay)
    return result.length
  })
  assert.equal(wake,1)
  assert.deepEqual(errors,[])
  console.log(files.length+' effects, '+result.loops+' loop sources, three synchronous stems')
}finally{await browser.close()}
