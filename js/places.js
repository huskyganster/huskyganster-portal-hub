// v1.0.0  Two rooms you can poke around in: Aurora's garage with her car, and the landing on the 2nd floor.
(() => {
  const HG = globalThis.HG, $ = s => document.querySelector(s), { box: rect, pixel, poly, disc } = HG.anims;
  const S = 4, W = 192, H = 120; // art pixels, and how big each one is
  const C = { mid: "#120a24", dark: "#24123f", pur: "#4a2480", vio: "#8a4fd0", wine: "#5c1228", deep: "#3d0b1c", body: "#7a1835", red: "#a3224a", rose: "#d9a191", pale: "#f3cfc2", ink: "#fff4ef", black: "#150c20", steel: "#6a5478", lit: "#8b7396" };
  const pick = a => a[Math.random() * a.length | 0];

  // A picture with things in it to tap. draw(c, t, b, ago): t is time, b draws a box, ago(id) is the seconds since a tap.
  function diorama({ at, attr, things, still, draw }) {
    const den = $(`#${at}-den`), cv = den.querySelector("canvas"), c = cv.getContext("2d"), back = document.createElement("canvas"), taps = {}; cv.width = W * S; cv.height = H * S; back.width = W; back.height = H;
    still(back.getContext("2d"), (col, x, y, w = 1, h = 1) => rect(back.getContext("2d"), col, x, y, w, h));
    $(`#${at}-spots`).innerHTML = things.map(({ id, name, at: [x, y, w, h] }) => `<button type="button" data-${attr}="${id}" aria-label="${name}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></button>`).join("");
    let time = 0, last = 0, seen = 0;
    const b = (col, x, y, w = 1, h = 1) => rect(c, col, x, y, w, h), ago = id => taps[id] == null || HG.calm ? 99 : time - taps[id];
    function paint() { c.setTransform(S, 0, 0, S, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.drawImage(back, 0, 0); draw(c, HG.calm ? 0 : time, b, ago); }
    const here = () => HG.nav.at === at && !HG.inGame();
    if (!HG.calm) requestAnimationFrame(function frame(now) { requestAnimationFrame(frame); const dt = Math.min((now - last) / 1000, .1); last = now; if (!here() || document.hidden) return; time += dt; if (now - seen > 40) { seen = now; paint(); } });
    for (const e of ["hg-view", "hg-settings", "hg-game", "hg-sleep"]) addEventListener(e, () => { if (here()) paint(); });
    paint(); return { paint, here, tapped(id) { taps[id] = time; paint(); } };
  }
  const smoke = (c, x, y, p, n = 6) => { for (let i = 0; i < n; i++) { const q = p - i * .1; if (q <= 0 || q > 1.6) continue; c.globalAlpha = Math.max(0, .6 - q * .38); disc(c, i % 2 ? "#8b7396" : "#6a5478", Math.round(x + Math.sin(i * 2 + q * 3) * 5), Math.round(y - q * 24), 2 + Math.round(q * 4)); } c.globalAlpha = 1; };

  /* ---- her car, side on, nose to the right: wine red, black spoiler, purple light underneath ---- */
  function car(c, x, y, t, { hood = false, glow = 1, lights = false } = {}) {
    const b = (col, i, j, w = 1, h = 1) => rect(c, col, x + i, y + j, w, h), p = (col, pts) => poly(c, col, pts, x, y);
    c.globalAlpha = .3 * glow; b(C.vio, -4, 36, 116, 3); c.globalAlpha = .55 * glow; b(C.vio, 4, 35, 100, 2); c.globalAlpha = 1;
    b(C.black, 3, 6, 21, 3); b("#3a2a50", 3, 6, 21, 1); b(C.black, 7, 9, 2, 5); b(C.black, 18, 9, 2, 5); b(C.black, 2, 4, 2, 7); // spoiler
    p(C.body, [[27, 14], [38, 3], [63, 2], [79, 14]]); // roof and pillars
    p(C.mid, [[31, 13], [40, 5], [51, 5], [51, 13]]); p(C.mid, [[54, 13], [54, 5], [62, 4], [74, 13]]);
    // inside: wine and black seats, purple dash lights, Adrian on the dashboard
    b(C.wine, 36, 9, 4, 4); b(C.red, 36, 8, 4, 1); b(C.wine, 56, 8, 4, 5); b(C.red, 56, 7, 4, 1); b(C.black, 58, 10, 3, 3); b(C.vio, 68, 11, 4, 1); b("#b893e6", 69, 12, 2, 1); b(C.rose, 65, 9, 1, 3); b("#5b3f96", 69, 9, 1, 1); b("#5b3f96", 71, 9, 1, 1); b(C.pale, 69, 10, 3, 1);
    c.globalAlpha = .25; p(C.ink, [[42, 5], [45, 5], [39, 13], [35, 13]]); p(C.ink, [[60, 5], [62, 5], [58, 13], [55, 13]]); c.globalAlpha = 1;
    p(C.body, [[2, 14], [28, 13], [78, 13], [101, 17], [106, 20], [107, 29], [104, 32], [3, 32], [1, 26]]); // body
    p(C.red, [[2, 14], [28, 13], [78, 13], [101, 17], [101, 18], [78, 15], [2, 16]]); b("#94203f", 4, 20, 100, 1); b(C.deep, 3, 27, 102, 2); b(C.black, 2, 30, 104, 3); b(C.rose, 28, 31, 50, 1);
    b(C.deep, 52, 15, 1, 13); b(C.deep, 29, 15, 1, 12); b(C.deep, 77, 16, 1, 11); b(C.black, 32, 18, 5, 1); b(C.black, 47, 18, 4, 1); // doors
    b("#ff5a78", 1, 18, 2, 3); b("#ff5a78", 1, 22, 2, 3); b(C.ink, 101, 20, 5, 4); b(C.rose, 101, 24, 5, 1); b(C.black, 103, 26, 4, 4);
    pixel(c, HG.HEART, { X: C.rose }, x + 38, y + 21, 1); // a small heart on the door
    if (hood) { p(C.body, [[80, 12], [96, -8], [99, -7], [84, 14]]); p(C.black, [[82, 13], [97, -7], [99, -7], [84, 14]]); b(C.black, 80, 13, 21, 4); b(C.steel, 83, 11, 14, 4); b(C.red, 85, 10, 9, 2); b(C.rose, 88, 9, 2, 1); } else { b(C.black, 84, 14, 5, 1); b(C.black, 91, 15, 5, 1); } // vents
    for (const wx of [20, 86]) { disc(c, C.black, x + wx, y + 30, 9); disc(c, "#2b1c3d", x + wx, y + 30, 7); disc(c, "#b0736d", x + wx, y + 30, 5); disc(c, C.black, x + wx, y + 30, 3); for (const [a, d] of [[0, -4], [0, 4], [-4, 0], [4, 0], [-3, -3], [3, 3], [-3, 3], [3, -3]]) b(C.rose, wx + a, 30 + d); b(C.pale, wx, 30); }
    if (lights) { c.globalAlpha = .22; p(C.ink, [[106, 21], [146, 14], [146, 34], [106, 25]]); c.globalAlpha = 1; }
  }

  /* ---- the garage ---- */
  const CX = 42, CY = 56; // where the car stands
  const PARTS = [
    { id: "car", name: "Her car", at: [22, 44, 57, 36] },
    { id: "toolbox", name: "Red toolbox", at: [1, 47, 17, 30], sfx: "drawer", say: "every wrench has a spot. i know if one's missing.", note: "The drawers slide open and the tools rattle.", pose: "idle" },
    { id: "parts", name: "Turbo and spare parts", at: [2, 11, 33, 23], sfx: "turbo", say: "that's the turbo. it whistles when it's happy.", note: "The turbo spins up with a whistle.", pose: "ask" },
    { id: "radio", name: "Old radio", at: [70, 14, 13, 16], pose: "hum" },
    { id: "tires", name: "Tire stack", at: [84, 44, 15, 34], sfx: "wobble", say: "careful... they roll.", note: "The stack wobbles, but it holds.", pose: "shy" },
    { id: "engine", name: "Engine on a stand", at: [2, 78, 20, 21], sfx: "cough", say: "it coughs a little. it's just waking up. i get it.", note: "The engine coughs and puffs out smoke.", pose: "think" },
    { id: "lift", name: "Car lift and oil cans", at: [77, 80, 22, 19], sfx: "hiss", say: "the lift hisses. and... the can fell again. sorry.", note: "The lift hisses and a can tips over.", pose: "drowsy" }
  ];
  const caption = $("#garage-caption"), note = $("#car-note"), tagLine = "Tap the car, or anything else in the garage.";
  let radio = true, lost = 0; // radio: the garage's own track is on
  const mirror = document.createElement("canvas"); mirror.width = W; mirror.height = 60; car(mirror.getContext("2d"), CX, 0, 0, { glow: 0 });
  const garage = diorama({
    at: "garage", attr: "part", things: PARTS,
    still(c, r) {
      r("#1f1238", 0, 0, W, 84); for (let y = 6; y < 84; y += 7) { r("#190e2e", 0, y, W, 1); for (let x = (y % 2) * 10; x < W; x += 20) r("#190e2e", x, y, 1, 7); } r(C.dark, 0, 78, W, 6); r(C.vio, 0, 78, W, 1);
      r("#1a1026", 0, 84, W, 36); for (let i = 0; i < 9; i++) r("#231533", 0, 86 + i * i * .5, W, 1); for (let x = -20; x < W; x += 34) poly(c, "#231533", [[x + 40, 84], [x + 42, 84], [x + 12, 120], [x + 8, 120]]); // wet concrete
      r("#2b1c3d", 82, 8, 40, 30); r(C.mid, 84, 10, 36, 26); for (let i = 0; i < 9; i++) { const h = 6 + i * 29 % 13; r(C.dark, 84 + i * 4, 36 - h, 4, h); r(i % 2 ? C.rose : C.red, 85 + i * 4, 39 - h, 1, 2); } r("#2b1c3d", 101, 10, 2, 26); // window
      r(C.steel, 5, 34, 58, 2); r(C.lit, 5, 34, 58, 1); r(C.steel, 9, 36, 2, 5); r(C.steel, 57, 36, 2, 5); // parts shelf
      r(C.steel, 134, 33, 28, 2); r(C.lit, 134, 33, 28, 1);
      for (const [x, h] of [[24, 12], [29, 9], [34, 11]]) { r(C.lit, x, 48, 2, h); r(C.lit, x - 1, 46, 1, 3); r(C.lit, x + 2, 46, 1, 3); } r(C.red, 38, 47, 3, 5); r(C.lit, 39, 52, 1, 7); // wall tools
      c.globalAlpha = .25; r(C.vio, 40, 101, 112, 3); r(C.red, 52, 106, 84, 2); r(C.vio, 66, 111, 50, 1); c.globalAlpha = 1; // neon in the puddle
    },
    draw(c, t, b, ago) {
      const blink = Math.floor(t * 7) % 31 !== 3; // neon signs
      c.globalAlpha = blink ? .18 : .05; disc(c, C.vio, 173, 18, 15); disc(c, C.red, 72, 20, 12); c.globalAlpha = blink ? 1 : .4; pixel(c, HG.ICONS.wrench, { X: "#b893e6", o: C.pale }, 168, 10, 1.0001); pixel(c, HG.HEART, { X: "#ff7a9a" }, 69, 17, 1); c.globalAlpha = 1;
      for (let i = 0; i < 10; i++) b("#8a6fc0", 84 + (i * 13 + 3) % 17 + (i % 2 ? 19 : 0), 10 + (i * 7 + t * 40) % 24, 1, 2); // rain on the window
      // shelf: turbo, plugs, a gear and a can
      const spin = t * (ago("parts") < 2 ? 26 : 1.5), tx = 16; disc(c, C.lit, tx, 26, 7); disc(c, C.black, tx, 26, 5); for (let i = 0; i < 5; i++) { const a = spin + i * 1.257; b(C.rose, tx + Math.cos(a) * 3, 26 + Math.sin(a) * 3, 1, 1); b(C.rose, tx + Math.cos(a) * 2, 26 + Math.sin(a) * 2, 1, 1); } b(C.pale, tx, 26); b(C.steel, tx + 6, 29, 5, 4);
      for (let i = 0; i < 3; i++) { b(C.ink, 32 + i * 4, 27, 2, 4); b(C.rose, 32 + i * 4, 31, 2, 3); b(C.steel, 32 + i * 4, 25, 2, 2); } disc(c, "#b0736d", 49, 29, 4); disc(c, C.mid, 49, 29, 1); b(C.red, 56, 26, 5, 8); b(C.pale, 56, 29, 5, 2);
      // radio
      const on = radio && Math.floor(t * 4) % 2; b(C.wine, 137, 22, 21, 11); b(C.red, 137, 22, 21, 1); b(C.black, 139, 25, 7, 6); b(C.steel, 140, 26, 5, 4); b(radio ? "#ff7a9a" : C.rose, 148, 25, 7, 2); b(C.pale, 148 + Math.floor(t) % 6, 25, 1, 2); b(C.rose, 149, 29, 2, 2); b(C.rose, 153, 29, 2, 2); b(C.lit, 155, 15, 1, 7); if (on) { b(C.rose, 131, 19, 2, 2); b(C.rose, 132, 14, 1, 6); }
      // toolbox
      const d = ago("toolbox") < 1.4 ? Math.round(Math.sin(Math.min(1, ago("toolbox") / 1.4) * Math.PI) * 7) : 0; b(C.deep, 5, 58, 27, 32); b(C.body, 6, 59, 25, 30); b(C.red, 6, 59, 25, 2); for (let i = 0; i < 4; i++) { const o = i % 2 ? d : Math.round(d * .5); b(C.deep, 8, 64 + i * 6, 21 + o, 5); b(C.red, 8 + o, 64 + i * 6, 21, 4); b(C.pale, 15 + o, 65 + i * 6, 7, 1); if (o > 2) { b(C.lit, 9, 63 + i * 6, o - 1, 1); } } b(C.black, 8, 90, 4, 3); b(C.black, 25, 90, 4, 3); b(C.lit, 10, 56, 9, 2);
      // tires
      const w = ago("tires") < 1.3 ? Math.sin(ago("tires") * 18) * (1.3 - ago("tires")) * 2.4 : 0; for (let i = 0; i < 4; i++) { const x = 163 + Math.round(w * (3 - i) / 1.5), y = 58 + i * 8; b(C.black, x, y, 25, 8); b("#2f2140", x, y, 25, 1); for (let k = 1; k < 25; k += 4) b("#2f2140", x + k, y + 3, 2, 3); } b("#b0736d", 170 + Math.round(w * 2), 57, 11, 1);
      // the car, its mirror image on the wet floor, and Aurora's boots when she is under it
      c.save(); c.globalAlpha = .16; c.translate(0, 2 * (CY + 39)); c.scale(1, -1); c.drawImage(mirror, 0, 12, W, 40, 0, CY + 12, W, 40); c.restore();
      const hood = HG.aurora.fixing === "hood", under = HG.aurora.under; car(c, CX, CY + (ago("car") < .5 ? Math.round(Math.sin(ago("car") * 25)) : 0), t, { hood, glow: .8 + Math.sin(t * 2) * .2, lights: ago("car") < 2.5 });
      if (under) { const k = Math.floor(t * 2.4) % 2; for (const [x, o] of [[88, k], [100, 1 - k]]) { b("#14040c", x - 1, 90, 10, 12); b(C.body, x, 90, 8, 11); b(C.red, x + 1, 90, 2, 10); b("#0a0614", x - 1, 101 - o, 10, 8); b("#382362", x, 101 - o, 8, 7); b("#6a4a9a", x + 1, 102 - o, 6, 2); b("#0a0614", x + 1, 105 - o, 6, 1); } if (k && HG.settings.vfx !== "off") for (let i = 0; i < 6; i++) b(i % 2 ? C.ink : "#f0c06a", 82 + (i * 17 + Math.floor(t * 9) * 5) % 34, 84 + (i * 7 + Math.floor(t * 9) * 3) % 7); b(C.lit, 112, 97, 9, 2); b(C.lit, 120, 95, 2, 2); b(C.lit, 120, 99, 2, 2); }
      // engine on its stand
      const sh = ago("engine") < 1.5 && Math.floor(ago("engine") * 16) % 2 ? 1 : 0; b(C.red, 10, 112, 28, 2); b(C.red, 14, 104, 2, 9); b(C.red, 32, 104, 2, 9); b(C.black, 9, 114, 3, 3); b(C.black, 36, 114, 3, 3); b(C.steel, 12 + sh, 97, 24, 11); b(C.lit, 12 + sh, 97, 24, 1); b(C.body, 14 + sh, 93, 20, 5); b(C.red, 14 + sh, 93, 20, 1); for (let i = 0; i < 4; i++) { b(C.black, 16 + i * 5 + sh, 91, 2, 2); b(C.black, 15 + i * 5 + sh, 101, 3, 4); } disc(c, C.black, 9 + sh, 102, 4); disc(c, C.rose, 9 + sh, 102, 1); if (ago("engine") < 2.4) smoke(c, 25, 92, ago("engine"));
      // lift posts and oil cans
      const hiss = ago("lift"), up = hiss < 2 ? Math.round(Math.sin(Math.min(1, hiss / 2) * Math.PI) * 6) : 0; b("#b0736d", 150, 101, 4, 16); b(C.rose, 150, 101, 1, 16); b("#b0736d", 147, 112 - up, 20, 3); b(C.black, 148, 117, 22, 2); if (hiss < 1) smoke(c, 158, 116, hiss, 4);
      if (hiss < 99) { b(C.vio, 171, 113, 11, 7); b(C.pur, 171, 118, 11, 2); b(C.pale, 174, 114, 3, 5); b(C.black, 182, 115, 2, 2); b(C.black, 184, 118, Math.min(7, hiss * 6), 2); } else { b(C.vio, 172, 108, 7, 11); b(C.pur, 177, 108, 2, 11); b(C.pale, 172, 111, 7, 3); b(C.black, 174, 106, 2, 2); } b(C.wine, 181, 110, 6, 9); b(C.red, 181, 110, 6, 1); b(C.rose, 181, 113, 6, 2);
    }
  });
  const away = () => !HG.settings.aurora; // turned off in Settings
  function tune() { if (HG.nav.at === "garage" && !HG.inGame()) HG.audio.scene(radio ? "garage" : null); }
  function tapPart(id) {
    const p = PARTS.find(p => p.id === id); garage.tapped(id); note.hidden = true;
    if (id === "car") { HG.audio.play("engine"); caption.textContent = "Her car. Wine red, black spoiler, purple lights underneath."; if (away()) { note.hidden = false; note.querySelector("button").focus({ preventScroll: true }); } else HG.aurora.drive(); return; }
    if (id === "radio") { radio = !radio; HG.audio.play("on"); tune(); caption.textContent = radio ? "Now playing: garage radio." : "Now playing: the main music."; if (!away()) HG.aurora.tell(radio ? "oh, i like this station." : "...this one's nice too.", p.pose); return; }
    HG.audio.play(p.sfx); caption.textContent = p.note; if (!away()) HG.aurora.tell(p.say, p.pose);
  }
  note.addEventListener("click", e => { const b = e.target.closest("[data-drive]"); if (!b) return; e.stopPropagation(); note.hidden = true; if (b.dataset.drive === "yes") HG.arcade.open("race"); else HG.audio.play("off"); });
  $("#garage-spots").insertAdjacentHTML("beforeend", `<button type="button" id="garage-boots" aria-label="Aurora, under the car" style="left:44%;top:74%;width:14%;height:19%" hidden></button>`);
  $("#garage-boots").addEventListener("click", e => { e.stopPropagation(); HG.audio.play("blip"); HG.aurora.crawl(); });
  // Tool sounds while she works, for as long as she is really at it.
  if (!HG.calm) setInterval(() => { const s = HG.aurora.state, at = HG.nav.at; if (document.hidden || HG.inGame() || !(HG.aurora.under || s.mode === "work") || (at !== "garage" && at !== "upstairs")) return; if (++lost % 2) HG.audio.play("clank", true, .85 + Math.random() * .4); }, 1300);

  /* ---- the landing on the 2nd floor ---- */
  const SITE = [
    { id: "door", name: "Half-built door", at: [51, 14, 34, 68], sfx: "rattle" },
    { id: "lantern", name: "Lantern", at: [86, 50, 12, 30], sfx: "chime", say: "it's a little dark up here. the lantern helps.", note: "The lantern flickers." },
    { id: "box", name: "Toolbox", at: [20, 82, 16, 16], sfx: "drawer", say: "i carried that up two flights. i needed a nap after.", note: "Hinges, screws and a half-eaten slice of pizza." },
    { id: "planks", name: "Loose planks", at: [2, 34, 15, 50], sfx: "block", say: "those are for the door. or a shelf. i haven't decided.", note: "Planks, waiting to become a door." }
  ];
  const WOBBLY = ["careful... it's still wobbly.", "it doesn't open yet. i checked. twice.", "um... what's behind it? i can't say. it's a surprise.", "one more hinge. maybe two. ...maybe ten."];
  let line = 0; const sign = $("#upstairs-caption"), dim = "This door is under construction.";
  const landing = diorama({
    at: "upstairs", attr: "site", things: SITE,
    still(c, r) {
      r("#1a0f30", 0, 0, W, 94); for (let y = 0, j = 0; y < 94; y += 8, j++) { r("#150b26", 0, y + 7, W, 1); for (let x = j % 2 ? 8 : 0; x < W; x += 16) { r("#150b26", x, y, 1, 8); if ((x * 7 + j * 13) % 5 === 0) r("#21143a", x + 1, y, 15, 7); } }
      r("#2b1a30", 0, 94, W, 26); for (let y = 94; y < 120; y += 7) { r("#1f1226", 0, y, W, 1); for (let x = y % 2 ? 10 : 34; x < W; x += 46) r("#1f1226", x, y, 1, 7); } r("#4a2c44", 0, 94, W, 1);
      // stone arch around a dark opening
      for (let y = 14; y < 96; y++) for (let x = 94; x < 166; x++) { const d = Math.abs(x - 130), out = y < 50 ? Math.sqrt(Math.max(0, 1296 - (50 - y) ** 2)) : 36, inn = y < 24 ? -1 : y < 50 ? Math.sqrt(729 - (50 - y) ** 2) : 27; if (d <= out && d > inn) { const k = Math.abs(Math.sin(Math.floor(y / 8) * 12.9 + (x < 130 ? 1 : 5) + Math.floor(x / 9) * 3.1) * 43758) % 1; r(y % 8 === 7 ? "#4a2c34" : k > .6 ? "#8d6468" : k > .3 ? "#7a5458" : "#6b484e", x, y); } else if (d <= inn) r("#0c0518", x, y); }
      for (const [x, y, w, a] of [[4, 40, 5, 56], [11, 46, 5, 50], [18, 52, 4, 44]]) { poly(c, "#5a3038", [[x + 6, y], [x + 6 + w, y], [x + w, y + a], [x, y + a]]); poly(c, "#7a4548", [[x + 6, y], [x + 8, y], [x + 2, y + a], [x, y + a]]); }
      r(C.deep, 38, 98, 30, 16); r(C.body, 39, 99, 28, 14); r(C.red, 39, 99, 28, 2); r(C.deep, 39, 105, 28, 1); r(C.lit, 49, 95, 9, 2); r(C.lit, 48, 95, 1, 4); r(C.lit, 57, 95, 1, 4); r(C.rose, 51, 104, 4, 4);
    },
    draw(c, t, b, ago) {
      const sh = ago("door") < .7 ? Math.round(Math.sin(ago("door") * 46) * (1 - ago("door") / .7) * 2) : 0;
      // a slow violet light leaks out behind the planks: the only hint of what is up here
      c.globalAlpha = .16 + Math.sin(t * 1.1) * .06; disc(c, C.vio, 130, 62, 24); disc(c, C.rose, 130, 62, 12); c.globalAlpha = 1;
      for (const [x, top, h] of [[105, 38, 57], [115, 28, 67], [136, 26, 69], [146, 34, 61]]) { b("#3a1b28", x + sh, top, 9, h); b("#5a2c3a", x + 1 + sh, top, 7, h); b("#6f3a46", x + 1 + sh, top, 1, h); b(C.rose, x + 4 + sh, top + 6); b(C.rose, x + 4 + sh, top + h - 8); }
      b("#3b2a4d", 104 + sh, 48, 52, 4); b("#5b4470", 104 + sh, 48, 52, 1); b("#3b2a4d", 104 + sh, 80, 38, 4); b("#5b4470", 104 + sh, 80, 38, 1); b(C.rose, 140 + sh, 64, 3, 5); // the lower band is still short
      // caution tape across the frame
      const tape = (x0, y0, x1, y1) => { for (let x = x0; x < x1; x++) { const y = y0 + (y1 - y0) * (x - x0) / (x1 - x0) + Math.sin((x - x0) / (x1 - x0) * Math.PI) * 3; b(Math.floor((x + Math.round(y)) / 5) % 2 ? C.red : C.pale, x, y, 1, 5); } }; tape(95, 40, 165, 60); tape(95, 76, 165, 66);
      if (away()) { b(C.rose, 129, 50, 1, 5); b("#6b3a40", 99, 55, 62, 23); b(C.pale, 100, 56, 60, 21); c.fillStyle = C.mid; c.font = '500 8px "Pixelify Sans", monospace'; c.textAlign = "center"; c.fillText("Under", 130, 65); c.fillText("construction", 130, 73); }
      // lantern
      const f = 1 + Math.sin(t * 9) * .08 + (ago("lantern") < 1.5 ? Math.sin(ago("lantern") * 30) * .25 : 0); for (const [r, a] of [[30, .06], [21, .09], [12, .16]]) { c.globalAlpha = a; disc(c, "#f0b06a", 176, 82, Math.max(1, Math.round(r * f))); } c.globalAlpha = 1; b(C.steel, 172, 72, 9, 2); b(C.steel, 175, 68, 3, 4); b("#f0b06a", 173, 74, 7, 14); b(C.ink, 175, 79 - Math.round(f * 2), 3, 7); b(C.steel, 172, 74, 1, 14); b(C.steel, 180, 74, 1, 14); b(C.steel, 171, 88, 11, 3);
      for (let i = 0; i < 12; i++) { c.globalAlpha = .35; b(C.pale, (i * 31 + t * 3) % W, (i * 17 + Math.sin(t * .4 + i) * 6 + t * 1.5) % 92); } c.globalAlpha = 1; // dust
    }
  });
  function tapSite(id) {
    const p = SITE.find(p => p.id === id); landing.tapped(id); HG.audio.play(p.sfx);
    if (id === "door") { sign.textContent = "It rattles, but it stays shut. This door is under construction."; if (!away()) HG.aurora.tell(WOBBLY[line++ % WOBBLY.length], "fix"); return; }
    sign.textContent = p.note; if (!away()) HG.aurora.tell(p.say, "fix");
  }
  addEventListener("hg-view", () => { note.hidden = true; caption.textContent = tagLine; sign.textContent = dim; if (HG.nav.at !== "garage") radio = true; tune(); });
  for (const e of ["hg-game", "hg-settings"]) addEventListener(e, () => { if (e === "hg-settings" && !away()) note.hidden = true; tune(); });
  const boots = () => { $("#garage-boots").hidden = !HG.aurora.under; }; addEventListener("hg-sleep", boots); addEventListener("hg-view", boots);
  $('[data-door="garage"]').addEventListener("pointerenter", () => HG.audio.prepare("garage"));
  HG.garage = { tap: tapPart, get state() { return { radio, note: !note.hidden, caption: caption.textContent, fixing: HG.aurora.fixing, under: HG.aurora.under }; } };
  HG.upstairs = { tap: tapSite, get state() { return { caption: sign.textContent }; } };
  tune(); boots();
})();
