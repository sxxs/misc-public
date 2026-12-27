import assert from 'node:assert/strict'
import {action,create,step,missions,validate,route,ray,trap} from '../engine.js'
import {Editor} from '../editor.js'
import {encode,decode} from '../share.js'
import {createRequire} from 'node:module'
globalThis.LZString=createRequire(import.meta.url)('../lib/lz-string.min.js')

const paths=[
  [[1,4],[6,1],[8,8],[10,2]],
  [[6,10],[4,3],[3,1],[13,8],[13,2],[14,0]],
  [[6,11],[9,8],[3,2],[6,0],[12,1],[16,10],[15,6],[16,3]]
]
function testMission(level,i){
  assert.equal(validate(level),undefined)
  assert.deepEqual(decode(encode({level})),{level})
  const g=create(level)
  for(const [x,y] of paths[i]){
    const path=route(g,x,y)
    assert(path,level.name+' cannot reach '+[x,y])
    for(const q of path){
      if(level.rows[q.y][q.x]==='T'){
        while(trap(g,q)<88||trap(g,q)>180){
          step(g)
          assert(!g.result)
        }
      }
      action(g,q.x,q.y)
      while(g.path.length&&!g.result){
        if(g.pinPrompt)action(g,'pin',level.pin)
        if(!g.cool&&g.alarm>5)action(g,'cloak')
        step(g)
        assert(g.tick<10000)
      }
    }
    if(g.result)break
  }
  console.log(level.name,g.tick,g.result,g.player,g.taken.size)
  assert.equal(g.result,'win')
  const payload={level,moves:g.log,ticks:g.tick}
  const parsed=decode('https://example.test/#'+encode(payload))
  assert.deepEqual(parsed,payload)
  const replay=create(parsed.level)
  let index=0
  while(replay.tick<g.tick){
    while(parsed.moves[index]?.[0]===replay.tick){
      const [,x,y]=parsed.moves[index++]
      action(replay,x,y)
    }
    assert(!replay.pinPrompt&&!replay.result)
    step(replay)
  }
  assert.deepEqual(replay,g)
}
missions.forEach(testMission)
const e=new Editor(missions[0])
e.configure(7,7,'123',true)
const orig=structuredClone(e.level)
e.paint({x:1,y:5},true)
assert(validate(e.level))
e.undo(true)
assert.deepEqual(e.level,orig)
assert.equal(validate(e.level),undefined)
e.undo(false)
assert(validate(e.level))
const scanner=create({rows:['4.#S']})
assert.equal(ray(scanner,scanner.guards[0],0),1.5)
assert.equal(route(scanner,0,0),null)
const exposed=create({rows:['4S']})
for(let i=0;i<200;i++)step(exposed)
assert.equal(exposed.result,'caught')
