import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    for(const k of ['film','dach','film1','r1'])localStorage.setItem('heist2.'+k,'true')
    localStorage.setItem('heist2.sound','false')
  })
  async function phone(){
    await page.goto(process.argv[2]+'?test')
    await page.tap('[data-id=start]');await page.tap('[data-id="dial-#"]')
  }
  await phone()
  assert(!/Archiv/.test(await page.textContent('[data-id=dial-6]')))
  await page.keyboard.press('6')
  await page.waitForFunction(()=>window.heist().text.includes('keine Funktion'))
  await page.evaluate(()=>{for(let i=0;i<8;i++)localStorage.setItem('heist2.won'+i,'true')})
  await phone()
  await page.tap('[data-id=dial-6]')
  await page.waitForFunction(()=>window.heist().text.includes('Vier Wachen'))
  assert.match(await page.textContent('.vera .overline'),/Mission 08/)
  if(process.argv[3])await page.screenshot({path:process.argv[3]+'/archiv.png'})
  await page.waitForFunction(()=>window.heist().text.includes('Dieb'))
  assert.equal(await page.evaluate(()=>window.heist().tick),0)
  await page.keyboard.press('6')
  await page.waitForFunction(()=>window.heist().text.includes('Vier Wachen'))
  await page.tap('[data-id=dial-1]')
  await page.waitForFunction(()=>document.querySelector('.vera .overline').textContent==='Vera · Funk')
  await page.tap('[data-id=skip]')
  await page.waitForFunction(()=>window.heist().tick>0)
  // A missed sweep is recoverable even if the player left via the map.
  await page.evaluate(()=>localStorage.removeItem('heist2.won7'))
  await phone()
  await page.keyboard.press('6')
  await page.waitForFunction(()=>window.heist().text.includes('Dieb'))
  assert.match(await page.textContent('.vera .overline'),/Ortung nach 07/)
  assert.equal(await page.evaluate(()=>window.heist().tick),0)
  assert.deepEqual(errors,[])
  console.log('archive ok')
}finally{await browser.close()}
