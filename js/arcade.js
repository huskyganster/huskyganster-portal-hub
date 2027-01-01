// v1.1.0  The cabinet behind every room's game: canvas, controls, score, pause and the panels before and after.
// A game is registered with HG.arcade.add(id, {...}); js/games.js and js/racer.js hold the games.
//   title, blurb, how, touch   words: name, one line, controls on a computer, controls on a phone
//   rooms    where its Play button shows      track    music from js/scores.js
//   stick    show the joystick (sideways: it only steers)               pads     [key, label] buttons for phones; lanes: spread them across the screen
//   lives    0 for a game without lives       unit     what the score counts
//   reset(g), step(g, dt), draw(g, c), over(g) returns the closing line
(() => {
  const HG = globalThis.HG, $ = s => document.querySelector(s), STEP = 1 / 60;
  const C = { mid: "#120a24", dark: "#24123f", pur: "#4a2480", vio: "#8a4fd0", lav: "#b893e6", wine: "#5c1228", deep: "#3d0b1c", red: "#a3224a", pink: "#ff7a9a", rose: "#d9a191", pale: "#f3cfc2", ink: "#fff4ef" };
  const root = $("#arcade"), cv = root.querySelector("canvas"), c = cv.getContext("2d"), panel = $("#arcade-panel"), stick = $("#arcade-stick"), knob = stick.firstElementChild, pads = $("#arcade-pads");
  const GAMES = {}, sheet = new Image(); sheet.src = "assets/aurora.webp";
  let saved = {}; try { saved = JSON.parse(localStorage.getItem("hg-arcade")) ?? {}; } catch {} if (typeof saved !== "object") saved = {};
  let active = false, game = null, g = null, phase = "off", raf = 0, last = 0, spare = 0, opener = null; // phase: ready, play, over

  /* ---- what each game gets to work with. The view is always about 250 units tall or wide. ---- */
  const fresh = () => ({ w: g?.w ?? 400, h: g?.h ?? 250, time: 0, score: 0, lives: game.lives ?? 3, keys: { left: false, right: false, up: false, down: false, a: false, b: false }, hits: [], taps: [], touch: g?.touch, bits: [], words: null, shake: 0, flash: 0, won: false, best: saved[game.id], C,
    hit(k) { const i = this.hits.indexOf(k); if (i < 0) return false; this.hits.splice(i, 1); return true; }, // was it pressed since the last step?
    say(text, sec = 2) { this.words = { text, left: sec }; },
    pop(x, y, n = 10, cols = [C.rose, C.pale, C.red], v = 90) { const l = HG.settings.vfx; if (l === "off") return; if (l === "less") n = Math.ceil(n / 3); for (let i = 0; i < n && this.bits.length < 260; i++) { const a = Math.random() * 6.283, s = v * (.3 + Math.random()); this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .3, life: .35 + Math.random() * .5, col: cols[i % cols.length] }); } },
    ouch(text) { this.lives--; if (HG.settings.vfx === "full" && !HG.calm) { this.shake = .3; this.flash = .25; } HG.audio.play("hurt"); if (text) this.say(text, 1.8); if (this.lives <= 0) this.end(false); },
    end(won) { if (phase !== "play") return; this.won = won; finish(); }
  });
  const art = {
    C, box: (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); },
    heart(x, y, s, col) { c.fillStyle = col; HG.HEART.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === "X") c.fillRect(x + (i - 3.5) * s, y + (j - 3) * s, s + .15, s + .15); }); },
    disc(col, x, y, r) { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.fill(); },
    poly(col, pts) { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill(); },
    text(s, x, y, size, col, align = "center") { c.font = `500 ${size}px "Pixelify Sans", monospace`; c.textAlign = align; c.fillStyle = col; c.fillText(s, x, y); },
    pixels(rows, pal, x, y, s, flip) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { c.fillStyle = pal[r[i]]; c.fillRect(x + (flip ? r.length - 1 - i : i) * s, y + j * s, s + .1, s + .1); } }); },
    icon(id, x, y, size, col = C.rose) { art.pixels(HG.ICONS[id], { X: col, o: C.pale }, x - size / 2, y - size / 2, size / 10); },
    aurora(f, x, y, h) { if (!sheet.naturalWidth) return; const k = h / 115; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(sheet, f % 8 * 112, (f >> 3) * 122, 112, 122, x - 56 * k, y - 118 * k, 112 * k, 122 * k); },
    sky(a, b) { const q = c.createLinearGradient(0, 0, 0, g.h); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(-20, -20, g.w + 40, g.h + 40); },
    wrap(text, size, max) { c.font = `500 ${size}px "Pixelify Sans", monospace`; const out = [""]; for (const w of text.split(" ")) { const n = out.at(-1) ? `${out.at(-1)} ${w}` : w; if (c.measureText(n).width > max && out.at(-1)) out.push(w); else out[out.length - 1] = n; } return out; }
  };

  /* ---- screen ---- */
  let scale = 1, dpr = 1;
  function fit() {
    const r = root.getBoundingClientRect(); if (!r.width || !g) return; dpr = Math.min(devicePixelRatio || 1, 2);
    scale = Math.max(1, Math.min(r.width / 235, r.height / 250)); g.w = r.width / scale; g.h = r.height / scale; g.touch = root.classList.contains("touch");
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); game.fit?.(g);
  }
  function render() {
    c.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false;
    if (g.shake > 0) c.translate(Math.sin(g.time * 90) * g.shake * 9, Math.cos(g.time * 70) * g.shake * 5);
    c.save(); game.draw(g, c, art); c.restore();
    for (const b of g.bits) { c.globalAlpha = Math.min(1, b.life * 3); art.box(b.col, b.x - 1.5, b.y - 1.5, 3, 3); } c.globalAlpha = 1;
    if (g.flash > 0) { c.globalAlpha = g.flash; art.box(C.red, -20, -20, g.w + 40, g.h + 40); c.globalAlpha = 1; }
    // hearts, score and whatever else the game wants to show, top left
    let y = 17; if (game.lives !== 0) { for (let i = 0; i < (game.lives ?? 3); i++) art.heart(16 + i * 18, y, 2, i < g.lives ? "#c2305a" : "#3a2a55"); y += 19; }
    for (const [i, s] of (game.hud?.(g) ?? [`${Math.floor(g.score)} ${game.unit ?? "points"}`]).entries()) { art.text(s, 10.8, y + 4.8 + i * 14, 11, C.mid, "left"); art.text(s, 10, y + 4 + i * 14, 11, i ? C.rose : C.ink, "left"); }
    if (g.words && phase === "play") { const lines = art.wrap(g.words.text, 10, Math.min(210, g.w - 40)), w = Math.max(...lines.map(l => c.measureText(l).width)) + 16, h = lines.length * 12 + 8, x = (g.w - w) / 2, top = game.wordsAt?.(g) ?? 52; art.box(C.pale, x + 2, top, w - 4, h); art.box(C.pale, x, top + 2, w, h - 4); lines.forEach((l, i) => art.text(l, g.w / 2, top + 13 + i * 12, 10, C.mid)); }
  }
  function advance(sec) {
    if (phase !== "play") return; spare += sec;
    while (spare >= STEP - 1e-9 && phase === "play") { spare -= STEP; g.time += STEP; if (g.words && (g.words.left -= STEP) <= 0) g.words = null; game.step(g, STEP); g.hits.length = g.taps.length = 0; }
    for (const b of g.bits) { b.life -= sec; b.vy += 220 * sec; b.x += b.vx * sec; b.y += b.vy * sec; } g.bits = g.bits.filter(b => b.life > 0); g.shake = Math.max(0, g.shake - sec); g.flash = Math.max(0, g.flash - sec);
  }
  function frame(now) {
    if (!active) return; raf = requestAnimationFrame(frame); const dt = Math.min((now - last) / 1000, .1); last = now;
    const paused = !$("#settings-panel").hidden; if (!paused && dt > 0) advance(dt); // opening Settings pauses the game
    game.frame?.(g, phase === "play" && !paused); render();
  }

  /* ---- panels ---- */
  const bestLine = b => b ? game.best?.(b) ?? `Best: ${Math.floor(b.score).toLocaleString("en-US")} ${game.unit ?? "points"}.` : "";
  function ready() {
    phase = "ready"; g = fresh(); fit(); game.reset(g); $("#arcade-title").textContent = game.title;
    $("#arcade-line").textContent = `${game.blurb}\n${root.classList.contains("touch") ? game.touch : game.how}`; $("#arcade-score").textContent = bestLine(saved[game.id]); $("#arcade-score").hidden = !saved[game.id];
    $("#arcade-go").textContent = "Start"; show();
  }
  function show() { panel.hidden = false; $("#arcade-go").focus({ preventScroll: true }); }
  function start() { phase = "play"; g = fresh(); fit(); game.reset(g); spare = 0; panel.hidden = true; root.focus({ preventScroll: true }); game.begin?.(g); last = performance.now(); }
  function finish() {
    phase = "over"; const old = saved[game.id], better = !old || g.score > old.score; HG.audio.dip(); HG.audio.play(g.won ? "win" : "tape"); if (g.won && HG.moving()) HG.vfx.hearts(innerWidth / 2, innerHeight * .4);
    saved[game.id] = { ...(old ?? {}), score: Math.max(g.score, old?.score ?? 0), ...(game.keep?.(g, old ?? {}) ?? {}) }; try { localStorage.setItem("hg-arcade", JSON.stringify(saved)); } catch {}
    $("#arcade-title").textContent = g.won ? game.wonTitle ?? "You did it" : game.lostTitle ?? "Game over"; const line = game.over?.(g) ?? (g.won ? "you did it... i'm proud of you." : "it's okay. one more try?");
    $("#arcade-line").textContent = `Aurora: ${line}`; $("#say").textContent = `Aurora: ${line}`;
    $("#arcade-score").hidden = false; $("#arcade-score").textContent = `${game.total?.(g) ?? `Score: ${Math.floor(g.score).toLocaleString("en-US")} ${game.unit ?? "points"}.`} ${better && old ? "New best!" : bestLine(saved[game.id])}`; $("#arcade-go").textContent = "Play again"; show();
  }

  /* ---- controls ---- */
  const MAP = { KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", KeyS: "down", ArrowDown: "down", KeyW: "up", ArrowUp: "up", Space: "a", Enter: "a", KeyN: "b" };
  function press(k) { if (!g) return; g.keys[k] = true; g.hits.push(k); }
  function release(k) { if (g) g.keys[k] = false; }
  addEventListener("keydown", e => {
    if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") { if (!$("#settings-panel").hidden) return; e.stopImmediatePropagation(); close(); return; }
    const k = MAP[e.code]; if (!k || phase !== "play" || e.target.closest?.("#settings") || ((e.code === "Space" || e.code === "Enter") && e.target.closest?.("button"))) return;
    e.preventDefault(); if (!e.repeat) press(k);
  }, true);
  addEventListener("keyup", e => { const k = MAP[e.code]; if (active && k) release(k); }, true);
  const letGo = () => { if (g) for (const k in g.keys) g.keys[k] = false; knob.style.transform = ""; pads.querySelectorAll(".down").forEach(b => b.classList.remove("down")); };
  addEventListener("blur", letGo);
  let held = null; const ways = () => game?.sideways ? ["left", "right"] : ["left", "right", "up", "down"]; // the racer has its own gas and brake buttons
  function steer(e) {
    const r = stick.getBoundingClientRect(), R = r.width / 2; let dx = (e.clientX - r.x - R) / R, dy = (e.clientY - r.y - R) / R; const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; }
    knob.style.transform = `translate(${dx * R * .55}px,${dy * R * .55}px)`;
    for (const [k, on] of [["left", dx < -.26], ["right", dx > .26], ["up", dy < -.5], ["down", dy > .5]]) if (ways().includes(k) && on !== g.keys[k]) on ? press(k) : release(k);
  }
  stick.addEventListener("pointerdown", e => { e.preventDefault(); held = e.pointerId; try { stick.setPointerCapture(held); } catch {} steer(e); });
  stick.addEventListener("pointermove", e => { if (e.pointerId === held) steer(e); });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) stick.addEventListener(t, e => { if (e.pointerId !== held) return; held = null; for (const k of ways()) release(k); knob.style.transform = ""; });
  pads.addEventListener("pointerdown", e => { const b = e.target.closest("button"); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add("down"); press(b.dataset.key); });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) pads.addEventListener(t, e => { const b = e.target.closest("button"); if (b?.classList.contains("down")) { b.classList.remove("down"); release(b.dataset.key); } });
  root.addEventListener("pointerdown", e => {
    if (e.pointerType === "touch" && !root.classList.contains("touch")) { root.classList.add("touch"); fit(); }
    if (e.target === cv && phase === "play") { const r = cv.getBoundingClientRect(); g.taps.push({ x: (e.clientX - r.x) / scale, y: (e.clientY - r.y) / scale }); }
  });
  root.addEventListener("contextmenu", e => e.preventDefault());
  $("#arcade-go").addEventListener("click", () => { HG.audio.play("block"); start(); });
  $("#arcade-back").addEventListener("click", () => close());
  $("#arcade-exit").addEventListener("click", () => close());

  /* ---- opening and closing ---- */
  let back = null; // set when a game was entered from Aurora's hall of games: leads back there
  function open(id, hall) {
    if (HG.inGame() || !(GAMES[id] || id === "obby")) return;
    if (id === "obby") { HG.audio.play("portal"); HG.game.open("obby"); return; } // the obby runs on Aurora's platform game
    game = GAMES[id]; active = true; back = hall ?? null; $("#arcade-back").textContent = back ? "Back to the hall" : "Back to the room"; opener = HG.nav.at; root.hidden = false; root.classList.toggle("touch", matchMedia("(pointer: coarse)").matches || (navigator.maxTouchPoints > 0 && innerWidth < 900)); root.setAttribute("aria-label", game.title);
    stick.classList.toggle("on", !!game.stick); pads.className = `on${game.lanes ? " lanes" : game.pads?.length === 3 ? " drive" : ""}`; pads.innerHTML = (game.pads ?? []).map(([k, label, tall]) => `<button type="button" tabindex="-1" data-key="${k}"${tall ? ` class="tall"` : ""}>${label}</button>`).join("");
    document.body.classList.add("playing"); $(".top").inert = $("#page").inert = true; HG.settingsUi.toggle(false); if (!back) { HG.vfx.leave(); HG.audio.play("portal"); HG.vfx.warp(); } HG.audio.scene(game.track ?? null);
    ready(); dispatchEvent(new CustomEvent("hg-game")); last = performance.now(); render(); raf = requestAnimationFrame(frame);
  }
  function close() {
    if (!active) return; game.stop?.(g); active = false; phase = "off"; cancelAnimationFrame(raf); letGo(); root.hidden = true; HG.audio.play("tape"); HG.audio.scene(null); document.body.classList.remove("playing"); $(".top").inert = $("#page").inert = false;
    dispatchEvent(new CustomEvent("hg-game")); marks(); const hall = back; back = null; if (hall && HG.nav.at === opener) { hall(); return; }
    ($(`#view-${HG.nav.roomOf(HG.nav.at)} [data-play="${game.id}"]`) ?? $(`#view-${HG.nav.roomOf(HG.nav.at)} h1`))?.focus({ preventScroll: true });
  }
  addEventListener("resize", () => { if (active) { fit(); render(); } });
  addEventListener("hg-view", () => { if (active && HG.nav.at !== opener) close(); }); // the browser's Back button ends the game
  document.addEventListener("visibilitychange", () => { if (active && document.hidden) letGo(); });

  /* ---- a cabinet with a Play button in each game's room ---- */
  const marks = () => document.querySelectorAll("[data-best]").forEach(el => { const id = el.dataset.best, b = saved[id]; el.textContent = b ? best(id) : ""; });
  const best = id => { const b = saved[id]; return b ? GAMES[id].best?.(b) ?? `Best: ${Math.floor(b.score).toLocaleString("en-US")} ${GAMES[id].unit ?? "points"}.` : null; };
  function cabinet(id, room, { title, blurb, icon }) {
    const wrap = $(`#view-${room} .wrap`), el = document.createElement("div"); el.className = "cabinet";
    el.innerHTML = `<canvas width="10" height="10" aria-hidden="true"></canvas><div><h2>${title}</h2><p>${blurb}</p><small${GAMES[id] ? ` data-best="${id}"` : ""}></small></div><button class="btn" type="button" data-play="${id}" aria-label="Play ${title}">Play</button>`;
    HG.anims.pixel(el.firstChild.getContext("2d"), HG.ICONS[icon], { X: "#d9a191", o: "#f3cfc2" }, 0, 0, 1); (wrap.querySelector(".head, .billboard, .caption")).after(el);
    const load = () => { const t = id === "obby" ? "roblox" : GAMES[id].track; if (t) HG.audio.prepare(t); }; for (const e of ["pointerenter", "focus"]) el.lastChild.addEventListener(e, load); // its music is ready sooner that way
  }
  function add(id, spec) { GAMES[id] = { ...spec, id }; cabinet(id, spec.room, spec); marks(); }
  HG.arcade = {
    add, cabinet, best, open, close, start, press, release, advance, art, tap(x, y) { g.taps.push({ x, y }); }, get active() { return active; }, get id() { return active ? game.id : null; }, get g() { return g; }, get games() { return GAMES; },
    get state() { return { id: game?.id, phase, score: g?.score, lives: g?.lives, time: g?.time, won: g?.won, title: $("#arcade-title").textContent, line: $("#arcade-line").textContent, result: $("#arcade-score").textContent }; }, draw: render
  };
})();
