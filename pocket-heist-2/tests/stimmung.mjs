// What the music of missions 18 to 20 follows, flown without a browser: node tests/stimmung.mjs
import assert from 'node:assert/strict'
import {action,create,misted,missions,step} from '../engine.js'
import {mood} from '../stimmung.js'
import {pieces} from '../partitur.js'
export const plans={
  17:['S use 1,9','glass blind','Z 18,4','S use 1,9','Z 17,7','S use 1,9','Z use 17,8','S 1,5','Z use 17,8','S use 2,4','Z 17,4','S use 2,4','glass blind','Z use 7,4','S use 1,0'],
  19:['S 1,0','S use 2,0','Z 3,0','Z use 2,0','Z 4,3','S 1,8','Z 9,5','Z use 9,6','Z 4,11','Z 9,7','Z use 9,6','Z 4,12','S 2,15','Z 10,13','Z use 10,14','S 10,15','S use 10,14','S 4,15','wait 200','S 7,18','wait 200','S use 6,22']}
function course(index,plan){ // the states in their order, each with the second in which it begins
  const g=create(missions[index]),seen=[];let who='S'
  const wait=n=>{while(n-->0&&!g.result){step(g);const s=mood(g);if(seen.at(-1)?.[0]!==s)seen.push([s,+(g.tick/60).toFixed(1)])}}
  wait(1)
  for(const s of plan){
    const [w,...c]=s.split(' ');if(w==='wait'){wait(+c[0]);continue}
    if(w==='glass'){for(let i=0;i<900&&!misted(g,0);i++)wait(1);continue}
    if(w!==who){action(g,'swap');who=w}
    const [x,y]=c.at(-1).split(',').map(Number);if(c[0]==='use')action(g,'use',y*32+x);else action(g,x,y)
    for(let i=0;i<3&&!g.result;){wait(1);i=g.path.length||g.other.path.length?0:i+1}
  }
  assert.equal(g.result,'win');return seen
}
const eighteen=course(17,plans[17]),twenty=course(19,plans[19])
console.log(eighteen.join(' | '));console.log(twenty.join(' | '))
assert.equal(eighteen[0][0],'steckt');assert.equal(eighteen.at(-1)[0],'licht')
assert.ok(eighteen.slice(0,-1).every(([s],i)=>s===['steckt','gezogen'][i%2]))
assert.deepEqual([...new Set(twenty.map(([s])=>s))],['weit','halb','folgt','tuer','sieg'])
{ // whoever does not fly on gets the quieter loop, whoever goes back up the one from there
  const g=create(missions[19]),b=g.guards.find(b=>b.cold)
  Object.assign(g.player,{x:4,y:15});assert.equal(mood(g),'folgt',JSON.stringify(b.cold));g.tick+=4200;assert.equal(mood(g),'niemand')
  Object.assign(g.player,{x:4,y:9});assert.equal(mood(g),'halb');Object.assign(g.player,{x:9,y:15});assert.equal(mood(g),'unten')
}
{const g=create(missions[18]);assert.equal(mood(g),'keiner');g.switches.add(1);assert.equal(mood(g),'einer');g.switches.add(2);assert.equal(mood(g),'zwei');g.result='win';assert.equal(mood(g),'ende')}
for(const [n,p] of Object.entries(pieces))for(const [k,s] of Object.entries(p.states))for(const t of Object.keys({...s.mix,...s.slow,...s.from}))assert.ok(p.tracks[t],n+' '+k+' '+t)
