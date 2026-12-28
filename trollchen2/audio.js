// Trollchen 2 - music, sound effects and the commentator. Everything except the voice clips is synthesised.
(function () {
'use strict';
const _ = null;
// Main theme: the playground "nyah-nyah" in minor. [step (16ths), midi, length]
const THEME = [[0,76,3],[4,72,3],[8,77,2],[10,76,2],[12,72,3],[16,69,2],[18,72,2],[20,76,2],[22,81,6],[30,76,2],
  [32,77,3],[36,74,3],[40,79,2],[42,77,2],[44,74,3],[48,74,2],[50,76,2],[52,80,2],[54,83,6],[60,80,2],[62,77,2],
  [64,76,3],[68,72,3],[72,77,2],[74,76,2],[76,72,2],[78,81,2],[80,84,3],[84,81,3],[88,86,2],[90,84,2],[92,81,3],
  [96,82,2],[98,77,2],[100,74,2],[102,70,2],[104,68,2],[106,71,2],[108,74,2],[110,76,2],[112,81,3],[115,76,3],[118,72,2],[120,69,4]];
const INV = [[0,69,3],[4,72,3],[8,67,2],[10,69,2],[12,72,3],[16,76,2],[18,72,2],[20,69,2],[22,64,6],[30,69,2],
  [32,67,3],[36,71,3],[40,65,2],[42,67,2],[44,71,3],[48,71,2],[50,69,2],[52,65,2],[54,62,6],[60,65,2],[62,67,2],
  [64,69,3],[68,72,3],[72,67,2],[74,69,2],[76,72,2],[78,64,2],[80,60,3],[84,64,3],[88,59,2],[90,60,2],[92,64,3],
  [96,62,2],[98,67,2],[100,71,2],[102,74,2],[104,77,2],[106,74,2],[108,71,2],[110,69,2],[112,64,3],[115,69,3],[118,72,2],[120,76,4]].map(n => [n[0], n[1] + 12, n[2]]);
const major = t => t.map(([s, m, l]) => [s, (s >= 96 && s < 104) ? m : m % 12 === 0 ? m + 1 : m % 12 === 5 ? m + 1 : m, l]);
const CH = { Am: [45,[57,60,64]], Dm: [50,[57,62,65]], E7: [40,[56,62,64]], F: [41,[57,60,65]], Bb: [46,[58,62,65]], A: [45,[57,61,64]], D: [50,[57,62,66]],
  Fsm: [42,[57,61,66]], G: [43,[55,59,62]], C: [48,[55,60,64]], E9: [40,[56,62,65]] };
const MIN = ['Am','Am','Am','Am','Dm','Dm','E7','E7','Am','Am','F','F','Bb','E7','Am','Am'];
const MAJ = ['A','A','A','A','D','D','E7','E7','A','A','Fsm','Fsm','Bb','E7','A','A'];
const PINV = ['Am','Am','Am','Am','G','G','Dm','Dm','Am','Am','C','C','G','E9','Am','Am'];
const pat = s => s.split('').map(c => c === 'x');
const mk = o => ({ ...o, K: pat(o.K), S: pat(o.S), H: pat(o.H), X: pat(o.X || '................') });
const WORLDS = {
  menu: mk({ bpm: 100, tr: 0, sw: .56, prog: MIN, th: THEME, lead: 'pluck', rim: 1, K: 'x.......x.......', S: '....x.......x...', H: '..x...x...x...x.', bass: [0,_,_,_,_,_,0,_,7,_,_,_,7,_,_,_] }),
  0: mk({ bpm: 116, tr: 0, sw: .58, prog: MAJ, th: major(THEME), lead: 'whistle', arp: 'marimba', clap: 1, K: 'x......x..x.....', S: '....x.......x...', H: 'x.x.x.x.x.x.x.xx', bass: [0,_,_,_,7,_,_,0,_,_,0,_,7,_,12,_] }),
  1: mk({ bpm: 92, tr: -5, sw: .5, prog: MIN, th: THEME, stretch: 2, lead: 'bell', arp: 'bell', up: 1, K: 'x.........x.....', S: '........x.......', H: '....x.......x...', bass: [0,_,_,_,_,_,_,_,_,_,0,_,_,_,7,_] }),
  2: mk({ bpm: 138, tr: -7, sw: .5, prog: MIN, th: THEME, ratchet: 1, lead: 'synth', arp: 'pluck', K: 'x...x...x...x...', S: '....x.......x..x', H: 'xxxxxxxxxxxxxxxx', X: '..x...x...x...x.', bass: [0,_,0,12,0,_,0,12,0,_,0,12,0,12,7,12] }),
  3: mk({ bpm: 88, tr: -3, sw: .62, prog: MIN, th: THEME, lead: 'pluck', arp: 'pluck', rim: 1, K: 'x.....x.........', S: '....x.......x...', H: 'x..xx..xx..xx..x', bass: [0,_,_,3,_,_,5,_,7,_,_,5,_,_,3,_] }),
  4: mk({ bpm: 104, tr: 0, sw: .5, prog: MIN, th: THEME, pinv: PINV, thinv: INV, lead: 'theremin', arp: 'pluck', K: 'x.....x...x.....', S: '....x........x..', H: 'x..x..x..x..x..x', bass: [0,_,_,7,_,_,12,_,_,7,_,_,0,_,_,_] }),
  5: mk({ bpm: 146, tr: 0, sw: .5, prog: MIN, th: THEME, lead: 'synth', dbl: 1, arp: 'pluck', K: 'x.....x...x..x..', S: '....x..x.x..x...', H: 'x.x.x.x.x.x.x.x.', bass: [0,_,0,_,_,0,_,12,_,_,0,_,7,_,7,12] }),
  6: mk({ bpm: 96, tr: -2, sw: .64, prog: MAJ, th: major(THEME), lead: 'pluck', arp: 'marimba', rim: 1, K: 'x.........x.....', S: '....x.......x...', H: 'x..xx..xx..xx..x', bass: [0,_,_,_,7,_,_,_,0,_,_,5,7,_,_,_] }),
};
// Commentator clips of version 1 (count per category) and captions where the recording is clearly understandable.
const CLIPS = { teleport: 8, spike: 4, move: 2, flip: 2, fade: 2, bridge: 6, death_1: 11, death_2: 7, death_3: 11, death_4: 7, win: 10, levelStart: 7 };
const CAP = { 'bridge-01': 'Ey, da war doch ein Loch!', 'bridge-02': 'Vorsicht, Loch!', 'bridge-03': 'Irgendwo ist hier ein Loch, glaube ich.', 'bridge-04': 'Hier war ein Loch, irgendwo.', 'bridge-05': 'Gleich fällst du wieder runter.', 'bridge-06': 'Gleich fällst du wieder runter, wetten?',
  'death_2-02': 'Das war wohl nix.', 'death_2-03': 'Nein, nein und nein.', 'death_2-04': 'Satz mit X.', 'death_2-05': 'Versuch’s doch einfach noch einmal.', 'death_2-06': 'Probier es halt einfach nochmal.', 'death_2-07': 'So wird das nix.', 'death_3-01': 'Wie viele Versuche brauchst du?', 'death_3-04': 'Komm, streng dich an.', 'death_3-05': 'Jetzt gib dir halt mal Mühe.', 'death_3-06': 'Jetzt mach halt.',
  'death_4-01': 'Ich glaub an dich.', 'death_4-02': 'Ich glaub an dich. Nicht.', 'death_4-03': 'Beim nächsten Mal klappt’s sicher.', 'death_4-04': 'Beim nächsten Mal klappt’s dann sicher auch wieder nicht.', 'death_4-05': 'Brauchst du vielleicht einen Tipp?', 'death_4-06': 'Komm, so schwer ist das jetzt auch nicht.', 'death_4-07': 'Langweilig.',
  'levelStart-05': 'Siehst du die Tür? Da musst du hin.', 'levelStart-04': 'Komm, probier es!', 'teleport-01': 'Nope.', 'teleport-02': 'Nee.', 'teleport-03': 'Lustig, oder?', 'teleport-04': 'Witzig, oder?', 'win-01': 'Na schau mal, geht doch!', 'win-02': 'Da schau an.', 'win-03': 'Na schau mal!', 'win-04': 'Geht doch!', 'win-05': 'Jetzt aber nicht übermütig werden, ja?', 'win-06': 'Ja, reicht schon wieder.', 'win-10': 'Ja, okay.' };
const VOICE_DIR = 'speech/';
const hz = m => 440 * Math.pow(2, (m - 69 + A.shift) / 12);     // shift: semitones added after many falls in a row

const A = {
  ctx: null, music: true, sfx: true, voice: true, world: 'menu', next: null, step: 0, bar: 0, on: false, t: 0, near: 0, deaths: 0, shift: 0, haste: 0, inv: false, invNow: false,
  hush: 0, leadMute: 0, coinI: 0, coinT: 0, turn: 0, rolling: null, onCaption: null, bufs: {}, decks: {}, talking: 0, last: {},
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running') { this.wach = performance.now(); this.ctx.resume().catch(() => {}); } return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.wach = performance.now(); c.resume().catch(() => {});
    const g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const filt = (type, f, q, to) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
    this.master = g(0.8, c.destination);
    const makeup = g(.5, this.master), comp = c.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = .005; comp.release.value = .15; comp.connect(makeup);
    this.mus = g(this.music ? .62 : 0, comp); this.duck = g(1, this.mus);
    this.eq = c.createBiquadFilter(); this.eq.type = 'peaking'; this.eq.frequency.value = 1800; this.eq.gain.value = 0; this.eq.connect(this.duck);
    this.lp = filt('lowpass', 18000, .5, this.eq);
    this.drum = g(1, this.lp); this.bassB = g(1, this.lp); this.mel = g(1, this.lp);
    this.dly = c.createDelay(1.5); this.dly.delayTime.value = .38; const fb = g(.34), hp = c.createBiquadFilter(), l2 = c.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 300; l2.type = 'lowpass'; l2.frequency.value = 2500;
    this.dly.connect(hp); hp.connect(l2); l2.connect(fb); fb.connect(this.dly); l2.connect(this.lp);
    this.send = g(.25, this.dly); this.mel.connect(this.send);
    const len = c.sampleRate * 1.2 | 0, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const rv = c.createConvolver(); rv.buffer = ir; rv.connect(this.lp); this.rev = g(.16, rv); this.mel.connect(this.rev);
    this.fx = g(this.sfx ? 1 : 0, this.master); this.vb = g(this.voice ? 1 : 0, this.master);
    const nb = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // persistent pad: three voices, two saws each
    this.padG = g(.045, this.mel); this.padF = filt('lowpass', 900, .7, this.padG); this.pad = [];
    for (let i = 0; i < 3; i++) { const p = [-8, 8].map(d => { const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.value = 220; o.connect(this.padF); o.start(); return o; }); this.pad.push(p); }
    const lfo = c.createOscillator(), lg = g(280, this.padF.frequency); lfo.frequency.value = .15; lfo.connect(lg); lfo.start();
    this.start();
  },
  start() { if (this.on || !this.ctx) return; this.on = true; this.t = this.ctx.currentTime + .08; this.timer = setInterval(() => this.tick(), 25); },
  setWorld(w) { if (this.world === w) { this.next = null; return; } this.next = w; if (!this.on) { this.world = w; this.next = null; } },
  dur() { const slow = this.deaths >= 20 ? .9 : 1; return 60 / (WORLDS[this.world].bpm * slow) / 4; },
  tick() {
    const c = this.ctx; if (!c || c.state !== 'running') { if (c) this.t = Math.max(this.t, c.currentTime + .05); return; }
    if (this.t < c.currentTime - .3) this.t = c.currentTime + .05;
    while (this.t < c.currentTime + .13) { this.play(this.step, this.t); this.t += this.dur(); this.step++; }
  },
  play(st, t0) {
    const s = st % 16, d = this.dur();
    if (s === 0) {
      if (this.next !== null) { this.world = this.next; this.next = null; this.step = st = 0; this.dly.delayTime.setTargetAtTime(3 * this.dur(), t0, .05); }
      this.invNow = this.inv && !!WORLDS[this.world].thinv;
    }
    if (!this.music) return;
    const w = WORLDS[this.world], bar = (st / 16 | 0) % 32, sec = bar >> 3, t = t0 + (s % 2 ? (w.sw - .5) * 2 * d : 0);
    const prog = this.invNow ? w.pinv : w.prog, ch = CH[prog[(bar % 8) * 2 + (s >= 8 ? 1 : 0)]], cyc = (st / 512 | 0) % 2, tr = w.tr + (w.dbl && cyc ? 3 : 0);
    const menu = this.world === 'menu', calm = sec === 3 && !menu, lounge = this.deaths >= 20;
    if (s % 8 === 0) { ch[1].forEach((m, i) => this.pad[i].forEach(o => o.frequency.setTargetAtTime(hz(m + tr), t, .03))); }
    if (t < this.hush) return;
    if (!calm) {
      if (w.K[s]) this.kick(t);
      if (w.S[s] && this.deaths < 5) (w.rim || lounge ? this.rim : w.clap ? this.clap : this.snare).call(this, t);
      if (w.X[s]) this.clank(t);
    }
    if (w.H[s]) this.hat(t, s % 4 === 2 ? .2 : .11);
    if (this.near > .05) this.hat(t, .16 * this.near);
    const b = w.bass[s]; if (b !== _ && !(lounge && s % 8)) { let n = ch[0] + tr; while (n < 38) n += 12; while (n > 51) n -= 12; this.bass(t, n + b, d * (w.stretch ? 4 : 1.7), !!w.stretch); }
    // arpeggio
    if (w.arp && (sec !== 0 || bar > 1) && (s % 2 === 0 || this.near > .4)) {
      const n = ch[1], up = w.up, k = up ? (s / 2 | 0) % 6 : [0, 1, 2, 1][(s / 2 | 0) % 4], kk = this.invNow ? 2 - (k % 3) : k;
      this.pluck(t, n[kk % 3] + (kk > 2 ? 12 : 0) + 12 + tr - (this.deaths >= 5 ? 12 : 0), w.arp, .075 + .05 * this.near, 700 + 2800 * this.near + 1200);
    }
    // theme: B = all, A' = call and answer, A and C = none
    const full = sec === 1 || menu, call = sec === 2 && (bar % 8 === 0 || bar % 8 === 7 || bar % 8 === 1);
    if ((full || call) && t > this.leadMute) {
      const th = this.invNow ? w.thinv : w.th, pos = w.stretch ? ((st % 256) / 2) : st % 128;
      if (pos === (pos | 0)) for (const n of th) if (n[0] === pos) this.lead(t, n[1] + tr, n[2] * d * (w.stretch || 1), w, d);
    }
  },
  // ---- voices ----
  env(t, a, peak, dec, to) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec); g.connect(to); return g; },
  osc(type, f, t, end, to, det) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o; },
  nz(t, dur, type, f, q, vol, to, f2) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = this.env(t, .001, vol, dur, to); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; s.connect(b); b.connect(g); s.start(t, Math.random() * .4); s.stop(t + dur + .03); },
  kick(t) { const g = this.env(t, .002, .85, .18, this.drum), o = this.osc('sine', 150, t, t + .22, g); o.frequency.exponentialRampToValueAtTime(48, t + .07); for (const b of [this.bassB, this.mel]) { b.gain.setValueAtTime(.6, t); b.gain.linearRampToValueAtTime(1, t + .18); } },
  snare(t) { this.nz(t, .12, 'bandpass', 1800, .8, .5, this.drum); const g = this.env(t, .001, .2, .06, this.drum); this.osc('triangle', 190, t, t + .09, g).frequency.exponentialRampToValueAtTime(140, t + .06); },
  clap(t) { for (const k of [0, .01, .02]) this.nz(t + k, k === .02 ? .1 : .01, 'bandpass', 1200, 1, .4, this.drum); },
  rim(t) { const g = this.env(t, .001, .22, .03, this.drum); this.osc('square', 830, t, t + .05, g); this.nz(t, .02, 'highpass', 2500, 1, .2, this.drum); },
  hat(t, v) { this.nz(t, .035, 'highpass', 7500, .7, v, this.drum); },
  clank(t) { const g = this.env(t, .001, .07, .05, this.drum); this.osc('square', 540, t, t + .07, g); this.osc('square', 803, t, t + .07, g); },
  bass(t, m, len, soft) {
    const c = this.ctx, f = c.createBiquadFilter(), g = this.env(t, .004, soft ? .42 : .34, len, this.bassB), e = t + len + .05; f.type = 'lowpass'; f.Q.value = soft ? .5 : 5;
    f.frequency.setValueAtTime(soft ? 500 : 950, t); f.frequency.exponentialRampToValueAtTime(soft ? 400 : 190, t + .13); f.connect(g);
    this.osc(soft ? 'sine' : 'sawtooth', hz(m), t, e, f); this.osc(soft ? 'triangle' : 'square', hz(m), t, e, f);
  },
  pluck(t, m, kind, v, cut) {
    const c = this.ctx, dec = kind === 'bell' ? .6 : .18, g = this.env(t, .002, v, dec, this.mel), e = t + dec + .05;
    if (kind === 'marimba' || kind === 'bell') { this.osc('sine', hz(m), t, e, g); this.osc('sine', hz(m) * (kind === 'bell' ? 3.01 : 4), t, t + .1, this.env(t, .001, v * .3, .06, this.mel)); }
    else { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cut || 2500, t); f.frequency.exponentialRampToValueAtTime(700, t + .12); f.connect(g); this.osc('triangle', hz(m), t, e, f); this.osc('square', hz(m + 12), t, e, this.quiet(f, .25)); }
  },
  quiet(to, v) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(to); return g; },
  lead(t, m, len, w, d) {
    const c = this.ctx, kazoo = this.deaths >= 10 && this.deaths < 20, lounge = this.deaths >= 20;
    if (w.ratchet && !kazoo && !lounge) { for (let k = 0; k < Math.round(len / d); k++) this.synth(t + k * d, m, d * .5, .13); return; }
    if ((w.lead === 'bell' || w.lead === 'pluck') && !kazoo && !lounge) { this.pluck(t, m, w.lead, .2, 3200); if (w.lead === 'pluck') this.pluck(t, m - 12, 'pluck', .1, 1600); return; }
    if (w.lead === 'synth' && !kazoo && !lounge) { this.synth(t, m, len * .6, .16); if (w.dbl) this.synth(t, m - 12, len * .6, .09); return; }
    const g = c.createGain(), e = t + len * .9; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(kazoo ? .06 : .17, t + .02); g.gain.setValueAtTime(kazoo ? .06 : .15, Math.max(t + .03, e - .05)); g.gain.linearRampToValueAtTime(.0001, e); g.connect(this.mel);
    const o = this.osc(kazoo ? 'square' : w.lead === 'theremin' ? 'triangle' : 'sine', hz(m - .8), kazoo ? t + .02 : t, e + .02, g); o.frequency.exponentialRampToValueAtTime(hz(m), t + .06);
    const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = kazoo ? 7 : 5.5; vg.gain.value = kazoo ? 25 : 14; v.connect(vg); vg.connect(o.detune); v.start(t); v.stop(e + .02);
  },
  synth(t, m, len, v) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(), e = t + len + .06; f.type = 'lowpass'; f.Q.value = 4; f.frequency.setValueAtTime(800, t); f.frequency.linearRampToValueAtTime(3200, t + .02); f.frequency.exponentialRampToValueAtTime(1400, t + .17);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.setTargetAtTime(v * .6, t + .005, .05); g.gain.setTargetAtTime(.0001, t + len, .02); f.connect(g); g.connect(this.mel);
    this.osc('square', hz(m), t, e, f); this.osc('sawtooth', hz(m), t, e, this.quiet(f, .5), 7);
  },
  // ---- reactions ----
  now() { return this.ctx.currentTime; },
  filter(f, tc) { if (!this.ctx) return; const p = this.lp.frequency; p.cancelScheduledValues(this.now()); p.setTargetAtTime(f, this.now(), tc); },
  died() { if (!this.ctx) return; const t = this.now(); this.filter(350, .012); this.leadMute = t + 2.5; this.drum.gain.setTargetAtTime(0, t, .01); this.fxDeath(t); },
  respawn() { if (!this.ctx) return; this.filter(18000, .09); this.drum.gain.cancelScheduledValues(this.now()); this.drum.gain.setTargetAtTime(1, this.now(), .02); },
  pause(p) { this.ruhe = p; if (!this.ctx) return; this.filter(p ? 400 : 18000, .06); this.duck.gain.setTargetAtTime(p ? .5 : 1, this.now(), .08); },
  troll() {                                       // the band stops for one beat
    if (!this.ctx) return; const t = this.now(); if (t < (this.lastTroll || 0) + 4) return; this.lastTroll = t;
    this.nz(t, .09, 'bandpass', 3000, 3, .5, this.fx, 300); const b = this.dur() * 4;
    this.hush = t + b; this.duck.gain.cancelScheduledValues(t); this.duck.gain.setTargetAtTime(.02, t + .04, .01); const talk = this.talking > t + b; this.duck.gain.setTargetAtTime(talk ? .35 : 1, t + b, .02); if (talk) this.duck.gain.setTargetAtTime(1, this.talking + .05, .15);
  },
  // while the browser holds the sound back its clock stands still: effects would pile up and come out as one bang
  taub() { return !this.ctx || !this.sfx || this.ctx.state !== 'running' && performance.now() - this.wach > 300; },
  f(type, a, b, dur, v, at = 0) { if (this.taub()) return; const t = this.now() + at, o = this.osc(type, a, t, t + dur + .05, this.env(t, .003, v, dur, this.fx)); if (b) o.frequency.exponentialRampToValueAtTime(b, t + dur); },
  n(dur, type, f, q, v, f2, at = 0) { if (!this.taub()) this.nz(this.now() + at, dur, type, f, q, v, this.fx, f2); },
  jump() { const k = .97 + Math.random() * .06; this.f('triangle', 330 * k, 660 * k, .11, .24); },
  land(v) { this.n(.05, 'lowpass', 400, .7, Math.min(.35, v / 1500)); this.f('sine', 110, 70, .04, .18); },
  fxDeath() { this.f('square', 440, 55, .32, .16); this.n(.16, 'bandpass', 1000, 1, .4, 200); },
  spike() { this.n(.03, 'highpass', 3000, 1, .5); this.f('sawtooth', 1200, 300, .07, .16); this.f('square', 311, 0, .12, .05); this.f('square', 440, 0, .12, .05); },
  grav(up) { this.f('sine', up ? 200 : 800, up ? 800 : 200, .26, .22); this.n(.26, 'bandpass', up ? 400 : 3000, 2, .3, up ? 3000 : 400); },
  hop() { this.f('triangle', 659, 0, .14, .22); this.f('triangle', 466, 415, .2, .22, .09); },
  button() { this.f('square', 180, 0, .035, .14); this.f('sine', 600, 0, .03, .2, .04); },
  ui() { this.f('sine', 520, 700, .05, .14); },
  thud() { this.n(.12, 'lowpass', 300, .7, .8); this.f('sine', 90, 40, .2, .5); },
  spring() { this.f('square', 160, 640, .2, .14); this.f('triangle', 320, 1280, .2, .14); },
  crumble() { this.n(.2, 'bandpass', 700, 1, .25, 200); },
  bonk() { this.f('square', 150, 90, .06, .16); },
  alert() { this.f('square', 740, 0, .07, .13); this.f('square', 988, 0, .16, .13, .08); },
  stomp() { this.f('triangle', 700, 180, .16, .3); this.n(.08, 'lowpass', 900, 1, .3); },
  paper() { this.n(.12, 'highpass', 1800, .8, .22, 900); },
  cookie() { [81, 85, 88, 93].forEach((m, i) => this.f('square', hz(m), 0, .16, .08, i * .05)); this.n(.1, 'highpass', 4000, 1, .2); },
  win() { [69, 73, 76, 81, 85].forEach((m, i) => this.f('triangle', hz(m + WORLDS[this.world].tr), 0, .35, .22, i * .07)); this.n(.35, 'highpass', 6000, .7, .1, 0, .28); },
  fanfare() { [[69, 0], [69, .12], [69, .24], [76, .36], [73, .6], [76, .75], [81, .9]].forEach(([m, a]) => { this.f('sawtooth', hz(m), 0, .22, .1, a); this.f('square', hz(m - 12), 0, .22, .07, a); }); },
  // ---- commentator ----
  deck(cat) { let d = this.decks[cat]; if (!d || !d.length) { d = this.decks[cat] = Array.from({ length: CLIPS[cat] }, (_, i) => cat + '-' + String(i + 1).padStart(2, '0')).sort(() => Math.random() - .5); if (d.length > 2 && d[d.length - 1] === this.last[cat]) d.unshift(d.pop()); } return d; },
  load(cat) { if (this.ctx && this.voice) { const d = this.deck(cat); this.clip(d[d.length - 1]); } },          // only the one that comes next
  // decoded clips are large: the 60 used last stay in memory. Status 0: the iOS app answers for sound files without an HTTP status
  clip(k, dir = VOICE_DIR) { const b = this.bufs[k]; if (b) { delete this.bufs[k]; return this.bufs[k] = b; } const n = Object.keys(this.bufs); if (n.length > 60) delete this.bufs[n[0]]; return this.bufs[k] = fetch(dir + k + '.mp3').then(r => { if (!r.ok && r.status) throw 0; return r.arrayBuffer(); }).then(b => new Promise((y, n) => this.ctx.decodeAudioData(b, y, n))).catch(() => { delete this.bufs[k]; return null; }); },
  busy() { return this.ctx ? this.talking > this.now() : false; },
  speak(cat) {
    if (!this.ctx || !this.voice || !CLIPS[cat] || this.busy()) return false;
    const k = this.last[cat] = this.deck(cat).pop(); this.tell(k, VOICE_DIR, CAP[k]); setTimeout(() => this.load(cat), 1500); return true;
  },
  // one sentence of the narrator, recorded word for word. It interrupts whatever is being said: only one clip at a time.
  sagen(id) { if (!this.ctx || !this.voice) return false; this.still(); this.tell(id, 'stimme/'); return true; },
  still() { this.turn++; if (this.src) try { const t = this.now(); this.src.vol.gain.setTargetAtTime(.0001, t, .035); this.src.stop(t + .2); } catch (e) {} this.src = null; if (this.ctx && this.busy()) { const t = this.now(); for (const [p, v] of [[this.duck.gain, 1], [this.eq.gain, 0]]) { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, .08); } } this.talking = 0; },
  tell(k, dir, cap) {
    const asked = this.now(), turn = ++this.turn; this.talking = asked + 1.2;
    this.clip(k, dir).then(b => {
      if (turn !== this.turn) return; if (!b || this.now() - asked > 1) { this.talking = 0; return; }     // a late joke is no joke
      const s = this.ctx.createBufferSource(), t = this.now(), g = this.ctx.createGain(); g.gain.value = dir === VOICE_DIR ? 1 : this.level(b); s.buffer = b; s.connect(g); g.connect(this.vb); s.start(); s.vol = g; this.src = s; this.talking = t + b.duration;
      this.duck.gain.setTargetAtTime(.35, t, .03); this.eq.gain.setTargetAtTime(-9, t, .03); this.leadMute = Math.max(this.leadMute, t + b.duration);
      this.duck.gain.setTargetAtTime(1, t + b.duration + .05, .15); this.eq.gain.setTargetAtTime(0, t + b.duration + .05, .15);
      if (this.onCaption && cap) this.onCaption(cap, b.duration);
    });
  },
  // brings a new recording to the loudness of the old clips (median .175 while speaking)
  level(b) { if (b.gain) return b.gain; const d = b.getChannelData(0), n = b.sampleRate / 50 | 0, e = []; for (let i = 0; i + n < d.length; i += n) { let q = 0; for (let j = i; j < i + n; j += 2) q += d[j] * d[j]; e.push(q / n * 2); } const top = Math.max(...e, 1e-9), v = e.filter(q => q > top * .01), rms = Math.sqrt(v.reduce((p, q) => p + q, 0) / (v.length || 1)); return b.gain = Math.max(.4, Math.min(3, .175 / (rms || .175))); },
  // a drum roll in front of the door. It comes with and without a trap behind it, so it gives nothing away.
  roll() {
    if (!this.ctx || !this.sfx || !this.music || this.rolling) return; const t = this.now(), g = this.rolling = this.ctx.createGain(); g.gain.setValueAtTime(.12, t); g.gain.linearRampToValueAtTime(.7, t + 1.3); g.gain.linearRampToValueAtTime(.0001, t + 2.4); g.connect(this.fx);
    for (let k = 0; k < 2.3; k += .042) this.nz(t + k + Math.random() * .006, .05, 'bandpass', 1500 + Math.random() * 500, .9, .34, g); this.duck.gain.setTargetAtTime(.4, t, .1); this.duck.gain.setTargetAtTime(1, t + 1.9, .2); setTimeout(() => { if (this.rolling === g) this.rolling = null; }, 2400);
  },
  rollOff(oops) { const g = this.rolling; if (!g) return; this.rolling = null; const t = this.now(); g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(.0001, t, .015); this.duck.gain.cancelScheduledValues(t); this.duck.gain.setTargetAtTime(1, t, .08); if (oops) { this.n(.3, 'bandpass', 2600, 4, .5, 320); this.f('sawtooth', 300, 90, .4, .12, .22); } },
  ahem() { this.f('sawtooth', 130, 105, .09, .07); this.f('sawtooth', 120, 95, .12, .07, .13); },
  set(k, v) { this[k] = v; if (!this.ctx) return; const n = { music: [this.mus, .62], sfx: [this.fx, 1], voice: [this.vb, 1] }[k]; n[0].gain.setTargetAtTime(v ? n[1] : 0, this.now(), .02); if (k === 'voice' && !v && this.src) try { this.src.stop(); } catch (e) {} },
};
// Coming back. iOS may leave a context that calls itself running but is dead, or one that resume() no longer wakes.
// neu: a fresh context. Decoded clips stay; everything that counts in the time of the old context starts at 0 again.
A.neu = function () {
  const c = this.ctx; if (!c) return; clearInterval(this.timer); this.ctx = this.src = this.rolling = null; this.on = false; this.turn++;
  this.talking = this.hush = this.leadMute = this.lastTroll = this.coinT = 0; c.close().catch(() => {}); this.init(); if (this.ruhe) this.pause(true);
};
// wakes the context and looks a moment later whether its clock really runs. darf: a new one may start now (the app, or on the web the first touch after coming back)
A.wecken = function (darf) {
  const c = this.ctx; if (!c || document.hidden) return; if (c.state !== 'running') { this.wach = performance.now(); c.resume().catch(() => {}); }
  if (this.schaut || !darf) return; const t = c.currentTime;
  this.schaut = setTimeout(() => { this.schaut = 0; if (c === this.ctx && !document.hidden && !(c.state === 'running' && c.currentTime > t)) this.neu(); }, 400);
};
// In the app the sound has to wait for 'tonda' (PonyBridgeViewController.swift): the page is visible before iOS hands out the audio session.
let weg = false, da = true; const app = !!(window.TApp && TApp.nativ);
const zurueck = tipp => { if (!A.ctx || document.hidden || app && !da) return; const lang = weg; if (app || tipp) weg = false; app && lang ? A.neu() : A.wecken(app || tipp && lang); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) return zurueck(); weg = true; da = false; if (A.ctx) A.ctx.suspend().catch(() => {}); });
addEventListener('tonda', () => { da = true; zurueck(); });
for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, () => { da = true; zurueck(true); }, { capture: true, passive: true });
window.TAudio = A;
})();
