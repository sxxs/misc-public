// Floor coordinates run down-right and down-left. A digit encodes a patrol
// (0–3) or a stationary scanner (4–7), starting at the corresponding heading.
export const dirs = [[1,0],[0,1],[-1,0],[0,-1]]
export const missions = [
  // The left core teaches tapping and flying around a crate before the first timed crossing. The scanner never reaches it.
  // The crate stands one field away from it, directly behind a crate it seemed to lie on top.
  {name:'Sektor Null', rows:[
    '   .....   ',
    '  ....*..B.',
    ' ...##....E',
    '.......##..',
    '....5......',
    '*..#......T',
    '...#...0...',
    '.B...##..B.',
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
  ]},
  // One key core for two yellow gates, and guards behind both: an open gate is their window. What lies on the left is
  // reached while the RIGHT gate is open, and the other way round. Measured with real alarm: no way through the arm of the
  // open gate at any moment, crosswise always. The guard at the bottom has nothing to do with it, windows of 2 s and more.
  // No cloak: one charge leads in, the core inside fills it and it leads out again, and the thought would be gone.
  {name:'Ein Kern, zwei Tore', cloak:false, kind:[[6,5]], rows:[
    '          ...        ',
    '        ..S...       ',
    '        .k....       ',
    '        .F..F..      ',
    '#########.....#######',
    '##5.5.5##.###.##5.5##',
    '#GGGGGGGGG###GGGGGGG#',
    'EA............D....**',
    '         .....       ',
    '          ...        ',
    '         5.*.        '
  ]},
  // One wide gate for the loot and for three guards. Whoever leaves it open does not get home: measured with real
  // alarm, no way at any moment. The guards sit directly behind it for that reason. No cloak, it would get past them.
  {name:'Tür zu', cloak:false, kind:[[10,5]], rows:[
    '########          ',
    '#.....*#          ',
    '#.....*#          ',
    '#...*..#          ',
    '#......########   ',
    '#.....3#5.5.5.#   ',
    '####GGGGGGGGGG####',
    '  ..............  ',
    '  .F.         ... ',
    '  ...         .Sk.',
    '              ... ',
    '               E  '
  ]},
  // From the front she sees you, from behind her cores are yours. Two guards walk in step: whoever passes the first
  // at the right moment comes at the wrong one for the second, so a pause in the corner between them is needed.
  {name:'Von hinten', cloak:false, backs:[[1,1,'***'],[11,4,'***']], rows:[
    ' .     .....    ',
    '.7.    .....    ',
    ' ...  .#...     ',
    '  .......2......',
    '  ...  ....3..E.',
    ' .S.   ..B......',
    ' ...   .....    '
  ]},
  // The key is in the back of a guard, and both gates have guards behind them: with either one open nobody passes its
  // corridor, measured with real alarm. No cloak for the same reason as in the eighth, it could even get you stuck.
  {name:'Tür zu, die zweite', cloak:false, backs:[[4,12,'**k'],[16,14,'***']], rows:[
    '     ######         ',
    '     #*...#         ',
    '     #..H.#         ',
    '     #...*#######   ',
    '     #0...#5.5.5#   ',
    '     ##GGGGGGGGG##  ',
    '  ................. ',
    '.....1....       ...',
    '.........F       .S.',
    '......           .E.',
    '......              ',
    '......           .F.',
    '....0...............',
    '     #GGGGGGGGGGGG# ',
    '     #7.7.7#1...1.# ',
    '     #######......# ',
    '           #......# ',
    '           #......# ',
    '           ######## '
  ]},
  // An empty guard (W) hangs in the only way to the exit. Three cores wake it up, from then on two drones are flown in
  // turns and both have to leave. The rooms are small and easy: the second drone is the only new thing.
  {name:'Die leere Wache', cloak:false, backs:[[3,4,'***']], rows:[
    '    .....    ####  ',
    '   .......   #E..  ',
    '  ..*.....   ###.  ',
    '  ....B...   #...  ',
    '  .0......   #...  ',
    '  ........   4..H  ',
    '  ...#....   #...  ',
    '  ...###.#####...  ',
    '  .S.......W.....  ',
    '  ...############  ',
    '  ....##5###5##### ',
    '   ......B....B... ',
    '    ...B.......B.. ',
    '     ...B..H.B...* '
  ]},
  // Two drones from the start (Z), keys and cables cross over. The key that lets the hero out opens the shutter of three
  // guards too and locks the other one in behind them: with it open nobody passes the corridor, measured with real alarm.
  // The way out is the first key, forgotten in the socket at the beginning: the hero brings it to the side door and back.
  // Six times in or out, 36 states, none without a way, one drone alone cannot do it. Windows of 5 s and more.
  {name:'Jede für die andere', cloak:false, links:[[1,3,16,5],[4,4,2,6],[8,4,2,1],[9,1,16,5]], rows:[
    '.S..    #.5.5.5.#  ',
    'E.F.    #GGGGGGG#  ',
    '.... ..............',
    '#GG##..           .',
    '.*..G...G..........',
    '....G...G.......F..',
    'k.F.#..  .....B...k',
    '.Z..      *.0....*.'
  ]},
  // Whoever calls is looked at, and through the open gates she is seen: at the lure nobody survives while the key is in.
  // So the key comes out and locks her in with the lure. Then the roles change: the guard robbed first has cleared the way
  // to the lure for the hero, and the one that called takes the last two cores. The thief has 4 s and more after a call.
  {name:'Köder und Dieb', cloak:false, backs:[[5,3,'*'],[11,5,'**']], rows:[
    ' ..               ',
    ' .         7      ',
    'E.        GG      ',
    ' ....6....L..G.4..',
    ' .       GG   .   ',
    '..F.     5 5  .   ',
    '.S..       ....   ',
    '5..k        ..Z   '
  ]}
]
// For players who fly through everything at the first try. Either the same mission with one more guard, measured so that a
// hasty flight fails twice as often, a patient one hardly more, or a map of its own with a harder knot. Briefing: h and the index.
const plus=(m,x,y,t)=>({...m,rows:m.rows.map((r,i)=>i===y?r.slice(0,x)+t+r.slice(x+1):r)})
export const harder={3:plus(missions[3],5,0,'6'),5:plus(missions[5],7,2,'1'),
  // A key that is locked in keeps working: the gate on the right hangs on the socket in the small room, so one key stays
  // there behind the closed door. Six times in or out, 15 states, none without a way.
  6:{name:'Zwei Schlüssel, drei Tore', cloak:false, kind:[[15,2]], links:[[10,2,2,1]], rows:[
    ' ...  ...*#H...*',
    ' .F.  ..k.#...B.',
    ' ...  ....G..B.6',
    ' ...  ....#...B.',
    ' #G#  ##G##H...*',
    '..... .....     ',
    '.F.........F... ',
    '...S....k.....E ',
    ' ...............',
    '  ...   ...     '
  ]},
  // The socket of the big gate is on the wrong side of it: with the gate open nobody passes the corridor. The second key
  // opens a way round on the far side first, and before the exit the gate has to be shut again.
  7:{name:'Auf der falschen Seite', cloak:false, kind:[[10,3]], links:[[4,4,17,6],[5,8,3,7]], rows:[
    '########            ',
    '#..*...#            ',
    '#......##########   ',
    '#.*..*.#5.5.5.5.#   ',
    '####GGGGGGGGGGGG####',
    '  ................  ',
    '  ...      E   ..F. ',
    '  .F.          ..S. ',
    '  ...G.........kk.. '
  ]},
  // Either gate open means eyes on the way to the exit. Both keys come out from the inside: everything shuts, and the exit
  // is inside. Four times in or out, none without a way.
  9:{name:'Von innen zu', cloak:false, kind:[[8,6]], backs:[[7,2,'**k']], links:[[3,7,2,3],[12,7,1,8]], rows:[
    ' ...   ....           ',
    ' .S...........        ',
    ' ......4.......       ',
    ' .F..... ......       ',
    ' .....     .....      ',
    '   .#######..#####    ',
    '   .##5.5###.##5.5##  ',
    '*k.GGGGGGG##GGGGGGG**.',
    '.F.................*.E',
    '....       .*.     ...'
  ]},
  // A lock: with one key only one door is open at a time, so the one outside changes the socket behind the one inside. The
  // second key gets one of them through, and has to come all the way back for the other. Eight times in or out, 90 states,
  // none without a way. One guard only, at the core on the floor.
  11:{name:'Die Schleuse', cloak:false, links:[[1,3,0,1],[3,4,3,1]], rows:[
    '.S..      #...#    ',
    'F..F      #*.*#    ',
    '.Zk.      ##G##    ',
    '#GG#...............',
    '...G..............E',
    '.k.G.....F.........',
    '       .........   ',
    '        0...*...   '
  ]}
}
// The guards that answer the telephone when Vera calls, first and second. Fixed and measured: a sleeping guard takes the edge
// off the timing and never opens a way round the thought of the mission. A guard with cores in its back must not sleep,
// nobody could empty it. The harder versions with a map of their own have at most one to spare.
const rests=[[[4,4],[7,6]],[[7,2]],[[9,10],[2,7]],[[4,13]],[[3,13],[3,7]],[[6,7]],[[9,10]],[[6,5]],[[9,3]],[[5,7],[6,4]],[[12,10],[8,10]],[[12,7]],[[0,7]]]
const extra={3:[5,0],5:[7,2]} // the additional guard of a harder version comes first
const spare={6:[[15,2]],11:[[8,7]]}
// Their indices in g.guards, for the action `rest`.
export function answering(level){
  const n=number(level),list=n<0?[]:harder[n]!==level?rests[n]:extra[n]?[extra[n],...rests[n]]:spare[n]||[]
  const guards=list.length?create(level).guards:[]
  return list.map(([x,y])=>guards.findIndex(b=>b.x===x&&b.y===y))
}
export const number=l=>missions.findIndex((m,i)=>m===l||harder[i]===l) // -1: a level somebody built
export const at=(l,x,y)=>l.rows[y]?.[x]||' '
export function cells(l){
  return l.rows.flatMap((row,y)=>Array.from(row,(t,x)=>({x,y,t}))).filter(p=>p.t!==' ')
}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const isGuard=t=>/^[0-7]$/.test(t)
// Cores in the back of a guard: [x, y of the guard, one to three of * (loot) and k (key core)].
const sound=(l,backs)=>Array.isArray(backs)&&backs.every((b,i)=>Array.isArray(b)&&b.length===3&&
  Number.isInteger(b[0])&&Number.isInteger(b[1])&&isGuard(at(l,b[0],b[1]))&&typeof b[2]==='string'&&/^[*k]{1,3}$/.test(b[2])&&
  !backs.slice(0,i).some(o=>o[0]===b[0]&&o[1]===b[1]))
