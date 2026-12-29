// Stage the approach. Wake and switch with the regular controls.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
try{
  for(const sound of [false,true]){
    const page=await browser.newPage({viewport:sound?{width:844,height:390}:{width:390,height:844},hasTouch:true,isMobile:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(sound=>{
      for(const k of ['film','dach','film1','r1','r2'])localStorage.setItem('heist2.'+k,'true')
      for(let i=0;i<10;i++)localStorage.setItem('heist2.won'+i,'true')
      localStorage.setItem('heist2.sound',JSON.stringify(sound))
    },sound)
    async function rescue(){
      await page.goto(process.argv[2]+'?test')
      await page.tap('[data-id=start]');await page.tap('[data-id=skip]')
      await page.waitForFunction(()=>window.heist().tick>0)
      await page.evaluate(()=>{
        const g=window.heist.game()
        g.guards=[];Object.assign(g.player,{x:10,y:8});g.path=[]
        for(let i=0;i<5;i++)g.taken.add(3000+i)
      })
      await page.waitForTimeout(1200)
      await page.touchscreen.tap(...await page.evaluate(()=>window.heist().where(11,8)))
      await page.waitForSelector('[data-id=swap]:visible')
      await page.waitForFunction(()=>{const g=window.heist.game();return g.tick-g.awake>185})
      assert(!await page.$('.transmission'))
      await page.tap('[data-id=swap]')
    }
    await rescue()
    await page.waitForSelector('dialog.transmission[open]')
    const tick=await page.evaluate(()=>window.heist().tick)
    assert.match(await page.textContent('.transmission p'),/Zwei Drohnen/)
    if(sound)await page.waitForFunction(()=>window.heist().voice>.02)
    await page.waitForTimeout(380)
    assert.equal(await page.evaluate(()=>window.heist().tick),tick)
    if(process.argv[3])await page.screenshot({path:process.argv[3]+'/wechsel-'+sound+'.png'})
    if(!sound)await page.tap('.transmission button')
    await page.waitForFunction(t=>window.heist().tick>t,tick)
    if(!sound){
      await rescue()
      await page.waitForFunction(()=>window.heist.game().player.second&&window.heist.game().tick-window.heist.game().awake>220)
      assert(!await page.$('.transmission'))
    }
    assert.deepEqual(errors,[])
    console.log('radio ok',sound)
    await page.close()
  }
}finally{await browser.close()}
