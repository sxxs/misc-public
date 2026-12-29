// Three small levels to try the second kind of guard: ?probe=1, 2, 3
export default [
  {text:'Diese Wachen fliegen zum Köder und sehen nach. Ruf sie weg, dann ist die Tür frei.',level:{name:'Eine geht nachsehen',cloak:false,kin:[[3,1]],rows:[
    '  #*E#   ',
    ' ##5##   ',
    ' ........',
    ' ..###.. ',
    ' ......L ',
    '  ....   ',
    '  .S..   '
  ]}},
  {text:'Was eine dieser Wachen hört, piept sie den anderen weiter. Alle drehen sich zum Köder.',level:{name:'Weitersagen',cloak:false,kin:[[7,0],[9,0],[8,2],[6,4]],rows:[
    '      #5#5# ',
    '.L.......*E ',
    '.....  #7#  ',
    ' .S.        ',
    ' ...  4..   ',
    ' ........   '
  ]}},
  {text:'Nur die nächste kommt nachsehen, alle anderen drehen sich um. Welche soll kommen?',level:{name:'Die Falsche kommt',cloak:false,kin:[[3,1],[11,3]],rows:[
    '  #E#        ',
    ' ..7.....G..*',
    ' ..###...#...',
    ' ..###...#.4.',
    ' ..###...#...',
    ' F.......G...',
    ' .....L..    ',
    ' .kS         '
  ]}}
]
