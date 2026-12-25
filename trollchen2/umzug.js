/* The move from github.io to hierkeinpony.de. A classic script in the head: it runs before the game reads its saves.
   Old address: goes to the new one and hands over what is stored here, behind the # (that part never reaches a server). Nothing is deleted here.
   New address: unpacks it into window.UMZUG; main.js checks it like a save from a file, asks if somebody plays here already, and takes it over once.
   LIVE = false stops the forwarding, should the new address ever be down for long. */
(function () {
  'use strict';
  var LIVE = true, ALT = 'sxxs.github.io', NEU = 'https://hierkeinpony.de/', VOR = '#umzug=', LINK = /^#(l=|s=|turm)/;
  var lies = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  var pack = function (o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var h = location.hash;
  if (location.hostname === ALT) {
    if (!LIVE) return; window.UMZIEHEN = true;
    var l = lies('trollchen2_leute'); if (!l || !Array.isArray(l.list) || !l.list[l.cur]) l = { cur: 0, list: [{ n: '', k: 'trollchen2_v1' }] };
    var p = { cur: 0, leute: [], opfer: lies('trollchen2_opfer') || {}, h: LINK.test(h) ? h : '' };
    l.list.forEach(function (q, i) { var s = q && lies(q.k); if (!s) return; if (i === l.cur) p.cur = p.leute.length; p.leute.push({ n: q.n, save: s }); });
    var t = pack(p);
    if (t.length > 4e5) { p.leute.forEach(function (q) { for (var i in q.save.done || {}) if (q.save.done[i]) { delete q.save.done[i].g; delete q.save.done[i].h; } }); t = pack(p); }   // too long for an address: leave the ghosts behind
    var seite = /(impressum|datenschutz)\.html$/.exec(location.pathname);
    location.replace(NEU + (seite ? seite[0] : '') + location.search + (p.leute.length ? VOR + t : p.h)); return;
  }
  if (h.indexOf(VOR) !== 0) return;
  var a = null; try { a = JSON.parse(decodeURIComponent(escape(atob(h.slice(VOR.length).replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { }
  var link = a && typeof a.h === 'string' && LINK.test(a.h) ? a.h : ''; try { history.replaceState(null, '', location.pathname + location.search + link); } catch (e) { }
  if (a && Array.isArray(a.leute)) window.UMZUG = a;
})();
