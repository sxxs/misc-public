export const decks = {
  Tiere: 'Giraffe|Elefant|Krokodil|Schnecke|Hund|Dackel|Katze|Frosch|Löwe|Zebra|Tintenfisch|Faultier|Schmetterling|Fledermaus|Eule|Ente|Pinguin|Wal|Hase|Känguru|Krabbe|Fisch|Pfau|Biene|Igel|Delfin|Schildkröte|Flamingo|Spinne|Schlange|Dinosaurier|Schwan|Pferd|Nashorn|Huhn|Qualle|Marienkäfer|Wildschwein|Eichhörnchen|Seepferdchen',
  Dinge: 'Teekanne|Gießkanne|Gitarre|Trompete|Pizza|Geburtstagstorte|Krone|Brille|Regenschirm|Schere|Kamera|Taschenlampe|Wecker|Schaukelstuhl|Telefon|Luftballon|Lampe|Kopfhörer|Rollschuh|Kaktus|Eistüte|Schlüssel|Rucksack|Zahnbürste|Geschenk|Blumenstrauß|Pilz|Hammer|Staubsauger|Sanduhr|Fernrohr|Kaffeemaschine|Schneemann|Sonnenblume|Stiefel|Anker|Schneeflocke|Kürbis|Bohrmaschine|Schlitten',
  Unterwegs: 'Feuerwehrauto|Segelboot|Straßenbahn|Baumhaus|Riesenrad|Leuchtturm|Wohnwagen|Bagger|Rakete|Brücke|Iglu|Heißluftballon|Windmühle|Hubschrauber|Fahrrad|U-Boot|Rennauto|Burg|Zirkuszelt|Lokomotive|Flugzeug|Wikingerboot|Traktor|Kran|Wolkenkratzer|Skateboard|Bus|Motorrad|Piratenschiff|Weltraumstation|Zelt|Vulkan|Ufo|Pyramide|Achterbahn|Bauernhof',
  Fantasie: 'Einhorn|Seeungeheuer|Gespenst|Roboter|Meerjungfrau|Zauberhut|Hexenhaus|Drache|Flaschengeist|Kobold|Zeitmaschine|Wolkenstadt|Fliegender Teppich|Außerirdischer|Schatzinsel|Traumfänger|Wunscherfüller|Zaubertrank|Monster mit drei Augen|Ritter mit Schild|Zauberwald|Riesenbaby|Goldener Käfig|Mondlandung',
  Szenen: 'Ein Wal hebt ab|Katze im Karton|Roboter beim Tanzen|Schiff im Sturm|Ein Fisch mit Hut|Hund auf einem Skateboard|Sonne hinter den Bergen|Kaktus im Regen|Ein Haus auf Beinen|Maus mit Käse|Vogel im Nest|Elefant im Zirkus|Mond über dem Meer|Pinguin auf dem Eis|Hase im Auto|Eine Blume im Topf|Apfel fällt vom Baum|Drache spuckt Feuer|Pirat auf einer Insel|Pferd mit Flügeln|Ein tanzendes Paar|Schlange auf einem Ast|König auf dem Thron|Ein Stern fällt vom Himmel|Schnecke beim Rennen|Riese auf einem Stuhl|Pudel im Wind|Schaf auf einer Wolke',
  Offen: 'Etwas, das kitzelt|Etwas zum Verstecken|Etwas, das schwimmt|Ein besonders lautes Ding|Etwas Klebriges|Ein Ort zum Träumen|Etwas, das rollt|Ein Tier der Zukunft|Ein ganz schlechter Schlafplatz|Etwas, das im Dunkeln leuchtet|Ein verrücktes Musikinstrument|Dein Lieblingsessen|Eine Maschine gegen Langeweile|Etwas, das fliegt|Ein wackeliges Zuhause|Ein Zeichen für Glück|Ein gefährliches Spielzeug|Ein sehr müdes Tier|Etwas, das du vermisst|Etwas für die Badewanne|Eine unglaubliche Erfindung|Dein perfektes Versteck|Ein Gesicht mit schlechter Laune|Ein Wesen ohne Beine'
}
for(const key in decks)decks[key]=decks[key].split('|')
const all=Object.values(decks).flat()
const bags={}
export function pick(deck){
  if(!bags[deck]?.length)bags[deck]=[...(decks[deck]||all)]
  return bags[deck].splice(Math.floor(Math.random()*bags[deck].length),1)[0]
}
export function optionsFor(word){
  const pool=Object.values(decks).find(d=>d.includes(word)).filter(t=>t!==word)
  const choices=[]
  while(choices.length<3)choices.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
  choices.splice(Math.floor(Math.random()*4),0,word)
  return choices
}
export function daily(){
  const now=new Date()
  const day=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000
  let seed=day
  function roll(){
    seed=(1664525*seed+1013904223)>>>0
    return Math.floor(seed*6/4294967296)
  }
  return {word:all[(day*73)%all.length],rolls:Array.from({length:12},roll)}
}
