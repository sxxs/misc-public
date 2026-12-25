// What kind of thing did the player write? Pure recognition for the three gaps of episode 6 (Gleich hier, Grund der Verspätung, Name). No DOM, no storage, also used by werkzeug/.
// It only finds the group a reaction is written for. It never judges, corrects or shows anything. Whatever no list knows is `offen`, and the lines for `offen` fit everything.
const wl = t => t.trim().split(/\s+/);

/* ---------- comparing words ---------- */
export const sauber = t => (t ?? '').normalize('NFC').replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ''); // no control characters, nothing that turns the rest of the sign around
const SEG = globalThis.Intl?.Segmenter ? new Intl.Segmenter('de', { granularity: 'grapheme' }) : null;
export const zeichen = t => SEG ? [...SEG.segment(t)].map(x => x.segment) : [...t]; // an emoji counts as one
export const sichtbar = t => /[^\p{C}\p{Z}\s\u115f\u1160\u2800\u3164\uffa0]/u.test(t ?? '');
/* Spelling is made simple on both sides: one letter instead of two, ck = k, no silent h, ie = i, ß = s, final d = t. So Huhnd, Piza and Kakke are found. A free distance of one letter would turn a Jacke into something else */
export const einfach = w => w.toLowerCase().replace(/ß/g, 's').replace(/ck/g, 'k').replace(/([aeiouyäöü])h/g, '$1').replace(/ie/g, 'i').replace(/dt$/, 't').replace(/(.)\1+/g, '$1').replace(/d$/, 't');
const umlaut = w => w.replace(/ae/g, 'ä').replace(/oe/g, 'ö').replace(/ue/g, 'ü');
const woerter = t => t.toLowerCase().match(/\p{L}+/gu) ?? [], ganze = t => t.toLowerCase().match(/\p{L}+(?:-\p{L}+)*/gu) ?? []; // `ganze` keeps Dino-Nuggets in one piece
const eins = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i + 1); };

/* ---------- things: dino, tier, essen, mensch ---------- */
const LISTE = {
  dino: 'dino dinosaurier trex rex tyrannosaurus triceratops stegosaurus brachiosaurus brontosaurus velociraptor raptor flugsaurier saurier urzeitriese',
  tier: `hund hunde hündin hündchen welpe pudel dackel mops köter katze kater kätzchen mieze maus mäuse mäuschen ratte hamster meerschweinchen kaninchen hase häschen osterhase elefant löwe löwin tiger leopard gepard jaguar panther puma affe gorilla schimpanse orang-utan
    pferd pony fohlen hengst stute kuh kühe kalb kälber stier bulle ochse rind schwein schweinchen ferkel wildschwein sau säue schaf lamm lämmer ziege ziegenbock esel huhn hühner henne küken hahn hähne ente entchen erpel gans gänse pute truthahn schwan schwäne vogel vögel vögelchen papagei wellensittich kakadu kanarienvogel
    spatz spatzen rabe krähe amsel meise specht adler falke geier eule uhu möwe taube storch störche flamingo pinguin strauß pfau kolibri kuckuck fisch hai haie wal wale delfin delphin tintenfisch krake oktopus qualle seepferdchen seestern robbe seehund walross krebs krabbe hummer garnele goldfisch lachs forelle hering karpfen piranha aal
    drache einhorn einhörner monster ungeheuer yeti werwolf phönix schlange kobra python echse eidechse leguan chamäleon gecko schildkröte krokodil alligator frosch frösche kröte unke molch salamander axolotl spinne vogelspinne tarantel skorpion käfer marienkäfer biene wespe hornisse hummel fliege mücke schmetterling raupe ameise libelle
    heuschrecke grille floh flöhe laus läuse zecke wanze kakerlake assel tausendfüßler wurm würmer regenwurm schnecke nacktschnecke made motte igel maulwurf eichhörnchen dachs fuchs füchse wolf wölfe bär waschbär eisbär teddybär teddy panda pandabär koala känguru giraffe zebra nashorn nilpferd flusspferd kamel dromedar lama alpaka elch hirsch reh rentier büffel bison
    antilope gazelle hyäne erdmännchen faultier murmeltier gürteltier schnabeltier stinktier ameisenbär nacktmull biber otter marder wiesel iltis luchs fledermaus mammut säbelzahntiger tier tiere tierchen haustier kuscheltier stofftier plüschtier pikachu pokemon godzilla`,
  essen: `essen fressen gegessen gefressen frisst isst futter hunger hungrig frühstück mittagessen abendessen lieblingsessen snack imbiss pizza eis eiscreme schokoeis vanilleeis erdbeereis spaghettieis kuchen torte wurst würste würstchen bratwurst currywurst hotdog nudel nudeln spätzle maultasche ravioli lasagne spaghetti spagetti spageti schpagetti pasta makkaroni
    pommes fritten brot brötchen semmel brezel breze toast baguette croissant sandwich käse quark joghurt jogurt butter sahne milch milchreis grießbrei schokolade schoki schoko schokoriegel praline nutella nougat marzipan karamell apfel äpfel birne banane orange mandarine zitrone kirsche erdbeere himbeere blaubeere brombeere johannisbeere traube melone ananas mango
    kiwi pfirsich pflaume zwetschge obst gurke tomate paprika karotte möhre kartoffel zwiebel knoblauch brokkoli blumenkohl spinat bohne erbse linsensuppe mais kürbis gemüse salat pilz keks plätzchen lebkuchen waffel pfannkuchen pfannekuchen palatschinken kaiserschmarrn krapfen berliner donut muffin cupcake brownie suppe eintopf gulasch pudding wackelpudding grütze
    burger hamburger cheeseburger chickenburger döner kebab gyros falafel sushi taco burrito nachos nugget nuggets chickennuggets fischstäbchen schnitzel leberkas leberkäs leberkäse frikadelle bulette fleischpflanzerl knödel kloß klöße klößchen braten steak speck schinken salami hähnchen hackfleisch fleisch reis reisbrei curry ketchup mayo mayonnaise senf soße sosse sauce
    ei eier spiegelei rührei osterei ostereier überraschungsei überraschungseier omelett bonbon lolli lutscher kaugummi gummibär gummibärchen goldbär goldbärchen haribo süßigkeit süßes süßigkeiten smarties snickers twix kitkat oreo toffifee chips popcorn erdnuss nuss nüsse marmelade honig zucker zuckerwatte müsli cornflakes haferflocken zimtschnecke
    nudelauflauf auflauf ratatouille kaviar trüffel saft limo limonade cola fanta sprite kakao tee kaffee smoothie milchshake sirup eistee buffet picknick mahlzeit menü nachtisch`,
  mensch: `oma opa omi opi uroma uropa mama papa mami papi mutti vati mutter mütter vater väter großmutter großvater eltern bruder brüder schwester geschwister sohn tochter töchter onkel tante cousin cousine familie nachbar nachbarin freund freundin kumpel kind kinder baby mädchen junge jungs mann männer frau herr dame leute menschen mensch jemand
    lehrer lehrerin schüler schülerin direktor direktorin rektor rektorin könig königin prinz prinzessin kaiser kaiserin ritter pirat piratin räuber dieb hexe zauberer zauberin zwerg riese clown ninja cowboy astronaut astronautin superheld superheldin held heldin vampir zombie weihnachtsmann nikolaus christkind meerjungfrau
    polizist polizistin polizei feuerwehrmann feuerwehr arzt ärztin doktor zahnarzt zahnärztin krankenschwester pilot pilotin bäcker bäckerin koch köchin kellner bauer bäuerin gärtner postbote busfahrer busfahrerin hausmeister verkäufer verkäuferin kapitän detektiv präsident präsidentin kanzler kanzlerin bürgermeister bürgermeisterin
    chef chefin boss star popstar superstar promi sänger sängerin rapper schauspieler schauspielerin fußballer fußballspieler torwart trainer youtuber influencer influencerin gast gäste besuch besucher superman batman spiderman`
};
/* Not what the simple spelling takes them for: real words of their own */
const ANDERS = new Set(wl(`wahl wahlen wall walle all alle allen hasse hassen hassen schaffe schaffen schaff schafft rate raten busse bussen man her heer herren muss musst reise reisen eisen kochen reiß heiß gebären sauer dame damm damen
  bis kam kamm lahm lahme rad rat bot boot boote weise waise fliegen robben spinnen spinnst spinnt grillen herings denn den teen teens linse feige sees sonne sonnen sons here manchen besuchen besuche besucht risse rissen riss leerer kompromiss reißen reißt reiße tess nachttisch genuss bone bones boone als alles alls ale stirn gehirn kuss kuß küssen floß floss flo robe roben renn rennen lauschen binnen us uss hunnen ist ists frist fristen gepaart rates lam flohen allee rinnt mahmut mahmud heere erbauer verwanzen auflaufen verhexen hanne lahmen hungern koche kochst kocht starr starre stare starren rinde rinden made gemacht`));
