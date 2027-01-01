// Vera's telephone without a browser: node tests/telefon.mjs
import assert from 'node:assert/strict'
const kept=new Map();globalThis.localStorage={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)}
const {TALKS,piece,note,fresh}=await import('../telefon.js'),{missions,harder}=await import('../engine.js'),{default:texts}=await import('../briefings.js')
const set=(k,v)=>kept.set('heist2.'+k,JSON.stringify(v)),won=n=>{for(let i=0;i<n;i++)set('won'+i,true)},clear=()=>kept.clear(),has=id=>texts.some(b=>b.id===id)
for(const [id] of TALKS)assert(has(id),id)
for(const id of ['t0','t0k','t6u','t7','t8','t9','c3'])assert(has(id),id)
// Every key in every mission has a text.
for(const l of [...missions,...Object.values(harder)])for(const k of '#0123456789*ck')assert(has(piece(k,l)),k)
// Nobody hears a call before its time, and nobody misses one: all won and nothing heard begins with the first.
for(const [i,[id,from]] of TALKS.entries()){
  clear();won(from-1);TALKS.slice(0,i).forEach(([t])=>note(t))
  if(from)assert.equal(piece('0',missions[0]),TALKS[i-1][0],'too early '+id)
  won(from);if(id==='t6g'){assert.equal(piece('0',missions[0]),'t6f');set('film5',true)}
  assert.equal(piece('0',missions[0]),id);assert(fresh(missions[0]).includes('0'));note(id);assert.equal(piece('0',missions[0]),id)
}
clear();won(20);set('film5',true);for(const [id] of TALKS){assert.equal(piece('0',missions[19]),id);note(id)}
assert(!fresh(missions[19]).includes('0'))
// A topic shines only for whoever knows an earlier version, and only until it was heard.
clear();assert.deepEqual(fresh(missions[6]),['0']);note('t6');note('t3');assert.deepEqual(fresh(missions[6]),['3']);note('t3g');assert.deepEqual(fresh(missions[6]),[]);assert.deepEqual(fresh(missions[0]),[])
// The long list of keys only once.
clear();assert.equal(piece('k',missions[0]),'t0');note('t0');assert.equal(piece('k',missions[0]),'t0k');assert.equal(piece('#',missions[0]),'t0')
console.log('telephone ok')