// Cables that do not lead to the nearest socket: [x, y of a field of the gate, x, y of the socket].
const wired=(l,links)=>Array.isArray(links)&&links.every((c,i)=>Array.isArray(c)&&c.length===4&&c.every(Number.isInteger)&&
  at(l,c[0],c[1])==='G'&&at(l,c[2],c[3])==='F'&&!links.slice(0,i).some(o=>o[0]===c[0]&&o[1]===c[1]))
// Guards of the second kind: [x, y].
const second=(l,kin)=>Array.isArray(kin)&&kin.every((b,i)=>Array.isArray(b)&&b.length===2&&b.every(Number.isInteger)&&isGuard(at(l,...b))&&
  !kin.slice(0,i).some(o=>o[0]===b[0]&&o[1]===b[1]))
// Guards that are drawn as the second kind without any change to what they do: [x, y]. Only view.js looks at it.
export function validate(l) {
  if(!l || !l.rows?.[0] || typeof l.name!=='string'||l.name.length>32||!Array.isArray(l.rows)||!l.rows.length||
      l.rows.length>24||l.rows.some(s=>typeof s!=='string'||s.length!==l.rows[0].length||!s.length||s.length>24||/[^ .SE*#B0-7TADNPHLkFGWZ]/.test(s))||
      (l.cloak!==undefined&&typeof l.cloak!=='boolean')||(l.backs!==undefined&&!sound(l,l.backs))||(l.links!==undefined&&!wired(l,l.links))||(l.kin!==undefined&&!second(l,l.kin))||(l.kind!==undefined&&!second(l,l.kind))||
      (l.pin!==undefined&&(typeof l.pin!=='string'||!/^\d{3}$/.test(l.pin))))return 'Ungültiges Level.'
  const tiles=[...l.rows,...(l.backs||[]).map(b=>b[2])].join('')
  if(tiles.split('S').length!==2||tiles.split('E').length!==2)return 'Platziere einen Start und einen Ausgang.'
  if(!tiles.includes('*'))return 'Platziere mindestens einen Kern.'
  if(tiles.includes('D')&&!tiles.includes('A'))return 'Ein Tor braucht einen Schalter.'
  if(tiles.includes('P')&&(!tiles.includes('N')||!l.pin))return 'Das PIN-Tor braucht einen Hinweis und eine dreistellige PIN.'
  if(tiles.includes('G')&&!(tiles.includes('F')&&tiles.includes('k')))return 'Ein gelbes Tor braucht eine Fassung und einen Schlüsselkern.'
  if(tiles.split('W').length>2)return 'Maximal eine leere Wache pro Level.'
  if(tiles.split('Z').length>2||/Z/.test(tiles)&&/W/.test(tiles))return 'Maximal eine zweite Drohne pro Level.'
  if(tiles.split('F').length>7)return 'Maximal sechs Fassungen pro Level.'
  if(tiles.match(/[0-7]/g)?.length>18)return 'Maximal 18 Drohnen pro Level.'
  if(!possible(create(l)))return 'Ausgang oder Kern unerreichbar. Prüfe Wege und Tore.'
}
// Can everything be reached, leaving guards and current aside? What lies in reach is always taken. The sockets are the
// only thing that can be undone, so every way of filling them is tried. Of two drones each carries its own key cores.
// `todo` may hold a state to begin with, `all` collects every state there is (nobody gets stuck if each of them is possible).
export function possible(g,todo,all){
  const id=p=>p.y*32+p.x,two=!!g.other,full=g.guards.filter(b=>b.back),reach=new Map(full.map(b=>[b,rear(g,b)])),known=new Set()
  // Things that are taken: the field, from where, loot and key cores in it.
  const things=[...g.objects.filter(o=>'*ANk'.includes(o.t)).map(o=>({k:id(o),t:o.t,from:[id(o)],loot:+(o.t==='*'),keys:+(o.t==='k')})),
    ...full.map(b=>({k:slot(b,0),t:'b',from:reach.get(b),loot:b.back.split('*').length-1,keys:b.back.split('k').length-1}))]
  const exit=g.objects.filter(o=>o.t==='E').map(id)
  const flood=k=>{
    const field=new Set(),q=[k]
    while(q.length){
      const key=q.pop(),x=key%32,y=key>>5
      if(field.has(key)||key!==k&&solid(g,x,y))continue
      field.add(key)
      for(const [dx,dy] of dirs)if(x+dx>=0&&y+dy>=0)q.push(key+dx+dy*32)
    }
    return field
  }
  todo=todo?[...todo]:[{at:[g.player,...two?[g.other.drone]:[]].map(id),plugged:[],got:[],keys:[0,0]}]
  while(todo.length){
    const state=todo.pop(),have=new Set(state.got),keys=[...state.keys]
    let fields
    g.plugged=new Set(state.plugged)
    for(let before=-1;before!==have.size;){ // again after every new thing: a switch may open more
      before=have.size
      const got=t=>things.filter(o=>o.t===t&&have.has(o.k)),loot=things.reduce((n,o)=>n+(have.has(o.k)?o.loot:0),0)
      g.awake=!g.empty||loot>=NEED;g.open=got('A').length===things.filter(o=>o.t==='A').length;g.unlocked=got('N').length>0
      fields=state.at.map(flood)
      for(const o of things)if(!have.has(o.k)&&(!two||!o.keys)&&o.from.some(k=>fields.some(f=>f.has(k)))){have.add(o.k);keys[0]+=o.keys}
    }
    const name=[[...g.plugged].sort(),fields.map(f=>Math.min(...f)),[...have].sort(),keys].join('|')
    if(known.has(name))continue
    known.add(name)
    all?.push(state)
    if(!all&&things.every(o=>!o.loot||have.has(o.k))&&exit.some(k=>fields.every(f=>f.has(k))))return true
    if(known.size>4000)return false
    fields.forEach((field,i)=>{
      const mine=n=>keys.map((k,j)=>j===i?k+n:k)
      // Who takes a key core matters: the other one may need it.
      for(const o of things)if(!have.has(o.k)&&o.from.some(k=>field.has(k)))todo.push({...state,got:[...have,o.k],keys:mine(o.keys)})
      for(const o of g.objects){
        const k=id(o),out=state.plugged.includes(k)
        if(o.t!=='F'||!field.has(k)||!out&&!keys[i])continue
        const next={plugged:out?state.plugged.filter(p=>p!==k):[...state.plugged,k],got:[...have],keys:mine(out?1:-1)}
        g.plugged=new Set(next.plugged)
        if(!two){todo.push({...next,at:[k]});continue}
        // A gate that closes may part the way of the other one: it can be on either side.
        const left=new Set([...fields[1-i]].filter(p=>!solid(g,p%32,p>>5)))
        for(const p of left){flood(p).forEach(q=>left.delete(q));todo.push({...next,at:i?[p,k]:[k,p]})}
      }
    })
  }
  return false
}
// The fields from which the back of a guard comes within reach at some moment of its round.
function rear(g,b){
  const keys=new Set(),open={...g,open:true,awake:true,unlocked:true,plugged:new Set(g.cables.values())}
  const look=()=>{
    positionGuards(open)
    for(let y=Math.round(b.cy)-2;y<b.cy+2;y++)for(let x=Math.round(b.cx)-2;x<b.cx+2;x++)if(!solid(open,x,y)&&behind(open,b,{x,y}))keys.add(y*32+x)
  }
  // Looking at a lure it may open its back to another side.
  for(const lure of [null,...g.objects.filter(o=>o.t==='L')])for(open.tick=lure?100:0;open.tick<(lure?102:700);open.tick+=2){
    open.lure=lure&&{x:lure.x,y:lure.y,start:0,until:360}
    if(b.kin)b.call=lure&&{x:lure.x,y:lure.y,from:0,until:360}
    look()
  }
  if(b.kin){
    b.call=null
    for(const lure of g.objects.filter(o=>o.t==='L')){ // on the way to a lure too
      open.tick=0;positionGuards(open)
      if(dist({x:b.cx,y:b.cy},lure)<6&&(b.trip=journey(open,b,lure)))for(;open.tick<b.trip.end;open.tick+=2)look()
      b.trip=null
    }
  }
  return [...keys]
}
// Cores from a back are counted in `taken` like all others, with numbers beyond those of the fields.
export const NEED=3 // cores that wake an empty guard
const slot=(b,i)=>1024+(b.y*32+b.x)*4+i
// Every yellow gate hangs on the socket nearest to it, unless the level says otherwise. Fields next to each other are one gate.
function cables(objects,links=[]){
  const to=new Map(),left=new Set(objects.filter(o=>o.t==='G')),sockets=objects.filter(o=>o.t==='F')
  for(const first of left){
    const gate=[first];left.delete(first)
    for(const a of gate)for(const b of left)if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1){gate.push(b);left.delete(b)}
    let best,far=Infinity
    for(const s of sockets)for(const p of gate)if(dist(s,p)<far){far=dist(s,p);best=s}
    const link=links.find(l=>gate.some(p=>p.x===l[0]&&p.y===l[1]))
    if(link)best={x:link[2],y:link[3]}
    if(best)for(const p of gate)to.set(p.y*32+p.x,best.y*32+best.x)
  }
  return to
}
// Replays store the fields that were tapped, so an old one needs the old way finding (rules 1).
// 1: first version. 2: routes avoid live wires. 3: guards notice faster the nearer they
// are, the cloak has one charge and only a data core fills it again. 4: a lure takes a moment to
// turn heads, so there is time to leave, and holds them longer. 5: cores in the back of a guard.
// 6: whoever is seen makes the guards wary for the rest of the attempt, whoever is not never notices any of it.
// 7: the help after failed attempts also works where the cloak is out of order.
// 8: guards of the second kind (`kin`), a level without them stays as it was.
export const RULES=8
// By how wary they are (never, once, more often): ticks of alarm until the thief is caught, length of the cloak.
export const WARY={limit:[40,24,16],cloak:[144,72,72],from:10,look:180}
const by=(list,g,n=g.wary)=>list[Math.max(0,Math.min(n,list.length-1))]
// What a sighting adds counts from the next one on: the limit must not drop while somebody is being seen.
export const limit=g=>g.rules<6?40:Math.round(by(WARY.limit,g,g.wary-(g.marked?1:0))*(1-.2*g.strict))+g.mercy*(g.level.cloak===false&&g.rules<7?0:6)
export const cloakTime=g=>g.rules<6?144:by(WARY.cloak,g)*(1-.25*g.strict)
export function create(level,rules=RULES){
  const objects=cells(level), start=objects.find(p=>p.t==='S')||{x:0,y:0}
  const guards=objects.filter(p=>isGuard(p.t)).map(p=>{
    const d=p.t%4,[dx,dy]=dirs[d]
    let length=0
    if(+p.t<4)while(length<3 && '.*TSZHLkF'.includes(at(level,p.x+dx*(length+1),p.y+dy*(length+1))))length++
    const back=rules>4&&level.backs?.find(b=>b[0]===p.x&&b[1]===p.y)?.[2]
    const kin=rules>7&&level.kin?.some(b=>b[0]===p.x&&b[1]===p.y)
    const kind=level.kind?.some(b=>b[0]===p.x&&b[1]===p.y)
    return {...p,d,dx,dy,length,...kind?{kind}:{},...back?{back,asleep:0}:{},...kin?{kin,lag:0,trip:null,call:null}:{}}
  })
  const z=objects.find(o=>o.t==='Z') // a second drone from the start, awake for so long that nobody watches her wake up
  const g={level,objects,guards,player:{...start},tick:0,path:[],log:[],events:[],taken:new Set(),lures:new Set(),switches:new Set(),
    wary:0,mercy:0,strict:0,
    empty:objects.find(o=>o.t==='W')||null,awake:z?-600:0,other:z?{drone:{x:z.x,y:z.y,t:'S',second:true},path:[],still:0,keys:0}:null,wake:false,
    keys:0,found:new Set(),plugged:new Set(),cables:cables(objects,level.links),use:null,
    total:objects.filter(o=>o.t==='*').length+guards.reduce((n,b)=>n+(b.back||'').split('*').length-1,0),alarm:0,cloak:0,cool:0,charge:level.cloak===false?0:1,rules}
  if(z)g.two=true
  if(guards.some(b=>b.kin))g.beeps=[] // who tells whom, and when
  positionGuards(g)
  return g
}
export function positionGuards(g){
  for(const p of g.guards){
    if(p.asleep)continue // stays where it was
    const cycle=120+p.length*42
    const phase=(p.kin?clock(g,p):g.tick)/cycle
    const u=(phase%1)*cycle
    const along=Math.min(1,u/(cycle-52))
    const offset=p.length*(Math.floor(phase)%2?1-along:along)
    p.cx=p.x+offset*p.dx
    p.cy=p.y+offset*p.dy
    p.angle=p.d*Math.PI/2+(p.length? (Math.floor(phase)+Math.max(0,(u-cycle+52)/52))*Math.PI:
      Math.sin(phase*Math.PI*.72)*1.23)
    p.range=p.length?3.5:3.85
    if(p.kin){
      p.calm=p.angle
      if(p.trip&&g.tick<p.trip.end)travel(g,p)
    }
    if(g.spot&&g.tick<g.spot.until){ // everybody near turns to where the thief was seen
      const dx=g.spot.x-p.cx,dy=g.spot.y-p.cy,d=Math.hypot(dx,dy)
      if(d<6&&d>.6){
        const diff=Math.atan2(dy,dx)-p.angle
        p.angle+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,(g.spot.until-g.tick)/24,Math.max(0,g.tick-g.spot.start-20)/40)
      }
    }
    if(p.kin){if(p.call&&!p.trip)listen(g,p)}
    else if(g.lure&&g.tick<g.lure.until){
      const dx=g.lure.x-p.cx,dy=g.lure.y-p.cy
      if(Math.hypot(dx,dy)<6){
        const diff=Math.atan2(dy,dx)-p.angle
        const turn=Math.min(1,(g.lure.until-g.tick)/24,g.rules>3?Math.max(0,g.tick-g.lure.start-30)/40:(g.tick-g.lure.start)/24)
        p.angle+=Math.atan2(Math.sin(diff),Math.cos(diff))*turn
      }
    }
  }
}
// ---- the second kind of guard
// What one of them notices all of them know: a lure within earshot, a thief that one of them sees. It is passed on from one
// to the nearest that does not know it yet, over the whole map; hearing it is no reason to begin again. All turn to the
// place, only one goes there: the one with the shortest way among those that heard the lure itself. It stops where its
// sensor sees the lure, looks as long as it calls, flies home and goes on with its round where it left off. Without a way there
// it only turns; if a gate closes behind it, it waits in front of the gate.
export const KIN={talk:true,go:true,hop:24,start:84,turn:24,pace:40,sees:3.2,look:90}
// Its own clock stands still while it is away.
const clock=(g,b)=>(b.trip?g.tick<b.trip.end?b.trip.start:b.trip.start+g.tick-b.trip.end:g.tick)-b.lag
const towards=(from,to,k)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k
function listen(g,b){
  const k=Math.min(1,(b.call.until-g.tick)/24,Math.max(0,g.tick-b.call.from)/40),a=Math.atan2(b.call.y-b.cy,b.call.x-b.cx)
  if(k>0)b.angle=towards(b.angle,a,k)
}
function travel(g,b){ // a list of places, times and headings, so that it can be looked up for any moment
  const f=b.trip.frames;let i=1
  while(i<f.length-1&&f[i].t<g.tick)i++
  const p=f[i-1],q=f[i],k=q.t>p.t?Math.max(0,Math.min(1,(g.tick-p.t)/(q.t-p.t))):1
  b.cx=p.x+(q.x-p.x)*k;b.cy=p.y+(q.y-p.y)*k;b.angle=towards(p.a,q.a,k)
}
const field=p=>p.y*32+p.x,near=b=>({x:Math.round(b.cx),y:Math.round(b.cy)})
const path=(g,from,to)=>route({...g,path:[],player:from,beeps:null},to.x,to.y)
// The whole flight from where it is now: to the lure and home, or only home. Null: there is no way to the lure.
export function journey(g,b,lure){
  const home=b.trip?.home||{x:b.cx,y:b.cy,a:b.calm},away=!!b.trip,from=near(b),cells=[]
  let f={t:g.tick,x:b.cx,y:b.cy,a:b.angle},here=from
  const frames=[f],stay=(n,a=f.a)=>frames.push(f={...f,t:f.t+n,a})
  const heading=q=>Math.atan2(q.y-f.y,q.x-f.x)
  const fly=way=>{
    if(way.length&&f.x!==way[0].x&&f.y!==way[0].y)way=[here,...way] // from between two fields to the middle of one first
    for(const [i,q] of way.entries()){
      const d=dist(f,q),n=Math.round(d*KIN.pace),a=heading(q)
      if(d<.01)continue
      if(!i)stay(KIN.turn,a)
      const k=Math.min(n,14)/n
      if(i)frames.push(f={t:f.t+k*n,x:f.x+(q.x-f.x)*k,y:f.y+(q.y-f.y)*k,a})
      frames.push(f={t:f.t+Math.round(n*(i?1-k:1)),x:q.x,y:q.y,a})
      cells.push({x:Math.round(q.x),y:Math.round(q.y),t:f.t})
    }
    if(way.length)here=way.at(-1)
  }
  let turn=g.tick,there=f.t
  if(lure){
    const all=path(g,from,lure)
    if(!all)return null
    const sees=p=>{const d=dist(p,lure);return d<=KIN.sees&&ray(g,{cx:p.x,cy:p.y},Math.atan2(lure.y-p.y,lure.x-p.x),d)>=d}
    const taken=q=>g.guards.some(o=>o!==b&&(o.asleep||!o.length)&&field(near(o))===field(q))
    let way=[]
    if(!sees({x:b.cx,y:b.cy})){
      const i=all.findIndex(q=>sees(q)&&!taken(q))
      way=all.slice(0,(i<0?all.findIndex(sees):i)+1)
    }
    if(!away)stay(KIN.start)
    fly(way);there=f.t
    stay(KIN.turn,heading(lure));stay(Math.max(KIN.look,(lure.until??g.tick+360)-f.t));turn=f.t
  }
  const last={x:Math.round(home.x),y:Math.round(home.y)}
  let way=path(g,here,last),shut=false
  if(!way){ // a gate has closed: as far as it goes
    const open=path({...g,open:true,unlocked:true,awake:true,plugged:new Set(g.cables.values())},here,last)||[]
    way=open.slice(0,Math.max(0,open.findIndex(q=>solid(g,q.x,q.y))));shut=true
  }
  if(!shut){
    way=[...way];if(way.length)way.pop()
    const before=way.at(-1)||here
    if(before.x!==home.x&&before.y!==home.y)way.push(last)
    way.push(home)
  }
  fly(way)
  if(!shut)stay(KIN.turn,home.a)
  return {start:b.trip?.start??g.tick,home,frames,cells,there,turn,end:shut?Infinity:f.t,lure:lure&&{x:lure.x,y:lure.y,until:lure.until??g.tick+360},gates:gates(g)}
}
const gates=g=>[g.open,g.unlocked,!!g.awake,...g.plugged].join()
// Who would go to a lure that calls now, and how. Also asked by the picture, before anybody calls.
export function scout(g,lure){
  let best=null
  if(KIN.go)for(const b of g.guards)if(b.kin&&!b.asleep&&dist({x:b.cx,y:b.cy},lure)<6){
    const trip=journey(g,b,lure)
    if(trip&&(!best||trip.there<best.trip.there))best={b,trip}
  }
  return best
}
function call(g,place,known,until){ // `known`: those that noticed it themselves
  const at=new Map(known.map(b=>[b,g.tick])),rest=g.guards.filter(b=>b.kin&&!b.asleep&&!at.has(b))
  g.beeps=[]
  while(KIN.talk&&rest.length){
    let from,to,far=Infinity
    for(const a of at.keys())for(const b of rest){const d=dist({x:a.cx,y:a.cy},{x:b.cx,y:b.cy});if(d<far)[from,to,far]=[a,b,d]}
    rest.splice(rest.indexOf(to),1);at.set(to,at.get(from)+KIN.hop)
    g.beeps.push({from:g.guards.indexOf(from),to:g.guards.indexOf(to),at:at.get(from),red:place===g.spot})
  }
  for(const [b,t] of at)b.call={x:place.x,y:place.y,from:t+(known.includes(b)?30:6),until:until(t)}
}
function lured(g){
  const known=g.guards.filter(b=>b.kin&&!b.asleep&&dist({x:b.cx,y:b.cy},g.lure)<6)
  if(!known.length)return
  const best=scout(g,g.lure)
  if(best)best.b.trip=best.trip
  call(g,g.lure,known,()=>g.lure.until)
}
function silence(g){ // the lure stops before its time: whoever is on the way turns round
  for(const b of g.guards)if(b.kin&&!b.asleep){
    if(b.call)b.call.until=Math.min(b.call.until,g.tick+24)
    if(b.trip&&g.tick<b.trip.turn)b.trip=journey(g,b,null)
  }
}
function tend(g){ // before every step: arrived at home, or a gate has opened or closed
  for(const b of g.guards){
    const trip=b.trip
    if(!trip||b.asleep)continue
    if(g.tick>=trip.end){b.lag+=trip.end-trip.start;b.trip=null}
    else if(trip.gates!==gates(g)){
      trip.gates=gates(g)
      if(trip.end===Infinity||trip.cells.some(q=>q.t>g.tick&&solid(g,q.x,q.y)))
        b.trip=g.tick<trip.turn&&journey(g,b,trip.lure)||journey(g,b,null)
    }
  }
}
export function solid(g,x,y){
  const t=at(g.level,x,y)
  return ' #B'.includes(t)||t==='D'&&!g.open||t==='P'&&!g.unlocked||t==='G'&&!g.plugged.has(g.cables.get(y*32+x))||t==='W'&&!g.awake
}
// Grid traversal shared by the rendered vision fan and the simulation.
export function ray(g,p,a,max=p.range){
  const dx=Math.cos(a),dy=Math.sin(a), sx=Math.sign(dx),sy=Math.sign(dy)
  let x=Math.round(p.cx),y=Math.round(p.cy)
  let tx=dx?(x+.5*sx-p.cx)/dx:Infinity,ty=dy?(y+.5*sy-p.cy)/dy:Infinity
  while(Math.min(tx,ty)<max){
    const t=Math.min(tx,ty)
    if(tx<ty){x+=sx;tx+=Math.abs(1/dx)}else{y+=sy;ty+=Math.abs(1/dy)}
    if(solid(g,x,y)&&at(g.level,x,y)!=='W')return t // it hangs on a hook, light passes
  }
  return max
}
export const spread=.52
// Is somebody one field behind this guard, with nothing in between?
export function behind(g,b,p){
  const dx=p.x-b.cx,dy=p.y-b.cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
  return d>=.52&&d<=1.3&&Math.cos(a-b.angle)<-.5&&ray(g,b,a,d)>=d
}
export const trap=(g,p)=>(g.tick+17*p.x+25*p.y)%210
export function route(g,x,y){
  const start=g.path[0]||g.player
  // Live wires and lures are walked around when the detour is short.
  // So is the way of a guard that comes to look.
  const taken=new Set(g.beeps?g.guards.flatMap(b=>b.trip&&!b.asleep?b.trip.cells.filter(q=>q.t>g.tick).map(field):[]):[])
  const cost=(a,b)=>g.rules>1&&(taken.has(b*32+a)||at(g.level,a,b)==='T'||at(g.level,a,b)==='L'&&!g.lures.has(b*32+a))?9:1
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
      if(!solid(g,a,b)||a===x&&b===y&&'PW'.includes(at(g.level,a,b)))
        queue.push({x:a,y:b,path:[...cur.path,{x:a,y:b}],far:cur.far+cost(a,b)})
    }
  }
  return null
}
export function action(g,x,y){
  if(g.result)return
  if(x==='mercy'){ // help after failed attempts, only before the first step: the first sighting is forgiven, later ones cost less
    if(g.tick||g.log.length||g.rules<6)return
    g.mercy=y;g.wary=-1
  }else if(x==='strict'){ // the guards were warned: somebody was seen in the mission before and got away with it
    if(g.tick||g.log.length||g.rules<6)return
    g.strict=y
  }else if(x==='rest'){ // a guard fell asleep on the telephone, see `rests`: only before the first step, after mercy or strict
    const b=g.guards[y]
    if(g.tick||g.log.some(m=>!/^(mercy|strict|rest)$/.test(m[1]))||!b||b.back||b.asleep)return
    b.asleep=-600 // for so long that nobody watches it fall asleep
  }else if(x==='use'){ // fly to a socket and put the key core in, or take it out again
    const path=route(g,y%32,y>>5)
    if(!path||at(g.level,y%32,y>>5)!=='F')return false
    g.path=g.path.length?[g.path[0],...path]:path
    g.use=y;g.wake=false
    if(!g.path.length)plug(g)
  }else if(x==='wake'){ // fly to the empty guard and give it cores
    const e=g.empty,path=e&&!g.awake&&route(g,e.x,e.y)
    if(!path)return false
    path.pop()
    g.path=g.path.length?[g.path[0],...path]:path
    g.use=null;g.wake=true
    if(!g.path.length)feed(g)
  }else if(x==='swap'){ // the other drone is flown now, this one still reaches the next field and waits there
    if(!g.other)return
    const p=g.player,path=g.path
    g.path=g.other.path;g.player=g.other.drone
    const keys=g.keys
    if(g.two)g.keys=g.other.keys // what one carries the other does not have
    g.other={drone:p,path:path.slice(0,1),still:0,...g.two?{keys}:{}}
    g.use=null;g.events.push('swap')
  }else if(x==='cloak'){
    if(g.rules>2){
      if(!g.charge||g.cloak)return
      g.charge=0
    }else if(g.cool)return
    else g.cool=540
    g.cloak=cloakTime(g);g.events.push('cloak')
  }else if(x==='pin'){
    if(!g.pinPrompt)return
    g.pinPrompt=false
    if(y===g.level.pin){g.unlocked=true;g.events.push('open')}
    else g.path=[]
  }else{
    const path=at(g.level,x,y)==='W'&&!g.awake?null:route(g,x,y)
    if(!path)return false
    g.path=g.path.length?[g.path[0],...path]:path
    g.use=null;g.wake=false
    if((g.two||g.beeps)&&!g.path.length&&at(g.level,x,y)==='L')arrive(g,g.player) // tapped again: calls again
  }
  g.log.push([g.tick,x,y??null])
  return true
}
function plug(g){
  const k=g.use
  g.use=null
  if(g.plugged.delete(k)){g.keys++;g.events.push('pull')}
  else if(g.keys){
    g.keys--;g.plugged.add(k);g.events.push('plug')
    // With two drones the power goes to the gate and the lure falls silent: whoever was quick stood before heads that still turned to it.
    if((g.two||g.beeps)&&g.lure&&g.lure.until>g.tick){g.lure.until=Math.min(g.lure.until,g.tick+24);if(g.beeps)silence(g)}
  }
  else g.events.push('empty')
}
function feed(g){
  g.wake=false
  if(g.taken.size<NEED)return g.events.push('few')
  // The cores stay loot, she carries them out in her back.
  g.awake=g.tick||1;g.giver={x:g.player.x,y:g.player.y}
  g.other={drone:{x:g.empty.x,y:g.empty.y,t:'S',second:true},path:[],still:-180} // time to be looked at
  g.events.push('wake')
}
// Waiting for two seconds unseen, a drone ducks: then it is only found from close by, as in a dark corner.
export const DUCK=120
export const together=g=>g.other?at(g.level,g.other.drone.x,g.other.drone.y)==='E':!g.empty
function drain(g,b){ // everything in its back jumps out, and the guard sleeps for good
  b.asleep=g.tick;b.from=Math.atan2(g.player.y-b.cy,g.player.x-b.cx)
  // Whoever tapped the guard itself stops behind it: its face must not be hidden while it falls asleep.
  const [q]=g.path,z=g.path.at(-1),p=g.player,on=q=>Math.hypot(q.x-b.cx,q.y-b.cy)<.6
  if(z&&on(z)&&!'*kF'.includes(at(g.level,z.x,z.y)))g.path=[on(q)?{x:q.x-Math.sign(q.x-p.x),y:q.y-Math.sign(q.y-p.y)}:q]
  for(const [i,t] of [...b.back].entries())if(t==='k')g.keys++;else{g.taken.add(slot(b,i));refill(g)}
  g.events.push('drain')
}
// A core fills the cloak, but not for somebody the guards have noticed since the last one.
function refill(g){
  if(g.level.cloak!==false){if(!g.noticed)g.charge=1;else if(!g.charge)g.events.push('dry')}
  g.noticed=false
}
function arrive(g,p){
  const t=at(g.level,p.x,p.y),k=p.y*32+p.x
  if(t==='*'&&!g.taken.has(k)){
    g.taken.add(k);refill(g);g.events.push('collect')
  }else if(t==='k'&&!g.found.has(k)){
    g.found.add(k);(g.two&&p!==g.player?g.other:g).keys++;g.events.push('key')
  }else if(t==='A'&&!g.switches.has(k)){
    g.switches.add(k)
    g.open=g.switches.size===g.objects.filter(o=>o.t==='A').length
    g.events.push(g.open?'open':'switch')
  }else if(t==='L'&&!g.lures.has(k)){
    if(g.two||g.beeps)g.lures.clear()
    g.lures.add(k)
    g.lure={x:p.x,y:p.y,start:g.tick,until:g.tick+(g.rules>3?360:255)}
    if(g.beeps)lured(g)
    g.events.push('lure')
  }else if(t==='N'){g.note=true;g.events.push('note')}
  else if(t==='E'){
    if(g.taken.size===g.total&&together(g)&&at(g.level,g.player.x,g.player.y)==='E')g.result='win'
    else g.events.push(g.taken.size===g.total?'apart':'locked')
  }
}
export function step(g){
  if(g.result||g.pinPrompt)return
  g.tick++
  if(g.beeps)tend(g)
  positionGuards(g)
  if((g.two||g.beeps)&&g.lure&&g.tick>=g.lure.until)g.lures.clear() // with two drones a lure works again and again, or one could get stuck
  if(g.cloak)g.cloak--
  if(g.cool)g.cool--
  const p=g.player,q=g.path[0]
  // Sent straight at a guard with cores in its back, the thief waits one field before it until the back turns up.
  const wait=q&&p.x%1===0&&p.y%1===0&&g.guards.some(b=>b.back&&!b.asleep&&Math.hypot(q.x-b.cx,q.y-b.cy)<.6)
  if(q&&!wait){
    if(solid(g,q.x,q.y)&&!(g.two&&at(g.level,q.x,q.y)==='G')){g.pinPrompt=true;g.events.push('pin');return}
    const d=dist(q,p),speed=1/16
    if(d<=speed){
      Object.assign(p,g.path.shift())
      arrive(g,p)
      if(g.use===p.y*32+p.x&&!g.path.length)plug(g)
      if(g.wake&&!g.path.length)feed(g)
    }else{
      p.x+=(q.x-p.x)*speed/d;p.y+=(q.y-p.y)*speed/d
    }
  }
  const o=g.other
  if(o){
    const q=o.path[0],w=o.drone
    if(q){
      const d=dist(q,w)
      if(d<=1/16){Object.assign(w,q);o.path=[];arrive(g,w)}
      else{w.x+=(q.x-w.x)/16/d;w.y+=(q.y-w.y)/16/d}
      o.still=0
    }else o.still++
  }
  const tile={x:Math.round(p.x),y:Math.round(p.y)}
  if(at(g.level,tile.x,tile.y)==='T'&&trap(g,tile)<88){g.result='trap';g.struck=p}
  g.hidden=at(g.level,tile.x,tile.y)==='H'
  let near=Infinity,seer=null,teller=null // how close the nearest guard is that sees the thief, and which one it is
  for(const b of g.guards){
    if(b.asleep)continue
    if(b.back&&!g.result&&behind(g,b,p)){drain(g,b);continue}
    const dx=p.x-b.cx,dy=p.y-b.cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
    if(g.cloak&&(g.rules<3||d>=.52))continue // a cloak does not help whoever bumps into them
    if(d<.52||(!g.hidden||d<1.3)&&d<b.range&&Math.cos(a-b.angle)>Math.cos(spread)&&ray(g,b,a,d)>=d){if(d<near){near=d;seer=b};if(b.kin)teller=b}
  }
  let where=tile,watched=p
  if(o&&!g.result){ // the waiting one can be found too
    const w=o.drone,x=Math.round(w.x),y=Math.round(w.y),dark=at(g.level,x,y)==='H'
    if(at(g.level,x,y)==='T'&&trap(g,{x,y})<88){g.result='trap';g.struck=w}
    let found=Infinity,finder=null
    for(const b of g.guards){
      if(b.asleep)continue
      const dx=w.x-b.cx,dy=w.y-b.cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
      if(d<.52||(!dark&&!o.ducked||d<1.3)&&d<b.range&&Math.cos(a-b.angle)>Math.cos(spread)&&ray(g,b,a,d)>=d){if(d<found){found=d;finder=b};if(b.kin)teller=b}
    }
    if(found<near){near=found;seer=finder;where={x,y};watched=w}
    o.ducked=o.still>=DUCK&&(o.ducked||found===Infinity)
  }
  const exposed=near<Infinity
  // Display only. Keep the meter on the last drone seen while the shared alarm decays,
  // even if the player switches. On a tie use the same drone as the guards do.
  if(exposed){g.watched=watched;g.contact=near<.52;g.seer=seer}
  if(exposed&&!g.alarm)g.events.push('alert')
  const fast=near<1.6?5:near<2.6?3:2
  g.alarm=Math.max(0,g.alarm+(g.rules>2?exposed?fast:-.8:exposed?1:-1.6))
  if(!g.alarm){g.marked=false;g.watched=null;g.contact=false}
  else if(g.rules>5&&!g.marked&&g.alarm>=WARY.from){ // more than a glimpse
    g.marked=true;g.wary++
    g.spot={x:where.x,y:where.y,start:g.tick,until:g.tick+WARY.look}
    if(g.wary>0){g.noticed=true;g.events.push('wary')}
    if(teller)call(g,g.spot,[teller],t=>t+WARY.look)
  }
  if(g.alarm>=limit(g))g.result='caught'
  if(!g.result&&g.taken.size===g.total&&at(g.level,p.x,p.y)==='E'&&together(g))g.result='win' // the last cores came to the exit
  if(g.beeps?.some(b=>b.at===g.tick))g.events.push('beep')
  if(g.result)g.events.push(g.result)
}
