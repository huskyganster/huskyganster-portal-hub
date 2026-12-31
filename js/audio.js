// v3.3.0  Every sound here is synthesised in the browser. No samples, no copyrighted audio.
(() => {
  const HG = globalThis.HG;
  const RATE = 44100;
  let ctx, master, dry, wet, band, fxBus, meter, bins;
  let muted = false;
  try { muted = localStorage.getItem("hg-muted") === "1"; } catch {}

  const curve = v => (v / 70) ** 1.6; // slider position to loudness: 70 is the normal level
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
      fxBus = ctx.createGain(); fxBus.gain.value = curve(HG.settings.sfx); fxBus.connect(dry); fxBus.connect(wet);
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
    blip: [.09, (c, o) => { tone(c, o, { f: 587, to: 660, d: .08, a: .012, g: .09 }); tone(c, o, { type: "triangle", f: 294, d: .07, a: .01, g: .04 }); }],
    crunch: [.75, (c, o) => [0, .24, .5].forEach((t, i) => { noise(c, o, { t, d: .09, f: 2300 - i * 400, q: .8, g: .5 }); noise(c, o, { t: t + .03, d: .06, type: "lowpass", f: 700, g: .4 }); })],
    slurp: [.8, (c, o) => { noise(c, o, { d: .6, a: .2, f: 700, to: 2600, q: 5, g: .5 }); tone(c, o, { f: 240, to: 620, t: .55, d: .18, g: .18 }); }],
    drip: [.3, (c, o) => { tone(c, o, { type: "triangle", f: 700, to: 220, d: .22, g: .25 }); noise(c, o, { t: .12, d: .08, f: 500, g: .4 }); }],
    jump: [.22, (c, o) => { tone(c, o, { type: "square", f: 240, to: 560, d: .16, g: .09, lp: 2600 }); tone(c, o, { type: "triangle", f: 240, to: 560, d: .18, g: .2 }); }],
    coin: [.4, (c, o) => { tone(c, o, { type: "triangle", f: 880, d: .1, g: .2 }); tone(c, o, { type: "triangle", f: 1318, t: .07, d: .3, g: .2 }); tone(c, o, { f: 2637, t: .07, d: .2, g: .05 }); }],
    stomp: [.3, (c, o) => { tone(c, o, { type: "square", f: 300, to: 70, d: .16, g: .22, lp: 1800 }); noise(c, o, { d: .1, f: 500, g: .6 }); }],
    hurt: [.7, (c, o) => { tone(c, o, { type: "triangle", f: 440, to: 110, d: .5, g: .35 }); tone(c, o, { type: "square", f: 330, to: 82, t: .05, d: .45, g: .1, lp: 1200 }); }],
    win: [2.2, (c, o) => [60, 63, 67, 70, 75, 79].forEach((n, i) => { tone(c, o, { type: "triangle", f: hz(n + 12), t: i * .11, d: 1.4, g: .16 }); tone(c, o, { f: hz(n + 24), t: i * .11, d: .8, g: .06 }); })],
    pop: [.2, (c, o) => { tone(c, o, { f: 380, to: 1250, d: .09, g: .3 }); noise(c, o, { d: .04, f: 2600, g: .25 }); }],
    // garage, stairs and building site
    shutter: [1.4, (c, o) => { for (let i = 0; i < 13; i++) { noise(c, o, { t: i * .075, d: .06, f: 900 + i * 60, q: 1.4, g: .45 }); tone(c, o, { type: "square", f: 90 + i * 5, t: i * .075, d: .05, g: .07, lp: 700 }); } tone(c, o, { f: 80, to: 40, t: 1, d: .3, g: .8 }); noise(c, o, { t: 1, d: .12, f: 600, g: .6 }); }],
    steps: [1.1, (c, o) => { for (let i = 0; i < 5; i++) { noise(c, o, { type: "lowpass", t: i * .19, d: .1, f: 420 + i * 60, g: .7 }); tone(c, o, { f: 92 + i * 9, to: 60, t: i * .19, d: .1, g: .4 }); } }],
    clank: [.5, (c, o) => { [1, 2.76, 5.4].forEach((m, i) => tone(c, o, { type: "triangle", f: 620 * m, d: .32 / (i + 1), a: .001, g: .11 / (i + 1) })); noise(c, o, { type: "highpass", d: .03, f: 4000, g: .15 }); }],
    drawer: [.8, (c, o) => { noise(c, o, { d: .35, a: .1, f: 1500, to: 2600, q: 1.2, g: .3 }); for (let i = 0; i < 6; i++) tone(c, o, { type: "triangle", f: 1400 + i * 377 % 1500, t: .22 + i * .055, d: .12, a: .001, g: .09 }); noise(c, o, { t: .6, d: .08, f: 420, g: .7 }); }],
    turbo: [1.9, (c, o) => { tone(c, o, { f: 700, to: 3400, d: 1.2, a: .3, g: .09 }); noise(c, o, { d: 1.2, a: .4, f: 1200, to: 5200, q: 4, g: .3 }); noise(c, o, { t: 1.2, d: .5, a: .01, f: 3800, to: 700, q: 1.5, g: .5 }); }],
    wobble: [1, (c, o) => { for (let i = 0; i < 6; i++) tone(c, o, { f: 150 - i * 9, to: 82, t: i * .13, d: .12, g: .5 - i * .07 }); noise(c, o, { type: "lowpass", d: .8, f: 300, g: .3 }); }],
    cough: [1.9, (c, o) => [0, .3, .52, 1].forEach((t, i) => { tone(c, o, { type: "sawtooth", f: 62 + i * 6, to: 40, t, d: i === 3 ? .8 : .18, g: .4, lp: 420 }); noise(c, o, { type: "lowpass", t, d: i === 3 ? .7 : .15, f: 700, to: 160, g: .7 }); })],
    hiss: [1.6, (c, o) => { noise(c, o, { type: "highpass", d: 1.1, a: .03, f: 3600, g: .3 }); tone(c, o, { f: 70, to: 110, d: 1, a: .2, g: .3 }); [1.15, 1.3, 1.4].forEach((t, i) => tone(c, o, { type: "triangle", f: 900 - i * 140, t, d: .13, a: .001, g: .14 })); }],
    rattle: [.7, (c, o) => { for (let i = 0; i < 7; i++) { noise(c, o, { t: i * .075, d: .05, f: 380 + (i % 2) * 260, q: 1.5, g: .8 }); tone(c, o, { type: "triangle", f: 130 + (i % 2) * 40, t: i * .075, d: .06, g: .3 }); } }],
    engine: [1.9, (c, o) => { for (let i = 0; i < 4; i++) noise(c, o, { t: i * .1, d: .06, f: 300, g: .5 }); [1, 2, 3.02].forEach((m, i) => { tone(c, o, { type: "sawtooth", f: 46 * m, to: 104 * m, t: .42, d: .5, a: .05, g: .2 / (i + 1), lp: 700 }); tone(c, o, { type: "sawtooth", f: 104 * m, to: 50 * m, t: .85, d: 1, a: .02, g: .2 / (i + 1), lp: 560 }); }); }],
    // racer
    nitro: [1.4, (c, o) => { noise(c, o, { d: 1.3, a: .06, f: 500, to: 3600, q: .8, g: .75 }); tone(c, o, { type: "sawtooth", f: 90, to: 420, d: 1, a: .05, g: .14, lp: 1500 }); }],
    shift: [.24, (c, o) => { noise(c, o, { type: "lowpass", d: .09, f: 700, g: .5 }); noise(c, o, { t: .07, d: .15, f: 2800, to: 1200, q: 2, g: .22 }); }],
    skid: [.6, (c, o) => { tone(c, o, { type: "sawtooth", f: 860, to: 700, d: .5, a: .04, g: .05, lp: 2400 }); noise(c, o, { d: .5, a: .04, f: 1500, q: 5, g: .4 }); }],
    crash: [1.3, (c, o) => { noise(c, o, { type: "lowpass", d: .6, f: 3400, to: 200, g: 1 }); tone(c, o, { f: 130, to: 36, d: .7, g: .8 }); for (let i = 0; i < 7; i++) tone(c, o, { type: "triangle", f: 1500 + i * 631 % 2300, t: .08 + i * .07, d: .14, a: .001, g: .07 }); }],
    pass: [.5, (c, o) => { noise(c, o, { d: .45, a: .14, f: 1500, to: 480, q: 1.4, g: .5 }); tone(c, o, { type: "sawtooth", f: 210, to: 128, d: .4, a: .1, g: .07, lp: 700 }); }],
    horn: [.6, (c, o) => { [392, 494].forEach(f => tone(c, o, { type: "square", f, to: f * .93, d: .5, a: .02, g: .06, lp: 1500 })); }],
    // room games
    box: [1.9, (c, o) => { tone(c, o, { f: 523, d: 1.7, a: .003, g: .3 }); tone(c, o, { f: 1569, d: .5, a: .002, g: .07 }); tone(c, o, { f: 2824, d: .14, a: .002, g: .03 }); }],
    laser: [.16, (c, o) => tone(c, o, { type: "square", f: 1150, to: 260, d: .13, g: .06, lp: 3200 })],
    boom: [.6, (c, o) => { noise(c, o, { type: "lowpass", d: .45, f: 1800, to: 120, g: .7 }); tone(c, o, { type: "square", f: 160, to: 40, d: .3, g: .16, lp: 900 }); }],
    bark: [.3, (c, o) => { tone(c, o, { type: "sawtooth", f: 330, to: 190, d: .13, a: .01, g: .26, lp: 1500 }); noise(c, o, { d: .1, f: 900, q: 1, g: .3 }); }],
    link: [.35, (c, o) => { tone(c, o, { type: "triangle", f: 494, d: .09, a: .001, g: .18 }); tone(c, o, { type: "triangle", f: 740, t: .05, d: .2, a: .001, g: .14 }); noise(c, o, { type: "highpass", d: .03, f: 3500, g: .12 }); }],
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
  async function play(name, quiet, pitch = 1) {
    if (muted || !ctx || (quiet && ctx.state !== "running")) return;
    const buf = await render(name), s = ctx.createBufferSource();
    s.buffer = buf; s.playbackRate.value = rate() * pitch; s.connect(fxBus); s.start();
  }

  /* ---- background music: a cold, dreamy 56-second loop in two layers, written for this site.
     Airy pads, sub, wind and vinyl dust below; icy bells above. The I switch drops the bells. ---- */
  const BAR = 7, LEN = BAR * 8, TAIL = 9, MRATE = 24000;
  const CHORDS = [[44, 60, 63, 67, 70], [43, 58, 62, 65, 69], [41, 60, 63, 67, 68], [46, 58, 63, 65, 72], [44, 60, 63, 67, 74], [48, 58, 63, 67, 70], [41, 56, 63, 67, 72], [39, 58, 62, 65, 67]];
  const BELLS = [[79, .9], [82, 2.6], [87, 4.4], [77, 8.3], [81, 10.9], [75, 15.2], [84, 16.9], [79, 19.4], [77, 23.6], [70, 25.7], [86, 29.1], [82, 30.8], [79, 33.3], [87, 37.4], [75, 39.9], [84, 43.7], [80, 45.4], [72, 47.8], [74, 50.6], [77, 52.3]];
  const LAYERS = {
    base(c, o) {
      const pan = [-.7, .7].map(p => { const n = c.createStereoPanner(); n.pan.value = p; n.connect(o); return n; });
      const air = pan.map((p, side) => { const q = c.createBiquadFilter(); q.type = "lowpass"; q.Q.value = .4; q.frequency.value = side ? 950 : 1100; q.connect(p); return q; });
      CHORDS.forEach((ch, i) => {
        const at = i * BAR;
        ch.slice(1).forEach((n, j) => [-7, 7].forEach((cents, side) => {
          tone(c, air[side], { type: "sawtooth", f: hz(n), t: at, d: BAR * 1.75, a: 3, g: .022 }).detune.value = cents + j;
          if (j > 1) tone(c, pan[1 - side], { f: hz(n + 12), t: at + .8, d: BAR * 1.5, a: 3.4, g: .012 }).detune.value = -cents; // frost on top
        }));
        tone(c, o, { f: hz(ch[0] - 12), t: at, d: BAR * 1.3, a: 1.4, g: .15 });
        tone(c, o, { type: "triangle", f: hz(ch[0]), t: at, d: BAR * 1.2, a: 1.8, g: .04 });
      });
      // Wind swells that fall silent where the loop joins, then vinyl dust.
      const hiss = c.createBuffer(1, LEN * MRATE, MRATE), x = hiss.getChannelData(0), dust = c.createBuffer(1, LEN * MRATE, MRATE), y = dust.getChannelData(0);
      for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.sin(i / x.length * Math.PI * 4) ** 2;
      for (let i = 0; i < 90; i++) { const p = Math.random() * (y.length - 60) | 0, g = .006 + Math.random() * .02; for (let k = 0; k < 50; k++) y[p + k] = (Math.random() * 2 - 1) * g * (1 - k / 50); }
      const wind = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), d = c.createBufferSource();
      wind.buffer = hiss; f.type = "bandpass"; f.frequency.value = 620; f.Q.value = .8; g.gain.value = .035; wind.connect(f).connect(g).connect(pan[0]); wind.start();
      d.buffer = dust; d.connect(o); d.start();
    },
    lead(c, o) {
      BELLS.forEach(([n, at], i) => [0, .9, 1.8].forEach((echo, k) => {
        const p = c.createStereoPanner(), g = .06 * .45 ** k, t = at + echo; p.pan.value = ((i + k) % 2 ? .55 : -.55); p.connect(o);
        tone(c, p, { f: hz(n), t, d: 3.4, a: .03, g }); tone(c, p, { f: hz(n) * 2.004, t, d: 1.6, a: .02, g: g * .3 }); tone(c, p, { f: hz(n - 12), t, d: 2.6, a: .08, g: g * .5 });
      }));
    }
  };
  // A long, dark hall, baked into the music so it stays washed out even with the R switch off.
  function hall(c) {
    const n = 4 * MRATE, b = c.createBuffer(2, n, MRATE), v = c.createConvolver();
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let s = 0; for (let i = 0; i < n; i++) { s += ((Math.random() * 2 - 1) - s) * .35; d[i] = s * Math.min(1, i / 900) * (1 - i / n) ** 2.6; } }
    v.buffer = b; return v;
  }
  // Renders one pass plus its tail, then folds the tail onto the start so the loop has no gap.
  async function layer(name) { return loop(LAYERS[name], LEN, .55, .75); }
  async function loop(paint, sec, dryness, washing) {
    const n = Math.round(sec * MRATE), c = new OfflineAudioContext(2, n + TAIL * MRATE, MRATE), mix = c.createGain(), clear = c.createGain(), wash = c.createGain();
    clear.gain.value = dryness; wash.gain.value = washing; mix.connect(clear).connect(c.destination); mix.connect(hall(c)).connect(wash).connect(c.destination);
    paint(c, mix);
    const full = await c.startRendering(), out = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: MRATE });
    for (let ch = 0; ch < 2; ch++) { const x = full.getChannelData(ch), y = out.getChannelData(ch); y.set(x.subarray(0, n)); for (let i = n; i < x.length; i++) y[i - n] += x[i]; }
    return out;
  }
  /* ---- instruments for js/scores.js ---- */
  const KIT = {
    tone, noise, hz,
    pad(c, o, notes, t, d, g, lp) { notes.forEach((n, j) => [-6, 6].forEach(cents => { tone(c, o, { type: "sawtooth", f: hz(n), t, d, a: Math.min(1.2, d * .3), g, lp }).detune.value = cents + j; })); },
    keys(c, o, n, t, d, g) { tone(c, o, { f: hz(n), t, d, a: .008, g }); tone(c, o, { type: "triangle", f: hz(n), t, d: d * .6, a: .006, g: g * .4, lp: 1800 }); tone(c, o, { f: hz(n) * 4, t, d: .12, g: g * .12 }); },
    box(c, o, n, t, g) { tone(c, o, { f: hz(n), t, d: 1.9, a: .003, g }); tone(c, o, { f: hz(n) * 3, t, d: .5, a: .002, g: g * .22 }); tone(c, o, { f: hz(n) * 5.4, t, d: .14, a: .002, g: g * .1 }); },
    pluck(c, o, n, t, g) { tone(c, o, { type: "triangle", f: hz(n), t, d: .32, a: .003, g }); tone(c, o, { type: "square", f: hz(n), t, d: .1, a: .002, g: g * .25, lp: 2400 }); },
    bass(c, o, n, t, d, g) { tone(c, o, { f: hz(n), t, d, a: .01, g }); tone(c, o, { type: "triangle", f: hz(n), t, d: d * .8, a: .01, g: g * .4, lp: 500 }); },
    saw(c, o, n, t, d, g, lp) { [-5, 5].forEach(cents => { tone(c, o, { type: "sawtooth", f: hz(n), t, d, a: .01, g: g * .6, lp }).detune.value = cents; }); },
    chip(c, o, n, t, d, g, lp) { tone(c, o, { type: "square", f: hz(n), t, d, a: .003, g, lp }); },
    kick(c, o, t, g) { tone(c, o, { f: 118, to: 42, t, d: .3, g }); },
    snare(c, o, t, g) { noise(c, o, { t, d: .16, f: 1900, q: .7, g }); tone(c, o, { type: "triangle", f: 210, to: 130, t, d: .1, g: g * .6 }); },
    hat(c, o, t, g) { noise(c, o, { t, type: "highpass", d: .045, f: 7000, g }); },
    wind(c, o, sec, g) { const n = Math.round(sec * MRATE), b = c.createBuffer(1, n, MRATE), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.sin(i / n * Math.PI * 3) ** 2; const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = b; f.type = "bandpass"; f.frequency.value = 560; f.Q.value = .8; v.gain.value = g; s.connect(f).connect(v).connect(o); s.start(); },
    dust(c, o, sec) { const n = Math.round(sec * MRATE), b = c.createBuffer(1, n, MRATE), y = b.getChannelData(0); for (let i = 0; i < sec * 1.6; i++) { const p = Math.random() * (n - 60) | 0, g = .006 + Math.random() * .02; for (let k = 0; k < 50; k++) y[p + k] = (Math.random() * 2 - 1) * g * (1 - k / 50); } const s = c.createBufferSource(); s.buffer = b; s.connect(o); s.start(); }
  };
  // Every extra track is brought to the same loudness, so rooms and levels never jump in volume.
  const LOUD = .055, made = {};
  function track(id) {
    return made[id] ||= (async () => {
      const m = HG.SCORES[id], b = 60 / m.bpm, sec = m.bars * m.per * b;
      const base = await loop((c, o) => m.base(KIT, c, o, b), sec, .9, m.wash), lead = await loop((c, o) => m.lead(KIT, c, o, b), sec, .9, m.wash);
      const x = base.getChannelData(0), y = lead.getChannelData(0); let sum = 0, peak = 0, p = 0, q = 0;
      for (let i = 0; i < x.length; i++) { p += x[i] * x[i]; q += y[i] * y[i]; }
      const tuneUp = (m.tune ?? .55) * Math.sqrt(p / q); // the melody sits just under the backing
      for (let i = 0; i < x.length; i++) { const v = x[i] + y[i] * tuneUp; sum += v * v; peak = Math.max(peak, Math.abs(v)); }
      return { base, lead, sec, tuneUp, gain: Math.min(LOUD / Math.sqrt(sum / x.length), .6 / peak) };
    })().catch(err => { delete made[id]; throw err; });
  }
  /* ---- the racer's engine: one long sound that is bent every frame ---- */
  function motor() {
    if (!ctx) return null;
    const out = ctx.createGain(), lp = ctx.createBiquadFilter(), osc = [1, 2.01, .5].map((m, i) => { const s = ctx.createOscillator(), g = ctx.createGain(); s.type = i === 2 ? "triangle" : "sawtooth"; g.gain.value = [.5, .22, .6][i]; s.connect(g).connect(lp); s.start(); return [s, m]; });
    lp.type = "lowpass"; lp.Q.value = 2; out.gain.value = 0; lp.connect(out).connect(fxBus);
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    const air = ctx.createBufferSource(), f = ctx.createBiquadFilter(), wind = ctx.createGain(); air.buffer = b; air.loop = true; f.type = "bandpass"; f.Q.value = .7; wind.gain.value = 0; air.connect(f).connect(wind).connect(fxBus); air.start();
    const to = (p, v, t = .05) => p.setTargetAtTime(v, ctx.currentTime, t);
    return {
      // rpm and speed run from 0 to 1; gas is 0 or 1; tone is the biome's wind, in hertz
      set(rpm, speed, gas, tone) { osc.forEach(([s, m]) => to(s.frequency, (44 + rpm * 128) * m)); to(lp.frequency, 260 + rpm * 900 + gas * 500); to(out.gain, .055 + rpm * .035 + gas * .03, .08); to(wind.gain, speed * speed * .1, .2); to(f.frequency, tone, .8); },
      hush() { to(out.gain, 0, .1); to(wind.gain, 0, .1); },
      stop() { this.hush(); setTimeout(() => { osc.forEach(([s]) => s.stop()); air.stop(); out.disconnect(); wind.disconnect(); }, 700); }
    };
  }
  /* ---- scenes: which track is playing. null is the site's own music. ---- */
  let wanted = null, playing = null, mainBus, mixLead = 1, mixRate = 1;
  const fade = (p, to, t) => p.setTargetAtTime(to, ctx.currentTime, t);
  async function scene(id) {
    if (!ctx || wanted === id) return; wanted = id; mixLead = mixRate = 1;
    let t = null;
    if (id) { try { t = await track(id); } catch (err) { console.warn("Track unavailable:", err); } if (wanted !== id) return; }
    const old = playing; playing = null;
    if (old) { fade(old.bus.gain, 0, .5); old.src.forEach(s => s.stop(ctx.currentTime + 3)); setTimeout(() => old.bus.disconnect(), 3400); }
    if (mainBus) fade(mainBus.gain, t ? 0 : 1, .5);
    if (!t) return;
    const bus = ctx.createGain(), lead = ctx.createGain(), at = ctx.currentTime + .06; bus.gain.value = 0; lead.gain.value = mixLead * t.tuneUp; lead.connect(bus); bus.connect(band); fade(bus.gain, t.gain, .5);
    playing = { id, bus, lead, at, sec: t.sec, gain: t.gain, tuneUp: t.tuneUp, src: [[t.base, bus], [t.lead, lead]].map(([buffer, to]) => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = mixRate; s.connect(to); s.start(at); return s; }) };
  }
  // How loud the melody is and how fast the track runs, for sleepy rooms and tall trees.
  function mix(lead, rate = 1) { if (lead === mixLead && rate === mixRate) return; mixLead = lead; mixRate = rate; if (playing) { fade(playing.lead.gain, lead * playing.tuneUp, .6); playing.src.forEach(s => fade(s.playbackRate, rate, .6)); } }
  function dip() { if (!playing) return; const g = playing.bus.gain, n = ctx.currentTime; g.cancelScheduledValues(n); g.setTargetAtTime(playing.gain * .25, n, .08); g.setTargetAtTime(playing.gain, n + 1.6, .5); }

  let src = [], tune, ducked = false;
  const volume = (t = .6) => band.gain.setTargetAtTime(ducked ? 0 : 1.25 * curve(HG.settings.music), ctx.currentTime, t);
  async function music() {
    boot();
    mainBus = ctx.createGain(); mainBus.gain.value = playing ? 0 : 1; mainBus.connect(band); tune = ctx.createGain(); tune.connect(mainBus); applyMode(); follow();
    let began;
    // The pads start the moment they are ready; the melody joins in step.
    await Promise.all([["base", mainBus], ["lead", tune]].map(async ([name, to]) => {
      const buffer = await layer(name); began ??= ctx.currentTime + .05;
      const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate(); s.connect(to);
      const at = Math.max(began, ctx.currentTime + .05); s.start(at, (at - began) % LEN);
      if (!src.length) { volume(1.6); wake(); } src.push(s);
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
    get state() { return { ctx: ctx?.state, layers: src.length, volume: band?.gain.value, sfx: fxBus?.gain.value }; },
    layer, track, // let tests inspect the music
    scene, mix, dip, motor, prepare(id) { if (ctx) track(id).catch(() => {}); },
    get scene_() { return playing && { id: playing.id, bus: playing.bus.gain.value, lead: playing.lead.gain.value, main: mainBus?.gain.value }; },
    // Seconds into the running track, or null.
    clock(id) { return playing?.id === id && ctx.state === "running" ? Math.max(0, ctx.currentTime - playing.at) : null; },
    levels() { if (ctx) { volume(.08); fxBus.gain.setTargetAtTime(curve(HG.settings.sfx), ctx.currentTime, .03); } },
    duck(on) { ducked = on; if (ctx) volume(on ? .15 : .8); }
  };
  if (globalThis.AudioContext) music().catch(err => console.warn("Music unavailable:", err));
  else Object.assign(HG.audio, { play: async () => {}, scene() {}, prepare() {}, motor: () => null });
})();
