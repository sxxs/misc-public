import assert from 'node:assert/strict'
import {action,create,step,missions,validate,route,ray,trap} from '../engine.js'
import {solve} from './solve.mjs'
import {Editor} from '../editor.js'
import {headings} from '../input.js'
import briefings from '../briefings.js'
import {existsSync} from 'node:fs'
import {encode,decode} from '../share.js'
import {createRequire} from 'node:module'
globalThis.LZString=createRequire(import.meta.url)('../lib/lz-string.min.js')

const paths=[
  [[1,4],[6,1],[8,8],[10,2]],
  [[6,10],[4,3],[3,1],[13,8],[13,2],[14,0]],
  [[6,11],[9,8],[3,2],[6,0],[12,1],[16,10],[15,6],[16,3]],
  [[2,13],[3,1],[8,7],[13,1],[9,14]],
  [[18,10],[17,3],[15,2],[4,2],[1,12],[6,14],[9,6],[10,10],[15,9]],
  [[8,11],[12,7],[13,2],[8,2],[4,0],[9,7],[12,13]],
  [[7,7],[1,6,1],[2,1],[1,6,1],[11,6,1],[9,0],[15,1],[14,2],[14,7]],
  [[16,9],[3,8,1],[4,3],[6,2],[6,1],[3,8,1],[15,11]]
]
function testMission(level,i){
  assert.equal(validate(level),undefined)
  assert.deepEqual(decode(encode({level})),{level})
  const g=create(level)
  // Hard, but fair: every mission can be done without the cloak, 0.4 seconds away from every cone.
  const free={...create(level),open:true,unlocked:true};for(const o of free.objects)if(o.t==='F')free.plugged.add(o.y*32+o.x)
  for(const [x,y] of paths[i])assert(route(free,x,y),level.name+' cannot reach '+[x,y])
  const way=solve(level,paths[i])
  assert(way,level.name+' needs the cloak')
  for(const [t,x,y] of way){
    while(g.tick<t&&!g.result)step(g)
    action(g,x,y);step(g)
    if(g.pinPrompt)action(g,'pin',level.pin)
  }
  while(g.path.length&&!g.result)step(g)
  assert.equal(g.charge,level.cloak===false?0:1)
  console.log(level.name,g.tick,g.result,g.player,g.taken.size)
  assert.equal(g.result,'win')
  const payload={level,moves:g.log,ticks:g.tick,rules:g.rules}
  const parsed=decode('https://example.test/#'+encode(payload))
  assert.deepEqual(parsed,payload)
  const replay=create(parsed.level,parsed.rules)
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
{ // One charge, refilled by a core only. In old replays it comes back by itself.
  const rows=['S..*..E'],g=create({rows}),wait=n=>{for(let i=0;i<n;i++)step(g)}
  action(g,'cloak');assert.equal(g.cloak,144);wait(900);action(g,'cloak');assert.equal(g.cloak,0)
  action(g,3,0);wait(60);action(g,'cloak');assert.equal(g.cloak,144)
  const o=create({rows},2);action(o,'cloak');for(let i=0;i<900;i++)step(o);action(o,'cloak');assert.equal(o.cloak,144)
}
// Replays from before 2.1 keep their old way finding, new ones walk around live wires.
const wire=create({rows:['S.T.*E','......']}),old=create({rows:['S.T.*E','......']},1)
assert(route(old,4,0).some(p=>p.x===2&&p.y===0))
assert(!route(wire,4,0).some(p=>p.x===2&&p.y===0))
assert.equal(decode(encode({level:missions[0],moves:[[1,1,8]],ticks:9})).rules,1)
assert.throws(()=>decode(encode({level:missions[0],moves:[],ticks:9,rules:99})))
// The briefings: three each, they look at things that exist, and their numbers are right.
const words=['','','zwei','drei','vier','fünf']
for(const [i,m] of [...missions,null].entries()){
  const set=briefings.filter(b=>b.id[0]===(m?String(i):'x'))
  assert.equal(set.length,3)
  for(const b of set){
    assert(existsSync(new URL('../klang/stimme/'+b.id+'.mp3',import.meta.url)),b.id)
    b.lines.forEach((l,k)=>{
      assert(l.at>=0&&(!k||l.at>b.lines[k-1].at)&&b.time>l.at,b.id+' has no times')
      if(!m)return assert('S*E'.includes(l.see))
      const s=m.rows.join('')
      const [what,which]=l.see
      assert(what==='W'?/[0-7]/.test(s):s.split(what).length-1>(which??0),b.id+' '+l.see)
      const said=/(zwei|drei|vier|fünf) (Datenkern|Kern|Wach|Schalter|Tore)/i.exec(l.text)
      if(said){
        const n=said[2]==='Wach'?s.match(/[0-7]/g).length:s.split({Schalter:'A',Tore:'D'}[said[2]]||'*').length-1
        assert.equal(words[n],said[1].toLowerCase(),b.id+': '+l.text)
      }
    })
  }
}
for(const id of ['s0','s1','s2','s3','s4','s5','s6'])assert(briefings.some(b=>b.id===id&&b.time)&&existsSync(new URL('../klang/stimme/'+id+'.mp3',import.meta.url)),id)
for(let i=0;i<10;i++){ // the telephone: every key has an answer, and in every topic the useful part comes first
  const b=briefings.find(b=>b.id==='t'+i)
  assert(b?.time&&existsSync(new URL('../klang/stimme/t'+i+'.mp3',import.meta.url)),'t'+i)
  if(i>0&&i<5)assert(b.lines.findIndex(l=>l.text.startsWith('Nun zu den Grundlagen'))>0,b.id)
}
{ // The lure in the second mission is worth it: whoever used it walks past the guard, whatever it was doing.
  for(let phase=0;phase<600;phase+=7){
    const g=create(missions[1]),go=(x,y)=>{action(g,x,y);step(g);while(g.path.length&&!g.result)step(g)}
    Object.assign(g.player,{x:13,y:8});g.open=true;g.tick=phase
    for(const o of g.objects)if(o.t==='A')g.switches.add(o.y*32+o.x)
    go(12,9);for(let i=0;i<40;i++)step(g)
    go(13,5);go(12,4);assert(!g.result,'seen in spite of the lure, start '+phase)
  }
}
{ // The fourth mission: straight to the core in the court never works. After the lure it does from the side, not straight on.
  // And the cores can be fetched in any order: whichever comes first, there is a way without the cloak.
  const m=missions[3],from=(p,phase,...way)=>{
    const g=create(m);Object.assign(g.player,{x:p[0],y:p[1]});g.tick=phase
    for(const [x,y] of way){action(g,x,y);step(g);while(g.path.length&&!g.result)step(g)}
    return !g.result
  }
  for(let phase=0;phase<1680;phase+=29){
    assert(from([7,13],phase,[9,12]),'way to the lure, start '+phase)
    assert(!from([7,13],phase,[8,7],[7,13]),'straight, start '+phase)
    assert(!from([8,12],phase,[9,12],[8,7]),'straight from the lure, start '+phase)
    assert(from([8,12],phase,[9,12],[12,8],[8,7],[12,8]),'lure and side, start '+phase)
  }
  const cores=[[3,1],[13,1],[8,7],[2,13]]
  for(const first of cores)assert(solve(m,[first,...cores.filter(c=>c!==first),[9,14]]),'first '+first)
}
// Flights without waiting, started at many moments: how many of a hundred arrive.
function arrive(m,open,...way){
  let ok=0
  for(let i=0;i<334;i++){
    const g=create(m);g.tick=1000+i*3;[g.player.x,g.player.y]=way[0]
    if(open){g.open=true;for(const o of g.objects)if(o.t==='A')g.switches.add(o.y*32+o.x)}
    for(const [x,y] of way.slice(1)){action(g,x,y);step(g);while(g.path.length&&!g.result)step(g)}
    if(!g.result||g.result==='win')ok++
  }
  return ok/3.34
}
const about=(v,a,b,what)=>assert(v>=a&&v<=b,what+' '+v.toFixed())
{ // The fifth mission: behind the wave every second start works, against it none. A tap never leads back over the long bridge.
  const m=missions[4],wires=(open,a,b)=>{const g=create(m);g.open=open;[g.player.x,g.player.y]=a;return route(g,...b).filter(p=>m.rows[p.y][p.x]==='T').length}
  about(arrive(m,false,[14,2],[4,2]),38,57,'with the wave')
  assert.equal(arrive(m,false,[4,2],[14,2]),0)
  about(arrive(m,false,[17,7],[17,3]),33,52,'first bridge')
  assert.equal(wires(false,[14,2],[4,2]),9)
  for(const p of [[4,2],[1,12],[9,6]])assert.equal(wires(true,p,[15,9]),2)
}
{ // The sixth: safe outside while the gates are closed, watched as soon as they are open, never hopeless.
  const m=missions[5]
  for(const [a,b] of [[[2,7],[8,2]],[[8,2],[12,7]],[[12,7],[8,11]],[[8,11],[13,2]],[[13,2],[4,0]]])assert.equal(arrive(m,false,a,b),100)
  assert.equal(route(create(m),9,7),null)
  for(const way of [[[4,0],[9,7]],[[13,2],[9,7]],[[9,7],[12,13]],[[13,2],[12,7],[13,2]],[[12,13],[8,11],[12,13]],[[4,0],[8,2],[4,0]]])about(arrive(m,true,...way),18,65,way.join(' > '))
  assert.equal(arrive(m,true,[9,8],[9,7],[9,8]),100)
  assert(solve(m,[[4,0],[13,2],[8,2],[12,7],[8,11],[9,7],[12,13]]),'too early must not mean lost')
}
// The stick: diagonals of the picture are the axes of the grid.
assert.deepEqual([headings(60,30)[0],headings(-60,30)[0],headings(-60,-30)[0],headings(60,-30)[0]],[0,1,2,3])
const e=new Editor(missions[0])
assert.equal(e.tool,'pan');e.tool='#'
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

// Moving, turning and deleting things in the editor.
const f=new Editor({name:'x',rows:['S0*E','....']})
f.marked={x:1,y:0};f.turn();assert.equal(f.level.rows[0],'S1*E')
f.shift({x:1,y:0},{x:1,y:1});assert.deepEqual(f.level.rows,['S.*E','.1..'])
f.remove();assert.deepEqual(f.level.rows,['S.*E','....'])
f.shift({x:0,y:0},{x:3,y:0});assert.equal(f.level.rows[0],'E.*S')
f.undo(true);f.undo(true);f.undo(true);f.undo(true);assert.equal(f.level.rows[0],'S0*E')
{ // The seventh: the key core changes sides, nobody gets stuck, straight at the guarded cores never works.
  const m=missions[6],go=(g,...way)=>{for(const w of way){action(g,...w);step(g);while(g.path.length&&!g.result)step(g)}return g}
  const g=go(create(m),[7,7],['use',6*32+1]);assert.deepEqual([g.keys,g.plugged.size],[0,1])
  assert(route(g,2,1)&&!route(g,9,0),'the left socket opens the left gate only')
  go(g,['use',6*32+1]);assert.deepEqual([g.keys,g.plugged.size],[1,0]);assert(!route(g,2,1))
  go(g,[0,6],[2,6]);assert.equal(g.plugged.size,0,'flying past a socket changes nothing')
  go(g,['use',6*32+11]);assert(route(g,9,0)&&!route(g,14,2))
  assert.equal(action(create(m),'use',2*32+3),false)
  const inside=phase=>{const g=create(m);g.open=true;g.tick=phase;g.plugged.add(6*32+11);Object.assign(g.player,{x:9,y:2});go(g,[14,2],[15,1],[9,2]);return !g.result}
  for(let phase=1000;phase<3100;phase+=29)assert(!inside(phase),'straight through, start '+phase)
}
{ // The eighth: with the gate open nobody gets home, with the gate closed always. And there is no cloak.
  const m=missions[7],home=(open,phase)=>{const g=create(m);g.tick=phase;if(open)g.plugged.add(8*32+3);Object.assign(g.player,{x:3,y:8});action(g,16,9);step(g);while(g.path.length&&!g.result)step(g);return !g.result}
  for(let phase=1000;phase<3100;phase+=7){assert(!home(true,phase),'open, start '+phase);assert(home(false,phase),'closed, start '+phase)}
  const g=create(m);action(g,'cloak');assert.equal(g.cloak,0);assert.equal(decode(encode({level:m})).level.cloak,false)
}
{ // What the check of a level knows about sockets: one key for two gates in a row is not enough, two are.
  assert(validate({name:'x',rows:['S.FG*E']}),'no key')
  assert.equal(validate({name:'x',rows:['SkFG*E']}),undefined)
  assert(validate({name:'x',rows:['SkFG*GFE']}),'the key is needed twice')
  assert.equal(validate({name:'x',rows:['SkFGkFG*E']}),undefined)
  assert(validate({name:'x',rows:['SkG*E']}),'a gate without a socket')
}
