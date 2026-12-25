/* The move from github.io to dielaufkatze.de. A classic script in the head: it runs before the game reads its save.
   Old address: goes to the new one and hands over what is stored here, behind the # (that part never reaches a server). Nothing is deleted here.
   New address: unpacks it into window.UMZUG; js/shell/save.js (adopt) cleans it and adds it to what is there, once.
   LIVE = false stops the forwarding, before the move and should the new address ever be down for long. */
(function () {
  'use strict';
  var LIVE = false, ALT = 'sxxs.github.io', NEU = 'https://dielaufkatze.de/', KEY = 'jumpcat:v2', VOR = '#umzug=', LINK = /^#heute=/;
  var h = location.hash;
  if (location.hostname === ALT) {
    if (!LIVE) return;
    var save = null; try { save = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
    var seite = /(impressum|datenschutz)\.html$/.exec(location.pathname), link = LINK.test(h) ? h : '';
    location.replace(NEU + (seite ? seite[0] : '') + location.search + (save && !seite ? VOR + encodeURIComponent(JSON.stringify({ save: save, h: link })) : link));
    return;
  }
  if (h.indexOf(VOR) !== 0) return;
  var p = null; try { p = JSON.parse(decodeURIComponent(h.slice(VOR.length))); } catch (e) { }
  var weiter = p && typeof p.h === 'string' && LINK.test(p.h) ? p.h : '';
  try { history.replaceState(null, '', location.pathname + location.search + weiter); } catch (e) { }
  if (p && p.save && typeof p.save === 'object') window.UMZUG = p.save;
})();
