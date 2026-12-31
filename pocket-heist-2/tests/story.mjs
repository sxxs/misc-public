// The public cut only. Print what can be seen or heard, never assume that a
// briefing or film was watched. No second list of movie files or story beats.
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {missions} from '../engine.js'
import {films} from '../film.js'
import briefings from '../briefings.js'
import {pack,unpack} from '../save.js'

const words=s=>s.trim().split(/\s+/).filter(Boolean).length
const size=path=>statSync(new URL('../'+path,import.meta.url)).size
const entries=Object.entries(films)
let previous=-1
for(const [id,f] of entries){
  const after=id==='film'?-1:f.after
  assert(Number.isInteger(after)&&after>=previous&&after<missions.length,id+' out of order')
  assert.equal(after===-1,id==='film',id+' needs a mission')
  previous=after
  assert.deepEqual(unpack(pack(k=>k===id)),[id],id+' missing from save')
  const path=f.source.split('?')[0]
  assert(size(path)>0,path)
  let end=0
  for(const [a,b,line] of f.lines){
    assert(a>=end&&b>a&&line.trim(),id+' subtitle at '+a)
    end=b
  }
  assert(f.known>0,id+' missing story threshold')
}
for(const b of briefings.filter(b=>/^(h?\d+[abc]?|z\d+)$/.test(b.id))){ // what is said to whoever skips it
  assert(b.gist?.length&&b.gist.every((i,k)=>b.lines[i]&&(!k||i>b.gist[k-1])),b.id+' has no gist')
  const long=b.gist.reduce((n,i)=>n+(b.lines[i+1]?.at??b.time)-b.lines[i].at,0)
  assert(long<=10,b.id+' says '+long+' s after a skip')
}
for(const b of briefings)assert(size('klang/stimme/'+b.id+'.mp3')>0,b.id)
for(let i=-1;i<missions.length;i++){
  if(i>=0){
    const versions=briefings.filter(b=>b.id.slice(0,-1)===String(i))
    assert(versions.length,missions[i].name)
    console.log(i+1,missions[i].name,versions.map(b=>{
      const lengths=b.lines.map(l=>words(l.text))
      return b.id+' '+lengths.reduce((a,n)=>a+n,0)+' Wörter, max. '+Math.max(...lengths)+' pro Einblendung, '+b.time+' s'
    }).join(' | '))
  }
  for(const [id,f] of entries)if((f.after??-1)===i){
    console.log('  Film',id,f.title,'·',words(f.lines.map(l=>l[2]).join(' ')),'Wörter · gilt ab',f.known,'s als gesehen')
  }
}
