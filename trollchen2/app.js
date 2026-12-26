/* What differs when the game runs inside the iOS app (Capacitor). A classic script in the head, after umzug.js. In a browser it changes nothing.
   Saves: localStorage stays the copy the game works with. In the app every write also goes to the native store (plugin Preferences), because iOS
   may empty localStorage. If the mark ZEICHEN is missing at the start, localStorage is new or was emptied: fetch everything, then load again.
   Links: inside the app the own address means nothing to others, so shared links always lead to the website.
   Files: an app cannot download, it opens the share sheet. The same goes for the game on the home screen of an iPhone. */
(function () {
  'use strict';
  var NETZ = 'https://hierkeinpony.de/', ZEICHEN = 'trollchen2_nativ', OHNE = 'trollchen2_ohne', UNSER = /^trollchen2_/, cap = window.Capacitor;
  var nativ = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  var kann = nativ && typeof cap.nativePromise === 'function' && (cap.PluginHeaders || []).some(function (h) { return h.name === 'Preferences'; });
  var ruf = function (m, o) { return cap.nativePromise('Preferences', m, o || {}); }, spiegeln = false;
  var hoch = function (m, o) { if (spiegeln) try { ruf(m, o).catch(function () { }); } catch (e) { } };
  var App = window.TApp = {
    nativ: nativ, wartet: false,
    adresse: function () { return nativ ? NETZ : location.origin + location.pathname; },
    // throws like localStorage when the store is full; the native copy is written all the same
    set: function (k, v) { hoch('set', { key: k, value: v }); localStorage.setItem(k, v); },
    del: function (k) { hoch('remove', { key: k }); localStorage.removeItem(k); },
    // hands a file to the player: 'geteilt', 'gespeichert', 'kopiert', 'abbruch' or 'nicht'
    datei: async function (name, blob) {
      if (nativ || navigator.standalone === true) {
        var f = new File([blob], name, { type: blob.type });
        if (navigator.canShare && navigator.canShare({ files: [f] })) try { await navigator.share({ files: [f] }); return 'geteilt'; } catch (e) { if (e.name === 'AbortError') return 'abbruch'; }
        if (nativ) { if (/json/.test(blob.type)) try { await navigator.clipboard.writeText(await blob.text()); return 'kopiert'; } catch (e) { } return 'nicht'; }
      }
      var a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); return 'gespeichert';
    }
  };
  if (!kann) return;
  var da = false, ohne = null; try { da = !!localStorage.getItem(ZEICHEN); ohne = sessionStorage.getItem(OHNE); } catch (e) { return; }
  if (da) {                                          // the normal start: here is the newest state, the native copy gets whatever it missed
    spiegeln = true; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (UNSER.test(k) && k !== ZEICHEN) hoch('set', { key: k, value: localStorage.getItem(k) }); } return;
  }
  if (ohne) return;                                  // the native store did not answer: play on, but never overwrite what may be in there
  App.wartet = window.UMZIEHEN = true;               // main.js and editor.js stand still until the page loads again
  var frist = function (p) { return Promise.race([p, new Promise(function (r, nein) { setTimeout(function () { nein(Error('zu langsam')); }, 4000); })]); };
  (async function () {
    try {
      var keys = (await frist(ruf('keys'))).keys.filter(function (k) { return UNSER.test(k); });
      var werte = await frist(Promise.all(keys.map(function (k) { return ruf('get', { key: k }); })));
      keys.forEach(function (k, i) { if (werte[i] && typeof werte[i].value === 'string') localStorage.setItem(k, werte[i].value); });
      localStorage.setItem(ZEICHEN, '1');            // last, so a break in between starts over
    } catch (e) { try { sessionStorage.setItem(OHNE, '1'); } catch (x) { return; } }
    location.reload();
  })();
})();
