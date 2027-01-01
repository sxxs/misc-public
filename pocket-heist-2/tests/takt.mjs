// What takt.js decides on devices that are quick, slow, slowed down by something else, or that only show 30 pictures a second.
import assert from 'node:assert/strict'
import {Takt,STEPS} from '../takt.js'
const LAST=STEPS.length-1
let n=0;const shake=()=>((n=(n*16807+7)%2147483647)/2147483647-.5) // always the same
const run=(t,what,pictures,ms)=>{const out=[];for(let i=0;i<pictures;i++)if(t.tick(typeof ms==='function'?ms(t.step,i):ms+shake(),what,100))out.push([i,t.step]);return out}
{ const t=new Takt();run(t,'idle',60,16.7);assert.deepEqual(run(t,'brief',300,16.7),[]);assert.deepEqual(run(t,'play',20000,16.7),[]);assert.equal(t.step,0) }
{ // 30 pictures a second because the device saves power: nothing is taken away
  const t=new Takt();run(t,'idle',60,33.3);assert.deepEqual(run(t,'play',5000,33.3),[]);assert.equal(t.step,0) }
{ // a quick screen with 120 pictures that only reaches 60: nobody sees that
  const t=new Takt();run(t,'idle',60,8.3);assert.deepEqual(run(t,'play',5000,16.7),[]) }
{ // too much at first, without the shadows it is enough: decided while Vera talks, and then it stays
  const t=new Takt();run(t,'idle',60,16.7);const out=run(t,'brief',400,s=>s?16.7:33.3);assert.equal(out.length,1);assert(out[0][0]<100);assert.deepEqual(run(t,'play',20000,16.7),[]);assert.equal(t.step,1) }
{ // it gets warm in the middle of a flight
  const t=new Takt();run(t,'idle',60,16.7);run(t,'play',3000,16.7);const out=run(t,'play',3000,s=>s<2?33.3:16.7);assert.equal(t.step,2);assert(out[1][0]<600,JSON.stringify(out)) }
{ // single hitches are none of its business: a film that loads, a tab that was away
  const t=new Takt();assert.deepEqual(run(t,'play',9000,(s,i)=>i%5?16.7:60),[]);assert.deepEqual(run(t,'play',900,(s,i)=>i%200?16.7:3000),[]) }
{ // the haze helps nothing: it comes back, and that was the last change
  const t=new Takt();run(t,'play',9000,s=>[60,50,42,40,38,38][s]);assert.equal(t.step,LAST-1);assert.deepEqual(run(t,'play',9000,60),[]) }
{ // something else is slow: everything comes back
  const t=new Takt();const out=run(t,'play',9000,40);assert.equal(t.step,0);assert.equal(out.length,LAST+1);assert.deepEqual(run(t,'play',9000,60),[]) }
{ // never to and fro: whatever a device does, there are at most as many changes as steps, and one back
  for(let k=0;k<40;k++){const t=new Takt(),out=run(t,'play',20000,()=>16+34*Math.abs(shake()*2));assert(out.length<=LAST+1)} }
{ // kept for the next time, and tried again after two weeks
  assert.equal(new Takt('auto',{step:3,day:100},105).step,3);assert.equal(new Takt('auto',{step:3,day:100},114).step,2);assert.equal(new Takt('auto',{step:3,day:100},114).day,114)
  assert.equal(new Takt('alle',{step:3,day:100},105).step,0);assert.equal(new Takt('wenige',{step:0,day:100},105).step,4) }
{ const t=new Takt('alle');assert.deepEqual(run(t,'play',5000,60),[]);assert.equal(t.step,0) }
console.log('takt ok')
