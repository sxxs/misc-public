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
    '    .......',
    ' ......B.S.',
    ' ...B.2....',
    '.A#..#...##',
    '..#*.#.B...',
    '......H.#..',
    '.B..#.....A',
    '..4.#T.#.#.',
    '...........',
    '   D####D##',
    '.... ......',
    '.#.. ..#.B.',
    '.#.TD.3#.L.',
    '..*. ...*..',
    '.... ....  ',
    '.          ',
    '...........',
    '...........',
    '##########.',
    '...........',
    '...........',
    '#.#########',
    '..........E',
    '.......#..#'
  ]},
  {name:'Das Zahlenschloss', pin:'417', rows:[
    '    ..A..##.....  #####E',
    '  ...B...#..*..#.  ..#..',
    ' ..*...6.#.B...#.....#..',
    ' ..##....#....3#.. ..#..',
    '...##.B..D.T...#.. ..#..',
    '.B.....T.#...##... ..#..',
    '....####.######P## ..#..',
    '..0..L.#.....H.T.. ..#..',
    '...B...#.*.#.#..B. ..#..',
    '##.##..##..#.#.... ..#..',
    '....#..H.0...#..*. ..#..',
    '.S..#.N...B..#...  ..#..',
    '....#...##...#..   .....'
  ]},
  // Since 2.37 the exit of most missions from 4 to 11 is further away: first one thing to do or to notice, then about 26 fields on which
  // nobody can lose any more, for the music shortly before the goal (`safe` in stimmung.js). Guards do not see over the abyss.
  // Four cores in any order. Whoever flies straight to the one in the court is seen; the lure turns both of its
  // guards to the south, then the way in from the east is free.
  // Home past the guard in the east: quickly when it looks away, or round the outside, always safe. There hangs the sign with the
  // digits for the gate below (asked for: the way was bare). Behind that gate nothing can happen any more.
  {name:'Der Kreuzgang', rows:[
    '  ..........6..       ',
    ' ..*....H....*..      ',
    ' ...B...............  ',
    ' ..#.#.#.#.#B#..  ....',
    ' .......7.......   ...',
    ' ..#.........#..   .B.',
    ' .........B.....   ..N',
    ' ..#....*....#.. 4....',
    ' ....H..........   ...',
    ' ..#....7....#..   .B.',
    ' ....B........H.   ...',
    ' ..#.#.T.T.#.#..   ...',
    ' ........L......   #P ',
    ' .*.3...........   .. ',
    '  ....... ....     .. ',
    '       S E         .. ',
    '         .         .. ',
    '         .         .. ',
    '         .         .. ',
    '         .#########.. ',
    '         ............ ',
    '         ............ '
  ], pin:'582'},
  // The current runs as a wave: the thief needs 16 ticks per field, trap() moves on by 17 per x. Behind the red
  // towards -x it is safe for any length, towards +x or +y four fields are already deadly at every moment.
  // Behind the blue gate the same once more, in small. On the way home the wave runs along on a bridge nobody can reach, into the coils: only to look at.
  {name:'Mit dem Strom', rows:[
    ' ...            ... ',
    '.....          .....',
    '....ATTTTTTTTT......',
    ' ...            .*. ',
    ' ...             T  ',
    ' ...             T  ',
    ' .......7*       T  ',
    '...0.......     ... ',
    '...........     ....',
    '....   ....    E .S.',
    '...H   0..*    . .. ',
    '....   H...    .    ',
    '.*.........    .    ',
    '...0.......    ..   ',
    ' .....*...D...  ..  ',
    '            ..  ..  ',
    '            ..  ..  ',
    ' ...TTTTT.....  ..  ',
    ' ..             ..  ',
    ' ..BTTTTTTTTT   ..  ',
    ' ...B  B  B  B...   ',
    '  ...............   ',
    '    ...........     '
  ]},
  // Closed gates block the sight of the guards too. The last switch opens all of them at once.
  // Home: out by the gate whose guard looks away, then through four more gates in a row that the same switch has opened, no guard behind them.
  // The switch inside opens only the door beside the start, and behind it the way home begins.
 {name:'Freie Sicht', links:[[1,7,9,8]], rows:[
    '   .A...         ',
    '   .....         ',
    '   .....*....A   ',
    '   ...........   ',
    '   ..##DDD##..   ',
    '  ...#..7..#.... ',
    '  ...#....4D.... ',
    '.DS..#7..*.D*... ',
    '. ...#...A.D.... ',
    '. ...#.5...#.... ',
    '.. ..##DDD##..   ',
    '.. .....*.....   ',
    '.. ...........   ',
    '..  .........    ',
    '...           .E.',
    '... #B.#..#B.#...',
    '....D..D..D..D...',
    '....#.B#..#.B#...'
  ]},
  // One key core for two yellow gates, and guards behind both: an open gate is their window. What lies on the left is
  // reached while the RIGHT gate is open, and the other way round. Measured with real alarm: no way through the arm of the
  // open gate at any moment, crosswise always. The guard at the bottom has nothing to do with it, windows of 2 s and more.
  // No cloak: one charge leads in, the core inside fills it and it leads out again, and the thought would be gone.
  // Home: behind the patrol, above or below it, then through a queue with turnstiles.
  {name:'Ein Kern, zwei Tore', cloak:false, kind:[[5,6]], rows:[
    '    ###........        ',
    '    ##GA   .BB.        ',
    '    #4G.   .BB.        ',
    '    #.G.   ..0.        ',
    '    #4G.   .BB.        ',
    '    #.G.   .BB.        ',
    '    #4G.   ....        ',
    '    ##G.      .        ',
    ' ...##G.      ..       ',
    ' .kF..G.. 4   ..       ',
    '.S...##....   B.       ',
    '.....##...*   ..       ',
    '...F.##....   ..       ',
    ' .....G..     .        ',
    '   .##GD   .......     ',
    '    ##G.   .BBBBB.B    ',
    '    #4G.   ....B...    ',
    '    #.G.   BBB.BBBBB   ',
    '    #4G.   .........   ',
    '    ##G*   .BBBBBBB.B  ',
    '    ###*   ......B...  ',
    '           BBBBB.BBBB  ',
    '                ......E'
  ]},
  // The socket of the big gate is on the wrong side of it: with the gate open nobody passes the corridor. The second key
  // opens a way round on the far side first. The key that kept this way open then goes into the inner room and opens the small one outside,
  // and back again. Before the exit the big gate has to be shut. Seven times in or out, 14 states, none without a way.
  {name:'Tür zu', cloak:false, kind:[[10,3]], links:[[4,4,17,9],[5,11,3,10],[1,10,3,2]], rows:[
    '########            ',
    '#..*...#            ',
    '#..F...##########   ',
    '#.*....#5.5.5.5.#   ',
    '####GGGGGGGGGGGG####',
    '  ................  ',
    '   .       .     .  ',
    '   .  ...E ...   .  ',
    '   .  .      .   .  ',
    '. ... ........ ..F. ',
    '*G.F.          ..S. ',
    '. ...G.........kk.. '
  ]},
  // From the front she sees you, from behind her cores are yours. The first guard turns far enough to light the way from
  // the start (asked for: facing away she was no danger at all): half of the time one gets there unseen. Two guards walk in step: whoever passes the first
  // at the right moment comes at the wrong one for the second, so a pause in the corner between them is needed.
  // From the corner it goes down to a key for the yellow gate before the exit. No danger there any more, on purpose (asked for).
  {name:'Von hinten', cloak:false, backs:[[1,1,'***'],[11,4,'***']], rows:[
    ' .     .....     ',
    '.4.    .....     ',
    ' ...  .#...      ',
    ' ........2...... ',
    ' ....  ....3.... ',
    ' .S.   ..B...... ',
    ' ...   .....     ',
    '        .        ',
    '  ............   ',
    ' ...F..B....k.   ',
    ' .               ',
    ' ..BBBBBBB...    ',
    ' .............   ',
    '        BBBBB.   ',
    '        ......   ',
    '        .BBBBB   ',
    '        ......GE '
  ]},
  // Guards that charge (rules 16). Plugged in they fly to the wall, sleep and keep their backs to it, pulled out they fly home and
  // look at the entrance. So one has to be inside when they wake, by the second socket. Until 2.48 a map with two gates and eight
  // guards behind them stood here, it was missions 8 and 9 once more (asked for: a key that does not open a gate).
  {name:'Ladepause',cloak:false,backs:[[2,9,'**k'],[9,3,'**'],[11,3,'**']],stare:[[9,3],[11,3],[20,4]],docks:[[9,3,9,1],[11,3,11,1],[20,4,20,1]],links:[[9,1,2,11],[11,1,2,11],[9,1,6,3],[11,1,6,3],[20,1,15,3]],rows:[
    '    ############## ###  ',
    '    #....J.J.....# #J#  ',
    '    #..........k.# #.#  ',
    '    #.F..5.5...F.###.## ',
    '    #...............6.. ',
    '    #.*..........####.. ',
    '    ######.#######   .  ',
    '          .          .  ',
    ' ..........          .  ',
    ' .0.......          ....',
    ' .........          BBB.',
    ' .F.....S.          BBB.',
    '                    BBB.',
    '                    BB..',
    '                    ....',
    '           E............',
    '             .......... '
  ]},
  // An empty guard (W) hangs in the only way to the exit. Three cores wake it up, from then on two drones are flown in
  // turns and both have to leave. The rooms are small and easy: the second drone is the only new thing.
  // The exit lies at the end of a calm hall.
  {name:'Die leere Wache', pin:'639', cloak:false, backs:[[3,4,'***']], rows:[
    '    .....    ####      ',
    '   .......   #...P.....',
    '  ..*.....   ###. ..B..',
    '  ....B...   #... .....',
    '  .0......   #... .....',
    '  ........   4..H .....',
    '  ...#....   #... .....',
    '  ...###.#####..N ..BB.',
    '  .S.......W..... .....',
    '  ...############  ...B',
    '  ....##5###5##### ...B',
    '   ......B....B... ...B',
    '    ...B.......B.. ..BB',
    '     ...B..H.B...*  E  '
  ]},
  // Two drones from the start (Z). One key opens the gate at the far end of the corridor and puts the corridor under current
  // (rules 15): in one flies with the wave, home only in the dark, when the other one pulls the key. Six times in or out, four
  // without the current, one drone alone cannot do it. Until 2.48 a gate before three guards stood in the corridor.
  {name:'Strom im Gang',cloak:false,links:[[5,2,17,0],[7,2,17,0],[1,7,3,3],[15,8,3,3],[18,2,17,0],[20,2,6,1]],rows:[
    '*....        ....F    ',
    '..... F      ..kZ.    ',
    '.....G.TTTTTT.....G.G.',
    '...F.        .....  ..',
    '.....          T    .E',
    '.....          T      ',
    '..2k.          T      ',
    ' G             T      ',
    ' .             G      ',
    '................      ',
    '....*...S...*...      '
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
  ]},
  // A fan blows through the hall. A shut gate stops the wind: before it one stays, behind it the air is still. So one key keeps the hall
  // calm for the other drone. The hat that lies there shows it by itself (`props` in view.js).
  {name:'Zugluft', pin:'274', kind:[[10,9]], cloak:false, links:[[16,5,6,1],[6,4,6,1],[10,6,6,1],[9,5,2,9]], rows:[
    '     ....          ',
    '    ..F..P..E      ',
    '    .Zk*..         ',
    '     ....          ',
    ' #####G##########  ',
    ' #.......G......G< ',
    ' #.#######G####.## ',
    ' ....   ..*..  ... ',
    '..S..   .....  .N. ',
    '..F*.    .4.   ... ',
    ' .k.               '
  ]},
  // Four guards in a box of glass between two halls. The wind of one hall fogs all of the glass, so one flies where it is calm. The two
  // sockets are crossed.
  {name:'Beschlagen', cloak:false, links:[[15,4,2,11],[0,6,2,11],[15,8,2,1]], rows:[
    '  .....     ...   ',
    ' .F.....   ..B..  ',
    '.....*..   ...*2  ',
    '.#####.#######.## ',
    '.####Y.........G<#',
    '.####YYYYYYY##### ',
    'G####Y.4756.##### ',
    '.####YYYYYYY##### ',
    '.####Y.........G<#',
    '.#####.#######.## ',
    '....k...Y  ....*. ',
    ' .FkZ...   ..S.E  ',
    '  .....     ...   '
  ]},
  // The end is a bolt, no core and no exit. It has to rattle where one does not want to be just now. The small room before it shows that
  // a guard comes to look, and that its door is free then.
  {name:'Rohrpost', cloak:false, links:[[0,2,1,1],[11,7,1,6]],kin:[[4,8],[1,13]],porch:{area:[1,8,8,13],to:[[3,4],[3,5]]},tube:[[0,3],[0,2],[0,1],[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[8,0],[9,0],[10,0],[11,0],[12,0],[13,0],[14,0],[14,1],[14,2],[15,2],[16,2],[17,2]], rows:[
    '===============    ',
    '=F..##########=    ',
    'I...#....5....===O#',
    'O.kZ#...456...#....',
    '^..................',
    '.k..#####.#####....',
    '.F.##   #..#V.#... ',
    '  ...#  #..G .#    ',
    '   #5####  .#.#....',
    ' ........  .#.#..#.',
    ' .      .  .#.#.B#.',
    ' .      .  .#.#..#.',
    ' .....S.L  .#....#.',
    ' 7         .#B####.',
    '           ........'
  ]},
  // Two levers, held at once for six seconds. Always the same guard comes to look: it is kept busy elsewhere, then the other one comes.
  {name:'Blickkontakt', cloak:false, gaze:true,split:true,again:true,stare:[[2,6],[6,6]],kin:[[4,3],[2,6],[6,6],[8,7]],shaft:[8.3,9.3], rows:[
    '.S.#.......',
    '.#L  .####.',
    '.#.  L.###.',
    '.#T 5 T###.',
    '.#.TTT... .',
    '.#Y . Y . .',
    '.#5 . 5 . .',
    '.#Y . Y 7 .',
    '. h L h   .',
    '. . . .   Z',
    '. . . .   .',
    '...........',
    ' ......... '
  ]},
  // Gates need the big core in a place, the glass before the three guards needs the cold without it: there without it, then it goes back.
  // Two cables are crossed, and its second place lies halfway up. The end is the patch of light under the hole.
  {name:'Der große Kern', cloak:false, frost:true, links:[[1,3,1,9],[1,7,1,9],[18,6,1,9],[1,3,2,4],[1,7,2,4],[18,6,2,4],[1,3,7,4],[1,7,17,9],[18,6,17,9]], rows:[
    '.K..    #.5.5.5.#   ',
    '.S..    #YYYYYYY#   ',
    '....................',
    '#G##  ....       ...',
    '..U.  .F..       .k.',
    '....  .Z..       ...',
    '....  ....      ##G#',
    '#G##            ....',
    '....            ....',
    'BM..            BF..',
    '...B            0...'
  ]},
  // Two of the switches are walled in. Whoever sits beside them freezes and moves after the big core on the own side of the wall.
  {name:'Falsche Richtung', goal:'gate', gate:[12,17], cold:[[10,3],[9,10]], rows:[
    '.....C...........',
    '.Z.........M...S.',
    '###.##...######..',
    '##4..#...#6.#A#..',
    '##...#...#....#..',
    '##..6#...#..###..',
    '###.##...#....#..',
    '.....#...######..',
    '.A...#...........',
    '.....#..#######..',
    '######..#6....#..',
    '     #..#.#.###..',
    '     #..#.#...#..',
    '     #..##..#A#..',
    '     #..#######..',
    '     #...........',
    '     #...........',
    '     ######DDD###',
    '      ...........',
    '      ...........'
  ]},
  // Every step hangs on another one. In the left hatch the big core draws both pairs, in the right one it is too far from the left pair. Only
  // from below the gate opens for the second, and then somebody has to go up again for the core. In the last chamber the switch lies
  // beside the one that freezes, but it always moves to the nearer field and is held by the corner: it has to be led away from the switch, to the lower left
  // corner, and only then to the upper right. For that the core changes sides twice through the lower hatch.
  {name:'Heimweg für einen Kern', cloak:false, carry:true, goal:'home', cold:[[4,9]], links:[[9,4,2,6]], rows:[
    'S..........',
    '.###Q#####Q',
    '.#..Z.#55#.',
    '.6#......#.',
    '.6#......G.',
    '.#########.',
    '..F..#.....',
    '.k...Q.....',
    '.#######...',
    '.#.#6..#...',
    '.#.#.A##...',
    '.#.....#...',
    'D#######DDD',
    '.........B.',
    '....BU.....'
  ]}
]
// For players who fly through everything at the first try. Either the same mission with one more guard, measured so that a
// hasty flight fails twice as often, a patient one hardly more, or a map of its own with a harder knot. Briefing: h and the index.
const plus=(m,x,y,t)=>({...m,rows:m.rows.map((r,i)=>i===y?r.slice(0,x)+t+r.slice(x+1):r)})
export const harder={3:plus(missions[3],5,0,'6'),5:plus(missions[5],7,2,'1'),
  // A key that is locked in keeps working: the gate on the right hangs on the socket in the small room, so one key stays
  // there behind the closed door. Six times in or out, 15 states, none without a way.
  6:{name:'Zwei Schlüssel, drei Tore', cloak:false, links:[[10,2,2,1]], rows:[
    ' ...  ...*#H...*      ',
    ' .F.  ..k.#...B.      ',
    ' ...  ....G..B.6      ',
    ' ...  ....#...B.      ',
    ' #G#  ##G##H...*      ',
    '..... .....           ',
    '.F.........F... ....  ',
    '...S....k............ ',
    ' ............... .BB. ',
    '  ...   ...      .BB. ',
    '                 0... ',
    '                 .BB. ',
    '                 .BB. ',
    '                 .... ',
    '                  .   ',
    '               .......',
    '              B.BBBBB.',
    '              ...B....',
    '             BBBBB.BBB',
    '             .........',
    '            B.BBBBBBB.',
    '            ...B......',
    '            BBBB.BBBBB',
    '          E......     '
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
    '.F.................*..',
    '....       .*.     ...',
    '                    ..',
    '   ...........     ...',
    '   ...      ..........',
    '   ..     0......B... ',
    '   ..        ......   ',
    '   ...                ',
    '   ..     BBBB      .E',
    '   ..  BB BBBB BB   ..',
    '   ...........B.......',
    '    ..... ......B.... '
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
  ]},
  // One gate more, at the room where the hero begins: it is open only while the fan blows.
  13:{name:'Windstill', pin:'274', cloak:false, kind:[[10,9]], links:[[16,5,6,1],[6,4,6,1],[10,6,6,1],[2,6,6,1],[9,5,2,9]], rows:[
    '     ....          ',
    '    ..F..P..E      ',
    '    .Zk*..         ',
    '     ....          ',
    ' #####G##########  ',
    ' #.......G......G< ',
    ' #G#######G####.## ',
    ' ....   ..*..  ... ',
    '..S..   .....  .N. ',
    '..F*.    .4.   ... ',
    ' .k.               '
  ]}
}
// The guards that answer the telephone when Vera calls, first and second. Fixed and measured: a sleeping guard takes the edge
// off the timing and never opens a way round the thought of the mission. A guard with cores in its back must not sleep,
// nobody could empty it. The harder versions with a map of their own have at most one to spare.
// How many missions can be played so far.
export const OPEN=20
const rests=[[[4,4],[7,6]],[[2,7]],[[9,10],[2,7]],[[4,13]],[[3,13],[3,7]],[[6,7]],[[10,9]],[],[[9,3]],[[20,4]],[[12,10],[8,10]],[[2,6]],[[0,7]],[[10,9]],[[15,2]],[[9,2]],[],[],[],[]]
const extra={3:[5,0],5:[7,2]} // the additional guard of a harder version comes first
const spare={6:[[15,2]],11:[[8,7]],13:[[10,9]]}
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
// A blue gate may hang on one switch of its own (from D to A): it opens with that one, which then does not count for the others.
// With a big core in the level a gate may be named twice with two sources: it is open as soon as one of them gives power.
export const cabled=(l,[x,y,a,b])=>'GITJ'.includes(at(l,x,y))&&/[FMU]/.test(at(l,a,b))||at(l,x,y)==='D'&&at(l,a,b)==='A'
const wired=(l,links)=>Array.isArray(links)&&links.every((c,i)=>Array.isArray(c)&&c.length===4&&c.every(Number.isInteger)&&
  cabled(l,c)&&!links.slice(0,i).some(o=>o[0]===c[0]&&o[1]===c[1]&&(o[2]===c[2]&&o[3]===c[3]||!(/M/.test(l.rows.join(''))||at(l,c[0],c[1])==='J'))))