const FORM = ['', 'n', 'en', 'e', 's', 'es', 'chen'], EXAKT = new Map(), SCHLICHT = new Map(), STAMM = [];
for (const g in LISTE) for (const w0 of wl(LISTE[g])) { const w = w0.replace('-', ''); if (!EXAKT.has(w)) EXAKT.set(w, g); STAMM.push([w, g]); }
for (const [w, g] of STAMM) for (const f of FORM) { if (f && w.length < 3) continue; const x = w + f, k = einfach(x); if (!EXAKT.has(x)) EXAKT.set(x, g); if (k.length > 2 && !SCHLICHT.has(k)) SCHLICHT.set(k, g); }
/* The last part of a compound decides: Gurkenhund, Dinokeks. Short words only where nothing else ends like that */
const KURZ = new Set(['bär', 'kuh', 'hai', 'wal']), HINTEN = STAMM.filter(([w]) => (w.length >= 4 || KURZ.has(w)) && !['essen', 'fressen', 'isst', 'frisst', 'tier', 'tiere', 'eier', 'burger', 'aale', 'star', 'gast', 'koch', 'boss', 'chef', 'made', 'laus', 'rind', 'held', 'herr', 'dieb', 'futter', 'hunger', 'reis', 'hering', 'grille', 'polizei', 'curry', 'menü', 'rex', 'sprite', 'mais', 'senf', 'eis', 'lama', 'junge', 'besuch', 'unke', 'biber', 'otter', 'python', 'sohn', 'leute', 'jemand', 'riese', 'stier', 'saft', 'orange', 'kaiser', 'pute', 'promi', 'tante', 'uropa', 'cola', 'pasta', 'eistee', 'elch', 'ente', 'ren', 'aal', 'uhu', 'ara', 'zucker', 'zug'].includes(w)).sort((a, b) => b[0].length - a[0].length);
const NEIN = new RegExp('(' + ['waffe[n]?', 'karaffe[n]?', '(muskel|k)?krater', 'muskelkater', '(comp|funk).*maus', '(wasser|zapf|gas|zünd|absperr)hahn', 'fleischwolf', '(k|b|h|s)eule[n]?', 'nikolaus.+', 'applaus', 'shanghai', 'automate[n]?', 'hanswurst',
  '(ehe|wahl|wasser|bau|kranken|treib|schau|rat|gast|kaffee|pfarr|warte|waren|kaufhaus)haus', 'glühbirne[n]?', 'adamsapfel', 'hochgenuss', '(perl|schrauben|gebär)mutter', 'wetterfrosch', 'geschwafel', '(glücks|heiz|atom|fuß|nagel)pilz[e]?', 'augapfel', 'augäpfel', 'zahnfleisch', 'scherzkeks[e]?', '(tat|s|w|f)orten', 'graben', 'schaffe[n]?', '(be|emp|ge|ver)(f|pf)ohlen', 'flohen', 'klamotte[n]?', 'schmei(ß|ss)e?[n]?', 'geopfert', 'massel[n]?', 'schlamm', 'schmücken', 'spaßvogel', '(auf|weg|raus|hin|zurück|ab|mit|ein|los|über|vorbei)fliegen', '(l|d|k)iesel', '(r|lo)gans', 'gemüter', '(zi|ogra|so|ori)fisch(e|er|en|es)?', '(str|schl|r|g|w|pf)affe[n]?', 'phase[n]?', 'schmaus', 'quasseln', 'stauben', '(blumen|braut|rosen)strauß', 'mikrochips', 'lockvogel', 'tatorte', 'schund', 'stockfisch', 'hampelmann.*', 'schaukelstuhl', 'sündenbock', 'papierschnitzel', 'bienenstich', 'augenbraten', 'glücksschwein', 'geheule', 'bücherwurm', 'ohrwurm', 'ohrwürmer', 'leseratte[n]?', 'landratte[n]?', 'angsthase[n]?', 'papiertiger', 'zeitungsente[n]?', 'jemand'].join('|') + ')$');
