/* The move from github.io to tippdichraus.de. A classic script in the head of every page: it runs before any module reads the progress.
   Old address: goes to the new one and hands over what is stored here, behind the # (that part never reaches a server). Nothing is deleted here.
   New address: takes it over once. A player who exists already is never overwritten, the one from the old address stands beside him. */
(function () {
  'use strict';
  var ALT = 'sxxs.github.io', NEU = 'https://tippdichraus.de/', KEY = 'ausreden:v1', DA = 'ausreden:umzug', DAZU = ['ausreden:musik', 'ausreden:pegel', 'ausreden:stumm', 'ausreden:bild'], VOR = '#umzug=';
  var lies = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var objekt = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); };
  var parse = function (t) { try { var x = JSON.parse(t); return objekt(x) ? x : null; } catch (e) { return null; } };
  if (location.hostname === ALT) {
    var paket = {}, stand = parse(lies(KEY)); if (stand && objekt(stand.profile) && Object.keys(stand.profile).length) { paket[KEY] = stand; DAZU.forEach(function (k) { var v = lies(k); if (v !== null) paket[k] = v; }); }
    var seite = /([a-z]+\.html)$/.exec(location.pathname); location.replace(NEU + (seite && seite[1] !== 'index.html' ? seite[1] : '') + location.search + (paket[KEY] ? VOR + encodeURIComponent(JSON.stringify(paket)) : '')); return;
  }
  if (location.hash.indexOf(VOR) !== 0) return;
  var text = location.hash.slice(VOR.length); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
  if (lies(DA)) return; // once only: names deleted since then must not come back
  try { // anybody can write such a link: only plain names, no markup in any text; speicher.js repairs the rest
    var p = JSON.parse(decodeURIComponent(text), function (k, v) { if (typeof v === 'string') return v.replace(/</g, '‹'); if (objekt(v)) Object.keys(v).forEach(function (n) { if (/</.test(n) || n === '__proto__') delete v[n]; }); return v; }), alt = objekt(p) && p[KEY]; if (!objekt(alt) || !objekt(alt.profile)) return;
    var roh = lies(KEY), hier = parse(roh); if (roh !== null && !(hier && objekt(hier.profile))) { localStorage.setItem(KEY + ':defekt', roh); hier = null; } // damaged: put aside as in speicher.js
    hier = hier || { wer: null, profile: {} }; var neu = {}, zahl = 0;
    Object.keys(alt.profile).slice(0, 40).forEach(function (n) {
      if (!objekt(alt.profile[n]) || !/^[\p{L}\p{M}0-9 \-]{1,14}$/u.test(n)) return; var m = n; for (var i = 2; Object.prototype.hasOwnProperty.call(hier.profile, m); i++) m = n.slice(0, 9) + ' ' + i;
      hier.profile[m] = alt.profile[n]; neu[n] = m; zahl++;
    });
    if (!zahl) return; if (!hier.wer && neu[alt.wer]) hier.wer = neu[alt.wer];
    localStorage.setItem(KEY, JSON.stringify(hier)); localStorage.setItem(DA, '1'); DAZU.forEach(function (k) { if (typeof p[k] === 'string' && lies(k) === null) localStorage.setItem(k, p[k]); });
  } catch (e) { }
})();
