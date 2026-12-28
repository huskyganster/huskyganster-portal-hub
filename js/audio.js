// Every sound here is synthesised in the browser. No samples, no copyrighted audio.
(() => {
  const HG = globalThis.HG;
  const RATE = 44100;
  let ctx, master, dry, wet, meter, bins;
  let muted = false;
  try { muted = localStorage.getItem("hg-muted") === "1"; } catch {}

  function boot() {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain(); master.gain.value = muted ? 0 : .8;
      const comp = ctx.createDynamicsCompressor();
      dry = ctx.createGain(); wet = ctx.createGain(); wet.gain.value = 0;
      const room = ctx.createConvolver(); room.buffer = impulse(3.2);
      meter = ctx.createAnalyser(); meter.fftSize = 256; bins = new Uint8Array(meter.frequencyBinCount);
      dry.connect(comp); wet.connect(room).connect(comp);
      comp.connect(meter).connect(master).connect(ctx.destination);
      applyMode();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function impulse(sec) {
    const b = ctx.createBuffer(2, sec * ctx.sampleRate, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    return b;
  }
  const rate = () => HG.speed < 1 ? .74 : 1;

  /* ---- building blocks: c is any audio context, o the output node ---- */
  function env(c, o, t, d, g, a = .005) {
    const n = c.createGain();
    n.gain.setValueAtTime(.0001, t); n.gain.linearRampToValueAtTime(g, t + a);
    n.gain.exponentialRampToValueAtTime(.0001, t + d); n.connect(o); return n;
  }
  function tone(c, o, { type = "sine", f, to, t = 0, d = .3, g = .4, a, lp }) {
    const s = c.createOscillator(); s.type = type; s.frequency.setValueAtTime(f, t);
    if (to) s.frequency.exponentialRampToValueAtTime(to, t + d);
    let end = env(c, o, t, d, g, a);
    if (lp) { const q = c.createBiquadFilter(); q.type = "lowpass"; q.frequency.value = lp; q.connect(end); end = q; }
    s.connect(end); s.start(t); s.stop(t + d + .02); return s;
  }
  function noise(c, o, { t = 0, d = .3, g = .3, a, type = "bandpass", f = 1000, to, q = 1 }) {
    const b = c.createBuffer(1, Math.ceil(d * c.sampleRate), c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = b;
    const k = c.createBiquadFilter(); k.type = type; k.Q.value = q; k.frequency.setValueAtTime(f, t);
    if (to) k.frequency.exponentialRampToValueAtTime(to, t + d);
    s.connect(k).connect(env(c, o, t, d, g, a)); s.start(t);
  }
  const hz = n => 440 * 2 ** ((n - 69) / 12);

  /* ---- one-shots: [length in seconds, recipe] ---- */
  const SFX = {
    portal: [2.2, (c, o) => { for (let i = 0; i < 5; i++) tone(c, o, { type: "sawtooth", f: 55 * (1 + i * .505), to: 130 * (1 + i * .505), d: 2, a: .7, g: .11, lp: 900 }); noise(c, o, { d: 2, a: .8, f: 300, to: 2600, q: 3, g: .4 }); }],
    warp: [1.1, (c, o) => { noise(c, o, { d: 1, a: .3, f: 200, to: 6000, q: 2, g: .6 }); tone(c, o, { type: "triangle", f: 90, to: 1400, d: .8, a: .2, g: .3 }); tone(c, o, { f: 160, to: 40, t: .6, d: .45, g: .6 }); }],
    heart: [.5, (c, o) => { tone(c, o, { type: "square", f: 520, to: 780, d: .09, g: .2 }); tone(c, o, { type: "square", f: 780, to: 1180, t: .08, d: .28, g: .2, lp: 4000 }); }],
    block: [.25, (c, o) => { noise(c, o, { d: .09, f: 700, to: 260, g: .9 }); tone(c, o, { type: "triangle", f: 190, to: 90, d: .16, g: .6 }); }],
    drop: [2, (c, o) => { tone(c, o, { f: 190, to: 29, d: 1.9, g: .9 }); tone(c, o, { type: "triangle", f: 380, to: 44, d: .5, g: .3 }); noise(c, o, { d: .05, type: "highpass", f: 2000, g: .3 }); }],
    riser: [2.4, (c, o) => { noise(c, o, { d: 2.3, a: 2.1, f: 300, to: 9000, q: 1.4, g: .5 }); tone(c, o, { type: "sawtooth", f: 110, to: 880, d: 2.3, a: 2, g: .16, lp: 3000 }); }],
    glitch: [.6, (c, o) => { for (let i = 0; i < 9; i++) { const t = i * .06; i % 3 ? tone(c, o, { type: "square", f: 180 + (i * 377) % 1900, t, d: .045, g: .22 }) : noise(c, o, { t, d: .05, f: 3000, q: .6, g: .5 }); } }],
    tape: [1.3, (c, o) => { [57, 60, 64].forEach(n => tone(c, o, { type: "sawtooth", f: hz(n), to: 24, d: 1.25, g: .2, lp: 1600 })); noise(c, o, { d: 1.2, f: 1800, to: 90, g: .15 }); }],
    chime: [1.8, (c, o) => [76, 81, 83, 88].forEach((n, i) => { tone(c, o, { f: hz(n), t: i * .09, d: 1.3, g: .2 }); tone(c, o, { f: hz(n) * 2.76, t: i * .09, d: .4, g: .05 }); })],
    howl: [2.3, (c, o) => { const g = env(c, o, 0, 2.2, .34, .35), v = c.createOscillator(), vg = c.createGain(), s = c.createOscillator(), f = c.createBiquadFilter();
      s.type = "sawtooth"; s.frequency.setValueAtTime(270, 0); s.frequency.exponentialRampToValueAtTime(560, .55); s.frequency.setValueAtTime(560, 1.2); s.frequency.exponentialRampToValueAtTime(300, 2.2);
      v.frequency.value = 5.5; vg.gain.value = 9; v.connect(vg).connect(s.frequency); f.type = "bandpass"; f.frequency.value = 720; f.Q.value = 2.4; s.connect(f).connect(g); s.start(); v.start(); s.stop(2.25); v.stop(2.25); }],
    impact: [1.6, (c, o) => { tone(c, o, { f: 95, to: 32, d: 1.3, g: 1 }); noise(c, o, { type: "lowpass", d: .7, f: 2800, to: 120, g: .8 }); }],
    thunder: [2.6, (c, o) => { noise(c, o, { type: "highpass", d: .14, f: 1800, g: .5 }); noise(c, o, { type: "lowpass", t: .05, d: 2.4, f: 700, to: 60, g: 1 }); }],
    tick: [.06, (c, o) => tone(c, o, { type: "square", f: 660, to: 440, d: .05, g: .12 })],
    on: [.16, (c, o) => { tone(c, o, { type: "square", f: 330, d: .06, g: .12 }); tone(c, o, { type: "square", f: 495, t: .06, d: .09, g: .12 }); }],
    off: [.16, (c, o) => { tone(c, o, { type: "square", f: 495, d: .06, g: .12 }); tone(c, o, { type: "square", f: 330, t: .06, d: .09, g: .12 }); }]
  };
  const cache = {};
  function render(name) {
    return cache[name] ||= (() => {
      const [len, make] = SFX[name], c = new OfflineAudioContext(1, Math.ceil(len * RATE), RATE);
      make(c, c.destination); return c.startRendering();
    })();
  }
  async function play(name) {
    if (muted) return;
    boot();
    const buf = await render(name), s = ctx.createBufferSource();
    s.buffer = buf; s.playbackRate.value = rate(); s.connect(dry); s.connect(wet); s.start();
  }

  /* ---- loops: a base layer and a lead layer. The I switch drops the lead. ---- */
  const pad = (c, o, notes, t, d, g, lp) => notes.forEach(n => [-4, 5].forEach(cents => {
    const s = tone(c, o, { type: "sawtooth", f: hz(n), t, d: d * 1.35, a: d * .35, g, lp }); s.detune.value = cents; }));
  const pluck = (c, o, n, t, g = .16) => { tone(c, o, { type: "triangle", f: hz(n), t, d: 1.1, g }); tone(c, o, { f: hz(n + 12), t, d: .5, g: g * .4 }); };
  const kick = (c, o, t) => tone(c, o, { f: 130, to: 38, t, d: .34, g: .8 });
  const hat = (c, o, t, g = .1) => noise(c, o, { type: "highpass", t, d: .05, f: 7000, g });
  const snare = (c, o, t) => { noise(c, o, { t, d: .22, f: 1900, q: .7, g: .4 }); tone(c, o, { type: "triangle", f: 210, to: 140, t, d: .12, g: .25 }); };
  const LOOPS = {
    midnight: { len: 12.8,
      base(c, o, t) { [[45, 52, 57, 60], [41, 48, 57, 60], [48, 52, 55, 60], [43, 50, 55, 59]].forEach((ch, i) => { pad(c, o, ch, t + i * 3.2, 3.2, .035, 900); tone(c, o, { f: hz(ch[0] - 12), t: t + i * 3.2, d: 3, a: .1, g: .22 }); }); },
      lead(c, o, t) { [76, 72, 69, 72, 77, 72, 69, 65, 76, 79, 72, 67, 74, 71, 67, 62].forEach((n, i) => pluck(c, o, n, t + i * .8, .13)); } },
    drive: { len: 9.6,
      base(c, o, t) { const b = .3; for (let i = 0; i < 32; i++) { const at = t + i * b; if (i % 8 === 0 || i % 8 === 5) kick(c, o, at); if (i % 8 === 4) snare(c, o, at); hat(c, o, at, i % 2 ? .05 : .1);
        const r = [33, 33, 29, 31][i >> 3]; if (i % 4 !== 3) tone(c, o, { type: "sawtooth", f: hz(r + (i % 4 === 2 ? 12 : 0)), t: at, d: .26, g: .22, lp: 420 }); } },
      lead(c, o, t) { [69, 0, 72, 76, 0, 74, 72, 0, 69, 0, 72, 77, 0, 76, 74, 71].forEach((n, i) => n && tone(c, o, { type: "square", f: hz(n), t: t + i * .6, d: .55, g: .07, lp: 1800 })); } },
    rain: { len: 12,
      hiss: true,
      base(c, o, t) { for (let i = 0; i < 90; i++) noise(c, o, { t: t + (i * 7.919 % 12), d: .03, f: 1400 + (i * 613) % 4200, q: 6, g: .35 }); },
      lead(c, o, t) { [[57, 64, 72], [55, 62, 71], [53, 60, 69], [52, 59, 67]].forEach((ch, i) => ch.forEach((n, j) => pluck(c, o, n, t + i * 3 + j * .28, .15))); } }
  };
  const stems = {};
  // Plays the pattern twice and keeps the second pass, so tails wrap round with no gap.
  function stem(name, part) {
    return stems[name + part] ||= (async () => {
      const L = LOOPS[name], n = Math.round(L.len * RATE), c = new OfflineAudioContext(1, n * 2, RATE);
      if (part === "base" && L.hiss) {
        const q = n / 4, b = c.createBuffer(1, q, RATE), x = b.getChannelData(0); for (let i = 0; i < q; i++) x[i] = Math.random() * 2 - 1;
        const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        s.buffer = b; s.loop = true; f.type = "lowpass"; f.frequency.value = 1500; g.gain.value = .12; s.connect(f).connect(g).connect(c.destination); s.start();
      }
      L[part](c, c.destination, 0); L[part](c, c.destination, L.len);
      const full = await c.startRendering(), out = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: RATE });
      out.copyToChannel(full.getChannelData(0).subarray(n), 0); return out;
    })();
  }
  let now = null, ticket = 0;
  function stopLoop() {
    ticket++;
    if (now) { const { gain, src } = now; gain.gain.setTargetAtTime(0, ctx.currentTime, .12); src.forEach(s => s.stop(ctx.currentTime + .7)); now = null; }
    HG.level = 0; changed();
  }
  async function loop(name) {
    const same = now?.name === name;
    stopLoop(); if (same) return;
    boot(); if (muted) setMuted(false);
    const mine = ticket, [b, l] = await Promise.all([stem(name, "base"), stem(name, "lead")]);
    if (mine !== ticket) return;
    const gain = ctx.createGain(), leadGain = ctx.createGain(); gain.gain.value = 0; gain.gain.setTargetAtTime(.75, ctx.currentTime, .25);
    leadGain.gain.value = HG.instrumental ? 0 : 1; gain.connect(dry); gain.connect(wet);
    const at = ctx.currentTime + .05;
    const src = [[b, gain], [l, leadGain]].map(([buffer, to]) => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate(); s.connect(to); s.start(at); return s; });
    leadGain.connect(gain); now = { name, gain, leadGain, src }; changed(); follow();
  }
  function follow() {
    if (!now) return;
    meter.getByteFrequencyData(bins);
    let s = 0; for (let i = 0; i < 14; i++) s += bins[i];
    HG.level += (Math.min(1, s / 14 / 210) - HG.level) * .25;
    requestAnimationFrame(follow);
  }
  function applyMode() {
    if (!ctx) return;
    wet.gain.setTargetAtTime(HG.reverb ? .55 : 0, ctx.currentTime, .05);
    dry.gain.setTargetAtTime(HG.reverb ? .75 : 1, ctx.currentTime, .05);
    if (now) { now.src.forEach(s => s.playbackRate.setTargetAtTime(rate(), ctx.currentTime, .18)); now.leadGain.gain.setTargetAtTime(HG.instrumental ? 0 : 1, ctx.currentTime, .15); }
  }
  function setMuted(m) {
    muted = m; try { localStorage.setItem("hg-muted", m ? "1" : "0"); } catch {}
    if (ctx) master.gain.setTargetAtTime(m ? 0 : .8, ctx.currentTime, .03);
    changed();
  }
  const changed = () => dispatchEvent(new CustomEvent("hg-audio"));

  function wav(buf) {
    const x = buf.getChannelData(0), v = new DataView(new ArrayBuffer(44 + x.length * 2));
    const str = (p, s) => [...s].forEach((ch, i) => v.setUint8(p + i, ch.charCodeAt(0)));
    let peak = .001; for (const s of x) peak = Math.max(peak, Math.abs(s));
    const k = Math.min(1, .97 / peak);
    str(0, "RIFF"); v.setUint32(4, 36 + x.length * 2, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, x.length * 2, true);
    for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, x[i] * k * 32767, true);
    return new Blob([v], { type: "audio/wav" });
  }
  HG.save = (blob, name) => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  HG.audio = {
    play, loop, stopLoop, applyMode, setMuted,
    get muted() { return muted; }, get playing() { return now?.name ?? null; },
    async saveSfx(name) { HG.save(wav(await render(name)), `huskyganster-${name}.wav`); },
    async saveLoop(name) {
      const [b, l] = await Promise.all([stem(name, "base"), stem(name, "lead")]), m = new AudioBuffer({ length: b.length, numberOfChannels: 1, sampleRate: RATE });
      const x = m.getChannelData(0), p = b.getChannelData(0), q = l.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = p[i] + q[i];
      HG.save(wav(m), `huskyganster-loop-${name}.wav`);
    }
  };
})();
