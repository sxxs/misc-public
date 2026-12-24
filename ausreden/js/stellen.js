// Places worth rehearsing. No DOM, also checked by werkzeug/pruefen.mjs.
/* [title, what to look for, scene, first line, last line, { merk, nimm: answers to pick, fehler: typos }] */
export const STELLEN = [
  ['Der Audioguide fährt herein', 'Kein Aufblitzen am Ziel', 'nase', /^@auf AUDIOGUIDE/, /ist doch kaputt/],
  ['„Zweitausend Jahre“', 'Aussprache der Direktorin', 'buero', /Krank\? Was hat sie/, /Sie hat Rücken/],
  ['Als Mantel in der Garderobe', 'Brömmels strenge Stimme', 'garderobe', /Hallo\? Ist hier/, /wem gehören Sie/],
  ['Ins Schwitzen kommen', 'Viele Tippfehler, dann die Ente', 'garderobe', /Hallo\? Ist hier/, /Hier hängen nur/, { fehler: true }],
  ['Das Wort „nicht“', 'Pausen und Betonung bei Kowalke', 'keller', /Merkst du was/, /Merkst du was/],
  ['Tusch und Tränen', 'Kowalke wartet den Tusch ab', 'keller', /Und wer macht das weg/, /Mir kommen die Tränen/],
  ['Alarm!', 'Kurzer Kratzer, dann Museumsalarm mit rotem Licht', 'keller', /Hier, der Schlüssel/, /die Treppe/],
  ['Der Aufzug klemmt', 'Geheimer Weg', 'aufzug', /Sie haben den Aufzug/, /Das speichere ich/],
  ['Die große Lüge', 'Zwei Zeilen Text, nichts darf verschwinden', 'luege', /Erklären Sie das/, /befördere Sie/],
  ['Die Wahrheit', 'Das andere Ende', 'luege', /Erklären Sie das/, /befördere Sie/, { nimm: /Ich war es/ }],
  ['Der Dino zwinkert, die echte Statue kommt', 'Niesen, Lippen der Statue, letzter Satz', 'luege', /immer noch in der Hand/, /^@schwarz/]
];
const text = z => z.art === 'regie' ? `@${z.b} ${z.rest}` : z.art === 'wahl' ? z.liste.map(l => l.text).join(' / ') : z.text;
/* cuts one place out of the script; throws if the script has changed so that it cannot be found */
export function ausschnitt(szenen, [titel, , id, von, bis]) {
  const s = szenen.find(x => x.id === id), a = s?.zeilen.findIndex(z => von.test(text(z))) ?? -1, e = a < 0 ? -1 : s.zeilen.findIndex((z, i) => i >= a && bis.test(text(z)));
  if (a < 1 || e < 0) throw Error(`Probe „${titel}“: Stelle nicht gefunden`); return { szene: { ...s, zeilen: s.zeilen.slice(0, e + 1) }, zeile: a };
}