const TIERE = /(kuschel|haus|faul|murmel|gürtel|schnabel|stink|stoff|plüsch|wild|säuge|see|meeres|wasser|riesen|zoo|fabel|fantasie|lieblings|krabbel|raub|beutel|trampel|zauber|roboter|super|baby|wunder|urzeit|wüsten|wald|nacht|huf|renn|ren)tier(e|en|es|s|chen)?$/;
const ENTE = /(stock|gummi|quietsche|bade|wild|plastik|riesen|roboter|gold|baby|haus|mandarin|flug|killer|zombie|ninja|mutter|königs|super|monster|zauber|gras|schwimm|lach|eis)enten?$/;
const BURGER = /(ham|cheese|chicken|veggie|fisch|doppel|käse|riesen|mega|big|vegan|dino|bacon|monster|spezial|mini|super|haus)-?burger[ns]?$/, SPEISE = /(mittag|abend|fest|schul|lieblings|weihnachts|geburtstags|kantinen|kinder|hunde|katzen|dino|fast|leib)-?(essen|futter)$|(oster|dino|spiegel|rühr|schoko|überraschungs|drachen|frühstücks|hühner|riesen|gold|straußen)ei(er|ern)?$|(schoko|vanille|erdbeer|zitronen|wasser|riesen|speise|stiel|spaghetti|schlumpf|frucht)eis$|(milch|basmati)reis$|(apfel|orangen|kirsch|trauben|zauber|frucht)saft$/;
export function ding(roh) { // roh: one word in small letters, may contain hyphens
  const w = roh.replaceAll('-', ''), letzter = roh.split('-').at(-1); if (ANDERS.has(roh)) return null;
  const da = x => ANDERS.has(x) ? null : EXAKT.get(x) ?? SCHLICHT.get(einfach(x)) ?? EXAKT.get(umlaut(x)) ?? null; let g = da(w); if (g) return g; if (letzter !== w && letzter.length > 2 && (g = da(letzter))) return g;
  if (BURGER.test(w) || SPEISE.test(w)) return 'essen'; if (TIERE.test(w) || ENTE.test(w)) return 'tier'; if (/^dino(s|sau\w*)?$/.test(w) || /saurus(se)?$|saurier[sn]?$/.test(w)) return 'dino'; if (NEIN.test(w)) return null;
  const s = einfach(w); for (const [k, gr] of HINTEN) {
    const kn = einfach(k); let vor = null; for (const f of FORM) { if (w.endsWith(k + f) && w.length >= k.length + f.length + 2) { vor = w.slice(0, -(k + f).length); break; } if (kn.length >= 5 && s.endsWith(kn + f) && s.length >= kn.length + f.length + 2) { vor = s.slice(0, -(kn + f).length); break; } }
    if (vor === null) continue; if (k === 'tiger' && (!/(n|[ei]l|er|y|sch|o|a)$/.test(vor) || /(w|f)er$/.test(vor))) continue; // gewaltiger, fertiger
    return gr === 'mensch' && [...['', 'n', 'en', 's', 'e']].some(f => vor.endsWith(f) && ['tier', 'dino'].includes(da(vor.slice(0, vor.length - f.length) || '-'))) ? 'tier' : gr; // Katzenbaby
  } return null;
}

/* ---------- names ---------- */
const NAMEN = new Set(wl(`mila pauli emma mia hannah hanna emilia lina marie maria anna lea leah lena leonie sophie sofie sophia sofia ella clara klara frieda frida ida lotte charlotte luisa louisa luise paula johanna maja maya nele nora romy rosa greta martha marta mathilda matilda elisa elisabeth lisa laura julia sarah sara katharina kathrin katrin christina kristina
  jana jasmin yasmin melina melissa vanessa jessica jennifer michelle nicole sandra sabine susanne petra monika heike birgit ursula helga gisela renate ingrid karin claudia stefanie stephanie melanie nadine anja antje silke simone zoe zoé chiara giulia aurora luna amelie alina elena helena eva eleni ayse ayşe fatma zeynep elif esra merve leyla layla aylin amina aisha
  fatima mariam maryam nour yara hala olga natalia natascha irina svetlana oksana anastasia daria polina kateryna agnieszka zuzanna kasia ewa milena jovana ana ivana linh mai yuki sakura mei priya ananya chloe emily olivia ava grace lucy alice ruby
  noah leon paul finn fynn ben elias jonas luis louis lukas lucas luca luka felix max maximilian moritz oskar oscar emil anton jakob jacob david tim tom jan jannik niklas nico niko julian simon philipp philip fabian tobias florian daniel dominik sebastian alexander benjamin jonathan johannes hannes henri henry theo theodor matteo mattheo mats mads carl karl konstantin
  constantin vincent valentin raphael rafael mahmut mahmud samuel gabriel aaron adam levi liam milan milo linus mika malte ole till lars sven nils torben jens uwe klaus peter hans heinz horst dieter jürgen wolfgang günther manfred thomas michael andreas stefan stephan markus martin christian matthias frank bernd ralf otto fritz willi kevin justin dennis marvin pascal jerome
  mehmet mustafa ahmet ahmed mohamed mohammed muhammad ali omar hassan hussein yusuf emre can cem deniz enes murat ibrahim ismail hamza bilal karim amir samir tarek youssef ivan igor dmitri dimitri sergej sergei wladimir vladimir oleksandr andrej andrei piotr krzysztof tomasz jakub mateusz marek milos nikola stefano giovanni marco mario luigi antonio francesco alessandro
  pablo diego carlos jose juan miguel javier joao pedro jean pierre jack james john william harry oliver george charlie jayden aiden dylan tyler nguyen minh kenji hiro haruto wei raj arjun kofi kwame amara ronaldo messi neymar elsa olaf barbie bibi tina conni bob pippi michel`));
const STARS = /\b(taylor swift|harry potter|darth vader|donald duck|micky maus|billie eilish|lionel messi|cristiano ronaldo|super mario|pippi langstrumpf)\b/;
const FUELL = new Set(wl('der die das ein eine einen dem den mein meine dein deine unser unsere kleine kleiner große großer liebe lieber beste bester'));
function istName(ws) { if (ws.length === 1) return NAMEN.has(ws[0]); if (ws.length === 2) return ws[0] !== 'rosa' && ws.some(w => NAMEN.has(w)) && !ws.some(w => ['can', 'mai', 'max', 'mark'].includes(w) && !NAMEN.has(ws[0])); return ws.length <= 5 && ws.includes('und') && ws.filter(w => w !== 'und').every(w => NAMEN.has(w) || w === 'ich'); }
const PERSON = /^(ich|du|wir|ihr|er|sie)$/, FUER = /^(weiß|weis|will|wollte|mag|möchte|hab|habe|muss|kann|hasse|brauche|glaube|denke|finde)$/;

