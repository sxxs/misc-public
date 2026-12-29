// A fast reader can leave at once. A muted player can follow Vera during the win.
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
    for(const k of ['film','won0','won1','dach'])localStorage.setItem('heist2.'+k,'true')
    localStorage.setItem('heist2.sound','false')
  })
  await page.goto(process.argv[2]+'?test')
  await page.tap('[data-id=start]');await page.tap('[data-id=skip]')
  await page.waitForFunction(()=>window.heist().tick>0)
  await page.evaluate(()=>window.heist.win())
  await page.waitForSelector('#glory p:not(:empty)')
  assert.match(await page.textContent('#glory p'),/Viel Jubel/)
  await page.waitForFunction(()=>document.querySelector('#glory p')?.textContent.includes('weg'))
  if(process.argv[3])await page.screenshot({path:process.argv[3]+'/jubel.png'})
  await page.waitForSelector('dialog[open] [data-id=mission-3]')
  assert.match(await page.textContent('.said .clue'),/Sie sind weg/)
  await page.tap('dialog [data-id=mission-3]')
  await page.waitForFunction(()=>window.heist().mode==='preview')
  assert.equal(await page.locator('#glory p').count(),0)
  assert.deepEqual(errors,[])
  console.log('remarks ok')
}finally{await browser.close()}
