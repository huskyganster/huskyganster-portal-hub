// v2.5.0  Aurora: a sleepy goth mechanic who roams, dances, eats, fixes things, answers questions and walks visitors to rooms.
(() => {
  const HG = globalThis.HG, $ = s => document.querySelector(s);
  const root = $("#aurora"), body = $("#aurora-body"), cv = body.firstElementChild, bubble = $("#bubble"), line = bubble.querySelector("p"), choices = bubble.querySelector(".choices");
  const pick = a => a[Math.random() * a.length | 0], wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---- drawing: frames come from assets/aurora.webp, 8 across, 112x122 each ---- */
  const CW = 112, CH = 122, W = 160, H = 150;
  cv.width = W; cv.height = H;
  const out = cv.getContext("2d"), sheet = new Image();
  sheet.onload = () => draw(); sheet.src = "assets/aurora.webp";
  // The same frames in pajamas, worn everywhere in her own room. Loaded once the visitor is past the first screen.
  const pajamas = new Image(); pajamas.onload = () => draw();
  const cosy = () => HG.nav.at === "bedroom" && !HG.inGame();
  function pack() { if (!pajamas.src && HG.nav.at !== "gate") { pajamas.onerror = () => { pajamas.failed = true; draw(); }; pajamas.src = "assets/aurora-pajamas.webp"; } }
  // pose: [frames as row * 8 + column, frames per second]
  const at = (row, ...cols) => cols.map(c => row * 8 + c), OPEN = 88, BLINK = 89;
  const POSES = {
    walk: [at(1, 1, 3, 5, 7), 5], run: [at(1, 0, 1, 2, 3, 4, 5, 6, 7), 14], fly: [at(12, 0, 1, 2, 1), 8],
    wave: [at(3, 0, 1, 2, 3, 2, 3, 2, 1), 6], ask: [at(6, 0, 1, 2, 3, 4, 3, 4, 1), 4], think: [at(8, 0, 1, 2, 2, 3, 2, 4, 5), 2],
    sleep: [at(5, 3, 4, 4, 5), 1.2], yawn: [[89, 92, 92, 92, 89], 3], tinker: [[93, 94], 4], press: [[95], 1], shy: [[91], 1], drowsy: [[90, 90, 90, 89], 2], eat: [at(8, 1, 2, 1, 3), 5], scared: [at(5, 3, 4, 4, 4), 3],
    dance: [at(15, 0, 1, 2, 3), 3.2], sit: [at(15, 4, 4, 4, 4, 4, 5), 1.6], fix: [at(15, 6, 7), 3.5], hum: [[89, 89, 90, 89], 1.4]
  };
  let pose = "idle", facing = 1, time = 0, since = 0, mouse = null;
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") mouse = { x: e.clientX, y: e.clientY, t: time }; }, { passive: true });
  function pickFrame() {
    if (pose === "idle") {
      if (mouse && time - mouse.t < 2.5) { // her head follows the mouse
        const dx = mouse.x - x, dy = mouse.y - (innerHeight - y - tall() * .7);
        if (Math.hypot(dx, dy) > 70) return 72 + (Math.round(Math.atan2(dx, -dy) / (Math.PI / 8)) + 16) % 16;
      }
      return time % 4.1 < .18 ? BLINK : OPEN;
    }
    const [list, fps] = POSES[pose], f = list[Math.floor((time - since) * fps) % list.length];
    return facing < 0 && (pose === "walk" || pose === "run") ? f + 8 : f;
  }
  function draw() { // her fixing pose is drawn facing right; mirrored when the door is on her left
    const flip = pose === "fix" && facing < 0; out.save(); if (flip) { out.translate(W, 0); out.scale(-1, 1); } sketch(); out.restore();
  }
  function sketch() {
    const wear = cosy() && !pajamas.failed ? pajamas : sheet;
    if (!wear.naturalWidth) { out.clearRect(0, 0, W, H); return; }
    const f = pickFrame(), t = time - since;
    out.clearRect(0, 0, W, H);
    out.drawImage(wear, f % 8 * CW, (f >> 3) * CH, CW, CH, (W - CW) / 2, H - CH - 2 + (pose === "idle" && Math.sin(time * 1.7) > .3 ? 1 : 0), CW, CH);
    if (pose === "eat") { const n = Math.max(0, 12 - Math.floor(t * 5)); out.imageSmoothingEnabled = false; if (n) out.drawImage(plate.canvas, 0, 0, n, 12, 58, 78, n * 2, 24); out.imageSmoothingEnabled = true; }
    if (HG.calm) return;
    if (pose === "sleep") { out.fillStyle = "#f3cfc2"; for (let i = 0, k = Math.floor(t * 1.2) % 3; i <= k; i++) { const s = 2 + i, a = 108 + i * 13, b = 44 - i * 14; out.fillRect(a, b, s * 4, s); out.fillRect(a + s * 2, b + s, s, s); out.fillRect(a + s, b + s * 2, s, s); out.fillRect(a, b + s * 3, s * 4, s); } }
    if (pose === "dance" || pose === "hum") for (let i = 0; i < 2; i++) { const p = (t * .5 + i * .5) % 1, a = (i ? 112 : 40) + Math.sin(p * 7) * 4, b = 40 - p * 34; out.globalAlpha = 1 - p; out.fillStyle = i ? "#b893e6" : "#d9a191"; out.fillRect(a, b, 5, 4); out.fillRect(a + 4, b - 11, 2, 12); out.fillRect(a + 4, b - 11, 6, 3); out.globalAlpha = 1; }
    if (pose === "fix" && Math.floor(t * 3.5) % 2 && HG.settings.vfx !== "off") for (let i = 0; i < 5; i++) { out.fillStyle = i % 2 ? "#fff4ef" : "#f0c06a"; out.fillRect(118 + (i * 17 + Math.floor(t * 9) * 5) % 22, 92 + (i * 11 + Math.floor(t * 9) * 7) % 20, 3, 3); }
    if (pose === "fly" && HG.settings.vfx !== "off") for (let i = 0; i < 6; i++) { const p = (t * 1.3 + i / 6) % 1; out.globalAlpha = 1 - p; out.fillStyle = i % 2 ? "#d9a191" : "#b893e6"; out.fillRect(50 + (i * 37) % 60 + Math.sin(t * 5 + i) * 4, 118 + p * 28, 4, 4); out.globalAlpha = 1; }
  }
  function set(p) { if (p !== pose) since = time; pose = p; if (HG.calm) draw(); }

  /* ---- position: x is her middle, y the height of her boots above the screen's bottom ---- */
  const floor = () => HG.settingsUi.height, half = () => body.offsetWidth / 2 || 42, tall = () => body.offsetHeight || 144;
  const keep = x => Math.max(half(), Math.min(innerWidth - half(), x));
  let x = innerWidth * .8, y = 48, trip = null;
  function place(nx, ny) { x = nx; y = ny; root.style.transform = `translate(${Math.round(x)}px,${-Math.round(y)}px)`; follow(); }
  function halt() { if (trip) { const t = trip; trip = null; clearTimeout(t.timer); t.done(false); } }
  // Timed by the clock, so she arrives on time on slow devices too. Resolves false when interrupted.
  function walk(nx, ny, speed, hop = 0, how = "walk") {
    halt(); nx = keep(nx);
    const ms = Math.max(120, Math.min(hop ? 900 : 60000, Math.hypot(nx - x, ny - y) / speed * 1000));
    if (Math.abs(nx - x) > 2) facing = nx < x ? -1 : 1;
    if (HG.calm) { place(nx, ny); draw(); return Promise.resolve(true); }
    set(how);
    return new Promise(done => { trip = { x0: x, y0: y, x1: nx, y1: ny, t0: performance.now(), ms, hop, done, timer: setTimeout(() => { trip = null; place(nx, ny); done(true); }, ms) }; });
  }
  let last = 0;
  function frame(now) {
    time += Math.min((now - last) / 1000, .25) * HG.speed; last = now;
    if (!root.hidden && !document.hidden) {
      if (mode === "work" && !trip) stand();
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
  // In her own room she naps in bed: js/room.js draws her there while this figure is out of sight.
  let napping = false, rising = 0, riseEnd = 0;
  const bed = () => { const r = HG.nav.at === "bedroom" && $('[data-den="bed"]').getBoundingClientRect(); return r && r.top > 60 && r.bottom < innerHeight - floor() + 40 ? r : null; };
  async function nap() {
    const r = bed(), mine = run; if (!r) return false; mode = "sleep";
    if (!await walk(r.x + r.width * .6, innerHeight - r.bottom, 60 * HG.speed) || mine !== run) return true;
    vanish(true); napping = true; set("sleep"); dispatchEvent(new CustomEvent("hg-sleep")); return true;
  }
  // Out of bed: a yawn and a stretch, still in her pajamas.
  function rise(line) {
    const r = $('[data-den="bed"]').getBoundingClientRect(); napping = false; vanish(true); mode = "wake"; clearTimeout(next); clearTimeout(riseEnd); rising = performance.now(); set("idle"); HG.audio.play("blip", false, .8);
    dispatchEvent(new CustomEvent("hg-sleep"));
    riseEnd = setTimeout(() => { vanish(false); place(keep(r.x + r.width * .7), Math.max(floor(), innerHeight - r.bottom)); mode = "talk"; set("drowsy"); dispatchEvent(new CustomEvent("hg-sleep")); say(line, [], 2400); }, HG.calm ? 200 : 2100);
  }
  /* ---- her jobs: the door on the 2nd floor, and now and then her own car. under: she is below it, drawn by js/places.js ---- */
  let fixing = null, under = false, lastMove = "";
  const jobs = () => HG.nav.at === "upstairs" ? { el: "#works canvas", ...(innerHeight <= 500 && innerWidth > 520 ? { x: 1.25, y: 1 } : innerWidth > 1000 ? { x: 1.03, y: 1.01 } : { x: .96, y: 1.12 }), pose: "fix", face: -1 } : HG.nav.at === "garage" && fixing === "hood" ? { el: "#garage-den", x: .865, y: .8, pose: "tinker" } : null;
  const post = () => { const p = jobs(); if (!p) return null; const y = spotOf(p)[1]; return y > 0 && innerHeight - y - tall() > $(".top").getBoundingClientRect().bottom - 12 ? p : null; }; // scrolled out of view: no job there
  const spotOf = p => { const r = $(p.el).getBoundingClientRect(); return [keep(r.x + r.width * p.x), innerHeight - r.y - r.height * p.y]; };
  function stand() { const p = post(); if (!p) { place(keep(x), floor()); free(600); } else { const [a, b] = spotOf(p); if (Math.round(a) !== Math.round(x) || Math.round(b) !== Math.round(y)) place(a, b); } }
  function work() { mode = "work"; facing = jobs()?.face ?? 1; stand(); if (mode === "work") set(post().pose); }
  function slide(yes) { under = yes; vanish(yes); under = yes; if (yes) { mode = "under"; halt(); clearTimeout(next); } dispatchEvent(new CustomEvent("hg-sleep")); }
  function crawl() { const r = $("#garage-den").getBoundingClientRect(); fixing = null; slide(false); place(keep(r.x + r.width * .5), Math.max(floor(), innerHeight - r.y - r.height * .9)); mode = "talk"; set("idle"); }
  function drive() { // someone tapped the car
    if (mode === "eat" || mode === "tour") return;
    const busy = under || mode === "work", mine = ++run; if (under) crawl(); mode = "talk"; halt(); clearTimeout(next); fixing = null; dispatchEvent(new CustomEvent("hg-sleep"));
    const ask = () => { set("ask"); say("do you wanna drive it?", [["Yes", () => { hush(); HG.arcade.open("race"); }], ["Maybe later", () => { set("shy"); say("okay. she'll wait for you.", [], 1600); }]]); first(); };
    if (!busy) { ask(); return; }
    set("tinker"); say("hold on... let me wipe my hands.", []); setTimeout(() => { if (mine === run && mode === "talk") ask(); }, 1900);
  }
  function greet() { // a line when the visitor walks in on their own
    const text = HG.nav.at === "upstairs" ? "oh... hi. this door is under construction. come back soon, okay?" : HG.nav.at === "garage" && !under ? pick(CAR) : null; if (!text) return;
    mode = "talk"; clearTimeout(next); if (!post()) set("shy"); say(text, [], 3600);
  }
  const CAR = ["this is my car... i built most of her myself.", "i like how she sounds at night. it's kinda like a lullaby.", "wine red. it was the only color that felt right."];
  async function think() {
    if (mode !== "free" || root.hidden) return;
    const job = post(); if (job) { const [a, b] = spotOf(job); if (HG.calm || Math.hypot(a - x, b - y) < 8) { work(); return; } if (await walk(a, b, 130 * HG.speed, 0, Math.abs(b - y) > 40 ? "fly" : "walk") && mode === "free") work(); return; }
    if (HG.calm) return;
    if (document.hidden || $("#player").open) { free(2000); return; }
    if (performance.now() - busyAt > 25000 && await nap()) return;
    if (performance.now() - busyAt > 45000) { mode = "sleep"; await walk(spot(), floor(), 60 * HG.speed); if (mode === "sleep") set("sleep"); return; }
    const what = covers(x) ? "walk" : pick(["walk", "walk", "walk", "fly", "dance", "sit", "hum", "nap", "tinker", "yawn", "think", "idle"].filter(w => w === "walk" ? lastMove !== "walk" || Math.random() < .5 : w !== lastMove));
    lastMove = what; if (what === "nap") { if (!await nap()) { mode = "sleep"; set("sleep"); clearTimeout(next); next = setTimeout(() => mode === "sleep" && !napping && free(400), 9000); } return; }
    if (what === "walk") { if (await walk(spot(), floor(), 55 * HG.speed) && mode === "free") free(1500 + Math.random() * 2500); return; }
    if (what === "fly") { // a short flight, landing somewhere else
      const far = spot(); if (await walk((x + far) / 2, floor() + 90, 110 * HG.speed, 0, "fly") && mode === "free" && await walk(far, floor(), 110 * HG.speed, 0, "fly") && mode === "free") free(1500);
      return;
    }
    if (what === "hum") [0, 420, 900, 1500].forEach((ms, i) => setTimeout(() => mode === "free" && pose === "hum" && HG.audio.play("blip", true, [.75, .84, 1, .84][i]), ms));
    set(what); clearTimeout(next); next = setTimeout(() => mode === "free" && free(400), { tinker: 3200, yawn: 1700, think: 4000, idle: 2500, dance: 5000, sit: 6500, hum: 4000 }[what] / HG.speed);
  }
  for (const t of ["pointermove", "pointerdown", "keydown", "scroll"]) addEventListener(t, () => { busyAt = performance.now(); }, { passive: true, capture: true });
  let settle = 0;
  addEventListener("scroll", () => { clearTimeout(settle); settle = setTimeout(() => { if (mode === "free" && !trip && (covers(x) || post())) free(200); }, 500); }, { passive: true });

  function menu(text) {
    if (mode === "tour" || mode === "eat" || mode === "wake") return;
    const asleep = mode === "sleep", atCar = mode === "work" && HG.nav.at === "garage"; mode = "talk"; halt(); clearTimeout(next); set(asleep ? "shy" : "idle"); body.setAttribute("aria-expanded", "true");
    say(text ?? (asleep ? "oh... i wasn't sleeping. okay, maybe a little." : pick(["hm? do you need something?", "oh, hi again.", "i'm listening... mostly."]).replace(/^.*$/, t => atCar && !asleep ? "oh... almost done. one more bolt." : t)), [["Feed me", () => feed()], ["Play with me", play], ["Ask for help", help], ["Bye", bye]]); first();
  }
  async function play() {
    const mine = ++run; mode = "talk"; set("wave"); say("you want to play? ...okay. follow me.", []);
    await wait(HG.moving() ? 1700 : 500); if (mine === run && mode === "talk") { hush(); HG.game.open(); }
  }
  function bye() { set("wave"); say(pick(["okay... bye.", "see you around.", "i'll be right here."]), [], 1400); }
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
  const TASTE = { pizza: "pizza... for me? it's my favorite. thank you, really.", apple: "crunchy. i like the sound.", doughnut: "it has sprinkles... today is a good day.", cookie: "i'll save half for later. ...never mind.", drink: "mmm. now i'm even sleepier." };
  const food = $("#food"), plate = food.firstElementChild.getContext("2d");
  let lastFood = "";
  const paintFood = (g, id) => { g.clearRect(0, 0, 12, 12); FOODS[id].forEach((r, j) => [...r].forEach((ch, i) => { if (INK[ch]) { g.fillStyle = INK[ch]; g.fillRect(i, j, 1, 1); } })); };
  const pictures = {}, foodArt = id => pictures[id] ||= (() => { const k = document.createElement("canvas"); k.width = k.height = 12; paintFood(k.getContext("2d"), id); return k; })();
  async function feed(want) { // a food's name, or a surprise
    const id = lastFood = FOODS[want] ? want : pick(Object.keys(FOODS).filter(f => f !== lastFood)), mine = ++run;
    mode = "eat"; halt(); clearTimeout(next); hush(); set("idle");
    paintFood(plate, id);
    const side = x > innerWidth / 2 ? -1 : 1, fx = Math.max(20, Math.min(innerWidth - 20, x + side * Math.min(150, innerWidth * .35)));
    food.style.transform = `translate(${fx}px,${-floor()}px)`; food.className = "on"; food.dataset.food = id;
    if (!HG.calm) food.firstElementChild.animate([{ transform: `translateY(${-innerHeight}px)`, easing: "ease-in" }, { transform: "none", offset: .6, easing: "ease-out" }, { transform: "translateY(-34px)", offset: .8, easing: "ease-in" }, { transform: "none" }], 800);
    await wait(500); HG.audio.play("drip"); await wait(350); if (mine !== run) return;
    if (!await walk(fx - side * 26, floor(), 130 * HG.speed) || mine !== run) return;
    facing = side; food.className = ""; set("eat"); HG.audio.play(id === "drink" ? "slurp" : "crunch");
    await wait(1100); if (mine !== run) return; HG.audio.play(id === "drink" ? "slurp" : "crunch"); await wait(900); if (mine !== run) return;
    set("shy"); if (!HG.calm) HG.vfx.hearts(x, innerHeight - y - tall() * .8, id === "pizza" ? 18 : 7);
    mode = "talk"; say(TASTE[id], [], 2600);
  }
  // Stops whatever she is in the middle of.
  function drop() { run++; halt(); clearTimeout(riseEnd); food.className = ""; vanish(false); }
  // Out of sight while she goes through a door; her speech box goes with her.
  function vanish(yes) { if (!yes) { rising = 0; if (napping || under) { napping = under = false; dispatchEvent(new CustomEvent("hg-sleep")); } } root.classList.toggle("gone", yes); bubble.classList.toggle("gone", yes); }

  /* ---- questions and tours ---- */
  const go = id => () => tour(id), back = ["Something else", help];
  function help() {
    mode = "talk"; set("ask");
    say("what are you looking for?", [
      ["Where are the remixes?", go("remixes")], ["Where are the playlists?", go("playlists")], ["Where are the gaming videos?", go("gaming")],
      ["How do I add Huskyganster?", () => { say("roblox or discord?", [["Roblox", go("roblox")], ["Discord", go("discord")], back]); first(); }],
      ["What do S, R and I mean?", () => { say("s is slowed, r is reverb, i is instrumental. mix them how you like.", [["Show me", go("remixes")], back]); first(); }],
      ["How do I turn the music down?", music], ["How do I go back?", goBack], ["Who is Huskyganster?", go("about")],
      ["Where do you sleep?", () => tour("bedroom", "um... it's a little messy. sorry.")], ["Can I see your car?", () => tour("garage", "my car? ...okay. she's this way.")], ["What's on the 2nd floor?", go("upstairs")]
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
    roblox: "that button adds huskyganster.", discord: "that button adds huskyganster.", about: "this is huskyganster's room. there's a husky.", bedroom: "this is... my room.", garage: "this is my car. tap her if you wanna drive.", upstairs: "this door is under construction. come back soon, okay?", code: "it's empty for now. something's coming."
  };
  async function tour(dest, intro = "okay... stay close, i'll take you.") {
    drop(); const mine = run, on = () => mine === run; clearTimeout(next);
    HG.settingsUi.toggle(false);
    if (HG.nav.at === dest) { mode = "talk"; say("um... we're already here. that was easy.", [], 2200); return; }
    mode = "tour"; say(intro, [["Skip", () => { drop(); HG.nav.go(dest); arrived(dest); }]]);
    if (!HG.moving()) { await wait(900); if (on()) { HG.nav.go(dest); arrived(dest); } return; }
    set("idle"); await wait(800);
    for (let tries = 0; on() && HG.nav.at !== dest; tries++) {
      const el = HG.nav.step(dest); if (!el || tries > 7) { HG.nav.go(dest); break; }
      const door = "door" in el.dataset, up = el.matches(".back");
      if (!up) { el.scrollIntoView({ block: "center", behavior: "instant" }); await wait(80); if (!on()) return; }
      const r = el.getBoundingClientRect(), tx = r.x + r.width / 2, ty = door ? Math.max(floor(), innerHeight - r.bottom) : innerHeight - r.bottom - tall() + 14;
      // She runs to doors and stands on the step; for buttons she flies up.
      if (!await walk(tx, ty, 560, door ? 0 : 60, door && Math.abs(ty - y) < 60 ? "run" : "fly") || !on()) return;
      set("press"); await wait(160); if (!on()) return;
      const was = HG.nav.at, panel = "panelLink" in el.dataset; el.classList.add("pressed"); setTimeout(() => el.classList.remove("pressed"), 220);
      el.click();
      // Only while the old room is still there: once the next one shows, she must be seen.
      const leave = panel ? 0 : setTimeout(() => { if (on() && HG.nav.at === was) vanish(true); }, door ? 420 : 200);
      for (let i = 0; i < 80 && on() && HG.nav.at === was; i++) await wait(50);
      clearTimeout(leave);
      if (!on()) return;
      vanish(false); if (!panel) { place(innerWidth / 2, floor()); set("idle"); await wait(220); }
    }
    if (on()) arrived(dest);
  }
  async function arrived(dest) {
    const mine = run; mode = "tour"; vanish(false); say(`we have arrived at your destination. ${WELCOME[dest] ?? ""}`, []);
    await walk(innerWidth * .72, floor(), 260, 0, y > floor() + 20 ? "fly" : "run"); if (mine !== run) return;
    mode = "talk"; set("shy"); say(`we have arrived at your destination. ${WELCOME[dest] ?? ""}`, [["Thanks, Aurora", bye], back], 9000);
  }
  // Pressing anything else ends the tour.
  document.addEventListener("pointerdown", e => { if (!e.target.closest("#aurora, #bubble")) { if (mode === "tour") cancel(); else if (mode === "talk" && !e.target.closest("#settings")) hush(); } }, true);
  function cancel() { drop(); mode = "talk"; walk(x, floor(), 400, 0, "fly").then(() => { if (mode === "talk") set("drowsy"); }); say("oh, okay. you know the way.", [], 1500); }
  addEventListener("keydown", e => {
    if (e.key !== "Escape" || $("#player").open || root.hidden) return;
    if (mode === "tour") { e.stopImmediatePropagation(); cancel(); } else if (!bubble.hidden) { e.stopImmediatePropagation(); hush(); }
  }, true);

  /* ---- where and when she is around ---- */
  function sync(e) {
    pack();
    const here = HG.settings.aurora && HG.nav.at !== "gate" && !HG.inGame();
    if (e?.type === "hg-settings" && here === !root.hidden) return; // a slider moved, nothing about her changed
    const inBed = napping || rising > 0 || under, walkedIn = e?.type === "hg-view" && e.detail.from && HG.nav.roomOf(e.detail.from) !== HG.nav.roomOf(HG.nav.at);
    if (e?.type === "hg-view" || HG.inGame()) { fixing = HG.nav.at === "garage" && walkedIn && mode !== "tour" && !HG.inGame() && Math.random() < 1 / 3 ? pick(["hood", "under"]) : null; clearTimeout(hello); if (walkedIn && here && greeted && mode !== "tour") hello = setTimeout(() => { if (mode === "free" || mode === "work") greet(); }, 1100); }
    vanish(false); // a new room never starts with her invisible
    if (here && inBed) { clearTimeout(riseEnd); halt(); place(keep(x), floor()); free(); begin(); return; } // the visitor left while she was in bed
    if (!here) { if (!root.hidden) { drop(); clearTimeout(next); mode = "free"; bubble.hidden = true; clearInterval(typing); root.hidden = true; } return; }
    if (root.hidden) {
      root.hidden = false; place(keep(innerWidth * .78), floor()); draw();
      if (e?.type === "hg-settings" && HG.nav.at === "bedroom") { greeted = true; rise("mm... good morning. you woke me up."); return; }
      free(1500);
      if (!greeted) { greeted = true; setTimeout(() => { if (mode === "free" && !root.hidden) { mode = "talk"; halt(); clearTimeout(next); set("wave"); say("oh... hi. i'm aurora. i keep the doors working here.", [], 3000); } }, 1300); }
    } else if (mode === "talk") hush();
    begin();
  }
  let hello = 0;
  // Already at work when the door opens.
  function begin() { if (root.hidden || mode === "tour" || mode === "eat") return; if (fixing === "under") slide(true); else if (post()) { halt(); clearTimeout(next); bubble.hidden = true; work(); } else if (mode === "work") free(300); }
  function ground() { if (root.hidden || mode === "tour" || mode === "work" || mode === "under") return; if (trip) { halt(); free(300); } place(keep(x), floor()); if (food.className) food.style.transform = food.style.transform.replace(/,\s*[-\d.]+px/, `,${-floor()}px`); }
  addEventListener("hg-view", sync); addEventListener("hg-settings", sync); addEventListener("hg-game", sync); addEventListener("hg-floor", ground); addEventListener("resize", ground);
  // Thunder: she jumps and hides her face.
  addEventListener("hg-fx", e => {
    if (e.detail !== "storm" || HG.settings.vfx !== "full" || root.hidden || (mode !== "free" && mode !== "talk") || post()) return;
    const mine = ++run; mode = "scared"; halt(); clearTimeout(next); hush(); set("scared");
    walk(x + 1, floor(), 1, 34, "scared").then(async () => { if (mine !== run) return; set("scared"); await wait(1300); if (mine === run && mode === "scared") { mode = "talk"; set("shy"); say("...is the thunder gone?", [], 1800); } });
  });
  // js/room.js: she says a line about something in her room.
  function tell(text, how, snacks) {
    if (mode === "eat" || mode === "wake" || mode === "tour" || under) return; drop(); mode = "talk"; clearTimeout(next); if (!post() || HG.nav.at === "garage") set(how);
    say(text, snacks ? Object.keys(FOODS).map(id => [id[0].toUpperCase() + id.slice(1), () => feed(id)]) : [], snacks ? 0 : 3200); if (snacks) first();
  }
  const wakeUp = () => { if (napping) { run++; rise("oh... i wasn't sleeping. okay, maybe a little."); } };
  HG.aurora = { pajamas, tell, wake: wakeUp, food: foodArt, get napping() { return napping; }, get under() { return under; }, get fixing() { return fixing; }, drive, crawl() { if (!under) return; run++; crawl(); say("oh... almost done. one more bolt.", [["Can I drive it?", drive], ["Bye", bye]]); first(); }, fix(how) { fixing = how; vanish(false); mode = "free"; begin(); if (!how) free(200); }, move(how) { clearTimeout(next); halt(); mode = "free"; set(how); }, get rising() { return rising ? (performance.now() - rising) / 1000 : 0; }, nap, get state() { return { wearing: cosy() && !pajamas.failed ? "pajamas" : "overalls", mode, pose, gone: root.classList.contains("gone"), x, y, hidden: root.hidden, text: line.textContent, food: food.dataset.food }; }, menu, feed, tour };
  sync(); draw(); if (!HG.calm) requestAnimationFrame(frame);
})();
