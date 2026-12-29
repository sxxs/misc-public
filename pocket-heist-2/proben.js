// Levels to try something new before it comes into the game: ?probe=1 to 5. 1 to 3: guards of the second kind, 4: a tube, 5: guards
// that look at each other, with a small room before the real one (`porch`)
export default [
  {text:'Diese Wachen fliegen zum Köder und sehen nach. Ruf sie weg, dann ist die Tür frei.',level:{name:'Eine geht nachsehen',cloak:false,kin:[[3,1]],rows:[
    '  #*E#   ',
    ' ##5##   ',
    ' ........',
    ' .####.. ',
    ' .####.. ',
    ' ......L ',
    '  .S..   '
  ]}},
  {text:'Was eine dieser Wachen hört, piept sie den anderen weiter. Alle drehen sich zum Köder.',level:{name:'Weitersagen',cloak:false,kin:[[6,2],[8,2],[7,0],[5,3]],rows:[
    '      #5# ',
    'L.......*E',
    '.    #7#7#',
    '.S...4.   '
  ]}},
  {text:'Nur die nächste kommt nachsehen, alle anderen drehen sich um. Welche soll kommen?',level:{name:'Die Falsche kommt',cloak:false,kin:[[3,1],[10,3]],rows:[
    '  #E#       ',
    ' ..7....G..*',
    ' ..####.#...',
    ' ..####.#.4.',
    ' ..####.#...',
    ' F......#...',
    ' .....L.G...',
    ' .kS        '
  ]}},
  {text:'Steck einen Schlüssel in den Riegel im Boden. Schlüssel passen auch ins Rohr.',level:{name:'Rohrpost',cloak:false,links:[[0,2,1,1],[11,7,1,6]],tube:[[0,3],[0,2],[0,1],[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[8,0],[9,0],[10,0],[11,0],[12,0],[13,0],[14,0],[14,1],[14,2],[15,2],[16,2],[17,2]],rows:[
    '===============    ',
    '=F..##########=    ',
    'I...#....5....===O#',
    'O.kS#...456...#....',
    '^..................',
    '..kZ#####.#####....',
    '.F..#   #..#V.#... ',
    '    #   #..G..#    '
  ]}},
  {text:'Halte beide Hebel, bis der Ring voll ist. Dann ist der Riegel offen.',level:{name:'Blickkontakt',cloak:false,gaze:true,kin:[[6,2],[4,6],[8,6],[6,7],[12,10],[14,10]],porch:{"area":[10,8,16,12],"to":[[12,12],[1,10]]},shaft:[3.35,9.6],rows:[
    '.............    ',
    '.##.#####.##.    ',
    '.##L##5##L##.    ',
    '.#####.#####.    ',
    '.............    ',
    '.###Y#.#Y###.    ',
    '.###5#.#7###.    ',
    '.###Y#5####      ',
    '....h#.###LSZ....',
    '...   h L#.##YYY.',
    '...  #. .###6.4Y.',
    ' ........#####YY.',
    '        .........'
  ]}}
]
