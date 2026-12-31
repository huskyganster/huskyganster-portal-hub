// v1.0.0  The room games: Text storm, Beat drop, Glitch hunters, Doom scroll, Fetch, Link up and Music box.
// Each one registers with js/arcade.js, which also explains the fields. The Mega obby is a level in js/levels.js.
(() => {
  const HG = globalThis.HG, A = HG.arcade, { C, box, heart, disc, poly, text, pixels, icon, aurora, sky, wrap } = A.art;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sfx = (n, p = 1) => HG.audio.play(n, false, p), still = () => HG.calm;
  const under = (g, plain) => g.touch ? (g.h > 330 ? 106 : 70) : plain; // room under the players for thumbs
  const stars = (g, n = 34) => { for (let i = 0; i < n; i++) if ((i * 7 + Math.floor(still() ? 0 : g.time * 1.5)) % 6) box(i % 3 ? "#8a6fc0" : C.pale, i * 97 % g.w, i * 53 % g.h, 1.5, 1.5); };
  const HUSKY = [["............k.k.", "............kkk.", ".k.........kkEkk", "k..........kwwwn", "kk..kkkkkkkkwww.", ".kkkkkkkkkkkww..", "..kkkkkkkkkww...", "..kkwwwwwwkk....", "..kk......kk....", "..w........w...."], ["............k.k.", "............kkk.", "k..........kkEkk", "k..........kwwwn", "kkk.kkkkkkkkwww.", "..kkkkkkkkkkww..", "..kkkkkkkkkww...", "..kkwwwwwwkk....", ".kk.k....k.kk...", "w...w....w...w.."]], FUR = { k: "#7a5cc4", w: C.pale, E: C.mid, n: C.mid };

  /* ================= Discord: Text storm ================= */
  const TEXTS = ["u up?", "gg", "brb", "lol", "where r u", "join vc", "new song??", "pls", "ok", "typing...", "hop on", "wyd", "one more game", "good morning", "???", "seen 2:14 am", "mute your mic", "same"];
  A.add("discord", { room: "discord", icon: "chat", title: "Text storm", blurb: "Messages are falling. Survive 60 seconds.", track: "discord", stick: true, pads: [["a", "Dash"]], unit: "points",
    how: "A and D to move, Space to dash. Dodge the texts, grab the hearts.", touch: "Move with the stick, tap Dash to slip through. Dodge the texts, grab the hearts.",
    reset(g) { g.x = g.w / 2; g.face = 1; g.run = 0; g.dash = 0; g.wait = 0; g.safe = 1; g.next = 1; g.drops = []; g.ping = 11; g.love = 3; },
    step(g, dt) {
      const k = g.keys, dir = (k.right ? 1 : 0) - (k.left ? 1 : 0), floor = g.h - under(g, 22), hard = g.time / 60; g.floor = floor; g.safe -= dt; g.wait -= dt; g.dash -= dt;
      if (dir) g.face = dir; if (g.hit("a") && g.wait <= 0) { g.dash = .2; g.wait = 1.1; sfx("pass"); g.pop(g.x, floor - 16, 8, [C.lav, C.pale], 50); }
      const v = g.dash > 0 ? g.face * 420 : dir * 135; g.x = clamp(g.x + v * dt, 12, g.w - 12); g.run += Math.abs(v) * dt; g.moving = Math.abs(v) > 5;
      if ((g.next -= dt) <= 0) { // the storm thickens; wide screens get more of it
        g.next = rnd(.8, 1.15) * (1 - hard * .52) / Math.max(.8, g.w / 350); const t = pick(TEXTS), w = t.length * 6 + 22; g.drops.push({ kind: "text", t, w, h: 20, x: Math.random() < .35 ? clamp(g.x - w / 2, 4, g.w - w - 4) : rnd(4, g.w - w - 4), y: -26, v: rnd(62, 90) * (1 + hard * .75), mine: Math.random() < .5 });
      }
      if ((g.love -= dt) <= 0) { g.love = rnd(2.6, 4); g.drops.push({ kind: "heart", x: rnd(16, g.w - 16), y: -12, w: 14, h: 14, v: 70 }); }
      if ((g.ping -= dt) <= 0) { g.ping = 13; const w = Math.min(g.w * .52, 230), left = Math.random() < .5; g.drops.push({ kind: "ping", t: "@everyone", w, h: 26, x: left ? 4 : g.w - w - 4, y: -26, v: 78, warn: 1.6 }); g.say("a big one! get to the other side.", 1.6); sfx("on"); }
      for (const d of g.drops) {
        if (d.warn > 0) { d.warn -= dt; continue; } d.y += d.v * dt; if (d.gone) continue;
        const over = d.kind === "heart" ? Math.abs(d.x - g.x) < 17 && d.y > floor - 42 && d.y < floor + 4 : d.x < g.x + 6 && d.x + d.w > g.x - 6 && d.y + d.h > floor - 31 && d.y < floor - 3;
        if (over && d.kind === "heart") { d.gone = true; g.score += 50; sfx("coin"); g.pop(d.x, d.y, 9); } else if (over && g.safe <= 0 && g.dash <= 0) { d.gone = true; g.safe = 1.5; g.pop(g.x, floor - 18, 18, [C.lav, C.pale, C.red]); g.ouch(pick(["ow... left on read.", "that one was in all caps.", "you got pinged."])); }
        else if (d.y > floor - 6 && d.kind !== "heart") { d.gone = true; g.score += 10; sfx("block", 1.3); g.pop(d.x + d.w / 2, floor, 5, [C.pur, C.lav], 50); }
      }
      g.drops = g.drops.filter(d => !d.gone && d.y < g.h + 20); if (g.time >= 60) { g.score += g.lives * 200; g.end(true); }
    },
    hud: g => [`${Math.floor(g.score)} points`, `${Math.max(0, Math.ceil(60 - g.time))} seconds left`],
    draw(g, c) {
      sky("#1a0f38", "#3a1f6e"); stars(g); const f = g.floor ?? g.h - under(g, 22);
      for (let i = 0; i < 6; i++) { c.globalAlpha = .14; box(C.lav, (i * 97 + g.time * 4) % (g.w + 80) - 60, 40 + i * 31 % (g.h * .5), 54, 20); } c.globalAlpha = 1;
      box(C.dark, -20, f, g.w + 40, 160); box(C.vio, -20, f, g.w + 40, 2);
      for (const d of g.drops) {
        if (d.kind === "heart") { heart(d.x, d.y, 2.1, C.wine); heart(d.x, d.y, 1.6, C.rose); continue; }
        if (d.warn > 0) { c.globalAlpha = Math.floor(g.time * 8) % 2 ? .4 : .15; box(C.pink, d.x, 0, d.w, f); c.globalAlpha = 1; continue; }
        const big = d.kind === "ping", col = big ? C.red : d.mine ? "#5b2d96" : C.pale; box(col, d.x + 2, d.y, d.w - 4, d.h); box(col, d.x, d.y + 2, d.w, d.h - 4); box(col, d.mine ? d.x + d.w - 14 : d.x + 8, d.y + d.h, 6, 4); text(d.t, d.x + d.w / 2, d.y + d.h / 2 + 4, big ? 15 : 11, big || d.mine ? C.ink : C.mid);
      }
      if (g.dash > 0) { c.globalAlpha = .35; for (const o of [14, 28]) aurora((g.face > 0 ? 8 : 16) + 2, g.x - g.face * o, f, 40); c.globalAlpha = 1; }
      if (!(g.safe > 0 && g.time > 1 && Math.floor(g.time * 12) % 2)) aurora(g.moving ? (g.face > 0 ? 8 : 16) + Math.floor(g.run / 13) % 8 : 88, g.x, f, 40);
    },
    over: g => g.won ? "sixty seconds... and you answered none of them. perfect." : "too many texts. let's put the phone down for a bit."
  });

  /* ================= Music: Beat drop ================= */
  const BPM = 84, HALF = 30 / BPM, PATS = ["..4.3.2.", "3...2...", "..2.3.4.", "4...4...", "4.4.3...", "..2.3...", "3.2.3.4.", "2...4..."]; // the melody of the Music track; its one silent bar gets two notes too
  const CHART = []; for (let bar = 0; bar < 16; bar++) [...PATS[bar % 8]].forEach((n, i) => { if (n !== ".") CHART.push({ at: (bar * 8 + i) * HALF, lane: +n - 2 }); if (bar > 7 && i === 0 && n === ".") CHART.push({ at: bar * 8 * HALF, lane: bar % 3 }); });
  const LEAD = 1.7, SONG = 16 * 8 * HALF;
  A.add("music", { room: "music", icon: "disc", title: "Beat drop", blurb: "Hit the notes as they land on the line.", track: "music", lanes: true, lives: 0, pads: [["left", "A"], ["down", "S"], ["right", "D"]], unit: "points", wonTitle: "Track cleared", lostTitle: "Track over",
    how: "A, S and D are the three lanes. Press each one as its note reaches the line.", touch: "Tap a lane as its note reaches the line.",
    reset(g) { g.clock = -3; g.hold = HG.audio.state?.ctx === "running" ? 9 : 0; g.heard = null; g.combo = 0; g.top = 0; g.right = 0; g.glow = [0, 0, 0]; g.mark = null; g.notes = CHART.map(n => ({ ...n, done: 0 })); },
    // The notes ride on the track itself, so they stay on the beat. Without sound they keep their own time.
    frame(g, live) {
      if (!live) return; const heard = HG.audio.clock("music"); if (heard == null) return;
      if (g.heard == null) { // join in on the next bar, with the notes that belong to it
        if (g.clock > -1.5) return; const BAR = HALF * 8, n = Math.ceil((heard + 1.6) / BAR); g.heard = n * BAR; for (const q of g.notes) q.at = (q.at - n % 16 * BAR + SONG) % SONG;
      }
      const want = heard - g.heard; g.clock = Math.abs(want - g.clock) > .06 ? want : g.clock + (want - g.clock) * .2;
    },
    step(g, dt) {
      if (g.heard == null && g.clock >= -1.6 && g.clock < 0 && (g.hold -= dt) > 0) return; // give the track a moment to load
      g.clock += dt; const t = g.clock; g.glow = g.glow.map(v => Math.max(0, v - dt * 5)); if (g.mark) g.mark.left -= dt;
      const lanes = []; [["left", 0], ["down", 1], ["right", 2]].forEach(([k, i]) => { while (g.hit(k)) lanes.push(i); });
      for (const p of g.taps) { const L = this.lane(g), i = Math.floor((p.x - L.x) / L.w); if (i >= 0 && i < 3) lanes.push(i); }
      for (const i of lanes) {
        g.glow[i] = 1; const n = g.notes.filter(n => !n.done && n.lane === i && Math.abs(n.at - t) < .17).sort((a, b) => Math.abs(a.at - t) - Math.abs(b.at - t))[0]; if (!n) { if (t > 0) { g.combo = 0; } sfx("tick"); continue; }
        const off = Math.abs(n.at - t), great = off < .07; n.done = 1; g.right++; g.combo++; g.top = Math.max(g.top, g.combo); g.score += (great ? 100 : 60) + Math.min(50, g.combo * 2); g.mark = { text: great ? "Perfect" : "Good", left: .5 }; const L = this.lane(g); g.pop(L.x + (i + .5) * L.w, L.y, great ? 14 : 7, [C.rose, C.pale, C.lav]); sfx("coin", [.84, 1, 1.12][i]);
      }
      for (const n of g.notes) if (!n.done && n.at < t - .17) { n.done = -1; g.combo = 0; g.mark = { text: "Missed", left: .4 }; }
      if (t > SONG + 1) g.end(g.right >= g.notes.length * .5);
    },
    lane(g) { const w = Math.min(76, (g.w - 24) / 3); return { w, x: g.w / 2 - w * 1.5, y: g.h - (g.touch ? g.h > 330 ? 124 : 92 : 46) }; },
    hud: g => [`${Math.floor(g.score)} points`, `${g.combo} in a row`], wordsAt: () => 66,
    draw(g, c) {
      sky("#24123f", C.wine); const L = this.lane(g), beat = still() ? 0 : Math.max(0, 1 - (((g.clock / (HALF * 2)) % 1 + 1) % 1) * 2.2), spin = still() ? 0 : g.time;
      for (const [x, r] of [[g.w * .1, 58], [g.w * .9, 74]]) { disc(C.mid, x, g.h * .45, r + beat * 4); c.strokeStyle = C.pur; c.lineWidth = 1; for (const k of [.86, .7, .54]) { c.beginPath(); c.arc(x, g.h * .45, r * k, spin, spin + 5); c.stroke(); } disc(C.red, x, g.h * .45, r * .3); heart(x, g.h * .45, r * .045, C.pale); }
      c.globalAlpha = .86; box(C.mid, L.x - 6, 0, L.w * 3 + 12, g.h); c.globalAlpha = 1; const cols = [C.lav, C.rose, C.pink];
      for (let i = 0; i < 3; i++) { const x = L.x + i * L.w; box(i % 2 ? "#1d1138" : "#241547", x + 1, 0, L.w - 2, g.h); if (g.glow[i]) { c.globalAlpha = g.glow[i] * .35; box(cols[i], x + 1, L.y - 90, L.w - 2, 100); c.globalAlpha = 1; } box(cols[i], x + 5, L.y - 3, L.w - 10, 6); box(C.mid, x + 8, L.y - 1, L.w - 16, 2); if (!g.touch) text("ASD"[i], x + L.w / 2, L.y + 27, 17, cols[i]); }
      for (const n of g.notes) { const p = (n.at - g.clock) / LEAD; if (n.done || p > 1.05 || p < -.12) continue; const y = L.y - p * L.y, x = L.x + (n.lane + .5) * L.w; heart(x, y, 3.3, C.mid); heart(x, y, 2.8, cols[n.lane]); heart(x, y - 1, 1.3, C.ink); }
      if (g.clock < 0 && A.state.phase === "play") text(g.clock < -1.5 ? g.heard == null && g.hold < 8 && g.hold > 0 ? "Finding the record..." : "Ready" : String(Math.max(1, Math.ceil(-g.clock / .55))), g.w / 2, g.h * .4, g.heard == null && g.hold < 8 && g.hold > 0 ? 15 : 34, C.pale); if (g.mark?.left > 0) text(g.mark.text, g.w / 2, L.y - 34, 17, g.mark.text === "Missed" ? "#a58ac0" : C.pale);
      box(C.dark, L.x, 0, L.w * 3, 3); box(C.rose, L.x, 0, L.w * 3 * clamp(g.clock / SONG, 0, 1), 3); const sway = Math.floor(g.time * 2.8) % 4; if (g.w > 380 && !g.touch) aurora(still() ? 88 : 120 + sway, L.x - 44, g.h - 8, 60);
    },
    total: g => `Score: ${Math.floor(g.score).toLocaleString("en-US")} points. ${g.right} of ${g.notes.length} notes, best run ${g.top}.`,
    over: g => g.right === g.notes.length ? "every single note... that was beautiful." : g.won ? "you felt that one. i could tell." : "close your eyes and listen first. it helps."
  });

  /* ================= Gaming: Glitch hunters ================= */
  const BUG = [["..x..x..", ".xxxxxx.", "xxoxxoxx", "xxxxxxxx", ".x.xx.x.", "x..xx..x"], ["x......x", ".xxxxxx.", "xoxxxxox", "xxxxxxxx", "..x..x..", ".x....x."], ["..xxxx..", ".xxxxxx.", "xxooooxx", "xxxxxxxx", "x.x..x.x", "..x..x.."]], SHIP = ["...ww...", "...ww...", "..wppw..", "..wppw..", ".wwwwww.", "wwrwwrww", "wrrwwrrw", "r..vv..r"];
  const WAVES = [{ n: 8, kind: 0 }, { n: 10, kind: 1 }, { n: 12, kind: 2 }, { n: 14, kind: 1 }, { n: 16, kind: 2 }];
  A.add("gaming", { room: "gaming", icon: "pad", title: "Glitch hunters", blurb: "Five waves of glitches, then the big one.", track: "gaming", stick: true, pads: [["a", "Fire"]], unit: "points",
    how: "W, A, S and D to fly, hold Space to fire.", touch: "Fly with the stick, hold Fire to shoot.",
    reset(g) { g.x = g.w / 2; g.y = g.h * .75; g.cool = 0; g.safe = 1.5; g.shots = []; g.bad = []; g.foes = []; g.drops = []; g.wave = -1; g.gap = 1.2; g.boss = null; g.power = 0; },
    step(g, dt) {
      const k = g.keys, dx = (k.right ? 1 : 0) - (k.left ? 1 : 0), dy = (k.down ? 1 : 0) - (k.up ? 1 : 0), d = dx && dy ? .72 : 1, low = g.h - (g.touch ? g.h > 330 ? 106 : 34 : 18); g.x = clamp(g.x + dx * 155 * d * dt, 12, g.w - 12); g.y = clamp(g.y + dy * 140 * d * dt, g.h * .4, low); g.safe -= dt; g.cool -= dt; g.power -= dt;
      if (k.a && g.cool <= 0) { g.cool = .17; for (const o of g.power > 0 ? [-9, 0, 9] : [0]) g.shots.push({ x: g.x + o, y: g.y - 12, vx: o * 5 }); sfx("laser", rnd(.95, 1.05)); }
      if (!g.foes.length && !g.boss && (g.gap -= dt) <= 0) {
        g.wave++; g.gap = 1.4;
        if (g.wave < WAVES.length) { const w = WAVES[g.wave], per = Math.min(w.n, Math.max(4, Math.floor(g.w / 38))); g.foes = Array.from({ length: w.n }, (_, i) => ({ kind: w.kind, hx: (i % per - (Math.min(per, w.n) - 1) / 2) * Math.min(32, (g.w - 40) / per), hy: 74 + Math.floor(i / per) * 24, x: g.w / 2, y: -20 - i * 9, hp: w.kind === 2 ? 2 : 1, t: i * .4, dive: 0 })); g.say(`wave ${g.wave + 1} of ${WAVES.length + 1}.`, 1.3); }
        else { g.boss = { x: g.w / 2, y: -40, hp: 70, max: 70, t: 0, fire: 2, hurt: 0 }; g.say("um... that one's really big.", 2.2); sfx("glitch"); }
      }
      const pace = g.h < 330 ? .74 : 1, calm = g.wave * .06 * pace, sway = Math.sin(g.time * .9) * Math.min(34, g.w * .08);
      for (const f of g.foes) {
        f.t += dt; if (f.dive) { f.y += (105 + g.wave * 9) * pace * dt; f.x += clamp(g.x - f.x, -48, 48) * dt * 1.1; if (f.y > g.h + 20) { f.dive = 0; f.y = -20; } } else { const tx = g.w / 2 + f.hx + sway, ty = f.hy + Math.sin(f.t * 2) * 3; f.x += (tx - f.x) * Math.min(1, dt * 3); f.y += (ty - f.y) * Math.min(1, dt * 3); if (g.time > 3 && Math.random() < dt * (.035 + calm * .35)) { f.dive = 1; sfx("glitch", 1.5); } }
        if (f.kind && !f.dive && Math.random() < dt * (.05 + calm * .5) && f.y > 20) g.bad.push({ x: f.x, y: f.y + 6, vx: 0, vy: 95 * pace });
        if (Math.abs(f.x - g.x) < 13 && Math.abs(f.y - g.y) < 13) { f.hp = 0; g.pop(f.x, f.y, 12, [C.pink, C.lav]); this.hurt(g); }
      }
      const b = g.boss; if (b) {
        b.t += dt; b.hurt -= dt; b.y += (72 - b.y) * Math.min(1, dt * 1.4); b.x = g.w / 2 + Math.sin(b.t * .8) * (g.w / 2 - 46); const rage = b.hp < b.max * .45;
        if ((b.fire -= dt) <= 0) { b.fire = (rage ? 1.25 : 1.7) / pace; const n = rage ? 7 : 5, at = Math.atan2(g.y - b.y, g.x - b.x); for (let i = 0; i < n; i++) { const a = at + (i - (n - 1) / 2) * .3; g.bad.push({ x: b.x, y: b.y + 20, vx: Math.cos(a) * 92 * pace, vy: Math.sin(a) * 92 * pace }); } sfx("block", .7); }
        if (Math.abs(b.x - g.x) < 36 && Math.abs(b.y - g.y) < 28) this.hurt(g);
      }
      for (const s of g.shots) {
        s.y -= 330 * dt; s.x += s.vx * dt; const f = g.foes.find(f => f.hp > 0 && Math.abs(f.x - s.x) < 12 && Math.abs(f.y - s.y) < 11);
        if (f) { s.y = -99; f.hp--; if (f.hp <= 0) { g.score += f.dive ? 40 : 20; g.pop(f.x, f.y, 12, [C.pink, C.lav, C.pale]); sfx("pop", rnd(.8, 1.1)); if (Math.random() < .09) g.drops.push({ x: f.x, y: f.y, good: Math.random() < .35 && g.lives < 3 ? "heart" : "power" }); } }
        else if (b && Math.abs(b.x - s.x) < 34 && Math.abs(b.y - s.y) < 24) { s.y = -99; b.hp--; b.hurt = .08; g.score += 5; if (b.hp <= 0) { g.score += 500 + g.lives * 200; g.boss = null; g.bad = []; g.pop(b.x, b.y, 70, [C.pink, C.lav, C.pale, C.red], 190); sfx("boom"); g.end(true); return; } }
      }
      for (const s of g.bad) { s.x += s.vx * dt; s.y += s.vy * dt; if (Math.abs(s.x - g.x) < 7 && Math.abs(s.y - g.y) < 8) { s.y = 999; this.hurt(g); } }
      for (const p of g.drops) { p.y += 58 * dt; if (Math.abs(p.x - g.x) < 17 && Math.abs(p.y - g.y) < 17) { p.y = 999; sfx("heart"); if (p.good === "heart") g.lives = Math.min(3, g.lives + 1); else { g.power = 8; g.say("triple shot. pew pew.", 1.3); } } }
      g.foes = g.foes.filter(f => f.hp > 0); g.shots = g.shots.filter(s => s.y > -10); g.bad = g.bad.filter(s => s.y < g.h + 10 && s.y > -30 && s.x > -10 && s.x < g.w + 10); g.drops = g.drops.filter(p => p.y < g.h + 10);
    },
    hurt(g) { if (g.safe > 0) return; g.safe = 2; g.pop(g.x, g.y, 24, [C.rose, C.red, C.pale]); sfx("boom"); g.ouch("you glitched a little there."); },
    hud: g => [`${Math.floor(g.score)} points`, g.boss ? "The big one" : `Wave ${Math.max(1, Math.min(6, g.wave + 1))} of 6`],
    draw(g, c) {
      sky("#0d0720", "#2a1450"); for (let i = 0; i < 46; i++) { const v = 14 + i % 4 * 16; box(i % 5 ? "#6a4fa8" : C.pale, i * 71 % g.w, (i * 47 + (still() ? 0 : g.time * v)) % g.h, 1.5, 1.5 + i % 4); }
      for (const f of g.foes) { const j = still() ? 0 : Math.sin(f.t * 40) > .93 ? 3 : 0; pixels(BUG[f.kind], { x: "rgba(255,122,154,.6)" }, f.x - 9 - j, f.y - 7, 2.2); pixels(BUG[f.kind], { x: [C.lav, C.vio, C.rose][f.kind], o: C.mid }, f.x - 8.8 + j, f.y - 7, 2.2); }
      const b = g.boss; if (b) { const j = still() ? 0 : Math.sin(b.t * 31) > .85 ? 5 : 0; pixels(BUG[2], { x: "rgba(255,122,154,.7)" }, b.x - 35 - j, b.y - 24, 8.4); pixels(BUG[2], { x: b.hurt > 0 ? C.ink : C.red, o: C.mid }, b.x - 33 + j, b.y - 24, 8.4); box(C.mid, g.w / 2 - 61, 14, 122, 8); box(C.pink, g.w / 2 - 60, 15, 120 * b.hp / b.max, 6); }
      for (const s of g.shots) { box(C.pale, s.x - 1.5, s.y - 5, 3, 9); box(C.rose, s.x - 1.5, s.y + 2, 3, 4); } for (const s of g.bad) { disc(C.red, s.x, s.y, 4.4); disc(C.pink, s.x, s.y, 2.6); }
      for (const p of g.drops) if (p.good === "heart") heart(p.x, p.y, 2.2, "#c2305a"); else { box(C.pur, p.x - 8, p.y - 8, 16, 16); text("3", p.x, p.y + 5, 14, C.pale); }
      if (!(g.safe > 0 && g.time > 1.5 && Math.floor(g.time * 12) % 2)) { const fl = still() ? 4 : 3 + Math.floor(g.time * 20) % 3 * 2; box(C.vio, g.x - 3, g.y + 11, 6, fl); box(C.pale, g.x - 1, g.y + 11, 2, fl - 1); pixels(SHIP, { w: C.pale, p: C.vio, r: C.red, v: C.rose }, g.x - 11, g.y - 11, 2.8); }
    },
    over: g => g.won ? "the glitch is gone. the room feels lighter." : g.wave > 2 ? "you were so close. it's scared of you now." : "it glitched back. rude."
  });

  /* ================= TikTok: Doom scroll ================= */
  const GOOD = [["love", "cat edit"], ["disc", "slowed"], ["note", "reverb"], ["cube", "obby run"], ["wrench", "car fix"], ["pad", "clutch"], ["tree", "nature"]], BAD = ["ad", "skip", "spoiler", "cringe", "scam", "part 97"];
  A.add("tiktok", { room: "tiktok", icon: "note", title: "Doom scroll", blurb: "Tap the good clips. Leave the bad ones alone. The feed only gets faster.", track: "tiktok", pads: [["left", "A"], ["down", "S"], ["right", "D"]], lanes: true, unit: "points", wonTitle: "Feed finished",
    how: "Click a good clip, or press A, S or D for the lowest one in that column. Skip anything with a red X.", touch: "Tap the good clips. Skip anything with a red X.",
    reset(g) { g.clips = []; g.next = [0, .5, 1]; g.liked = 0; g.streak = 0; g.v = 48; },
    size(g) { const w = Math.min(92, (g.w - 28) / 3, g.h * .3); return { w, h: Math.min(104, w * 1.15), x: g.w / 2 - w * 1.5 - 6, bottom: g.h - (g.touch ? 108 : 12) }; },
    step(g, dt) {
      const S = this.size(g); g.v = 46 + g.time * 1.35;
      for (let i = 0; i < 3; i++) if ((g.next[i] -= dt * g.v / 50) <= 0) { g.next[i] = rnd(2.7, 4.3) * S.h / 104; const good = Math.random() < .6; g.clips.push({ i, y: -S.h, good, art: good ? pick(GOOD) : pick(BAD), hue: Math.random() * 4 | 0, done: 0, t: 0 }); }
      const pressed = []; [["left", 0], ["down", 1], ["right", 2]].forEach(([k, i]) => { while (g.hit(k)) { const q = g.clips.filter(q => q.i === i && !q.done && q.y > -S.h * .6).sort((a, b) => b.y - a.y)[0]; if (q) pressed.push(q); } });
      for (const p of g.taps) { const q = g.clips.find(q => !q.done && p.x > S.x + q.i * (S.w + 6) && p.x < S.x + q.i * (S.w + 6) + S.w && p.y > q.y && p.y < q.y + S.h); if (q) pressed.push(q); }
      for (const q of pressed) { if (q.done) continue; q.done = 1; const x = S.x + q.i * (S.w + 6) + S.w / 2; if (q.good) { g.liked++; g.streak++; g.score += 20 + Math.min(40, g.streak * 2); sfx("heart", 1 + Math.min(.4, g.streak * .02)); g.pop(x, q.y + S.h / 2, 14); } else { q.done = 2; g.streak = 0; g.ouch(pick(["oh no... now it'll show you more of those.", "that one was a trap.", "don't feed it."])); } }
      for (const q of g.clips) { q.y += g.v * dt; if (q.done) q.t += dt; else if (q.y > S.bottom - S.h * .35) { q.done = 3; if (q.good) { g.streak = 0; g.ouch("you missed a good one."); } else { g.score += 10; } } }
      g.clips = g.clips.filter(q => q.t < .35 && q.y < g.h + 10); if (g.time >= 60) { g.score += g.lives * 150; g.end(true); }
    },
    hud: g => [`${Math.floor(g.score)} points`, `${Math.max(0, Math.ceil(60 - g.time))} seconds left`], wordsAt: () => 66,
    draw(g, c) {
      sky("#120a24", "#5c1240"); stars(g, 24); const S = this.size(g); for (let i = 0; i < g.w / 26; i++) { const h = 24 + i * 29 % 46; box("#1a0c30", i * 26, g.h - h, 24, h); for (let y = g.h - h + 5; y < g.h; y += 9) if ((i * 5 + Math.floor(y)) % 3) box(i % 2 ? C.rose : "#c23a63", i * 26 + 5 + y % 9, y, 4, 4); }
      box("#0c0618", S.x - 10, -10, S.w * 3 + 32, g.h + 20); box(C.pur, S.x - 10, -10, 2, g.h + 20); box(C.pur, S.x + S.w * 3 + 20, -10, 2, g.h + 20);
      for (const q of g.clips) {
        const x = S.x + q.i * (S.w + 6), k = q.t / .35, cx = x + S.w / 2, cy = q.y + S.h * .42; c.save(); if (q.t) { c.globalAlpha = 1 - k; c.translate(cx, cy); c.scale(1 + k * .3, 1 + k * .3); c.translate(-cx, -cy); }
        if (q.good) { box([C.pur, "#6b1a4a", "#38195f", C.wine][q.hue], x, q.y, S.w, S.h); c.globalAlpha *= .5; for (let j = 0; j < 4; j++) box(C.vio, x + (j * 23 + g.time * 20 + q.hue * 9) % (S.w - 10), q.y + 8 + j * 17 % (S.h - 30), 10, 3); c.globalAlpha = q.t ? 1 - k : 1; icon(q.art[0], cx, cy - 2, S.w * .42, C.rose); text(q.art[1], x + 6, q.y + S.h - 8, 10, C.ink, "left"); heart(x + S.w - 11, q.y + S.h - 12, 1.3, C.pink); }
        else { box("#3a3046", x, q.y, S.w, S.h); box("#2a2236", x + 4, q.y + 4, S.w - 8, S.h - 24); for (const s of [-1, 1]) poly("#c2305a", [[cx - s * 15 - 4, cy - 15], [cx - s * 15 + 4, cy - 15], [cx + s * 15 + 4, cy + 15], [cx + s * 15 - 4, cy + 15]]); text(q.art, x + 6, q.y + S.h - 8, 10, "#d8bfca", "left"); }
        c.restore();
      }
      if (S.x < 96) { c.globalAlpha = .85; box(C.mid, -20, -20, g.w + 40, 86); c.globalAlpha = 1; }
      const line = S.bottom; box(C.rose, S.x - 8, line, S.w * 3 + 28, 2); if (!g.touch) for (let i = 0; i < 3; i++) text("ASD"[i], S.x + i * (S.w + 6) + S.w / 2, g.h - 1.5, 9, C.pale);
    },
    total: g => `Score: ${Math.floor(g.score).toLocaleString("en-US")} points. ${g.liked} good clips.`,
    over: g => g.won ? "you made it to the end of the feed. i didn't know it had one." : "maybe that's enough scrolling for tonight."
  });

  /* ================= About me: Fetch ================= */
  A.add("about", { room: "about", icon: "love", title: "Fetch", blurb: "You're the husky. Catch 7 of 10 balls before they hit the ground.", track: "about", stick: true, lives: 0, pads: [["a", "Jump"]], unit: "points", wonTitle: "Good dog",
    how: "A and D to run, W or Space to jump. Catching high in the air scores more.", touch: "Run with the stick, tap Jump. Catching high in the air scores more.",
    reset(g) { g.x = g.w * .3; g.y = 0; g.vy = 0; g.vx = 0; g.face = 1; g.run = 0; g.n = 0; g.caught = 0; g.ball = null; g.wait = 1.6; g.happy = 0; g.log = []; },
    step(g, dt) {
      const k = g.keys, dir = (k.right ? 1 : 0) - (k.left ? 1 : 0); g.floor = g.h - under(g, 34); g.vx += clamp(dir * 190 - g.vx, -900 * dt, 900 * dt); g.x = clamp(g.x + g.vx * dt, 16, g.w - 16); if (dir) g.face = dir; g.run += Math.abs(g.vx) * dt; g.happy -= dt;
      const jump = [g.hit("a"), g.hit("up")].some(Boolean); if (jump && g.y <= 0) { g.vy = 265; sfx("jump"); } g.vy -= 620 * dt; g.y = Math.max(0, g.y + g.vy * dt); if (g.y <= 0) g.vy = Math.max(0, g.vy);
      const b = g.ball;
      if (!b) { if (g.n < 10) { g.throwing = g.wait < .5; if ((g.wait -= dt) <= 0) { // each throw can be reached from where the husky stands
        const fly = Math.max(1.05, 1.75 - g.n * .06), reach = 150 * fly, x0 = 26, y0 = 52, to = clamp(g.x + rnd(-reach, reach), 50, g.w - 20), gy = 330; g.n++; g.ball = { x: x0, y: y0, vx: (to - x0) / fly, vy: (gy * fly * fly / 2 - y0) / fly, gy, spin: 0 }; g.throwing = false; sfx("pass"); } }
        else if ((g.wait -= dt) <= 0) g.end(g.caught >= 7); return; }
      b.x += b.vx * dt; b.vy -= b.gy * dt; b.y += b.vy * dt; b.spin += dt * 9;
      if (b.dead) { b.dead -= dt; if (b.y < 5) { b.y = 5; b.vy = Math.abs(b.vy) * .5; b.vx *= .6; } if (b.dead <= 0) g.ball = null; return; }
      if (Math.abs(b.x - g.x - g.face * 7) < 18 && Math.abs(b.y - g.y - 15) < 16) { const high = g.y > 12; g.caught++; g.log.push(1); g.score += high ? 150 : 100; g.happy = 1; g.ball = null; g.wait = 1; sfx("bark", rnd(.95, 1.1)); g.pop(b.x, g.floor - b.y, 14); g.say(high ? pick(["wow... look at that jump.", "mid-air! good dog."]) : pick(["got it. good dog.", "nice catch."]), 1.1); }
      else if (b.y <= 5) { b.dead = .8; g.log.push(0); g.wait = 1; sfx("drip"); g.say(pick(["so close.", "that's okay. next one."]), 1.1); }
    },
    hud: g => [`${Math.floor(g.score)} points`, `Ball ${Math.max(1, g.n)} of 10`],
    draw(g, c) {
      sky("#2a1750", "#7a2a4a"); const f = g.floor ?? g.h - under(g, 34), t = still() ? 0 : g.time; disc(C.pale, g.w * .78, g.h * .24, 20); disc("#3a1d58", g.w * .78 - 8, g.h * .24 - 5, 17); stars(g, 26);
      for (let i = -1; i < g.w / 90 + 1; i++) { disc("#3a1850", i * 90 + 40, f + 26, 66); disc("#4a1c48", i * 90 + 88, f + 34, 58); }
      box(C.wine, -20, f, g.w + 40, 160); box(C.red, -20, f, g.w + 40, 3); for (let i = 0; i < g.w / 9; i++) box(i % 3 ? "#7a1a38" : C.rose, i * 9 + i * 37 % 5, f - 2 - i % 3, 1.5, 3 + i % 3); for (let i = 0; i < 9; i++) if (i % 2) heart(i * 67 % g.w, f + 16 + i * 13 % 16, 1, "#7a1a38");
      aurora(g.throwing ? 26 : g.happy > 0 ? 25 : t % 4 < .2 ? 89 : 88, 22, f, 46); if (g.throwing) disc(C.pink, 14, f - 40, 4);
      const b = g.ball; if (b) { c.globalAlpha = .35; box(C.mid, b.x - 5, f + 2, 10, 2); c.globalAlpha = 1; if (!b.dead) { let x = b.x, y = b.y, vy = b.vy; const T = (vy + Math.sqrt(vy * vy + 2 * b.gy * y)) / b.gy; c.globalAlpha = .5 + Math.sin(t * 9) * .2; const lx = b.x + b.vx * T; box(C.pale, lx - 9, f + 4, 18, 2); c.globalAlpha = 1; } disc(C.pink, b.x, f - b.y, 5); box(C.ink, b.x - 2 + Math.cos(b.spin) * 2, f - b.y - 2 + Math.sin(b.spin) * 2, 3, 2); }
      const run = Math.abs(g.vx) > 12 || g.y > 0 ? Math.floor(g.run / 14) % 2 : 0; pixels(HUSKY[run], FUR, g.x - 18, f - g.y - 23, 2.3, g.face < 0); if (g.happy > 0) heart(g.x, f - g.y - 34 - (1 - g.happy) * 10, 1.8, C.pink);
      for (let i = 0; i < 10; i++) disc(g.log[i] === 1 ? C.pink : g.log[i] === 0 ? "#4a3a66" : "#2a1b46", g.w / 2 - 54 + i * 12, g.h - 10, 3.6);
    },
    total: g => `Caught ${g.caught} of 10. Score: ${Math.floor(g.score)} points.`,
    over: g => g.caught === 10 ? "all ten... that's the best dog in the dungeon." : g.won ? "good dog. he wants to go again." : "he's tired. but he still wants to go again."
  });

  /* ================= Linktree: Link up ================= */
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up, right, down, left as bits 1, 2, 4, 8
  const turn = m => (m << 1 | m >> 3) & 15, ROUNDS = [[4, 4, 35], [5, 4, 40], [5, 5, 45], [6, 5, 50]];
  A.add("linktree", { room: "linktree", icon: "tree", title: "Link up", blurb: "Turn the links until the chain runs from the heart to the tree. Four rounds.", track: "linktree", lives: 0, unit: "points", wonTitle: "All linked up", lostTitle: "Out of time",
    how: "Click a link to turn it, or move with W, A, S and D and turn with Space.", touch: "Tap a link to turn it.",
    reset(g) { g.round = -1; this.build(g); },
    build(g) {
      g.round++; const [cols, rows, sec] = ROUNDS[g.round]; g.cols = cols; g.rows = rows; g.left = g.all = sec; g.done = 0; const cells = new Array(cols * rows).fill(0); let path;
      do { // a wandering path from the left edge to the right one, so a solution always exists
        let x = 0, y = Math.random() * rows | 0; path = [[x, y]]; const seen = new Set([y * cols + x]);
        while (x < cols - 1) { const next = [[1, 0], [0, 1], [0, -1], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => b >= 0 && b < rows && a < cols && !seen.has(b * cols + a)); if (!next.length) break; [x, y] = pick(next); seen.add(y * cols + x); path.push([x, y]); }
      } while (path.at(-1)[0] !== cols - 1 || path.length < cols + 2);
      path.forEach(([x, y], i) => { for (const o of [path[i - 1], path[i + 1]]) if (o) cells[y * cols + x] |= 1 << DIR.findIndex(([a, b]) => o[0] - x === a && o[1] - y === b); }); cells[path[0][1] * cols] |= 8; const e = path.at(-1); cells[e[1] * cols + e[0]] |= 2;
      g.from = path[0][1]; g.to = e[1]; g.solution = [...cells]; g.cells = cells.map((m, i) => { m ||= pick([5, 3, 3, 7]); for (let k = 1 + Math.random() * 3 | 0; k--;) m = turn(m); return { m, a: 0 }; }); g.cur = { x: 0, y: g.from }; this.flow(g); if (g.linked) { const c = g.cells[g.from * cols]; c.m = turn(c.m); this.flow(g); if (g.linked) { c.m = turn(c.m); this.flow(g); } }
    },
    flow(g) { // which links are joined to the heart
      const lit = new Set(), q = []; const s = g.from * g.cols; if (g.cells[s].m & 8) { lit.add(s); q.push(s); }
      while (q.length) { const i = q.pop(), x = i % g.cols, y = i / g.cols | 0; DIR.forEach(([a, b], d) => { const nx = x + a, ny = y + b, n = ny * g.cols + nx; if (!(g.cells[i].m >> d & 1) || nx < 0 || ny < 0 || nx >= g.cols || ny >= g.rows || lit.has(n) || !(g.cells[n].m >> (d + 2) % 4 & 1)) return; lit.add(n); q.push(n); }); }
      g.lit = lit; const e = g.to * g.cols + g.cols - 1; g.linked = lit.has(e) && !!(g.cells[e].m & 2);
    },
    grid(g) { const size = Math.min((g.w - 74) / g.cols, (g.h - 92) / g.rows, 46); return { size, x: g.w / 2 - size * g.cols / 2, y: 62 + (g.h - 82 - size * g.rows) / 2 }; },
    spin(g, x, y) { const c = g.cells[y * g.cols + x]; c.m = turn(c.m); c.a = 1; g.cur = { x, y }; const was = g.lit.size; this.flow(g); sfx(g.lit.size > was ? "link" : "block", g.lit.size > was ? 1 + g.lit.size * .03 : 1.4); },
    step(g, dt) {
      for (const c of g.cells) c.a = Math.max(0, c.a - dt * 7); if (g.done) { if ((g.done -= dt) <= 0) { if (g.round + 1 >= ROUNDS.length) g.end(true); else this.build(g); } return; }
      g.left -= dt; const G = this.grid(g); if (g.hit("left")) g.cur.x = Math.max(0, g.cur.x - 1); if (g.hit("right")) g.cur.x = Math.min(g.cols - 1, g.cur.x + 1); if (g.hit("up")) g.cur.y = Math.max(0, g.cur.y - 1); if (g.hit("down")) g.cur.y = Math.min(g.rows - 1, g.cur.y + 1); if (g.hit("a")) { g.showCur = true; this.spin(g, g.cur.x, g.cur.y); }
      for (const p of g.taps) { const x = Math.floor((p.x - G.x) / G.size), y = Math.floor((p.y - G.y) / G.size); if (x >= 0 && y >= 0 && x < g.cols && y < g.rows) this.spin(g, x, y); }
      if (g.linked) { g.done = 1.3; g.score += 200 + Math.ceil(g.left) * 10; sfx("chime"); g.pop(G.x + G.size * g.cols, G.y + (g.to + .5) * G.size, 26, [C.rose, C.pale, C.pink]); g.say(pick(["linked. that's satisfying.", "it's all connected now.", "click. i love that sound."]), 1.2); } else if (g.left <= 0) g.end(false);
    },
    hud: g => [`${Math.floor(g.score)} points`, `Round ${g.round + 1} of ${ROUNDS.length}`], wordsAt(g) { return g.w < 330 ? this.grid(g).y - 42 : 34; },
    draw(g, c) {
      sky("#24123f", "#4a1838"); for (let i = 0; i < 12; i++) disc(i % 2 ? "#3a1850" : "#45163e", (i * 83) % (g.w + 40) - 20, i % 3 * g.h * .5, 34 + i % 4 * 9); const G = this.grid(g), s = G.size, w = s * .2;
      const frac = clamp(g.left / g.all, 0, 1); box(C.mid, G.x, G.y - 15, s * g.cols, 6); box(frac < .25 ? C.pink : C.rose, G.x, G.y - 15, s * g.cols * frac, 6);
      for (let y = 0; y < g.rows; y++) for (let x = 0; x < g.cols; x++) {
        const i = y * g.cols + x, q = g.cells[i], X = G.x + x * s, Y = G.y + y * s, on = g.lit.has(i), col = on ? (g.done ? C.pale : C.rose) : "#6a5290"; box((x + y) % 2 ? "#1d1138" : "#241547", X + 1, Y + 1, s - 2, s - 2);
        if (g.cur.x === x && g.cur.y === y && !g.touch) { c.strokeStyle = C.pale; c.lineWidth = 1.5; c.strokeRect(X + 2, Y + 2, s - 4, s - 4); }
        c.save(); c.translate(X + s / 2, Y + s / 2); c.rotate(still() ? 0 : -q.a * Math.PI / 2); for (let d = 0; d < 4; d++) if (q.m >> d & 1) { c.save(); c.rotate(d * Math.PI / 2); box(C.mid, -w / 2 - 1.5, -s / 2, w + 3, s / 2); box(col, -w / 2, -s / 2, w, s / 2 + w / 2); box(C.mid, -w / 5, -s * .42, w / 2.5, s * .2); c.restore(); } disc(C.mid, 0, 0, w * .95); disc(col, 0, 0, w * .75); disc(C.mid, 0, 0, w * .3); c.restore();
      }
      const b = still() ? 0 : Math.sin(g.time * 5) * .2; heart(G.x - 17, G.y + (g.from + .5) * s, 2.6 + b, "#c2305a"); heart(G.x - 17, G.y + (g.from + .5) * s, 1.3 + b, C.pale); icon("tree", G.x + s * g.cols + 18, G.y + (g.to + .5) * s, 28, g.done ? C.pink : C.rose);
    },
    over: g => g.won ? "every link leads home. that's kinda nice." : "so tangled... take a breath and try again."
  });

  /* ================= Aurora's room: Music box ================= */
  const KEYS = [["up", "W", 1.5], ["left", "A", 1], ["down", "S", 1.189], ["right", "D", 1.335]]; // a small minor chord
  A.add("bedroom", { room: "bedroom", icon: "bell", title: "Music box", blurb: "The box forgot its song. Listen, then play it back. It gets one note longer each time.", track: null, unit: "notes", wonTitle: "It sings again",
    how: "Press W, A, S and D, or click the keys, in the order you heard.", touch: "Tap the keys in the order you heard.",
    reset(g) { g.tune = Array.from({ length: 9 }, () => Math.random() * 4 | 0); g.len = 3; g.pos = 0; g.mode = "listen"; g.t = 1; g.lit = [0, 0, 0, 0]; g.crank = 0; },
    spots(g) { const r = Math.min(34, g.w * .13, g.h * .103), cy = g.h * .655, k = r * 1.75; return [[g.w / 2, cy - k], [g.w / 2 - k, cy], [g.w / 2, cy + k], [g.w / 2 + k, cy]].map(([x, y]) => ({ x, y, r })); },
    ring(g, i) { g.lit[i] = 1; HG.audio.play("box", false, KEYS[i][2]); g.crank += .6; const p = this.spots(g)[i]; g.pop(p.x, p.y - p.r, 5, [C.rose, C.pale, C.lav], 50); },
    step(g, dt) {
      g.lit = g.lit.map(v => Math.max(0, v - dt * 2.6)); g.t -= dt;
      const pressed = []; KEYS.forEach(([k], i) => { while (g.hit(k)) pressed.push(i); }); const S = this.spots(g); for (const p of g.taps) { const i = S.findIndex(s => Math.hypot(p.x - s.x, p.y - s.y) < s.r * 1.2); if (i >= 0) pressed.push(i); }
      if (g.mode === "listen") { if (g.t <= 0) { if (g.pos < g.len) { this.ring(g, g.tune[g.pos++]); g.t = Math.max(.42, .66 - g.len * .02); } else { g.mode = "play"; g.pos = 0; } } return; }
      if (g.mode === "rest") { if (g.t <= 0) { g.mode = "listen"; g.pos = 0; g.t = .3; } return; }
      for (const i of pressed) {
        if (g.mode !== "play") break; if (i !== g.tune[g.pos]) { g.lit[i] = 1; g.ouch("not that one... listen again."); g.mode = "rest"; g.t = 1.4; break; }
        this.ring(g, i); if (++g.pos < g.len) continue; g.score = g.len; if (g.len === 9) { g.end(true); return; } g.len++; g.mode = "rest"; g.t = 1.3; g.say(pick(["yes... that's it.", "it remembers a little more.", "so pretty."]), 1.1);
      }
    },
    hud: g => [`${g.score} ${g.score === 1 ? "note" : "notes"} fixed`, g.mode === "play" ? "Your turn" : "Listen"], wordsAt: g => g.w > 330 ? 6 : 74,
    draw(g, c) {
      sky("#1f1238", "#4a1838"); for (let i = 0; i < 26; i++) box(i % 3 ? "#cdb8ee" : C.pale, (i * 53 + Math.sin(g.time + i) * 6 + g.w) % g.w, (i * 37 + (still() ? 0 : g.time * (8 + i % 4 * 3))) % g.h, 1.5, 1.5);
      const S = this.spots(g), r = S[0].r, cx = g.w / 2, cy = g.h * .655, W = r * 6.2, H = r * 5.7; box("#2b0a18", cx - W / 2 - 4, cy - H / 2 - 4, W + 8, H + 8); box(C.wine, cx - W / 2, cy - H / 2, W, H); box(C.red, cx - W / 2, cy - H / 2, W, 3); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) heart(cx + a * (W / 2 - 14), cy + b * (H / 2 - 14), 1.7, C.rose);
      const hx = cx + W / 2 + 6, a = still() ? 0 : g.crank; box(C.rose, hx - 4, cy - 3, 12, 6); box(C.rose, hx + 6 + Math.cos(a) * 3, cy - 3 + Math.sin(a) * 12, 7, 7);
      const top = cy - H / 2 - 4, bob = still() ? 0 : Math.sin(g.time * 2) * 1.5; aurora(g.mode === "play" ? 88 : [89, 89, 90][Math.floor(g.time) % 3], cx, top + 2 + bob, Math.min(74, top - 26));
      S.forEach((s, i) => { const on = g.lit[i]; if (on) { c.globalAlpha = on * .4; disc(C.pale, s.x, s.y, s.r * (1.1 + on * .25)); c.globalAlpha = 1; } disc(C.mid, s.x, s.y, s.r); disc(on > .25 ? C.pale : [C.vio, "#c2305a", C.rose, "#7a5cc4"][i], s.x, s.y, s.r * .86); disc("rgba(255,255,255,.14)", s.x - s.r * .2, s.y - s.r * .25, s.r * .45); text(KEYS[i][1], s.x, s.y + s.r * .28, s.r * .8, C.mid); });
      disc(C.deep, cx, cy, r * .55); text(String(g.len), cx, cy + r * .2, r * .6, C.rose);
    },
    best: b => `Best: ${b.score} notes in a row.`, total: g => `You fixed ${g.score} of 9 notes.`,
    over: g => g.won ? "it's singing... you fixed it. i might cry a little." : "it's okay. it likes having company."
  });

  A.cabinet("obby", "roblox", { title: "Mega obby", blurb: "One long obby with ten checkpoint flags. A and D to run, W to jump.", icon: "cube" });
})();
