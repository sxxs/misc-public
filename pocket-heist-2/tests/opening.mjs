// Repeatable phone snapshots. Skip the intro film, sample the briefing, then
// use the actual touch target of the nearest core. Never write to a real save.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>localStorage.setItem('heist2.film','true'))
  await page.goto((process.argv[2]||'http://localhost:8123/pocket-heist-2/')+'?test')
  async function snapshot(stage){
    const data=await page.evaluate(()=>{
      const buttons=[...document.querySelectorAll('button:enabled')].filter(b=>{
        const r=b.getBoundingClientRect()
        return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      })
      const words=document.body.innerText.trim().split(/\s+/).filter(Boolean)
      return {tick:window.heist().tick,words:words.length,controls:buttons.length,
        ids:buttons.map(b=>b.dataset.id||b.title)}
    })
    console.log(stage,JSON.stringify(data))
  }
  await page.waitForFunction(()=>window.heist)
  await snapshot('Vorschau')
  await page.tap('[data-id=start]')
  await page.waitForFunction(()=>window.heist().text)
  await snapshot('Funk')
  await page.tap('[data-id=skip]')
  await page.waitForFunction(()=>window.heist().tick>=90)
  await snapshot('Flug')
  const [x,y]=await page.evaluate(()=>{
    const g=window.heist.game(),d=o=>Math.hypot(o.x-g.player.x,o.y-g.player.y)
    const core=g.objects.filter(o=>o.t==='*').sort((a,b)=>d(a)-d(b))[0]
    return window.heist().where(core.x,core.y)
  })
  await page.touchscreen.tap(x,y)
  await page.waitForFunction(()=>window.heist().taken||window.heist().result)
  await snapshot('Erster Versuch')
  assert.deepEqual(errors,[])
  assert.equal(await page.evaluate(()=>window.heist().taken),1)
}finally{await browser.close()}
