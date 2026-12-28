// Floor coordinates run down-right and down-left. A digit encodes a patrol
// (0–3) or a stationary scanner (4–7), starting at the corresponding heading.
export const dirs = [[1,0],[0,1],[-1,0],[0,-1]]
export const missions = [
  {name:'Sektor Null', rows:[
    '   .....   ',
    '  ....*..B.',
    ' ...##....E',
    '.......##..',
    '.*..5......',
    '...#......T',
    '.B.#...0...',
    '.....##..B.',
    '..B.....*..',
    '.S........ ',
    '   ....    '
  ]},
  {name:'Doppelschleuse', rows:[
    '   ......#....E',
    ' ..A..B..#.##..',
    ' ..##..5.#...*.',
    ' ...*....D..T..',
    '..B...##.###D##',
    '...##..T.#.....',
    '..3..H...#..2..',
    '.B..B..#.#.##..',
    '.....#...D...*.',
    '.S.#...#.#.BL. ',
    '...#..A..#.... '
  ]},
  {name:'Das Zahlenschloss', pin:'417', rows:[
    '    ..A..##.....  ',
    '  ...B...#..*..#. ',
    ' ..*...6.#.B...#..',
    ' ..##....#....3#E.',
    '...##.B..D.T...#..',
    '.B.....T.#...##...',
    '....####.######P##',
    '..0..L.#.....H.T..',
    '...B...#.*.#.#..B.',
    '##.##..##..#.#....',
    '....#..H.0...#..*.',
    '.S..#.N...B..#... ',
    '....#...##...#..  '
  ]},
  // Four cores in any order. Whoever flies straight to the one in the court is seen; the lure turns both of its
  // guards to the south, then the way in from the east is free.
  {name:'Der Kreuzgang', rows:[
    '  ..........6..  ',
    ' ..*....H....*.. ',
    ' ...B........... ',
    ' ..#.#.#.#.#B#.. ',
    ' .......7....... ',
    ' ..#.........#.. ',
    ' .........B..... ',
    ' ..#....*....#.4 ',
    ' ....H.......... ',
    ' ..#....7....#.. ',
    ' ....B........H. ',
    ' ..#.#.T.T.#.#.. ',
    ' ........L...... ',
    ' .*.3........... ',
    '  .....S.E.....  '
  ]},
  // The current runs as a wave: the thief needs 16 ticks per field, trap() moves on by 17 per x. Behind the red
  // towards -x it is safe for any length, towards +x or +y four fields are already deadly at every moment.
  {name:'Mit dem Strom', rows:[
    ' ...            ... ',
    '.....          .....',
    '....ATTTTTTTTT......',
    ' ...            .*. ',
    ' ...             T  ',
    ' ...             T  ',
    ' .......7*       T  ',
    '...0.......     ... ',
    '...........    .....',
    '....   ....    E..S.',
    '...H   0..*    .... ',
    '....   H...    T    ',
    '.*.........    T    ',
    '...0.......    .    ',
    ' .....*...D.....    '
  ]},
  // Closed gates block the sight of the guards too. The last switch opens all of them at once.
  {name:'Freie Sicht', rows:[
    '   .A...         ',
    '   .....         ',
    '   .....*....A   ',
    '   ...........   ',
    '   ..##DDD##..   ',
    ' ....#..7..#.... ',
    ' ....#....4D.... ',
    ' .S..#7..*.D*... ',
    ' ....#.....D.... ',
    ' ....#.5...#.... ',
    '   ..##DDD##..   ',
    '   .....*.....   ',
    '   ...........   ',
    '         ...E.   ',
    '         .....   '
  ]}
]
export const at=(l,x,y)=>l.rows[y]?.[x]||' '
export function cells(l){
  return l.rows.flatMap((row,y)=>Array.from(row,(t,x)=>({x,y,t}))).filter(p=>p.t!==' ')
}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const isGuard=t=>/^[0-7]$/.test(t)
export function validate(l) {
  if(!l || !l.rows?.[0] || typeof l.name!=='string'||l.name.length>32||!Array.isArray(l.rows)||!l.rows.length||
      l.rows.length>24||l.rows.some(s=>typeof s!=='string'||s.length!==l.rows[0].length||!s.length||s.length>24||/[^ .SE*#B0-7TADNPHL]/.test(s))||
      (l.pin!==undefined&&(typeof l.pin!=='string'||!/^\d{3}$/.test(l.pin))))return 'Ungültiges Level.'
  const tiles=l.rows.join('')
  if(tiles.split('S').length!==2||tiles.split('E').length!==2)return 'Platziere einen Start und einen Ausgang.'
  if(!tiles.includes('*'))return 'Platziere mindestens einen Datenkern.'
  if(tiles.includes('D')&&!tiles.includes('A'))return 'Ein Tor braucht einen Schalter.'
  if(tiles.includes('P')&&(!tiles.includes('N')||!l.pin))return 'Das PIN-Tor braucht einen Hinweis und eine dreistellige PIN.'
  if(tiles.match(/[0-7]/g)?.length>18)return 'Maximal 18 Drohnen pro Level.'
  const g=create(l)
  // Flood fill to a fixed point: keys must be reachable before their doors.
  let seen
  for(let i=0;i<3;i++){
    seen=new Set()
    const q=[g.player]
    while(q.length){
      const {x,y}=q.pop(),key=y*32+x
      if(seen.has(key)||solid(g,x,y))continue
      seen.add(key)
      for(const [dx,dy] of dirs)q.push({x:x+dx,y:y+dy})
    }
    if(g.objects.filter(o=>o.t==='A').every(p=>seen.has(p.y*32+p.x)))g.open=true
    if(g.objects.some(o=>o.t==='N'&&seen.has(o.y*32+o.x)))g.unlocked=true
  }
  if(g.objects.some(p=>'*E'.includes(p.t)&&!seen.has(p.y*32+p.x)))return 'Ausgang oder Datenkern unerreichbar. Prüfe Wege und Tore.'
}
// Replays store the fields that were tapped, so an old one needs the old way finding (rules 1).
// 1: first version. 2: routes avoid live wires. 3: guards notice faster the nearer they
// are, the cloak has one charge and only a data core fills it again. 4: a lure takes a moment to
// turn heads, so there is time to leave, and holds them longer.
export const RULES=4
export function create(level,rules=RULES){
  const objects=cells(level), start=objects.find(p=>p.t==='S')||{x:0,y:0}
  const guards=objects.filter(p=>isGuard(p.t)).map(p=>{
    const d=p.t%4,[dx,dy]=dirs[d]
    let length=0
    if(+p.t<4)while(length<3 && '.*TSHL'.includes(at(level,p.x+dx*(length+1),p.y+dy*(length+1))))length++
    return {...p,d,dx,dy,length}
  })
  const g={level,objects,guards,player:{...start},tick:0,path:[],log:[],events:[],taken:new Set(),lures:new Set(),switches:new Set(),
    total:objects.filter(o=>o.t==='*').length,alarm:0,cloak:0,cool:0,charge:1,rules}
  positionGuards(g)
  return g
}
export function positionGuards(g){
  for(const p of g.guards){
    const cycle=120+p.length*42
    const phase=g.tick/cycle
    const u=(phase%1)*cycle
    const along=Math.min(1,u/(cycle-52))
    const offset=p.length*(Math.floor(phase)%2?1-along:along)
    p.cx=p.x+offset*p.dx
    p.cy=p.y+offset*p.dy
    p.angle=p.d*Math.PI/2+(p.length? (Math.floor(phase)+Math.max(0,(u-cycle+52)/52))*Math.PI:
      Math.sin(phase*Math.PI*.72)*1.23)
    p.range=p.length?3.5:3.85
    if(g.lure&&g.tick<g.lure.until){
      const dx=g.lure.x-p.cx,dy=g.lure.y-p.cy
      if(Math.hypot(dx,dy)<6){
        const diff=Math.atan2(dy,dx)-p.angle
        const turn=Math.min(1,(g.lure.until-g.tick)/24,g.rules>3?Math.max(0,g.tick-g.lure.start-30)/40:(g.tick-g.lure.start)/24)
        p.angle+=Math.atan2(Math.sin(diff),Math.cos(diff))*turn
      }
    }
  }
}
export function solid(g,x,y){
  const t=at(g.level,x,y)
  return ' #B'.includes(t)||t==='D'&&!g.open||t==='P'&&!g.unlocked
}
// Grid traversal shared by the rendered vision fan and the simulation.
export function ray(g,p,a,max=p.range){
  const dx=Math.cos(a),dy=Math.sin(a), sx=Math.sign(dx),sy=Math.sign(dy)
  let x=Math.round(p.cx),y=Math.round(p.cy)
  let tx=dx?(x+.5*sx-p.cx)/dx:Infinity,ty=dy?(y+.5*sy-p.cy)/dy:Infinity
  while(Math.min(tx,ty)<max){
    const t=Math.min(tx,ty)
    if(tx<ty){x+=sx;tx+=Math.abs(1/dx)}else{y+=sy;ty+=Math.abs(1/dy)}
    if(solid(g,x,y))return t
  }
  return max
}
export const spread=.52
export const trap=(g,p)=>(g.tick+17*p.x+25*p.y)%210
export function route(g,x,y){
  const start=g.path[0]||g.player
  // Live wires and lures are walked around when the detour is short.
  const cost=(a,b)=>g.rules>1&&(at(g.level,a,b)==='T'||at(g.level,a,b)==='L'&&!g.lures.has(b*32+a))?9:1
  const queue=[{x:start.x,y:start.y,path:[],far:0}],seen=new Set()
  for(let i=0;i<queue.length;i++){
    if(g.rules>1){
      let best=i
      for(let j=i+1;j<queue.length;j++)if(queue[j].far<queue[best].far)best=j
      if(best>i){const [q]=queue.splice(best,1);queue.splice(i,0,q)}
    }
    const cur=queue[i],key=cur.y*32+cur.x
    if(seen.has(key))continue
    seen.add(key)
    if(cur.x===x&&cur.y===y)return cur.path
    for(const [dx,dy] of dirs){
      const a=cur.x+dx,b=cur.y+dy
      if(!solid(g,a,b)||a===x&&b===y&&at(g.level,a,b)==='P')
        queue.push({x:a,y:b,path:[...cur.path,{x:a,y:b}],far:cur.far+cost(a,b)})
    }
  }
  return null
}
export function action(g,x,y){
  if(g.result)return
  if(x==='cloak'){
    if(g.rules>2){
      if(!g.charge||g.cloak)return
      g.charge=0
    }else if(g.cool)return
    else g.cool=540
    g.cloak=144;g.events.push('cloak')
  }else if(x==='pin'){
    if(!g.pinPrompt)return
    g.pinPrompt=false
    if(y===g.level.pin){g.unlocked=true;g.events.push('open')}
    else g.path=[]
  }else{
    const path=route(g,x,y)
    if(!path)return false
    g.path=g.path.length?[g.path[0],...path]:path
  }
  g.log.push([g.tick,x,y??null])
  return true
}
function arrive(g,p){
  const t=at(g.level,p.x,p.y),k=p.y*32+p.x
  if(t==='*'&&!g.taken.has(k)){
    g.taken.add(k);g.charge=1;g.events.push('collect')
  }else if(t==='A'&&!g.switches.has(k)){
    g.switches.add(k)
    g.open=g.switches.size===g.objects.filter(o=>o.t==='A').length
    g.events.push(g.open?'open':'switch')
  }else if(t==='L'&&!g.lures.has(k)){
    g.lures.add(k)
    g.lure={x:p.x,y:p.y,start:g.tick,until:g.tick+(g.rules>3?360:255)}
    g.events.push('lure')
  }else if(t==='N'){g.note=true;g.events.push('note')}
  else if(t==='E'){
    if(g.taken.size===g.total)g.result='win'
    else g.events.push('locked')
  }
}
export function step(g){
  if(g.result||g.pinPrompt)return
  g.tick++
  positionGuards(g)
  if(g.cloak)g.cloak--
  if(g.cool)g.cool--
  const p=g.player,q=g.path[0]
  if(q){
    if(solid(g,q.x,q.y)){g.pinPrompt=true;g.events.push('pin');return}
    const d=dist(q,p),speed=1/16
    if(d<=speed){
      Object.assign(p,g.path.shift())
      arrive(g,p)
    }else{
      p.x+=(q.x-p.x)*speed/d;p.y+=(q.y-p.y)*speed/d
    }
  }
  const tile={x:Math.round(p.x),y:Math.round(p.y)}
  if(at(g.level,tile.x,tile.y)==='T'&&trap(g,tile)<88)g.result='trap'
  g.hidden=at(g.level,tile.x,tile.y)==='H'
  let near=Infinity // how close the nearest guard is that sees the thief
  for(const b of g.guards){
    const dx=p.x-b.cx,dy=p.y-b.cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
    if(g.cloak&&(g.rules<3||d>=.52))continue // a cloak does not help whoever bumps into them
    if(d<.52||(!g.hidden||d<1.3)&&d<b.range&&Math.cos(a-b.angle)>Math.cos(spread)&&ray(g,b,a,d)>=d)near=Math.min(near,d)
  }
  const exposed=near<Infinity
  if(exposed&&!g.alarm)g.events.push('alert')
  const fast=near<1.6?5:near<2.6?3:2
  g.alarm=Math.max(0,g.alarm+(g.rules>2?exposed?fast:-.8:exposed?1:-1.6))
  if(g.alarm>=40)g.result='caught'
  if(g.result)g.events.push(g.result)
}
