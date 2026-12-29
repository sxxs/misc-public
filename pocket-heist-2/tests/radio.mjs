// Stage the approach, then trigger the actual socket and sleeping-guard events.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
try{
  for(const n of [8,9]){
    const page=await browser.newPage({viewport:n===8?{width:390,height:844}:{width:844,height:390},hasTouch:true,isMobile:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(n=>{
      for(const k of ['film','dach','film1','r1'])localStorage.setItem('heist2.'+k,'true')
      for(let i=0;i<n-1;i++)localStorage.setItem('heist2.won'+i,'true')
      localStorage.setItem('heist2.sound',JSON.stringify(n===9))
    },n)
    const start=async()=>{
      await page.goto(process.argv[2]+'?test')
      await page.tap('[data-id=start]');await page.tap('[data-id=skip]')
      await page.waitForFunction(()=>window.heist().tick>0)
    }
    const pull=async()=>{
      await page.evaluate(()=>{
        const g=window.heist.game()
        g.guards=[];g.plugged.add(8*32+3)
        Object.assign(g.player,{x:3,y:8})
        for(const o of g.objects)if(o.t==='*')g.taken.add(o.y*32+o.x)
      })
      await page.tap('[data-id=use]')
    }
    await start()
    if(n===8)await pull()
    else await page.evaluate(()=>{
      const g=window.heist.game()
      g.guards=g.guards.filter(b=>b.back)
      // Let the stationary scanner see an empty corridor immediately before the drain.
      const [a,b]=g.guards
      a.asleep=g.tick;a.from=0
      b.d=0;g.tick=333
      Object.assign(g.player,{x:b.x-1,y:b.y})
    })
    await page.waitForSelector('dialog.transmission[open]')
    const tick=await page.evaluate(()=>window.heist().tick)
    assert.match(await page.textContent('.transmission p'),n===8?/Dieb/:/schnarchen/)
    await page.waitForTimeout(380)
    assert.equal(await page.evaluate(()=>window.heist().tick),tick)
    if(process.argv[3])await page.screenshot({path:process.argv[3]+'/funk-m'+n+'.png'})
    if(n===8)await page.tap('.transmission button')
    else await page.waitForSelector('dialog.transmission',{state:'hidden',timeout:12000})
    await page.waitForFunction(t=>window.heist().tick>t,tick)
    if(n===8){
      await start();await pull()
      await page.waitForFunction(()=>window.heist.game().keys===1)
      assert(!await page.$('.transmission'))
    }
    assert.deepEqual(errors,[])
    console.log('radio ok',n)
    await page.close()
  }
}finally{await browser.close()}
