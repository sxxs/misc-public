import assert from 'node:assert/strict'
import {DUCK,action,create,step,missions,harder,number,limit,cloakTime,validate,route,ray,trap} from '../engine.js'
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
  [[16,9],[3,8,1],[4,3],[6,2],[6,1],[3,8,1],[15,11]],
  [[1,1],[11,4],[14,4]],
  [[4,12],[9,8,1],[9,3],[6,1],[9,8,1],[18,11,1],[16,14],[18,11,1],[18,9]]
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
missions.slice(0,10).forEach(testMission)
for(const i in harder){testMission(harder[i],i);assert.equal(number(harder[i]),+i);assert.equal(create(harder[i]).guards.length,create(missions[i]).guards.length+1)}
{ // One charge, refilled by a core only. In old replays it comes back by itself.
  const rows=['S..*..E'],g=create({rows}),wait=n=>{for(let i=0;i<n;i++)step(g)}
  action(g,'cloak');assert.equal(g.cloak,144);wait(900);action(g,'cloak');assert.equal(g.cloak,0)
  action(g,3,0);wait(60);action(g,'cloak');assert.equal(g.cloak,144)
  const o=create({rows},2);action(o,'cloak');for(let i=0;i<900;i++)step(o);action(o,'cloak');assert.equal(o.cloak,144)
}
{ // Whoever is seen makes the guards wary: they turn to the spot, catch faster, the cloak gets shorter, a core does not fill it.
  const rows=['S......*..E','...........','...........','...6.......'],fresh=(...first)=>{const g=create({rows});if(first.length)action(g,...first);return g}
  const show=g=>{const b=g.guards[0];while(!g.alarm){Object.assign(g.player,{x:b.cx,y:b.cy-2.9});step(g)}while(g.alarm&&g.alarm<14)step(g);Object.assign(g.player,{x:0,y:0});g.path=[];return g}
  const g=show(fresh());assert.equal(g.wary,1);assert(g.events.includes('wary'))
  assert.equal(limit(g),40,'the limit does not drop while somebody is being seen')
  for(let i=0;i<60;i++)step(g)
  assert.deepEqual([limit(g),cloakTime(g)],[24,72])
  const b=g.guards[0],to=Math.atan2(g.spot.y-b.cy,g.spot.x-b.cx);assert(Math.cos(b.angle-to)>.98,'looks at the spot')
  g.guards.length=0;action(g,'cloak');assert.equal(g.cloak,72);for(let i=0;i<80;i++)step(g)
  action(g,7,0);while(g.path.length)step(g);assert.equal(g.charge,0);assert(g.events.includes('dry'))
  // Nobody was seen: everything as before. Help forgives the first time, a warning makes it tighter.
  assert.deepEqual([limit(fresh()),cloakTime(fresh())],[40,144])
  const kind=show(fresh('mercy',2));assert.equal(kind.wary,0);assert.deepEqual([limit(kind),cloakTime(kind)],[52,144]);assert(!kind.noticed)
  assert.deepEqual([limit(fresh('strict',2)),cloakTime(fresh('strict',2))],[24,72])
  const late=fresh();step(late);action(late,'mercy',3);assert.equal(late.mercy,0,'only before the first step')
  for(const first of [['mercy',2],['strict',1]]){
    const a=fresh(...first);step(a);action(a,'cloak');for(let i=0;i<200;i++)step(a)
    const r=decode(encode({level:{name:'x',rows},moves:a.log,ticks:a.tick,rules:a.rules})),again=create(r.level,r.rules)
    for(let i=0;again.tick<r.ticks;step(again))for(;r.moves[i]?.[0]===again.tick;i++)action(again,...r.moves[i].slice(1))
    assert.deepEqual([again.mercy,again.strict,again.guards],[a.mercy,a.strict,a.guards])
  }
  for(const m of [[0,'mercy',4],[0,'strict',3],[0,'mercy',0],[5,'mercy',1]])assert.throws(()=>decode(encode({level:missions[0],moves:[m],ticks:9,rules:6})),/Ungültiges Replay/)
  // Older replays know nothing of it.
  const o=create({rows},5);show(o);assert.deepEqual([o.wary,limit(o),cloakTime(o)],[0,40,144])
}
// Replays from before 2.1 keep their old way finding, new ones walk around live wires.
const wire=create({rows:['S.T.*E','......']}),old=create({rows:['S.T.*E','......']},1)
assert(route(old,4,0).some(p=>p.x===2&&p.y===0))
assert(!route(wire,4,0).some(p=>p.x===2&&p.y===0))
assert.equal(decode(encode({level:missions[0],moves:[[1,1,8]],ticks:9})).rules,1)
assert.throws(()=>decode(encode({level:missions[0],moves:[],ticks:9,rules:99})))
// The briefings: three each, they look at things that exist, and their numbers are right.
const words=['','','zwei','drei','vier','fünf','sechs','sieben']
const said=[...missions.map((m,i)=>[m,b=>b.id.slice(0,-1)===String(i),3]),[null,b=>b.id[0]==='x',3],...Object.entries(harder).map(([i,m])=>[m,b=>b.id==='h'+i,1])]
for(const [m,mine,many] of said){
  const set=briefings.filter(mine)
  assert.equal(set.length,many)
  const total=m&&create(m).total,guards=m&&create(m).guards
  for(const b of set){
    assert(existsSync(new URL('../klang/stimme/'+b.id+'.mp3',import.meta.url)),b.id)
    b.lines.forEach((l,k)=>{
      assert(l.at>=0&&(!k||l.at>b.lines[k-1].at)&&b.time>l.at,b.id+' has no times')
      if(!m)return assert('S*E'.includes(l.see))
      const s=m.rows.join('')
      const [seen,which]=l.see,what=seen==='Q'?'W':seen,guard=seen==='W'
      assert(guard?/[0-7]/.test(s):s.split(what).length-1>(which??0),b.id+' '+l.see)
      const count=/(zwei|drei|vier|fünf|sechs|sieben) (Kern|Wach|Schalter|Tore)/i.exec(l.text)
      if(count){ // while she looks at a guard with an open back she means the cores in it
        const back=guard&&which!==undefined&&guards[which].back
        const n=count[2]==='Wach'?guards.length-/hinter Toren/.test(l.text):count[2]!=='Kern'?s.split(count[2]==='Tore'?'D':'A').length-1:back?back.split('*').length-1:total
        assert.equal(words[n],count[1].toLowerCase(),b.id+': '+l.text)
      }
    })
    if(m?.backs)assert(/von hinten/i.test(b.lines.map(l=>l.text).join(' ')),b.id+' does not say from where')
  }
}
assert(!JSON.stringify(briefings).includes('Datenkern'))
for(const id of ['s0','s1','s2','s3','s4','s5','s6','s7','s8','s9','s10','s11','f11'])assert(briefings.some(b=>b.id===id&&b.time)&&existsSync(new URL('../klang/stimme/'+id+'.mp3',import.meta.url)),id)
for(const i of [...'0123456789','1w','3g','4k','5r']){ // the telephone: every key has an answer, and in every topic the useful part comes first
  const b=briefings.find(b=>b.id==='t'+i)
  assert(b?.time&&existsSync(new URL('../klang/stimme/t'+i+'.mp3',import.meta.url)),'t'+i)
  if('1234'.includes(i[0])||i==='5r')assert(b.lines.findIndex(l=>l.text.startsWith('Nun zu den Grundlagen'))>0,b.id)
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
  for(const l of [m,harder[3]])for(const first of cores)assert(solve(l,[first,...cores.filter(c=>c!==first),[9,14]]),'first '+first)
}
{ // The ninth: the first guard gives its cores without danger, straight to the second one never works, whichever way.
  const m=missions[8],start=phase=>{const g=create(m);g.tick=phase;return g},fly=(g,x,y)=>{action(g,x,y);step(g);while(g.path.length&&!g.result)step(g);return g}
  const rear=[[11,4],[10,2],[10,3],[10,4],[10,5],[11,0],[11,1],[11,2],[11,3],[11,5],[11,6],[12,3],[12,4]].filter(([x,y])=>!'#B '.includes(m.rows[y][x]))
  for(let phase=1000;phase<3100;phase+=29){
    const g=fly(start(phase),1,2);for(let i=0;i<90;i++)step(g) // it may look aside for a moment
    assert(g.guards[0].asleep&&g.taken.size===3&&!g.result,'first guard, start '+phase)
    for(const p of rear){const g=start(phase);g.guards[0].asleep=1;Object.assign(g.player,{x:3,y:3});assert(!fly(g,...p).guards.at(-1).asleep||g.result,'straight to '+p+', start '+phase)}
  }
  assert.equal(create(m).total,6)
  // Whoever taps the guard itself stops behind it, and it knows where not to turn its face.
  for(let phase=1000;phase<3100;phase+=3){
    const g=fly(start(phase),1,1),b=g.guards[0];for(let i=0;i<150&&!b.asleep;i++)step(g)
    assert(b.asleep,'start '+phase);assert.deepEqual([g.player.x,g.player.y],[1,2],'start '+phase)
    assert(b.from>Math.PI/4,'start '+phase)
  }
}
{ // The tenth: whichever gate is open, nobody passes its corridor at any moment, in neither direction. Closed, everybody
  // does. The two patrols of the room on the left sleep here, they have nothing to do with it.
  const m=missions[9],upper=8*32+9,lower=11*32+18
  const pass=(open,phase,[x,y],to,halt=0)=>{
    const g=create(m);g.tick=phase;g.guards.forEach(b=>{if(b.x<6&&b.length)b.asleep=1});if(open)g.plugged.add(open);Object.assign(g.player,{x,y})
    const fly=(...to)=>{action(g,...to);step(g);while(g.path.length&&!g.result)step(g)}
    if(halt){fly(halt,y);for(let i=0;i<phase%200;i++)step(g)}
    fly(...to)
    return !g.result
  }
  for(let phase=1000;phase<5000;phase+=phase%2?16:13)for(const [open,a,b] of [[upper,[4,6],[17,6]],[lower,[4,12],[18,12]]])for(const [from,to] of [[a,b],[b,a]]){
    assert(!pass(open,phase,from,to),'open, from '+from+', start '+phase)
    assert(pass(0,phase,from,to),'closed, from '+from+', start '+phase)
  }
  // Not even with a stop on the way.
  for(let phase=1000;phase<3000;phase+=37)for(let halt=5;halt<17;halt+=2){
    assert(!pass(upper,phase,[17,6],[4,6],halt)&&!pass(lower,phase,[4,12],[18,12],halt),'with a stop, start '+phase)
  }
  // Nobody gets stuck: from every way of leaving things behind there is still a way to the exit.
  const mid=(plugged,got,at,tick)=>{
    const g=create(m);g.tick=tick;[g.player.x,g.player.y]=at
    for(const b of g.guards)if(got.includes(b.x*32+b.y))b.asleep=1
    if(plugged)g.plugged.add(plugged);else g.keys=1
    return g
  }
  const key=4*32+12,last=16*32+14,home=[18,9],top=[[9,8,1],[9,3],[6,1],[9,8,1]],down=[[18,11,1],[16,14],[18,11,1]]
  for(const tick of [1000,1111,1333]){
    assert(solve(m,[...down.slice(1),...top,home],24,mid(lower,[key],[18,11],tick)),'lower gate first')
    assert(solve(m,[...top.slice(1),...down,home],24,mid(upper,[key],[9,8],tick)),'upper gate first')
    assert(solve(m,[[18,11,1],home],24,mid(lower,[key,last],[17,15],tick)),'in the lower room, key in the socket')
    assert(solve(m,[[9,8,1],...down,home],24,mid(upper,[key],[6,1],tick)),'in the upper room, key in the socket')
    assert(solve(m,[...top,home],24,mid(0,[key,last],[18,11],tick)),'only the upper room left')
  }
}
{ // Cores in the back of a guard: they count, fill the cloak, open the exit, and the guard is no danger any more.
  const l={name:'x',backs:[[3,0,'*k*']],rows:['...4..','..S..E']},go=(g,x,y)=>{action(g,x,y);step(g);while(g.path.length&&!g.result)step(g);return g}
  assert.equal(validate(l),undefined);assert.deepEqual(decode(encode({level:l})).level,l)
  const g=create(l);assert.equal(g.total,2);action(g,'cloak');assert.equal(g.charge,0)
  go(g,2,0);for(let i=0;i<300;i++)step(g)
  const b=g.guards[0];assert(b.asleep);assert.deepEqual([g.taken.size,g.keys,g.charge],[2,1,1]);assert.equal(g.events.filter(e=>e==='drain').length,1)
  const still=[b.cx,b.cy,b.angle];go(g,3,0);go(g,4,0);for(let i=0;i<200;i++)step(g)
  assert.deepEqual([b.cx,b.cy,b.angle],still);assert(!g.result&&!g.alarm);assert.equal(go(g,5,1).result,'win')
  const r=decode(encode({level:l,moves:g.log,ticks:g.tick,rules:g.rules})),again=create(r.level,r.rules)
  for(let i=0;again.tick<r.ticks;step(again))for(;r.moves[i]?.[0]===again.tick;i++)action(again,...r.moves[i].slice(1))
  assert.deepEqual([again.result,again.taken,again.keys],['win',g.taken,1])
  // The last cores may come to somebody who waits at the exit.
  const w=create({name:'x',backs:[[1,1,'*']],rows:['S.  ','.1  ',' .  ','E.  ',' .  ']});Object.assign(w.player,{x:0,y:3})
  let won=false;for(let phase=0;phase<600&&!won;phase+=7){w.tick=phase;w.result=null;w.alarm=0;for(let i=0;i<20;i++)step(w);won=w.result==='win'}
  assert(won)
  assert.equal(create(l,4).total,0,'older rules know nothing of it')
  for(const backs of [null,{},'*',[[3,0]],[[3,0,'']],[[3,0,'****']],[[3,0,'x']],[[3,0,7]],[[3.5,0,'*']],[['3',0,'*']],[[2,0,'*']],[[3,9,'*']],[[3,0,'*'],[3,0,'k']],[null]])
    assert.throws(()=>decode(encode({level:{...l,backs}})),/Ungültiges Level/,JSON.stringify(backs))
  assert(validate({name:'x',backs:[[4,0,'*']],rows:['S.E#4#']}),'behind walls');assert(validate({name:'x',backs:[[2,0,'k']],rows:['S.6E']}),'no loot')
  assert(validate({name:'x',backs:[[3,0,'*']],rows:['S.E6']}),'only its face can be reached')
  assert.equal(validate({name:'x',backs:[[2,0,'k']],rows:['S.4FG*E']}),undefined,'the key in the back opens the gate')
  // The editor keeps them with their guard.
  const e=new Editor(l);e.shift({x:3,y:0},{x:0,y:0});assert.deepEqual(e.level.backs,[[0,0,'*k*']]);e.turn();assert.deepEqual(e.level.backs,[[0,0,'*k*']])
  e.configure(5,5,'417',false);assert.equal(e.level.backs.length,1);e.marked={x:0,y:0};e.remove();assert.equal(e.level.backs,undefined);e.undo(true);assert.equal(e.level.backs.length,1)
  e.tool='#';e.paint({x:0,y:0},true);assert.equal(e.level.backs,undefined)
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
{ // The eleventh: three cores wake the empty guard, then two drones fly in turns, and both have to leave.
  const m=missions[10],E=[14,1]
  assert.equal(validate(m),undefined);assert.deepEqual(decode(encode({level:m})).level,m);assert.equal(create(m).total,5)
  const run=(g,n=1)=>{for(let i=0;i<n&&!g.result;i++)step(g)},fly=(g,...a)=>{const ok=action(g,...a);step(g);while((g.path.length||g.other?.path.length)&&!g.result)step(g);return ok}
  // Nobody passes it, and with less than three cores nothing happens.
  const g=create(m);assert.equal(route(g,16,8),null);assert.equal(action(g,...E),false);assert.equal(action(g,11,8),false)
  fly(g,'wake');assert.deepEqual([g.player.x,g.player.y],[10,8]);assert(g.events.includes('few')&&!g.other);action(g,'swap');assert(!g.other)
  // The whole mission with the way of a player: solve() finds the unseen ways of the one that flies, the other waits out of sight.
  const go=(...targets)=>{
    const s={...create(m),guards:structuredClone(g.guards),awake:g.awake,tick:g.tick,taken:g.taken};Object.assign(s.player,{x:g.player.x,y:g.player.y})
    const way=solve(m,targets,24,s);assert(way,'no way to '+targets)
    for(const [t,...a] of way){while(g.tick<t&&!g.result)step(g);action(g,...a)}
    while(g.path.length&&!g.result)step(g)
    run(g,8);assert(!g.result||g.result==='win',g.result)
  }
  go([3,4],[10,8]);assert.equal(g.taken.size,3);fly(g,'wake');assert(g.other&&g.events.includes('wake'));assert.deepEqual([g.other.drone.x,g.other.drone.y],[11,8])
  go([4,2],[17,13],[10,8]);assert.equal(g.taken.size,5);assert(g.other.ducked)
  go([16,8],[16,5],E);assert(!g.result,'one alone does not win');assert(g.events.includes('apart'))
  const first=g.player;action(g,'swap');assert.equal(g.other.drone,first);assert.deepEqual([g.player.x,g.player.y],[11,8])
  go([16,8],[16,5],E);assert.equal(g.result,'win')
  const p=decode(encode({level:m,moves:g.log,ticks:g.tick,rules:g.rules})),again=create(p.level,p.rules)
  for(let i=0;again.tick<p.ticks;step(again))for(;p.moves[i]?.[0]===again.tick;i++)action(again,...p.moves[i].slice(1))
  assert.deepEqual([again.result,again.player,again.other.drone,again.taken],['win',g.player,g.other.drone,g.taken]);console.log(m.name,g.tick,g.result)
  assert.throws(()=>decode(encode({level:missions[0],moves:[[0,'swap',null]],ticks:9,rules:6})),/Ungültiges Replay/)
  // Waking first and fetching the rest later works too, with either drone; whoever switches in flight reaches the next field.
  const h=create(m);for(let i=0;i<3;i++)h.taken.add(2000+i);Object.assign(h.player,{x:10,y:8});fly(h,'wake');action(h,16,8);run(h,20);action(h,'swap');run(h,40)
  assert(Number.isInteger(h.other.drone.x)&&h.other.drone.y===8&&!h.other.path.length&&h.other.drone.x<14)
  // The core at the bottom right is never fetched there and back without a stop, the room at the exit is easy: there one learns to switch.
  const straight=(from,awake,...way)=>{let n=0;for(let i=0;i<300;i++){const g=create(m);g.tick=1000+i*7;g.awake=awake;Object.assign(g.player,{x:from[0],y:from[1]});for(const to of way)fly(g,...to);if(!g.result||g.result==='win')n++}return n/3}
  for(let y=0;y<14;y++)for(let x=0;x<8;x++)if('.S'.includes(m.rows[y][x])&&route(create(m),x,y)&&y>8){const n=straight([x,y],0,[17,13],[x,y]);assert(!n,'straight from '+[x,y]+' '+n)}
  about(straight([16,8],1,E),45,85,'room at the exit')
  // A waiting drone is found when it stands in the light, but not when it had the time to duck.
  const w=still=>{let n=0;for(let i=0;i<60;i++){const g=create(m);g.awake=1;g.tick=1000+i*11;g.other={drone:{x:16,y:4,t:'S'},path:[],still,ducked:still>0};run(g,400);if(g.result==='caught')n++}return n}
  assert(w(0)>30);assert.equal(w(DUCK),0)
  assert(validate({name:'x',rows:['S**W*E']}),'the third core lies behind it');assert.equal(validate({name:'x',rows:['S***W*E']}),undefined);assert(validate({name:'x',rows:['S***WW*E']}))
}

{ // Only the waiting drone is in sight. Switching must not move the alarm to its partner.
  const g=create({rows:['4...S.E']})
  const w={x:1,y:0,t:'S',second:true}
  g.other={drone:w,path:[],still:0}
  step(g)
  assert.equal(g.watched,w)
  assert.equal(g.contact,false)
  action(g,'swap')
  assert.equal(g.watched,g.player)
  w.x=0;action(g,'cloak');step(g)
  assert(g.contact&&g.cloak)
  w.x=5;step(g)
  assert(g.alarm&&g.watched===w)
  for(let i=0;i<20;i++)step(g)
  assert(!g.alarm&&!g.watched&&!g.contact)
}
