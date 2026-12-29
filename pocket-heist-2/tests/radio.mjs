// node tests/radio.mjs <URL> [screenshot folder]
import texts from '../briefings.js'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const [url,folder]=process.argv.slice(2)
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1180,height:820},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    localStorage.setItem('heist2.film','true')
    localStorage.setItem('heist2.sound','false')
  })
  const picture=tag=>folder&&page.screenshot({path:folder+'/'+tag+'.png'})
  const sizes=[[1180,820],[390,844],[844,390],[568,320],[320,568],[768,600],[640,590],[640,360],[667,375],[930,570],[1024,768]]
  await page.goto(url+'?test&vera=0b')
  await page.tap('[data-id=start]')
  await page.waitForFunction(()=>window.heist().text?.includes('Vera an'))
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(540)
  await picture('funk')
  const normal=await page.locator('.vera').evaluate(el=>el.outerHTML)
  const long=texts.find(b=>b.id==='10a').lines[0].text
  const phone=texts.filter(b=>b.id.startsWith('t')).flatMap(b=>b.lines).sort((a,b)=>b.text.length-a.text.length)[0].text
  assert.equal(await page.locator('.vera .overline').count(),0)
  assert.equal(await page.locator('.vera p[aria-live=polite]').count(),1)
  await page.waitForSelector('.vera.scene')
  await page.waitForTimeout(460)
  await picture('fliege')
  if(folder){
    await page.setViewportSize({width:390,height:844})
    await page.waitForTimeout(450)
    await picture('mobil')
  }
  await page.tap('[data-id="dial-#"]')
  await page.waitForFunction(()=>window.heist().text?.includes('Ausführliche'))
  assert.equal(await page.locator('.keys button').count(),12)
  await page.keyboard.press('1')
  await page.waitForFunction(()=>window.heist().text?.includes('Wachen'))
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(140)
    if([390,844,568].includes(width))await picture('telefon-'+width)
    // Exercise the real controls with the long opening of 11, a sight gag and a phone call.
    const problems=await page.evaluate(({normal,long,phone})=>{
      const vera=document.querySelector('.vera'),keys=document.querySelector('.keys')
      const list=[]
      for(const mode of ['brief','scene','phone']){
        const call=mode==='phone'
        vera.insertAdjacentHTML('beforebegin',call?vera.outerHTML:normal)
        const copy=vera.previousElementSibling
        copy.classList.toggle('scene',mode==='scene')
        copy.querySelector('.monitor').style.transition='none'
        copy.querySelector('p').textContent=call?phone:long
        // What happens in her picture has to be seen: a fly is no speck.
        const wide=copy.querySelector('canvas').getBoundingClientRect().width
        if(mode==='scene'&&wide<180)list.push('scene only '+Math.round(wide)+' wide')
        const boxes=[...copy.querySelectorAll('.monitor,p,button'),...(call?[keys]:[]),document.querySelector('header')]
        for(const [i,el] of boxes.entries()){
          const a=el.getBoundingClientRect()
          if(a.left<0||a.right>innerWidth+1||a.top<0||a.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+1)list.push(mode+' clipped '+el.tagName)
          for(const other of boxes.slice(i+1)){
            const b=other.getBoundingClientRect()
            if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)list.push(mode+' '+el.className+' over '+other.className)
          }
        }
        copy.remove()
      }
      return list
    },{normal,long,phone})
    console.log(width,height,problems)
    errors.push(...problems)
  }
  await page.tap('[data-id="dial-3"]')
  await page.waitForFunction(()=>window.heist().text?.includes('Blaue Tore'))
  assert.equal(await page.evaluate(()=>window.heist().tick),0)
  await page.tap('[data-id=skip]')
  await page.waitForFunction(()=>window.heist().tick>0)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
