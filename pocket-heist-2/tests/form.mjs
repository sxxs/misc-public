// What holds the release together, without a browser, in under a minute: versions, module lists, tables that belong to each other,
// codes made with bad intentions, and that no single change in the editor makes a level that only says "Ungültiges Level."
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {create,action,step,at,missions,harder,validate,isGuard} from '../engine.js'
import {Editor} from '../editor.js'
import {unpack} from '../save.js'
import {onward,standing} from '../stand.js'
import {store} from '../share.js'
import proben from '../proben.js'
import zugabe from '../zugabe.js'
const root=new URL('../',import.meta.url),text=f=>readFileSync(new URL(f,root),'utf8'),app=text('app.js'),page=text('index.html')
{ // one version everywhere, and every module in every list: one that is missing stays old in somebody's browser
  const V=app.match(/^const V='([\d.]+)'/m)[1]
  for(const [,v] of page.matchAll(/\.(?:js|css)\?v=([\d.]+)/g))assert.equal(v,V,'index.html')
  for(const f of ['../index.html','../README.md','../CLAUDE.md'])assert(text(f).includes('v'+V),f+' does not name '+V)
  const files=readdirSync(root).filter(f=>f.endsWith('.js')).sort(),list=m=>[...new Set(m)].sort()
  const map=Object.entries(JSON.parse(page.match(/<script type="importmap">(.*?)<\/script>/)[1]).imports)
  assert.deepEqual(list(map.map(([k])=>k.slice(2))),files.filter(f=>f!=='app.js'),'import map')
  for(const [k,v] of map)assert.equal(v,k+'?v='+V)
  assert.deepEqual(list([...page.matchAll(/rel="modulepreload" href="(\w+\.js)\?/g)].map(m=>m[1])),files,'modulepreload')
  const single=text('offline.mjs').match(/const modules=\[(.*?)\]/)[1].match(/[\w/]+/g)
  assert.deepEqual(list(single.filter(f=>!f.includes('/')).map(f=>f+'.js')),files,'offline.mjs')
  for(const f of files)for(const [,g] of text(f).matchAll(/^import .*from '\.\/(.+)\.js'/gm))assert(single.indexOf(g)>=0&&single.indexOf(g)<single.indexOf(f.slice(0,-3)),f+' needs '+g+' before it in offline.mjs')
  for(const f of files)for(const [,g] of text(f).matchAll(/'((?:art|film|lib)\/[\w/.-]+\.\w+)/g))assert(existsSync(new URL(g,root)),f+' names '+g)
  assert.doesNotMatch(files.map(text).join(''),/\(\?<[=!]/,'no lookbehind: Safari before 16.4 would not even read the file')
}
{ // the rules for Claude lie in files by topic (CLAUDE.md names them): each is named there, and what it belongs to exists, or it would never be read
  const rules=new URL('../../.claude/rules/',import.meta.url),index=text('CLAUDE.md'),list=readdirSync(rules).filter(f=>f.startsWith('einheit-eins-'))
  assert.equal(list.length,[...index.matchAll(/^\| `einheit-eins-/gm)].length,'CLAUDE.md names every file of rules')
  for(const f of list){
    const paths=[...readFileSync(new URL(f,rules),'utf8').split('---')[1].matchAll(/"pocket-heist-2\/(.+)"/g)].map(m=>m[1]),row=index.split('\n').find(l=>l.startsWith('| `'+f+'`'))
    assert(row&&paths.length,f)
    for(const p of paths)assert(row.includes('`'+p+'`')&&existsSync(new URL(p.replace(/\*.*/,''),root)),f+' '+p)
  }
  assert.match(text('../CLAUDE.md'),/Read `pocket-heist-2\/CLAUDE\.md`/)
}
assert.equal(app.match(/^const idea=\[(.*)\]$/m)[1].split("','").length,missions.length,'a word for every tile')
{ // codes somebody made up
  const l=missions[0]
  for(const shaft of [5,'x',[1],[1,null],[1e9,0]])assert(validate({...l,shaft}),'shaft '+shaft)
  const wide=missions.find(m=>m.links),t=performance.now()
  assert(validate({...wide,links:Array.from({length:20000},()=>wide.links[0])}));assert.throws(()=>unpack('STAND-'+'Z'.repeat(300000)));assert(performance.now()-t<500,'no code holds the page up')
}
{ // Whoever calls a guard behind the small room of Rohrpost: the replay has to know that it sleeps, so `rest` comes before `past`.
  const l=missions[15],a=create(l),b=create(l)
  action(a,'past',1);const late=a.log.filter(m=>/^(pin|past)$/.test(m[1]));a.log=a.log.filter(m=>!late.includes(m))
  action(a,'rest',0);a.log.push(...late);assert.deepEqual(a.log.map(m=>m[1]),['rest','past'])
  for(const m of a.log)action(b,m[1],m[2]);assert(b.guards[0].asleep,'it sleeps in the replay too')
  assert.match(app,/\^\(pin\|past\)\$/)
}
{ // nobody gets through a closed number gate by changing to the other drone in the same picture, but old replays still do
  const l=missions[13],[x,y]=l.rows.flatMap((r,y)=>[...r].flatMap((t,x)=>t==='P'?[[x,y]]:[]))[0]
  const through=(rules,late)=>{
    const g=create(l,rules),[ex,ey]=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[x+a,y+b]).find(([a,b])=>at(l,a,b)==='.');g.guards=[]
    Object.assign(g.player,{x:ex,y:ey});action(g,x,y);if(late)step(g);assert.equal(!!g.pinPrompt,late);action(g,'swap');if(g.pinPrompt)action(g,'pin','');for(let i=0;i<60;i++)step(g)
    return [g.player,g.other.drone].some(d=>d.x===x&&d.y===y)
  }
  assert(through(17,false));assert(!through(18,false));assert(!through(18,true))
}
{ // the move to the own domain: off until it is decided, then the save goes along and a link to something goes first
  const old={hostname:'sxxs.github.io',search:'',hash:''},home='https://nurnochdreikerne.de/',friend='#'+(store('won0',true),store('won1',true),standing())
  assert.equal(onward(old),undefined);assert.equal(onward({...old,hostname:'nurnochdreikerne.de'},true),undefined)
  store('won1',false);const mine='#'+standing()
  assert.equal(onward(old,true),home+mine);assert.equal(onward({...old,hash:mine},true),home+mine);assert.equal(onward({...old,hash:friend},true),home+friend)
  assert.equal(onward({...old,hash:'#PH2-abc'},true),home+'#PH2-abc');assert.equal(onward({...old,search:'?probe=3',hash:'#STAND-???'},true),home+'?probe=3'+mine)
  store('won0',false);assert.equal(onward(old,true),home)
}
let n=0
for(const l of [...missions,...Object.values(harder),...proben.map(p=>p.level),...zugabe.map(z=>z.level)]){
  assert.equal(validate(l),undefined,l.name);{const {level}=new Editor(l);for(const k in l)assert.deepEqual(level[k],l[k],l.name+' keeps '+k+' in the editor')}
  const free=[];l.rows.forEach((r,y)=>[...r].forEach((t,x)=>t==='.'&&free.push({x,y})))
  l.rows.forEach((r,y)=>[...r].forEach((t,x)=>{
    if(' .#B'.includes(t))return
    const tries={gone:e=>{e.marked={x,y};e.remove()},wall:e=>{e.tool='#';e.paint({x,y},true)},moved:e=>e.shift({x,y},free[(x*7+y*13)%free.length]),turned:e=>{e.marked={x,y};e.turn()}}
    for(const [what,f] of Object.entries(tries)){if(what==='turned'&&!isGuard(t))continue;const e=new Editor(l);f(e);n++;assert.notEqual(validate(e.level),'Ungültiges Level.',l.name+': '+t+' at '+x+','+y+' '+what);create(e.level)}
  }))
}
console.log('form ok, '+n+' changes in the editor')
