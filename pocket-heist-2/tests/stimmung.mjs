// What the music of missions 18 to 20 follows, flown without a browser: node tests/stimmung.mjs
import assert from 'node:assert/strict'
import {action,create,misted,missions,step} from '../engine.js'
import {mood} from '../stimmung.js'
import {pieces} from '../partitur.js'
export const plans={
  17:['S use 1,9','glass blind','Z 18,4','S use 1,9','Z 17,7','S use 1,9','safe 17,9 17,7','S 1,5','safe 17,9 17,7','S use 2,4','Z 17,4','S use 2,4','glass blind','Z use 7,4','S use 1,0'],
  19:['S use 4,1','S 1,7','S use 2,6','Z 10,5','S use 4,1','S use 10,1','Z use 10,1','Z 6,6','S 0,7','Z use 5,7','S use 5,7','S 0,11','wait 300','S use 5,7','Z use 5,7','Z 8,6','wait 300','Z use 5,14']}
function course(index,plan){ // the states in their order, each with the second in which it begins
  const g=create(missions[index]),seen=[];let who='S'
  const wait=n=>{while(n-->0&&!g.result){step(g);const s=mood(g);if(seen.at(-1)?.[0]!==s)seen.push([s,+(g.tick/60).toFixed(1)])}}
  wait(1)
  for(const s of plan){
    const [w,...c]=s.split(' ');if(w==='wait'){wait(+c[0]);continue}
    if(w==='glass'){for(let i=0;i<900&&!misted(g,0);i++)wait(1);continue}
    if(w==='safe'){ // the second drone, in the back of the patrol: to the socket and out of its light again
      const [u,v]=c.map(q=>q.split(',').map(Number)),dash=(g,tell)=>{for(const to of [['use',u[1]*32+u[0]],v]){action(g,...to);for(let i=0;i<3&&!g.result;){tell?wait(1):step(g);i=g.path.length||g.other.path.length?0:i+1}}return !g.result&&!g.alarm&&!g.wary}
      if(who!=='Z'){action(g,'swap');who='Z'}
      for(let n=0,k=0;n<10&&k<400;k++){n=dash(structuredClone(g))?n+1:0;wait(6)}
      dash(g,true);continue
    }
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
assert.deepEqual([...new Set(twenty.map(([s])=>s))],['weit','halb','unten','lockt','folgt','tuer','sieg'])
{ // whoever does not fly on gets the quieter loop, the last gate brings the orchestra back once, whoever goes up again hears less
  const g=create(missions[19]),b=g.guards.find(b=>b.cold),put=(x,y)=>Object.assign(g.player,{x,y})
  put(8,6);assert.equal(mood(g),'unten');put(3,7);assert.equal(mood(g),'lockt');b.cold.y=11;assert.equal(mood(g),'folgt');g.tick+=4200;assert.equal(mood(g),'niemand')
  put(8,6);g.switches.add(325);assert.equal(mood(g),'folgt');put(10,1);assert.equal(mood(g),'weit');put(8,13);assert.equal(mood(g),'tuer')
}
{const g=create(missions[18]);assert.equal(mood(g),'keiner');g.switches.add(1);assert.equal(mood(g),'einer');g.switches.add(2);assert.equal(mood(g),'zwei');g.result='win';assert.equal(mood(g),'ende')}
for(const [n,p] of Object.entries(pieces))for(const [k,s] of Object.entries(p.states))for(const t of Object.keys({...s.mix,...s.slow,...s.from}))assert.ok(p.tracks[t],n+' '+k+' '+t)