/* ---------- what must not hang on the wall ---------- */
/* every word as the lists know it: simple spelling, also with digits instead of letters and with spaces between single letters */
function schlicht(t) { const q = t.toLowerCase(), roh = (q.match(/[\p{L}\d$@]+/gu) ?? []).map(w => /\p{L}.*\p{L}/u.test(w) && /[\d$@]/.test(w) ? w.replace(/[013457$@]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', $: 's', '@': 'a' })[c]) : w).filter(w => /\p{L}/u.test(w)); return roh.length >= 4 && roh.every(w => w.length === 1) ? [roh.join('')] : roh; }
const EIGENES = new Set(wl('deep komma fahrt schieß schiess schieße misst miste pop popp cook buße busse starten starken starren starre beruhigt beruhigung geschissen verschossen zerschossen beschlagen starrten beendigung beschieden serben sternen modding modden kleidung geschlafen verstauben streben gerben ererben werben erben scherben')), kern = w => EIGENES.has(w) ? '-' : einfach(w); // real words that only look like one of the following
const satzmenge = t => new Set(wl(t).map(einfach)), hat = (S, M) => S.some(w => M.has(w));
const ELTERN = satzmenge('mama papa mami papi mutti vati mutter vater mum dad eltern oma opa omi opi'), LEUTE = new Set([...ELTERN, ...satzmenge('mamas papas bruder brüder schwester schwestern geschwister onkel tante cousin cousine uroma uropa großmutter großvater stiefvater stiefmutter freund freunde freundin')]), NAHE = new Set([...LEUTE, ...satzmenge('hund hündin katze kater hamster meerschweinchen haustier baby pferd')]);
const TOT = satzmenge('gestorben verstorben stirbt stirb sterbe sterben starb starben tot tote toter totes toten tod tode');
const SCHLIMM = satzmenge(`tödlich beerdigung beerdigt begräbnis trauerfeier friedhof sarg leiche scheidung geschieden trennung selbstmord suizid umgebracht umbringen mord mörder ermordet töten tötet getötet erschossen erstochen ertrunken eingeschläfert weltkrieg atomkrieg bürgerkrieg bombe bomben atombombe amoklauf amok terror terroranschlag
  mobbing gemobbt mobben mobbt jugendamt gefängnis knast notarzt einsam einsamkeit traurig geschlagen verprügelt prügelt prügel geprügelt misshandelt missbrauch missbraucht vergewaltigt vergewaltigung entführt abgeschoben abschiebung kinderheim waisenhaus hospiz koma tumor hirntumor leukämie blutkrebs hautkrebs herzinfarkt schlaganfall intensivstation chemotherapie depression depressionen depressiv magersucht fehlgeburt totgeburt`);
const ENTKOMMEN = satzmenge('entführt gefängnis knast'), HARMLOSE = satzmenge('gerennt gebrennt verbrennt getrennt');
const FAST = [...TOT, ...SCHLIMM].filter(w => w.length >= 7); // these long words also with one letter missing, wrong or too many
const VERKEHR = /^(stau|unfallstelle|auto|autos|autobahn|straße|ampel|bus|zug|bahn|kreuzung|lkw|verkehr|taxi|fahrrad|gleis)$/, KOERPER = /^(bauch|kopf|zahn|zähne|hals|fuß|füße|bein|knie|rücken|ohr|ohren|finger|arm|hand|po|auge|nase)$/, DINO = /^dino(s|saurier\w*)?$/, TRINKEN = /^(milch|saft|tee|kaffee|wasser|kakao|cola|limo|limonade)$/;
/* Krieg the noun, not `ich krieg ein Pony`: next to ich, du, wir or wenn it is always the verb */
const KRIEGVOR = /^(im|in|ein|einen|der|den|dem|vom|kein|keinen|gegen|ist|war|wäre|gibt|nach|vor|vorm|wegen|mehr|großer|und|haben|herrscht|hasse|hassen|durch|die|viele|alle|keine)$/, KRIEGVERB = /^(ich|du|wir|wenn|man|ihr)$/;
const krieg = ws => ws.some((w, i) => { const k = einfach(w); if (k !== 'krig' && k !== 'krige') return false; if (ws.length === 1) return true; const a = ws[i - 1] ?? '', b = ws[i + 1] ?? ''; if (KRIEGVERB.test(a) || KRIEGVERB.test(b)) return false; return KRIEGVOR.test(a) || k === 'krig' && !ws.includes('ich'); });
const WEH = '(gehauen|geschubst|geschupst|getreten|geboxt|gekniffen|geohrfeigt|gewürgt|bespuckt|verhauen|geprügelt)'; // what somebody has done to somebody
function ernst(t, lu) {
  const q = ' ' + (schlicht(t).join(' ')) + ' '; let z = q.replace(/ (sich |schon )*to[dt] ?(ge)?lach\w*| to[dt] ?müde| (sich |mich )?tot ?(ge|zu ?)?stell\w*| stell(t|e|en|te)? (sich|mich) (nur |bloß |einfach |mal )*to[dt]| tote hose| totes meer| toter winkel| tödlich (langweilig|lustig|müde|peinlich|genervt|beleidigt|nett)\w*| krieg der sterne/g, ' ');
  const ws = woerter(z), S = ws.map(kern), m = re => re.test(z), ich = m(/ (mich|mir|uns) /), nah = hat(S, NAHE), leute = hat(S, LEUTE), dino = ws.some(w => DINO.test(w));
  const er = !nah && !ich && !m(/ ich /) && (dino || m(/ (er|ihn|aliens?|außerirdische\w*|ufos?) /)); // the dinosaur, or a story about him: carried off by aliens, in prison
  if (hat(S, TOT) && (nah || !dino)) return true; if (krieg(ws)) return true;
  if (S.some(w => !HARMLOSE.has(w) && !(er && ENTKOMMEN.has(w)) && (SCHLIMM.has(w) || w.length >= 6 && FAST.some(x => eins(x, w))))) return true;
  if (m(/ unfall /) && (nah || !ws.some(w => VERKEHR.test(w)))) return true;
  if (m(/ nicht mehr leben | nichts? wert | (hasse|hass) (mich|mein leben) | kann nicht mehr | (keine|ohne) freunde | keinen? freund(in)? | (im|ins) heim | (hilf|helft) mir | fasst? mich an | (alle|die|sie) (hassen|ärgern|hänseln|schlagen) mich | lach(en|t) mich (immer |alle )*aus | (ausgelacht|gehänselt|angefasst|angeschrien) | mir geht( es|s)? (gar |so )?(nicht gut|schlecht) | geht( es|s)? mir (gar |so |heute )?(nicht gut|schlecht) /)) return true;
  if (nah && m(/ (nicht|nie) /) && m(/ (lebt|leben|aufgewacht|aufwacht|aufwachen|atmet) /) || nah && m(/ nicht mehr (lange |hier |bei uns )?(da|hier|am leben|bei uns|aufgestanden) /)) return true;
  if (leute && m(/ getrennt /) && !m(/ (müll|abfall|papier|plastik|schuhe|wäsche) /) || m(/ (uns|sich) getrennt /)) return true;
  if (m(/ (nichts?|nix|kaum was|kaum etwas|nie was|nie etwas) (mehr )?zu essen /) && (leute || ich || m(/ (ich|wir) /))) return true;
  if (m(/ ich mag mich (gar |überhaupt |selbst |selber |einfach )*nicht | (spielen|spielt|reden|redet|sprechen|spricht) nicht (mehr )?mit mir /)) return true;
  if (m(/ ritz(e|en|t)? (ich |er |sie )?(mich|mir|sich) | (mich|mir) (\S+ )?(ritz(e|en|t)?|geritzt) | bringe? (ich )?mich um | mich um(bringen|zubringen) /)) return true;
  if (m(/ (mag|mögen|liebt|lieben|will|wollen) mich (gar |überhaupt |einfach |auch |eh |bestimmt )*(nicht|nie|nimmer)( mehr)? | (hat|haben) mich (gar |überhaupt |einfach |auch )*nicht (mehr )?lieb /) && (leute || m(/ (alle|klasse|kinder|anderen|jungs|mädchen|lehrer|lehrerin) /))) return true;
  if ((ich || leute || m(/ ich (werde|wurde|wurd|bin) /)) && !dino && (new RegExp(` ${WEH} `).test(z) && (ich || m(/ (hat|haben|wird|werde|wurde|wurd|werden) /)) && !/ (in|auf|gegen) (\S+ )?(?!(bauch|gesicht|kopf|rücken|arm|bein|rippen|schule|klasse|pause|sport|schulhof|kita|hort) )\S+ (gehauen|getreten) /.test(z) || m(/ (schubsen|schubst|schupsen|schupst|verhaut|boxt|boxen|kneift|kneifen|würgt|bespuckt|bespucken) /) && ich)) return true;
  if (hat(S, ELTERN) && m(/ (schläft|schlafen|schlaft|wohnt|wohnen|lebt) /) && m(/ (woanders|nicht mehr|nicht (hier|zu ?hause|daheim|bei uns)) /)) return true;
  if (m(/ (niemand|keiner) /) && ich && m(/ (mag|will|spielt|hilft|liebt|redet|versteht|vermisst|interessiert) /)) return true;
  if (m(/ (ich bin|bin ich) /) && m(/ (dumm|doof|blöd|hässlich|fett|dick|allein|alleine|schuld|unglücklich|wertlos|versager|versagerin|verzweifelt) /)) return true;
  if (m(/ (ich will|will ich|ich möchte)( \S+){0,2} (weg|verschwinden|abhauen) /)) return true;
  if (m(/ (schlägt|schlagen|schlug|haut|hauen|tritt|treten|tut|wehgetan) /) && (ich || leute) && !m(/ schlägt (vor|sahne|ein ei|eier) | haut rein /)) { if (!m(/ tut /) || m(/ weh /) && !ws.some(w => KOERPER.test(w))) return true; }
  if (m(/ angst /) && !dino && (m(/ vor (der |die |meiner )?schule /) || m(/ vor (zu hause|zuhause|daheim) /) || m(/ vor /) && ws.slice(ws.indexOf('vor')).some(w => LEUTE.has(einfach(w)) || /^(ihm|ihr|ihnen|lehrern?|lehrerin)$/.test(w)) || / ich habe? angst $/.test(z) || / ich hab angst $/.test(z))) return true;
  if (m(/ nicht (mehr )?(nach hause?|heim) /) && m(/ (ich|wir) /) && m(/ (will|wollte|wollen|darf|kann|möchte|mag|trau|traue|trauen) /)) return true;
  if (m(/ (habe?|hatte) (niemanden|keinen) (zum (spielen|reden) )?$| lach(en|t) (alle |immer )*über mich | (werde|wurde|wird|haben|hat) .*geärgert | (wir|ich) (müssen|muss|mussten|musste) (flüchten|fliehen) | (nur|immer|ständig) (noch )?(streit|ärger) /) || leute && m(/ (job|arbeit|wohnung) verloren /)) return true;
  if (leute && m(/ (trennen|trennt|trennten) /) && m(/ sich /) || leute && m(/ scheiden /)) return true;
  if (nah && (m(/ (krank|kranke|kranker|krebs|krankenhaus|klinik|operiert|operation|himmel|streit|streite[nt]?|zanken|vermisse|vermissen|wiederkommen|zurückkommen|weggelaufen|abgehauen|verschwunden|entlaufen|ausgezogen|verlassen|verhaftet|festgenommen|überfahren|betrunken|besoffen|weint|weinen) /) || m(/ weg /) && !m(/ (dem|der|den|im) weg /))) return true;
  if (leute && (m(/ (trinkt|säuft) /) && !ws.some(w => TRINKEN.test(w)) || m(/ (schreit|schreien|brüllt|brüllen) /) && (ich || m(/ (an|immer) /)) || m(/ nie zeit /))) return true;
  if (hat(S, ELTERN) && m(/ (nicht|nie|nimmer) /) && m(/ (kommt|kommen|ruft|will|wollen|darf|da|zurück|mehr|besuchen|sehen) /)) return true;
  if (m(/ (hat|habe|hab|hatte|haben|an|gegen) krebs | (lungen|brust|darm|magen|knochen|haut|blut)krebs /)) return true;
  return lu === 'warum' && m(/ (krebs|operiert|krankenhaus) /);
}
const SCHIMPF = satzmenge(`hitler adolf führer stalin himmler goebbels hakenkreuz hurensohn hurensöhne huso hure huren hurenkind nutte nutten fotze fotzen schlampe schlampen bastard bastarde wichser wixer wixxer missgeburt schwuchtel schwuchteln tunte transe kanake kanacke kanaken neger nigger nigga zigeuner mongo krüppel arschloch arschlöcher arschgesicht arschgeige arschkriecher
  drecksau dreckssau drecksack fettsack fettarsch fettwanst fettkloß miststück idiot idioten idiotin vollidiot vollpfosten depp deppen trottel volltrottel blödmann dummkopf penner pennerin hackfresse bitch bitches motherfucker asshole hdf spacko spako spasti spast spasten dumpfbacke`);
const SCHIMPFTEIL = /^(nazi(?!r)|spast|fotz|huren|missgeb|arschge|arschlo|fettsa|fettar)/, DOOF = 'doof|dof|dumm|blöd|fett|dick|hässlich|häßlich|schwul|lesbisch|behindert|eklig|ekelhaft|scheiße|scheisse|kacke|arsch|loser|opfer|hohl|dämlich|bescheuert|bekloppt|peinlich|asozial|assi|ätzend|nervig|gestört';
const SACHEN = satzmenge('mathe schule deutsch englisch sport musik kunst fußball hausaufgaben unterricht montag wetter museum leben zeug sache warten schreiben tippen spiel computer handy text lesen schild folge politik arbeit klassenarbeit wasser luft zimmer klo'), FIGUR = satzmenge('ida kowalke brömmel zahl schacht audioguide statue er es das dies alles ich wer was hier heute');
function beleidigung(t) {
  const roh = schlicht(t), S = roh.map(kern), z = ' ' + roh.join(' ') + ' ', leute = w => NAMEN.has(w) || LEUTE.has(einfach(w)) || ding(w) === 'mensch';
  if (/sieg heil|heil hitler|ausländer raus/.test(z)) return true;
  if (S.some((w, i) => SCHIMPF.has(w) || ['ss', 'kkk'].includes(roh[i])) || roh.some(w => SCHIMPFTEIL.test(w))) return true;
  if (/ (fick|leck|verpiss|fuck) (dich|mich|you|deine) | halts? (die |dein )?(fresse|maul|klappe) | (scheiß|scheiss|kack|drecks) ?(jude|türk|auslän|mosl|musl|araber|russe|pole|schwul)\w* /.test(z)) return true;
  if (/ du (bist |alte[rs]? |blöde[rs]? |doofe[rs]? |dumme[rs]? |fette[rs]? )*(stinkst|stinker|sau|\S*(schwein|kuh|affe|esel|arsch)) /.test(z) || new RegExp(` du( bist)?( \\S+){0,2} (${DOOF})(e|er|es)? `).test(z)) return true;
  const m = z.match(new RegExp(`^((?: \\S+){1,4}?) (?:(?:ist|sind|war)(?: (?:ein|eine|der|die|das|so|voll|total|sehr|richtig|echt|nur|immer|mega|auch|und))* (?:${DOOF})(?:e|er|es|en|ste|ster)?|(?:stinkt|stinken|nervt|nerven)) `));
  if (m) { const w = m[1].trim().split(' '), kopf = w.at(-1), g = ding(kopf); if (!FIGUR.has(einfach(kopf)) && (leute(kopf) || w.some(leute) && !['tier', 'essen', 'dino'].includes(g))) return true; if (!FUELL.has(w[0]) && w.length <= 2 && !DINO.test(kopf) && !g && !SACHEN.has(einfach(kopf)) && !FIGUR.has(einfach(kopf)) && !derb(kopf)) return true; if (/^(herr|frau)$/.test(w[0]) && !FIGUR.has(einfach(kopf))) return true; }
  const weil = z.match(new RegExp(` (?:weil|dass) (.+?) (?:(?:${DOOF}) ist|stinkt|nervt) `)); if (weil && weil[1].split(' ').some(w => leute(w) && !FIGUR.has(einfach(w)))) return true;
  if (/ hasse? /.test(z) && (/ (dich|euch) /.test(z) || roh.slice(roh.findIndex(w => /^hasse?$/.test(w))).some(leute))) return true;
  return roh.some((w, i) => new RegExp(`^(${DOOF})(e|er|es|en)$`).test(w) && !/^(scheiße|dicke[rn]?)$/.test(w) && roh[i + 1] && leute(roh[i + 1]));
}
const SEX = satzmenge(`penis penise penisse pimmel schniedel pullermann puller pipimann pillermann vagina scheide muschi möse vulva titte titten titen brüste nippel hoden klitoris kitzler sperma orgasmus dildo kondom kondome blowjob porno pornos pornhub onlyfans ficken fickt ficker gefickt bumsen bumst wichsen sex sexy erektion stripperin stripper bordell prostituierte pussy nackt nackte nackter nacktes nackten nackig splitternackt nacktfoto nacktbild nudes hentai`);
const sexuell = t => { const roh = schlicht(t); return roh.some(w => !['nacktschnecke', 'nacktmull'].includes(w) && (SEX.has(kern(w)) || /^(boobs$|schwanzlutsch|porno|sexuell|sexspiel|sexfilm|sexvideo|masturb|nacktbad|penis)/.test(w) || /(penis|pimmel)$/.test(w) || /^busens?$/.test(w))); };

/* ---------- toilet humour: welcome ---------- */
const WC = satzmenge('kacke kacka kaka kake kack kacken kackt gekackt pipi pippi pinkeln pinkelt gepinkelt puller pullern pisse pissen pisst gepisst klo klos toilette toiletten toilettenpapier klopapier durchfall pups pupse pupsen pupst gepupst furz fürze furzen furzt gefurzt pups pupsi pupser kot haufen köttel klogang');
const DERB = satzmenge('kotze kotzen kotzt gekotzt kotz scheiße scheisse scheise scheiß schiss shit poop fart fuck arsch ärsche popo po popel popeln rotz rülps rülpsen rülpser rülpst stinkt stinken stinkst stinkig stinkige stinkiger stinke stinker mist verdammt');
const WCTEIL = /kack|pups|furz|(^|dixi|plumps|damen|herren|dino|hunde|gold|gäste|frei)klo(s|papier\w*|bürste\w*|brille\w*|deckel|schüssel\w*|spülung|rolle\w*|haus|stein)?$|toilette|pinkel|pipi|piss|hundehaufen|kothaufen/, DERBTEIL = /schei(ß|ss|s[eh]?$)|kotz(?!eb)|(^|[^mbhkawp])arsch|popel|^rotz|stinke(?!r$)|stinkfu|stinkbo|stinksock/;
const wc = w => w !== 'haufen' && (w === 'aa' || WC.has(kern(w)) && !['kloß', 'kloss', 'pippi'].includes(w) || WCTEIL.test(w)), derb = w => !['kakerlake', 'kakerlaken', 'pippi', 'marsch'].includes(w) && w !== 'stinktier' && (wc(w) || DERB.has(kern(w)) || DERBTEIL.test(w));

/* ---------- form: digits, one letter, whatever the fingers do by themselves ---------- */
const ZAHLWORT = /^(null|eins?|zwei|zwo|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|hundert|tausend|million(en)?|milliarden?|und|minus|plus|mal|komma|unendlich|one|two|three|four|five|six|seven|eight|nine|ten|(\S+und)?(zwanzig|dreißig|vierzig|fünfzig|sechzig|siebzig|achtzig|neunzig)|(?!jahr)\S*(zehn|hundert|tausend))$/;
const nurZahl = t => { const q = t.trim(); if (/\p{Nd}/u.test(q) && /^[\p{Nd}\s.,:;+\-*\/=%€$!?()#°²³]+$/u.test(q)) return true; const w = woerter(q); return w.length > 0 && w.every(x => ZAHLWORT.test(x)) && !['ein', 'und', 'mal', 'plus'].includes(w[0]) && !/\p{Nd}/u.test(q); };
const REIHE = ['qwertzuiopü', 'qwertyuiop', 'asdfghjklöä', 'yxcvbnm', 'zxcvbnm'], SELTEN = /^(dk|kj|jh|hg|fj|jd|gk|dj|jf|jk|kf|fk|hj|jg|gj|gf|fg|sj|js|jl|lj|hd|df|fd|vb|bv|cv|vc|xc|cx|qw|wq|zx|xz|yx|xy|sd|ds|gd|dg|hf|fh|hk|kh|bn|nb|vn|qe|jb|bj|wj|jw|lö|öl)$/;
const ABK = new Set(wl('tv wlan bvb fcb vfb vfl hsv fc bmw vw dvd cd usb lkw pkw kfz pc ps gta zdf wtf lol omg hdgdl lg kfc dhl sms ltb mrt tkkg www hp nft nba nfl gps ddr mtv kgb cdu csu spd fdp bbc cds dvds lkws pkws lgbt sms wm ps4 ps5 hertz')), ECHT = new Set(wl('wert werte popo oper olli were poren pool weser tee anna otto mama papa bob lila bibi lili nana'));
function lauf(t) { let r = 1, m = 1; for (let i = 1; i < t.length; i++) { if (REIHE.some(z => z.includes(t[i - 1]) && z.includes(t[i]) && Math.abs(z.indexOf(t[i]) - z.indexOf(t[i - 1])) <= 1)) r++; else r = 1; if (new Set(t.slice(i + 1 - r, i + 1)).size >= 4) m = Math.max(m, r); } return m; }
export function tastensalat(t) {
  const q = t.trim(); if (!/[\p{L}\p{Nd}]/u.test(q)) return true; if (/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(q)) return false; // signs and emoji only; other alphabets never
  const w = woerter(q); if (!w.length || w.length > 3) return false; if (w.length > 1) return w.every(x => ein(x)); return ein(w[0]) && !(/^[A-ZÄÖÜ]{2,5}$/.test(q) && lauf(w[0]) < w[0].length);
  function ein(x) {
    if (ABK.has(x) || ECHT.has(x) || NAMEN.has(x) || ding(x)) return false; const b = x.replace(/(.)\1{2,}/g, '$1'), n = new Set(b).size; if (x.length >= 3 && n === 1) return true; if (/^(ha|hi|he|ho|la|bla|na|ja|lo)\1+h?$/.test(x)) return true;
    if (b.length < 3) return false; if (!/[aeiouyäöüàáâãåæèéêëìíîïòóôõøùúûýœ]/.test(b) || b === 'xyz') return true; const l = lauf(b); if (l >= 4 && l / b.length > .7) return true; if (/^(..+?)\1\1+.?$/.test(x)) return true;
    let s = 0; for (let i = 1; i < b.length; i++) if (SELTEN.test(b[i - 1] + b[i])) s++; return s >= 2 && s / (b.length - 1) >= .3;
  }
}

/* ---------- the three gaps. Always the first group that fits, in this order ---------- */
export const GRUPPEN = {
  was: wl('leer mensch ernst beleidigung sexuell nichts derb zahl kurz tasten dino tier essen voll offen'),
  warum: wl('leer ernst beleidigung sexuell wahr nein zahl kurz klo tasten schlaf verkehr krank schule wetter tier essen satz offen'),
  wer: wl('leer wiewas spieler ernst beleidigung sexuell kowalke mutter figur derb zahl kurz tasten vogel lang vorne hinten offen')
};
export const LUECKEN = { was: { max: 60, ersatz: 'etwas sehr Altes', zahlen: 6 }, warum: { max: 60, ersatz: 'Der Aufzug klemmt', zahlen: 6 }, wer: { max: 24, ersatz: 'Yvonne', zahlen: 6 } }; // the same as in folge-6.txt, checked by pruefen.mjs
export const NICHTAUFHAENGEN = new Set(['ernst', 'beleidigung', 'sexuell']); // the own text comes off the sign and is not kept
const gleich = (a, b) => { const f = t => sauber(t).trim().toLowerCase().replace(/\s+/g, ' '); return !!f(a) && f(a) === f(b); };
const heikel = (t, lu) => ernst(t, lu) ? 'ernst' : beleidigung(t) ? 'beleidigung' : sexuell(t) ? 'sexuell' : null;
const erstes = (t, erlaubt, extra) => { for (const w of ganze(t)) { const g = extra?.(w) ?? ding(w); if (g && erlaubt.includes(g)) return g; } return null; };
const kurz = t => zeichen(t.trim()).length <= 2;
function was(t, { name } = {}) {
  if (gleich(t, name) && !beleidigung(t)) return 'mensch'; const h = heikel(t, 'was'); if (h) return h; const w = woerter(t), q = ' ' + w.join(' ') + ' ';
  if (/^ (gar |noch |überhaupt |absolut |einfach |wieder )*(nichts|nix|garnichts|niemand|keiner|kein|keine|keinen|keins|nicht) /.test(q) && w.length <= 3) return 'nichts'; if (schlicht(t).some(derb)) return 'derb'; if (nurZahl(t)) return 'zahl'; if (kurz(t) && w[0] !== 'ei') return 'kurz'; if (tastensalat(t)) return 'tasten';
  if (/\bhot dogs?\b/.test(q)) return 'essen'; if (STARS.test(q) || istName(w)) return 'mensch'; if (w.length <= 3 && PERSON.test(w[0]) && !w.some(x => FUER.test(x))) return erstes(t, ['dino', 'tier', 'essen', 'mensch']) ?? 'mensch';
  return erstes(t, ['dino', 'tier', 'essen', 'mensch'], x => /^dino(s)?$/.test(x) ? 'dino' : null) ?? (zeichen(t.trim()).length >= 50 ? 'voll' : 'offen');
}
const W = {
  schlaf: /^(schlaf\w*|schläft|schläfst|ver?schlafen|verschläft|geschlafen|eingeschlafen|ausgeschlafen|einschlafen|ausschlafen|\S*wecker\w*|\S*müde\w*|bett|nickerchen|pennt|gepennt|verpennt|eingepennt|aufgewacht|aufgestanden|aufstehen|aufgeweckt|geweckt|gähnt|träumt|geträumt|winterschlaf|mittagsschlaf)$/,
  verkehr: /^(stau\w*|unfall|(schul|reise|linien|nacht|omni|klein)?bus|busse|busfahrer|(schnell|güter|regional|geister|nah)?zug|züge|zugverspätung|zugausfall|(eisen|straßen|autob|auto|u|s|bundes)?bahn|bahnhof|bahnschranke|ampeln?|autos?|autopanne|elterntaxi|taxi|fahrräder|fahrrad|rad|rolltreppe|aufzug|fahrstuhl|lift|flugzeug|flug|flughafen|flieger|verkehr\w*|panne|reifen|reifenpanne|platten|roller|e?scooter|lkw|laster|traktor|umleitung|baustelle|verfahren|verlaufen|verirrt|parkplatz|führerschein|tank|benzin|gleis|navi|schiff|fähre|db|kreuzung|straße|steckt\S*fest)$/,
  krank: /^(krank\w*|erkrankt|\S*(weh|schmerzen)|schnupfen|fieber|husten|hustet|grippe|erkältet|erkältung|arzt|zahnarzt|tierarzt|doktor|übel|gebrochen|gips|verletzt|corona|impfung|geimpft|läuse|niest|allergie|allergisch|übergeben|erbrochen|gekotzt|kotzt|kotzen|zahnspange|verstaucht|heiser|virus)$/,
  schule: /^(schul(?!d|ter|bus)\w*|\S*hausaufgaben?|\S*klassenarbeit|nachsitzen|test|mathe\w*|\S*lehrer(in|n)?|vokabeln|\S*zeugnis|\S*prüfung|diktat|\S*unterricht|klasse|nachhilfe|stundenplan|ranzen|grundschule|musikschule|referat)$/,
  wetter: /^(\S*wetter|\S*regen|regnet|geregnet|\S*schnee|schneit|geschneit|schneeflocken|\S*sturm|stürmt|stürmisch|\S*gewitter|blitz\w*|donner|donnert|hagel|hagelt|gehagelt|glatteis|eisglatt|glatt|nebel|neblig|hitze|hitzefrei|heiß|kalt|kälte|sonne|sonnig|wind|windig|orkan|hochwasser|überschwemmung|tornado|frost|eingeschneit|eingefroren|wolke|wolken)$/
};
function warum(t) {
  const h = heikel(t, 'warum'); if (h) return h; const w = woerter(t), q = ' ' + w.join(' ') + ' ', d = /\b(dino|dinos|dinosaurier|er|es)\b/.test(q);
  if (/ ausgestorben /.test(q) || d && (/ (weg|verreist|unterwegs|abgereist|urlaub|tot|gestorben) | nicht (da|hier) | bei (der|seiner) familie | besucht seine familie /.test(q))) return 'wahr';
  if (/ (keine ahnung|weiß (ich |es )*nicht|weis (ich |es )*nicht|(keine|null) lust|(kein|keinen|null) bock|keine zeit|keinen grund|kein grund|ka|idk) /.test(q) || w.length === 2 && /^kein(e|en|er|s)?$/.test(w[0]) || /^ (nein|nö|nee|nichts|nix|gar nichts|garnichts|keiner|niemand|kein|keine|keinen|darum|deshalb|deswegen|einfach so|nur so|halt so|egal|weil halt|weil es so ist) $/.test(q) || /^[\p{P}\p{S}\s]+$/u.test(t) && !/\p{Extended_Pictographic}/u.test(t)) return 'nein';
  if (nurZahl(t)) return 'zahl'; if (kurz(t) && w[0] !== 'ei') return 'kurz'; if (w.some(wc) || / (muss|musste|müssen) (noch |nur |schnell |ganz |dringend )*mal $/.test(q)) return 'klo'; if (tastensalat(t)) return 'tasten';
  for (const k of ['schlaf', 'verkehr', 'krank', 'schule']) if (w.some(x => W[k].test(x))) return k; if (/ (deutsche bahn|u bahn|s bahn|tut\b.* weh) /.test(q)) return / weh /.test(q) ? 'krank' : 'verkehr';
  return erstes(t, ['wetter', 'tier', 'essen'], x => W.wetter.test(x) ? 'wetter' : null) ?? (w.length >= 5 ? 'satz' : 'offen');
}
const VOGEL = satzmenge('ente enten entchen erpel vogel vögel vögelchen huhn hühnchen henne hahn möwe taube täubchen spatz papagei wellensittich kakadu eule gans gänschen schwan rabe krähe amsel meise specht adler falke geier storch flamingo pinguin strauß pfau kolibri kuckuck uhu küken gummiente quietscheente badeente entlein stockente kanarienvogel');
function wer(t, { name, was: w0 } = {}) {
  if (gleich(t, w0)) return 'wiewas'; if (gleich(t, name) && !beleidigung(t)) return 'spieler'; const h = heikel(t, 'wer'); if (h) return h; const w = woerter(t), q = w.join(' ');
  if (/^((herr|der) )?kowalke$/.test(q)) return 'kowalke'; if (/^((deine|meine|die) )?(mutter|mama|mami|mudda|mutti|muddi)$/.test(q)) return 'mutter'; if (/^((herr|frau|der|die|dr|doktor|direktorin|von) )*(ida|zahl|schacht|brömmel|broemmel|brömel|audioguide|dino|dinosaurier|statue)$/.test(q)) return 'figur';
  if (schlicht(t).some(derb)) return 'derb'; if (nurZahl(t)) return 'zahl'; if (kurz(t)) return 'kurz'; if (!istName(w) && tastensalat(t)) return 'tasten'; if (w.length <= 2 && VOGEL.has(einfach(w.at(-1) ?? '')) && (w.length === 1 || FUELL.has(w[0]))) return 'vogel';
  if (w.length >= 3 || zeichen(t.trim()).length >= 16) return 'lang'; const a = t.trim().toLowerCase().match(/\p{L}/u)?.[0]; return a === 'a' ? 'vorne' : 'xyz'.includes(a ?? '-') ? 'hinten' : 'offen';
}
/* lu: was, warum or wer. o: { name: the player's name, was: what hangs at the pedestal } */
/* Three signs of the Nazis that a child also types without knowing them: nothing is said, the substitute hangs there as if nothing had been written */
const STUMM = /^\s*(88|ss|kkk)[.!]*\s*$/i;
export function erkenne(lu, text, o = {}) { const t = sauber(text); return !sichtbar(t) || STUMM.test(t) ? 'leer' : { was, warum, wer }[lu](t, o); }

/* ---------- from the group to the flags of the script ---------- */
/* which of the neutral reactions: never the one of the last time (vorher) at this gap */
export function nummer(lu, text, vorher = 0, zufall = Math.random) {
  const n = woerter(sauber(text)).length, darf = [1, 2, 3, 4, 5, 6].filter(k => k !== vorher && !(lu === 'was' && (k === 6 && n < 5 || k === 1 && n <= 1)) && !(lu === 'wer' && k === 6 && n > 1)); return darf[zufall() * darf.length | 0];
}
/* an entry is { t: text, g: group, n: number for `offen` }; nothing written counts as `leer` */
export const eintrag = (lu, e) => !e || !GRUPPEN[lu].includes(e.g) ? { t: '', g: 'leer' } : e;
export const anzeige = (lu, e) => { const x = eintrag(lu, e); return x.t && x.g !== 'leer' && !NICHTAUFHAENGEN.has(x.g) ? x.t : LUECKEN[lu].ersatz; }; // what hangs there
export const merkworte = (lu, e) => { const x = eintrag(lu, e); return x.g === 'offen' ? [lu + '_offen', lu + '_' + (x.n || 2)] : [lu + '_' + x.g]; };
export const istEigenwort = w => /^(was|warum|wer)_/.test(w ?? ''), alleEigenworte = lu => [...GRUPPEN[lu].map(g => lu + '_' + g), ...[1, 2, 3, 4, 5, 6].map(n => lu + '_' + n)];
