// Take the quickest route through the debrief. Films already seen still own their slots.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
try{
  const scans={1:/Drei Kerne reichen/,2:/Sie sind weg/,4:/Morgen/,5:/Kasten/,7:/Dieb/,9:/schnarchen/}
  for(let n=1;n<=10;n++){
    const page=await browser.newPage({viewport:n%2?{width:390,height:844}:{width:844,height:390},hasTouch:true,isMobile:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(n=>{
      for(const k of ['film','dach','film1','r1','r2','film2'])localStorage.setItem('heist2.'+k,'true')
      for(let i=0;i<n-1;i++)localStorage.setItem('heist2.won'+i,'true')
      localStorage.setItem('heist2.sound',JSON.stringify(n===1))
    },n)
    await page.goto(process.argv[2]+'?test')
    await page.tap('[data-id=start]');await page.tap('[data-id=skip]')
    await page.waitForFunction(()=>window.heist().tick>0)
    await page.evaluate(()=>window.heist.win())
    await page.waitForSelector('#glory h2')
    assert.equal(await page.textContent('#glory h2'),[1,3].includes(n)?'VOLLER ERFOLG':'BRAVO')
    assert.equal(await page.locator('#glory p').count(),0)
    await page.waitForSelector('dialog[open] [data-id=mission-'+n+']')
    assert.doesNotMatch(await page.textContent('.said'),/Sie sind weg|Dieb|Kasten|schnarchen|Morgen hole/)
    if(n===1)assert.match(await page.textContent('.said'),/Aufzeichnung begann heute/)
    if(n===2)assert.match(await page.textContent('.said'),/Dafür dauert er länger/)
    await page.tap('dialog [data-id=mission-'+n+']')
    assert.equal(await page.evaluate(()=>window.heist().mode),'preview')
    if(scans[n]){
      assert.match(await page.textContent('.locator p'),scans[n])
      assert(await page.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollHeight<=d.clientHeight+1}))
      if(n===1)await page.waitForFunction(()=>window.heist().voice>.02)
      if(process.argv[3]&&n<=2){
        await page.waitForTimeout(750)
        await page.screenshot({path:process.argv[3]+'/ortung'+n+'.png'})
      }
      if(n===2)await page.keyboard.press('Escape')
      if(n>2)await page.tap('.locator button')
      await page.waitForSelector('dialog[open]',{state:'hidden',timeout:8500})
      assert.equal(await page.evaluate(()=>window.heist().tick),0)
    }
    assert.equal(await page.locator('dialog[open]').count(),0)
    assert.deepEqual(errors,[])
    console.log('transition ok',n)
    await page.close()
  }
}finally{await browser.close()}
