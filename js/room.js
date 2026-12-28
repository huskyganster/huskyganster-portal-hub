// v1.0.0  Aurora's room: the picture, the things you can tap, and Aurora asleep in her pajamas.
(() => {
  const HG = globalThis.HG, $ = s => document.querySelector(s), { box: rect, pixel } = HG.anims;
  const den = $("#bedroom-den"), cv = den.querySelector("canvas"), c = cv.getContext("2d"), caption = $("#bedroom-caption"), mumble = $("#mumble");
  const S = 4, W = 192, H = 120; cv.width = W * S; cv.height = H * S; // 192x120 art pixels, with room for the finer sprite
  const sheet = new Image(); sheet.src = "assets/aurora.webp"; sheet.onload = () => paint();
  const C = { mid: "#120a24", dark: "#24123f", pur: "#4a2480", vio: "#8a4fd0", wine: "#5c1228", deep: "#3d0b1c", red: "#a3224a", rose: "#d9a191", pale: "#f3cfc2", wood: "#6b3a40", oak: "#8d5450" };
  const box = (col, x, y, w = 1, h = 1) => rect(c, col, x, y, w, h);
  const heart = (col, x, y, s = 1) => pixel(c, HG.HEART, { X: col }, x, y, s);
  const off = () => !HG.settings.aurora, asleep = () => off() || HG.aurora.napping, rising = () => HG.aurora.rising;

  /* ---- the things in the room: place in percent, what she says, and a note for when she's asleep ---- */
  const THINGS = [
    { id: "bed", name: "Her bed", at: [3, 52, 42, 34], say: "sometimes i dream i'm flying over a snowy city.", pose: "drowsy" },
    { id: "window", name: "Window", at: [47, 8, 21, 34], say: "i like the snow. just... not thunder. thunder's too loud.", pose: "shy", note: "Snow, all night long." },
    { id: "snacks", name: "Snack shelf", at: [71, 12, 27, 24], say: "pizza's my favorite. the corner slice... if that's okay.", pose: "ask", note: "The snacks can wait until she's awake." },
    { id: "records", name: "Record player", at: [48, 55, 17, 25], say: "slowed and reverb, of course. everything sounds softer that way.", pose: "idle" },
    { id: "bench", name: "Workbench", at: [68, 45, 20, 35], say: "i fix old music boxes. they're sad when they can't sing.", pose: "tinker", note: "A music box with its lid open, half fixed." },
    { id: "lock", name: "Door lock", at: [89, 45, 10, 35], say: "i came to fix one door. then i... never left.", pose: "think", note: "The lock from the first door she came to fix." },
    { id: "plush", name: "Husky plush", at: [36, 47, 11, 20], say: "this is adrian. he's a very good listener.", pose: "shy", note: "A husky plush. The tag says Adrian." },
    { id: "diary", name: "Diary", at: [24, 86, 14, 13], pose: "shy" }
  ];
  const DIARY = ["fixed the squeaky hinge on the youtube door. it only took all day.", "someone fed me pizza. best day.", "a visitor waved at me. i hid behind a door. then i waved back.", "played a song at half speed. cried a little. the good kind.", "adrian fell off the bed. he forgave me.", "the music box sang again tonight.", "dreamed about the snowy city. i could see every window."];
  let page = Math.floor(Math.random() * DIARY.length), own = true; // own: her lullaby is on, not the site's music
  $("#bedroom-spots").innerHTML = THINGS.map(({ id, name, at: [x, y, w, h] }) => `<button type="button" data-den="${id}" aria-label="${name}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></button>`).join("");

  function hushed() { mumble.hidden = true; }
  function tap(id) {
    const t = THINGS.find(t => t.id === id), sleeping = asleep(); hushed();
    if (rising()) return;
    if (id === "bed" && sleeping) {
      if (!off()) { HG.aurora.wake(); return; }
      caption.textContent = "She's asleep."; talkUntil = time + 2.6; mumble.hidden = false; HG.audio.play("blip", false, .8); $("#say").textContent = `Aurora, asleep: ${mumble.querySelector("p").textContent}`; return;
    }
    if (id === "records") { own = !own; HG.audio.play("on"); tune(); caption.textContent = own ? "Now playing: her lullaby." : "Now playing: the main music."; }
    else if (id === "diary") { page = (page + 1) % DIARY.length; HG.audio.play("block"); caption.textContent = `Her diary: "${DIARY[page]}"`; }
    else { HG.audio.play({ window: "chime", plush: "heart", bench: "chime", lock: "block" }[id] ?? "tick"); caption.textContent = sleeping ? t.note : t.name + "."; }
    if (!sleeping) HG.aurora.tell(id === "diary" ? "um... that's private. okay, one page." : t.say, t.pose, id === "snacks");
  }

  /* ---- music: her lullaby here, the site's own music everywhere else ---- */
  const here = () => HG.nav.at === "bedroom" && !HG.game?.active;
  function tune() { if (HG.game?.active) return; HG.audio.scene(here() && own ? "lullaby" : null); if (here() && own) HG.audio.mix?.(asleep() ? .3 : 1, asleep() ? .88 : 1); }

  /* ---- the picture ---- */
  let time = 0, last = 0, talkUntil = 0, seen = 0;
  const wave = (k, a = 1) => HG.calm ? 0 : Math.sin(time * k) * a;
  // The room never changes behind the moving parts, so it is drawn once.
  const back = document.createElement("canvas"); back.width = W; back.height = H;
  (() => {
    const b = back.getContext("2d"), r = (col, x, y, w = 1, h = 1) => rect(b, col, x, y, w, h);
    r("#2f1a55", 0, 0, W, 88); for (let x = 0; x < W; x += 12) { r("#28154a", x, 0, 1, 88); r("#35205f", x + 1, 0, 1, 88); }
    r(C.dark, 0, 82, W, 6); r(C.pur, 0, 82, W, 1);
    r(C.deep, 0, 88, W, 32); for (let y = 88; y < 120; y += 8) { r("#2c0713", 0, y, W, 1); for (let x = y % 16 ? 14 : 34; x < W; x += 40) r("#2c0713", x, y, 1, 8); }
    r(C.pur, 34, 99, 104, 16); r(C.vio, 36, 101, 100, 1); r(C.vio, 36, 112, 100, 1); for (let x = 40; x < 130; x += 15) pixel(b, HG.HEART, { X: C.rose }, x, 104, 1);
    // window
    r(C.wood, 92, 11, 38, 38); r(C.oak, 90, 48, 42, 4); r(C.mid, 95, 14, 32, 32);
    // snack shelf
    r(C.wood, 138, 38, 48, 4); r(C.oak, 138, 38, 48, 1); r(C.wood, 144, 42, 3, 5); r(C.wood, 177, 42, 3, 5);
    // cabinet under the record player
    r(C.wood, 94, 80, 30, 16); r(C.oak, 94, 80, 30, 2); r(C.mid, 97, 84, 11, 9); r(C.mid, 110, 84, 11, 9); r(C.rose, 107, 87, 1, 3); r(C.rose, 110, 87, 1, 3);
    // workbench, and the stand for the lock
    r(C.oak, 131, 70, 38, 4); r(C.wood, 131, 73, 38, 2); r(C.wood, 134, 75, 4, 21); r(C.wood, 162, 75, 4, 21); r(C.wood, 134, 88, 32, 2);
    r(C.oak, 173, 74, 16, 3); r(C.wood, 178, 77, 6, 19); r(C.wood, 175, 94, 12, 2);
    // tools on the wall
    r(C.rose, 140, 53, 2, 10); r(C.rose, 138, 50, 2, 4); r(C.rose, 142, 50, 2, 4); r(C.pale, 150, 52, 2, 7); r(C.red, 149, 59, 4, 6); r(C.mid, 139, 50, 4, 1);
    // bed frame
    r(C.wood, 5, 58, 5, 42); r(C.oak, 5, 58, 5, 2); r(C.wood, 82, 74, 4, 26); r(C.oak, 82, 74, 4, 2); r(C.wood, 8, 90, 76, 6); r("#d8c2d8", 10, 80, 72, 11); r("#b79fc0", 10, 88, 72, 3);
    r("#f0dce6", 11, 72, 22, 10); r("#d8c2d8", 11, 80, 22, 2);
    // diary on the rug
    r(C.wine, 50, 106, 18, 9); r(C.red, 50, 106, 18, 1); r(C.pale, 52, 114, 15, 1); pixel(b, HG.HEART, { X: C.rose }, 56, 107, 1);
  })();
  function gear(x, y, r, spin, col) { c.fillStyle = col; for (let i = 0; i < 6; i++) { const a = spin + i * 1.047; c.fillRect(Math.round(x + Math.cos(a) * r - 1), Math.round(y + Math.sin(a) * r - 1), 2, 2); } for (let j = -r + 1; j < r; j++) { const w = Math.floor(Math.sqrt((r - 1) ** 2 - j * j)); c.fillRect(x - w, y + j, w * 2 + 1, 1); } box(C.mid, x, y); }
  function sprite(f, x, y, k, turn = 0) { // x, y: where her feet go; turn lays her down
    if (!sheet.naturalWidth) return; c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.translate(x, y); c.rotate(turn); c.drawImage(sheet, f % 8 * 112, (f >> 3) * 122, 112, 122, -56 * k, -118 * k, 112 * k, 122 * k); c.restore();
  }
  function snow(x, y, w, h, n, seed) { for (let i = 0; i < n; i++) { const fall = (i * 37 % 100 / 100 * h + (HG.calm ? 0 : time * (5 + i % 4 * 2))) % h, side = (i * 53 % w + (HG.calm ? 0 : Math.sin(time * .8 + i) * 2) + w + seed) % w; box(i % 3 ? "#cdb8ee" : C.pale, x + side, y + fall); } }
  function city(x, y, w, h, slide) { for (let i = 0; i < w; i += 6) { const n = Math.floor((i + slide) / 6), t = 6 + (n * 29 % 13 + 13) % 13 * h / 40; box(C.dark, x + i, y + h - t, 6, t); box("#e6d8f5", x + i, y + h - t, 6, 1); if (n % 2) box(C.rose, x + i + 2, y + h - t + 3, 1, 2); } }
  function paint() {
    c.setTransform(S, 0, 0, S, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(back, 0, 0);
    c.save(); c.beginPath(); c.rect(95, 14, 32, 32); c.clip(); city(95, 14, 32, 32, 0); c.restore(); snow(95, 14, 32, 32, 16, 0); box(C.wood, 110, 14, 2, 32); box(C.wood, 95, 29, 32, 2); for (let i = 0; i < 32; i += 1) box("#e6d8f5", 95 + i, 46 - (i * 7 % 3 ? 1 : 2), 1, 2);
    // fairy lights over the bed
    for (let i = 0; i < 12; i++) { const x = 4 + i * 7, y = 8 + Math.sin(i / 11 * Math.PI) * 9; box("#3b2a4d", x, y, 7, 1); const on = HG.calm || Math.floor(time * 1.4 + i) % 4; box(on ? (i % 2 ? C.rose : "#e58ab0") : C.wood, x + 2, y + 1, 2, 3); if (on) { c.globalAlpha = .12; box(C.rose, x, y - 1, 6, 7); c.globalAlpha = 1; } }
    // snacks
    ["pizza", "apple", "doughnut", "cookie", "drink"].forEach((id, i) => { c.drawImage(HG.aurora.food(id), 139 + i * 9.4, 28, 9, 9); });
    // record player
    const spin = HG.calm ? 0 : time * (own ? 1.2 : 2.6); box(C.wine, 96, 74, 26, 6); box(C.red, 96, 74, 26, 1); box(C.mid, 99, 71, 15, 3); box(C.vio, 99 + (Math.floor(spin * 3) % 5) * 3, 72, 3, 1); box(C.rose, 105, 70, 3, 1); box(C.rose, 118, 68, 1, 6); box(C.rose, 112, 68, 6, 1);
    if (!HG.calm) for (let i = 0; i < 2; i++) { const p = (time * .4 + i * .5) % 1; c.globalAlpha = 1 - p; box(C.rose, 104 + i * 9 + Math.sin(p * 7) * 2, 66 - p * 13, 2, 2); box(C.rose, 105 + i * 9 + Math.sin(p * 7) * 2, 62 - p * 13, 1, 5); c.globalAlpha = 1; }
    // music box and gears on the bench, the lock beside it
    box(C.wine, 135, 62, 13, 8); box(C.rose, 135, 62, 13, 1); box(C.wine, 134, 56, 2, 6); box(C.pale, 140, 58 + Math.round(wave(3)), 2, 4); gear(154, 65, 4, HG.calm ? 0 : time, C.rose); gear(162, 66, 3, HG.calm ? 0 : -time * 1.3, "#b0736d");
    box(C.rose, 176, 62, 10, 12); box("#b0736d", 176, 72, 10, 2); box(C.rose, 178, 57, 1, 5); box(C.rose, 183, 57, 1, 5); box(C.rose, 178, 56, 6, 1); box(C.mid, 180, 65, 2, 2); box(C.mid, 180, 67, 1, 3);
    // Aurora
    const zz = asleep(), up = rising(), breath = HG.calm ? 0 : Math.sin(time * 1.6) * .5;
    if (zz && !up) sprite(time < talkUntil && Math.floor(time * 6) % 2 ? 100 : 99, 80, 77, .55, -Math.PI / 2);
    const lump = zz && !up ? 1 : 0; // the blanket, over her when she's in bed, folded down when she isn't
    if (lump) { const t = 66 - breath; box(C.wine, 54, t, 17, 91 - t); box(C.red, 54, t, 3, 91 - t); box(C.pale, 54, t, 1, 91 - t); for (let i = 0; i < 2; i++) heart(C.red, 60, t + 5 + i * 9); }
    else { box(C.wine, 48, 79, 34, 12); box(C.red, 48, 79, 34, 2); box(C.pale, 48, 79, 2, 12); for (let i = 0; i < 3; i++) heart(C.red, 54 + i * 9, 83); }
    if (up) sprite(up < .3 ? 99 : up < 1.5 ? 101 : 102, 58, 106, .5);
    // the plush: a small husky by her feet
    pixel(c, ["k......k", "kk....kk", "kkkkkkkk", "kwEkkEwk", "kwwnnwwk", ".wwwwww.", ".kwwwwk.", "kkwwwwkk", "kkwwwwkk", ".pp..pp."], { k: "#5b3f96", w: C.pale, E: C.mid, n: C.mid, p: C.rose }, 74, lump ? 62 : 70, 1.0001);
    if (!lump) return;
    for (let i = 0; i < 3; i++) { const p = HG.calm ? .3 + i * .2 : (time * .3 + i / 3) % 1; c.globalAlpha = 1 - p; const x = 20 + i * 3 + p * 8, y = 58 - p * 18, s = 1; box(C.pale, x, y, 4 * s, 1); box(C.pale, x + 2, y + 1); box(C.pale, x + 1, y + 2); box(C.pale, x, y + 3, 4, 1); } c.globalAlpha = 1;
    if (!mumble.hidden) return; // her words take the dream's place
    // what she dreams about
    const y0 = 22 + Math.round(wave(.9)); c.fillStyle = C.pale; for (const [x, y, r] of [[38, 12, 12], [52, 9, 13], [68, 11, 12], [76, 18, 9], [32, 19, 9], [46, 24, 9], [62, 24, 9]]) for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); c.fillRect(x - w, y0 + y - 12 + j, w * 2, 1); } for (const [x, y, s] of [[36, 50, 4], [31, 57, 2]]) box(C.pale, x, y, s, s);
    c.save(); c.beginPath(); c.rect(33, y0 - 8, 44, 24); c.clip(); box("#1a0f38", 33, y0 - 8, 44, 24); city(33, y0 + 2, 44, 14, HG.calm ? 0 : Math.floor(time * 7)); snow(33, y0 - 8, 44, 24, 12, 3); sprite(96 + [0, 1, 2, 1][Math.floor(time * 6) % 4], 55, y0 + 10 + wave(2, 1.2), .15); c.restore();
  }
  function frame(now) { requestAnimationFrame(frame); const dt = Math.min((now - last) / 1000, .1); last = now; if (!here() || document.hidden) return; time += dt; if (now - seen > 40) { seen = now; paint(); } }

  mumble.querySelector("button").addEventListener("click", e => { e.stopPropagation(); hushed(); HG.audio.play("block"); HG.settingsUi.toggle(true); const b = $("[data-helper=on]"); b.classList.add("glow"); setTimeout(() => b.classList.remove("glow"), 4200); b.focus({ preventScroll: true }); });
  addEventListener("hg-view", () => { hushed(); caption.textContent = "Tap something in the room."; if (HG.nav.at !== "bedroom") own = true; tune(); paint(); });
  for (const e of ["hg-settings", "hg-game", "hg-sleep"]) addEventListener(e, () => { if (e !== "hg-game" && !off()) hushed(); if (rising()) caption.textContent = "She's waking up."; tune(); if (here()) paint(); });
  $('[data-door="bedroom"]').addEventListener("pointerenter", () => HG.audio.prepare("lullaby")); // ready by the time the door opens
  HG.room = { tap, get state() { return { asleep: asleep(), rising: rising(), own, mumbling: !mumble.hidden, caption: caption.textContent }; } };
  tune(); paint(); if (!HG.calm) requestAnimationFrame(frame);
})();
