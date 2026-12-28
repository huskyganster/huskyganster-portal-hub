// v1.0.0  Play with Aurora: a side-scrolling hall of level doors, and the levels behind them.
// Units are game pixels; a tile is 16. All art besides Aurora's sheet is drawn here in code.
(() => {
  const HG = globalThis.HG, $ = s => document.querySelector(s);
  const T = 16, GROUND = 208, STEP = 1 / 120, RUN = 128, GRAVITY = 900, JUMP = 338, BEAT = 1.4; // beats per second
  const C = { mid: "#120a24", dark: "#24123f", pur: "#4a2480", vio: "#8a4fd0", wine: "#5c1228", deep: "#3d0b1c", red: "#a3224a", rose: "#d9a191", pale: "#f3cfc2", ink: "#fff4ef" };
  const at = t => GROUND - t * T; // tiles above the ground, to a y position

  /* ---- levels. Positions are tiles; y counts up from the ground.
     ground [from, to] · blocks [x, y, w, h] · planks [x, y, w] · pulse [x, y, w, beat offset]
     discs [from, to, y, seconds per lap] · spikes [x, w] · foes [x, from, to] ---- */
  const LEVELS = [{
    id: "music", name: "Music", wood: ["#4a2480", "#38195f"], width: 180, start: 2, goal: 175, hint: "platforms move to the beat",
    ground: [[-14, 20], [23, 38], [42, 52], [66, 84], [88, 98], [112, 130], [134, 150], [154, 184]],
    blocks: [[12, 0, 2, 1], [14, 0, 2, 2], [70, 0, 3, 1], [73, 0, 3, 2], [76, 0, 3, 3], [120, 0, 2, 2], [140, 0, 2, 1]],
    planks: [[26, 3, 4], [31, 5.5, 3], [46, 3, 3], [90, 3, 4], [115, 3, 3], [122, 5, 3], [157, 3, 4], [162, 5.5, 4]],
    pulse: [[99.5, 1, 2.5, 0], [103.5, 2, 2.5, 1], [107.8, 1, 2.5, 0]],
    discs: [[53, 62, 1, 7]],
    spikes: [[32, 1], [47, 1], [92.5, 1.5], [125, 1.5], [146.5, 1.5], [165, 1.5]],
    foes: [[9, 7.5, 11], [27, 25, 30], [81, 79.5, 83], [116, 113, 119], [137, 134.5, 139.5], [159, 156, 163], [171, 168, 173]],
    saves: [43, 89, 135],
    hearts: [[6, 1], [8, 1], [13, 2.6], [15, 3.6], [21.5, 3], [27, 4], [28.5, 4], [32, 6.5], [33, 6.5], [40, 3], [47, 4], [55, 3], [58, 3.4], [61, 3], [71, 2.2], [74, 3.2], [77, 4.4], [91, 4], [93, 4], [100.5, 3], [104.5, 4], [109, 3], [116, 4], [123, 6], [124, 6], [132, 3], [141, 2.4], [152, 3], [158, 4], [163, 6.5], [165, 6.5]]
  }];

  /* ---- page elements ---- */
  const root = $("#game"), cv = root.querySelector("canvas"), c = cv.getContext("2d"), panel = $("#game-panel"), stick = $("#stick"), knob = stick.firstElementChild, jumper = $("#jump");
  const sheet = new Image(); sheet.src = "assets/aurora.webp";
  let saved = {}; try { saved = JSON.parse(localStorage.getItem("hg-game")) ?? {}; } catch {}
  if (typeof saved !== "object") saved = {};

  let active = false, stage = null, me, trail, bits, time, clock, lives, shake, words, lock = false, raf = 0, last = 0, spare = 0, opener = null;
  const keys = { left: false, right: false, down: false, jump: false }, tap = { jump: 0, up: 0 };

  function build(level) {
    const box = ([x, y, w, h]) => ({ x: x * T, y: at(y + h), w: w * T, h: h * T });
    const s = { level, solids: [], planks: [], movers: [], spikes: [], foes: [], saves: [], hearts: [], doors: [] };
    if (!level) { // the hall
      s.width = Math.max(26, 12 + LEVELS.length * 7) * T; s.start = 3 * T; s.solids.push({ x: -T * 14, y: GROUND, w: s.width + T * 18, h: 400 });
      s.doors = LEVELS.map((l, i) => ({ level: l, x: (12 + i * 7) * T }));
      return s;
    }
    s.width = level.width * T; s.start = level.start * T; s.goal = level.goal * T;
    s.solids = [...level.ground.map(([a, b]) => ({ x: a * T, y: GROUND, w: (b - a) * T, h: 400 })), ...level.blocks.map(box)];
    s.planks = level.planks.map(([x, y, w]) => ({ x: x * T, y: at(y), w: w * T }));
    s.movers = [...level.pulse.map(([x, y, w, o]) => ({ kind: "pulse", x: x * T, y: at(y), base: at(y), w: w * T, o })),
      ...level.discs.map(([a, b, y, lap]) => ({ kind: "disc", a: a * T, b: b * T, x: a * T, y: at(y), w: 3 * T, lap }))];
    s.spikes = level.spikes.map(([x, w]) => ({ x: x * T, w: w * T }));
    s.foes = level.foes.map(([x, a, b], i) => ({ x: x * T, a: a * T, b: b * T, dir: i % 2 ? 1 : -1, gone: 0 }));
    s.saves = level.saves.map(x => ({ x: x * T, lit: false }));
    s.hearts = level.hearts.map(([x, y]) => ({ x: x * T, y: at(y) - 6, got: false }));
    return s;
  }
  function spawn(x) { me = { x, y: GROUND - 34, w: 14, h: 34, vx: 0, vy: 0, face: 1, on: null, air: 0, safe: 1.5, drop: 0, duck: false, run: 0, land: 0 }; trail = []; }
  function load(level) {
    stage = build(level); bits = []; time = 0; clock = clock || 0; lives = 3; shake = 0; words = null; panel.hidden = true; stage.from = stage.start; stage.over = false;
    spawn(stage.start); for (const k in keys) keys[k] = false;
    if (level) speak(level.hint + "...", 3); else speak(touch() ? "use the stick. stand at a door and push it up." : "a and d to walk, w to jump. press w at a door.", 6);
    $("#game-exit").textContent = level ? "Leave level" : "Stop playing"; root.setAttribute("aria-label", level ? `${level.name} level` : "Level doors");
  }
  function speak(text, sec) { words = { text, left: sec }; $("#say").textContent = `Aurora: ${text}`; }
  const got = () => stage.hearts.filter(h => h.got).length;
  function go(level) { // a level, or null for the hall
    if (lock) return; lock = true;
    HG.vfx.warp(() => { lock = false; if (active) load(level); });
  }

  /* ---- rules ---- */
  function pop(x, y, n, cols) { const lvl = HG.settings.vfx; if (lvl === "off") return; if (lvl === "less") n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 30 + Math.random() * 90; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: .4 + Math.random() * .5, col: cols[i % cols.length] }); } }
  function hurt(text) {
    lives--; HG.audio.play("hurt"); pop(me.x + 7, me.y + 17, 22, [C.red, C.vio, C.pale]); if (HG.settings.vfx === "full" && !HG.calm) shake = .3;
    if (lives <= 0) { finish(false); return; }
    spawn(stage.from); speak(text, 2.4);
  }
  function finish(won) {
    stage.over = true; const l = stage.level, n = got(), all = stage.hearts.length, sec = Math.round(time * 10) / 10;
    let note = "";
    if (won) {
      HG.audio.play("win"); HG.vfx.hearts(innerWidth / 2, innerHeight * .4);
      const old = saved[l.id]; if (!old || n > old.hearts) note = old ? "New best hearts." : "";
      saved[l.id] = { hearts: Math.max(n, old?.hearts ?? 0), time: Math.min(sec, old?.time ?? Infinity) };
      if (old && sec < old.time) note = "New best time.";
      try { localStorage.setItem("hg-game", JSON.stringify(saved)); } catch {}
    }
    const line = won ? (n === all ? "every heart... you found them all. wow." : "we made it. ...can we nap now?") : "it's okay. we can try again. or nap.";
    $("#game-title").textContent = won ? `${l.name} cleared` : "Out of hearts";
    $("#game-line").textContent = `Aurora: ${line}`;
    $("#game-score").textContent = `Hearts ${n} of ${all}. Time ${sec.toFixed(1)} s.${won ? ` Best: ${saved[l.id].hearts} hearts, ${saved[l.id].time.toFixed(1)} s. ${note}` : ""}`;
    $("#game-again").textContent = won ? "Play again" : "Try again";
    panel.hidden = false; $("#game-again").focus({ preventScroll: true });
  }
  const hit = (a, x, y, w, h) => a.x < x + w && a.x + a.w > x && a.y < y + h && a.y + a.h > y;
  function step(dt) {
    clock += dt; if (stage.over) return;
    if (stage.level) time += dt;
    const beat = clock * BEAT;
    // platforms first, carrying her along
    for (const m of stage.movers) {
      const ox = m.x, oy = m.y;
      if (m.kind === "pulse") m.y = m.base - (.5 - .5 * Math.cos((beat + m.o) * Math.PI)) * 10; else m.x = m.a + (m.b - m.a - m.w + T * 2) * (.5 - .5 * Math.cos(clock / m.lap * 6.283));
      if (me.on === m) { me.x += m.x - ox; me.y += m.y - oy; }
    }
    // steering
    const dir = lock ? 0 : (keys.right ? 1 : 0) - (keys.left ? 1 : 0), want = dir * RUN * (me.duck ? .45 : 1), rate = (me.on ? 900 : 620) * dt;
    me.vx += Math.max(-rate, Math.min(rate, want - me.vx)); if (dir) me.face = dir;
    tap.jump -= dt; tap.up -= dt; me.safe -= dt; me.drop -= dt; me.land -= dt; me.air = me.on ? 0 : me.air + dt;
    const door = stage.doors.find(d => me.on && Math.abs(me.x + 7 - d.x) < 16);
    if (door && tap.up > 0 && !lock) { tap.up = tap.jump = 0; HG.audio.play("door"); go(door.level); return; }
    // ducking shrinks her; she stays low while something is above
    const low = keys.down && !!me.on, roof = me.duck && stage.solids.some(s => hit({ ...me, y: me.y - 14, h: 34 }, s.x, s.y, s.w, s.h));
    if (low !== me.duck && !(me.duck && roof)) { me.duck = low; const h = low ? 20 : 34; me.y += me.h - h; me.h = h; }
    if (tap.jump > 0 && me.air < .1 && !lock && !(roof && me.duck)) {
      if (keys.down && me.on && me.on.thin) { me.drop = .22; me.on = null; me.air = 1; } else { me.vy = -JUMP; me.on = null; me.air = 1; HG.audio.play("jump"); pop(me.x + 7, me.y + me.h, 5, [C.rose, C.vio]); }
      tap.jump = 0;
    }
    if (!keys.jump && me.vy < -130) me.vy = -130; // a short press is a small hop
    me.vy = Math.min(me.vy + GRAVITY * dt, 420);
    // sideways
    me.x = Math.max(0, Math.min(stage.width - me.w, me.x + me.vx * dt));
    for (const s of stage.solids) if (hit(me, s.x, s.y, s.w, s.h)) { me.x = me.x + me.w / 2 < s.x + s.w / 2 ? s.x - me.w : s.x + s.w; me.vx = 0; }
    // up and down
    const foot = me.y + me.h, was = me.on; me.y += me.vy * dt; me.on = null;
    for (const s of stage.solids) if (hit(me, s.x, s.y, s.w, s.h)) { if (me.vy >= 0) { me.y = s.y - me.h; me.on = s; } else me.y = s.y + s.h; me.vy = 0; }
    if (me.vy >= 0 && me.drop <= 0 && !me.on) for (const p of [...stage.planks, ...stage.movers]) if (me.x + me.w > p.x + 1 && me.x < p.x + p.w - 1 && foot <= p.y + 3 && me.y + me.h >= p.y) { p.thin = true; me.y = p.y - me.h; me.vy = 0; me.on = p; break; }
    if (me.on && !was) me.land = .1;
    me.run += Math.abs(me.vx) * dt;
    trail.push([me.x + 7, me.y + me.h, me.face, me.vx, !!me.on]); if (trail.length > 60) trail.shift();
    if (words && (words.left -= dt) <= 0) words = null;
    if (!stage.level) return;
    // hearts, checkpoints, dangers
    for (const h of stage.hearts) if (!h.got && hit(me, h.x - 8, h.y - 8, 16, 16)) { h.got = true; HG.audio.play("coin", false, 1 + (got() % 5) * .06); pop(h.x, h.y, 9, [C.rose, C.pale, C.red]); }
    for (const s of stage.saves) if (!s.lit && me.x > s.x) { s.lit = true; stage.from = s.x; HG.audio.play("chime"); pop(s.x, GROUND - 34, 14, [C.rose, C.pale]); }
    if (me.x + me.w > stage.goal) { finish(true); return; }
    if (me.y > GROUND + 70) { hurt("that was a long way down..."); return; }
    for (const f of stage.foes) {
      if (f.gone) { f.gone += dt; continue; }
      f.x += f.dir * 26 * dt; if (f.x < f.a) f.dir = 1; if (f.x > f.b) f.dir = -1;
      if (!hit(me, f.x - 7, GROUND - 13, 14, 13)) continue;
      if (me.vy > 0 && foot < GROUND - 5) { f.gone = .01; me.vy = keys.jump ? -JUMP * .95 : -210; HG.audio.play("stomp"); pop(f.x, GROUND - 8, 14, [C.vio, C.pur, C.pale]); }
      else if (me.safe <= 0) { hurt("ow... they're grumpy today."); return; }
    }
    if (me.safe <= 0) for (const s of stage.spikes) if (hit(me, s.x + 3, GROUND - 7, s.w - 6, 7)) { hurt("pointy. noted."); return; }
  }

  /* ---- drawing ---- */
  let vw = 1, vh = 1, scale = 1, cam = 0, top = 0;
  const touch = () => matchMedia("(pointer: coarse)").matches || root.classList.contains("touch");
  function fit() {
    const r = root.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (!r.width) return;
    scale = Math.max(1, Math.min(r.width / 245, r.height / 250)); vw = r.width / scale; vh = r.height / scale;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); c.setTransform(d * scale, 0, 0, d * scale, 0, 0);
    const under = Math.max(34, Math.min(touch() ? 185 / scale : 34, vh - 218)); top = GROUND + under - vh; // room for the stick under the ground
  }
  const box = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  function heart(x, y, s, col) { c.fillStyle = col; HG.HEART.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === "X") c.fillRect(x + (i - 3.5) * s, y + (j - 3) * s, s + .15, s + .15); }); }
  function disc(x, y, r, spin) {
    c.fillStyle = C.mid; c.beginPath(); c.ellipse(x, y, r, r, 0, 0, 7); c.fill(); c.strokeStyle = C.pur; c.lineWidth = 1; for (const k of [.85, .68, .52]) { c.beginPath(); c.arc(x, y, r * k, spin, spin + 5); c.stroke(); }
    c.fillStyle = C.red; c.beginPath(); c.arc(x, y, r * .34, 0, 7); c.fill(); heart(x, y, r * .05, C.pale);
  }
  function bricks(x, y, w, h, lid) {
    const a = Math.max(x, cam - 2), b = Math.min(x + w, cam + vw + 2), e = Math.min(y + h, top + vh); if (b <= a || e <= y) return;
    box(C.deep, a, y, b - a, e - y); c.fillStyle = C.wine;
    for (let j = 0, yy = y; yy < e; j++, yy += 8) for (let xx = Math.floor((a - x) / 16) * 16 + x - (j % 2 ? 8 : 0); xx < b; xx += 16) { const l = Math.max(a, xx), r = Math.min(b, xx + 15); if (r > l) c.fillRect(l, yy, r - l, Math.min(7, e - yy)); }
    box(lid ?? C.rose, a, y, b - a, 2); box(C.red, a, y + 2, b - a, 2);
  }
  const PUP = ["..........k.k...", "..........kkk...", ".k.......kkEkk..", "k........kkwwwn.", "kk..kkkkkkwwww..", ".kkkkkkkkkww....", "..kkkkkkkkw.....", "..kkwwwwkkw....."], LEGS = [["..kk....kk......", "..w......w......"], [".kk.k...kk.k....", ".w..w...w...w..."]], FUR = { k: "#5b3f96", w: C.pale, E: C.mid, n: C.mid };
  function pup(x, y, face, vx, ground) {
    const f = Math.abs(vx) > 10 || !ground ? Math.floor(clock * 9) % 2 : 0, rows = [...PUP, ...LEGS[f]];
    rows.forEach((r, j) => { for (let i = 0; i < 16; i++) if (FUR[r[i]]) box(FUR[r[i]], x + (face > 0 ? i - 8 : 7 - i) * 1.25, y - (10 - j) * 1.25, 1.3, 1.3); });
  }
  function aurora() {
    if (!sheet.naturalWidth) return;
    let f; const right = me.face > 0, row = right ? 8 : 16;
    if (lock || stage.over) f = 88; else if (!me.on) f = me.vy < -90 ? 33 : me.vy < 90 ? 34 : 35; else if (me.duck) f = 32; else if (Math.abs(me.vx) > 14) f = row + Math.floor(me.run / 13) % 8; else f = clock % 4 < .2 ? 89 : 88;
    // jump frames float inside their cell; this puts the boots on the ground line
    const lift = { 33: 5, 34: 21, 35: 9 }[f] ?? 0, k = 40 / 115;
    if (me.safe > 0 && stage.level && time > 1.5 && Math.floor(clock * 12) % 2) return;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(sheet, f % 8 * 112, (f >> 3) * 122, 112, 122, me.x + 7 - 56 * k, me.y + me.h - (118 - lift) * k, 112 * k, 122 * k);
  }
  function text(s, x, y, size, col, align = "center") { c.font = `500 ${size}px "Pixelify Sans", monospace`; c.textAlign = align; c.fillStyle = col; c.fillText(s, x, y); }
  function backdrop() {
    const calm = HG.calm, g = c.createLinearGradient(0, top, 0, GROUND); g.addColorStop(0, C.mid); g.addColorStop(1, stage.level ? "#35124a" : "#2a1450"); c.fillStyle = g; c.fillRect(cam, top, vw, vh);
    if (!stage.level) { // hall: brick wall and torches
      c.fillStyle = "rgba(74,36,128,.28)"; for (let j = 0, y = GROUND - 12; y > top - 12; j++, y -= 12) for (let x = Math.floor(cam / 28) * 28 - (j % 2 ? 14 : 0); x < cam + vw; x += 28) c.fillRect(x, y, 26, 10);
      for (let x = 8.5 * T; x < stage.width; x += 7 * T) { const k = calm ? 0 : Math.floor(clock * 7 + x) % 3; c.globalAlpha = .15; c.fillStyle = C.red; c.beginPath(); c.arc(x, 128, 26, 0, 7); c.fill(); c.globalAlpha = 1; box(C.wine, x - 2, 134, 4, 14); box(C.red, x - 4, 125 - k, 8, 9 + k); box(C.pale, x - 2, 129 - k, 4, 5); }
      return;
    }
    const p = calm ? 0 : cam * .8; // far layer moves slowly
    for (let i = Math.floor((cam - p) / 330) - 1; i < (cam - p + vw) / 330 + 1; i++) disc(p + i * 330 + 200, 92, 58, calm ? 0 : clock * .8);
    const q = calm ? 0 : cam * .55, beat = Math.max(0, 1 - (clock * BEAT % 1) * 1.6);
    for (let i = Math.floor((cam - q) / 14); i < (cam - q + vw) / 14; i++) { const h = 14 + Math.abs(Math.sin(i * 1.7)) * 46 * (calm ? .7 : .5 + beat * .35 + HG.level * .5); c.fillStyle = i % 3 ? "#4a2480" : "#6b1a4a"; c.globalAlpha = .75; c.fillRect(q + i * 14, GROUND - h, 10, h); } c.globalAlpha = 1;
  }
  function render() {
    const goal = Math.max(touch() && vw > 400 ? -140 : 0, Math.min( /* sideways phones: keep her clear of the stick */ stage.width - vw, me.x + 7 - vw * .42 + me.face * 14)), wide = stage.width > vw;
    cam += ((wide ? goal : (stage.width - vw) / 2) - cam) * (HG.calm ? 1 : .12); if (Math.abs(goal - cam) > vw && wide) cam = goal;
    c.save(); const j = shake > 0 ? Math.sin(clock * 90) * shake * 10 : 0; c.translate(-Math.round((cam + j) * scale) / scale, -top); backdrop();
    const seen = (x, w = 0) => x + w > cam - 40 && x < cam + vw + 40;
    for (const d of stage.doors) {
      const near = Math.abs(me.x + 7 - d.x) < 16, won = saved[d.level.id];
      box(C.rose, d.x - 24, GROUND - 62, 48, 62); box(C.rose, d.x - 18, GROUND - 70, 36, 8); box(C.rose, d.x - 10, GROUND - 74, 20, 4);
      box(near ? "#7a1a55" : C.mid, d.x - 18, GROUND - 56, 36, 56); box(near ? "#7a1a55" : C.mid, d.x - 12, GROUND - 64, 24, 8);
      if (!near) for (let i = 0; i < 6; i++) { box(d.level.wood[i % 2], d.x - 18 + i * 6, GROUND - (i % 5 ? 63 : 55), 5.4, i % 5 ? 63 : 55); } else { c.globalAlpha = .5 + Math.sin(clock * 5) * .15; heart(d.x, GROUND - 30, 4, C.vio); heart(d.x, GROUND - 30, 2.4, C.pale); c.globalAlpha = 1; }
      if (!near) disc(d.x, GROUND - 38, 10, 0);
      text(d.level.name, d.x, GROUND - 92, 13, C.ink); text(won ? `${won.hearts} of ${d.level.hearts.length} hearts` : "not cleared yet", d.x, GROUND - 81, 8, C.rose);
      if (won) heart(d.x, GROUND - 67, 1.2, C.red);
    }
    for (const s of stage.solids) if (seen(s.x, s.w)) bricks(s.x, s.y, s.w, s.h, s.y < GROUND ? C.vio : C.rose);
    for (const p of stage.planks) if (seen(p.x, p.w)) { box(C.vio, p.x, p.y, p.w, 3); box(C.pur, p.x, p.y + 3, p.w, 4); for (let x = 4; x < p.w; x += 12) box(C.dark, p.x + x, p.y + 7, 3, 4); }
    for (const m of stage.movers) if (seen(m.x, m.w)) { if (m.kind === "pulse") { box(C.pale, m.x, m.y, m.w, 3); box(C.red, m.x, m.y + 3, m.w, 6); for (let x = 3; x < m.w - 3; x += 6) box(C.rose, m.x + x, m.y + 5, 3, 2); } else { const x = m.x + m.w / 2; c.save(); c.translate(x, m.y + 5); c.scale(1, .24); disc(0, 0, m.w / 2, clock * 4); c.restore(); box(C.rose, m.x + 4, m.y, m.w - 8, 1.5); } }
    for (const s of stage.spikes) if (seen(s.x, s.w)) for (let x = 0; x < s.w; x += 8) { c.fillStyle = C.pale; c.beginPath(); c.moveTo(s.x + x, GROUND); c.lineTo(s.x + x + 4, GROUND - 9); c.lineTo(s.x + x + 8, GROUND); c.fill(); c.fillStyle = C.red; c.fillRect(s.x + x + 3, GROUND - 3, 2, 3); }
    for (const s of stage.saves) if (seen(s.x)) { box(C.rose, s.x - 1, GROUND - 36, 3, 36); heart(s.x + 8, GROUND - 31, s.lit ? 2 + Math.sin(clock * 5) * .15 : 1.7, s.lit ? C.red : "#4a3a66"); }
    for (const h of stage.hearts) if (!h.got && seen(h.x)) { const y = h.y + (HG.calm ? 0 : Math.sin(clock * 3 + h.x) * 2); heart(h.x, y, 1.9, C.wine); heart(h.x, y, 1.4, C.rose); }
    for (const f of stage.foes) if (seen(f.x) && f.gone < .25) { const hop = f.gone ? 0 : Math.abs(Math.sin(clock * BEAT * Math.PI)) * 2, h = f.gone ? 4 : 12; box("#b893e6", f.x - 8, GROUND - h - 1 - hop, 16, h + 1); box(C.mid, f.x - 7, GROUND - h - hop, 14, h); if (!f.gone) { box(C.mid, f.x - 6, GROUND - 15 - hop, 3, 4); box(C.mid, f.x + 3, GROUND - 15 - hop, 3, 4); box("#ff7a9a", f.x - 4 + f.dir, GROUND - 9 - hop, 3, 3); box("#ff7a9a", f.x + 1 + f.dir, GROUND - 9 - hop, 3, 3); } }
    if (stage.goal && seen(stage.goal)) { const x = stage.goal + 12, y = GROUND - 34, b = HG.calm ? 0 : Math.sin(clock * 4) * .3; c.globalAlpha = .25; c.fillStyle = C.red; c.beginPath(); c.arc(x, y, 40, 0, 7); c.fill(); c.globalAlpha = 1;[["#d9a191", 8.4], ["#8a1c3c", 6.8], ["#5b2d96", 5.2], ["#f3cfc2", 2.4]].forEach(([col, s]) => heart(x, y, s + b, col)); }
    const t = trail[Math.max(0, trail.length - 34)]; if (t) pup(t[0] - (Math.abs(me.vx) < 10 ? t[2] * 18 : 0), t[1], t[2], t[3], t[4]);
    aurora();
    for (const b of bits) { c.globalAlpha = Math.min(1, b.life * 3); box(b.col, b.x - 1.5, b.y - 1.5, 3, 3); } c.globalAlpha = 1;
    if (words) { c.font = '500 9px "Pixelify Sans", monospace'; const max = Math.min(190, vw - 24), lines = [""]; for (const w of words.text.split(" ")) { const n = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (c.measureText(n).width > max) lines.push(w); else lines[lines.length - 1] = n; }
      const w = Math.max(...lines.map(l => c.measureText(l).width)) + 14, h = lines.length * 11 + 8, x = Math.max(cam + 6, Math.min(cam + vw - w - 6, me.x + 7 - w / 2)), y = (stage.level ? me.y + me.h - 50 : GROUND - 112) - h; box(C.pale, x + 2, y, w - 4, h); box(C.pale, x, y + 2, w, h - 4); lines.forEach((l, i) => text(l, x + 7, y + 13 + i * 11, 9, C.mid, "left")); }
    c.restore();
    if (stage.level) { for (let i = 0; i < 3; i++) heart(16 + i * 18, 18, 2, i < lives ? C.red : "#3a2a55"); heart(16, 36, 1.4, C.rose); text(`${got()} of ${stage.hearts.length}`, 26, 39, 10, C.ink, "left"); text(`${time.toFixed(1)} s`, 72, 39, 10, C.rose, "left"); }
  }
  function advance(sec) { spare += sec; while (spare >= STEP) { spare -= STEP; step(STEP); } bits = bits.filter(b => { b.life -= sec; b.vy += 260 * sec; b.x += b.vx * sec; b.y += b.vy * sec; return b.life > 0; }); shake = Math.max(0, shake - sec); }
  function frame(now) {
    if (!active) return; raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .05); last = now;
    if ($("#settings-panel").hidden && dt > 0) advance(dt); // Settings pauses the game
    render();
  }

  /* ---- controls ---- */
  const MAP = { KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", KeyS: "down", ArrowDown: "down", KeyW: "up", ArrowUp: "up", Space: "jump" };
  function press(k) { if (k === "up") tap.up = .15; if (k === "up" || k === "jump") { keys.jump = true; tap.jump = .13; } else keys[k] = true; }
  function release(k) { if (k === "up" || k === "jump") keys.jump = false; else keys[k] = false; }
  addEventListener("keydown", e => {
    if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") { if (!$("#settings-panel").hidden) return; e.stopImmediatePropagation(); leave(); return; }
    const k = MAP[e.code]; if (!k || e.target.closest?.("#settings, #game-panel") || (e.code === "Space" && e.target.closest?.("button"))) return;
    e.preventDefault(); if (!e.repeat) press(k);
  }, true);
  addEventListener("keyup", e => { const k = MAP[e.code]; if (active && k) release(k); }, true);
  const letGo = () => { for (const k in keys) keys[k] = false; knob.style.transform = ""; };
  addEventListener("blur", letGo);
  let held = null, wasUp = false;
  function steer(e) {
    const r = stick.getBoundingClientRect(), R = r.width / 2; let dx = (e.clientX - r.x - R) / R, dy = (e.clientY - r.y - R) / R; const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; }
    knob.style.transform = `translate(${dx * R * .55}px,${dy * R * .55}px)`; keys.left = dx < -.28; keys.right = dx > .28; keys.down = dy > .6;
    const up = dy < -.55; if (up && !wasUp) press("up"); if (!up && wasUp) release("up"); wasUp = up;
  }
  stick.addEventListener("pointerdown", e => { e.preventDefault(); held = e.pointerId; try { stick.setPointerCapture(held); } catch {} steer(e); });
  stick.addEventListener("pointermove", e => { if (e.pointerId === held) steer(e); });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) stick.addEventListener(t, e => { if (e.pointerId !== held) return; held = null; if (wasUp) release("up"); wasUp = false; keys.left = keys.right = keys.down = false; knob.style.transform = ""; });
  jumper.addEventListener("pointerdown", e => { e.preventDefault(); press("jump"); jumper.classList.add("down"); });
  for (const t of ["pointerup", "pointercancel", "pointerleave"]) jumper.addEventListener(t, () => { release("jump"); jumper.classList.remove("down"); });
  root.addEventListener("pointerdown", e => { if (e.pointerType === "touch" && !root.classList.contains("touch")) { root.classList.add("touch"); fit(); } });
  root.addEventListener("contextmenu", e => e.preventDefault());
  $("#game-again").addEventListener("click", () => { HG.audio.play("block"); go(stage.level); });
  $("#game-hall").addEventListener("click", () => { HG.audio.play("block"); go(null); });
  $("#game-exit").addEventListener("click", () => leave());
  function leave() { HG.audio.play("tape"); if (stage.level) go(null); else close(); }

  /* ---- opening and closing ---- */
  function open() {
    if (active) return; active = true; opener = HG.nav.at; root.hidden = false; root.classList.toggle("touch", matchMedia("(pointer: coarse)").matches || (navigator.maxTouchPoints > 0 && innerWidth < 900));
    document.body.classList.add("playing"); $(".top").inert = $("#page").inert = true; HG.settingsUi.toggle(false); HG.vfx.leave();
    clock = 0; cam = 0; spare = 0; lock = false; fit(); load(null); root.focus({ preventScroll: true }); HG.audio.play("portal"); HG.vfx.warp();
    dispatchEvent(new CustomEvent("hg-game")); last = performance.now(); render(); raf = requestAnimationFrame(frame);
  }
  function close() {
    if (!active) return; active = false; lock = false; cancelAnimationFrame(raf); letGo(); root.hidden = true; document.body.classList.remove("playing"); $(".top").inert = $("#page").inert = false;
    dispatchEvent(new CustomEvent("hg-game")); $(`#view-${HG.nav.roomOf(HG.nav.at)} h1`)?.focus({ preventScroll: true });
  }
  addEventListener("resize", () => { if (active) { fit(); render(); } });
  addEventListener("hg-view", () => { if (active && HG.nav.at !== opener) close(); }); // the browser's Back button ends the game
  HG.game = {
    open, close, get active() { return active; },
    // For tests: read the state, hold keys and run time forward without waiting.
    get state() { return { stage: stage?.level?.id ?? "hall", x: me.x, y: me.y, vy: me.vy, ground: !!me.on, on: me.on?.kind, lives, hearts: got(), time, over: stage.over, duck: me.duck, words: words?.text }; },
    get world() { return stage; }, press, release, advance
  };
})();
