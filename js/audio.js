// Every sound here is synthesised in the browser. No samples, no copyrighted audio.
(() => {
  const HG = globalThis.HG;
  const RATE = 44100;
  let ctx, master, dry, wet, band, meter, bins;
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
      band = ctx.createGain(); band.gain.value = 0; band.connect(dry); band.connect(wet); band.connect(meter);
      comp.connect(master).connect(ctx.destination);
      applyMode();
    }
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
    glitch: [.6, (c, o) => { for (let i = 0; i < 9; i++) { const t = i * .06; i % 3 ? tone(c, o, { type: "square", f: 180 + (i * 377) % 1900, t, d: .045, g: .22 }) : noise(c, o, { t, d: .05, f: 3000, q: .6, g: .5 }); } }],
    tape: [1.3, (c, o) => { [57, 60, 64].forEach(n => tone(c, o, { type: "sawtooth", f: hz(n), to: 24, d: 1.25, g: .2, lp: 1600 })); noise(c, o, { d: 1.2, f: 1800, to: 90, g: .15 }); }],
    chime: [1.8, (c, o) => [76, 81, 83, 88].forEach((n, i) => { tone(c, o, { f: hz(n), t: i * .09, d: 1.3, g: .2 }); tone(c, o, { f: hz(n) * 2.76, t: i * .09, d: .4, g: .05 }); })],
    howl: [2.3, (c, o) => { const g = env(c, o, 0, 2.2, .34, .35), v = c.createOscillator(), vg = c.createGain(), s = c.createOscillator(), f = c.createBiquadFilter();
      s.type = "sawtooth"; s.frequency.setValueAtTime(270, 0); s.frequency.exponentialRampToValueAtTime(560, .55); s.frequency.setValueAtTime(560, 1.2); s.frequency.exponentialRampToValueAtTime(300, 2.2);
      v.frequency.value = 5.5; vg.gain.value = 9; v.connect(vg).connect(s.frequency); f.type = "bandpass"; f.frequency.value = 720; f.Q.value = 2.4; s.connect(f).connect(g); s.start(); v.start(); s.stop(2.25); v.stop(2.25); }],
    impact: [1.6, (c, o) => { tone(c, o, { f: 95, to: 32, d: 1.3, g: 1 }); noise(c, o, { type: "lowpass", d: .7, f: 2800, to: 120, g: .8 }); }],
    thunder: [2.6, (c, o) => { noise(c, o, { type: "highpass", d: .14, f: 1800, g: .5 }); noise(c, o, { type: "lowpass", t: .05, d: 2.4, f: 700, to: 60, g: 1 }); }],
    door: [1.5, (c, o) => { noise(c, o, { type: "lowpass", d: 1.1, a: .15, f: 260, to: 120, g: 1 }); tone(c, o, { type: "square", f: 66, to: 121, d: .75, a: .1, g: .14, lp: 800 }); tone(c, o, { type: "sawtooth", f: 210, to: 330, t: .12, d: .5, a: .15, g: .05, lp: 1300 }); tone(c, o, { f: 88, to: 34, t: .8, d: .6, g: .9 }); noise(c, o, { t: .8, d: .12, f: 500, g: .6 }); }],
    peek: [.14, (c, o) => { tone(c, o, { type: "triangle", f: 294, to: 392, d: .12, g: .1 }); noise(c, o, { type: "lowpass", d: .1, f: 400, g: .12 }); }],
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
  // quiet: for hover sounds, which must not pile up before the browser allows audio.
  async function play(name, quiet) {
    if (muted || !ctx || (quiet && ctx.state !== "running")) return;
    const buf = await render(name), s = ctx.createBufferSource();
    s.buffer = buf; s.playbackRate.value = rate(); s.connect(dry); s.connect(wet); s.start();
  }

  /* ---- background music: a 40-second ambient loop in two layers. The I switch drops the melody. ---- */
  const LEN = 40, TAIL = 6, MRATE = 24000;
  const CHORDS = [[45, 57, 60, 64, 71], [41, 57, 60, 64, 67], [48, 55, 59, 64, 67], [40, 55, 59, 62, 67], [38, 57, 60, 65, 69], [45, 57, 60, 64, 67], [41, 55, 60, 64, 69], [40, 56, 59, 62, 64]];
  const TUNE = [[76, 1.2], [71, 3.1], [72, 6.2], [67, 8.1], [74, 11.2], [79, 12.5], [71, 15], [69, 20.6], [72, 21.9], [77, 23.1], [76, 26.2], [72, 28.1], [69, 31.2], [67, 32.5], [68, 36.2], [71, 38.1]];
  const LAYERS = {
    base(c, o, t) {
      const soft = [520, 650, 780, 910].map(f => { const q = c.createBiquadFilter(); q.type = "lowpass"; q.frequency.value = f; q.connect(o); return q; });
      CHORDS.forEach((ch, i) => {
        const at = t + i * 5;
        ch.slice(1).forEach((n, j) => [-5, 6].forEach(cents => { tone(c, soft[j], { type: "sawtooth", f: hz(n), t: at, d: 7.5, a: 2.2, g: .03 }).detune.value = cents; }));
        tone(c, o, { f: hz(ch[0] - 12), t: at, d: 5.4, a: .5, g: .2 }); tone(c, o, { type: "triangle", f: hz(ch[0]), t: at, d: 5, a: .6, g: .06 });
        for (const b of [0, .32, 2.5, 2.82]) tone(c, o, { f: 74, to: 40, t: at + b, d: .4, a: .02, g: b % 2.5 ? .13 : .2 }); // slow heartbeat
      });
      const dust = c.createBuffer(1, LEN * c.sampleRate, c.sampleRate), x = dust.getChannelData(0), d = c.createBufferSource();
      for (let i = 0; i < 110; i++) { const p = Math.random() * (x.length - 60) | 0, g = .01 + Math.random() * .035; for (let k = 0; k < 50; k++) x[p + k] = (Math.random() * 2 - 1) * g * (1 - k / 50); }
      d.buffer = dust; d.connect(o); d.start(t); // vinyl dust
    },
    lead(c, o, t) {
      TUNE.forEach(([n, at]) => [0, .625, 1.25, 1.875].forEach((echo, k) => {
        const g = .13 * .5 ** k; tone(c, o, { type: "triangle", f: hz(n), t: t + at + echo, d: 1.8, a: .02, g }); tone(c, o, { f: hz(n + 12), t: t + at + echo, d: .8, a: .01, g: g * .35 });
      }));
    }
  };
  // Renders one pass plus its tail, then folds the tail onto the start so the loop has no gap.
  async function layer(name) {
    const n = LEN * MRATE, c = new OfflineAudioContext(1, n + TAIL * MRATE, MRATE);
    LAYERS[name](c, c.destination, 0);
    const x = (await c.startRendering()).getChannelData(0), out = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: MRATE }), y = out.getChannelData(0);
    y.set(x.subarray(0, n)); for (let i = n; i < x.length; i++) y[i - n] += x[i];
    return out;
  }
  let src = [], tune, ducked = false;
  const volume = (t = .6) => band.gain.setTargetAtTime(ducked ? 0 : .7, ctx.currentTime, t);
  async function music() {
    boot();
    tune = ctx.createGain(); tune.connect(band); applyMode(); follow();
    let began;
    // The pads start the moment they are ready; the melody joins in step.
    await Promise.all([["base", band], ["lead", tune]].map(async ([name, to]) => {
      const buffer = await layer(name); began ??= ctx.currentTime + .05;
      const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate(); s.connect(to);
      const at = Math.max(began, ctx.currentTime + .05); s.start(at, (at - began) % LEN);
      if (!src.length) { volume(.8); wake(); } src.push(s);
    }));
  }
  // Browsers hold audio until the visitor's first click, tap or key press. Where autoplay is
  // allowed this starts straight away; otherwise the first press anywhere starts it.
  const wake = () => { if (ctx && ctx.state !== "running" && !document.hidden) ctx.resume(); };
  for (const type of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) addEventListener(type, wake, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) ctx?.suspend(); else wake(); });

  function follow() {
    meter.getByteFrequencyData(bins);
    let s = 0; for (let i = 0; i < 10; i++) s += bins[i];
    HG.level += (Math.max(0, Math.min(1, (s / 10 - 90) / 150)) - HG.level) * .12;
    requestAnimationFrame(follow);
  }
  function applyMode() {
    if (!ctx) return;
    wet.gain.setTargetAtTime(HG.reverb ? .5 : 0, ctx.currentTime, .05);
    dry.gain.setTargetAtTime(HG.reverb ? .8 : 1, ctx.currentTime, .05);
    src.forEach(s => s.playbackRate.setTargetAtTime(rate(), ctx.currentTime, .25));
    tune?.gain.setTargetAtTime(HG.instrumental ? 0 : 1, ctx.currentTime, .2);
  }
  function setMuted(m) {
    muted = m; try { localStorage.setItem("hg-muted", m ? "1" : "0"); } catch {}
    if (ctx) master.gain.setTargetAtTime(m ? 0 : .8, ctx.currentTime, .03);
  }
  HG.audio = {
    play, applyMode, setMuted, get muted() { return muted; },
    get state() { return { ctx: ctx?.state, layers: src.length, volume: band?.gain.value }; },
    duck(on) { ducked = on; if (ctx) volume(on ? .15 : .8); }
  };
  if (globalThis.AudioContext) music().catch(err => console.warn("Music unavailable:", err));
  else HG.audio.play = async () => {};
})();
