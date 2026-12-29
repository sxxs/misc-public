// Look at the rendered glass, independently of the caption and audio clocks.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execSync} from 'node:child_process'
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x')('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  await page.goto(process.argv[2]+'?test')
  for(const reduced of [false,true]){
    await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
    const counts=await page.evaluate(async()=>{
      const {scope}=await import('./scope.js'),{missions,harder,create}=await import('./engine.js')
      const canvas=document.createElement('canvas')
      canvas.width=960;canvas.height=500
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      // Count distinct yellow centres, including two and three on carriers.
      function spots(){
        const rgba=ctx.getImageData(0,0,960,500).data
        const lit=new Uint8Array(960*500)
        for(let i=0;i<lit.length;i++)lit[i]=rgba[4*i]>218&&rgba[4*i+1]>175
        let n=0
        for(let i=0;i<lit.length;i++)if(lit[i]){
          n++
          const todo=[i]
          while(todo.length){
            const j=todo.pop()
            if(!lit[j])continue
            lit[j]=0;todo.push(j-1,j+1,j-960,j+960)
          }
        }
        return n
      }
      return [1,2,4,5,7,9].flatMap(i=>[missions[i],harder[i]].filter(Boolean).map(level=>{
        const game=create(level),draw=scope(canvas,game)
        draw(0);const first=spots()
        draw(1)
        return [game.total,first,spots()]
      }))
    })
    assert.deepEqual(counts,[3,4,5,4,4,3,7].map(n=>[n,reduced?n:0,n]))
  }
  console.log('scope ok')
}finally{await browser.close()}