// Guards of the second kind: [x, y].
const second=(l,kin)=>Array.isArray(kin)&&kin.every((b,i)=>Array.isArray(b)&&b.length===2&&b.every(Number.isInteger)&&isGuard(at(l,...b))&&
  !kin.slice(0,i).some(o=>o[0]===b[0]&&o[1]===b[1]))
// Guards that are drawn as the second kind without any change to what they do: [x, y]. Only view.js looks at it.
// What has to be done: usually all cores and the exit, 'bolt' (V): put a key core into the bolt, 'levers' (h): hold both at once,
// 'hatch' (K): the big core into the hatch. Named in the level (`goal`): 'home': the big core into an empty place (U),
// 'gate': the gate on the field `gate` is open.
export const goal=l=>/V/.test(l.rows.join(''))?'bolt':/h/.test(l.rows.join(''))?'levers':/K/.test(l.rows.join(''))?'hatch':l.goal||''
const aims=l=>[/V/,/h/,/K/].filter(t=>t.test(l.rows.join(''))).length+(l.goal!==undefined)
// Signs of rules 10: fans (> v < u), the big core (M), places for it (U, K), a hatch in the wall for key cores (R) and a wide one (Q).
export const fresh=l=>/[<>vuMUKQR]/.test(l.rows.join(''))||!!l.carry
const named=l=>l.goal==='home'?l.gate===undefined:l.goal==='gate'?Array.isArray(l.gate)&&l.gate.length===2&&l.gate.every(Number.isInteger)&&/[GDP]/.test(at(l,...l.gate)):l.goal===undefined&&l.gate===undefined
// The way of the tube: [x, y] of every field from the first opening on, each beside the one before it.
const piped=l=>{
  const T=l.tube??[],n=l.rows.join('').match(/[OI=]/g)?.length||0
  return Array.isArray(T)&&T.length===n&&T.every((p,i)=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)&&'OI='.includes(at(l,...p))&&
    !T.slice(0,i).some(q=>q[0]===p[0]&&q[1]===p[1])&&(!i||Math.abs(p[0]-T[i-1][0])+Math.abs(p[1]-T[i-1][1])===1))&&(!n||at(l,...T[0])==='O')
}
// A room before the real one, where something new can be tried without danger: {area:[x,y,x,y], to:[[x,y],[x,y]]}, `to` is where
// both drones begin once it is done. It has guards and a lure of its own, neither hears the other side.
const lobby=(l,p)=>{const a=l.porch?.area;return !!a&&p.x>=a[0]&&p.x<=a[2]&&p.y>=a[1]&&p.y<=a[3]}
const porched=l=>{const p=l.porch,whole=(q,n)=>Array.isArray(q)&&q.length===n&&q.every(Number.isInteger);return !!p&&whole(p.area,4)&&Array.isArray(p.to)&&p.to.length===2&&p.to.every(q=>whole(q,2)&&at(l,...q)==='.')&&!!(l.gaze||l.kin)&&/Z/.test(l.rows.join(''))}
// How the digits of a number gate are found: all at one sign, `each` (three signs with one digit each, by their order from the top), or
// `held` (they only glow, and the gate only takes them, while the other drone stands on the sign).
export const digits=l=>l.digits
// Where a lure calls again and again: with two drones, among guards that come and look, or where a level says so (`calls`).
const again=g=>g.two||g.beeps||g.level.calls
// Charging points (J): [guard x, guard y, point x, point y]. Only guards that stand have one, and the point hangs on a socket (`links`).
const docked=(l,d)=>Array.isArray(d)&&d.every((c,i)=>Array.isArray(c)&&c.length===4&&c.every(Number.isInteger)&&isGuard(at(l,c[0],c[1]))&&at(l,c[0],c[1])>'3'&&at(l,c[2],c[3])==='J'&&
  !d.slice(0,i).some(o=>o[0]===c[0]&&o[1]===c[1]||o[2]===c[2]&&o[3]===c[3])&&(l.links||[]).some(o=>o[0]===c[2]&&o[1]===c[3]))
