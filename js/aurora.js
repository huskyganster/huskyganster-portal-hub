// v1.0.0  Aurora: a sleepy goth mechanic who roams, eats, answers questions and walks visitors to rooms.
(() => {
  const HG = globalThis.HG, $ = s => document.querySelector(s);
  const root = $("#aurora"), body = $("#aurora-body"), cv = body.firstElementChild, bubble = $("#bubble"), line = bubble.querySelector("p"), choices = bubble.querySelector(".choices");
  const pick = a => a[Math.random() * a.length | 0], wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---- drawing: a 24x44 figure on a 28x48 canvas, so the outline has room ---- */
  const W = 28, H = 48;
  cv.width = W; cv.height = H;
  const out = cv.getContext("2d"), sheet = document.createElement("canvas"), rim = document.createElement("canvas");
  for (const c of [sheet, rim]) { c.width = W; c.height = H; }
  const g = sheet.getContext("2d"), rg = rim.getContext("2d");
  const P = { hair: "#1b1230", hair2: "#2c1d4b", dye: "#8a4fd0", skin: "#f3d8d0", shade: "#d9b0ae", blush: "#e58a9a", shadow: "#6a4a86", eye: "#1b1230", lip: "#8a1c3c", hood: "#43257a", hood2: "#321a5e", red: "#8a1c3c", red2: "#661530", boot: "#1b1230", sole: "#4a3a66", metal: "#d9a191", metal2: "#f3cfc2" };
  function figure(pose, t) {
    g.clearRect(0, 0, W, H);
    const sit = pose === "sit" || pose === "sleep", walk = pose === "walk", step = Math.floor(t * 8) % 4;
    const oy = (sit ? 11 : 0) + (walk ? step % 2 : pose === "sleep" ? 1 : Math.sin(t * 1.7) > .2 ? 1 : 0), b = (col, x, y, w, h, still) => { g.fillStyle = col; g.fillRect(x + 2, y + 2 + (still ? 0 : oy), w, h); };
    const nod = pose === "sleep" ? 1 + (Math.sin(t * 1.4) > 0 ? 1 : 0) : 0, h = (col, x, y, w, hh) => b(col, x, y + nod, w, hh);
    // long hair behind
    h(P.hair, 6, 4, 12, 20); h(P.dye, 6, 18, 2, 7); h(P.dye, 16, 18, 2, 7); h(P.hair2, 8, 20, 1, 4);
    // legs
    if (sit) { b(P.red2, 6, 35, 5, 5, 1); b(P.red, 13, 35, 5, 5, 1); b(P.boot, 4, 39, 6, 4, 1); b(P.boot, 14, 39, 6, 4, 1); b(P.sole, 4, 43, 6, 1, 1); b(P.sole, 14, 43, 6, 1, 1); }
    else { const l = walk && step === 0 ? 2 : 0, r = walk && step === 2 ? 2 : 0;
      b(P.red2, 8, 28, 4, 10 - l, 0); b(P.red, 12, 28, 4, 10 - r, 0); b(P.boot, 7, 36 - l, 5, 7, 1); b(P.boot, 12, 36 - r, 5, 7, 1); b(P.sole, 7, 43 - l, 5, 1, 1); b(P.sole, 12, 43 - r, 5, 1, 1); b(P.metal, 8, 38 - l, 2, 1, 1); b(P.metal, 14, 38 - r, 2, 1, 1); }
    // hoodie, overalls, tool belt
    b(P.hood, 7, 16, 10, 12); b(P.hood2, 7, 16, 10, 2); b(P.red, 9, 20, 6, 8); b(P.red, 9, 17, 1, 3); b(P.red, 14, 17, 1, 3); b(P.metal2, 9, 20, 1, 1); b(P.metal2, 14, 20, 1, 1); b(P.red2, 11, 22, 3, 2); b(P.metal, 7, 27, 10, 1);
    // arms
    const swing = walk ? [0, 1, 0, -1][step] : 0;
    b(P.hood2, 5, 17, 2, 9 + swing); b(P.skin, 5, 26 + swing, 2, 2);
    if (pose === "press") { b(P.hood, 17, 9, 2, 10); b(P.skin, 17, 6, 2, 3); }
    else if (pose === "eat") { b(P.hood, 16, 17, 3, 4); b(P.skin, 14, 14 + Math.floor(t * 4) % 2, 3, 2); }
    else if (pose === "yawn") { b(P.hood, 16, 15, 3, 4); b(P.skin, 13, 13, 3, 2); }
    else if (pose === "tinker") { const k = Math.floor(t * 5) % 2; b(P.hood, 17, 18, 3, 3); b(P.skin, 20, 18, 2, 2); b(P.metal, 20, 11 + k, 2, 8); b(P.metal2, 19, 9 + k, 1, 3); b(P.metal2, 22, 9 + k, 1, 3); b(P.metal, 20, 11 + k, 2, 1); }
    else { b(P.hood, 17, 17, 2, 9 - swing); b(P.skin, 17, 26 - swing, 2, 2); }
    if (pose !== "tinker") { b(P.metal, 15, 27, 1, 5); b(P.metal2, 14, 31, 1, 2); b(P.metal2, 16, 31, 1, 2); } // wrench on the belt
    // head
    h(P.skin, 8, 6, 8, 9); h(P.shade, 9, 14, 6, 1); h(P.hair, 9, 15, 6, 1); h(P.lip, 12, 15, 1, 1);
    h(P.hair, 7, 2, 10, 4); h(P.hair, 8, 1, 8, 1); h(P.hair, 7, 5, 4, 3); h(P.hair, 11, 5, 4, 2); h(P.hair, 14, 5, 3, 3); h(P.dye, 9, 5, 1, 3); h(P.dye, 14, 3, 1, 4); h(P.hair, 6, 6, 2, 12); h(P.hair, 16, 6, 2, 12); h(P.hair2, 9, 2, 4, 1);
    h(P.sole, 7, 3, 10, 1); h(P.metal, 8, 2, 3, 2); h(P.metal, 13, 2, 3, 2); h(P.dye, 9, 2, 1, 1); h(P.dye, 14, 2, 1, 1); // goggles
    const shut = pose === "sleep" || pose === "yawn" || t % 4.3 < .16, shy = pose === "shy", look = shy ? -1 : 0;
    if (shut) { h(P.eye, 9, 10, 2, 1); h(P.eye, 13, 10, 2, 1); }
    else for (const x of [9, 13]) { h(P.shadow, x, 9, 2, 1); h("#fff4ef", x, 10, 2, 1); h(P.eye, x + 1 + look, 10, 1, 1); h(P.dye, x + 1 + look, 11, 1, 1); } // half-closed lids
    h(P.blush, 8, 12, shy ? 3 : 2, 1); h(P.blush, shy ? 13 : 14, 12, shy ? 3 : 2, 1);
    if (pose === "yawn") h(P.lip, 11, 12, 2, 3); else if (pose === "eat") h(P.lip, 11, 12, 2, Math.floor(t * 6) % 2 + 1); else h(P.lip, 11, 13, 2, 1);
  }
  let pose = "idle", facing = 1, time = 0;
  function draw() {
    figure(pose, time);
    rg.globalCompositeOperation = "source-over"; rg.clearRect(0, 0, W, H); rg.drawImage(sheet, 0, 0); rg.globalCompositeOperation = "source-in"; rg.fillStyle = "#b893e6"; rg.fillRect(0, 0, W, H);
    out.setTransform(1, 0, 0, 1, 0, 0); out.clearRect(0, 0, W, H); out.setTransform(facing, 0, 0, 1, facing < 0 ? W : 0, 0);
    for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) out.drawImage(rim, x, y);
    out.drawImage(sheet, 0, 0);
    if (pose === "sleep" && !HG.calm) { out.setTransform(1, 0, 0, 1, 0, 0); out.fillStyle = "#f3cfc2"; const k = Math.floor(time * 1.2) % 3; for (let i = 0; i <= k; i++) { const x = 19 + i * 3, y = 12 - i * 4; out.fillRect(x, y, 3, 1); out.fillRect(x + 1, y + 1, 1, 1); out.fillRect(x, y + 2, 3, 1); } }
  }
  function set(p) { pose = p; if (HG.calm) draw(); }

  /* ---- position: x is her middle, y the height of her boots above the screen's bottom ---- */
  const floor = () => HG.settingsUi.height, half = () => body.offsetWidth / 2 || 42, tall = () => body.offsetHeight || 144;
  const keep = x => Math.max(half(), Math.min(innerWidth - half(), x));
  let x = innerWidth * .8, y = 48, trip = null;
  function place(nx, ny) { x = nx; y = ny; root.style.transform = `translate(${Math.round(x)}px,${-Math.round(y)}px)`; follow(); }
  function halt() { if (trip) { const t = trip; trip = null; clearTimeout(t.timer); t.done(false); } }
  // Timed by the clock, so she arrives on time on slow devices too. Resolves false when interrupted.
  function walk(nx, ny, speed, hop = 0) {
    halt(); nx = keep(nx);
    const ms = Math.max(120, Math.min(hop ? 900 : 60000, Math.hypot(nx - x, ny - y) / speed * 1000));
    if (Math.abs(nx - x) > 2) facing = nx < x ? -1 : 1;
    if (HG.calm) { place(nx, ny); draw(); return Promise.resolve(true); }
    set("walk");
    return new Promise(done => { trip = { x0: x, y0: y, x1: nx, y1: ny, t0: performance.now(), ms, hop, done, timer: setTimeout(() => { trip = null; place(nx, ny); done(true); }, ms) }; });
  }
  let last = 0;
  function frame(now) {
    time += Math.min((now - last) / 1000, .25) * HG.speed; last = now;
    if (!root.hidden && !document.hidden) {
      if (trip) { const p = Math.min(1, (now - trip.t0) / trip.ms); if (p >= 0) place(trip.x0 + (trip.x1 - trip.x0) * p, trip.y0 + (trip.y1 - trip.y0) * p + Math.sin(p * Math.PI) * trip.hop); }
      draw();
    }
    requestAnimationFrame(frame);
  }

  /* ---- speech ---- */
  let typing = 0, closing = 0;
  function follow() {
    if (bubble.hidden) return;
    const w = bubble.offsetWidth, h = bubble.offsetHeight, top = innerHeight - y - tall() - h - 8;
    // Above her head when it fits, otherwise beside or below her.
    const by = top >= 8 ? top : Math.min(innerHeight - floor() - h - 8, innerHeight - y + 8);
    bubble.style.transform = `translate(${Math.round(Math.max(12, Math.min(innerWidth - w - 12, x - w / 2)))}px,${Math.round(Math.max(8, by))}px)`;
  }
  function say(text, options = [], hold = 0) {
    clearInterval(typing); clearTimeout(closing);
    bubble.hidden = false; $("#say").textContent = `Aurora: ${text}`;
    choices.replaceChildren(...options.map(([name, act]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = name; b.addEventListener("click", () => { HG.audio.play("block"); act(); }); return b; }));
    if (HG.calm) line.textContent = text; else {
      let i = 0; line.textContent = "";
      typing = setInterval(() => { i += 1; line.textContent = text.slice(0, i); if (i % 4 === 1 && /\w/.test(text[i - 1])) HG.audio.play("blip", true, .92 + (text.charCodeAt(i - 1) % 5) * .045); follow(); if (i >= text.length) clearInterval(typing); }, 28);
    }
    follow();
    if (hold) closing = setTimeout(hush, hold + text.length * 28);
  }
  function hush() { clearInterval(typing); clearTimeout(closing); const had = bubble.contains(document.activeElement); bubble.hidden = true; body.setAttribute("aria-expanded", "false"); if (had) body.focus({ preventScroll: true }); if (mode === "talk") free(); }
  const first = () => choices.querySelector("button")?.focus({ preventScroll: true });

  /* ---- moods: free (roams), talk, eat, tour, sleep ---- */
  let mode = "free", next = 0, run = 0, busyAt = performance.now(), greeted = false;
  function free(ms = 1200) { mode = "free"; set("idle"); clearTimeout(next); next = setTimeout(think, ms / HG.speed); }
  // Is something clickable behind her at this spot?
  function covers(cx) {
    const bottom = innerHeight - floor();
    return [.25, .6, .9].some(k => document.elementsFromPoint(cx, bottom - tall() * k).some(el => !root.contains(el) && el.closest("a, button, input")));
  }
  function spot() {
    const all = Array.from({ length: 9 }, () => half() + Math.random() * (innerWidth - half() * 2)), clear = all.filter(v => !covers(v));
    return pick(clear.length ? clear : [half(), innerWidth - half()]); // nothing clear: wait at the edge
  }
  async function think() {
    if (mode !== "free" || root.hidden || HG.calm) return;
    if (document.hidden || $("#player").open) { free(2000); return; }
    if (performance.now() - busyAt > 45000) { mode = "sleep"; await walk(spot(), floor(), 60 * HG.speed); if (mode === "sleep") set("sleep"); return; }
    const what = covers(x) ? "walk" : pick(["walk", "walk", "walk", "tinker", "yawn", "sit", "idle"]);
    if (what === "walk") { if (await walk(spot(), floor(), 55 * HG.speed) && mode === "free") free(1500 + Math.random() * 2500); return; }
    set(what); clearTimeout(next); next = setTimeout(() => mode === "free" && free(400), { tinker: 3200, yawn: 1500, sit: 5000, idle: 2500 }[what] / HG.speed);
  }
  for (const t of ["pointermove", "pointerdown", "keydown", "scroll"]) addEventListener(t, () => { busyAt = performance.now(); }, { passive: true, capture: true });
  let settle = 0;
  addEventListener("scroll", () => { clearTimeout(settle); settle = setTimeout(() => { if (mode === "free" && !trip && covers(x)) free(200); }, 500); }, { passive: true });

  function menu(text) {
    if (mode === "tour" || mode === "eat") return;
    const asleep = mode === "sleep"; mode = "talk"; halt(); clearTimeout(next); set(asleep ? "shy" : "idle"); body.setAttribute("aria-expanded", "true");
    say(text ?? (asleep ? "oh... i wasn't sleeping. okay, maybe a little." : pick(["hm? do you need something?", "oh, hi again.", "i'm listening... mostly."])), [["Feed me", feed], ["Ask for help", help], ["Bye", bye]]); first();
  }
  function bye() { say(pick(["okay... bye.", "see you around.", "i'll be right here."]), [], 1400); }
  body.addEventListener("click", () => { if (mode === "talk" && !bubble.hidden) hush(); else { HG.audio.play("blip"); menu(); } });
  let hover = 0;
  body.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") hover = setTimeout(() => { if (mode === "free") { halt(); clearTimeout(next); set("shy"); next = setTimeout(() => mode === "free" && free(), 2500); } }, 1100); });
  body.addEventListener("pointerleave", () => clearTimeout(hover));

  /* ---- food ---- */
  const FOODS = {
    pizza: ["............", "..bbbbbbbb..", ".byyyyyyyyb.", ".yyryyyyryy.", "..yyyyyyyy..", "..yyyrryyy..", "...yyrryy...", "...yyyyyy...", "....yryy....", "....yyyy....", ".....yy.....", "............"],
    apple: ["............", "......g.....", ".....gg.....", "..rrrbrrrr..", ".rrwrrrrrrr.", ".rwrrrrrrrr.", ".rrrrrrrrrr.", ".rrrrrrrrrr.", ".rrrrrrrrrd.", "..rrrrrrdd..", "...rrrrdd...", "............"],
    doughnut: ["............", "...pppppp...", "..ppwpppyp..", ".pppppppppp.", ".pypp..ppwp.", ".ppp....ppp.", ".pppp..pppp.", ".bppwppppyb.", ".bbppppppbb.", "..bbbbbbbb..", "...bbbbbb...", "............"],
    cookie: ["............", "...bbbbbb...", "..bbkbbbbb..", ".bbbbbbkbbb.", ".bkbbbbbbbb.", ".bbbbkbbbkb.", ".bbbbbbbbbb.", ".bbkbbbbkbb.", ".bbbbbkbbbd.", "..bbbbbbdd..", "...bbbddd...", "............"],
    drink: [".......pp...", "......p.....", "......p.....", "..wwwwpwww..", "..wvvvpvvw..", "..wvvvvvvw..", "...wvwvvw...", "...wvvvvw...", "...wvvwvw...", "...wvvvvw...", "...wwwwww...", "............"]
  };
  const INK = { b: "#c08552", y: "#f0c06a", r: "#c23a4f", g: "#6f9a5b", w: "#fff4ef", d: "#7a1a35", p: "#e58ab0", k: "#4a2435", v: "#8a4fd0" };
  const TASTE = { pizza: "for me? ...thank you. it's still warm.", apple: "crunchy. i like the sound.", doughnut: "it has sprinkles... today is a good day.", cookie: "i'll save half for later. ...never mind.", drink: "mmm. now i'm even sleepier." };
  const food = $("#food"), plate = food.firstElementChild.getContext("2d");
  let lastFood = "";
  async function feed() {
    const id = lastFood = pick(Object.keys(FOODS).filter(f => f !== lastFood)), mine = ++run;
    mode = "eat"; halt(); clearTimeout(next); hush(); set("idle");
    plate.clearRect(0, 0, 12, 12); FOODS[id].forEach((r, j) => [...r].forEach((ch, i) => { if (INK[ch]) { plate.fillStyle = INK[ch]; plate.fillRect(i, j, 1, 1); } }));
    const side = x > innerWidth / 2 ? -1 : 1, fx = Math.max(20, Math.min(innerWidth - 20, x + side * Math.min(150, innerWidth * .35)));
    food.style.transform = `translate(${fx}px,${-floor()}px)`; food.className = "on"; food.dataset.food = id;
    if (!HG.calm) food.firstElementChild.animate([{ transform: `translateY(${-innerHeight}px)`, easing: "ease-in" }, { transform: "none", offset: .6, easing: "ease-out" }, { transform: "translateY(-34px)", offset: .8, easing: "ease-in" }, { transform: "none" }], 800);
    await wait(500); HG.audio.play("drip"); await wait(350); if (mine !== run) return;
    if (!await walk(fx - side * 26, floor(), 130 * HG.speed) || mine !== run) return;
    facing = side; food.className = ""; set("eat"); HG.audio.play(id === "drink" ? "slurp" : "crunch");
    await wait(1100); if (mine !== run) return; HG.audio.play(id === "drink" ? "slurp" : "crunch"); await wait(900); if (mine !== run) return;
    set("shy"); if (!HG.calm) HG.vfx.hearts(x, innerHeight - y - tall() * .8, 7);
    mode = "talk"; say(TASTE[id], [], 2600);
  }
  // Stops whatever she is in the middle of.
  function drop() { run++; halt(); food.className = ""; root.classList.remove("gone"); }

  /* ---- questions and tours ---- */
  const go = id => () => tour(id), back = ["Something else", help];
  function help() {
    mode = "talk"; set("idle");
    say("what are you looking for?", [
      ["Where are the remixes?", go("remixes")], ["Where are the playlists?", go("playlists")], ["Where are the gaming videos?", go("gaming")],
      ["How do I add Huskyganster?", () => { say("roblox or discord?", [["Roblox", go("roblox")], ["Discord", go("discord")], back]); first(); }],
      ["What do S, R and I mean?", () => { say("s is slowed, r is reverb, i is instrumental. mix them how you like.", [["Show me", go("remixes")], back]); first(); }],
      ["How do I turn the music down?", music], ["How do I go back?", goBack], ["Who is Huskyganster?", go("about")]
    ]); first();
  }
  function glow(el) { el.classList.remove("glow"); void el.offsetWidth; el.classList.add("glow"); setTimeout(() => el.classList.remove("glow"), 4200); }
  function music() { HG.settingsUi.toggle(true); place(x, floor()); glow($("#set-music")); say("this slider, right here. all the way left is off.", [["Thanks", bye], back]); first(); }
  function goBack() {
    if (HG.nav.at === "doors") { say("you're in the main hall. just pick a door.", [["Thanks", bye], back]); first(); return; }
    glow($(".back")); say("the button at the top left. it takes you back one level. esc works too.", [["Thanks", bye], back]); first();
  }
  const WELCOME = {
    remixes: "flip s, r and i... try all three.", playlists: "every version of every song.", gaming: "it gets loud in here. in a good way.", music: "put your headphones on.",
    roblox: "that button adds huskyganster.", discord: "that button adds huskyganster.", about: "this is huskyganster's room. there's a husky."
  };
  async function tour(dest) {
    drop(); const mine = run, on = () => mine === run; clearTimeout(next);
    HG.settingsUi.toggle(false);
    if (HG.nav.at === dest) { mode = "talk"; say("um... we're already here. that was easy.", [], 2200); return; }
    mode = "tour"; say("okay... stay close, i'll take you.", [["Skip", () => { drop(); HG.nav.go(dest); arrived(dest); }]]);
    if (!HG.moving()) { await wait(900); if (on()) { HG.nav.go(dest); arrived(dest); } return; }
    set("idle"); await wait(1100);
    for (let tries = 0; on() && HG.nav.at !== dest; tries++) {
      const el = HG.nav.step(dest); if (!el || tries > 7) { HG.nav.go(dest); break; }
      const door = "door" in el.dataset, up = el.matches(".back");
      if (!up) { el.scrollIntoView({ block: "center", behavior: "instant" }); await wait(80); if (!on()) return; }
      const r = el.getBoundingClientRect(), tx = r.x + r.width / 2, ty = door ? Math.max(floor(), innerHeight - r.bottom) : innerHeight - r.bottom - tall() + 14;
      // In front of a door she stands on its step; for a button she hops up and reaches for it.
      if (!await walk(tx, ty, 520, door ? 24 : 60) || !on()) return;
      facing = 1; set("press"); await wait(220); if (!on()) return;
      const was = HG.nav.at, panel = "panelLink" in el.dataset; el.classList.add("pressed"); setTimeout(() => el.classList.remove("pressed"), 220);
      el.click(); if (!panel) setTimeout(() => on() && root.classList.add("gone"), door ? 420 : 200);
      for (let i = 0; i < 40 && on() && HG.nav.at === was; i++) await wait(100);
      if (!on()) return;
      root.classList.remove("gone"); if (!panel) { place(innerWidth / 2, floor()); set("idle"); await wait(350); }
    }
    if (on()) arrived(dest);
  }
  async function arrived(dest) {
    const mine = run; mode = "tour"; root.classList.remove("gone"); say(`we have arrived at your destination. ${WELCOME[dest] ?? ""}`, []);
    await walk(innerWidth * .72, floor(), 260, 30); if (mine !== run) return;
    mode = "talk"; set("shy"); say(`we have arrived at your destination. ${WELCOME[dest] ?? ""}`, [["Thanks, Aurora", bye], back], 9000);
  }
  // Pressing anything else ends the tour.
  document.addEventListener("pointerdown", e => { if (!e.target.closest("#aurora, #bubble")) { if (mode === "tour") cancel(); else if (mode === "talk" && !e.target.closest("#settings")) hush(); } }, true);
  function cancel() { drop(); mode = "talk"; walk(x, floor(), 400).then(() => { if (mode === "talk") set("idle"); }); say("oh, okay. you know the way.", [], 1500); }
  addEventListener("keydown", e => {
    if (e.key !== "Escape" || $("#player").open || root.hidden) return;
    if (mode === "tour") { e.stopImmediatePropagation(); cancel(); } else if (!bubble.hidden) { e.stopImmediatePropagation(); hush(); }
  }, true);

  /* ---- where and when she is around ---- */
  function sync() {
    const here = HG.settings.aurora && HG.nav.at !== "gate";
    if (!here) { if (!root.hidden) { drop(); clearTimeout(next); mode = "free"; bubble.hidden = true; clearInterval(typing); root.hidden = true; } return; }
    if (root.hidden) {
      root.hidden = false; place(keep(innerWidth * .78), floor()); draw(); free(1500);
      if (!greeted) { greeted = true; setTimeout(() => { if (mode === "free" && !root.hidden) { mode = "talk"; halt(); clearTimeout(next); set("shy"); say("oh... hi. i'm aurora. i keep the doors working here.", [], 3000); } }, 1300); }
    } else if (mode === "talk") hush();
  }
  function ground() { if (root.hidden || mode === "tour") return; if (trip) { halt(); free(300); } place(keep(x), floor()); if (food.className) food.style.transform = food.style.transform.replace(/,\s*[-\d.]+px/, `,${-floor()}px`); }
  addEventListener("hg-view", sync); addEventListener("hg-settings", sync); addEventListener("hg-floor", ground); addEventListener("resize", ground);
  HG.aurora = { get state() { return { mode, pose, x, y, hidden: root.hidden, text: line.textContent, food: food.dataset.food }; }, menu, feed, tour };
  sync(); draw(); if (!HG.calm) requestAnimationFrame(frame);
})();
