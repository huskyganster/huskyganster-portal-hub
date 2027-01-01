// v2.2.0  Play with Aurora: a side-scrolling hall with a door to every room's game, a second hall (Adventure)
// with the platform levels, and the rules of js/levels.js.
// Units are game pixels; a tile is 16. All art besides Aurora's sheet is drawn here in code.
(() => {
  const HG = globalThis.HG, $ = s => document.querySelector(s);
  const T = 16, GROUND = 208, STEP = 1 / 120, RUN = 128, GRAVITY = 900, JUMP = 338, BEAT = 1.4; // beats per second
  const C = { mid: "#120a24", dark: "#24123f", pur: "#4a2480", vio: "#8a4fd0", wine: "#5c1228", deep: "#3d0b1c", red: "#a3224a", rose: "#d9a191", pale: "#f3cfc2", ink: "#fff4ef" };
  const at = t => GROUND - t * T; // tiles above the ground, to a y position

  const ALL = globalThis.HG_LEVELS, LEVELS = ALL.filter(l => !l.solo), GLITCH = 3.6, SHOWN = 2.3, HOLD = .75, BACK = 2.4; // seconds: glitch cycle, time solid, bubble life, bubble return

  /* ---- page elements ---- */
  const root = $("#game"), cv = root.querySelector("canvas"), c = cv.getContext("2d"), panel = $("#game-panel"), stick = $("#stick"), knob = stick.firstElementChild, jumper = $("#jump");
  const sheet = new Image(); sheet.src = "assets/aurora.webp";
  let saved = {}; try { saved = JSON.parse(localStorage.getItem("hg-game")) ?? {}; } catch {}
  if (typeof saved !== "object") saved = {};

  let wing = "games"; // which hall: "games" or "adventure"
  const level = l => ({ id: l.id, name: l.name, icon: l.icon, wood: l.wood, track: l.track ?? l.id, done: !!saved[l.id], sub: saved[l.id] ? `${saved[l.id].hearts} of ${l.hearts.length} hearts` : "not cleared yet", enter: () => go(l) });
  function doorsOf() {
    if (wing === "adventure") return LEVELS.map(level);
    const games = HG.arcade?.games ?? {}, obby = ALL.find(l => l.id === "obby");
    const list = ["music", "gaming", "tiktok", "obby", "discord", "about", "linktree", "bedroom", "race"].flatMap(id => id === "obby" ? [{ ...level(obby), sub: saved.obby ? level(obby).sub : "Roblox" }] : games[id] ? [{ id, name: games[id].title, icon: games[id].icon, wood: HG.nav.wood(games[id].room), track: games[id].track, done: !!HG.arcade.best(id), sub: HG.arcade.best(id)?.split(/, (?=.* points)|\.$/)[0] ?? HG.nav.name(games[id].room), enter: () => visit(id) }] : []);
    return [...list, { id: "adventure", name: "Adventure", icon: "wrench", wood: ["#8d5450", "#6b3a40"], track: null, done: LEVELS.every(l => saved[l.id]), sub: `${LEVELS.filter(l => saved[l.id]).length} of ${LEVELS.length} levels cleared`, enter: () => hall("adventure") }];
  }
  let solo = null; // the level opened straight from a room, without the hall
  let active = false, stage = null, me, trail, bits, time, clock, lives, shake, words, lock = false, raf = 0, last = 0, spare = 0, opener = null;
  const keys = { left: false, right: false, down: false, jump: false }, tap = { jump: 0, up: 0 };

  function build(level) {
    const box = ([x, y, w, h]) => ({ x: x * T, y: at(y + h), w: w * T, h: h * T });
    const s = { level, solids: [], planks: [], movers: [], spikes: [], foes: [], saves: [], hearts: [], pups: [], doors: [] };
    if (!level) { // the hall
      const list = doorsOf(); s.width = Math.max(26, 12 + list.length * 7) * T; s.start = 3 * T; s.solids.push({ x: -T * 14, y: GROUND, w: s.width + T * 18, h: 400 });
      s.doors = list.map((d, i) => ({ ...d, x: (12 + i * 7) * T }));
      return s;
    }
    s.width = level.width * T; s.start = level.start * T; s.goal = { x: level.goal[0] * T, y: at(level.goal[1]) };
    s.solids = [...level.ground.map(([a, b]) => ({ x: a * T, y: GROUND, w: (b - a) * T, h: 400 })), ...level.blocks.map(box)];
    s.planks = level.planks.map(([x, y, w]) => ({ x: x * T, y: at(y), w: w * T }));
    s.movers = [...(level.pulse ?? []).map(([x, y, w, o]) => ({ kind: "pulse", x: x * T, y: at(y), base: at(y), w: w * T, o })),
      ...(level.discs ?? []).map(([a, b, y, lap]) => ({ kind: "disc", a: a * T, b: b * T, x: a * T, y: at(y), w: 3 * T, lap })),
      ...(level.slides ?? []).map(([a, b, y, w, lap]) => ({ kind: "slide", a: a * T, b: (b - w) * T, x: a * T, y: at(y), w: w * T, lap })),
      ...(level.lifts ?? []).map(([x, a, b, w, lap]) => ({ kind: "lift", x: x * T, a: at(a), b: at(b), y: at(a), w: w * T, lap })),
      ...(level.glitch ?? []).map(([x, y, w, o]) => ({ kind: "glitch", x: x * T, y: at(y), w: w * T, o, out: false })),
      ...(level.bubbles ?? []).map(([x, y, w]) => ({ kind: "bubble", x: x * T, y: at(y), w: w * T, hot: 0, away: 0, out: false }))];
    s.spikes = level.spikes.map(([x, w, y = 0]) => ({ x: x * T, y: at(y), w: w * T }));
    s.foes = level.foes.map(([x, a, b, y = 0], i) => ({ x: x * T, y: at(y), a: a * T, b: b * T, dir: i % 2 ? 1 : -1, gone: 0 }));
    s.saves = level.saves.map(([x, y = 0]) => ({ x: x * T, y: at(y), lit: false }));
    s.pups = (level.pups ?? []).map(([x, y]) => ({ x: x * T, y: at(y), got: false }));
    s.hearts = level.hearts.map(([x, y]) => ({ x: x * T, y: at(y) - 6, got: false }));
    return s;
  }
  function spawn(x, y = GROUND) { me = { x, y: y - 34, w: 14, h: 34, vx: 0, vy: 0, face: 1, on: null, air: 0, safe: 1.5, drop: 0, duck: false, run: 0, land: 0 }; trail = []; }
  function load(level, from) { // from: the door she steps back out of
    from ??= stage?.level?.id; stage = build(level); bits = []; time = 0; clock = clock || 0; lives = 3; shake = 0; words = null; panel.hidden = true; stage.from = { x: stage.start, y: GROUND }; stage.over = false;
    const left = !level && stage.doors.find(d => d.id === from); if (left) stage.start = left.x - 7;
    spawn(stage.start); camTo = true; HG.audio.scene(level?.track ?? level?.id ?? null); if (level?.climb) HG.audio.mix(.15); for (const k in keys) keys[k] = false;
    if (level) speak(level.hint + "...", 3); else if (wing === "adventure") speak("the old levels... i still like these.", 4); else speak(touch() ? "use the stick. stand at a door and push it up." : "a and d to walk, w to jump. press w at a door.", 6);
    $("#game-hall").textContent = solo ? "Back to the room" : "Back to the hall"; $("#game-exit").textContent = level && !solo ? "Leave level" : !level && wing === "adventure" ? "Back to the games" : "Stop playing"; root.setAttribute("aria-label", level ? `${level.name} level` : wing === "adventure" ? "Adventure level doors" : "Game doors");
  }
  function speak(text, sec) { words = { text, left: sec }; $("#say").textContent = `Aurora: ${text}`; }
  const got = () => stage.hearts.filter(h => h.got).length;
  function go(level) { // a level, or null for the hall
    if (lock) return; if (!level && solo) { close(); return; } lock = true;
    HG.vfx.warp(() => { lock = false; if (active) load(level); });
  }

  function hall(to, from) { // walk between the two halls
    if (lock) return; lock = true;
    HG.vfx.warp(() => { lock = false; if (active) { wing = to; stage = null; load(null, from); } });
  }
  function visit(id) { // a room's game takes over the screen, then hands it back at the same door
    if (lock) return; lock = true;
    HG.vfx.warp(() => { lock = false; if (!active) return; close(true); HG.arcade.open(id, () => open(null, id)); });
  }

  /* ---- rules ---- */
  function pop(x, y, n, cols) { const lvl = HG.settings.vfx; if (lvl === "off") return; if (lvl === "less") n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 30 + Math.random() * 90; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: .4 + Math.random() * .5, col: cols[i % cols.length] }); } }
  function hurt(text) {
    lives--; HG.audio.play("hurt"); pop(me.x + 7, me.y + 17, 22, [C.red, C.vio, C.pale]); if (HG.settings.vfx === "full" && !HG.calm) shake = .3;
    if (lives <= 0) { finish(false); return; }
    spawn(stage.from.x, stage.from.y); speak(text, 2.4);
  }
  function finish(won) {
    stage.over = true; const l = stage.level, n = got(), all = stage.hearts.length, sec = Math.round(time * 10) / 10;
    let note = ""; HG.audio.dip();
    if (won) {
      HG.audio.play("win"); HG.vfx.hearts(innerWidth / 2, innerHeight * .4);
      const old = saved[l.id]; if (!old || n > old.hearts) note = old ? "New best hearts." : "";
      saved[l.id] = { hearts: Math.max(n, old?.hearts ?? 0), time: Math.min(sec, old?.time ?? Infinity) };
      if (old && sec < old.time) note = "New best time.";
      try { localStorage.setItem("hg-game", JSON.stringify(saved)); } catch {}
    }
    const line = won ? (n === all ? (stage.pups.length && stage.pups.some(p => !p.got) ? "every heart... but i think a husky is still hiding." : "every heart... you found them all. wow.") : "we made it. ...can we nap now?") : "it's okay. we can try again. or nap.";
    $("#game-title").textContent = won ? `${l.name} cleared` : "Out of hearts";
    $("#game-line").textContent = `Aurora: ${line}`;
    $("#game-score").textContent = `Hearts ${n} of ${all}. ${stage.pups.length ? `Huskies ${stage.pups.filter(p => p.got).length} of ${stage.pups.length}. ` : ""}Time ${sec.toFixed(1)} s.${won ? ` Best: ${saved[l.id].hearts} hearts, ${saved[l.id].time.toFixed(1)} s. ${note}` : ""}`;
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
      if (m.kind === "pulse") m.y = m.base - (.5 - .5 * Math.cos((beat + m.o) * Math.PI)) * 10; else if (m.kind === "disc") m.x = m.a + (m.b - m.a - m.w + T * 2) * (.5 - .5 * Math.cos(clock / m.lap * 6.283));
      else if (m.kind === "slide") m.x = m.a + (m.b - m.a) * (.5 - .5 * Math.cos(clock / m.lap * 6.283));
      else if (m.kind === "lift") m.y = m.a + (m.b - m.a) * (.5 - .5 * Math.cos(clock / m.lap * 6.283));
      else if (m.kind === "glitch") { m.phase = (clock + m.o) % GLITCH; m.out = m.phase > SHOWN; }
      else if (m.away > 0) { m.away -= dt; m.out = m.away > 0; } // a popped bubble, on its way back
      else if (me.on === m || m.hot) { m.hot += dt; if (m.hot > HOLD) { m.hot = 0; m.away = BACK; m.out = true; HG.audio.play("pop"); pop(m.x + m.w / 2, m.y + 5, 12, [C.vio, C.pale]); } }
      if (me.on === m) { me.x += m.x - ox; me.y += m.y - oy; }
    }
    // steering
    const dir = lock ? 0 : (keys.right ? 1 : 0) - (keys.left ? 1 : 0), want = dir * RUN * (me.duck ? .45 : 1), rate = (me.on ? 900 : 620) * dt;
    me.vx += Math.max(-rate, Math.min(rate, want - me.vx)); if (dir) me.face = dir;
    tap.jump -= dt; tap.up -= dt; me.safe -= dt; me.drop -= dt; me.land -= dt; me.air = me.on ? 0 : me.air + dt;
    const door = stage.doors.find(d => me.on && Math.abs(me.x + 7 - d.x) < 16);
    if (door && tap.up > 0 && !lock) { tap.up = tap.jump = 0; HG.audio.play("door"); door.enter(); return; }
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
    if (me.vy >= 0 && me.drop <= 0 && !me.on) for (const p of [...stage.planks, ...stage.movers]) if (!p.out && me.x + me.w > p.x + 1 && me.x < p.x + p.w - 1 && foot <= p.y + 3 && me.y + me.h >= p.y) { p.thin = true; me.y = p.y - me.h; me.vy = 0; me.on = p; break; }
    if (me.on && !was) me.land = .12;
    me.run += Math.abs(me.vx) * dt;
    trail.push([me.x + 7, me.y + me.h, me.face, me.vx, !!me.on]); if (trail.length > 60) trail.shift();
    if (words && (words.left -= dt) <= 0) words = null;
    if (!stage.level) return;
    // hearts, checkpoints, dangers
    for (const h of stage.hearts) if (!h.got && hit(me, h.x - 8, h.y - 8, 16, 16)) { h.got = true; HG.audio.play("coin", false, 1 + (got() % 5) * .06); pop(h.x, h.y, 9, [C.rose, C.pale, C.red]); }
    for (const p of stage.pups) if (!p.got && hit(me, p.x - 10, p.y - 14, 20, 14)) { p.got = true; HG.audio.play("howl"); pop(p.x, p.y - 8, 14, [C.rose, C.pale, C.vio]); speak("oh! you found one. good dog.", 2); }
    for (const s of stage.saves) if (!s.lit && (stage.level.climb ? Math.abs(me.x + 7 - s.x) < 16 && Math.abs(me.y + me.h - s.y) < 6 : me.x > s.x)) { s.lit = true; stage.from = { x: s.x, y: s.y }; HG.audio.play("chime"); pop(s.x, s.y - 34, 14, [C.rose, C.pale]); }
    if (stage.level.climb) HG.audio.mix(Math.round(Math.min(1, .15 + (GROUND - me.y) / (GROUND - stage.goal.y)) * 10) / 10);
    if (stage.level.climb ? hit(me, stage.goal.x - 12, stage.goal.y - 44, 24, 44) : me.x + me.w > stage.goal.x) { finish(true); return; }
    if (me.y > GROUND + 70) { hurt("that was a long way down..."); return; }
    for (const f of stage.foes) {
      if (f.gone) { f.gone += dt; continue; }
      f.x += f.dir * 26 * dt; if (f.x < f.a) f.dir = 1; if (f.x > f.b) f.dir = -1;
      if (!hit(me, f.x - 7, f.y - 13, 14, 13)) continue;
      if (me.vy > 0 && foot < f.y - 5) { f.gone = .01; me.vy = keys.jump ? -JUMP * .95 : -210; HG.audio.play("stomp"); pop(f.x, f.y - 8, 14, [C.vio, C.pur, C.pale]); }
      else if (me.safe <= 0) { hurt("ow... they're grumpy today."); return; }
    }
    if (me.safe <= 0) for (const s of stage.spikes) if (hit(me, s.x + 3, s.y - 7, s.w - 6, 7)) { hurt("pointy. noted."); return; }
  }

  /* ---- drawing ---- */
  let vw = 1, vh = 1, scale = 1, cam = 0, top = 0, rest = 0, camTo = true; // rest: the view's top edge when she is on the ground
  const touch = () => matchMedia("(pointer: coarse)").matches || root.classList.contains("touch");
  function fit() {
    const r = root.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (!r.width) return;
    scale = Math.max(1, Math.min(r.width / 245, r.height / 250)); vw = r.width / scale; vh = r.height / scale;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); c.setTransform(d * scale, 0, 0, d * scale, 0, 0);
    const under = Math.max(34, Math.min(touch() ? 185 / scale : 34, vh - 218)); rest = top = GROUND + under - vh; camTo = true; // room for the stick under the ground
  }
  const box = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  function heart(x, y, s, col) { c.fillStyle = col; HG.HEART.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === "X") c.fillRect(x + (i - 3.5) * s, y + (j - 3) * s, s + .15, s + .15); }); }
  function disc(x, y, r, spin) {
    c.fillStyle = C.mid; c.beginPath(); c.ellipse(x, y, r, r, 0, 0, 7); c.fill(); c.strokeStyle = C.pur; c.lineWidth = 1; for (const k of [.85, .68, .52]) { c.beginPath(); c.arc(x, y, r * k, spin, spin + 5); c.stroke(); }
    c.fillStyle = C.red; c.beginPath(); c.arc(x, y, r * .34, 0, 7); c.fill(); heart(x, y, r * .05, C.pale);
  }
  // Ground and blocks take the level's colours: [face, lines, top edge, block edge]
  const LOOK = { about: ["#3d0b1c", "#5a2030", "#d9a191", "#b0736d"], gaming: ["#1c0f38", "#33205f", "#8a4fd0", "#ff7a9a"], tiktok: ["#170c2c", "#2b1a4a", "#a3224a", "#e58ab0"], roblox: ["#4a1838", "#6b2a50", "#d9a191", "#b893e6"], discord: ["#24123f", "#3d2470", "#8a4fd0", "#f3cfc2"], linktree: ["#3d1a24", "#5a2a30", "#b893e6", "#d9a191"] };
  function bricks(x, y, w, h, lid) {
    const look = LOOK[stage.level?.look ?? stage.level?.id]; if (look) lid = lid === C.vio ? look[3] : look[2];
    const a = Math.max(x, cam - 2), b = Math.min(x + w, cam + vw + 2), e = Math.min(y + h, top + vh); if (b <= a || e <= y) return;
    box(look?.[0] ?? C.deep, a, y, b - a, e - y); c.fillStyle = look?.[1] ?? C.wine;
    for (let j = 0, yy = y; yy < e; j++, yy += 8) for (let xx = Math.floor((a - x) / 16) * 16 + x - (j % 2 ? 8 : 0); xx < b; xx += 16) { const l = Math.max(a, xx), r = Math.min(b, xx + 15); if (r > l) c.fillRect(l, yy, r - l, Math.min(7, e - yy)); }
    box(lid ?? C.rose, a, y, b - a, 2); if (!look) box(C.red, a, y + 2, b - a, 2);
  }
  const PUP = ["..........k.k...", "..........kkk...", ".k.......kkEkk..", "k........kkwwwn.", "kk..kkkkkkwwww..", ".kkkkkkkkkww....", "..kkkkkkkkw.....", "..kkwwwwkkw....."], LEGS = [["..kk....kk......", "..w......w......"], [".kk.k...kk.k....", ".w..w...w...w..."]], FUR = { k: "#5b3f96", w: C.pale, E: C.mid, n: C.mid };
  function pup(x, y, face, vx, ground) {
    const f = Math.abs(vx) > 10 || !ground ? Math.floor(clock * 9) % 2 : 0, rows = [...PUP, ...LEGS[f]];
    rows.forEach((r, j) => { for (let i = 0; i < 16; i++) if (FUR[r[i]]) box(FUR[r[i]], x + (face > 0 ? i - 8 : 7 - i) * 1.25, y - (10 - j) * 1.25, 1.3, 1.3); });
  }
  function aurora() {
    if (!sheet.naturalWidth) return;
    // Side views live on rows 13 (facing right) and 14 (left): land, push off, rise, fall, duck, creep x3.
    let f; const right = me.face > 0, row = right ? 8 : 16, side = right ? 104 : 112;
    if (lock || stage.over) f = 88; else if (!me.on && me.air > .03) f = side + (me.vy < -190 ? 1 : me.vy < 70 ? 2 : 3); else if (me.duck) f = side + 4 + (Math.abs(me.vx) > 6 ? Math.floor(me.run / 7) % 4 : 0); else if (me.land > 0 && Math.abs(me.vx) < 60) f = side; else if (Math.abs(me.vx) > 14) f = row + Math.floor(me.run / 13) % 8; else f = clock % 4 < .2 ? 89 : 88;
    const k = 40 / 115;
    if (me.safe > 0 && stage.level && time > 1.5 && Math.floor(clock * 12) % 2) return;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(sheet, f % 8 * 112, (f >> 3) * 122, 112, 122, me.x + 7 - 56 * k, me.y + me.h - 118 * k, 112 * k, 122 * k);
  }
  function text(s, x, y, size, col, align = "center") { c.font = `500 ${size}px "Pixelify Sans", monospace`; c.textAlign = align; c.fillStyle = col; c.fillText(s, x, y); }
  /* ---- one backdrop per level. t is time, m how far the view has moved; far layers follow it, so they seem to drift ---- */
  const SKY = { about: ["#24123f", "#4a1c44"], gaming: ["#0d0720", "#2a1450"], tiktok: ["#120a24", "#5c1240"], roblox: ["#24123f", "#6b2a6b"], discord: ["#1a0f38", "#3a1f6e"], linktree: ["#120a24", "#3a1850"] };
  const tiles = (step, slow, m, fn) => { const o = m * slow; for (let i = Math.floor((cam - o) / step) - 1; i <= (cam - o + vw) / step + 1; i++) fn(o + i * step, i, Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1); };
  const stars = (t, n = 40) => { for (let i = 0; i < n; i++) if ((i * 7 + Math.floor(t * 1.5)) % 6) box(i % 3 ? "#8a6fc0" : C.pale, cam + i * 97 % vw, top + i * 53 % (vh * .7), 1.5, 1.5); };
  const SCENERY = {
    about(t, m) { // papered bedroom wall, windows and picture frames
      tiles(28, .3, m, (x, i) => { c.globalAlpha = .16; for (let y = GROUND - 30, j = 0; y > top - 20; y -= 34, j++) heart(x + (j % 2 ? 14 : 0), y, 1.4, C.rose); c.globalAlpha = 1; });
      tiles(190, .3, m, (x, i) => { box(C.wine, x + 20, 72, 62, 58); box(C.mid, x + 25, 77, 52, 48); disc2(x + 58, 92, 8, C.pale); for (let k = 0; k < 7; k++) box("#cdb8ee", x + 27 + k * 7 % 48, 78 + (k * 13 + t * 8) % 44, 1.5, 1.5); box(C.wine, x + 49, 77, 3, 48); box(C.wine, x + 25, 99, 52, 3); box("#6b3a40", x + 118, 88, 36, 30); box(C.dark, x + 121, 91, 30, 24); heart(x + 136, 103, 2.4, C.red); });
      box("#3a1838", cam, GROUND - 16, vw, 16); box(C.wine, cam, GROUND - 17, vw, 2);
    },
    gaming(t, m) { // a grid running to the horizon, big pixels, scan bars
      c.strokeStyle = "rgba(138,79,208,.28)"; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 9; i++) { const z = ((i + t * .6) % 9) / 9, y = 128 + z * z * 80; c.moveTo(cam, y); c.lineTo(cam + vw, y); } for (let i = -9; i <= 9; i++) { c.moveTo(cam + vw / 2 + i * 14, 128); c.lineTo(cam + vw / 2 + i * 62, GROUND); } c.stroke();
      tiles(74, .7, m, (x, i, r) => { const on = Math.floor(t * 2 + r * 9) % 5; c.globalAlpha = .55; box(on ? (r > .5 ? C.pur : "#6b1a4a") : "#ff7a9a", x, 40 + r * 62, 14, 14); if (!on) box(C.vio, x + 9, 46 + r * 62, 20, 3); c.globalAlpha = 1; });
      c.globalAlpha = .1; box(C.pale, cam, top + (t * 40) % vh, vw, 5); c.globalAlpha = 1;
    },
    tiktok(t, m) { // night city: moon, two rows of towers, neon
      stars(t); disc2(cam + vw * .74, top + vh * .24, 17, C.pale); disc2(cam + vw * .74 - 7, top + vh * .24 - 4, 14, "#1c0e33");
      tiles(38, .75, m, (x, i, r) => { const h = 50 + r * 70; box("#2a1248", x, GROUND - h, 34, h); });
      tiles(56, .5, m, (x, i, r) => { const h = 34 + r * 62; box("#1a0c30", x, GROUND - h, 46, h); for (let y = GROUND - h + 6; y < GROUND - 6; y += 10) for (let k = 0; k < 4; k++) if ((i * 7 + k * 3 + Math.floor(y) + Math.floor(t * .4 + r * 5)) % 5 < 2) box(k % 2 ? C.rose : "#c23a63", x + 5 + k * 10, y, 5, 5); if (r > .62) { c.globalAlpha = Math.floor(t * 3 + i) % 7 ? 1 : .35; box("#e58ab0", x + 20, GROUND - h - 20, 3, 15); box("#e58ab0", x + 20, GROUND - h - 20, 11, 4); box("#e58ab0", x + 14, GROUND - h - 9, 9, 6); c.globalAlpha = 1; } });
    },
    roblox(t, m) { // drifting cubes and clouds
      tiles(120, .8, m, (x, i, r) => { c.globalAlpha = .5; box("#8a5a9a", x, 40 + r * 50, 46, 9); box("#8a5a9a", x + 9, 33 + r * 50, 24, 8); c.globalAlpha = 1; });
      tiles(66, .55, m, (x, i, r) => { const y = 92 + r * 70 + Math.sin(t + i) * 5, s = 14 + r * 14; box(["#7a1a55", C.pur, "#5a2a7a"][((i % 3) + 3) % 3], x, y, s, s); box([C.red, C.vio, C.rose][((i % 3) + 3) % 3], x, y, s, 3); });
    },
    discord(t, m) { // slow chat bubbles
      stars(t, 26); tiles(92, .65, m, (x, i, r) => { const y = 36 + r * 104 + Math.sin(t * .7 + i * 2) * 6, w = 44 + r * 28; c.globalAlpha = .5; box(i % 2 ? C.pur : "#6b1a4a", x + 2, y, w - 4, 26); box(i % 2 ? C.pur : "#6b1a4a", x, y + 2, w, 22); box(i % 2 ? C.pur : "#6b1a4a", x + 8, y + 26, 6, 5); if (Math.floor(t * .5 + r * 4) % 3) { box(C.rose, x + 8, y + 7, w - 22, 3); box(C.rose, x + 8, y + 14, w - 32, 3); } else for (let k = 0; k < 3; k++) box(C.pale, x + w / 2 - 12 + k * 9, y + 10 - (Math.floor(t * 6) % 3 === k ? 3 : 0), 5, 5); c.globalAlpha = 1; });
    },
    linktree(t) { // the trunk, leaves on both sides, falling petals; stars near the top
      stars(t, 46); const w = stage.width, y0 = Math.floor(top / 40) * 40;
      box("#2b1220", w * .36, top, w * .28, vh); for (let y = y0; y < top + vh; y += 20) box("#3d1a2a", w * .36 + (y / 20 * 37 % 90 + 90) % 90, y, 4, 12); box("#4a2030", w * .36, top, 3, vh);
      for (let y = y0 - 40; y < top + vh + 40; y += 40) for (const s of [0, 1]) for (let k = 0; k < 3; k++) { const r = Math.abs(Math.sin(y * .7 + k * 3 + s) * 1000) % 1; if (y < GROUND - 60) disc2((s ? w * (.72 + k * .16) : w * (.28 - k * .16)) + Math.sin(t * .6 + y + k) * 2, y + r * 24, 15 + r * 9, ["#3a1850", "#4a1c55", "#5a1c48"][k]); }
      for (let i = 0; i < 16; i++) box(i % 2 ? "#e58ab0" : C.rose, cam + (i * 61 + Math.sin(t + i) * 14 + vw) % vw, top + (i * 47 + t * 16) % vh, 3, 2);
    }
  };
  const disc2 = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const iconArt = {}; // the same icons the big doors wear
  const icon = id => iconArt[id] ||= (() => { const k = document.createElement("canvas"); k.width = k.height = 10; HG.anims.pixel(k.getContext("2d"), HG.ICONS[id], { X: C.rose, o: C.pale }, 0, 0, 1); return k; })();
  function backdrop() {
    const calm = HG.calm, id = stage.level?.look ?? stage.level?.id, g = c.createLinearGradient(0, top, 0, top + vh * .85), sky = SKY[id] ?? [C.mid, id ? "#35124a" : "#2a1450"]; g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); c.fillStyle = g; c.fillRect(cam, top, vw, vh);
    if (!stage.level) { // hall: brick wall and torches
      c.fillStyle = "rgba(74,36,128,.28)"; for (let j = 0, y = GROUND - 12; y > top - 12; j++, y -= 12) for (let x = Math.floor(cam / 28) * 28 - (j % 2 ? 14 : 0); x < cam + vw; x += 28) c.fillRect(x, y, 26, 10);
      for (let x = 8.5 * T; x < stage.width; x += 7 * T) { const k = calm ? 0 : Math.floor(clock * 7 + x) % 3; c.globalAlpha = .15; c.fillStyle = C.red; c.beginPath(); c.arc(x, 128, 26, 0, 7); c.fill(); c.globalAlpha = 1; box(C.wine, x - 2, 134, 4, 14); box(C.red, x - 4, 125 - k, 8, 9 + k); box(C.pale, x - 2, 129 - k, 4, 5); }
      return;
    }
    if (SCENERY[id]) { SCENERY[id](calm ? 0 : clock, calm ? 0 : cam); return; }
    const p = calm ? 0 : cam * .8; // far layer moves slowly
    for (let i = Math.floor((cam - p) / 330) - 1; i < (cam - p + vw) / 330 + 1; i++) disc(p + i * 330 + 200, 92, 58, calm ? 0 : clock * .8);
    const q = calm ? 0 : cam * .55, beat = Math.max(0, 1 - (clock * BEAT % 1) * 1.6);
    for (let i = Math.floor((cam - q) / 14); i < (cam - q + vw) / 14; i++) { const h = 14 + Math.abs(Math.sin(i * 1.7)) * 46 * (calm ? .7 : .5 + beat * .35 + HG.level * .5); c.fillStyle = i % 3 ? "#4a2480" : "#6b1a4a"; c.globalAlpha = .75; c.fillRect(q + i * 14, GROUND - h, 10, h); } c.globalAlpha = 1;
  }
  function render() {
    const goal = Math.max(touch() && vw > 400 ? -140 : 0, Math.min( /* sideways phones: keep her clear of the stick */ stage.width - vw, me.x + 7 - vw * .42 + me.face * 14)), wide = stage.width > vw;
    cam += ((wide ? goal : (stage.width - vw) / 2) - cam) * (HG.calm ? 1 : .12); if (Math.abs(goal - cam) > vw && wide) cam = goal;
    const up = stage.level?.climb ? Math.max(at(stage.level.top), Math.min(rest, me.y + 17 - vh * .56)) : rest; top = camTo || HG.calm ? up : top + (up - top) * .1; if (camTo) { cam = wide ? goal : (stage.width - vw) / 2; camTo = false; }
    c.save(); const j = shake > 0 ? Math.sin(clock * 90) * shake * 10 : 0; c.translate(-Math.round((cam + j) * scale) / scale, -top); backdrop();
    const seen = (x, w = 0) => x + w > cam - 40 && x < cam + vw + 40;
    for (const d of stage.doors) {
      const near = Math.abs(me.x + 7 - d.x) < 16, won = d.done;
      box(C.rose, d.x - 24, GROUND - 62, 48, 62); box(C.rose, d.x - 18, GROUND - 70, 36, 8); box(C.rose, d.x - 10, GROUND - 74, 20, 4);
      box(near ? "#7a1a55" : C.mid, d.x - 18, GROUND - 56, 36, 56); box(near ? "#7a1a55" : C.mid, d.x - 12, GROUND - 64, 24, 8);
      if (!near) for (let i = 0; i < 6; i++) { box(d.wood[i % 2], d.x - 18 + i * 6, GROUND - (i % 5 ? 63 : 55), 5.4, i % 5 ? 63 : 55); } else { c.globalAlpha = .5 + Math.sin(clock * 5) * .15; heart(d.x, GROUND - 30, 4, C.vio); heart(d.x, GROUND - 30, 2.4, C.pale); c.globalAlpha = 1; }
      if (!near) { c.imageSmoothingEnabled = false; c.drawImage(icon(d.icon), d.x - 10, GROUND - 48, 20, 20); }
      text(d.name, d.x, GROUND - 92, 13, C.ink); text(d.sub, d.x, GROUND - 81, 8, C.rose);
      if (won) heart(d.x, GROUND - 67, 1.2, C.red);
    }
    for (const s of stage.solids) if (seen(s.x, s.w)) bricks(s.x, s.y, s.w, s.h, s.y < GROUND ? C.vio : C.rose);
    for (const p of stage.planks) if (seen(p.x, p.w)) { box(C.vio, p.x, p.y, p.w, 3); box(C.pur, p.x, p.y + 3, p.w, 4); for (let x = 4; x < p.w; x += 12) box(C.dark, p.x + x, p.y + 7, 3, 4); }
    for (const m of stage.movers) if (seen(m.x, m.w)) { if (m.kind === "glitch") { const warn = !m.out && m.phase > SHOWN - .7, x = m.x + (warn && !HG.calm ? Math.sin(clock * 70) * 1.5 : 0); if (m.out) { c.globalAlpha = .3; for (let q = 0; q < m.w; q += 8) box(C.vio, m.x + q, m.y, 4, 1.5); c.globalAlpha = 1; } else { c.globalAlpha = warn && Math.floor(clock * 14) % 2 ? .45 : 1; box("#ff7a9a", x - 1.5, m.y, m.w, 9); box(C.vio, x + 1.5, m.y, m.w, 9); box(C.mid, x, m.y, m.w, 9); box(C.pale, x, m.y, m.w, 2); for (let q = 3; q < m.w - 3; q += 8) box((q + Math.floor(clock * 5)) % 3 ? C.pur : "#ff7a9a", x + q, m.y + 4, 4, 3); c.globalAlpha = 1; } }
      else if (m.kind === "bubble") { if (m.out) { const k = 1 - m.away / BACK; c.globalAlpha = .25; box(C.vio, m.x + m.w / 2 - m.w * k / 2, m.y + 4, m.w * k, 3); c.globalAlpha = 1; } else { const sh = m.hot && !HG.calm ? Math.sin(clock * 60) * m.hot * 2 : 0, col = m.hot ? "#e58ab0" : C.pale; box(col, m.x + 2 + sh, m.y, m.w - 4, 13); box(col, m.x + sh, m.y + 2, m.w, 9); box(col, m.x + 7 + sh, m.y + 13, 6, 4); for (let k = 0; k < 3; k++) box(C.pur, m.x + m.w / 2 - 9 + k * 7 + sh, m.y + 5, 4, 4); } }
      else if (m.kind === "slide" || m.kind === "lift") { box(C.vio, m.x, m.y, m.w, 9); box(C.pale, m.x, m.y, m.w, 2); for (let q = 4; q < m.w - 6; q += 11) box(C.rose, m.x + q, m.y - 2, 6, 2); box(C.pur, m.x, m.y + 7, m.w, 2); }
      else if (m.kind === "pulse") { box(C.pale, m.x, m.y, m.w, 3); box(C.red, m.x, m.y + 3, m.w, 6); for (let x = 3; x < m.w - 3; x += 6) box(C.rose, m.x + x, m.y + 5, 3, 2); } else { const x = m.x + m.w / 2; c.save(); c.translate(x, m.y + 5); c.scale(1, .24); disc(0, 0, m.w / 2, clock * 4); c.restore(); box(C.rose, m.x + 4, m.y, m.w - 8, 1.5); } }
    for (const s of stage.spikes) if (seen(s.x, s.w)) for (let x = 0; x < s.w; x += 8) { c.fillStyle = C.pale; c.beginPath(); c.moveTo(s.x + x, s.y); c.lineTo(s.x + x + 4, s.y - 9); c.lineTo(s.x + x + 8, s.y); c.fill(); c.fillStyle = C.red; c.fillRect(s.x + x + 3, s.y - 3, 2, 3); }
    for (const s of stage.saves) if (seen(s.x)) { box(C.rose, s.x - 1, s.y - 36, 3, 36); heart(s.x + 8, s.y - 31, s.lit ? 2 + Math.sin(clock * 5) * .15 : 1.7, s.lit ? C.red : "#4a3a66"); }
    for (const p of stage.pups) if (seen(p.x)) { pup(p.x, p.y - (p.got && !HG.calm ? Math.abs(Math.sin(clock * 7)) * 4 : 0), me.x > p.x ? 1 : -1, 0, true); if (p.got) heart(p.x, p.y - 21, 1.3, C.red); }
    for (const h of stage.hearts) if (!h.got && seen(h.x)) { const y = h.y + (HG.calm ? 0 : Math.sin(clock * 3 + h.x) * 2); heart(h.x, y, 1.9, C.wine); heart(h.x, y, 1.4, C.rose); }
    for (const f of stage.foes) if (seen(f.x) && f.gone < .25) { const hop = f.gone ? 0 : Math.abs(Math.sin(clock * BEAT * Math.PI)) * 2, h = f.gone ? 4 : 12; box("#b893e6", f.x - 8, f.y - h - 1 - hop, 16, h + 1); box(C.mid, f.x - 7, f.y - h - hop, 14, h); if (!f.gone) { box(C.mid, f.x - 6, f.y - 15 - hop, 3, 4); box(C.mid, f.x + 3, f.y - 15 - hop, 3, 4); box("#ff7a9a", f.x - 4 + f.dir, f.y - 9 - hop, 3, 3); box("#ff7a9a", f.x + 1 + f.dir, f.y - 9 - hop, 3, 3); } }
    if (stage.goal && seen(stage.goal.x)) { const x = stage.goal.x + (stage.level.climb ? 0 : 12), y = stage.goal.y - 34, b = HG.calm ? 0 : Math.sin(clock * 4) * .3; c.globalAlpha = .25; c.fillStyle = C.red; c.beginPath(); c.arc(x, y, 40, 0, 7); c.fill(); c.globalAlpha = 1;[["#d9a191", 8.4], ["#8a1c3c", 6.8], ["#5b2d96", 5.2], ["#f3cfc2", 2.4]].forEach(([col, s]) => heart(x, y, s + b, col)); }
    const t = trail[Math.max(0, trail.length - 34)]; if (t) pup(t[0] - (Math.abs(me.vx) < 10 ? t[2] * 18 : 0), t[1], t[2], t[3], t[4]);
    aurora();
    for (const b of bits) { c.globalAlpha = Math.min(1, b.life * 3); box(b.col, b.x - 1.5, b.y - 1.5, 3, 3); } c.globalAlpha = 1;
    if (words) { c.font = '500 9px "Pixelify Sans", monospace'; const max = Math.min(190, vw - 24), lines = [""]; for (const w of words.text.split(" ")) { const n = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (c.measureText(n).width > max) lines.push(w); else lines[lines.length - 1] = n; }
      const w = Math.max(...lines.map(l => c.measureText(l).width)) + 14, h = lines.length * 11 + 8, x = Math.max(cam + 6, Math.min(cam + vw - w - 6, me.x + 7 - w / 2)), y = Math.max(top + 46, (stage.level ? me.y + me.h - 50 : GROUND - 112) - h); box(C.pale, x + 2, y, w - 4, h); box(C.pale, x, y + 2, w, h - 4); lines.forEach((l, i) => text(l, x + 7, y + 13 + i * 11, 9, C.mid, "left")); }
    c.restore();
    if (stage.level) { for (let i = 0; i < 3; i++) heart(16 + i * 18, 18, 2, i < lives ? C.red : "#3a2a55"); heart(16, 36, 1.4, C.rose); text(`${got()} of ${stage.hearts.length}`, 26, 39, 10, C.ink, "left"); text(`${time.toFixed(1)} s`, 72, 39, 10, C.rose, "left"); if (stage.pups.length) text(`huskies ${stage.pups.filter(p => p.got).length} of ${stage.pups.length}`, 10, 54, 10, C.pale, "left"); }
  }
  function advance(sec) { spare += sec; while (spare >= STEP) { spare -= STEP; step(STEP); } bits = bits.filter(b => { b.life -= sec; b.vy += 260 * sec; b.x += b.vx * sec; b.y += b.vy * sec; return b.life > 0; }); shake = Math.max(0, shake - sec); }
  function frame(now) {
    if (!active) return; raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .05); last = now;
    if ($("#settings-panel").hidden && dt > 0) { // Settings pauses the game
      // The Music level's platforms ease into step with the track.
      const heard = stage.level?.id === "music" ? HG.audio.clock("music") : null;
      if (heard != null) { const off = ((heard - clock) * BEAT % 2 + 3) % 2 - 1; clock += Math.max(-.3, Math.min(.3, off)) * dt; }
      advance(dt);
    }
    if (!stage.level) { const d = stage.doors.find(d => Math.abs(me.x - d.x) < 40); if (d?.track) HG.audio.prepare(d.track); } // ready before she walks in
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
  function leave() { HG.audio.play("tape"); if (stage.level) go(null); else if (wing === "adventure") hall("games", "adventure"); else close(); }

  /* ---- opening and closing ---- */
  function open(id, from) {
    if (HG.inGame()) return; active = true; wing = "games"; solo = ALL.find(l => l.id === id && l.solo) ?? null; opener = HG.nav.at; root.hidden = false; root.classList.toggle("touch", matchMedia("(pointer: coarse)").matches || (navigator.maxTouchPoints > 0 && innerWidth < 900));
    document.body.classList.add("playing"); $(".top").inert = $("#page").inert = true; HG.settingsUi.toggle(false); HG.vfx.leave();
    clock = 0; cam = 0; spare = 0; lock = false; stage = null; fit(); load(solo, from); root.focus({ preventScroll: true }); HG.audio.play("portal"); HG.vfx.warp();
    dispatchEvent(new CustomEvent("hg-game")); last = performance.now(); render(); raf = requestAnimationFrame(frame);
  }
  function close(swap) { // swap: a room's game is about to open
    if (!active) return; active = false; lock = false; cancelAnimationFrame(raf); letGo(); root.hidden = true; HG.audio.scene(null); document.body.classList.remove("playing"); $(".top").inert = $("#page").inert = false;
    if (swap === true) return;
    dispatchEvent(new CustomEvent("hg-game")); ($(`#view-${HG.nav.roomOf(HG.nav.at)} [data-play="${solo?.id}"]`) ?? $(`#view-${HG.nav.roomOf(HG.nav.at)} h1`))?.focus({ preventScroll: true });
  }
  addEventListener("resize", () => { if (active) { fit(); render(); } });
  addEventListener("hg-view", () => { if (active && HG.nav.at !== opener) close(); }); // the browser's Back button ends the game
  HG.game = {
    open, close, get active() { return active; },
    // For tests: read the state, hold keys and run time forward without waiting.
    get state() { return { stage: stage?.level?.id ?? "hall", wing, x: me.x, y: me.y, vy: me.vy, ground: !!me.on, on: me.on?.kind, lives, hearts: got(), time, over: stage.over, won: stage.over && lives > 0, duck: me.duck, pups: stage.pups.filter(p => p.got).length, words: words?.text }; },
    // The parts that change, copied, so a test can try a move and take it back.
    keep() { const { level, solids, planks, doors, ...rest } = stage; return structuredClone({ rest, on: me.on ? [...stage.movers, ...solids, ...planks].indexOf(me.on) : -1, me: { ...me, on: null }, time, clock, lives, spare }); },
    back(k) { const q = structuredClone(k); Object.assign(stage, q.rest); me = q.me; me.on = q.on < 0 ? null : [...stage.movers, ...stage.solids, ...stage.planks][q.on]; ({ time, clock, lives, spare } = q); lock = false; trail = []; bits = []; tap.jump = tap.up = 0; for (const n in keys) keys[n] = false; },
    start(id) { solo = null; load(ALL.find(l => l.id === id)); },
    get world() { return stage; }, press, release, advance
  };
})();