export function validate(l) {
  if(!l || !l.rows?.[0] || typeof l.name!=='string'||l.name.length>32||!Array.isArray(l.rows)||!l.rows.length||
      l.rows.length>24||l.rows.some(s=>typeof s!=='string'||s.length!==l.rows[0].length||!s.length||s.length>24||/[^ .SE*#B0-7TADNPHLkFGWZOI=^VYh<>vuMUKQRJC]/.test(s))||
      (l.cloak!==undefined&&typeof l.cloak!=='boolean')||(l.backs!==undefined&&!sound(l,l.backs))||(l.links!==undefined&&!wired(l,l.links))||(l.kin!==undefined&&!second(l,l.kin))||(l.kind!==undefined&&!second(l,l.kind))||(l.stare!==undefined&&!second(l,l.stare))||(l.docks!==undefined&&!docked(l,l.docks))||(l.cold!==undefined&&!(second(l,l.cold)&&fresh(l)&&l.cold.every(b=>at(l,...b)>'3')))||!piped(l)||(l.porch!==undefined&&!porched(l))||['frost','gaze','split','carry','again'].some(k=>l[k]!==undefined&&typeof l[k]!=='boolean')||!named(l)||
      (l.pin!==undefined&&(typeof l.pin!=='string'||!/^\d{3}$/.test(l.pin))))return 'Ungültiges Level.'
  const tiles=[...l.rows,...(l.backs||[]).map(b=>b[2])].join('')
  const aim=goal(l)
  if(aims(l)>1)return 'Ein Level hat nur ein Ziel.'
  if(fresh(l)&&/[OI=^W]/.test(tiles))return 'Lüfter und großer Kern gehen nicht mit Rohrpost oder leerer Wache.'
  if(tiles.split('M').length+!!l.carry>2||/[UK]/.test(tiles)&&!tiles.includes('M')&&!l.carry||aim==='home'&&!tiles.includes('U')||tiles.split('K').length>2)return 'Dem großen Kern fehlt etwas.'
  if(tiles.match(/[<>vu]/g)?.length>4)return 'Maximal vier Lüfter pro Level.'
  if(tiles.split('S').length!==2||tiles.split('E').length!==(aim?1:2))return aim?'Platziere einen Start und keinen Ausgang.':'Platziere einen Start und einen Ausgang.'
  if(tiles.includes('*')===!!aim)return aim?'Hier gibt es keine Kerne zu holen.':'Platziere mindestens einen Kern.'
  if(aim==='bolt'&&(tiles.split('V').length!==2||tiles.includes('h')||!tiles.includes('k')))return 'Der Riegel braucht einen Schlüssel.'
  if(aim==='levers'&&(tiles.split('h').length!==3||!tiles.includes('Z')))return 'Zwei Hebel brauchen zwei Drohnen.'
  if(tiles.includes('I')&&!(tiles.includes('F')&&tiles.includes('k')))return 'Eine Klappe braucht eine Fassung und einen Schlüsselkern.'
  if(tiles.includes('D')&&!tiles.includes('A'))return 'Ein Tor braucht einen Schalter.'
  if(tiles.includes('P')&&(!tiles.includes('N')||!l.pin))return 'Das PIN-Tor braucht einen Hinweis und eine dreistellige PIN.'
  if(l.digits!==undefined&&!(l.digits==='each'&&tiles.split('N').length===4||l.digits==='held'&&tiles.split('N').length===2&&tiles.includes('Z')&&!fresh(l)))return 'Die Ziffern liegen falsch.'
  if(l.calls!==undefined&&(l.calls!==true||!tiles.includes('L')))return 'Es fehlt ein Köder.'
  if(tiles.includes('G')&&!(tiles.includes('F')&&tiles.includes('k'))&&!tiles.includes('M'))return 'Ein gelbes Tor braucht eine Fassung und einen Schlüsselkern.'
  if(tiles.split('W').length>2)return 'Maximal eine leere Wache pro Level.'
  if(tiles.split('Z').length>2||/Z/.test(tiles)&&/W/.test(tiles))return 'Maximal eine zweite Drohne pro Level.'
  if(tiles.split('F').length>7)return 'Maximal sechs Fassungen pro Level.'
  if(tiles.match(/[0-7]/g)?.length>18)return 'Maximal 18 Wachen pro Level.'
  if(!possible(create(l)))return aim?(aim==='bolt'||aim==='levers'?'Der Riegel':'Das Ziel')+' ist unerreichbar. Prüfe Wege und Tore.':'Ausgang oder Kern unerreichbar. Prüfe Wege und Tore.'
}
// Can everything be reached, leaving guards and current aside? What lies in reach is always taken. The sockets are the
// only thing that can be undone, so every way of filling them is tried. Of two drones each carries its own key cores.
// `todo` may hold a state to begin with, `all` collects every state there is (nobody gets stuck if each of them is possible).
export function possible(g,todo,all){
  if(fresh(g.level))return possible10(g,todo,all)
  const id=p=>p.y*32+p.x,two=!!g.other,full=g.guards.filter(b=>b.back),reach=new Map(full.map(b=>[b,rear(g,b)])),known=new Set()
  // Things that are taken: the field, from where, loot and key cores in it.
  const things=[...g.objects.filter(o=>'*ANk'.includes(o.t)).map(o=>({k:id(o),t:o.t,from:[id(o)],loot:+(o.t==='*'),keys:+(o.t==='k')})),
    ...full.map(b=>({k:slot(b,0),t:'b',from:reach.get(b),loot:b.back.split('*').length-1,keys:b.back.split('k').length-1}))]
  const doors=g.objects.filter(o=>o.t==='P').flatMap(o=>dirs.map(([a,b])=>id({x:o.x+a,y:o.y+b}))) // where one stands before a number gate
  const exit=g.objects.filter(o=>o.t==='E').map(id),aim=goal(g.level),bolt=g.objects.find(o=>o.t==='V'),levers=g.objects.filter(o=>o.t==='h').map(id)
  const holes=(g.level.tube||[]).flatMap(([x,y],i)=>at(g.level,x,y)==='O'?[{i,by:dirs.map(([a,b])=>(y+b)*32+x+a)}]:[])
  const done=(fields,keys,have)=>aim==='bolt'?fields.some((f,i)=>keys[i]&&f.has(id(bolt))):aim==='levers'?two&&[[0,1],[1,0]].some(([a,b])=>fields[0].has(levers[a])&&fields[1].has(levers[b])):
    things.every(o=>!o.loot||have.has(o.k))&&exit.some(k=>fields.every(f=>f.has(k)))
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
    const w=holes.length&&wind(g)
    for(let before=-1;before!==have.size;){ // again after every new thing: a switch may open more
      before=have.size
      const got=t=>things.filter(o=>o.t===t&&have.has(o.k)),loot=things.reduce((n,o)=>n+(have.has(o.k)?o.loot:0),0)
      g.awake=!g.empty||loot>=NEED;g.switches=new Set(got('A').map(o=>o.k));g.open=shared(g).every(o=>g.switches.has(id(o)));g.unlocked=digits(g.level)==='each'?got('N').length===3:got('N').length>0
      fields=state.at.map(flood)
      for(const o of things)if(!have.has(o.k)&&(!two||!o.keys)&&(o.t==='N'&&digits(g.level)==='held'?[0,1].some(i=>fields[i].has(o.k)&&doors.some(k=>fields[1-i].has(k))):o.from.some(k=>fields.some(f=>f.has(k))))){have.add(o.k);keys[0]+=o.keys}
    }
    const name=[[...g.plugged].sort(),fields.map(f=>Math.min(...f)),[...have].sort(),keys,...holes.length?[state.post]:[]].join('|')
    if(known.has(name))continue
    known.add(name)
    all?.push(state)
    if(!all&&done(fields,keys,have))return true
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
        if(holes.length)next.post=(state.post||[]).map(p=>Math.max(p,wind(g))) // what lies in the tube stays there, or is blown on
        if(!two){todo.push({...next,at:[k]});continue}
        // A gate that closes may part the way of the other one: it can be on either side.
        const left=new Set([...fields[1-i]].filter(p=>!solid(g,p%32,p>>5)))
        for(const p of left){flood(p).forEach(q=>left.delete(q));todo.push({...next,at:i?[p,k]:[k,p]})}
      }
      for(const {i:n,by} of holes)if(by.some(k=>field.has(k))){ // into the tube, or out of it: what lies in the draught goes to its end
        const post=(state.post||[]).map(p=>Math.max(p,w)),lies=post.indexOf(n)
        if(lies>=0)todo.push({...state,got:[...have],keys:mine(1),post:post.filter((_,j)=>j!==lies)})
        else if(keys[i])todo.push({...state,got:[...have],keys:mine(-1),post:[...post,Math.max(n,w)].sort((a,b)=>a-b)})
      }
    })
  }
  return false
}
// The same for the signs of rules 10. Whoever is carried off by a draught may not come back, so both drones are followed field
// by field: every core lying on a way is taken when somebody passes it. `at` of a state are fields, one name for all fields one
// can go round between. `big`: -1 the big core gives power where it stands (then its field is in `plugged`), 0 and 1 which drone
// carries it, from 100 on the hatch it lies in. `post`: hatches with a key core in them.
function possible10(g,todo,all){
  const id=p=>p.y*32+p.x,two=!!g.other,aim=goal(g.level),known=new Set(),plans=new Map(),of=t=>g.objects.filter(o=>o.t===t).map(id),exit=of('E')
  const things=[...g.objects.filter(o=>'*ANk'.includes(o.t)).map(o=>({t:o.t,at:[id(o)]})),...g.guards.filter(b=>b.back).flatMap(b=>[...b.back].map(t=>({t,at:rear(g,b)})))]
  if(things.length>30)return false
  const every=t=>things.reduce((n,o,i)=>o.t===t?n|1<<i:n,0),loot=every('*'),note=every('N'),places=new Set([...of('M'),...of('U'),...of('K')]),sockets=of('F'),flaps=[...of('Q'),...of('R')]
  const beside=k=>dirs.map(([x,y])=>k+x+y*32).filter(k=>k>=0)
  // What the ways look like with these sockets filled and these things taken.
  const plan=s=>{
    const name=s.plugged+'|'+s.got
    if(plans.has(name))return plans.get(name)
    const on=new Set(things.filter((o,i)=>o.t==='A'&&s.got>>i&1).map(o=>o.at[0])),all=shared(g).every(o=>on.has(id(o)))
    const set=()=>{g.plugged=new Set(s.plugged);g.switches=on;g.open=all;g.unlocked=!!(s.got&note)}
    const lies=new Set(things.filter((o,i)=>o.at.length===1&&!(s.got>>i&1)).map(o=>o.at[0])),from=new Map(),names=new Map()
    const blown=k=>{set();for(let q;!lies.has(k)&&(q=carried(g,{x:k%32,y:k>>5}));)k=id(q);return k} // what lies in the draught is taken in passing
    const reach=k=>{
      if(from.has(k))return from.get(k)
      const f=new Set([k]);from.set(k,f)
      for(const q of f)if(q===k||!lies.has(q))for(const [dx,dy] of dirs){const x=q%32+dx,y=(q>>5)+dy;set();if(x>=0&&y>=0&&!solid(g,x,y))f.add(blown(id({x,y})))}
      return f
    }
    const same=k=>{if(!names.has(k))names.set(k,Math.min(k,...[...reach(k)].filter(q=>q<k&&reach(q).has(k))));return names.get(k)}
    const p={reach,settle:k=>same(blown(k)),open:()=>{set();return aim==='gate'&&!solid(g,...g.level.gate)}}
    plans.set(name,p);return p
  }
  const given=things.reduce((n,o,i)=>o.t==='A'&&g.guards.some(b=>b.cold&&ground(g,b.cold).has(o.at[0]))?n|1<<i:n,0) // the freezing guard can be led there
  todo=todo?[...todo]:[{at:[g.player,...two?[g.other.drone]:[]].map(id),plugged:[...g.plugged],got:given,keys:[0,0],big:g.core?.by?0:-1,post:[]}]
  while(todo.length){
    const s={...todo.pop()},p=plan(s);s.at=s.at.map(p.settle)
    const name=[s.at,s.plugged,s.got,s.keys,s.big,s.post].join('|')
    if(known.has(name))continue
    if(known.add(name).size>20000)return false
    all?.push(s)
    const fields=s.at.map(p.reach),[bolt]=of('V'),levers=of('h')
    const done=s.won||(aim==='gate'?p.open():aim==='bolt'?fields.some((f,i)=>s.keys[i]&&f.has(bolt)):aim==='levers'?two&&[[0,1],[1,0]].some(([a,b])=>fields[0].has(levers[a])&&fields[1].has(levers[b])):
      !aim&&(s.got&loot)===loot&&exit.some(k=>fields.every(f=>f.has(k))))
    if(done){if(all)continue;return true}
    fields.forEach((f,i)=>{
      const go=(k,more)=>todo.push({...s,at:s.at.map((q,j)=>j===i?k:q),...more}),mine=n=>s.keys.map((k,j)=>j===i?k+n:k)
      things.forEach((o,j)=>{const k=s.got>>j&1?undefined:o.at.find(k=>f.has(k));if(k!==undefined)go(k,{got:s.got|1<<j,keys:mine(+(o.t==='k'))})})
      for(const k of new Set([...f].map(p.settle)))if(k!==s.at[i])go(k)
      const power=(k,more)=>{ // the gates move, and the other one can be anywhere it could get to before
        const next={...s,...more}
        if(!two)go(k,more)
        else for(const q of new Set([...fields[1-i]].map(plan(next).settle)))todo.push({...next,at:i?[q,k]:[k,q]})
      }
      const without=k=>s.plugged.filter(q=>q!==k),plus=k=>[...s.plugged,k].sort((a,b)=>a-b)
      for(const k of sockets)if(f.has(k)){
        if(s.plugged.includes(k))power(k,{plugged:without(k),keys:mine(1)})
        else if(s.keys[i])power(k,{plugged:plus(k),keys:mine(-1)})
      }
      for(const k of places)if(f.has(k)){
        if(s.plugged.includes(k))power(k,{plugged:without(k),big:i})
        else if(s.big===i)power(k,{plugged:plus(k),big:-1,won:aim==='hatch'&&at(g.level,k%32,k>>5)==='K'||aim==='home'&&at(g.level,k%32,k>>5)==='U'})
      }
      for(const h of flaps)for(const k of beside(h))if(f.has(k)){
        if(s.big===100+h)go(k,{big:i})
        else if(s.post.includes(h))go(k,{post:s.post.filter(q=>q!==h),keys:mine(1)})
        else if(s.big===i&&at(g.level,h%32,h>>5)==='Q')go(k,{big:100+h})
        else if(s.keys[i])go(k,{post:[...s.post,h].sort((a,b)=>a-b),keys:mine(-1)})
      }
    })
  }
  return false
}
// The fields from which the back of a guard comes within reach at some moment of its round.
function rear(g,b){
  const keys=new Set(),open={...g,open:true,ties:null,awake:true,unlocked:true,plugged:new Set(g.cables.values())}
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
  if(g.core)for(open.tick=0;open.tick<700;open.tick+=20){ // the big core turns it to any side
    positionGuards(open);const {angle}=b
    for(let i=0;i<16;i++){b.angle=i*Math.PI/8;for(const [dx,dy] of dirs){const x=Math.round(b.cx)+dx,y=Math.round(b.cy)+dy;if(!solid(open,x,y)&&behind(open,b,{x,y}))keys.add(y*32+x)}}
    b.angle=angle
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
// A live floor only hangs on a socket if the level says so (`links`, rules 15).
function cables(objects,links=[]){
  const to=new Map(),left=new Set(objects.filter(o=>'GITJ'.includes(o.t))),sockets=objects.filter(o=>/[FMU]/.test(o.t)) // the big core gives power like a key core in a socket
  for(const first of left){
    const gate=[first];left.delete(first)
    for(const a of gate)for(const b of left)if(a.t===b.t&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1){gate.push(b);left.delete(b)}
    let best,far=Infinity
    for(const s of sockets)for(const p of gate)if(dist(s,p)<far){far=dist(s,p);best=s}
    const link=links.find(l=>gate.some(p=>p.x===l[0]&&p.y===l[1]))
    if('TJ'.includes(first.t)&&!link)continue // always under current, as ever
    if(link)best={x:link[2],y:link[3]}
    if(best)for(const p of gate)to.set(p.y*32+p.x,best.y*32+best.x)
  }
  return to
}
// Blue gates with a switch of their own: field of the gate -> field of the switch.
function ties(objects,links=[]){
  const to=new Map(),blue=new Set(objects.filter(o=>o.t==='D').map(o=>o.y*32+o.x))
  for(const [x,y,a,b] of links)if(blue.has(y*32+x)){
    const gate=[y*32+x]
    for(const k of gate){to.set(k,b*32+a);for(const n of [k-1,k+1,k-32,k+32])if(blue.has(n)&&!gate.includes(n))gate.push(n)}
  }
  return to.size?to:null
}
const own=(g,k)=>!!g.ties&&[...g.ties.values()].includes(k)
export const shared=g=>g.objects.filter(o=>o.t==='A'&&!own(g,o.y*32+o.x)) // the switches that open all other blue gates together
// Further sources of the same gate, only in levels with a big core.
function spares(objects,links,to){
  const more=new Map(),t=(x,y)=>objects.find(o=>o.x===x&&o.y===y)?.t
  for(const [x,y,a,b] of objects.some(o=>'MJ'.includes(o.t))&&links||[]){
    const gate=[y*32+x],from=b*32+a
    if(from===to.get(gate[0]))continue
    for(const k of gate)for(const n of [k-1,k+1,k-32,k+32])if(!gate.includes(n)&&to.has(n)&&t(n%32,n>>5)===t(x,y))gate.push(n)
    for(const k of gate)more.set(k,[...new Set([...more.get(k)||[],from])])
  }
  return more.size?more:null
}
export const sources=(g,k)=>[g.cables.get(k),...g.more?.get(k)||[]]
const powered=(g,k)=>g.plugged.has(g.cables.get(k))||!!g.more?.get(k)?.some(s=>g.plugged.has(s))
// Replays store the fields that were tapped, so an old one needs the old way finding (rules 1).
// 1: first version. 2: routes avoid live wires. 3: guards notice faster the nearer they
// are, the cloak has one charge and only a data core fills it again. 4: a lure takes a moment to
// turn heads, so there is time to leave, and holds them longer. 5: cores in the back of a guard.
// 6: whoever is seen makes the guards wary for the rest of the attempt, whoever is not never notices any of it.
// 7: the help after failed attempts also works where the cloak is out of order.
// 8: guards of the second kind (`kin`), a level without them stays as it was.
// 9: a tube with a fan (O I = ^), a bolt (V), levers (h), panes (Y) and guards that look at each other (`gaze`). A level without
// any of them stays as it was.
// 10: fans that blow through the halls (> v < u) and fog the panes, the big core (M, U, K), hatches in the wall (Q R) and gates with two
// sources. A level without any of them stays as it was.
// 11: in a level with `split` another lure than the one that brought two guards together parts them while it calls (`forget`), and
// whoever goes to look takes a little longer. A room before the real one (`porch`) without eye contact. `carry`: the first drone
// begins with the big core in its hands. `stare`: standing guards that do not turn their heads. `again`: whoever is seen only flies
// home, what the guards do stays. A level without any of them stays as it was.
// 12: her way finding knows nothing of the wind, and a number gate can get other digits before the first step (`pin`).
// 13: guards that freeze (`cold`): one follows the big core on its side of the wall and flies home when it is gone.
// 14: panes that freeze over (`frost`): while the big core is away from its places it gets cold, and after four seconds nobody sees through
// the glass any more. Back in a place it clears the glass in a moment.
// 15: a live floor may hang on a socket (`links`): without the core it is dead, with it the wave comes after a second. A level without
// such a cable stays as it was.
// 16: charging points (`docks`, J): while there is a key core in one of their sockets the guards fly there and charge with closed eyes, their backs to the
// wall. Without it they fly back to their posts.
// 17: a cloak that lay about (`C`). In the cold rime settles on whoever wears it and the guards see the outline; only in the warmth of the big core,
// while somebody else carries it, she stays unseen. There the cloak fills again too.
export const RULES=17
// By how wary they are (never, once, more often): ticks of alarm until the thief is caught, length of the cloak.
export const WARY={limit:[40,24,16],cloak:[144,72,72],from:10,look:180}
const by=(list,g,n=g.wary)=>list[Math.max(0,Math.min(n,list.length-1))]
// What a sighting adds counts from the next one on: the limit must not drop while somebody is being seen.
export const limit=g=>g.rules<6?40:Math.round(by(WARY.limit,g,g.wary-(g.marked?1:0))*(1-.2*g.strict))+g.mercy*(g.level.cloak===false&&g.rules<7?0:6)
export const cloakTime=g=>g.rules<6||g.cape?144:by(WARY.cloak,g)*(1-.25*g.strict)
export function create(level,rules=RULES){
  const objects=cells(level), start=objects.find(p=>p.t==='S')||{x:0,y:0}
  const guards=objects.filter(p=>isGuard(p.t)).map(p=>{
    const d=p.t%4,[dx,dy]=dirs[d]
    let length=0
    if(+p.t<4)while(length<3 && '.*TSZHLkFhVC'.includes(at(level,p.x+dx*(length+1),p.y+dy*(length+1))))length++
    const back=rules>4&&level.backs?.find(b=>b[0]===p.x&&b[1]===p.y)?.[2]
    const kin=rules>7&&level.kin?.some(b=>b[0]===p.x&&b[1]===p.y)
    const kind=level.kind?.some(b=>b[0]===p.x&&b[1]===p.y),stare=rules>10&&!length&&level.stare?.some(b=>b[0]===p.x&&b[1]===p.y)
    return {...p,d,dx,dy,length,...kind?{kind}:{},...stare?{stare}:{},...rules>12&&level.cold?.some(b=>b[0]===p.x&&b[1]===p.y)?{cold:{x:p.x,y:p.y,to:null,k:0,way:null}}:{},...back?{back,asleep:0}:{},...kin?{kin,lag:0,trip:null,call:null}:{}}
  })
  const z=objects.find(o=>o.t==='Z') // a second drone from the start, awake for so long that nobody watches her wake up
  const g={level,objects,guards,player:{...start},tick:0,path:[],log:[],events:[],taken:new Set(),lures:new Set(),switches:new Set(),
    wary:0,mercy:0,strict:0,
    empty:objects.find(o=>o.t==='W')||null,awake:z?-600:0,other:z?{drone:{x:z.x,y:z.y,t:'S',second:true},path:[],still:0,keys:0}:null,wake:false,
    keys:0,found:new Set(),plugged:new Set(),cables:cables(objects,level.links),ties:ties(objects,level.links),use:null,
    total:objects.filter(o=>o.t==='*').length+guards.reduce((n,b)=>n+(b.back||'').split('*').length-1,0),alarm:0,cloak:0,cool:0,pin:level.pin,known:new Set(),charge:level.cloak===false?0:1,rules}
  if(z)g.two=true
  if(objects.some(o=>o.t==='T'&&g.cables.has(o.y*32+o.x)))g.since=new Map() // live floors on a cable: when each socket was filled
  const big=objects.find(o=>o.t==='M'),key=o=>o.y*32+o.x
  if(big||level.carry)g.core={at:big?key(big):null,by:big?null:g.player,flap:null,turn:0,last:null} // where it stands: a place, a drone or a hatch
  if(big)g.plugged.add(key(big))
  if(rules>16&&objects.some(o=>o.t==='C')){g.cape={found:false,rime:0,fill:0};g.charge=0}
  if(objects.some(o=>'QR'.includes(o.t)))g.flaps=new Set() // hatches with a key core in them
  if(objects.some(o=>o.t in blows))g.fans=true
  const more=spares(objects,level.links,g.cables);if(more)g.more=more
  if(rules>13&&level.frost&&g.core)g.ice=big?0:THICK
  if(level.tube)g.post=[] // key cores in the tube: at = field of level.tube, moving
  if(objects.some(o=>o.t==='h'))g.hold=0 // two levers that spring back, both have to be held
  if(rules>8&&level.gaze)g.gaze=true
  if(rules>10&&level.gaze&&level.split)g.split=true
  if(rules>10&&level.again&&z)g.again=true
  if(guards.some(b=>b.kin))g.beeps=[] // who tells whom, and when
  if(rules>15)for(const [x,y,a,b] of level.docks||[]){
    const p=guards.find(p=>p.x===x&&p.y===y),seen=ground(g,p),way=[]
    for(let k=b*32+a;k!==null&&k!==undefined;k=seen.get(k))way.unshift({x:k%32,y:k>>5})
    if(way.length>1)p.dock={way,key:b*32+a,k:0,lid:0,a:null}
  }
  positionGuards(g)
  return g
}
// ---- guards that charge. `k`: how far it is on its way, in fields, `lid`: how far its eyes are closed, `a`: where it looks while it is not at its
// post (null: it does what it always does). It turns first, then it flies; charging it turns its back to the wall.
export const resting=b=>!!b.dock&&b.dock.lid>.5
const TURN=Math.PI/36
function charge(g,b){
  const m=b.dock,n=m.way.length-1,on=powered(g,m.key)
  if(m.a===null&&!on)return
  if(m.a===null){m.a=b.angle;g.events.push('dock')}
  if(!on&&m.lid>0){m.lid=Math.max(0,m.lid-1/45);if(!m.lid)g.events.push('undock');return}
  const i=Math.min(n-1,on?Math.floor(m.k):Math.ceil(m.k)-1),p=m.way[Math.max(0,i)],q=m.way[Math.max(0,i)+1],there=on&&m.k>=n,home=!on&&m.k<=0
  const aim=home?m.calm:Math.atan2(q.y-p.y,q.x-p.x)+(on&&!there?0:Math.PI),d=Math.atan2(Math.sin(aim-m.a),Math.cos(aim-m.a))
  m.a+=Math.max(-TURN,Math.min(TURN,d))
  if(Math.abs(d)>.3)return
  if(there){if(Math.abs(d)<.05)m.lid=Math.min(1,m.lid+1/30)}
  else if(home){if(Math.abs(d)<=TURN)m.a=null}
  else m.k=on?Math.min(n,m.k+CHILL):Math.max(0,m.k-CHILL)
}
// ---- the cloak in the cold. cape: found, rime: how white she is (0 to 1, from 1 on it hides nobody), fill: how far it is charged again.
export const RIME=12,FILL=180 // ticks
export const cosy=(g,d)=>{const p=loose(g);return !!p&&g.core.by!==d&&Math.hypot(p.x-d.x,p.y-d.y)<WARM}
export const unseen=g=>!!g.cloak&&(!g.cape||g.cape.rime<1)
function settle(g){
  const m=g.cape,warm=cosy(g,g.player)
  m.rime=g.cloak&&!warm?Math.min(1,m.rime+1/RIME):Math.max(0,m.rime-1/RIME)
  if(m.rime===1&&!m.white)g.events.push('rime')
  m.white=m.rime===1
  if(m.found&&!g.charge&&!g.cloak&&warm&&++m.fill>=FILL){m.fill=0;g.charge=1;g.events.push('full')}
}
// ---- the guard that freezes. It always takes the neighbouring field that is nearest to the big core, as long as the core is loose and
// near, and stops where none is nearer: it does not look for a way, a corner holds it. Without the core it flies home, by the shortest way.
// It presses the switches it comes over. It decides only in the middle of a field.
export const CHILL=1/36,WARM=6.5 // fields per tick, fields
function ground(g,b){ // where it can get to, gates left aside
  const k=b.y*32+b.x,seen=new Map([[k,null]])
  for(const [q] of seen)for(const [dx,dy] of dirs){const x=q%32+dx,y=(q>>5)+dy,n=y*32+x;if(!seen.has(n)&&!solid(g,x,y))seen.set(n,q)}
  return seen
}
export const warmed=(g,b)=>{const p=loose(g);return !!p&&Math.hypot(p.x-b.cold.x,p.y-b.cold.y)<WARM}
function shiver(g,b){
  const m=b.cold,p=loose(g)
  if(!m.to){
    const far=q=>Math.hypot(p.x-q.x,p.y-q.y)
    if(warmed(g,b)){
      let near=far(m)-.05
      for(const [dx,dy] of dirs){const q={x:m.x+dx,y:m.y+dy};if(!solid(g,q.x,q.y)&&far(q)<near){near=far(q);m.to=q}}
      m.home=false
    }else if(m.x!==b.x||m.y!==b.y){
      const from=ground(g,b).get(m.y*32+m.x) // counted from home, so this is the next field on the way back
      if(from!==undefined&&from!==null)m.to={x:from%32,y:from>>5}
      if(!m.home){m.home=true;g.events.push('sigh')}
    }
    m.k=0
  }
  if(m.to&&(m.k+=CHILL)>=1){
    m.x=m.to.x;m.y=m.to.y;m.to=null;m.k=0
    if(at(g.level,m.x,m.y)==='A')arrive(g,m)
  }
}
export function positionGuards(g){
  turnHeads(g)
  if(g.post)for(const p of g.guards)if(!p.asleep&&!lobby(g.level,p))heed(g,p)
}
// ---- the tube. The fan stands before the first field of `level.tube` and always runs. The wind goes to the last field before the
// first flap (I) that is shut. A key core flies with it until something stops it, and there it rattles as long as the wind presses
// on it. Behind a shut flap it lies still without a sound. What is on its way arrives.
export const GLIDE=1/6,HEAR=12
const shut=(g,i)=>{const [x,y]=g.level.tube[i]||[];return i>=g.level.tube.length||at(g.level,x,y)==='I'&&!g.plugged.has(g.cables.get(y*32+x))}
export const wind=g=>{let i=0;while(!shut(g,i+1))i++;return i} // up to which field it blows
export function lying(g,s){const T=g.level.tube,a=T[Math.floor(s)],b=T[Math.ceil(s)],f=s%1;return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f}}
function blow(g){
  const w=wind(g);let loud=null
  for(const k of g.post){
    if(k.at<w)k.moving=true
    if(k.moving){
      k.at+=GLIDE
      const i=Math.round(k.at)
      if(Math.abs(k.at-i)<1e-6&&(k.at=i,shut(g,i+1)))k.moving=false
    }
  }
  for(const k of g.post)if(!k.moving&&k.at===w||k.moving&&!loud)loud=k // one that rattles is louder than one that rolls
  if(loud)g.noise={...lying(g,loud.at),since:g.noise?.since??g.tick,at:loud.at,held:loud.moving?0:(g.noise?.held||0)+1}
  else{if(g.noise)g.events.push('still');g.noise=null}
}
// Heads turn to the noise at a steady pace, a moment after it began, and stay there while it lasts.
function heed(g,p){
  const own=p.angle,n=g.noise,on=n&&g.tick-n.since>=8&&Math.hypot(n.x-p.cx,n.y-p.cy)<HEAR
  if(p.look===undefined&&!on)return
  const to=on?Math.atan2(n.y-p.cy,n.x-p.cx):own
  p.look??=own
  const d=Math.atan2(Math.sin(to-p.look),Math.cos(to-p.look))
  p.look+=Math.sign(d)*Math.min(Math.abs(d),.1)
  p.angle=p.look
  if(!on&&Math.abs(d)<=.1)p.look=undefined
}
// Tapped beside an opening: take the key core that lies there, or put one in.
function mail(g,k){
  const i=g.level.tube.findIndex(([x,y])=>y*32+x===k),lies=g.post.findIndex(q=>q.at===i&&!q.moving)
  if(lies>=0){g.post.splice(lies,1);g.keys++;g.events.push('unpost')}
  else if(g.keys){g.keys--;g.post.push({at:i,moving:false});g.events.push('post')}
  else g.events.push('empty')
}
function turnHeads(g){
  for(const p of g.guards){
    if(p.asleep)continue // stays where it was
    const cycle=120+p.length*42
    const phase=(p.kin?clock(g,p):g.tick)/cycle
    const u=(phase%1)*cycle
    const along=Math.min(1,u/(cycle-52))
    const offset=p.length*(Math.floor(phase)%2?1-along:along)
    p.cx=p.x+offset*p.dx
    p.cy=p.y+offset*p.dy
    if(p.cold){const m=p.cold,q=m.to||m;p.cx=m.x+(q.x-m.x)*m.k;p.cy=m.y+(q.y-m.y)*m.k}
    p.angle=p.d*Math.PI/2+(p.length? (Math.floor(phase)+Math.max(0,(u-cycle+52)/52))*Math.PI:
      p.stare?0:Math.sin(phase*Math.PI*.72)*1.23)
    p.range=p.length?3.5:3.85
    if(p.dock){
      const m=p.dock;m.calm=p.angle
      if(m.a!==null){const i=Math.min(m.way.length-2,Math.floor(m.k)),q=m.way[i],r=m.way[i+1];p.cx=q.x+(r.x-q.x)*(m.k-i);p.cy=q.y+(r.y-q.y)*(m.k-i);p.angle=m.a;continue}
    }
    if(p.kin){
      p.calm=p.angle
      if(p.trip&&g.tick<p.trip.end)travel(g,p)
    }
    if(p.tie){ // eye contact: nothing but the other one, and the light ends there
      const o=p.tie.to
      p.angle=towards(p.tie.a,Math.atan2(o.cy-p.cy,o.cx-p.cx),Math.min(1,(g.tick-p.tie.from)/40))
      if(g.tick>=p.tie.from+40)p.range=dist({x:p.cx,y:p.cy},{x:o.cx,y:o.cy})
      if(!(g.spot&&g.tick<g.spot.until))continue
    }else if(p.loose&&!p.trip){
      p.angle=towards(p.loose.a,p.angle,Math.min(1,(g.tick-p.loose.from)/40))
      if(g.tick>=p.loose.from+40)p.loose=null
    }
    if(g.spot&&g.tick<g.spot.until){ // everybody near turns to where the thief was seen
      const dx=g.spot.x-p.cx,dy=g.spot.y-p.cy,d=Math.hypot(dx,dy)
      if(d<6&&d>.6){
        const diff=Math.atan2(dy,dx)-p.angle
        p.angle+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,(g.spot.until-g.tick)/24,Math.max(0,g.tick-g.spot.start-20)/40)
      }
    }
    if(p.kin){if(p.call&&!p.trip&&!p.tie)listen(g,p)}
    else if(g.lure&&g.tick<g.lure.until){
      const dx=g.lure.x-p.cx,dy=g.lure.y-p.cy
      if(Math.hypot(dx,dy)<6){
        const diff=Math.atan2(dy,dx)-p.angle
        const turn=Math.min(1,(g.lure.until-g.tick)/24,g.rules>3?Math.max(0,g.tick-g.lure.start-30)/40:(g.tick-g.lure.start)/24)
        p.angle+=Math.atan2(Math.sin(diff),Math.cos(diff))*turn
      }
    }
    if(g.core?.turn){ // away from its place the big core draws every eye, through walls too and before anything else
      const k=drawn(g,p);if(k>0)p.angle=towards(p.angle,Math.atan2(g.core.last.y-p.cy,g.core.last.x-p.cx),k)
    }
  }
}
export const PULL=6 // fields, one more until the pull is gone
export const drawn=(g,p)=>g.core?.turn&&!p.asleep?Math.max(0,Math.min(1,PULL+1-Math.hypot(g.core.last.x-p.cx,g.core.last.y-p.cy),g.core.turn)):0
export const loose=g=>!g.core||g.core.at!==null?null:g.core.by?{x:g.core.by.x,y:g.core.by.y}:{x:g.core.flap%32,y:g.core.flap>>5}
function lure10(g){ // heads need a moment to turn, and one to turn back when it stands in its place again
  const c=g.core,p=loose(g)
  if(p)c.last=p
  c.turn=p?Math.min(1,c.turn+1/40):Math.max(0,c.turn-1/24)
}
// ---- the second kind of guard
// What one of them notices all of them know: a lure within earshot, a thief that one of them sees. It is passed on from one
// to the nearest that does not know it yet, over the whole map; hearing it is no reason to begin again. All turn to the
// place, only one goes there: the one with the shortest way among those that heard the lure itself. It stops where its
// sensor sees the lure, looks as long as it calls, flies home and goes on with its round where it left off. Without a way there
// it only turns; if a gate closes behind it, it waits in front of the gate.
export const STAY=360 // with eye contact whoever came to a lure goes on searching there for six seconds after it is silent: there is a long way to fly meanwhile. All others look back at once
export const KIN={talk:true,go:true,hop:24,start:84,turn:24,pace:40,sees:3.2,look:90}
// With `split` (rules 11) whoever goes to look listens a moment longer: three seconds to get away from the lure, also for slow hands.
const start=g=>g.split?KIN.start+LISTEN:KIN.start,LISTEN=36,LINGER=90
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
const path=(g,from,to)=>way({...g,path:[],player:from,beeps:null},to.x,to.y)
// The whole flight from where it is now: to the lure and home, or only home. Null: there is no way to the lure.
export function journey(g,b,lure,linger=0){ // linger: whoever is torn from the other one takes a moment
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
  if(linger)stay(linger)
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
    if(!away||g.gaze&&!linger)stay(start(g)) // with eye contact nobody is quicker for being on the way home: it is always the same one that comes
    fly(way);there=f.t
    stay(KIN.turn,heading(lure));stay(Math.max(KIN.look,(lure.until??g.tick+360)+(g.gaze?STAY+(g.split?LINGER:0):0)-f.t));turn=f.t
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
const gates=g=>[g.open,g.unlocked,!!g.awake,...g.plugged].join()+(g.ties?'|'+[...g.switches]:'')
// ---- eye contact (level.gaze)
// Two guards of the second kind stay with each other as soon as the gaze of one falls on the other. They look at nothing else
// while the line between them is free, and whoever was on the way stays where it is. Only a lure within
// earshot parts them, what the others tell does not. Three never look
// at each other, the nearest two do. A sighting of a drone only interrupts.
const line=(g,a,b,max)=>{const p={x:b.cx,y:b.cy},d=dist({x:a.cx,y:a.cy},p);return d<=max&&ray(g,a,Math.atan2(p.y-a.cy,p.x-a.cx),d)>=d}
function part(g,b){
  for(const p of [b,b.tie.to]){p.tie=null;p.loose={a:p.angle,from:g.tick};if(p.trip)p.trip={...journey(g,p,null),off:g.tick}}
  g.events.push('part')
}
function meet(g){
  const all=g.guards.filter(b=>b.kin&&!b.asleep)
  for(const b of all)if(b.tie&&!line(g,b,b.tie.to,9))part(g,b)
  if(g.spot&&g.tick<g.spot.until)return
  // Heads that are still turning see nobody: it must not depend on where they happened to look when the call came.
  // With `again` whoever flies home looks at nobody either: who meets whom must hang on the lures, not on the second.
  const calm=b=>!b.tie&&!(g.again&&b.trip&&g.tick>=b.trip.turn)&&(b.trip?g.tick>=(b.trip.off??b.trip.start)+start(g):!b.loose&&(!b.call||g.tick<b.call.from||g.tick>=b.call.until||g.tick>=b.call.from+40&&g.tick<=b.call.until-24))
  const ready=all.filter(calm),seen=[]
  for(const a of ready)for(const b of ready)if(a!==b&&!(a.ex?.from===b&&g.tick<a.ex.until)&&Math.cos(Math.atan2(b.cy-a.cy,b.cx-a.cx)-a.angle)>Math.cos(spread)&&line(g,a,b,a.range))
    seen.push([dist({x:a.cx,y:a.cy},{x:b.cx,y:b.cy}),a,b])
  for(const [,a,b] of seen.sort((p,q)=>p[0]-q[0]))if(!a.tie&&!b.tie){
    for(const [p,q] of [[a,b],[b,a]]){
      p.tie={to:q,from:g.tick,a:p.angle};p.loose=null
      if(p.trip){const f={t:g.tick,x:p.cx,y:p.cy,a:p.angle};p.trip={...p.trip,frames:[f,{...f,t:g.tick+1}],cells:[],end:Infinity,turn:Infinity}}
    }
    g.events.push('meet')
  }
}
// Whoever looks at somebody else sees nothing but the line between them.
export const tied=(g,b)=>!!b.tie&&g.tick>=b.tie.from+40&&!(g.spot&&g.tick<g.spot.until)
const wide=(g,b)=>Math.cos(tied(g,b)?.05:spread)
export const HOLD=360,DROP=15,SHY=14 // held together, how fast it runs out again (faster than any pause could pay)
const EAR=4 // fields, everybody else hears a lure from 6
// Who would go to a lure that calls now, and how. Also asked by the picture, before anybody calls.
// Whoever is on the way to another lure, or looks at it, does not turn round for this one.
const busy=(g,b,lure)=>g.gaze&&!b.tie&&b.trip?.lure&&g.tick<b.trip.turn&&(b.trip.lure.x!==lure.x||b.trip.lure.y!==lure.y)
export function scout(g,lure){
  let best=null
  const near=b=>dist({x:b.cx,y:b.cy},lure)<EAR&&hears(g,b,lure),stuck=b=>b.tie&&!near(b)&&!near(b.tie.to) // the call would part the others
  if(KIN.go)for(const b of g.guards)if(b.kin&&!stuck(b)&&!b.asleep&&!busy(g,b,lure)&&hears(g,b,lure)){
    const torn=!!b.tie||b.trip?.off===g.tick,trip=journey(g,b,lure,torn?start(g):0)
    if(trip&&torn)trip.off=g.tick
    if(trip&&(!best||trip.there<best.trip.there))best={b,trip}
  }
  return best
}
const hears=(g,b,p)=>dist({x:b.cx,y:b.cy},p)<6&&lobby(g.level,b)===lobby(g.level,p)
function call(g,place,known,until){ // `known`: those that noticed it themselves
  const at=new Map(known.map(b=>[b,g.tick])),rest=g.guards.filter(b=>b.kin&&!b.asleep&&!at.has(b)&&lobby(g.level,b)===lobby(g.level,known[0]))
  g.beeps=[]
  while(KIN.talk&&rest.length){
    let from,to,far=Infinity
    for(const a of at.keys())for(const b of rest){const d=dist({x:a.cx,y:a.cy},{x:b.cx,y:b.cy});if(d<far)[from,to,far]=[a,b,d]}
    rest.splice(rest.indexOf(to),1);at.set(to,at.get(from)+KIN.hop)
    g.beeps.push({from:g.guards.indexOf(from),to:g.guards.indexOf(to),at:at.get(from),red:place===g.spot})
  }
  for(const [b,t] of at)b.call={x:place.x,y:place.y,from:t+(known.includes(b)?30:6),until:until(t)}
}
// Another lure than the one that brought them together parts them for as long as it calls, or a guard behind a pane would have the
// other one back before it has turned round. The same lure once more only makes them start.
function forget(g,b){
  const o=b.tie.to,l=b.trip?.lure||o.trip?.lure
  if(g.split&&(!l||l.x!==g.lure.x||l.y!==g.lure.y))for(const [p,q] of [[b,o],[o,b]])p.ex={from:q,until:g.lure.until}
  part(g,b)
}
function lured(g){
  if(g.gaze)for(const b of g.guards)if(b.tie&&!b.asleep&&dist({x:b.cx,y:b.cy},g.lure)<EAR&&hears(g,b,g.lure))forget(g,b) // from further off it does not reach them
  const known=g.guards.filter(b=>b.kin&&!b.asleep&&hears(g,b,g.lure))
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
    if(!trip||b.asleep||b.tie)continue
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
  return ' #BYOI=^<>vuQR'.includes(t)||t==='D'&&!(g.ties?.has(y*32+x)?g.switches.has(g.ties.get(y*32+x)):g.open)||t==='P'&&!g.unlocked||t==='G'&&!powered(g,y*32+x)||t==='W'&&!g.awake
}
// ---- fans and panes. A fan (> v < u, u blows up) always runs and blows straight ahead until something solid is in the way: a wall, a
// crate, a gate that is shut. Whoever is in the draught is carried to its end and leaves it only there, nobody flies against it or
// across. Behind a gate that is shut the air is calm. Guards see through a pane (Y), unless cold air blows at it: then it is
// fogged, all of it.
export const blows={'>':0,'v':1,'<':2,'u':3}
export const HASTE=1/10 // fields per tick in the draught, 1/16 everywhere else
export function air(g){
  const key=[...g.plugged].sort().join()+'|'+g.open+g.unlocked+(g.ties?[...g.switches]:'')
  if(g.air?.key===key)return g.air
  const draught=new Map(),fog=new Map(),ends=[]
  g.air={key,draught,fog,ends}
  for(const f of g.objects)if(f.t in blows){
    const [dx,dy]=dirs[blows[f.t]]
    let x=f.x+dx,y=f.y+dy
    for(;!solid(g,x,y)&&!draught.has(y*32+x);x+=dx,y+=dy)draught.set(y*32+x,blows[f.t])
    if(x!==f.x+dx||y!==f.y+dy)ends.push({x:x-dx,y:y-dy,d:blows[f.t],from:{x:f.x,y:f.y}})
    const mist=at(g.level,x,y)==='Y'&&!fog.has(y*32+x)?[y*32+x]:[]
    if(mist.length)fog.set(mist[0],0)
    for(const k of mist)for(const n of [k-1,k+1,k-32,k+32])if(!fog.has(n)&&at(g.level,n%32,n>>5)==='Y'){fog.set(n,fog.get(k)+1);mist.push(n)} // panes next to each other are one, the number says how far from where it is hit
  }
  return g.air
}
// Does nobody see through this pane? Cold air blows at it, or it is frozen.
const ICE=200,THICK=250 // ticks until the glass is blind, and until it does not grow any more
export const misted=(g,k)=>!!g.fans&&air(g).fog.has(k)||g.ice>=ICE
export const frozen=g=>Math.min(1,(g.ice||0)/ICE)
function freeze(g){g.ice=Math.max(0,Math.min(THICK,g.ice+(loose(g)?1:-5)))}
// Where the draught takes whoever is on this field, null at its end and outside.
export function carried(g,p){
  if(!g.fans)return null
  const d=air(g).draught.get(p.y*32+p.x)
  if(d===undefined)return null
  const q={x:p.x+dirs[d][0],y:p.y+dirs[d][1]}
  return solid(g,q.x,q.y)?null:q
}
const pushed=(g,p,q)=>{if(!g.fans)return false;const d=air(g).draught.get(q.y*32+q.x);return d!==undefined&&Math.sign(q.x-p.x)===dirs[d][0]&&Math.sign(q.y-p.y)===dirs[d][1]}
// Grid traversal shared by the rendered vision fan and the simulation.
export function ray(g,p,a,max=p.range){
  const dx=Math.cos(a),dy=Math.sin(a), sx=Math.sign(dx),sy=Math.sign(dy)
  let x=Math.round(p.cx),y=Math.round(p.cy)
  let tx=dx?(x+.5*sx-p.cx)/dx:Infinity,ty=dy?(y+.5*sy-p.cy)/dy:Infinity
  while(Math.min(tx,ty)<max){
    const t=Math.min(tx,ty)
    if(tx<ty){x+=sx;tx+=Math.abs(1/dx)}else{y+=sy;ty+=Math.abs(1/dy)}
    if(solid(g,x,y)&&(!'WY'.includes(at(g.level,x,y))||misted(g,y*32+x)))return t // through a pane too, it hangs on a hook, light passes
  }
  return max
}
export const spread=.52
// Is somebody one field behind this guard, with nothing in between?
export function behind(g,b,p){
  const dx=p.x-b.cx,dy=p.y-b.cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
  return d>=.52&&d<=1.3&&Math.cos(a-b.angle)<-.5&&ray(g,b,a,d)>=d
}
// Where the wave is on this field: below 88 it strikes, above 176 it is about to. A floor on a cable is dead without its core; for a second
// after it went in everything glows yellow, so nobody is struck without a warning.
export const SOON=60
export const dead=(g,p)=>!!g.since&&g.cables.has(p.y*32+p.x)&&!powered(g,p.y*32+p.x)
export const trap=(g,p)=>dead(g,p)?120:g.since&&g.tick-(g.since.get(g.cables.get(p.y*32+p.x))??-SOON)<SOON?180:(g.tick+17*p.x+25*p.y)%210
export function route(g,x,y){
  // Since rules 12 she knows nothing of the wind and is carried off: to see it and to fly around it is the thought of the player.
  return g.fans&&g.rules<12?way(g,x,y,true)||way(g,x,y):way(g,x,y)
}
function way(g,x,y,wind){
  const start=g.path[0]||g.player
  // Live wires and lures are walked around when the detour is short.
  // So is the way of a guard that comes to look.
  const taken=new Set(g.beeps?g.guards.flatMap(b=>b.trip&&!b.asleep?b.trip.cells.filter(q=>q.t>g.tick).map(field):[]):[])
  for(const b of g.level.docks?g.guards:[])if(b.dock&&!b.asleep)taken.add(Math.round(b.cy)*32+Math.round(b.cx)) // round a guard, not into it
  const cost=(a,b)=>g.rules>1&&(taken.has(b*32+a)||at(g.level,a,b)==='T'&&!dead(g,{x:a,y:b})||at(g.level,a,b)==='h'||at(g.level,a,b)==='L'&&!g.lures.has(b*32+a))?9:1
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
    const on=wind&&carried(g,cur)
    for(const [dx,dy] of dirs){
      const a=cur.x+dx,b=cur.y+dy
      if(on&&(on.x!==a||on.y!==b))continue
      if(!solid(g,a,b)||a===x&&b===y&&'PW'.includes(at(g.level,a,b)))
        queue.push({x:a,y:b,path:[...cur.path,{x:a,y:b}],far:cur.far+cost(a,b)})
    }
  }
  return null
}
// The guards of the room before look at each other: whoever tried it once goes on behind it.
const greeted=g=>g.guards.filter(b=>lobby(g.level,b)&&b.tie).length>1
export const tried=g=>!!g.level.porch&&(g.gaze?greeted(g):![g.player,g.other.drone].some(p=>lobby(g.level,{x:Math.round(p.x),y:Math.round(p.y)}))) // without eye contact: both have left it
export function action(g,x,y){
  if(g.result)return
  if(g.shy===g.player&&x!=='swap'&&x!=='pin')return true // on the way back from the light
  if(g.level.docks&&g.held)g.path=[] // she waits before a guard that does not turn: a new order frees her
  if(x==='mercy'){ // help after failed attempts, only before the first step: the first sighting is forgiven, later ones cost less
    if(g.tick||g.log.length||g.rules<6)return
    g.mercy=y;g.wary=-1
  }else if(x==='strict'){ // the guards were warned: somebody was seen in the mission before and got away with it
    if(g.tick||g.log.length||g.rules<6)return
    g.strict=y
  }else if(x==='past'){ // the room before is done: both begin behind it, its guards look at each other
    if(g.tick||!g.level.porch||g.log.some(m=>!/^(mercy|strict|rest)$/.test(m[1])))return
    const [a,b]=g.guards.filter(b=>b.kin&&lobby(g.level,b));if(!b)return
    if(g.gaze)for(const [p,q] of [[a,b],[b,a]])p.tie={to:q,from:-40,a:p.angle}
    ;[g.player,g.other.drone].forEach((d,i)=>[d.x,d.y]=g.level.porch.to[i])
    positionGuards(g)
  }else if(x==='rest'){ // a guard fell asleep on the telephone, see `rests`: only before the first step, after mercy or strict
    const b=g.guards[y]
    if(g.tick||g.log.some(m=>!/^(mercy|strict|rest)$/.test(m[1]))||!b||b.back||b.asleep)return
    b.asleep=-600 // for so long that nobody watches it fall asleep
  }else if(x==='use'){ // fly to a socket and put the key core in, or take it out again
    const a=y%32,b=y>>5,t=at(g.level,a,b)
    if(!'FVOMUKQR'.includes(t)||t===' ')return false
    const path=!'OQR'.includes(t)?route(g,a,b):dirs.map(([u,v])=>solid(g,a+u,b+v)?null:route(g,a+u,b+v)).filter(Boolean).sort((p,q)=>p.length-q.length)[0] // an opening or a hatch is served from beside it
    if(!path)return false
    g.place=field(path.at(-1)||g.path[0]||g.player)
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
  }else if(x==='pin'&&!g.tick&&!g.pinPrompt){ // every attempt at a mission has digits of its own, before the first step and after what is settled there
    if(g.rules<12||!g.level.pin||!/^\d{3}$/.test(y)||g.log.some(m=>!/^(mercy|strict|rest)$/.test(m[1])))return
    g.pin=y
  }else if(x==='pin'){
    if(!g.pinPrompt)return
    g.pinPrompt=false
    if(y===g.pin&&(digits(g.level)!=='held'||glowing(g))){g.unlocked=true;g.events.push('open')}
    else g.path=[]
  }else{
    const b=g.level.docks&&g.guards.find(b=>b.dock&&b.back&&!b.asleep&&!resting(b)&&Math.hypot(b.cx-x,b.cy-y)<.6) // it does not turn its head: straight to its back
    const back=b&&{x:Math.round(b.cx-Math.cos(b.angle)),y:Math.round(b.cy-Math.sin(b.angle))},round=back&&!solid(g,back.x,back.y)&&route(g,back.x,back.y)
    const path=round||(at(g.level,x,y)==='W'&&!g.awake?null:route(g,x,y))
    if(!path)return false
    g.path=g.path.length?[g.path[0],...path]:path
    g.use=null;g.wake=false
    if(again(g)&&!g.path.length&&at(g.level,x,y)==='L')arrive(g,g.player) // tapped again: calls again
  }
  g.log.push([g.tick,x,y??null])
  return true
}
function plug(g){
  const k=g.use,t=at(g.level,k%32,k>>5)
  g.use=null
  if(t==='O')return mail(g,k)
  if('MUK'.includes(t))return seat(g,k,t)
  if('QR'.includes(t))return hand(g,k,t)
  if(t==='V'){
    if(g.keys){g.keys--;g.bolt=true;g.result='win';g.events.push('bolt')}else g.events.push('empty')
    return
  }
  if(g.plugged.delete(k)){g.keys++;g.events.push('pull')}
  else if(g.keys){
    g.keys--;g.plugged.add(k);g.since?.set(k,g.tick);g.events.push('plug')
    // With two drones the power goes to the gate and the lure falls silent: whoever was quick stood before heads that still turned to it.
    if(again(g)&&g.lure&&g.lure.until>g.tick){g.lure.until=Math.min(g.lure.until,g.tick+24);if(g.beeps)silence(g)}
  }
  else g.events.push('empty')
}
// The big core: out of its place into the hands of the drone, or into the place. It gives power like a key core in a socket.
function seat(g,k,t){
  const c=g.core
  if(c?.at===k){c.at=null;c.by=g.player;g.plugged.delete(k);g.events.push('lift')}
  else if(c?.by&&c.by===g.player){
    c.by=null;c.at=k;g.plugged.add(k);g.events.push('seat')
    if(t==='K'||t==='U'&&goal(g.level)==='home')g.result='win'
  }else g.events.push('empty')
}
// A hatch in the wall holds one thing: a full one is emptied, into an empty one goes the big core first (only Q), then a key core.
function hand(g,k,t){
  const c=g.core
  if(c&&c.flap===k){c.flap=null;c.by=g.player;g.events.push('unflap')}
  else if(g.flaps.delete(k)){g.keys++;g.events.push('unflap')}
  else if(t==='Q'&&c?.by&&c.by===g.player){c.by=null;c.flap=k;g.events.push('flap')}
  else if(g.keys){g.keys--;g.flaps.add(k);g.events.push('flap')}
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
  if(g.level.cloak!==false&&!g.cape){if(!g.noticed)g.charge=1;else if(!g.charge)g.events.push('dry')}
  g.noticed=false
}
function arrive(g,p){
  const t=at(g.level,p.x,p.y),k=p.y*32+p.x
  if(t==='*'&&!g.taken.has(k)){
    g.taken.add(k);refill(g);g.events.push('collect')
  }else if(t==='k'&&!g.found.has(k)){
    g.found.add(k);(g.two&&p!==g.player?g.other:g).keys++;g.events.push('key')
  }else if(t==='C'&&g.cape&&!g.cape.found){
    g.cape.found=true;g.charge=1;g.events.push('cape')
  }else if(t==='A'&&!g.switches.has(k)){
    g.switches.add(k)
    if(own(g,k))g.events.push('door')
    else{g.open=shared(g).every(o=>g.switches.has(o.y*32+o.x));g.events.push(g.open?'open':'switch')}
  }else if(t==='L'&&!g.lures.has(k)){
    if(again(g))g.lures.clear()
    g.lures.add(k)
    g.lure={x:p.x,y:p.y,start:g.tick,until:g.tick+(g.rules>3?360:255)}
    if(g.beeps)lured(g)
    g.events.push('lure')
  }else if(t==='L'&&g.gaze&&!g.path.length&&p===g.player)g.events.push('calling')
  else if(t==='N'){
    if(digits(g.level)==='each'){
      const i=g.objects.filter(o=>o.t==='N').findIndex(o=>o.x===p.x&&o.y===p.y)
      g.known.add(i);g.note=g.known.size===3
    }else g.note=true
    g.events.push('note')
  }
  else if(t==='E'){
    if(g.taken.size===g.total&&together(g)&&at(g.level,g.player.x,g.player.y)==='E')g.result='win'
    else g.events.push(g.taken.size===g.total?'apart':'locked')
  }
}
// Do the digits glow that only one of two drones can see? She stands on the sign, the other one before the gate.
export const glowing=g=>!!g.other&&at(g.level,Math.round(g.other.drone.x),Math.round(g.other.drone.y))==='N'
export function step(g){
  if(g.result||g.pinPrompt)return
  g.tick++
  if(g.beeps)tend(g)
  if(g.post)blow(g)
  if(g.core)lure10(g)
  if(g.ice!==undefined)freeze(g)
  for(const b of g.guards)if(b.cold&&!b.asleep)shiver(g,b)
  for(const b of g.guards)if(b.dock&&!b.asleep)charge(g,b)
  positionGuards(g)
  if(g.gaze)meet(g)
  if(again(g)&&g.lure&&g.tick>=g.lure.until)g.lures.clear() // with two drones a lure works again and again, or one could get stuck
  if(g.cloak)g.cloak--
  if(g.cape)settle(g)
  if(g.cool)g.cool--
  const p=g.player,calm=p=>p.x%1===0&&p.y%1===0,on=calm(p)&&carried(g,p)
  if(on&&(g.path[0]?.x!==on.x||g.path[0]?.y!==on.y)){if(g.path.length)g.events.push('blown');g.path=[on];g.use=null} // the draught does not ask
  const q=g.path[0]
  // Sent straight at a guard with cores in its back, the thief waits one field before it until the back turns up.
  const wait=g.held=q&&p.x%1===0&&p.y%1===0&&g.guards.some(b=>b.back&&!b.asleep&&Math.hypot(q.x-b.cx,q.y-b.cy)<.6)
  if(q&&!wait){
    if(solid(g,q.x,q.y)&&!(g.two&&at(g.level,q.x,q.y)==='G')){g.pinPrompt=true;g.events.push('pin');return}
    const d=dist(q,p),speed=pushed(g,p,q)?HASTE:1/16
    if(d<=speed){
      Object.assign(p,g.path.shift())
      arrive(g,p)
      if(g.use!==null&&g.place===p.y*32+p.x&&!g.path.length)plug(g)
      if(g.wake&&!g.path.length)feed(g)
    }else{
      p.x+=(q.x-p.x)*speed/d;p.y+=(q.y-p.y)*speed/d
    }
  }
  const o=g.other
  if(o){
    const w=o.drone,on=calm(w)&&carried(g,w)
    if(on)o.path=[on] // a gate that opens takes along whoever waits before it
    const q=o.path[0]
    if(q){
      const d=dist(q,w)
      if(pushed(g,w,q)){if(d<=HASTE){Object.assign(w,q);o.path=o.path.slice(1);arrive(g,w)}else{w.x+=(q.x-w.x)*HASTE/d;w.y+=(q.y-w.y)*HASTE/d}}
      else if(d<=1/16){Object.assign(w,q);o.path=o.path.slice(1);arrive(g,w)}
      else{w.x+=(q.x-w.x)/16/d;w.y+=(q.y-w.y)/16/d}
      o.still=0
    }else o.still++
    if(at(g.level,w.x,w.y)==='h')o.still=0 // whoever holds a lever cannot hide
  }
  const tile={x:Math.round(p.x),y:Math.round(p.y)}
  if(at(g.level,tile.x,tile.y)==='T'&&trap(g,tile)<88){g.result='trap';g.struck=p}
  g.hidden=at(g.level,tile.x,tile.y)==='H'
  if(g.shy&&!(g.shy===p?g.path:o.path).length)g.shy=null
  let near=Infinity,seer=null,teller=null // how close the nearest guard is that sees the thief, and which one it is
  for(const b of g.guards){
    if(b.asleep||resting(b)||g.shy===p)continue
    if(b.back&&!g.result&&behind(g,b,p)){drain(g,b);continue}
    const dx=p.x-b.cx,dy=p.y-b.cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
    if(unseen(g)&&(g.rules<3||d>=.52))continue // a cloak does not help whoever bumps into them
    if(d<.52||(!g.hidden||d<1.3)&&d<b.range&&Math.cos(a-b.angle)>wide(g,b)&&ray(g,b,a,d)>=d){if(d<near){near=d;seer=b};if(b.kin)teller=b}
  }
  let where=tile,watched=p
  if(o&&!g.result){ // the waiting one can be found too
    const w=o.drone,x=Math.round(w.x),y=Math.round(w.y),dark=at(g.level,x,y)==='H'
    if(at(g.level,x,y)==='T'&&trap(g,{x,y})<88){g.result='trap';g.struck=w}
    let found=Infinity,finder=null
    for(const b of g.guards){
      if(b.asleep||resting(b)||g.shy===w)continue
      const dx=w.x-b.cx,dy=w.y-b.cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
      if(d<.52||(!dark&&!o.ducked||d<1.3)&&d<b.range&&Math.cos(a-b.angle)>wide(g,b)&&ray(g,b,a,d)>=d){if(d<found){found=d;finder=b};if(b.kin)teller=b}
    }
    if(found<near){near=found;seer=finder;where={x,y};watched=w}
    o.ducked=o.still>=DUCK&&(o.ducked||found===Infinity)
  }
  const exposed=near<Infinity
  const mild=g.alarm&&(g.again||g.level.porch&&(exposed?lobby(g.level,seer):g.mild));g.mild=mild
  // Display only. Keep the meter on the last drone seen while the shared alarm decays,
  // even if the player switches. On a tie use the same drone as the guards do.
  if(exposed){g.watched=watched;g.contact=near<.52;g.seer=seer}
  if(exposed&&!g.alarm)g.events.push('alert')
  const fast=near<1.6?5:near<2.6?3:2
  g.alarm=Math.max(0,g.alarm+(g.rules>2?exposed?fast:-.8:exposed?1:-1.6))
  if(!g.alarm){g.marked=false;g.watched=null;g.contact=false}
  else if(mild){
    if(exposed&&g.alarm>=SHY){ // nobody is caught in the room before: back to where it began
      const home=g.objects.find(q=>q.t===(watched.second?'Z':'S'))
      const way=route({...g,path:[],player:{x:Math.round(watched.x),y:Math.round(watched.y)}},home.x,home.y)||[]
      g.use=null;g.shy=watched;g.alarm=0;watched===p?g.path=way:o.path=way;g.events.push('shy')
    }
  }else if(g.rules>5&&!g.marked&&g.alarm>=WARY.from){ // more than a glimpse
    g.marked=true;g.wary++
    g.spot={x:where.x,y:where.y,start:g.tick,until:g.tick+WARY.look}
    if(g.wary>0){g.noticed=true;g.events.push('wary')}
    if(teller)call(g,g.spot,[teller],t=>t+WARY.look)
  }
  if(g.alarm>=limit(g)&&!g.mild)g.result='caught'
  if(g.hold!==undefined&&!g.result){
    const w=o?.drone,both=w&&at(g.level,p.x,p.y)==='h'&&at(g.level,w.x,w.y)==='h'&&dist(p,w)>.5
    g.hold=both?g.hold+1:Math.max(0,g.hold-DROP)
    if(g.hold>=HOLD)g.result='win'
  }
  if(!g.result&&g.taken.size===g.total&&at(g.level,p.x,p.y)==='E'&&together(g))g.result='win' // the last cores came to the exit
  if(!g.result&&g.level.goal==='gate'&&!solid(g,...g.level.gate))g.result='win'
  if(g.beeps?.some(b=>b.at===g.tick))g.events.push('beep')
  if(g.result)g.events.push(g.result)
}
