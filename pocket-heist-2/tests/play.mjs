import assert from 'node:assert/strict'
import {SOON,dead,resting,at,air,carried,loose,drawn,HOLD,scout,wind,tried,solid,misted,spread,DUCK,action,create,step,missions,harder,number,answering,possible,limit,cloakTime,validate,route,ray,trap,shared} from '../engine.js'
import {solve,pair,knot} from './solve.mjs'
import {Editor} from '../editor.js'
import {headings} from '../input.js'
import briefings from '../briefings.js'
import proben from '../proben.js'
import zugabe from '../zugabe.js'
import {safe} from '../stimmung.js'
import {existsSync,readFileSync} from 'node:fs'
import {encode,decode} from '../share.js'
import {createRequire} from 'node:module'
globalThis.LZString=createRequire(import.meta.url)('../lib/lz-string.min.js')

const paths=[
  [[0,5],[6,1],[8,8],[10,2]],
  [[10,6],[3,4],[1,3],[8,13],[2,13],[10,22]],
  [[6,11],[9,8],[3,2],[6,0],[12,1],[16,10],[15,6],[23,0]],
  [[2,13],[3,1],[8,7],[13,1],[9,15]],
  [[18,10],[17,3],[15,2],[4,2],[1,12],[6,14],[9,6],[10,10],[15,9]],
  [[8,11],[12,7],[13,2],[8,2],[4,0],[9,7],[9,8],[15,14]],
  [[2,9],[3,12,1],[7,1],[3,12,1],[3,9,1],[7,19],[7,20],[3,9,1],[3,12,1],[10,11],[12,0],[13,6],[22,22]],
  [[15,11],[16,11],[3,10,1],[17,9,1],[3,10,1],[2,3],[3,1],[3,2,1],[0,10],[3,2,1],[3,10,1],[17,9,1],[9,7]],
  [[1,1],[11,4],[12,9],[4,9,1],[15,16]],
  null // guards fly off to charge, the search only knows guards at their place: flown in a block of its own
]
const mine={ // the harder versions with more in them than one guard (7, the others are flown in blocks of their own)
  6:[[2,9],[3,12,1],[7,1],[3,12,1],[3,9,1],[7,17],[9,12,1],[7,19],[7,21],[10,11],[9,12,1],[3,9,1],[3,12,1],[11,0],[13,6],[22,22]]
}
function testMission(level,way,sleep=[]){
  assert.equal(validate(level),undefined)
  assert.deepEqual(decode(encode({level})),{level})
  const g=create(level)
  for(const n of sleep)action(g,'rest',n)
  // Hard, but fair: every mission can be done without the cloak, 0.4 seconds away from every cone.
  const free={...create(level),open:true,ties:null,unlocked:true};for(const o of free.objects)if(o.t==='F')free.plugged.add(o.y*32+o.x)
  for(const [x,y] of way)assert(route(free,x,y),level.name+' cannot reach '+[x,y])
  const begun=create(level)
  for(const n of sleep)action(begun,'rest',n)
  const moves=solve(level,way,24,begun)
  assert(moves,level.name+' needs the cloak')
  for(const [t,x,y] of moves){
    while(g.tick<t&&!g.result)step(g)
    action(g,x,y);step(g)
    if(g.pinPrompt)action(g,'pin',level.pin)
  }
  while(g.path.length&&!g.result)step(g)
  assert.equal(g.charge,level.cloak===false?0:1)
  console.log(level.name,g.tick,g.result,g.player,g.taken.size)
  assert.equal(g.result,'win')
  replayed(g)
}
// The help nobody notices: checks that a way fails also hold with the greatest there is, after four failures and more.
// The mission is the trial level it was tried out as; only the name, the kind of guard in the picture may differ.
const same=(m,l)=>{const s=({name,kind,shaft,...o})=>o;assert.deepEqual(s(m),s(l),m.name)}
const helped=[0,3],start=(m,mercy)=>{const g=create(m);if(mercy)action(g,'mercy',mercy);return g}
// The code of a replay gives back the same game, tick for tick.
function replayed(g){
  const payload={level:g.level,moves:g.log,ticks:g.tick,rules:g.rules},parsed=decode(encode(payload))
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
// Sektor Null: tap the first core at any tick in the first ten seconds.
// Leave a second to look around after collecting it, without spending the cloak.
for(let tick=0;tick<600;tick++){
  const g=create(missions[0])
  g.tick=tick
  assert(action(g,...paths[0][0]))
  assert(g.path.length>1)
  while(g.path.length&&!g.result)step(g)
  assert.equal(g.taken.size,1)
  for(let i=0;i<60&&!g.result;i++)step(g)
  assert(!g.result&&!g.wary&&g.charge,'unsafe first pickup at tick '+tick)
}
paths.forEach((way,i)=>way&&testMission(missions[i],way))
testMission(proben[16].level,[[16,9],[3,8,1],[4,3],[6,2],[6,1],[3,8,1],[15,11]])
for(const i in harder){
  if(i in mine)testMission(harder[i],mine[i])
  else if(paths[i]){testMission(harder[i],paths[i]);assert.equal(create(harder[i]).guards.length,create(missions[i]).guards.length+1)}
  assert.equal(number(harder[i]),+i);assert(missions.every(m=>m!==harder[i]))
}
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
{ // The same help in every mission, with and without a cloak. Replays of rules 6 keep the old one: nothing without a cloak.
  for(const m of [...missions,...Object.values(harder)])for(const n of [1,2,3]){
    assert.equal(limit(start(m,n)),40+6*n,m.name)
    const old=create(m,6);action(old,'mercy',n);assert.equal(limit(old),40+(m.cloak===false?0:6*n),m.name)
  }
  const g=create(missions[6],6);action(g,'mercy',3);action(g,'rest',answering(missions[6])[0]);action(g,8,4)
  while(!g.result&&g.tick<900)step(g)
  replayed(g)
}
{ // Whom Vera can call: which guard sleeps, in which version, and that the mission stays a mission with it.
  for(const m of [...missions,...Object.values(harder)]){
    const all=answering(m),i=number(m),own=harder[i]===m
    assert(all.length||own||i===7||i>15,m.name);assert.equal(new Set(all).size,all.length)
    const g=create(m);for(const n of all){assert(g.guards[n]&&!g.guards[n].back,m.name);action(g,'rest',n);assert(g.guards[n].asleep)}
    assert.equal(g.log.length,all.length);assert(possible(g))
    const way=!own||i==3||i==5?paths[i]:mine[i]
    if(way&&all.length)testMission(m,way,all.slice(0,1))
  }
  assert.deepEqual(Object.values(harder).map(m=>answering(m).length),[2,2,1,0,1,1])
  for(const i of [3,5]){ // the additional guard sleeps first: that is the normal mission
    const where=(m,n)=>{const b=create(m).guards[n];return [b.x,b.y,b.t].join()},all=answering(harder[i])
    assert.deepEqual(create(harder[i]).guards.map((_,k)=>k).filter(k=>k!==all[0]).map(k=>where(harder[i],k)),create(missions[i]).guards.map((_,k)=>where(missions[i],k)))
    assert.equal(where(harder[i],all[1]),where(missions[i],answering(missions[i])[0]))
  }
  assert.deepEqual(answering({rows:['S*E4']}),[],'nobody answers in a level somebody built')
  // Only before the first step, and only guards without cores. A replay says who slept.
  const g=create(missions[8]);action(g,'mercy',2);action(g,'rest',1);action(g,'rest',1);action(g,'rest',0);action(g,'rest',9);assert.deepEqual(g.log,[[0,'mercy',2],[0,'rest',1]])
  const {cx,cy,angle}=g.guards[1];for(let i=0;i<300;i++)step(g);assert.deepEqual([g.guards[1].cx,g.guards[1].cy,g.guards[1].angle],[cx,cy,angle]);replayed(g)
  action(g,'rest',1);step(g);assert.equal(g.log.length,2)
  const late=create(missions[0]);action(late,1,8);action(late,'rest',0);assert(!late.guards[0].asleep)
  for(const moves of [[[0,'rest',0]],[[0,'rest',9]],[[0,'rest',null]],[[5,'rest',1]],[[0,'rest',1],[0,'rest',1]],[[0,2,5],[0,'rest',1]],[[0,'rest',1],null]])
    assert.throws(()=>decode(encode({level:missions[8],moves,ticks:9,rules:6})),/Ungültiges Replay/,JSON.stringify(moves))
}
// Replays from before 2.1 keep their old way finding, new ones walk around live wires.
const wire=create({rows:['S.T.*E','......']}),old=create({rows:['S.T.*E','......']},1)
assert(route(old,4,0).some(p=>p.x===2&&p.y===0))
assert(!route(wire,4,0).some(p=>p.x===2&&p.y===0))
assert.equal(decode(encode({level:missions[0],moves:[[1,1,8]],ticks:9})).rules,1)
assert.throws(()=>decode(encode({level:missions[0],moves:[],ticks:9,rules:99})))
// From the last core of the second and the third mission it is long enough to the exit for the bright music.
for(const [i,x,y,ex,ey] of [[1,2,13,10,22],[2,16,10,23,0]]){
  const g=create(missions[i]);for(const o of g.objects)if(o.t==='A')g.switches.add(o.y*32+o.x)
  const r=route(Object.assign(g,{open:true,unlocked:true,player:{...g.player,x,y}}),ex,ey);assert(r.length>=36,i+' way home '+r.length)
}
{ // The lure in the second mission is worth it: whoever used it walks past the guard, whatever it was doing.
  for(let phase=0;phase<600;phase+=7){
    const g=create(missions[1]),go=(x,y)=>{action(g,x,y);step(g);while(g.path.length&&!g.result)step(g)}
    Object.assign(g.player,{x:8,y:13});g.open=true;g.tick=phase
    for(const o of g.objects)if(o.t==='A')g.switches.add(o.y*32+o.x)
    go(9,12);for(let i=0;i<40;i++)step(g)
    go(5,13);go(4,12);assert(!g.result,'seen in spite of the lure, start '+phase)
  }
}
{ // The fourth mission: straight to the core in the court never works. After the lure it does from the side, not straight on.
  // And the cores can be fetched in any order: whichever comes first, there is a way without the cloak.
  const m=missions[3];for(const help of helped){
  const from=(p,phase,...way)=>{
    const g=start(m,help);Object.assign(g.player,{x:p[0],y:p[1]});g.tick=phase
    for(const [x,y] of way){action(g,x,y);step(g);while(g.path.length&&!g.result)step(g)}
    return !g.result
  }
  for(let phase=0;phase<1680;phase+=29){
    assert(from([7,13],phase,[9,12]),'way to the lure, start '+phase)
    assert(!from([7,13],phase,[8,7],[7,13]),'straight, start '+phase)
    assert(!from([8,12],phase,[9,12],[8,7]),'straight from the lure, start '+phase)
    assert(from([8,12],phase,[9,12],[12,8],[8,7],[12,8]),'lure and side, start '+phase)
  }}
  const cores=[[3,1],[13,1],[8,7],[2,13]]
  for(const l of [m,harder[3]])for(const first of cores)assert(solve(l,[first,...cores.filter(c=>c!==first),[21,6],[9,15]]),'first '+first)
  // The digits hang beside the way that is always safe, and behind the gate nobody is seen any more.
  for(const l of [m,harder[3]])for(let phase=0;phase<1680;phase+=29){
    const g=create(l);Object.assign(g.player,{x:19,y:3});g.tick=phase;for(const [x,y] of [[20,3],[21,4],[21,6],[21,9],[21,10],[20,12]]){action(g,x,y);step(g);while(g.path.length&&!g.result&&!g.pinPrompt)step(g)}
    assert(g.pinPrompt&&g.note&&!g.wary,'the gate, start '+phase);action(g,'pin',l.pin);g.total=0;action(g,9,15);step(g);while(g.path.length&&!g.result)step(g)
    assert(g.result==='win'&&!g.wary,'home, start '+phase)
  }
}
{ // The ninth: the first guard has to turn away before one comes near, straight to the second one never works, whichever way.
  const m=missions[8],at=(phase,help)=>{const g=start(m,help);g.tick=phase;return g},fly=(g,x,y)=>{action(g,x,y);step(g);while(g.path.length&&!g.result)step(g);return g}
  const rear=[[11,4],[10,2],[10,3],[10,4],[10,5],[11,0],[11,1],[11,2],[11,3],[11,5],[11,6],[12,3],[12,4]].filter(([x,y])=>!'#B '.includes(m.rows[y][x]))
  for(let phase=1000;phase<3100;phase+=29){
    for(const help of helped)for(const p of rear){const g=at(phase,help);g.guards[0].asleep=1;Object.assign(g.player,{x:3,y:3});assert(!fly(g,...p).guards.at(-1).asleep||g.result,'straight to '+p+', start '+phase)}
  }
  assert.equal(create(m).total,6)
  for(const help of helped){ // She looks down the way from the start: one has to wait for her to turn away, then there is time enough.
    const clean=[];for(let phase=1000;phase<1333;phase+=3){const g=at(phase,help);action(g,1,2);step(g);while(g.tick<phase+200&&!g.result&&!g.guards[0].asleep)step(g);clean.push(!!g.guards[0].asleep&&!g.result&&!(g.wary>0))}
    const open=clean.filter(Boolean).length/clean.length;assert(open>.4&&open<.6,'first guard, unseen '+open)
    const g=at(1000,help);for(let i=0;i<1000;i++)step(g);assert(!g.result&&!(g.wary>0),'the start is safe')
  }
  // Whoever taps the guard itself stops behind it, and it knows where not to turn its face.
  for(let phase=1000;phase<3100;phase+=3){
    const g=fly(at(phase),1,1),b=g.guards[0];for(let i=0;i<150&&!b.asleep;i++)step(g)
    if(g.result||g.wary>0)continue // started while she looked down the way
    assert(b.asleep,'start '+phase);assert.deepEqual([g.player.x,g.player.y],[1,2],'start '+phase)
    assert(b.from>Math.PI/4,'start '+phase)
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
function arrive(m,open,...way){return arriving(m,0,open,...way)}
function arriving(m,help,open,...way){
  let ok=0
  for(let i=0;i<334;i++){
    const g=start(m,help);g.tick=1000+i*3;[g.player.x,g.player.y]=way[0]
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
  for(const help of helped)assert.equal(arriving(m,help,false,[4,2],[14,2]),0)
  about(arrive(m,false,[17,7],[17,3]),33,52,'first bridge')
  assert.equal(wires(false,[14,2],[4,2]),9)
  for(const p of [[4,2],[1,12],[9,6]])assert.equal(wires(true,p,[15,9]),5)
}
{ // The sixth: safe outside while the gates are closed, watched as soon as they are open, never hopeless.
  const m=missions[5]
  for(const [a,b] of [[[2,7],[8,2]],[[8,2],[12,7]],[[12,7],[8,11]],[[8,11],[13,2]],[[13,2],[4,0]]])assert.equal(arrive(m,false,a,b),100)
  assert.equal(route(create(m),9,7),null)
  for(const way of [[[4,0],[9,7]],[[13,2],[9,7]],[[9,7],[15,14]],[[13,2],[12,7],[13,2]],[[15,14],[8,11],[15,14]],[[4,0],[8,2],[4,0]]])about(arrive(m,true,...way),18,65,way.join(' > '))
  assert.equal(arrive(m,true,[9,8],[9,7],[9,8]),100)
  assert(solve(m,[[4,0],[13,2],[8,2],[12,7],[8,11],[9,7],[9,8],[15,14]]),'too early must not mean lost')
  // The switch inside opens the door to the way home and nothing else, the other two open everything but this door.
  for(const l of [m,harder[5]]){
    const g=create(l),on=(...k)=>{g.switches=new Set(k.map(([x,y])=>y*32+x));g.open=shared(g).every(o=>g.switches.has(o.y*32+o.x));return [solid(g,1,7),solid(g,8,4),solid(g,7,16)]}
    assert.deepEqual(on([4,0],[13,2]),[true,false,false]);assert.deepEqual(on([9,8]),[false,true,true]);assert.deepEqual(on([4,0],[9,8]),[false,true,true])
    assert(!possible(create({...l,links:[]})),'on the common line it would lock itself in');assert(possible(create(l)))
    assert.match(validate({...l,links:[[1,7,8,2]]}),/Ungültig/)
  }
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
{ // The second kind of guard: one goes to look at a lure, it is passed on to all others, and nobody else changes.
  const run=(g,n)=>{for(;n>0&&!g.result;n--)step(g)},fly=(g,...a)=>{assert(action(g,...a)!==false);do step(g);while(g.path.length&&!g.result)}
  const rows=['S...#..........E','.L..#.4.......4.','................','.*..............'],l={name:'x',kin:[[6,1],[14,1]],rows}
  assert.equal(validate(l),undefined);assert.deepEqual(decode(encode({level:l})).level,l)
  for(const kin of [null,{},[[6]],[[5,1]],[[6,1],[6,1]],[['6',1]],[null]])assert(validate({...l,kin}),JSON.stringify(kin))
  const g=create(l);fly(g,1,1);const [a,b]=g.guards,home=[a.x,a.y],calm=a.calm;fly(g,0,3)
  run(g,150);assert(a.trip&&a.cx<5&&g.tick<a.trip.turn&&!b.trip,'the near one goes, the far one stays')
  assert(Math.cos(b.angle-Math.PI)>.99,'the far one looks to the lure');run(g,600)
  assert.deepEqual([a.cx,a.cy,a.trip],[...home,null]);assert(a.lag>300);replayed(g);assert(Math.abs(calm)<2)
  assert.equal(create(l,7).guards[0].kin,undefined);const o=create(l,7);fly(o,1,1);run(o,150);assert.deepEqual([o.guards[0].cx,o.guards[0].cy,o.beeps],[6,1,undefined])
  // A thief that one of them sees: all know it, for a while, and it does not go round for ever.
  const u=create({name:'x',kin:[[2,0],[12,2]],rows:['.S4..........E*','............#. ','............5. ']});Object.assign(u.player,{x:5,y:0})
  while(!u.wary&&u.tick<900)step(u);assert.equal(u.beeps.length,1);assert(u.beeps[0].red);u.path=[];Object.assign(u.player,{x:1,y:0});run(u,90)
  assert(u.guards[1].call&&Math.cos(u.guards[1].angle-Math.atan2(-2,-7))>.95);run(u,150);assert(u.tick>u.guards[1].call.until&&u.beeps.length===1)
  // The gate closes behind her: she waits in front of it and goes home as soon as it opens. The cores in her back can be taken on the way.
  const d={name:'x',backs:[[8,0,'*']],kin:[[8,0]],rows:['S.kF..G.4.','..#...###.','...L...   ','E......   ']},w=create(d);w.keys=1;w.plugged.add(3)
  Object.assign(w.player,{x:3,y:2});action(w,3,2);run(w,2);assert(w.guards[0].trip,'called');action(w,0,3);run(w,230);w.plugged.clear();run(w,700)
  assert(w.guards[0].trip.end===Infinity&&w.guards[0].cx<6&&!w.result);w.plugged.add(3);run(w,400);assert.deepEqual([w.guards[0].cx,w.guards[0].trip],[8,null])
  // The three small levels: solved with hands that wait for up to a second, never straight, never without a call.
  // Whoever leaves the lure at once is not met by the one who comes, and there are more than three seconds to do it.
  const F=['use',5*32+1],L=[6,6],ways=[[[7,5],[4,0]],[[0,1],[9,1]],[[2,7],F,L,[11,1],[7,1],[7,4],[3,5],F,L,[3,0]]]
  const never=[[[[4,0]]],[[[9,1]]],[[[2,7],F,L,[3,0]],[[2,7],F,L,[2,5],[2,1],[3,0]],[[2,7],F,L,[11,1],[3,0]],[[2,7],F,L,[11,1],L,[3,0]]]]
  proben.slice(0,3).forEach(({level},i)=>{
    assert.equal(validate(level),undefined)
    const lure=ways[i].findIndex(m=>m[0]!=='use'&&level.rows[m[1]][m[0]]==='L')
    const play=(way,tick,hand,stay=0)=>{const g=create(level);g.tick=tick;for(const [j,m] of way.entries()){run(g,j===lure+1&&stay||hand);if(g.result)break;fly(g,...m)}return g}
    for(let k=0;k<40;k++){
      for(const hand of [25,45,60]){const g=play(ways[i],k*17,hand);assert.equal(g.result,'win',level.name+' '+hand+' '+k);assert.equal(g.wary,0)}
      for(const stay of [12,200]){const g=play(ways[i],k*17,30,stay);assert.equal(g.result,'win',level.name+' leaves after '+stay+' '+k);assert(!g.wary)}
      for(const way of never[i])assert.equal(play(way,k*17,20).result,'caught',level.name+' '+JSON.stringify(way)+' '+k)
    }
    replayed(play(ways[i],0,30));console.log(level.name,'win')
  })
}
// The fourth and the fifth: moves are 'S 3,2' (the first drone flies there), 'Z use 0,3', '~60' ticks, '=1' so many pairs look at each
// other, 'home': nobody is on the way any more. Every move after a pause, slow and quick hands, from many moments.
{
  const run=(g,n)=>{while(n-->0&&!g.result)step(g)}
  const settle=(g,ok)=>{for(let i=0;i<1500&&!g.result&&!ok();i++)step(g)}
  const play=(level,way,{from=0,mercy=0,past=false,tap=60,swap=90}={})=>{
    const g=create(level);let who='S';if(mercy)action(g,'mercy',mercy);if(past)action(g,'past',1);run(g,from)
    for(const m of way){
      if(g.result)break
      if(m==='tried')settle(g,()=>tried(g))
      else if(m==='home')settle(g,()=>!g.guards.some(b=>b.trip&&!b.tie))
      else if(m[0]==='=')settle(g,()=>g.guards.filter(b=>b.tie&&b.x<10).length>=2*m[1])
      else if(m[0]==='~')run(g,+m.slice(1))
      else{
        const [w,a,b]=m.split(' '),[x,y]=(b||a).replace('&','').split(',').map(Number)
        if(w!==who){run(g,swap);action(g,'swap');who=w}
        run(g,tap);if(g.result)break
        assert(action(g,...b?['use',y*32+x]:[x,y])!==false,level.name+' no way '+m)
        if(!m.endsWith('&'))settle(g,()=>!g.path.length&&!g.other.path.length)
      }
    }
    for(let i=0;i<460&&!g.result;i++)step(g)
    return g
  }
  const hands=[{},{tap:12,swap:15}],moments=[...Array.from({length:20},(_,i)=>i*29),...Array.from({length:20},(_,i)=>i*17+3)]
  const wins=(level,way,more={})=>{for(const from of moments)for(const h of hands){const g=play(level,way,{from,...h,...more});assert.equal(g.result,'win',level.name+' '+way+' '+from);assert.equal(g.wary,0)}}
  const fails=(level,way,more={})=>{for(const from of moments)for(const mercy of [0,3])assert.equal(play(level,way,{from,mercy,...more}).result,'caught',level.name+' '+way+' '+from+' help '+mercy)}
  const lit=(g,x,y)=>g.guards.some(b=>{const dx=x-b.cx,dy=y-b.cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);return d<b.range&&Math.cos(a-b.angle)>Math.cos(spread)&&ray(g,b,a,d)>=d})
  const tube=proben[3].level,way=['S 2,3','S use 1,1','Z 2,5','Z use 0,3','S 10,6','Z use 1,1','Z use 0,3','S 17,4','S use 17,2','S 10,6','Z use 0,3','Z use 1,6','S use 12,6']
  assert.equal(validate(tube),undefined);wins(tube,way)
  wins(tube,way.map(m=>m.replace('10,6','10,7'))) // the way the hints p15a to p15e tell: waiting right in front of the yellow gate, for as long as one likes
  for(const n of [5,10])assert.equal(play(tube,[...way.slice(0,n).map(m=>m.replace('10,6','10,7')),'~1800']).result,undefined)
  for(const w of [['S 2,3','S 2,5','S use 1,1','S use 0,3','S 17,4'],['S 2,3','S use 1,1','Z 2,5','Z use 0,3','S 17,4'],['S 2,3','S 17,4'],['S 2,3','S 10,6']])fails(tube,w)
  replayed(play(tube,way));assert.deepEqual(decode(encode({level:tube})).level,tube)
  {const g=play(tube,way);assert.equal(decode(encode({level:tube,moves:g.log,ticks:g.tick,rules:g.rules})).moves.length,g.log.length);assert(g.bolt)}
  // The hall on the left is where the tube is tried out: nobody can be seen there, whatever is done with keys, flap and gate.
  for(const at of [null,0,22])for(const plugged of [[],[33],[193],[33,193]]){
    const g=create(tube);if(at!==null)g.post.push({at,moving:false});for(const k of plugged)g.plugged.add(k)
    for(let t=0;t<700;t++){step(g);if(t%5===0)for(let y=1;y<8;y++)for(let x=0;x<5;x++)if(!solid(g,x,y))assert(!lit(g,x,y),'light at '+[x,y])}
  }
  {const l={...tube};delete l.tube;assert(validate(l))}
  // Three states, told apart by ear and eye: it rattles on the right, it is silent, it rattles on the left. And one that still rolls
  // when the flap is shut: what rattles on the left is what they look at, at once.
  {const g=create(tube),look=()=>g.guards.filter(b=>b.look!==undefined),far=tube.tube.length-1;g.guards.forEach(b=>b.asleep=0);g.plugged.add(33);const k={at:0,moving:false};g.post.push(k)
    run(g,60);assert(k.moving&&g.noise);g.plugged.delete(33);const l={at:0,moving:false};g.post.push(l);run(g,2);assert.equal(g.noise.at,0);assert(k.moving);run(g,60);assert(look().length===4&&g.guards.every(b=>Math.cos(b.angle-Math.atan2(3-b.cy,0-b.cx))>.99))
    run(g,120);assert(k.at===far&&!k.moving&&g.noise.at===0);g.post.splice(1,1);g.events=[];run(g,60);assert(!g.noise&&g.events.includes('still')&&!look().length);assert.equal(wind(g),0)
    g.plugged.add(33);run(g,60);assert.equal(g.noise.at,far);assert(g.guards.every(b=>Math.cos(b.angle-Math.atan2(2-b.cy,17-b.cx))>.99))}
  const gaze=proben[4].level,main=['Z 3,1','S 8,9','Z 3,2','=1','home','Z 9,2','=2','S 6,9','Z 4,8'],past={past:true}
  assert.equal(validate(gaze),undefined);wins(gaze,['S 10,8','tried','S 10,12','Z 11,12','Z 1,10',...main]);wins(gaze,main,past)
  wins(gaze,['Z 9,1','S 8,9','Z 9,2','=1','home','Z 3,2','=2','S 6,9','Z 4,8'],past);wins(gaze,['Z 3,2','=1','S 8,9','Z 3,1','Z 3,2','=1','home','Z 9,2','=2','S 6,9','Z 4,8'],past) // the other way round, and after the wrong two have met
  for(const w of [['S 6,9&','Z 4,8'],['Z 4,8','S 6,9'],['Z 3,2','=1','S 6,9','Z 4,8'],['Z 3,1','S 8,11','Z 3,2&','S 6,9&','Z 4,8'],['Z 3,1','S 8,9','Z 3,2','=1','home','S 6,9','Z 4,8']])fails(gaze,w,past)
  {const g=play(gaze,main,past);replayed(g);assert.equal(g.hold,HOLD);assert.deepEqual(decode(encode({level:gaze,moves:g.log,ticks:g.tick,rules:g.rules})).moves,g.log)
    assert.throws(()=>decode(encode({level:tube,moves:[[0,'past',1]],ticks:9,rules:9})));assert.throws(()=>decode(encode({level:gaze,moves:[[3,'past',1]],ticks:9,rules:9})))}
  // Whoever calls and changes over at once has air: the one that comes stays two fields away.
  for(let from=0;from<334;from+=9){const g=play(gaze,['S 8,9','~900'],{past:true,from});let near=9;const h=create(gaze);action(h,'past',1);run(h,from);action(h,8,9);while(!h.lure)step(h);action(h,'swap')
    for(let i=0;i<900;i++){step(h);for(const b of h.guards)near=Math.min(near,Math.hypot(b.cx-h.other.drone.x,b.cy-h.other.drone.y))}
    assert(near>1.95&&!h.wary&&!h.result,'near '+near);assert.equal(g.result,'caught','but nobody may stay awake there')}
  // The first room: nobody comes through without the call, nobody is caught, whoever is seen flies back and nothing is remembered.
  for(let from=0;from<334;from+=9){
    const g=create(gaze);run(g,from);let back=0
    for(let n=0;n<4;n++){action(g,10,12);do{step(g);back+=g.events.splice(0).includes('shy')}while(g.path.length);assert.deepEqual([g.player.x,g.player.y,g.result,g.wary],[11,8,undefined,0]);run(g,30)}
    assert.equal(back,4);assert(!tried(g))
  }
  // The levers spring back: held for a while and left, the time runs out again.
  {const g=create(gaze);action(g,'past',1);g.guards.length=0;Object.assign(g.player,{x:6,y:9});Object.assign(g.other.drone,{x:4,y:8});run(g,345);assert.equal(g.hold,345);action(g,6,10);run(g,28);assert.equal(g.hold,0);assert(!g.result)
    // A pause never pays, however short: one lever let go for a moment costs more than the moment.
    const h=create(gaze);action(h,'past',1);h.guards.length=0;Object.assign(h.player,{x:6,y:9});Object.assign(h.other.drone,{x:4,y:8});let held=0
    for(let i=0;i<900&&!h.result;i++){if(i%60===59)h.player.x=5;else held++;step(h);h.player.x=6}assert(held>HOLD+90,'held '+held)}
  // From where the two begin, in the order that comes to mind first, slow and very slow: the one in the passage looks long enough.
  // Too late, and the two neighbours meet again: the lower lure helps every time.
  {const end=['=1','home','Z 9,2','=2','S 6,9','Z 4,8']
    for(const w of [['S 8,9','S 12,12','Z 3,2',...end],['S 8,9','S 11,12','Z 3,2',...end],['S 8,9','Z 3,2',...end],['Z 3,2','=1','S 8,9','S 12,12','Z 3,2',...end],['S 8,9','S 12,12','~600','Z 3,2','=1','S 8,9','S 12,12','Z 3,1','Z 3,2',...end]])
      for(const from of [0,29,87,161,203,290])for(const h of [{},{tap:120,swap:120},{tap:12,swap:15}]){const g=play(gaze,w,{...past,...h,from});assert.equal(g.result,'win',w+' from '+from+JSON.stringify(h));assert.equal(g.wary,0)}}
  // The two neighbours hold on to each other: what the picture says about the lower lure is what happens, and the upper one parts them for a moment only.
  {const g=play(gaze,['Z 3,2','=1','home'],past);run(g,900);g.result=undefined;const said=scout(g,{x:8,y:9});assert(said.b.tie);const b=said.b,to=said.trip.cells.filter(q=>q.t<=said.trip.there).at(-1)
    Object.assign(g.player.second?g.other.drone:g.player,{x:8,y:10});if(g.player.second)action(g,'swap');action(g,8,9);while(g.path.length)step(g);assert(!b.tie&&b.trip.lure);assert(g.events.includes('part'));run(g,Math.ceil(b.trip.there-g.tick)+2);assert.deepEqual([Math.round(b.cx),Math.round(b.cy)],[to.x,to.y])}
  {const g=play(gaze,['Z 3,1','Z 3,2'],past);assert(g.lure);const h=create(gaze);action(h,'past',1);action(h,'swap');action(h,3,2);while(h.path.length)step(h);const until=h.lure.until;h.events=[];action(h,3,2);assert(h.events.includes('calling')&&h.lure.until===until);while(h.tick<until)step(h);h.events=[];action(h,3,2);assert(h.events.includes('lure'))}
  // The editor may open them and change something without breaking.
  for(const l of [tube,gaze]){
    const e=new Editor(l);e.configure(l.rows[0].length+1,l.rows.length,'417',false);assert.equal(validate(e.level),undefined,l.name+' in the editor')
    e.tool='#';e.paint({x:2,y:0},true);e.paint({x:12,y:12},true);validate(e.level);create(e.level);e.configure(6,6,'417',false);validate(e.level);create(e.level)
  }
  console.log('Rohrpost, Blickkontakt win')
}
// Rules 10, trial levels 6 to 8: fans, panes that fog, the big core. Moves as above, 'S ! 10,7 10,5': looks until the way there and
// back was free for a second, then goes.
{
  const [wind6,pane,big]=proben.slice(5,8).map(p=>p.level),run=(g,n)=>{while(n-->0&&!g.result)step(g)},fly=g=>{for(let still=0;still<3&&!g.result&&!g.pinPrompt;){step(g);still=g.path.length||g.other.path.length?0:still+1}}
  const play=(level,way,{from=0,mercy=0,tap=60,swap=90,rest=[]}={})=>{
    const g=create(level);let who='S';if(mercy)action(g,'mercy',mercy);for(const n of rest)action(g,'rest',n);run(g,from)
    for(const m of way){
      if(g.result)break
      const [w,...c]=m.split(' '),use=c[0]==='use',look=c[0]==='!',to=c.filter(q=>/,/.test(q)).map(q=>q.split(',').map(Number))
      if(w!==who){run(g,swap);action(g,'swap');who=w}
      const dash=g=>{for(const q of to){action(g,...q);fly(g);run(g,tap)}return !g.result&&g.alarm===0&&!g.wary}
      if(look)for(let n=0,k=0;n<10&&k<400;k++){n=dash(structuredClone(g))?n+1:0;run(g,6)}
      if(look){dash(g);continue}
      run(g,tap);assert(action(g,...use?['use',to[0][1]*32+to[0][0]]:to[0])!==false,level.name+' no way '+m);fly(g)
      if(g.pinPrompt){run(g,tap);action(g,'pin',g.pin);run(g,tap);action(g,...to[0]);fly(g)} // the digits of the gate before the exit
    }
    run(g,60);return g
  }
  const win=(level,way,most=0)=>{let seen=0;for(const h of [{},{tap:120,swap:180},{tap:12,swap:15}])for(let from=0;from<1000;from+=83){const g=play(level,way,{from,...h});if(g.result!=='win'||g.wary)seen++}assert(seen<=most,level.name+' '+seen);const g=play(level,way,{from:7});replayed(g);assert.equal(decode(encode({level,moves:g.log,ticks:g.tick,rules:g.rules})).moves.length,g.log.length)}
  const end=(level,way,want)=>{for(const mercy of [0,3])for(let from=0;from<1000;from+=83){const g=play(level,way,{from,mercy});if(want==='caught')assert.equal(g.result,want,level.name+' '+way+' '+from);else assert(!g.result&&[g.player.x,g.player.y].join()===want,level.name+' ends at '+[g.player.x,g.player.y])}}
  { // other digits for every attempt: only before the first step, and the replay knows them
    const l=missions[2],g=create(l);assert.equal(g.pin,l.pin);action(g,'mercy',1);action(g,'pin','582');action(g,'pin','913');assert.equal(g.pin,'582');assert.deepEqual(g.log,[[0,'mercy',1],[0,'pin','582']])
    g.pinPrompt=true;action(g,'pin',l.pin);assert(!g.unlocked);g.pinPrompt=true;action(g,'pin','582');assert(g.unlocked)
    assert.deepEqual(decode(encode({level:l,moves:g.log,ticks:9,rules:12})).moves,g.log);const old=create(l,11);action(old,'pin','582');assert.equal(old.pin,l.pin);const h=create(l);step(h);action(h,'pin','582');assert.equal(h.pin,l.pin)
  }
  {const l={name:'Wind',rows:['.......','#.###.#','S.....<','.......','..*...E']},to=r=>route(create(l,r),5,2).length;assert.equal(to(11),7);assert.equal(to(12),5)} // since rules 12 she does not see the wind
  for(const l of [wind6,pane,big]){assert.equal(validate(l),undefined);assert.deepEqual(decode(encode({level:l})).level,l)}
  const first=['S 3,9','S 2,10','S use 2,9','S 16,8','Z 6,2','Z 7,2','Z use 6,1']
  win(wind6,[...first,'Z 2,7','Z use 2,9','S 10,5','S ! 10,7 10,5','Z use 2,9','S 2,7','S use 2,9','S 9,1','S 12,1','Z 12,1'],3)
  end(wind6,[...first,'S 10,7'],'2,5') // past the open door, all the way
  { // Mission 14 is the same map. In its harder version one has to be in the hall before the wind is shut off. Also while a guard sleeps.
    const way=[...first,'Z 2,7','Z use 2,9','S 10,5','S ! 10,7 10,5','Z use 2,9','S 2,7','S use 2,9','S 9,1','S 12,1','Z 12,1'],m=missions[13],h=harder[13]
    same(m,wind6)
    const hard=['S 3,9','S 2,10','S use 2,9','Z 6,2','Z 7,2','Z use 6,1','S 2,5','Z use 6,1','S 16,8',...way.slice(6)]
    win(m,way,3);win(h,hard,3);end(m,[...first,'S 10,7'],'2,5')
    for(const l of [m,h]){assert.equal(validate(l),undefined);const g=play(l,l===m?way:hard,{rest:answering(l),mercy:3});assert.equal(g.result,'win',l.name+' with a sleeper')}
    const all=[];possible(create(h),undefined,all);assert(all.length>10);all.forEach((s,i)=>i%16||assert(possible(create(h),[s]),h.name+' stuck'))
  }
  const both=['Z 4,10','Z 3,11','Z use 2,11'];same(missions[14],pane)
  win(pane,[...both,'S 15,10','S 7,10','Z 2,2','Z 5,2','S use 2,11','Z use 2,1','Z 14,4','Z ! 14,1','Z ! 14,4','Z 5,1','S use 2,11','Z use 2,1','Z 3,11','Z 15,11','S 15,11'],3)
  end(pane,['Z 4,10','Z 3,11','S 7,10'],'caught');end(pane,[...both,'Z 2,2','Z 14,2'],'6,4');end(pane,[...both,'S 7,10','Z 2,2','S use 2,11','Z 14,2'],'caught')
  { // Mission 15 with its guard asleep: still not by the obvious way.
    const m=missions[14],rest=answering(m);assert.equal(rest.length,1)
    assert.equal(play(m,[...both,'S 15,10','S 7,10','Z 2,2','Z 5,2','S use 2,11','Z use 2,1','Z 14,4','Z ! 14,1','Z ! 14,4','Z 5,1','S use 2,11','Z use 2,1','Z 3,11','Z 15,11','S 15,11'],{rest,mercy:3,from:7}).result,'win')
    for(let from=0;from<1000;from+=83)assert.equal(play(m,['Z 4,10','Z 3,11','S 7,10'],{from,rest,mercy:3}).result,'caught')
  }
  const way8=['S use 12,1','S 7,4','Z 1,8','Z 2,1','S 7,14','Z 14,18']
  for(const h of [{},{tap:120,swap:180},{tap:12,swap:15}])for(let from=0;from<1000;from+=83)assert.equal(play(big,way8,{from,...h}).result,'win')
  replayed(play(big,way8));for(const w of [['Z 1,8'],['Z 14,18'],['S use 12,1','S 1,8']])end(big,w,'caught')
  // Nobody gets stuck: from every situation (of the two large ones from every twelfth) there is a way.
  for(const [l,n] of [[wind6,12],[pane,24],[big,1]]){const all=[];possible(create(l),undefined,all);assert(all.length>10);all.forEach((s,i)=>i%n||assert(possible(create(l),[s]),l.name+' stuck'))}
  // A gate that is shut stops the air and whoever flies in it, behind it is calm. A pane is fogged as a whole and clears again.
  {const g=create(wind6);g.plugged.add(38);assert.equal(air(g).draught.size,7);assert.deepEqual(carried(g,{x:12,y:5}),{x:11,y:5});assert.equal(carried(g,{x:10,y:5}),null);assert.equal(carried(g,{x:4,y:5}),null);g.plugged.add(290);assert.equal(air(g).draught.size,15)
    const p=create(pane),b=p.guards.find(b=>b.x===7&&b.y===6),up=()=>ray(p,{cx:7,cy:6},-Math.PI/2,3);assert.equal(up(),2.5);p.plugged.add(354);assert(up()<1);assert.equal(air(p).fog.size,17);p.plugged.clear();assert.equal(up(),2.5);assert(b)}
  // Everybody near turns to the big core, through walls, and back again.
  {const g=create(big),b=g.guards.find(b=>b.x===11&&b.y===4);action(g,'use',44);while(!loose(g))step(g);run(g,45);assert.equal(drawn(g,b),1);assert(Math.cos(b.angle-Math.atan2(g.player.y-b.cy,g.player.x-b.cx))>.999)
    assert.equal(drawn(g,g.guards.find(b=>b.y===13)),0);action(g,'use',44);assert(!loose(g));run(g,30);assert.equal(drawn(g,b),0)}
  // Power of the big core, two sources for one gate, both kinds of hatch, and the two places that end a level.
  const small={name:'x',cloak:false,links:[[3,1,1,1],[3,1,1,3]],rows:['...#.Z...','.M.G.....','.S.Q.....','.Fk#...K.','...#.....']}
  {assert.equal(validate(small),undefined);const g=create(small),open=()=>!solid(g,3,1),use=(x,y)=>{assert(action(g,'use',y*32+x)!==false);fly(g)};assert(open())
    use(1,1);assert(!open()&&loose(g));assert.equal(action(g,5,2),false);action(g,2,3);fly(g);use(1,3);assert(open());use(1,3);assert(!open())
    use(3,2);assert.equal(g.core.flap,67);assert.deepEqual(loose(g),{x:3,y:2});use(3,2);assert.equal(g.core.by,g.player);use(3,2);action(g,'swap');use(3,2);assert.equal(g.core.by,g.player);action(g,'swap');use(3,2);assert.equal(g.keys,0);assert(g.flaps.has(67))
    action(g,'swap');use(7,3);assert.equal(g.result,'win');replayed(g)}
  {const l={...small,goal:'home',rows:small.rows.map(r=>r.replace('K','U'))};assert.equal(validate(l),undefined);assert(validate({...l,goal:undefined}));assert(validate({...l,goal:'gate',gate:[0,0]}));assert(validate({...small,goal:'home'}));assert(validate({...small,rows:small.rows.map(r=>r.replace('M','.'))}))
    const r=t=>({name:'x',rows:small.rows.map(r=>r.replace('G','#').replace('Q',t))});assert.equal(validate(r('Q')),undefined);assert(validate(r('R')),'the big core does not fit through the narrow one')}
  for(const l of [wind6,pane,big,small]){const e=new Editor(l);e.configure(l.rows[0].length+1,l.rows.length,'417',false);assert.equal(validate(e.level),undefined,l.name+' in the editor');e.tool='#';e.paint({x:1,y:1},true);e.paint({x:6,y:16},true);validate(e.level);create(e.level);e.configure(6,6,'417',false);validate(e.level);create(e.level)}
  console.log('Proben 6 bis 8 win')
}
// Rules 11, trial levels 9 to 12: the big core that keeps every gate open, handed on through hatches, a pair that has to be parted
// again, and the tube behind a small room. Moves as above. Slow hands wait 1.5 seconds before every tap and every change.
{
  const [ninth,home,parted,porch]=proben.slice(8,12).map(p=>p.level),run=(g,n)=>{while(n-->0&&!g.result)step(g)}
  const settle=(g,ok)=>{for(let i=0;i<2500&&!g.result&&!ok();i++)step(g)},fly=g=>{for(let still=0,i=0;still<3&&i++<4000&&!g.result;){step(g);still=g.path.length||g.other.path.length?0:still+1}}
  const play=(level,way,{from=0,mercy=0,past=false,tap=90,swap=90,rest=[]}={})=>{
    const g=create(level),go=n=>run(g,n);let who='S'
    if(mercy)action(g,'mercy',mercy);for(const n of rest)action(g,'rest',n);if(past)action(g,'past',1);go(from)
    for(const m of way){
      if(g.result)break
      if(m==='home')settle(g,()=>!g.guards.some(b=>b.trip&&!b.tie))
      else if(m[0]==='=')settle(g,()=>g.guards.filter(b=>b.tie).length>=2*m[1])
      else if(m[0]==='~')go(+m.slice(1))
      else{
        const [w,a,b]=m.split(' '),[x,y]=(b||a).split(',').map(Number)
        if(w!==who){go(swap);action(g,'swap');who=w}
        go(tap);if(g.result)break
        if(action(g,...b?['use',y*32+x]:[x,y])===false)break // before a gate that is shut
        fly(g)
      }
    }
    go(460);return g
  }
  const hands=[{},{tap:120,swap:180},{tap:12,swap:15}],moments=[...Array.from({length:12},(_,i)=>i*29),...Array.from({length:12},(_,i)=>i*17+3)]
  const wins=(level,way,more={})=>{for(const from of moments)for(const h of hands){const g=play(level,way,{from,...h,...more}),what=level.name+' '+way+' '+from+JSON.stringify(h);assert.equal(g.result,'win',what);assert.equal(g.wary,0,what)}
    const g=play(level,way,{from:7,...more});replayed(g);assert.deepEqual(decode(encode({level,moves:g.log,ticks:g.tick,rules:g.rules})).moves,g.log)}
  // Never won, slow or quick, with the greatest help too. `ends`: how, 'caught' or 'open' (before a gate that is shut).
  const never=(level,way,ends,more={})=>{for(const from of moments)for(const h of [{},{tap:12,swap:15,mercy:3}]){const g=play(level,way,{from,...h,...more});assert.equal(g.result||'open',ends,level.name+' '+way+' '+from+JSON.stringify(h))}}
  for(const l of [ninth,home,parted,porch]){assert.equal(validate(l),undefined);assert.deepEqual(decode(encode({level:l})).level,l)}
  // 9: with the core in its place every gate is open, the window of the three guards too. It has to go back in half way.
  wins(ninth,['S use 1,9','Z 17,4','Z 18,4','Z use 7,4','S 1,5','Z use 7,4','Z 17,4','S use 2,4','Z 17,7','S use 2,4','Z use 17,8','S use 1,0'])
  never(ninth,['S use 1,9','S use 1,0'],'open') // the obvious plan
  never(ninth,['Z 18,4','Z 7,5'],'caught') // the small one first, as long as everything is open
  never(ninth,['S use 1,9','Z 18,4','S use 1,9','Z use 17,8','S use 1,9','S use 1,0'],'open')
  never(ninth,['S use 1,9','Z 18,4','Z use 7,4','S 1,5','Z use 7,4','S use 2,4','Z 18,4'],'caught')
  never(ninth,['S use 1,9','Z 18,4','Z use 7,4','S use 2,4','S use 2,4','S use 1,0'],'open')
  // 10: the core may lie in the second hatch, in the third it is too far away: the other one has to be past the guards before.
  const one=['S 1,0','S use 2,0','Z 3,0','Z use 2,0','Z 4,3','S 1,8'],two=['Z 9,5','Z use 9,6','Z 4,11','Z 9,7','Z use 9,6'],last=['Z 10,13','Z use 10,14','S 10,15','S use 10,14','S use 6,16']
  wins(home,[...one,...two,'Z 4,12','S 2,15',...last])
  wins(home,[...one,...two,'Z 10,13','Z use 10,14','Z use 10,14','Z 4,12','S 2,15',...last]) // laid in too early and taken out again
  for(const w of [['S 1,8'],['S 1,0','S use 2,0','S 1,8'],['Z 4,9'],[...one,'Z 4,9'],[...one,...two,'Z 10,13','Z use 10,14','S 2,15'],[...one,...two,'S 2,15'],...[[9,7],[9,10],[7,11],[4,12]].map(p=>[...one.slice(0,4),...two,'Z '+p,'S 2,15'])])never(home,w,'caught')
  {const g=create(home);assert.equal(g.core.by,g.player);assert(validate({...home,carry:undefined}));assert(validate({...home,rows:home.rows.map(r=>r.replace('Z','M'))}));assert(validate({...home,carry:1}))}
  // 11: it is always the same one that comes to look. Both orders, and the way that parts nothing: called while the first is still on its way.
  const end=['S 2,8','Z 6,8'],thought=['S 4,8','S 4,11','Z 5,2','=1','home','S 2,1','=2',...end]
  wins(parted,['S 2,1','=1','Z 5,2','~400',...thought]);wins(parted,['Z 5,2','=1',...thought])
  for(const w of [end,['Z 6,8','S 2,8'],['S 2,1','=1',...end],['Z 5,2','=1','Z 6,8','S 2,8'],['S 2,1','Z 5,2','~600',...end],['Z 5,2','S 2,1','~600',...end]])never(parted,w,'open')
  // Whoever is seen there flies home, what the guards do stays: the thought still has to be had, and it can be had afterwards.
  for(const w of [['S 4,8','~700',...thought],['S 2,8',...thought]])for(const from of moments){const g=play(parted,w,{from});assert.equal(g.result,'win',w+' '+from);assert(g.events.includes('shy'),w+' '+from)}
  for(const w of [['S 2,1','=1',...end,'~100',...end,'~100',...end],[...end,'~100',...end,'~100',...end]])never(parted,w,'open')
  {const g=create(parted);let turns=0;const a=g.guards.filter(b=>b.stare).map(b=>b.angle);run(g,700);g.guards.filter(b=>b.stare).forEach((b,i)=>turns+=Math.abs(b.angle-a[i]));assert.equal(a.length,2);assert.equal(turns,0,'those behind the panes keep looking at the levers')}
  {const l={...parted};delete l.split;assert.equal(validate(l),undefined);let n=0;for(const from of moments)n+=play(l,['Z 5,2','=1',...thought],{from}).result==='win';assert.equal(n,0,'only with `split` a pair is parted')}
  // Three seconds beside the lower lure harm nobody.
  for(const from of moments){const h=create(parted);run(h,from);action(h,4,8);while(!h.lure)step(h);run(h,180);assert(!h.wary&&!h.result,'three seconds at the lower lure '+from)}
  // 12: nobody comes through the door without the call, nobody is caught in front of it, and whoever is through begins behind it.
  const tube=['S 2,3','S use 1,1','Z 1,5','Z use 0,3','S 10,6','Z use 1,1','Z use 0,3','S 17,4','S use 17,2','S 10,6','Z use 0,3','Z use 1,6','S use 12,6']
  wins(porch,['S 8,12','S 2,5',...tube]);wins(porch,tube,{past:true})
  { // Missions 16 and 17 are the same maps. In 16 a guard may sleep, the thought stays; in 17 nobody can be spared.
    same(missions[15],porch);same(missions[16],parted);assert.deepEqual(answering(missions[16]),[])
    const m=missions[15],rest=answering(m);assert.equal(rest.length,1)
    wins(m,['S 8,12','S 2,5',...tube],{rest});wins(m,tube,{rest,past:true})
    for(const w of [[...tube.slice(0,5),'S 17,4','S use 17,2'],[...tube.slice(0,6),'S 17,4'],['S 17,4']])never(m,w,'caught',{past:true,rest})
    for(const w of [['S 2,5']])for(const from of moments){const g=play(m,w,{from,rest});assert(!g.result&&!tried(g),'the small room without its call '+from)}
  }
  for(const from of moments)for(const w of [['S 2,5'],['S 8,12','~900']]){const g=play(porch,w,{from});assert(g.events.includes('shy')&&!g.result&&!g.wary&&!tried(g),w+' '+from)}
  for(const w of [[...tube.slice(0,5),'S 17,4','S use 17,2'],[...tube.slice(0,6),'S 17,4'],['S 17,4'],[...tube.slice(0,6),'Z use 1,6','S 17,4']])never(porch,w,'caught',{past:true})
  {const g=create(porch);assert(!tried(g));action(g,'past',1);assert(tried(g));assert.deepEqual([g.player.x,g.player.y,g.other.drone.x,g.other.drone.y],porch.porch.to.flat())}
  // Nobody gets stuck.
  for(const [l,n] of [[ninth,1],[home,1],[porch,1]]){const all=[];possible(create(l),undefined,all);assert(all.length>5,l.name+' '+all.length);all.forEach((s,i)=>i%n||assert(possible(create(l),[s]),l.name+' stuck'))}
  for(const l of [ninth,home,parted,porch]){const e=new Editor(l);e.configure(l.rows[0].length+1,l.rows.length,'417',false);assert.equal(validate(e.level),undefined,l.name+' in the editor');for(const k of ['carry','split','porch','again','stare'])assert.deepEqual(e.level[k],l[k]);e.tool='#';e.paint({x:1,y:1},true);e.paint({x:3,y:4},true);validate(e.level);create(e.level);e.configure(6,6,'417',false);validate(e.level);create(e.level)}
  console.log('Proben 9 bis 12 win')
}
// Flights with stops from a place at many moments: how many of a hundred arrive. g is prepared by `set`.
// Where nobody arrives the same is tried with the greatest help.
function flights(...a){const n=flown(0,...a);return n||flown(3,...a)}
function flown(help,level,set,from,ways,step_=29,n=58){
  let ok=0,all=0
  for(const way of ways)for(let i=0;i<n;i++){
    const g=start(level,help);g.tick=1000+i*step_;[g.player.x,g.player.y]=from;set(g)
    for(const [x,y,wait] of way){assert(action(g,x,y)!==false,level.name+' no way to '+[x,y]);do step(g);while(g.path.length&&!g.result);for(let k=0;k<(wait||0)&&!g.result;k++)step(g)}
    all++;if(!g.result||g.result==='win')ok++
  }
  return Math.ceil(ok/all*100-.5*(ok/all>.5))
}
const field=(x,y)=>y*32+x,stops=(a,b,y,to)=>[[to],...Array.from({length:b-a+1},(_,i)=>[0,40,90,150].map(w=>[[a+i,y,w],to])).flat()]
const strip=(y,a,b)=>Array.from({length:b-a+1},(_,i)=>[[a+i,y],[a+i,y-1]]).flat() // a corridor and the row of gates above it
const flip=q=>q.map(e=>Array.isArray(e[0])?flip(e):[e[1],e[0],...e.slice(2)]) // a map laid the other way round
const asleep=(level,g)=>{g.guards[answering(level)[0]].asleep=1}
{ // The seventh: guards look through the gate that is open. Through its own arm nobody comes at any moment, crosswise always.
  const m=missions[6],L=[3,9],R=[3,12]
  for(const tired of [false,true]){
    const set=f=>g=>{g.open=true;g.plugged.add(field(...f));if(tired)asleep(m,g)}
    assert.equal(flights(m,set(L),L,flip(stops(4,7,7,[1,7]))),0,'left arm, left gate');assert.equal(flights(m,set(L),[7,1],[[L]]),0,'back')
    assert.equal(flights(m,set(R),R,flip(stops(15,18,7,[20,7]))),0,'right arm, right gate');assert.equal(flights(m,set(R),[7,20],[[R]]),0,'back')
    assert.equal(flights(m,set(R),R,[[[7,1],R],[[7,0]]]),100,'crosswise to the left');assert.equal(flights(m,set(L),L,[[[7,20],L]]),100,'crosswise to the right')
    const core=flights(m,set(R),R,[[[10,11],R]],7);assert(tired?core===100:core>60&&core<90,'the core at the bottom '+core)
  }
  // Trying out the sockets is not enough: without the light one time in or out would do, with it five.
  assert.equal(knot(m).least,1)
  assert.deepEqual(knot(m,g=>[...g.plugged.has(field(...L))?flip(strip(7,3,7)):[],...g.plugged.has(field(...R))?flip(strip(7,15,19)):[]]),{least:5,states:8,stuck:0})
  assert.equal(action(create(m),'use',field(3,2)),false)
  // One charge in, the core fills it, the next one out: with a cloak one time in would be enough.
  assert.equal(m.cloak,false);assert.equal(harder[6].cloak,false)
}
// A lure lies flat too: whoever does not see the plate has no idea what is possible.
{ // Trial levels 13 to 15: other versions of missions 4, 10 and 12, in several stages. No help, the cloak untouched, every window is close to three seconds or longer.
  const [three,twice,held]=proben.slice(12,15).map(p=>p.level),run=(g,n)=>{while(n-->0&&!g.result)step(g)},near=(g,x,y)=>g.player.x===x&&g.player.y===y
  for(const l of [three,twice,held]){assert.equal(validate(l),undefined,l.name);assert.deepEqual(decode(encode({level:l})),{level:l});assert(possible(create(l)),l.name)}
  // 13: whatever sign comes first, all three can be had, and only then the gate has its digits.
  for(const signs of [[[2,13],[2,1],[8,7]],[[8,7],[2,13],[2,1]],[[2,1],[8,7],[2,13]]]){
    let g=create(three);action(g,'pin','582')
    const moves=solve(three,[...signs,[13,1],[1,8],[13,10]]);assert(moves,'no way: '+signs)
    for(const [i,[t,x,y]] of moves.entries()){while(g.tick<t&&!g.result)step(g);action(g,x,y);step(g);if(!i)assert(g.known.size<3&&!g.note)}
    while(g.path.length&&!g.result)step(g)
    assert.equal(g.known.size,3);assert(g.note);assert.equal(g.taken.size,2)
    for(const [x,y] of [[13,11],[13,14],[12,15]]){let good=null
      for(let w=0;w<700&&!good;w+=6){const h=structuredClone(g);run(h,w);action(h,x,y);while(h.path.length&&!h.result&&!h.pinPrompt)step(h)
        if(h.pinPrompt){action(h,'pin','417');assert(!h.unlocked);action(h,x,y);while(h.path.length&&!h.pinPrompt)step(h);action(h,'pin','582');assert(h.unlocked);action(h,x,y);while(h.path.length&&!h.result)step(h)}
        const e=structuredClone(h);run(e,60);if(h.result==='win'||h.result!=='caught'&&!h.wary&&near(h,x,y)&&e.result!=='caught')good=h}
      assert(good,'behind the gate '+[x,y]);g=good}
    assert.equal(g.result,'win');assert.equal(g.wary,0);replayed(g)
  }
  {const go=(from,to)=>{const all=[];for(let i=0;i<270;i++){const g=create(three);g.unlocked=true;run(g,i*4);for(const o of g.objects)if(o.t==='*')g.taken.add(field(o.x,o.y));Object.assign(g.player,{x:from[0],y:from[1]});action(g,...to);while(g.path.length&&!g.result)step(g);all.push(g.result!=='caught'&&!g.wary?'x':'.')}return all.join('').split('.').slice(1,-1).filter(Boolean).map(w=>w.length*4)}
   for(const [a,b] of [[[13,12],[13,14]],[[13,14],[12,15]],[[13,14],[13,12]]]){const w=go(a,b);assert(Math.min(...w)>=164,a+' > '+b+' '+w)}}
  // 14: past the guard before the shelf only while the lure calls, on the way in and on the way out.
  {const past=(from,to,call,wait)=>{let n=0;for(let i=0;i<40;i++){const g=create(twice);run(g,i*29);Object.assign(g.player,{x:from,y:2});if(call){action(g,call,2);while(g.path.length&&!g.result)step(g);run(g,wait)}action(g,to,2);while(g.path.length&&!g.result)step(g);run(g,20);n+=g.result!=='caught'&&!g.wary}return n}
   assert.equal(past(9,4),0);assert.equal(past(4,9),0)
   for(const wait of [0,90,180])assert(past(10,4,11,wait)===40,'called, then in after '+wait)
   assert.equal(past(4,8,3,30),40,'out')
   let g=create(twice)
   for(const m of [[17,7],[9,7],[2,9],[4,13],[9,9,1],[9,5],[11,2],[4,3],[3,3],[3,2],[8,2],[9,5],[9,7],[9,9,1],[18,12,1],[16,15],[18,12,1],[18,10]]){let good=null
     for(let w=0;w<700&&!good;w+=6){const h=structuredClone(g);run(h,w);if(h.result||h.wary)break;action(h,...m[2]?['use',field(m[0],m[1])]:m);while(h.path.length&&!h.result)step(h);run(h,18);if(!h.wary&&(h.result==='win'||!h.result&&!h.alarm))good=h}
     if(!good){const list=solve(twice,[m],24,structuredClone(g));assert(list,'no way to '+m);good=structuredClone(g);for(const [t,x,y] of list){while(good.tick<t&&!good.result)step(good);action(good,x,y);step(good)}while(good.path.length&&!good.result)step(good);assert(!good.result&&!good.wary,'caught on the way to '+m)}
     g=good}
   assert.equal(g.result,'win');assert.equal(g.wary,0);replayed(g);console.log(twice.name,g.tick)}
  // 15: the digits are dark unless the other one stands on them, and the gate takes nothing then.
  {const first=[['Z',0,6],['Z',1,4],['Z',2,6,1],['Z',18,3]],dark=pair(held,first.slice(0,3));assert(dark);action(dark,'swap');action(dark,1,1);while(!dark.pinPrompt&&dark.tick<9000)step(dark);action(dark,'pin',dark.pin);assert(!dark.unlocked)
   const end=pair(held,[...first,['S',1,1],['Z',17,7],['Z',17,4],['Z',9,4],['Z',10,7],['Z',9,4],['Z',18,6],['Z',16,5,1],['S',2,6,1],['S',2,1,1],['Z',7,4],['S',2,1,1],['S',2,6,1],['Z',0,1],['S',0,1]])
   assert.equal(end?.result,'win');assert.equal(end.wary,0);replayed(end);console.log(held.name,end.tick)
   const dead=[];possible(create(held),undefined,dead);const shut=dead.filter(s=>!possible(create(held),[s]));console.log('states',dead.length,'without a way out',shut.length);assert.equal(shut.length,0)}
}
{ // Rules 13: a guard that freezes goes to the big core as near as walls let it, presses the switch it stands on and flies home without it.
  const m=proben[15].level,big=m.rows.findIndex(r=>r.includes('M'))*32+m.rows.find(r=>r.includes('M')).indexOf('M'),wait=(g,n)=>{while(n-->0&&!g.result)step(g)},fly=g=>{let n=0;while((g.path.length||g.other.path.length)&&!g.result&&n++<3000)step(g)}
  const run=(taps,lead)=>{const g=create(m);wait(g,lead);for(const t of taps){if(t.length===1&&typeof t[0]==='number')wait(g,t[0]);else if(t.length===1)action(g,t[0],null);else action(g,...t);fly(g)}wait(g,200);return g}
  const one=[['use',big],[15,5],[150],[15,1],[150]],two=[[15,15],[330],[11,15],[330],[15,15],[60],[15,11],[250],[15,13],[250]],end=[['swap'],[14,18],['swap'],[13,18]]
  assert.equal(validate(m),undefined);assert(create(m).guards.filter(b=>b.cold).length===2)
  for(const lead of [0,61,333]){assert.equal(run(one,lead).switches.size,1);assert.equal(run([...one,...two],lead).switches.size,2)}
  const straight=run([['use',big],[12,15],[600]],0);assert.equal(straight.switches.size,0,'past the wall it stays in its corner')
  const left=[[5,1],[60],['swap'],[5,0],[3,1],['cloak'],[1,8]],won=run([...one,...two,...left,...end],0);assert.equal(won.result,'win');replayed(won);console.log(m.name,won.tick)
  assert.notEqual(run([...one,...left,...end],0).result,'win','one of the two is not enough')
  // Rules 17: two guards look into the corridor to the left switch, and wherever the core is held, one of them still does. Only the cloak
  // helps, and only in the warmth of the core: in the cold rime shows her outline within a fifth of a second.
  const pass=(at,cloak,help=0,lead=0)=>{
    const g=start(m,help),q={x:3,y:at&&at[0]===3&&at[1]===1?0:1};g.tick=lead
    if(at){g.core.at=null;Object.assign(g.player,{x:at[0],y:at[1]});g.core.by=g.player}
    const first=g.player;action(g,'swap');Object.assign(g.player,q);if(at)g.core.by=first
    wait(g,60);if(cloak){g.cape.found=true;g.charge=1;action(g,'cloak')}
    action(g,1,8);for(let n=0;g.path.length&&!g.result&&n<900;n++)step(g);return !g.result
  }
  for(const help of helped){
    assert(!pass(null,0,help)&&!pass(null,1,help),'without the core')
    for(let y=0;y<2;y++)for(let x=0;x<17;x++){assert(!pass([x,y],0,help),'without the cloak '+[x,y]);assert.equal(pass([x,y],1,help),x<9,'with it '+[x,y])}
  }
  for(let lead=0;lead<400;lead+=13)assert(pass([5,0],1,0,lead),'start '+lead)
  { // It lies on the floor, holds nobody up, and it is never lost: in the warmth it fills again, in the cold it does not.
    const g=create(m);assert.deepEqual([g.charge,g.cape.found],[0,false]);action(g,'cloak');assert(!g.cloak)
    action(g,'swap');action(g,5,0);fly(g);assert(g.cape.found&&g.charge===1);g.guards.length=0
    action(g,'cloak');const rimed=[];while(g.cloak&&rimed.length<300){step(g);rimed.push(g.cape.rime)}
    assert(rimed[11]>.99&&rimed.length<146);wait(g,600);assert.equal(g.charge,0)
    g.core.at=null;g.core.by=g.other.drone;Object.assign(g.other.drone,{x:7,y:1});wait(g,200);assert.equal(g.charge,1)
    action(g,'cloak');wait(g,60);assert.equal(g.cape.rime,0);action(g,'swap');wait(g,20);assert(g.cape.rime===1,'whoever carries the core is never hidden')
    assert.equal(create(m,16).cape,undefined)
  }
}
{ // Missions 18 to 20. A plan: who, "use" for a tap on a place or a hatch, where; "wait" ticks. Waits until everybody has arrived.
  const flown=(m,plan,{lead=0,pause=60,help=0}={})=>{
    const g=start(m,help);let who='S';const wait=n=>{while(n-->0&&!g.result)step(g)}
    wait(lead)
    for(const s of plan){
      if(g.result)break
      const [w,...c]=s.split(' ');if(w==='wait'){wait(+c[0]);continue}
      if(w==='glass'){for(let i=0;i<900&&misted(g,0)!==(c[0]==='blind');i++)wait(1);continue}
      if(w!==who){wait(pause);action(g,'swap');who=w}
      wait(pause);if(g.result)break
      if(c[0]==='!'){ // in the back of a patrol: looks until the way to the socket and out of the light again was free for a second, then goes
        const [u,v]=c.slice(2).map(q=>q.split(',').map(Number)),run=g=>{let i=0;do{step(g);i=g.path.length||g.other.path.length?0:i+1}while(i<3&&!g.result)}
        const dash=g=>{action(g,'use',u[1]*32+u[0]);run(g);for(let i=0;i<pause&&!g.result;i++)step(g);action(g,...v);run(g);return !g.result&&!g.alarm&&!g.wary}
        for(let n=0,k=0;n<10&&k<400;k++){n=dash(structuredClone(g))?n+1:0;wait(6)}
        dash(g);continue
      }
      const [x,y]=c.at(-1).split(',').map(Number)
      if((c[0]==='use'?action(g,'use',y*32+x):action(g,x,y))===false)return {...g,result:'no way'}
      for(let i=0;i<3&&!g.result;){wait(1);i=g.path.length||g.other.path.length?0:i+1}
    }
    wait(120);return g
  }
  const leads=[0,29,87,174,319,638],every=(m,plan,want,o={})=>{for(const lead of leads)for(const help of want==='win'?[0]:helped){const g=flown(m,plan,{...o,lead,help});assert(want==='win'?g.result==='win'&&g.alarm===0:g.result!=='win',m.name+' '+plan+' '+[lead,help,g.result])}}
  { // 18: gates need the core in a place, the glass needs the cold without it. No state without a way out.
    const m=missions[17],over=['S use 1,9','glass blind','Z 18,4','S use 1,9'],home=['Z 17,7','S use 1,9','Z ! use 17,9 17,7','S 1,5','Z ! use 17,9 17,7','S use 2,4','Z 17,4','S use 2,4','glass blind','Z use 7,4','S use 1,0'],all=[]
    assert.equal(validate(m),undefined);assert(possible(create(m)));possible(create(m),null,all);assert(all.length>100)
    for(const pause of [0,60,90])every(m,[...over,...home],'win',{pause}) // slow hands too: 1.5 seconds on the socket
    replayed(flown(m,[...over,...home]))
    for(const w of [['Z 18,4'],['S use 1,9','S use 1,0'],['S use 1,9','Z 5,2','S use 1,9','glass clear','Z 16,2'],[...over,'glass clear','Z 6,4']])every(m,w,'lost')
    const g=create(m);for(let i=0;i<400;i++)step(g);assert.equal(g.ice,0);assert(!misted(g,0))
    const old=create(m,13);assert.equal(old.ice,undefined,'older flights know no frost')
  }
  { // 19 is trial level 16. 20: the core has to be fetched from the left hatch again, and the one that freezes led away from the switch first.
    same(missions[18],proben[15].level)
    const m=missions[19],down=['S use 4,1','S 1,7','S use 2,6','Z 10,5'],fetch=['S use 4,1','S use 10,1','Z use 10,1'],join=['Z 6,6','S 0,7'],over=['Z use 5,7','S use 5,7'],back=['S use 5,7','Z use 5,7'],end=['S 0,11','wait 300',...back,'Z 8,6','wait 300','Z use 5,14'],all=[]
    assert.equal(validate(m),undefined);possible(create(m),null,all);assert(all.length>100&&all.every(s=>possible(create(m),[s])),'no state without a way out')
    for(const pause of [5,60,180])every(m,[...down,...fetch,...join,...over,...end],'win',{pause})
    replayed(flown(m,[...down,...fetch,...join,...over,...end]))
    for(const w of [['S 0,7'],['S use 10,1','S 0,7'],['S use 4,1','S 1,7','S use 2,6','Z use 4,1','Z 10,5'],[...down,...fetch,'S 0,7'], // the right hatch is too far, nobody passes with the core, and it has to stand beside the left wall
      [...down,...fetch,...join,'Z 8,6','wait 300','Z 8,11','wait 300','Z use 5,14'],[...down,...fetch,...join,...over,...back,'Z 8,6','wait 300','Z use 5,14']])every(m,w,'lost')
    const g=flown(m,[...down,...fetch,...join,...over,'S 0,11','wait 300']),b=g.guards.find(b=>b.cold);assert.deepEqual([b.cold.x,b.cold.y,!!g.open],[2,11,false])
    for(const lost of [['Z 8,11','wait 300'],['Z 10,11','wait 400'],['Z use 5,7','wait 300','Z use 5,7']])every(m,[...down,...fetch,...join,...lost,...over,...end],'win') // wherever it was drawn before, the way stays open
  }
}
for(const m of [...missions,...Object.values(harder),...proben.filter((_,i)=>i!==4).map(p=>p.level)])m.rows.forEach((row,y)=>[...row].forEach((t,x)=>assert(t!=='L'||!'#BGD'.includes(m.rows[y+1]?.[x+1]||' '),m.name+': lure '+[x,y]))) // the fifth stays as it was flown, 34 times without a win
// A socket lies flat on the floor: nothing high may stand right in front of it, and before a switch no crate.
// Nor before a lever: the light that falls on it has to be seen (nine of the first eighteen flights ended at one that looked dark).
for(const {level:m} of proben)m.rows.forEach((row,y)=>[...row].forEach((t,x)=>assert(t!=='h'||!'#BGD'.includes(m.rows[y+1]?.[x+1]||' '),m.name+': lever '+[x,y])))
for(const m of [...missions,...Object.values(harder)])m.rows.forEach((row,y)=>[...row].forEach((t,x)=>{const f=m.rows[y+1]?.[x+1]||' ';assert(t!=='F'||!'#BGD'.includes(f),m.name+': socket '+[x,y]);assert(t!=='A'||f!=='B',m.name+': switch '+[x,y])}))
{ // Every harder version is the map of its mission and something on top (asked for): what may differ is listed here, [x,y] in the order of the rows.
  const more={3:[[5,0]],5:[[7,2]],6:[[12,0],...[2,3,4,5,6].flatMap(y=>[[9,y],[10,y]]),[9,12],[7,17],[7,20],[7,21]],9:[[6,5],[22,5]],11:[[11,9],[11,10]],13:[[2,6]]}
  for(const i in harder){const a=missions[i],b=harder[i],put=[];assert.equal(a.rows.length,b.rows.length)
    a.rows.forEach((r,y)=>[...r.padEnd(24)].forEach((t,x)=>{if(t!==(b.rows[y][x]||' '))put.push([x,y])}))
    assert.deepEqual(put,more[i],b.name);for(const o of a.backs||[])assert(b.backs.some(q=>q.join()===o.join()),b.name)
    for(const c of a.links||[])assert(b.links.some(q=>q.join()===c.join()),b.name)}
}
{ // The harder seventh: the gate before the last core and a window over the way home hang on one socket, its key lies with the cores.
  // Seven times in or out instead of five. Who leaves it in is seen on the way home, whatever the guard does.
  const m=harder[6],L=[3,9],R=[3,12],N=[9,12],on=(g,p)=>g.plugged.has(field(...p)),flip=a=>a.map(([x,y])=>[y,x]),two=g=>[...on(g,L)?flip(strip(7,3,7)):[],...on(g,R)?flip(strip(7,15,19)):[]],no=g=>[...two(g),...on(g,N)?[2,3,4,5,6].map(y=>[11,y]):[]]
  const k=knot(m,no);console.log(m.name,k);assert.deepEqual(k,{least:7,states:18,stuck:0})
  assert.equal(knot(m,two).least,6,'the window is worth one')
  const home=(open,help,t)=>{const g=start(m,help);g.guards=g.guards.filter(b=>b.t>'3');g.tick=t;g.open=true;for(const p of [R,...open?[N]:[]])g.plugged.add(field(...p));for(const o of g.objects)if(o.t==='A')g.switches.add(field(o.x,o.y));Object.assign(g.player,{x:7,y:8});action(g,14,6);do step(g);while(g.path.length&&!g.result);return !g.result}
  for(const help of helped)for(let t=0;t<420;t+=7){assert(!home(true,help,t),'past the open window '+t);assert(home(false,help,t),'past the closed one '+t)}
}
{ // The eighth: with the big gate open nobody passes, and seven times in or out are needed instead of five: each key works in two places.
  const m=missions[7],R=[17,9],L=[3,10],I=[3,2],set=g=>{g.plugged.add(field(...R));g.plugged.add(field(...L))},shut=g=>g.plugged.add(field(...L))
  const front=create(m);front.plugged.add(field(...R))
  const open=g=>g.plugged.add(field(...R))
  assert.equal(flights(m,open,R,stops(8,16,5,[4,4])),0,'in');assert.equal(flights(m,open,[4,4],stops(8,15,5,R)),0,'out')
  assert.equal(flights(m,open,R,[[[9,7]]]),0,'exit from the right');assert.equal(flights(m,open,[4,4],[[[9,7]]]),0,'exit from the left')
  assert.equal(flights(m,set,R,[[L,[2,3],[3,1],L,R]]),100,'round the back');assert.equal(flights(m,shut,R,[[[9,7]]]),100)
  assert.equal(knot(m).least,2);assert.deepEqual(knot(m,g=>g.plugged.has(field(...R))?strip(5,7,16):[]),{least:7,states:14,stuck:0})
}
{ // The old eighth, now in the bonus: with the gate open nobody gets home, with the gate closed always. And there is no cloak.
  const m=proben[16].level,home=(open,phase,help=0)=>{const g=start(m,help);g.tick=phase;if(open)g.plugged.add(8*32+3);Object.assign(g.player,{x:3,y:8});action(g,16,9);step(g);while(g.path.length&&!g.result)step(g);return !g.result}
  for(let phase=1000;phase<3100;phase+=7){assert(!home(true,phase)&&!home(true,phase,3),'open, start '+phase);assert(home(false,phase),'closed, start '+phase)}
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
  const m=missions[10],E=[20,13]
  assert.equal(validate(m),undefined);assert.deepEqual(decode(encode({level:m})).level,m);assert.equal(create(m).total,5)
  const run=(g,n=1)=>{for(let i=0;i<n&&!g.result;i++)step(g)},fly=(g,...a)=>{const ok=action(g,...a);step(g);while((g.path.length||g.other?.path.length)&&!g.result&&!g.pinPrompt)step(g);return ok}
  // Nobody passes it, and with less than three cores nothing happens.
  const g=create(m);assert.equal(route(g,16,8),null);assert.equal(action(g,...E),false);assert.equal(action(g,11,8),false)
  fly(g,'wake');assert.deepEqual([g.player.x,g.player.y],[10,8]);assert(g.events.includes('few')&&!g.other);action(g,'swap');assert(!g.other)
  // The whole mission with the way of a player: solve() finds the unseen ways of the one that flies, the other waits out of sight.
  const go=(...targets)=>{
    const s={...create(m),guards:structuredClone(g.guards),awake:g.awake,unlocked:g.unlocked,tick:g.tick,taken:g.taken};Object.assign(s.player,{x:g.player.x,y:g.player.y})
    const way=solve(m,targets,24,s);assert(way,'no way to '+targets)
    for(const [t,...a] of way){while(g.tick<t&&!g.result)step(g);action(g,...a)}
    while(g.path.length&&!g.result)step(g)
    run(g,8);assert(!g.result||g.result==='win',g.result)
  }
  // The sign hangs behind the empty guard, where both fly past: one guard's light lies between the digits and the gate.
  go([3,4],[10,8]);assert(!g.note&&!g.unlocked);assert.equal(g.taken.size,3);fly(g,'wake');assert(g.other&&g.events.includes('wake'));assert.deepEqual([g.other.drone.x,g.other.drone.y],[11,8])
  go([4,2],[17,13],[10,8]);assert.equal(g.taken.size,5);assert(g.other.ducked)
  go([16,7]);assert(g.note);go([16,8],[16,5],[16,1]);fly(g,17,1);assert(g.pinPrompt);action(g,'pin',m.pin);assert(g.unlocked)
  go(E);assert(!g.result,'one alone does not win');assert(g.events.includes('apart'))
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
  const straight=(from,awake,help,...way)=>{let n=0;for(let i=0;i<300;i++){const g=start(m,help);g.tick=1000+i*7;g.awake=awake;g.unlocked=true;Object.assign(g.player,{x:from[0],y:from[1]});for(const to of way)fly(g,...to);if(!g.result||g.result==='win')n++}return n/3}
  for(let y=0;y<14;y++)for(let x=0;x<8;x++)if('.S'.includes(m.rows[y][x])&&route(create(m),x,y)&&y>8){for(const help of helped){const n=straight([x,y],0,help,[17,13],[x,y]);assert(!n,'straight from '+[x,y]+' '+n)}}
  about(straight([16,8],1,0,E),45,85,'room at the exit')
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
// Two drones from the start (Z): switching at once, every one has her own key cores, a lure calls again and again.
{
  const l={name:'x',cloak:false,links:[[4,0,2,2]],rows:['S.kFG*','.....E','Z.F...']},g=create(l)
  assert.equal(validate(l),undefined);assert.deepEqual(decode(encode({level:l})).level,l)
  assert.equal(validate({...l,links:undefined}),undefined);assert.equal(create(l).cables.get(4),field(2,2));assert.equal(create({...l,links:undefined}).cables.get(4),3)
  const fly=(...a)=>{assert(action(g,...a)!==false);do step(g);while(g.path.length&&!g.result)}
  fly(2,0);assert.equal(g.keys,1);action(g,'swap');assert.equal(g.keys,0,'the key stays with the one that took it');assert.deepEqual([g.player.x,g.player.y],[0,2])
  fly('use',field(2,2));assert(g.events.includes('empty')&&!g.plugged.size);action(g,'swap');fly('use',field(2,2));assert(g.plugged.size===1&&route(g,5,0))
  fly(5,0);fly(5,1);assert(!g.result&&g.events.includes('apart'));action(g,'swap');fly(5,1);assert.equal(g.result,'win');replayed(g)
  for(const links of [null,{},[[4,0,2]],[[4,0,2,1]],[[3,0,2,2]],[['4',0,2,2]],[[4,0,2,2],[4,0,3,0]],[null]])assert(validate({...l,links}),JSON.stringify(links))
  assert(validate({name:'x',rows:['SZZ*E']}));assert(validate({name:'x',rows:['SZ***W*E']}));assert.equal(validate({name:'x',rows:['SZ*E']}),undefined)
  assert(validate({name:'x',rows:['S*E','   ','Z..']}),'both have to reach the exit');assert(validate({name:'x',rows:['SFG*','E.G.','Zk..'],links:[[2,0,1,0]]})===undefined)
  const calls=(rows,n)=>{const g=create({rows});let c=0;for(let i=0;i<n;i++){action(g,1,0);for(let k=0;k<400;k++)step(g);action(g,0,0);for(let k=0;k<40;k++)step(g)}return g.events.filter(e=>e==='lure').length}
  assert.equal(calls(['SL...*E'],3),1);assert.equal(calls(['SL..Z*E'],3),3)
}
{ // The twelfth, trial level 20 as well, rules 15: one key opens the gate at the far end of the corridor and puts the corridor under current. In one flies
  // with the wave, home only in the dark, when somebody else has pulled the key. Asked for: the current has to be needed.
  const m=missions[11],K=([x,y])=>y*32+x,A=[17,0],B=[3,3],C=[6,1],E=[13,2],W=[6,2],low=[15,8],high=[15,3],wires=Array.from({length:6},(_,i)=>[7+i,2]),up=[4,5,6,7].map(y=>[15,y])
  same(m,proben[19].level);assert.equal(validate(m),undefined);assert.deepEqual(decode(encode({level:m})).level,m)
  const go=(from,to,on,phase,help=0)=>{const g=start(m,help);g.guards=[];g.tick=2100+phase;Object.assign(g.player,{x:from[0],y:from[1]});g.plugged.add(K(B));if(on){g.plugged.add(K(A));g.since.set(K(A),1)}
    action(g,...to);let n=0;do step(g);while(g.path.length&&!g.result&&n++<900);return !g.result&&g.player.x===to[0]&&g.player.y===to[1]}
  const all=(...a)=>Array.from({length:210},(_,i)=>+go(a[0],a[1],a[2],i,a[3])).reduce((a,b)=>a+b)
  for(const help of helped){assert.equal(all(W,E,true,help),0,'home against the wave');assert.equal(all(high,low,false,help),0,'down the other one');assert(all(E,W,true,help)>90,'in with the wave');assert(all(low,high,false,help)>70)}
  assert.equal(all(W,E,false),210);assert.equal(all(E,W,false),210)
  for(const [a,b,dx,dy] of [[W,E,1,0],[high,low,0,1]]){ // no pause helps either: every field and every moment of the wave
    const g=create(m);g.plugged.add(K(A));g.since.set(K(A),1);const q=n=>[a[0]+dx*n,a[1]+dy*n],hot=(n,t)=>{g.tick=t+2100;const [x,y]=q(n);return at(m,x,y)==='T'&&trap(g,{x,y})<88},end=(b[0]-a[0])+(b[1]-a[1]),seen=new Set(),todo=Array.from({length:210},(_,t)=>[0,t]);let far=0
    while(todo.length){const [n,t]=todo.pop(),k=n*210+t%210;if(seen.has(k))continue;seen.add(k);far=Math.max(far,n);if(n>=end)continue
      if(!hot(n,t+1))todo.push([n,t+1])
      for(const d of [1,-1])if(n+d>=0&&Array.from({length:16},(_,i)=>i+1).every(i=>!hot(Math.round(n+d*i/16),t+i)))todo.push([n+d,t+16])}
    assert(far<end,'against the wave with pauses, as far as '+far)
  }
  for(let i=0;i<210;i+=7){ // the core goes in: a second of yellow before the first field strikes, too short to be through. Out again: dead at once
    const g=create(m);g.guards=[];g.tick=1000+i;g.keys=1;Object.assign(g.player,{x:A[0],y:A[1]});action(g,'use',K(A));step(g);assert(g.plugged.size)
    for(let n=0;n<SOON-2;n++){assert(wires.every(([x,y])=>trap(g,{x,y})>176));step(g)}for(let n=0;n<4;n++)step(g);assert(wires.some(([x,y])=>trap(g,{x,y})!==180))
    action(g,'use',K(A));step(g);assert(wires.every(([x,y])=>dead(g,{x,y})&&trap(g,{x,y})>=88))
  }
  { // A tap flies straight over a dead floor and around a live one.
    const l={name:'x',links:[[2,0,0,1]],rows:['S.T.*E','Fk....']},g=create(l),n=()=>route(g,4,0).some(p=>at(l,p.x,p.y)==='T');assert.equal(validate(l),undefined);assert(n());g.plugged.add(32);assert(!n())
    const e=new Editor(l);e.shift({x:2,y:0},{x:3,y:0});assert.deepEqual(e.level.links,[[3,0,0,1]])
    const plain=create({name:'x',rows:l.rows});assert(!plain.since&&!plain.cables.size);assert(!route(plain,4,0).some(p=>p.x===2&&p.y===0))}
  const on=g=>g.plugged.has(K(A)),no=g=>[...up,...on(g)?wires:[]],ride=g=>[[low,high],...on(g)?[[E,W]]:[]]
  // The current makes the puzzle: six times in or out, four without it, and whoever never flies while it is on gets nowhere.
  const k=knot(m,no,ride);assert.equal(k.least,6);console.log(m.name,k)
  assert(k.stuck<=2,'only when one waits at the exit with the second key while the other flies in without it')
  assert.deepEqual(knot(m),{least:4,states:77,stuck:0});assert.equal(knot(m,no,()=>[[low,high]]).least,Infinity,'nobody rides')
  assert.equal(knot(m,undefined,undefined,i=>i===1).least,4,'without current one of them does it all');for(const i of [0,1])assert.equal(knot(m,no,ride,j=>j===i).least,Infinity,'one of them alone')
  for(const help of helped)for(const rest of [[],answering(m)]){
    const begun=start(m,help);for(const n of rest)action(begun,'rest',n)
    const end=pair(m,[['Z',15,1],['Z',...A,1],['Z',...E],['Z',...W],['Z',0,0],['Z',3,6],['Z',...B,1],['S',4,10],['S',15,9],['S',...high],['Z',...B,1],['Z',...C,1],['Z',...W],['S',...A,1],['Z',16,3],['S',...A,1],['Z',21,4],['S',21,4]],{g:begun})
    assert.equal(end?.result,'win');assert(end.wary<=0);console.log(m.name,end.tick,end.result);replayed(end)}
}
{ // The tenth, trial level 21 as well, rules 16: guards that charge. Plugged in they fly to the wall, see nothing and nobody gets at their backs, pulled out
  // they fly home and look at the entrance. So one has to be inside when they wake, by the second socket.
  const m=missions[9],A=[2,11],B=[6,3],C=[15,3],key=(x,y)=>y*32+x
  same(m,proben[20].level);assert.equal(validate(m),undefined);assert.deepEqual(decode(encode({level:m})).level,m)
  for(const docks of [[[9,3,9,2]],[[0,0,9,1]],[[9,3,9,1],[11,3,9,1]]])assert(validate({...m,docks}),JSON.stringify(docks))
  const begin=(help,t=0)=>{const g=start(m,help);g.tick+=t;g.guards.find(b=>b.length).asleep=1;return g},fly=g=>{let n=0;do step(g);while(g.path.length&&!g.result&&n++<600);return g}
  for(const help of helped){
    for(let t=0;t<420;t+=3)for(const w of [[5,5],[12,2],B]){const g=begin(help,t);Object.assign(g.player,{x:10,y:8});action(g,...w);fly(g);for(let i=0;i<60&&!g.result;i++)step(g);assert.equal(g.result,'caught','in while they are awake '+t)}
    const g=begin(help);g.keys=1;Object.assign(g.player,{x:2,y:11});action(g,'use',key(...A));step(g);action(g,10,3);fly(g)
    assert(!g.result&&!g.guards.some(b=>b.dock&&b.asleep),'nobody gets there before they are at the wall');for(let i=0;i<300;i++)step(g);assert(!g.result&&g.guards.filter(resting).length===2&&!g.guards.some(b=>b.dock&&b.asleep))
    for(const b of g.guards.filter(resting)){action(g,Math.round(b.cx),Math.round(b.cy));fly(g);assert(!g.result&&!b.asleep,'the back is at the wall')}
  }
  // Every state that can be reached by taps without being noticed, cheapest first.
  for(const [m,many] of [[missions[9],5],[harder[9],8]]){ // the harder one: the last core is in the back of the guard at the exit, behind it a second socket for its station
  const name=g=>[[...g.plugged].sort(),[...g.taken].sort(),[...g.found],g.keys,g.guards.map(b=>+!!b.asleep).join(''),Math.round(g.player.x),Math.round(g.player.y)].join('|')
  const settle=g=>{for(let n=0;n<200&&!g.result;n++)step(g);return g},first=settle(create(m)),known=new Map([[name(first),0]]),back=new Map(),won=new Set(),rows=[[[name(first),first]]];let least=Infinity
  const aims=[...first.objects.filter(o=>'*kFE'.includes(o.t)),...first.guards.map((b,i)=>({t:'b',i})).filter(({i})=>first.guards[i].back)]
  for(let n=0;n<rows.length;n++)for(const [k,s] of rows[n]||[])if(known.get(k)===n)for(const q of aims){
    const b=q.t==='b'&&s.guards[q.i];if(b?b.asleep||resting(b):q.t==='*'?s.taken.has(key(q.x,q.y)):q.t==='k'&&s.found.has(key(q.x,q.y)))continue
    for(let w=0;w<(s.guards.every(b=>!b.length||b.asleep)?24:360);w+=24){ // once the patrol sleeps nothing there changes by waiting
      const g=structuredClone(s);for(let i=0;i<w&&!g.result;i++)step(g);if(g.result||g.wary)break
      if(!(b?action(g,Math.round(g.guards[q.i].cx),Math.round(g.guards[q.i].cy)):q.t==='F'?action(g,'use',key(q.x,q.y)):action(g,q.x,q.y)))break
      let i=0;while((g.path.length||b&&!g.guards[q.i].asleep)&&!g.result&&i++<900)step(g)
      if(g.result==='win'){won.add(k);least=Math.min(least,n);break}
      if(g.result||g.wary||i>900)continue
      settle(g);if(g.result||g.wary)continue
      const c=name(g),cost=n+(g.plugged.size!==s.plugged.size);(back.get(c)||back.set(c,[]).get(c)).push(k)
      if(!(known.get(c)<=cost)){known.set(c,cost);(rows[cost]||=[]).push([c,g])}
      break
    }
  }
  for(const k of won)for(const p of back.get(k)||[])won.add(p)
  console.log(m.name,'switchings',least,'states',known.size,'stuck',known.size-won.size);assert.equal(least,many);assert.equal(known.size,won.size,'nobody gets stuck')
  }
  const ways=[[m,[]],[m,answering(m)],[harder[9],[]]] // with the last guard asleep on the telephone its station is not needed
  for(const help of helped)for(const [m,rest] of ways){
    const g=start(m,help);let end,last=0,calm=0;for(const n of rest)action(g,'rest',n)
    const b=g.guards.find(b=>b.length);for(let n=0;n<9&&!b.asleep&&!g.result;n++){action(g,Math.round(b.cx),Math.round(b.cy));fly(g)} // the first back
    for(let i=0;i<60;i++)step(g)
    for(const w of [['use',...A],[15,2],['use',...B],['use',...A],[6,2],['use',...B],[9,3],[11,3],...rest.length?[]:[['use',...C]],...m===harder[9]?[['use',22,5],['use',...C],['use',22,5],[20,4]]:[[21,5]],[11,15]]){
      const to=w[0]==='use'?w.slice(1):w,had=g.taken.size;if(to[1]===15)calm=safe(g)
      w[0]==='use'?action(g,'use',key(w[1],w[2])):action(g,...w);let n=0;while(g.path.length&&!g.result&&n++<900)step(g);for(let i=0;i<(to[1]===5&&to[0]===21?0:260)&&!g.result;i++)step(g);if(g.taken.size>had)last=g.tick;end=w}
    assert.equal(g.result,'win',end+'');assert(g.wary<=0);replayed(g)
    assert(calm>300,'the happy bars have time '+calm);console.log(m.name,g.tick,'from the last core',((g.tick-last)/60).toFixed(1),'s, safe',(calm/60).toFixed(1),'s')
  }
  const e=new Editor(m),own=JSON.stringify(m);e.shift({x:11,y:3},{x:12,y:3});assert.deepEqual(e.level.docks[1],[12,3,11,1],'the charging point goes along with the guard')
  e.put(9,1,'.');assert.deepEqual(e.level.docks.map(d=>d[0]),[12,20]);assert(!e.level.links.some(c=>c[0]===9));assert.equal(JSON.stringify(m),own)
}
{ // The harder twelfth: the socket of the last gate opens one between the two drones as well. Eight times in or out instead of six.
  const m=harder[11],K=([x,y])=>y*32+x,A=[17,0],B=[3,3],C=[6,1],E=[13,2],W=[6,2],low=[15,8],high=[15,3],wires=Array.from({length:6},(_,i)=>[7+i,2]),up=[4,5,6,7].map(y=>[15,y])
  const on=g=>g.plugged.has(K(A)),no=g=>[...up,...on(g)?wires:[]],ride=g=>[[low,high],...on(g)?[[E,W]]:[]],k=knot(m,no,ride)
  console.log(m.name,k);assert.equal(k.least,8);assert(k.stuck<=2);for(const i of [0,1])assert.equal(knot(m,no,ride,j=>j===i).least,Infinity,'one of them alone')
  for(const help of helped)for(const nap of [[],answering(m)]){
    const begun=start(m,help);for(const n of nap)action(begun,'rest',n)
    const end=pair(m,[['Z',15,1],['Z',...A,1],['Z',...E],['Z',...W],['Z',0,0],['Z',3,6],['Z',...C,1],['S',4,10],['S',13,10],['Z',...C,1],['Z',...B,1],['S',15,9],['S',...high],['Z',...B,1],['Z',...W],['S',...A,1],['Z',...C,1],['Z',16,3],['S',...A,1],['Z',21,4],['S',21,4]],{g:begun})
    assert.equal(end?.result,'win');assert(end.wary<=0);console.log(m.name,end.tick,end.result);replayed(end)}
}
{ // The thirteenth: whoever calls is seen through the open gates. The key has to come out while she is in there.
  const m=missions[12],F=['use',field(2,5)],K=[3,7],L=[10,3],yard=[14,4],exit=[0,2]
  // Played with the hands of a child: 1.5 s to switch, 1 s before every tap.
  const play=(moves,tick,set=()=>{},from=[1,6],other=[14,7],pause=[90,60],help=0)=>{
    const g=start(m,help);g.tick=tick;Object.assign(g.player,{x:from[0],y:from[1]});Object.assign(g.other.drone,{x:other[0],y:other[1]});set(g)
    const run=n=>{for(;n>0&&!g.result;n--)step(g)}
    for(const a of moves){
      if(typeof a==='number'){run(a);continue}
      run(pause[a==='swap'?0:1]);if(g.result)break
      assert(action(g,...[a].flat())!==false,'no way to '+a);do run(1);while(g.path.length&&!g.result)
    }
    run(40);return g
  }
  const key=g=>{g.keys=1;g.found.add(field(...K))},tired=g=>{key(g);asleep(m,g)},open=g=>{g.found.add(field(...K));g.plugged.add(field(2,5))}
  const rob=[F,'swap',[11,3],'swap',F,[1,4],'swap',L,'swap',[4,3]],rest=[F,'swap',yard,'swap',F,L,'swap',[11,6],240,'swap',F,'swap',exit,'swap',exit]
  for(let i=0;i<30;i++){
    const t=1000+i*89,won=play([...rob,...rest],t,i%3?key:tired);assert.equal(won.result,'win','start '+t);assert.equal(won.wary,0)
    // The gates left open: called, seen. Called and run away, east or west: the hero comes too late or she is seen.
    for(const way of [['swap',L,'swap',[4,3]],['swap',L,yard,'swap',[4,3]],['swap',L,[7,3],'swap',[4,3]]])for(const help of helped){const g=play([...way,200],t,open,[1,4],[11,3],[60,30],help);assert(g.result==='caught'&&!g.taken.size,'gates open, start '+t)}
    // Alone in front of the first guard, or at the other one: never.
    for(const [a,o,b] of [[[1,4],yard,[4,3]],[[14,4],[1,4],[11,6]]])for(const help of helped)assert(!play([b,300],t,open,a,o,[90,60],help).taken.size,'without a call, start '+t)
  }
  // And with quick hands: the lure falls silent when the key goes in, or the heads would still be turned to her.
  for(const pause of [[15,15],[24,24],[30,30],[45,45],[60,45]])for(let i=0;i<30;i++){const won=play([...rob,...rest.filter(a=>typeof a!=='number')],1000+i*53,key,[1,6],[14,7],pause);assert.equal(won.result,'win','quick '+pause+' start '+i)}
  // The thief may take his time: four seconds after the call are enough for either guard, at every moment.
  for(let i=0;i<40;i++)for(const [p,o,to,n] of [[[1,4],L,[4,3],1],[yard,L,[11,6],4]]){
    const g=create(m);g.tick=1000+i*17;Object.assign(g.player,{x:p[0],y:p[1]});Object.assign(g.other.drone,{x:o[0],y:o[1]});g.other.still=300;g.lure={x:10,y:3,start:g.tick-240,until:g.tick+120}
    action(g,...to);do step(g);while(g.path.length&&!g.result);for(let k=0;k<400&&!g.result;k++)step(g);assert(g.guards[n].asleep&&!g.result&&!g.wary,'late, start '+i)
  }
  assert.equal(play([K],0,()=>{}).keys<2,true)
  // Nobody gets stuck: wherever the two are after the first theft and whoever has the key, there is a way. With both in the
  // west one flies past the lure first, while everything is shut.
  const robbed=f=>g=>{f(g);g.guards[1].asleep=1;g.taken.add(5000)},theirs=g=>{key(g);g.keys=0;g.other.keys=1},west=[[2,5],[4,3],[1,4],[0,2],[7,3],[11,3]]
  for(const a of west)for(const b of west){
    const on=['swap',[11,3],'swap',[1,4],360,...rest]
    assert.equal(play(on,1100,robbed(key),a,b).result,'win','key in hand, from '+a+' and '+b)
    if((a[0]+b[0])%2)continue
    assert.equal(play([F,...on],1100,robbed(open),a,b).result,'win','plugged, from '+a+' and '+b)
    assert.equal(play(['swap',[1,4],'swap',[1,4],360,'swap',F,'swap',F,...on],1100,robbed(theirs),a,b).result,'win','the other one has it, from '+a+' and '+b)
  }
  for(const a of west)for(const b of [yard,[13,6],[14,7]])for(const plugged of [false,true])
    assert.equal(play(rest.slice(plugged?4:5),1100,robbed(plugged?open:key),a,b).result,'win','from '+a+' and '+b)
  // From the very start, with and without a call.
  for(const sleep of [[],answering(m)]){
    const g=create(m);for(const n of sleep)action(g,'rest',n)
    const s=[['S',...K],['S',2,5,1],['Z',11,3],['S',2,5,1],['S',1,4]],one=pair(m,s,{g});assert(one)
    const go=(...a)=>{assert(action(one,...a)!==false);do step(one);while(one.path.length&&!one.result);for(let i=0;i<60&&!one.result;i++)step(one)}
    for(const a of [['swap'],L,['swap'],[4,3],F,['swap'],yard,['swap'],F,L,['swap'],[11,6]])go(...a)
    for(let i=0;i<240;i++)step(one);for(const a of [['swap'],F,['swap'],exit,['swap'],exit])go(...a)
    assert.equal(one.result,'win');assert.equal(one.total,3);console.log(m.name,one.tick,one.result);replayed(one)
  }
}
{ // Trial level 18, the first one of the bonus: a maze of wind. Nobody gets stuck in it, and both sockets are needed.
  const l=proben[17].level,start=create(l),all=[];assert.equal(validate(l),undefined);assert.equal(zugabe[0].level,l)
  possible(start,undefined,all);assert(all.length>20);for(const s of all)assert(possible(create(l),[s]),'stuck in the maze')
  const without=k=>({...l,rows:l.rows.map((r,y)=>[...r].map((c,x)=>c==='F'&&x+','+y===k||c==='G'&&l.links.some(q=>q[0]===x&&q[1]===y&&q[2]+','+q[3]===k)?c==='F'?'.':' ':c).join('')),links:l.links.filter(q=>q[2]+','+q[3]!==k)})
  for(const k of ['9,7','7,5'])assert(!possible(create(without(k))),'the maze without '+k)
  const g=create(l),fly=()=>{for(let i=0,still=0;still<3&&i<3000&&!g.result;i++){step(g);still=g.path.length?0:still+1}},tap=(...c)=>{assert(action(g,...c)!==false);fly();return g.player.x+','+g.player.y},use=()=>tap('use',g.player.y*32+g.player.x)
  tap(3,7);assert(!g.result,'a tap on the exit is not enough')
  Object.assign(g,create(l));tap(9,7);assert.equal(tap(7,9),'3,9');assert.equal(tap(5,7),'5,3');tap(9,3);assert.equal(tap(7,5),'7,5');use();assert.equal(tap(5,5),'5,3');assert.equal(tap(3,3),'3,5');assert.equal(tap(1,3),'1,3')
  tap(5,5);assert.equal(tap(7,3),'7,5');use();tap(9,7);use();assert.equal(tap(7,9),'1,9');tap(2,7);assert.equal(tap(5,7),'5,1');assert.equal(tap(3,1),'3,3');tap(5,3);tap(7,1);tap(9,3);assert.equal(g.taken.size,3);tap(9,7);tap(7,9);tap(2,7);tap(3,7)
  assert.equal(g.result,'win');console.log(l.name,g.tick,all.length+' states');replayed(g)
}
{ // Trial level 19, also in the bonus: a maze of gates. Every guard stares down a corridor that a gate opens to it. Nobody gets stuck,
  // and with the greatest help nobody can fly through a beam.
  const l=proben[18].level,D=[[1,0],[0,1],[-1,0],[0,-1]],F={A:[0,0],B:[8,2],C:[0,6]},key=(x,y)=>y*32+x;assert.equal(validate(l),undefined);assert(zugabe.some(z=>z.level===l))
  const lit=(g,x,y)=>g.guards.some(b=>{const [dx,dy]=D[+b.t-4];for(let d=1;d<4;d++){const u=b.x+dx*d,v=b.y+dy*d;if(solid(g,u,v))return false;if(u===x&&v===y)return true}return false})
  const flood=g=>{const f=new Map([[key(g.player.x,g.player.y),null]]);for(const [k] of f)for(const [dx,dy] of D){const x=k%32+dx,y=(k>>5)+dy;if(x<0||y<0||f.has(key(x,y))||solid(g,x,y)||lit(g,x,y))continue;f.set(key(x,y),k)}return f}
  const to=(g,k)=>{const f=flood(g);if(!f.has(k))return false;const p=[];for(let q=k;q!==null;q=f.get(q))p.unshift(q);for(const q of p.slice(1)){action(g,q%32,q>>5);for(let n=0;(g.path.length||key(g.player.x,g.player.y)!==q)&&!g.result&&n<60;n++)step(g)}return g.result!=='caught'}
  const gather=g=>{for(let more=true;more;){more=false;for(const o of g.objects){const k=key(o.x,o.y);if('*k'.includes(o.t)&&!(o.t==='k'?g.found:g.taken).has(k)&&flood(g).has(k)){assert(to(g,k));more=true;break}}}}
  const use=(g,c)=>{gather(g);const k=key(...F[c]);assert(to(g,k),'no way to '+c);action(g,'use',k);for(let i=0;i<40;i++)step(g)}
  // Every state of sockets, place and hands that can be reached. From each one there is a way out, and the shortest needs eight switchings.
  const seen=new Map(),Q=[[create(l),0,null]],back=new Map(),name=g=>JSON.stringify([Math.min(...flood(g).keys()),g.keys,[...g.plugged].sort(),[...g.taken].sort(),[...g.found].sort()]);let least=99;const ends=new Set()
  while(Q.length){const [g,n,from]=Q.shift();gather(g);const i=name(g);if(from)back.set(i,(back.get(i)||new Set()).add(from));if(seen.has(i))continue;seen.set(i,n);const f=flood(g)
    if(g.taken.size===3&&f.has(key(...(o=>[o.x,o.y])(g.objects.find(o=>o.t==='E'))))){least=Math.min(least,n);ends.add(i);continue}
    for(const c in F)if(f.has(key(...F[c]))){const h=structuredClone(g);use(h,c);Q.push([h,n+1,i])}
    // Rushing: from every field beside a beam through up to three lit fields, unwarned guards.
    for(const k of f.keys()){const rush=(p,k)=>{for(const [dx,dy] of D){const x=k%32+dx,y=(k>>5)+dy,q=key(x,y);if(x<0||y<0||p.includes(q)||solid(g,x,y))continue;if(lit(g,x,y)){if(p.length<3)rush([...p,q],q)}else if(p.length&&!f.has(q)){const h=structuredClone(g);h.mercy=3;h.wary=-1;if(!to(h,s))continue;for(const z of [...p,q]){action(h,z%32,z>>5);for(let n=0;(h.path.length||key(h.player.x,h.player.y)!==z)&&!h.result&&n<60;n++)step(h)}assert.equal(h.result,'caught','through a beam to '+x+','+y)}}},s=k;rush([],k)}}
  const home=new Set(ends);for(const i of home)for(const j of back.get(i)||[])home.add(j);assert.equal(home.size,seen.size,'stuck between the gates');assert.equal(least,8)
  const g=create(l);for(const c of 'CCACCACB')use(g,c);gather(g);const e=g.objects.find(o=>o.t==='E');to(g,key(e.x,e.y));for(let i=0;i<30&&!g.result;i++)step(g)
  assert.equal(g.result,'win');assert(g.wary<=0,'nobody was seen');console.log(l.name,g.tick,seen.size+' states');replayed(g)
}
{ // The editor keeps the second drone and the cables.
  const l={name:'x',links:[[4,0,2,2]],rows:['S.kFG*','....GE','Z.F...']},e=new Editor(l),links=()=>e.level.links
  e.shift({x:2,y:2},{x:1,y:2});assert.deepEqual(links(),[[4,0,1,2]]);e.undo(true);assert.deepEqual(links(),[[4,0,2,2]])
  e.tool='.';e.paint({x:4,y:0},true);assert.deepEqual(links(),[[4,1,2,2]],'the rest of the gate keeps it');e.paint({x:4,y:1},true);assert.equal(links(),undefined);e.undo(true);e.undo(true)
  e.paint({x:2,y:2},true);assert.equal(links(),undefined);e.undo(true)
  e.tool='Z';e.paint({x:1,y:0},true);assert.deepEqual(e.level.rows,['SZkFG*','....GE','..F...']);e.tool='W';e.paint({x:3,y:1},true);assert(!e.level.rows.join('').includes('Z'))
  e.configure(6,3,'417',false);assert.equal(links().length,1);e.configure(4,3,'417',false);assert.equal(links(),undefined)
  const own=new Editor(missions[11]);own.configure(23,12,'417',false);assert.deepEqual(own.level.links,missions[11].links);assert.equal(validate(own.level),undefined)
}
// The briefings: three each, they look at things that exist, and their numbers are right. Last of all, everything that is
// missing in one list: maps come before their words.
const wrong=[],check=f=>{try{f()}catch(e){wrong.push(e.message.split('\n')[0])}}
const hung=(m,f)=>{const on=[...create(m).cables].filter(([,k])=>k===f.y*32+f.x).map(([k])=>k);return on.filter(k=>!on.includes(k-1)&&!on.includes(k-32)).length} // yellow gates on this socket, several fields in a row are one
const words=['','','zwei','drei','vier','fünf','sechs','sieben']
const said=[...missions.map((m,i)=>[m,b=>b.id.slice(0,-1)===String(i),3]),[null,b=>b.id[0]==='x',3],...Object.entries(harder).map(([i,m])=>[m,b=>b.id==='h'+i,1]),...zugabe.map(({level},i)=>[level,b=>b.id==='z'+i,1])]
for(const [m,mine,many] of said)check(()=>{
  const set=briefings.filter(mine)
  assert.equal(set.length,many,(m?.name||'x')+(Object.values(harder).includes(m)?' (harder)':'')+' has '+set.length+' of '+many+' briefings')
  const total=m&&create(m).total,guards=m&&create(m).guards
  for(const b of set)check(()=>{
    assert(existsSync(new URL('../klang/stimme/'+b.id+'.mp3',import.meta.url)),b.id)
    b.lines.forEach((l,k)=>{
      assert(l.at>=0&&(!k||l.at>b.lines[k-1].at)&&b.time>l.at,b.id+' has no times')
      if(!m)return assert('S*E'.includes(l.see))
      if(Number.isInteger(l.see[0]))return assert('.Y=G'.includes(m.rows[l.see[1]][l.see[0]])||m.shaft&&Math.hypot(m.shaft[0]-l.see[0],m.shaft[1]-l.see[1])<1,b.id+' '+l.see) // a field, or a thing that is spoken of on its own
      const s=m.rows.join('')
      const [seen,which]=l.see,what=seen==='Q'&&s.includes('W')?'W':seen,guard=seen==='W'
      assert(guard?/[0-7]/.test(s):s.split(what).length-1>(which??0),b.id+' '+l.see)
      const count=/(zwei|drei|vier|fünf|sechs|sieben) (Kern|Wach|Schalter|Tore)/i.exec(l.text)
      if(count&&!(m===missions[17]&&/hinter Glas|zwei Tore/.test(l.text)||m===harder[6]&&/drei Toren sitzen/.test(l.text))){ // in 18 all three sit behind glass, and two of the three gates are on the way; while she looks at a guard with an open back she means the cores in it; in the harder 7 the fourth gate has no guards behind it
        const back=guard&&which!==undefined&&guards[which].back
        const n=count[2]==='Schalter'?shared(create(m)).length:count[2]==='Wach'?m.stare?/Wachen sitzen hinter Glas/.test(l.text)?m.stare.length:guards.length:guards.length-/hinter (Toren|Glas)|Glaskasten/.test(l.text):count[2]==='Tore'&&seen==='G'&&m.links?m.links.length:count[2]==='Tore'&&seen==='F'?hung(m,create(m).objects.filter(o=>o.t==='F')[which??0]):count[2]!=='Kern'?s.split(count[2]==='Tore'?'D':'A').length-1:back?back.split('*').length-1:total
        assert.equal(words[n],count[1].toLowerCase(),b.id+': '+l.text)
      }
    })
    if(m?.backs)assert(/von hinten/i.test(b.lines.map(l=>l.text).join(' ')),b.id+' does not say from where')
  })
})
// Two hints for every mission and two more where the harder version has a map of its own: short, and they point at something.
for(const [k,m] of [...missions.map((m,i)=>['p'+i,m]),...Object.entries(harder).filter(([i])=>i!=3&&i!=5).map(([i,m])=>['hp'+i,m]),...zugabe.map(({level},i)=>['zp'+i,level])])for(const v of 'ab')check(()=>{
  const b=briefings.find(b=>b.id===k+v);assert(b?.time&&existsSync(new URL('../klang/stimme/'+k+v+'.mp3',import.meta.url)),'hint '+k+v+' is missing')
  assert(b.time<9&&b.lines.length===1,k+v+' is long: '+b.time)
  const [x,y]=b.lines[0].see,s=m.rows.join('');assert(Number.isInteger(x)?'.G=YO'.includes(m.rows[y][x]):x==='W'?create(m).guards[y]||!y:s.split(x==='Q'&&s.includes('W')?'W':x).length-1>(y??0),k+v+' looks at nothing')
})
assert(!JSON.stringify(briefings).includes('Datenkern'))
for(const b of briefings.filter(b=>/^(h?p\d|f1[0-8]|h?1[0-8][abc]|19[abc]|s1\d)/.test(b.id)))for(const l of b.lines)assert(!/\b(euch|euer|eure)\b|\bihr (?!ist|Glas|Kabel|Rücken|Kopf)|(zweite|andere) Drohne|Einheit zwei/i.test(l.text),b.id+': she denies the other one: '+l.text)
for(const id of ['s0','s1','s2','s3','s4','s5','s6','s7','s8','s9','s10','s11','s12','s13','s14','s15','s16','s17','s18','s19','s20','f14','f16','f17','f18','f18b','p18c','p18d','f19','k1','k2','k3','k4','k5','p15v','p15c','p15d','p15e','p17c','p19c','p19d','hs7',...zugabe.map((z,i)=>'zs'+i),'r1','c1','c2','c3','f11'])assert(briefings.some(b=>b.id===id&&b.time)&&existsSync(new URL('../klang/stimme/'+id+'.mp3',import.meta.url)),id)
for(const i of [...'0123456789','1w','2z','3g','4k','5r','2l','2g','2p','2b','5m','5n']){ // the telephone: every key has an answer, and in every topic the useful part comes first
  const b=briefings.find(b=>b.id==='t'+i)
  assert(b?.time&&existsSync(new URL('../klang/stimme/t'+i+'.mp3',import.meta.url)),'t'+i)
  if('1234'.includes(i[0])||i==='5r')assert(b.lines.findIndex(l=>l.text.startsWith('Nun zu den Grundlagen'))>0,b.id)
}
for(const b of briefings)check(()=>{ // a sound has a time to be heard, and nothing else stands between two *
  for(const l of b.lines)assert.deepEqual([/\*/.test(l.text),l.text.split('*').length%2],[!!l.hear,1],b.id+' '+l.text),assert(!l.hear||l.wait>0&&(l.nods||0)<l.wait,b.id)
})
assert(!wrong.length,wrong.length+' things about what Vera says:\n'+wrong.join('\n'))
// The second kind of guard (`kind` in a level) is only another picture: marked or not, nothing happens differently.
{
  const drawn=l=>create(l).guards.filter(b=>b.kind||b.kin||b.back).length,bare=l=>{const {kind,...rest}=l;return rest}
  assert.deepEqual(missions.map(drawn),[0,0,0,0,0,0,1,1,2,3,1,0,2,1,0,2,4,0,0,0]);assert.deepEqual(Object.values(harder).map(drawn),[0,0,1,4,0,1])
  for(const l of [...missions,...Object.values(harder)].filter(l=>l.kind)){
    assert.equal(validate(l),undefined);assert.deepEqual(decode(encode({level:l})),{level:l})
    const a=create(l),b=create(bare(l)),look=g=>JSON.stringify([g.tick,g.result,g.alarm,g.player,g.guards.map(({kind,...rest})=>rest)])
    for(const o of a.objects.filter(o=>'k*FE'.includes(o.t))){for(const g of [a,b])action(g,o.x,o.y);for(let i=0;i<300;i++){step(a);step(b);assert.equal(look(a),look(b))}}
    const e=new Editor(l),[x,y]=l.kind[0];e.shift({x,y},{x:x-1,y});assert.deepEqual(e.level.kind,[[x-1,y]],'the mark moves with the guard');e.put(x-1,y,'.');assert.equal(e.level.kind,undefined)
  }
  assert(validate({...missions[6],kind:[[0,0]]}),'only guards can be marked')
}
// The fog over the way home begins exactly at the plate with the arrow. Nothing one has to fetch lies in it, and nowhere else does floor simply end at it: in 11 it hid the corner with a core.
{
  const veils=[...readFileSync(new URL('../view.js',import.meta.url),'utf8').matchAll(/\[missions\[(\d+)\].*?veil:\{hidden:(p=>.+?),(?:open:.+?,)?door:\[(\d+),(\d+)\],dir:\[(-?\d),(-?\d)\]/g)]
  assert.equal(veils.length,6)
  for(const [,i,rule,...n] of veils)for(const l of [missions[i],harder[i]].filter(Boolean)){
    const hidden=(0,eval)(rule),[x,y,u,v]=n.map(Number),free=(a,b)=>!' #B'.includes(l.rows[b]?.[a]??' '),ends=[]
    for(const o of create(l).objects){
      assert(!hidden(o)||!'*kFALT0123456789'.includes(o.t),`${l.name}: ${o.t} at ${o.x},${o.y} lies in the fog`)
      if(!hidden(o)&&free(o.x,o.y))for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]])if(free(o.x+a,o.y+b)&&hidden({x:o.x+a,y:o.y+b}))ends.push([o.x,o.y,a,b])
    }
    assert.deepEqual(ends,[[x,y,u,v]],l.name+': the fog begins at the arrow only')
  }
}
