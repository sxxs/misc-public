// One piece in four loops of the same length, started together and mixed by what happens: the bed is always there, the count sings when she has hands,
// the ghost answers the nearer he is, and in the great hall and on the way home everybody plays. Files: musik/, rendered by werkzeug/.
export function createMusic(base = './musik/') {
  const NAMES = ['bett', 'graf', 'geist', 'voll'], SHOTS = ['beute', 'sieg', 'erwischt'], buf = {}, G = {}; let C = null, bus = null, pan = null, dry = null, ready = false, asked = false;
  return {
    get ready() { return ready; },
    async load(ctx, out) {
      if (asked || !ctx) return; asked = true; C = ctx; dry = out; try { const info = await (await fetch(base + 'dauer.json')).json(); await Promise.all([...NAMES, ...SHOTS].map(async n => { const r = await fetch(base + n + '.mp3'); if (!r.ok) throw new Error(n); const a = await r.arrayBuffer(); buf[n] = await new Promise((ok, no) => C.decodeAudioData(a, ok, no)); }));
        bus = C.createGain(); bus.gain.value = 1; bus.connect(out); if (C.createStereoPanner) { pan = C.createStereoPanner(); pan.connect(bus); } const t = C.currentTime + .08;
        for (const n of NAMES) { const s = C.createBufferSource(), g = G[n] = C.createGain(); g.gain.value = 0; s.buffer = buf[n]; s.loop = true; s.loopStart = info.start; s.loopEnd = info.start + info.loop; s.connect(g); g.connect(n === 'geist' && pan ? pan : bus); s.start(t, info.start); } ready = true; } catch { /* no music: the whistle of sound.js goes on */ } },
    /** All 0..1; x: where the ghost is, -1 left .. 1 right */
    mix({ graf = 0, geist = 0, voll = 0, x = 0, low = 1 }) { if (!ready) return; const t = C.currentTime, set = (n, v, k) => G[n].gain.setTargetAtTime(v, t, k); set('bett', low, .3); set('graf', graf, graf ? .12 : .7); set('geist', geist, .35); set('voll', voll, voll ? .25 : 1.1); pan?.pan.setTargetAtTime(Math.max(-1, Math.min(1, x)) * .7, t, .2); },
    /** A short piece over it; the loops step back meanwhile. */
    shot(n) { if (!ready) return false; const s = C.createBufferSource(), t = C.currentTime, d = buf[n].duration; s.buffer = buf[n]; s.connect(dry); s.start(); bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(.12, t, .04); bus.gain.setTargetAtTime(1, t + d * .8, .4); return true; } };
}
