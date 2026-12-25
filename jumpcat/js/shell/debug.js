// URL parameters, window.spiel and the small overlay.
export function readParams(search) {
  const q = new URLSearchParams(search);
  const num = (k) => (q.has(k) && q.get(k) !== '' && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : null);
  const p = {
    debug: q.has('debug'), sky: q.get('sky') === '1', lane: q.get('lane') === 'top' ? 'top' : 'bottom', mute: q.has('mute'), low: q.has('low'),
    seed: num('seed'), door: num('door'), lives: num('lives'), hour: num('hour'), bot: num('bot'),
    mode: ['stube', 'strasse'].includes(q.get('mode')) ? q.get('mode') : null,
    weather: q.get('weather'), challenge: q.get('challenge'), boss: q.get('boss'), date: q.get('date'),
  };
  // Any of these skips title and story and never writes save data.
  p.direct = p.sky || ['seed', 'door', 'weather', 'challenge', 'boss', 'bot'].some((k) => q.has(k));
  return p;
}

export function dateFor(params) {
  const d = params.date ? new Date(`${params.date}T12:00:00`) : new Date();
  if (Number.isNaN(d.getTime())) return new Date();
  if (params.hour !== null) d.setHours(params.hour);
  return d;
}

export function createOverlay() {
  const box = document.createElement('div');
  box.className = 'debug';
  document.body.append(box);
  let frames = 0, last = performance.now(), fps = 0;
  return {
    frame(now, info) {
      frames++;
      if (now - last < 500) return;
      fps = Math.round((frames * 1000) / (now - last));
      frames = 0; last = now;
      box.textContent = `${fps} fps · ${info.ms} ms · ${info.voices} v · Tür ${info.door} · seed ${info.seed}`;
    },
  };
}
