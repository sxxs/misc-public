// All German strings. Coders do not write German anywhere else.
export const T = {
  title: 'Die Laufkatze', subtitle: 'Weihnachts-Edition',
  start: 'Los!', chapters: 'Kapitel', endless: 'Endlos ab Türchen 25', back: 'Zurück', locked: 'Noch zu', resume: 'Weiter', restart: 'Von vorn', toTitle: 'Zum Menü',
  music: 'Musik', sfx: 'Geräusche', on: 'an', off: 'aus', pause: 'Pause', pauseSub: 'Sie putzt sich so lange.', pauseSeek: 'Wo ist sie denn?',
  hintTap: 'Tippen: springen', hintHold: 'Halten: höher', hintDouble: 'In der Luft: nochmal',
  best: (door, stars) => `Weitestes Türchen: ${door} · Meiste Sterne: ${stars}`,
  seen: (n, m) => `Überraschungen entdeckt: ${n} von ${m}`,
  story: ['Heiligabend, früh.', 'Der Baum liegt. Die Katze war’s.', 'Jetzt ist sie draußen.', 'Bescherung ist um sechs.'],
  door: (n) => `Türchen ${n}`,
  livesLeft: (n) => (n === 1 ? 'Noch 1 Leben' : `Noch ${n} Leben`),
  weather: { klar: 'Klar', schnee: 'Schnee', nebel: 'Nebel', niesel: '8 Grad, Niesel', grau: 'Grau', eis: 'Blitzeis', sturm: 'Sturm', frost: 'Klarer Frost', tau: 'Tauwetter', polar: 'Polarlicht' },
  challenge: {        // card = name on the door card, goal = HUD, win / fail = toast at the end
    bogen:     { card: 'Sternenbogen',      goal: 'Sterne',     win: 'Alle erwischt.',       fail: 'Fast alle.' },
    schubsen:  { card: 'Schubs alles runter!',  goal: 'Geschubst',  win: 'War schon kaputt.',    fail: 'Steht ja noch was.' },
    lawine:    { card: 'Dachlawine',        goal: 'Dächer',     win: 'Der Zwerg war’s.',     fail: 'Schnee von gestern.' },
    vogel:     { card: 'Vogeljagd',         goal: 'Vögel',      win: 'Gefangen: keinen.',    fail: 'Die lachen.' },
    markise:   { card: 'Markisen',          goal: 'Hüpfer',     win: 'Boing.',               fail: 'Halb so boing.' },
    lichter:   { card: 'Lichterkette',      goal: 'Lampen',     win: 'Alle an. Wirklich.',   fail: 'Eine ist immer kaputt.' },
    karton:    { card: 'Karton-Parcours',   goal: 'Kartons',    win: 'Passt.',               fail: 'Zu klein. Gibt’s nicht.' },
    naschen:   { card: 'Nasch alles auf!',    goal: 'Genascht',   win: 'Kein Krümel übrig.',        fail: 'Da liegt noch was.' },
    punkt:     { card: 'Roter Punkt',       goal: 'Sterne',     win: 'Fast gehabt.',         fail: 'Wo ist er hin?' },
    gurke:     { card: 'Gurke!',            goal: 'Gurken',     win: 'Nie wieder Gurke.',    fail: 'Gurke ignoriert.' },
    zapfen:    { card: 'Eiszapfen',         goal: 'Zapfen',     win: 'Nichts abbekommen.',   fail: 'Aua. Eis.' },
    schlitten: { card: 'Schlittenfahrt',    goal: 'Hügel',      win: 'Rodel gut.',           fail: 'Hals über Kufe.' },
    stapel:    { card: 'Geschenkestapel',   goal: 'Stapel',     win: 'War Glas drin?',       fail: 'Vorsicht, zerbrochen.' },
    kerzen:    { card: 'Kerzenallee',       goal: 'Kerzen',     win: 'Nichts angesengt.',    fail: 'Riecht komisch.' },
  },
  pickup: { milch: 'Herz! +1 Leben', karton: 'Sitzt. Passt.', minze: 'Katzenminze!!!', lametta: 'Früher war mehr Lametta.' },
  rescue: ['Na komm.', 'Hopp, hoch da.', 'Schon wieder du.', 'Vorsicht, Pfötchen.', 'So geht das nicht.'],
  hit: ['Autsch.', 'Fauch!', 'Frechheit.'],
  row: (plus, streak) => (streak > 1 ? `${streak} Reihen! +${plus}` : `Ganze Reihe! +${plus}`), allStars: (plus) => `Alle Sterne! +${plus}`,
  // the two ways to play; the choice stands on the title and is remembered
  mode: {
    stube: { name: 'Stubenkatze', sub: 'gemütlich' },
    strasse: { name: 'Straßenkatze', sub: 'schwer' },
    pick: 'Schwierigkeit', asStube: 'Als Stubenkatze',
  },
  // shown once per player when a thing comes up for the first time (key = entity type, skin or platform kind)
  first: {
    gabel: 'Zwei Türen: oben oder unten?',
    haenger: 'Hängt tief: unten bleiben!', haengerHoch: 'Nur kurz hüpfen!',
    hazard: 'Rotes !: Drüber springen!', item: 'Hell umrahmt: einsammeln!', tasse: 'Nicht springen: runterschubsen!', gurke: 'Reinlaufen und hui!', teig: 'Kekse! Alle naschen!',
    vogel: 'Vögel: hinspringen!', haufen: 'Schneehaufen: durchlaufen!', schirm: 'Drunter durch: trocken!', cap: 'Das bröselt. Weg da!', bounce: 'Halten: höher hüpfen',
    ice: 'Eis: schneller!', puff: 'Halten: schweben', drop: 'Fällt gleich!', faden: 'Zieh am Faden!', saugi: 'Aufsteigen, bitte.',
  },
  umbrella: 'Endlich trocken.', grey: 'Wieder bunt.',
  boss: {
    detlef: { card: 'Detlef',            intro: 'Hier ist Rutschverbot!',     hint: 'Spring auf die Große',   hit: ['He! Mein Bauch!', 'ICH BIN NOCH DA!'],      end: 'Im März bin ich eh weg.' },
    gans:   { card: 'Die Weihnachtsgans',intro: 'Esst mehr Karpfen!',         hint: 'Spring ihr auf den Rücken', hit: ['Schnatter!', 'Nicht das Gefieder!'],   end: 'Ich flieg in den Süden.' },
    nuss:   { card: 'Der Nussknacker',   intro: 'Knack. Knack.',              hint: 'Maul auf? Auf die Wippe!', hit: ['Mein Fahn!', 'Mein pfeiter Fahn!'],    end: 'Dann eben Nougat.' },
    saugi:  { card: 'Saugi',             intro: 'Reinigung gestartet.',       hint: 'Lass ihn das fressen',   hit: ['Bürste prüfen.', 'Behälter voll.'],         end: 'Ziel erreicht.' },
    baum:   { card: 'Der Baum',          intro: 'Da steht er wieder.',        hint: 'Zieh an den Fäden!',      hit: ['Noch 2 Fäden.', 'Noch 1 Faden!'],          end: 'Baum fällt.' },
  },
  bossWin: '+1 Leben', bossClean: 'Ohne einen Kratzer!',
  gift: { title: 'Bescherung', price: 'Geschenk: 49,99 €', box: 'Karton: unbezahlbar.', bonus: (l) => `${l} Leben übrig: +${l * 10}`, on: 'Weiterlaufen', done: 'Zum Menü' },
  over: {
    title: 'Ausgekatzt', result: (door, stars) => `Türchen ${door} · ${stars === 1 ? '1 Stern' : `${stars} Sterne`}`, record: 'Neuer Rekord', mouse: 'Für dich.',
    again: (door) => `Ab Türchen ${door}`, bossAgain: 'Nochmal',
    lines: ['Alle Leben weg. Für heute.', 'Sie wollte eh gerade schlafen.', 'Das war Absicht.', 'Katzen zählen anders.', 'Der Baum hat gewonnen. Vorerst.', 'Morgen ist auch noch Advent.'],
  },
  egg: {
    bauch: 'Bauch ist eine Falle.', heiligabend: 'Weiße Weihnachten fällt aus. Wie immer.', nikolaus: 'Stiefel raus!', silvester: 'Same procedure.',
    neujahr: 'Kater-Edition', juli: 'Es ist Juli. Die Katze findet das auch seltsam.', herbst: 'Lebkuchen gibt’s ja auch schon.',
    nacht: 'Drei Uhr nachts. Zeit zu rennen.', tastatur: 'Sie läuft über die Tastatur.', schlitten: 'Mütze verloren?',
  },
  menu: {
    settings: 'Einstellungen', imprint: 'Impressum', privacy: 'Datenschutz', close: 'Schließen', sure: 'Wirklich?', tap: 'Tippen!',
    from: (door, name) => `ab Türchen ${door} · ${name}`,
    resume: (door, lives) => `Türchen ${door} · ${lives === 1 ? '1 Leben' : `${lives} Leben`}`,
    pullis: 'Pullis', endless: 'Endlos', knit: 'Wird gerade gestrickt', knitted: 'Fertig', more: (n) => (n === 1 ? 'Und noch einer.' : `Und ${n} weitere.`),
    hard: 'Jetzt als Straßenkatze?', bestToday: 'Bestes heute', reload: 'Neu laden', lostPicture: 'Das Bild hat sich aufgeribbelt.',
  },
  // A result that arrived through a link
  dare: {
    card: (door, stars) => `Vorgabe: Türchen ${door} · ${stars === 1 ? '1 Stern' : `${stars} Sterne`}`, ask: 'Schaffst du mehr?', go: 'Dieselbe Strecke laufen',
    old: 'Die Strecke ist von einem anderen Tag. Sie läuft noch.', won: 'Mehr geschafft!', lost: (door) => `Vorgabe: Türchen ${door}`,
    text: (door, stars) => `Meine Katze kam bis Türchen ${door} (${stars === 1 ? '1 Stern' : `${stars} Sterne`}). Schaffst du mehr? Dieselbe Strecke:`,
    plain: (door, stars) => `Meine Katze kam bis Türchen ${door} (${stars === 1 ? '1 Stern' : `${stars} Sterne`}). Der Baum liegt übrigens. Die Katze war’s.`,
    finale: 'Bescherung geschafft. Der Baum liegt trotzdem. Die Katze war’s.', share: 'Teilen',
  },
  // A milk bottle's worth of stars: every 100 stars she gets a cardboard box
  starBox: 'Viele Sterne: ein Karton!',
  // every ordinary door is a place of its own (shown on the door card)
  place: {
    1: 'Vorgarten', 2: 'Schneemannwiese', 3: 'Garagendächer', 4: 'Spielplatz',
    6: 'Lebkuchengasse', 7: 'Riesenrad', 8: 'Backstube', 9: 'Karussell',
    11: 'Waldrand', 12: 'Zugefrorener See', 13: 'Futterkrippe', 14: 'Eishöhle',
    16: 'Ziegeldächer', 17: 'Sternwarte', 18: 'Schornsteine', 19: 'Kirchturm',
    21: 'Kinderzimmer', 22: 'Küche', 23: 'Dachboden',
  },
  // Today's run: one course per date, the same on every device
  daily: {
    name: 'Heute', sub: 'Jeden Tag eine neue Strecke, für alle dieselbe.', start: 'Heute laufen', again: 'Nochmal heute',
    best: (door, stars) => `Heute: Türchen ${door} · ${stars === 1 ? '1 Stern' : `${stars} Sterne`}`, none: 'Heute noch nicht gelaufen',
    days: (n) => (n === 1 ? '1 Tag gelaufen' : `${n} Tage gelaufen`), share: 'Ergebnis teilen', copied: 'Kopiert.',
    text: (date, mode, door, stars) => `Die Laufkatze, ${date}, ${mode}: Türchen ${door}, ${stars} Sterne. Und du?`,
  },
  // Fork in the endless part: two doors, each with a price and a gain, which stay for the rest of the run
  fork: {
    top: 'Oben', bottom: 'Unten', active: 'Gilt ab jetzt',
    mod: {
      glatt:   { name: 'Alles glatt',      sub: 'Eis überall. Sterne doppelt.' },
      nebel:   { name: 'Dicke Suppe',      sub: 'Immer Nebel. Sterne doppelt.' },
      eilig:   { name: 'Kurz vor sechs',   sub: 'Schneller. +1 Leben.' },
      kerzen:  { name: 'Lichterfest',      sub: 'Mehr Kerzen. +1 Leben.' },
      broesel: { name: 'Alter Keks',       sub: 'Mehr bröselt. +1 Leben.' },
      tief:    { name: 'Tief gehängt',     sub: 'Mehr hängt herab. Sterne doppelt.' },
      leicht:  { name: 'Federleicht',      sub: 'Weitere Sprünge. Weitere Lücken.' },
      magnet:  { name: 'Statisch geladen', sub: 'Sterne kleben. -1 Leben.' },
      sieben:  { name: 'Zwei Herzen',       sub: '+2 Leben. Sterne halb.' },
      ruhe:    { name: 'Mittagsschlaf',    sub: 'Drei Türchen gemütlich. Sterne halb.' },
    },
  },
  // Wishes: three are open at a time, each one fulfilled knits a jumper
  wish: {
    title: 'Wunschzettel', open: 'Offen', done: (n, m) => `Erfüllt: ${n} von ${m}`, got: 'Wunsch erfüllt!', all: 'Alles erfüllt. Die Katze wünscht sich nichts. Außer Futter.',
    item: {
      rein1: 'Ein Türchen, alle Sterne', drei: 'Drei Türchen ohne Kratzer am Stück', kombo30: '30 Sterne am Stück', schubs25: '25 Dinge runterschubsen',
      detlef: 'Detlef ohne Kratzer besiegen', gans: 'Die Gans ohne Kratzer besiegen', nuss: 'Den Nussknacker ohne Kratzer besiegen', saugi: 'Saugi ohne Kratzer besiegen', baum: 'Den Baum ohne Kratzer fällen',
      einfach: 'Ein Türchen ohne Doppelsprung', milch0: 'Türchen 17 ohne Herz erreichen', nebel: 'Drei Nebeltürchen ohne Kratzer', sturm: 'Ein Sturmtürchen ohne Kratzer', gurke10: '10 Gurken erschrecken',
      fahrt: 'Auf Saugi mitfahren', leben9: 'Sechs Leben haben', kapitel: 'Ein ganzes Kapitel ohne Leben zu verlieren', bescherung: 'Zur Bescherung kommen', tuer30: 'Türchen 30 erreichen', tuer40: 'Türchen 40 erreichen',
      heute3: 'An drei Tagen die Strecke von heute laufen', heute7: 'An sieben Tagen die Strecke von heute laufen', gabel5: 'Fünf Mal eine Tür gewählt', strasse10: 'Als Straßenkatze Türchen 10 erreichen', strasse24: 'Als Straßenkatze zur Bescherung kommen',
    },
  },
  wardrobe: {
    title: 'Kleiderschrank', none: 'Ohne', locked: 'So bekommst du ihn', wear: 'Anziehen', count: (n, m) => `${n} von ${m} gestrickt`, several: (n) => `${n} Pullis fertig gestrickt`, unlocked: (name) => `Fertig gestrickt: ${name}`,
    item: {
      karton: 'Pappkarton', ringel: 'Ringelpulli', norweger: 'Norweger', rentier: 'Rentier', elfe: 'Wichtel', schnee: 'Schneemann', keks: 'Lebkuchen', kugel: 'Christbaumkugel',
      karo: 'Karohemd', stern: 'Sternenhimmel', gans: 'Gänsedaunen', nuss: 'Nussknacker', saugi: 'Roboter', baum: 'Tannenbaum', schal: 'Omas Schal', oma: 'Kratzt ein bisschen',
      geschenk: 'Eingewickelt', mond: 'Nachtkatze', zebra: 'Streuner', regen: 'Friesennerz', kuechen: 'Schürze', kissen: 'Sofakissen', polar: 'Polarlicht', gold: 'Goldlametta', koenig: 'König der Straße',
    },
  },
  rotate: 'Hochkant oder quer, ihr ist das egal.', offline: 'Offline. Der Katze reicht das.',
  aria: { jump: 'Spielfeld. Tippen oder Leertaste zum Springen.', pause: 'Pause', music: 'Musik an oder aus', sfx: 'Geräusche an oder aus' },
};
