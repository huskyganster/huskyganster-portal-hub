// v1.1.0  Extra background tracks, all written for this site: Aurora's lullaby, one per game level, the garage radio and the night drive.
// Each has two layers. b is one beat in seconds; k holds the instruments from audio.js.
(() => {
  const HG = globalThis.HG;
  // Walks a list of patterns, one per bar. A digit picks a note of that bar's chord, + lifts it an octave, anything else rests.
  function play(chords, bars, pats, b, per, hit, up = 0) {
    for (let i = 0; i < bars; i++) {
      const ch = chords[i % chords.length], p = pats[i % pats.length].replace(/\s/g, ""); let at = 0;
      for (let k = 0; k < p.length; k++) { if (p[k] === "+") continue; if (/\d/.test(p[k])) hit(ch[p[k] % ch.length] + up + (p[k + 1] === "+" ? 12 : 0), i * per * b + at * b / 2, at); at++; }
    }
  }
  const each = (bars, per, b, fn) => { for (let i = 0; i < bars; i++) fn(i, i * per * b); };
  const drums = (k, c, o, bars, b, kick, snare, hat, g = 1) => each(bars, 4, b, (i, t) => { for (let s = 0; s < 8; s++) { const at = t + s * b / 2; if (kick[s] === "x") k.kick(c, o, at, .42 * g); if (snare[s] === "x") k.snare(c, o, at, .16 * g); if (hat[s] === "x") k.hat(c, o, at, (s % 2 ? .05 : .035) * g); } });

  HG.SCORES = {
    // 3/4 time: music box over warm pads, a clock, and snow against the window.
    lullaby: { bpm: 66, per: 3, tune: .85, bars: 16, wash: .7, chords: [[56, 60, 63, 67, 72], [53, 60, 63, 68, 72], [49, 56, 60, 65, 68], [51, 58, 61, 63, 70], [56, 60, 63, 70, 72], [48, 55, 58, 63, 67], [49, 56, 61, 65, 72], [51, 58, 63, 67, 70]],
      base(k, c, o, b) { each(16, 3, b, (i, t) => { const ch = this.chords[i % 8]; k.pad(c, o, ch.slice(0, 4), t, b * 5, .016, 700); k.tone(c, o, { f: k.hz(ch[0] - 12), t, d: b * 3.4, a: .5, g: .09 }); for (let j = 0; j < 3; j++) k.noise(c, o, { t: t + j * b, d: .025, f: j ? 2600 : 3300, q: 6, g: .05 }); }); k.wind(c, o, 48 * b, .05); k.dust(c, o, 48 * b); },
      lead(k, c, o, b) { play(this.chords, 16, ["4.3.2.", "3.4..2", "4+.4.3.", "2.3...", "4.2.3.", "4..3.2", "3.4.4+.", "3....."], b, 3, (n, t, s) => k.box(c, o, n + 12, t, s ? .07 : .09)); } },
    // 84 beats a minute, the same beat the platforms move to.
    music: { bpm: 84, per: 4, bars: 16, wash: .28, chords: [[53, 60, 63, 67, 72], [49, 56, 60, 65, 68], [56, 60, 63, 67, 70], [51, 58, 62, 65, 67]],
      base(k, c, o, b) { drums(k, c, o, 16, b, "x..x.x..", "..x...x.", "xxxxxxxx"); each(16, 4, b, (i, t) => { const ch = this.chords[i % 4]; ch.slice(1).forEach(n => [0, 2.5].forEach(s => k.keys(c, o, n, t + s * b, b * 1.6, .045))); [0, 1.5, 2.5].forEach(s => k.bass(c, o, ch[0] - 12, t + s * b, b * 1.1, .24)); }); k.dust(c, o, 64 * b); },
      lead(k, c, o, b) { play(this.chords, 16, ["..4.3.2.", "3...2...", "..2.3.4.", "4+...4...", "4.4.3...", "..2.3...", "3.2.3.4.", "........"], b, 4, (n, t) => k.keys(c, o, n + 12, t, b * 1.3, .07)); } },
    gaming: { bpm: 138, per: 4, bars: 16, wash: .12, chords: [[45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]],
      base(k, c, o, b) { drums(k, c, o, 16, b, "x...x.x.", "..x...x.", ".x.x.x.x", .8); play(this.chords, 16, ["0.000.00"], b, 4, (n, t) => k.chip(c, o, n - (n > 44 ? 12 : 0), t, b * .42, .07, 900)); each(16, 4, b, (i, t) => { if (i % 4 === 3) for (let j = 0; j < 6; j++) k.chip(c, o, 60 + j * 7 % 24, t + (3 + j / 6) * b, .04, .03, 4000); }); },
      lead(k, c, o, b) { play(this.chords, 16, ["1234321.", "1.34.3.2", "4321234+.", "2.3.4..."], b, 4, (n, t) => k.chip(c, o, n + 12, t, b * .4, .045, 3200)); } },
    tiktok: { bpm: 104, per: 4, bars: 16, wash: .3, chords: [[50, 57, 62, 65, 69], [46, 58, 62, 65, 70], [53, 57, 60, 65, 69], [48, 55, 60, 64, 67]],
      base(k, c, o, b) { drums(k, c, o, 16, b, "x.x.x.x.", "..x...x.", ".x.x.x.x", .85); play(this.chords, 16, ["00000000"], b, 4, (n, t) => k.saw(c, o, n - 12, t, b * .45, .085, 520)); each(16, 4, b, (i, t) => k.pad(c, o, this.chords[i % 4].slice(1), t, b * 4.6, .016, 1300)); },
      lead(k, c, o, b) { play(this.chords, 16, ["4...3...", "..2.3.4.", "4+...4...", "3...2..."], b, 4, (n, t) => { k.saw(c, o, n + 12, t, b * 1.5, .05, 2200); k.saw(c, o, n + 12, t + b * .75, b, .018, 1600); }); } },
    roblox: { bpm: 116, per: 4, bars: 16, wash: .18, chords: [[48, 60, 64, 67, 72], [45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [43, 55, 59, 62, 67]],
      base(k, c, o, b) { drums(k, c, o, 16, b, "x...x...", "..x...x.", "x.xxx.xx", .7); play(this.chords, 16, ["0..0.0.."], b, 4, (n, t) => k.bass(c, o, n - 12, t, b * .6, .24)); play(this.chords, 16, [".2.3.2.3"], b, 4, (n, t) => k.pluck(c, o, n, t, .07)); },
      lead(k, c, o, b) { play(this.chords, 16, ["1+.3.4.3.", "2.34..2.", "4.4+.4.3.", "2.3.2..."], b, 4, (n, t) => k.pluck(c, o, n + 12, t, .1)); } },
    discord: { bpm: 92, per: 4, bars: 16, wash: .3, chords: [[51, 58, 62, 65, 67], [48, 58, 60, 63, 67], [56, 60, 63, 67, 72], [46, 58, 62, 65, 68]],
      base(k, c, o, b) { drums(k, c, o, 16, b, "x....x..", "..x...x.", "x.x.x.x.", .75); each(16, 4, b, (i, t) => { const ch = this.chords[i % 4]; k.pad(c, o, ch.slice(1), t, b * 4.6, .015, 900); [0, 2.5].forEach(s => k.bass(c, o, ch[0] - 12, t + s * b, b * 1.2, .24)); [1.25, 3.25, 3.75].forEach((s, j) => k.tone(c, o, { f: 420 + j * 130, to: 980 + j * 160, t: t + s * b, d: .07, g: .07 })); }); },
      lead(k, c, o, b) { play(this.chords, 16, ["2.4..3..", "..3.4.4+.", "4..3..2.", "3......."], b, 4, (n, t) => k.tone(c, o, { f: k.hz(n + 12), t, d: .5, a: .01, g: .1 })); } },
    about: { bpm: 72, per: 4, bars: 12, wash: .5, chords: [[53, 57, 60, 64, 67], [50, 57, 60, 65, 69], [46, 58, 62, 65, 69], [48, 58, 60, 64, 67]],
      base(k, c, o, b) { each(12, 4, b, (i, t) => { const ch = this.chords[i % 4]; k.pad(c, o, ch.slice(1), t, b * 5, .013, 800); ch.forEach((n, j) => k.keys(c, o, n, t + j * .06, b * 3.4, .055)); k.bass(c, o, ch[0] - 12, t, b * 3, .16); [1, 3].forEach(s => k.noise(c, o, { type: "lowpass", t: t + s * b, d: .07, f: 1500, g: .07 })); }); k.dust(c, o, 48 * b); },
      lead(k, c, o, b) { play(this.chords, 12, ["..4...3.", "4.3...2.", "..3.4...", "3......."], b, 4, (n, t) => k.keys(c, o, n + 12, t, b * 2, .08)); } },
    // The garage radio: slow, dusty and low.
    garage: { bpm: 76, per: 4, bars: 16, wash: .32, chords: [[50, 57, 60, 65, 69], [46, 57, 62, 65, 69], [43, 58, 62, 65, 70], [45, 55, 61, 64, 67]],
      base(k, c, o, b) { drums(k, c, o, 16, b, "x...xx..", "..x...x.", "xxxxxxxx", .85); each(16, 4, b, (i, t) => { const ch = this.chords[i % 4]; ch.slice(1).forEach((n, j) => k.keys(c, o, n, t + j * .03, b * 3, .045)); [0, 1.5, 3].forEach(s => k.bass(c, o, ch[0] - 12, t + s * b, b * 1.2, .24)); }); k.dust(c, o, 64 * b); },
      lead(k, c, o, b) { play(this.chords, 16, ["..3.4...", "4..3.2..", "..2.3.4+.", "4...3..."], b, 4, (n, t) => k.keys(c, o, n + 12, t, b * 1.6, .07)); } },
    race: { bpm: 122, per: 4, bars: 16, wash: .24, chords: [[45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [48, 55, 60, 64, 67], [40, 56, 59, 64, 68]],
      base(k, c, o, b) { drums(k, c, o, 16, b, "x.x.x.x.", "..x...x.", ".xxx.xxx", .95); play(this.chords, 16, ["0000+0000+"], b, 4, (n, t) => k.saw(c, o, n - 12, t, b * .42, .09, 620)); each(16, 4, b, (i, t) => k.pad(c, o, this.chords[i % 4].slice(1), t, b * 4.6, .017, 1500)); },
      lead(k, c, o, b) { play(this.chords, 16, ["4.4.3.4.", "2.3.4...", "4+.4.3.2.", "3...4..."], b, 4, (n, t) => { k.saw(c, o, n + 12, t, b * 1.1, .05, 2600); k.saw(c, o, n + 12, t + b * .75, b * .7, .018, 1800); }); } },
    // The bells come in as she climbs.
    linktree: { bpm: 80, per: 4, tune: .9, bars: 16, wash: .6, chords: [[49, 56, 61, 65, 68], [46, 58, 61, 65, 70], [54, 58, 61, 66, 70], [51, 56, 61, 63, 68]],
      base(k, c, o, b) { each(16, 4, b, (i, t) => { const ch = this.chords[i % 4]; k.pad(c, o, ch.slice(1), t, b * 5, .017, 900); k.tone(c, o, { f: k.hz(ch[0] - 12), t, d: b * 4, a: .3, g: .12 }); }); play(this.chords, 16, ["0.2.3.2."], b, 4, (n, t) => k.pluck(c, o, n, t, .07)); k.wind(c, o, 64 * b, .035); },
      lead(k, c, o, b) { play(this.chords, 16, ["4.3.4+.3.", "2.3.4.4+.", "4+.4.3.2.", "3.4....."], b, 4, (n, t) => k.box(c, o, n + 12, t, .1)); drums(k, c, o, 16, b, "x...x...", "........", ".x.x.x.x", .55); } }
  };
})();
