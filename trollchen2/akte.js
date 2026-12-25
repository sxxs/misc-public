// Trollchen 2 - the accident file. Horst writes down what really happened; every number is counted, none is invented.
(function (root) {
'use strict';
const n = v => Math.round(v).toLocaleString('de-DE'), mal = v => v === 1 ? 'einmal' : n(v) + '-mal';
const WAS = { spike: 'Stachel', saw: 'Säge', fall: 'Loch', crush: 'von oben', guard: 'Wache', puppe: 'Pappe' };
const blank = () => ({ c: {}, l: {}, o: {}, j: 0, m: 0, z: 0, k: 0, f: 0 });      // causes, falls per stage, spots, jumps, pixels walked, ticks standing, slammed doors (fleeing), first tries
const add = (o, k, v = 1) => { o[k] = (o[k] || 0) + v; };
const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || ['', 0];
function fell(a, cause, idx, x, y, under) {
  add(a.c, cause); if (idx == null) return; add(a.l, idx); const k = idx + (under ? 'u' : '') + ':' + (x / 40 | 0) + ':' + (y / 40 | 0); add(a.o, k);
  const e = Object.entries(a.o); if (e.length > 160) a.o = Object.fromEntries(e.sort((p, q) => q[1] - p[1]).slice(0, 120).concat(a.o[k] === 1 ? [[k, 1]] : []));
}
function ran(a, s, still) { a.j += s.jumps; a.m += s.way || 0; a.z += still || 0; }
// entries: [label, remark] or null. d: { a: file, save, name(idx), stages, dives, socks, duel }
const EIN = [
  d => d.a.c.spike > 2 && ['Stachel: ' + mal(d.a.c.spike), 'Der Stachel hat sich nie bewegt. Nur einmal, nach oben.'],
  d => d.a.c.fall > 2 && ['In ein Loch: ' + mal(d.a.c.fall), 'Das Loch war jedes Mal leer. Vorher.'],
  d => d.a.c.saw > 1 && ['Säge: ' + mal(d.a.c.saw), 'Die Säge möchte dazu nichts sagen.'],
  d => d.a.c.crush > 1 && ['Von oben getroffen: ' + mal(d.a.c.crush), 'Helm wurde empfohlen. Helm wurde ausgelacht.'],
  d => d.a.c.guard > 0 && ['Von mir erwischt: ' + mal(d.a.c.guard), 'Gute Arbeit, Horst. Danke, Horst.'],
  d => { const [k, v] = top(d.a.l); return v > 4 && ['Unfallschwerpunkt: ' + d.name(k), mal(v) + ' hingefallen. Ich habe dort einen Stuhl aufgestellt. Für mich.']; },
  d => { const [k, v] = top(d.a.o); return v > 3 && ['Dieselbe Stelle, ' + mal(v), 'In „' + d.name(parseInt(k, 10)) + '“' + (/u/.test(k) ? ', ganz unten' : '') + '. Ich vermute Absicht.']; },
  d => d.a.j > 60 && ['Gesprungen: ' + mal(d.a.j), 'Höhe zusammen: ' + n(d.a.j * 1.9) + ' Meter. Gelandet: unten.'],
  d => d.a.m > 9e3 && ['Gelaufen: ' + n(d.a.m / 40) + ' Meter', d.a.m / 40 > 2000 ? 'Zu Fuß wärst du jetzt woanders.' : 'Der Kühlschrank wäre näher gewesen.'],
  d => d.a.z > 120 * 90 && ['Herumgestanden: ' + (d.a.z > 120 * 7200 ? n(d.a.z / 432000) + ' Stunden' : n(d.a.z / 7200) + ' Minuten'), 'Ich stehe auch viel. Ich werde dafür bezahlt.'].map((t, i) => i ? t : t.replace(': 1 Minuten', ': 1 Minute').replace(': 1 Stunden', ': 1 Stunde')),
  d => d.a.f > 0 && ['Beim ersten Versuch geschafft: ' + n(d.a.f) + (d.a.f === 1 ? ' Level' : ' Level'), 'Wird überprüft.'],
  d => d.a.k > 2 && ['Türen, die weggelaufen sind: ' + n(d.a.k), 'Es liegt nicht an der Tür.'],
  d => d.dives > 0 && ['Ins Untergeschoss gefallen: ' + mal(d.dives), 'Kein Aufzug vorhanden. Beschwerden bitte an das Klo.'],
  d => d.socks > 0 && ['Sockenpaare gefunden: ' + n(d.socks), 'Es sind meine. Ich warte.'],
  d => d.skips > 0 && ['Level übersprungen: ' + n(d.skips), 'Ich habe nichts gesehen. Steht jetzt trotzdem hier.'],
  d => d.duel > 0 && ['Kekse aus meiner Dose: ' + n(d.duel), 'Ich habe sie gezählt. Zweimal.'],
  d => d.save.own.length > 0 && ['Selbst gebaute Fallen: ' + n(d.save.own.length) + ' Level', 'Der Verdächtige baut jetzt auch noch.'],
  d => d.old > 0 && ['Ohne Aktenzeichen: ' + n(d.old) + (d.old === 1 ? ' Sturz' : ' Stürze'), 'Da war ich noch nicht eingestellt.'],
];
const seite = d => EIN.map((f, i) => { const r = f(d); return r ? [i, r[0], r[1]] : null; }).filter(Boolean);
const api = { blank, fell, ran, seite, WAS, top };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TAkte = api;
})(typeof self !== 'undefined' ? self : this);
