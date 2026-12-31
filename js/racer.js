// v1.0.0  Night drive: the traffic racer in Aurora's garage. Distances are metres, speeds metres a second.
(() => {
  const HG = globalThis.HG, A = HG.arcade, { C, box, heart, disc, poly, text, sky } = A.art, P = HG.anims;
  const LANE = 3.7, ROAD = LANE * 2, NEAR = 9, FAR = 230, MILE = 1609.34, LEG = MILE * 2, FLOW = 24; // FLOW: how fast traffic drives
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0], lane = i => (i - 1.5) * LANE, sfx = (n, quiet = false, p = 1) => HG.audio.play(n, quiet, p);
  const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

  // sky top, sky bottom, ground, ground stripe, road, road stripe, edge line; wind is the pitch of the air
  const BIOMES = [
    { id: "city", name: "the city", say: "city lights... stay in your lane, okay?", wind: 420, col: ["#1a0f38", "#7a2450", "#1c1233", "#22173d", "#2b2040", "#302547", "#d9a191"] },
    { id: "valley", name: "the valley", say: "the valley. it smells like rain here.", wind: 620, col: ["#3a1f6e", "#d98a91", "#33204f", "#3b2659", "#33284a", "#392d52", "#f3cfc2"] },
    { id: "desert", name: "the desert", say: "the desert... so warm. so sleepy.", wind: 880, col: ["#5c1c48", "#f0a07a", "#8a4038", "#944a3e", "#46303f", "#4d3645", "#fff4ef"] },
    { id: "snow", name: "the snowy mountains", say: "snow. like in my dream.", wind: 1300, col: ["#2a2463", "#b9a6dc", "#b8a8d6", "#c9bbe2", "#403763", "#473e6b", "#fff4ef"] },
    { id: "coast", name: "the neon coast", say: "you can hear the ocean from here.", wind: 520, col: ["#160a30", "#a3224a", "#2a1450", "#32195c", "#241a3c", "#2a1f45", "#ff7a9a"] }
  ];
  for (const b of BIOMES) b.rgb = b.col.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const at = d => { d = Math.max(0, d); const leg = Math.floor(d / LEG); return { leg, i: leg % 5, lap: Math.floor(leg / 5), k: leg ? clamp((d % LEG) / 420, 0, 1) : 1 }; };
  function palette(d) { const p = at(d), a = BIOMES[(p.i + 4) % 5].rgb, b = BIOMES[p.i].rgb, k = p.k * p.k * (3 - 2 * p.k), night = p.lap ? .5 : 1 - (p.i === 0 && p.leg ? .5 * k : 0); return { ...p, col: b.map((c, j) => `rgb(${c.map((v, n) => Math.round((a[j][n] + (v - a[j][n]) * k) * (j === 6 ? 1 : night))).join()})`), dark: night < .8 }; }

  /* ---- sprites, drawn once in whole pixels ---- */
  const sprite = (w, h, fn) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d"); fn((col, x, y, a = 1, b = 1) => P.box(c, col, x, y, a, b), (col, pts) => P.poly(c, col, pts), (col, x, y, r) => P.disc(c, col, x, y, r), c); return cv; };
  const INK = "#0a0614";
  const HERS = sprite(50, 42, (b, p, d, c) => { // from behind and a little above
    b(INK, 4, 32, 9, 10); b(INK, 37, 32, 9, 10); p("#7a1835", [[12, 3], [38, 3], [43, 17], [7, 17]]); b("#a3224a", 13, 3, 24, 1); p("#5c1228", [[14, 1], [36, 1], [38, 4], [12, 4]]);
    p("#120a24", [[13, 6], [37, 6], [41, 15], [9, 15]]); p("#33204f", [[15, 7], [20, 7], [15, 15], [11, 15]]); b("#7a1835", 17, 11, 5, 4); b("#7a1835", 28, 11, 5, 4); b("#b893e6", 23, 14, 4, 1); // seats and dash glow through the glass
    p("#8a1c3d", [[7, 16], [43, 16], [46, 23], [4, 23]]); b("#7a1835", 3, 22, 44, 13); b("#a3224a", 3, 22, 44, 1); b("#3d0b1c", 3, 31, 44, 1);
    b("#150c20", 6, 15, 38, 3); b("#3a2a50", 6, 15, 38, 1); b("#150c20", 9, 18, 2, 4); b("#150c20", 39, 18, 2, 4); // spoiler
    for (const x of [9, 16, 34, 41]) { d(INK, x, 27, 3); d("#c2305a", x, 27, 2); b("#ff7a9a", x, 26, 1, 1); } b("#f3cfc2", 20, 26, 10, 5); P.pixel(c, HG.HEART, { X: "#a3224a" }, 21.5 | 0, 26, .7); b("#150c20", 5, 35, 40, 3); b("#d9a191", 36, 37, 4, 2); b("#120a24", 37, 37, 2, 2);
  });
  const sedan = (body, roof, edge) => sprite(46, 38, (b, p, d) => { b(INK, 4, 29, 8, 9); b(INK, 34, 29, 8, 9); p(roof, [[12, 1], [34, 1], [39, 16], [7, 16]]); p("#120a24", [[13, 5], [33, 5], [37, 14], [9, 14]]); p("#2c2148", [[15, 6], [19, 6], [14, 14], [10, 14]]); p(body, [[7, 15], [39, 15], [42, 21], [4, 21]]); b(body, 3, 20, 40, 12); b(edge, 3, 20, 40, 1); b("#ff5a78", 4, 23, 8, 4); b("#ff5a78", 34, 23, 8, 4); b("#f3cfc2", 18, 24, 10, 4); b(INK, 4, 31, 38, 3); });
  const CARS = [
    { w: 1.9, len: 4.3, art: sedan("#5a3aa0", "#4a2f88", "#8a6fd0") }, { w: 1.9, len: 4.3, art: sedan("#c9a89c", "#b0918a", "#fff4ef") }, { w: 1.9, len: 4.3, art: sedan("#3d3358", "#322a4a", "#6a5478") }, { w: 1.9, len: 4.3, art: sedan("#b0736d", "#96605e", "#f3cfc2") },
    { w: 2.1, len: 5.2, art: sprite(48, 52, (b, p) => { b(INK, 5, 43, 8, 9); b(INK, 35, 43, 8, 9); p("#7d6a9a", [[8, 1], [40, 1], [44, 6], [4, 6]]); b("#6a5a88", 4, 6, 40, 38); b("#8f7cae", 4, 6, 40, 1); b("#120a24", 9, 11, 13, 12); b("#120a24", 26, 11, 13, 12); b("#4d4066", 23, 8, 2, 34); b("#ff5a78", 5, 30, 4, 8); b("#ff5a78", 39, 30, 4, 8); b("#f3cfc2", 27, 33, 9, 4); b(INK, 4, 43, 40, 3); }) },
    { w: 2.5, len: 9.5, truck: true, art: sprite(56, 74, (b, p) => { b(INK, 5, 62, 11, 12); b(INK, 40, 62, 11, 12); p("#8a4060", [[7, 0], [49, 0], [53, 5], [3, 5]]); b("#5c1228", 3, 5, 50, 56); b("#a3224a", 3, 5, 50, 1); b("#7a1835", 6, 9, 21, 48); b("#7a1835", 29, 9, 21, 48); b("#d9a191", 25, 24, 2, 18); b("#d9a191", 29, 24, 2, 18); for (let x = 5; x < 52; x += 6) b((x / 6 | 0) % 2 ? "#f3cfc2" : "#c2305a", x, 58, 6, 3); b("#ff5a78", 5, 63, 6, 4); b("#ff5a78", 45, 63, 6, 4); b(INK, 16, 62, 24, 3); }) }
  ];
  const lit = (b, x, y, w, h, cols, seed) => { for (let j = y; j < y + h - 3; j += 6) for (let i = x; i < x + w - 2; i += 5) if (hash(i * 7 + j * 13 + seed) > .45) b(cols[hash(i + j * 3 + seed) * cols.length | 0], i, j, 3, 3); };
  // [picture, height in metres, how far from the road]
  const PROPS = {
    city: [[sprite(44, 90, b => { b("#170d2c", 0, 0, 44, 90); b("#2f1c52", 0, 0, 44, 2); lit(b, 4, 6, 38, 82, ["#f3cfc2", "#d9a191", "#c2305a"], 1); }), 26, 9], [sprite(34, 64, b => { b("#241242", 0, 6, 34, 58); b("#4a2480", 0, 6, 34, 2); b("#6a5478", 16, 0, 1, 6); lit(b, 3, 12, 30, 50, ["#b893e6", "#f3cfc2"], 9); }), 18, 7], [sprite(20, 50, b => { b("#6a5478", 9, 6, 2, 44); b("#6a5478", 2, 4, 9, 2); b("#fff4ef", 1, 6, 6, 2); }), 9, 1.4]],
    valley: [[sprite(40, 52, (b, p, d) => { b("#4a2433", 18, 32, 5, 20); d("#4a2a72", 20, 20, 17); d("#5f3a8c", 15, 15, 10); d("#7a4fa8", 13, 12, 5); }), 9, 4], [sprite(34, 16, (b, p, d) => { d("#5c1c48", 9, 11, 8); d("#6e2656", 21, 9, 9); b("#f3cfc2", 8, 6, 2, 2); b("#f3cfc2", 22, 5, 2, 2); b("#ff7a9a", 26, 9, 2, 2); }), 2.4, 2], [sprite(30, 58, (b, p) => { b("#4a2433", 13, 44, 4, 14); p("#3f2466", [[15, 0], [28, 46], [2, 46]]); p("#55338a", [[15, 0], [17, 46], [2, 46]]); }), 12, 5]],
    desert: [[sprite(26, 44, b => { b("#4a2a5a", 10, 0, 7, 44); b("#6a4080", 10, 0, 2, 44); b("#4a2a5a", 1, 12, 5, 14); b("#4a2a5a", 1, 22, 10, 5); b("#4a2a5a", 21, 6, 5, 14); b("#4a2a5a", 16, 16, 10, 5); b("#ff7a9a", 12, 0, 3, 2); }), 6, 3], [sprite(40, 22, (b, p) => { p("#6b2c38", [[2, 22], [8, 6], [20, 0], [34, 8], [39, 22]]); p("#8f4448", [[8, 6], [20, 0], [18, 10], [6, 16]]); }), 3.4, 3], [sprite(30, 40, b => { b("#5a3038", 4, 14, 2, 26); b("#5a3038", 24, 14, 2, 26); b("#5c1228", 0, 0, 30, 17); b("#d9a191", 0, 0, 30, 1); b("#d9a191", 0, 16, 30, 1); b("#f3cfc2", 5, 5, 20, 2); b("#f3cfc2", 9, 10, 12, 2); }), 5.5, 1.8]],
    snow: [[sprite(36, 60, (b, p) => { b("#3a2140", 16, 48, 5, 12); for (const [y, w] of [[0, 10], [13, 14], [27, 18]]) { p("#3b2f72", [[18, y], [18 + w, y + 22], [18 - w, y + 22]]); p("#fff4ef", [[18, y], [18 + w * .5, y + 10], [18 - w * .6, y + 13]]); } }), 11, 3], [sprite(36, 20, (b, p, d) => { d("#e6dcf5", 12, 14, 9); d("#fff4ef", 22, 12, 11); b("#b8a8d6", 2, 18, 32, 2); }), 2.6, 1.8], [sprite(22, 34, (b, p, d) => { d("#fff4ef", 11, 25, 9); d("#fff4ef", 11, 11, 6); b("#120a24", 5, 4, 12, 2); b("#120a24", 7, 0, 8, 5); b("#a3224a", 6, 16, 11, 2); b("#120a24", 9, 10); b("#120a24", 13, 10); b("#d9a191", 11, 12, 4, 1); }), 3, 2.4]],
    coast: [[sprite(48, 64, (b, p) => { for (let i = 0; i < 46; i++) b("#4a2456", 23 + Math.round(Math.sin(i / 18) * 3), 18 + i, 4, 1); for (const s of [-1, 1]) { p("#8a2a68", [[25, 16], [25 + s * 12, 6], [25 + s * 23, 17], [25 + s * 12, 12]]); p("#6b1f5a", [[25, 17], [25 + s * 14, 15], [25 + s * 19, 29], [25 + s * 10, 21]]); } p("#a3387a", [[23, 17], [17, 2], [27, 0], [29, 16]]); }), 11, 2.4], [sprite(30, 44, (b, p, d, c) => { b("#3a2a50", 14, 24, 3, 20); b("#120a24", 1, 0, 28, 25); b("#ff7a9a", 1, 0, 28, 1); b("#ff7a9a", 1, 24, 28, 1); b("#ff7a9a", 1, 0, 1, 25); b("#ff7a9a", 28, 0, 1, 25); P.pixel(c, HG.HEART, { X: "#ff7a9a" }, 8, 6, 2); }), 7, 2], [sprite(40, 34, b => { b("#241242", 0, 8, 40, 26); for (let x = 0; x < 40; x += 8) b(x % 16 ? "#f3cfc2" : "#c2305a", x, 4, 8, 7); b("#b893e6", 4, 15, 14, 12); b("#5a3aa0", 23, 15, 11, 19); }), 6, 4]]
  };

  /* ---- where a point on the road lands on the screen ---- */
  function lens(g) { const f = clamp(g.w * .6, 135, 200), top = g.h * .3; return { f, top, high: g.h * .5 * NEAR / f, cam: g.x * .72 }; }
  const spot = (g, L, x, d) => { const s = L.f / d; return { x: g.w / 2 + (x - L.cam + g.bend * .0021 * (d - NEAR) * Math.abs(d - NEAR)) * s, y: L.top + L.high * s, s }; };
  const stamp = (c, img, x, y, w, h) => c.drawImage(img, x - w / 2, y - h, w, h);

  function backdrop(g, c, p, L) {
    const y = L.top + 1, far = (i, alpha) => {
      if (alpha <= 0) return; c.save(); c.globalAlpha = alpha; const s = g.w * .5 - g.turn * 30, W = g.w + 120, id = BIOMES[i].id;
      if (id === "city") for (let k = 0; k < W / 16; k++) { const h = 14 + hash(k + 3) * 40, x = ((k * 16 - g.turn * 30) % W + W) % W - 60; box("#150b2c", x, y - h, 15, h); for (let j = 4; j < h - 3; j += 7) if (hash(k * 9 + j) > .5) box(k % 3 ? C.rose : C.lav, x + 3 + j % 5, y - h + j, 2, 2); }
      if (id === "valley") { disc("#ffe0cf", s + 60, y - 22, 17); for (let k = -4; k < 8; k++) { disc("#5a3286", s + k * 92, y + 44, 74); disc("#462668", s + k * 92 + 44, y + 56, 76); } }
      if (id === "desert") { disc("#ffd9b8", s - 50, y - 16, 24); for (let k = -4; k < 6; k++) { const x = s + k * 118; poly(k % 2 ? "#7a3040" : "#8f3c44", [[x, y], [x + 12, y - 30 - k % 2 * 9], [x + 54, y - 30 - k % 2 * 9], [x + 70, y]]); } }
      if (id === "snow") for (let k = -5; k < 8; k++) { const x = s + k * 74, h = 40 + hash(k + 40) * 30; poly("#4d4285", [[x - 58, y], [x, y - h], [x + 58, y]]); poly("#fff4ef", [[x - 58 * .34, y - h * .66], [x, y - h], [x + 58 * .34, y - h * .66], [x + 7, y - h * .56], [x - 5, y - h * .7]]); }
      if (id === "coast") { disc("#ff7a9a", s + 30, y - 14, 30); for (let j = 0; j < 5; j++) box("#6b1746", s, y - 8 - j * 7, 62, 5 - j * .8); box("#3a1a78", -20, y - 5, g.w + 40, 7); for (let j = 0; j < 16; j++) box(C.pink, (j * 47 + g.time * 6) % g.w, y - 4 + j % 3 * 2, 9, 1); }
      c.restore();
    };
    if (p.dark || p.i === 0 || p.i === 4) for (let i = 0; i < 40; i++) box(i % 4 ? "#8a6fc0" : C.pale, i * 83 % g.w, i * 37 % (L.top - 8), 1.3, 1.3);
    if (p.k < 1) far((p.i + 4) % 5, 1 - p.k); far(p.i, p.k);
  }

  A.add("race", {
    room: "garage", icon: "car", title: "Night drive", blurb: "Dodge traffic on the freeway and see how far Aurora's car can go. Three crashes and it's over.", track: "race", stick: true, sideways: true, unit: "points", lostTitle: "End of the road",
    pads: [["down", "Brake"], ["a", "Nitro"], ["up", "Gas", true]],
    how: "W for gas, S to brake, A and D to steer, Space or N for nitro. Close passes and hearts fill the nitro bar.", touch: "Steer with the stick. Gas, Brake and Nitro are on the right. Close passes and hearts fill the nitro bar.",
    reset(g) { Object.assign(g, { x: lane(1), vx: 0, z: 0, v: 22, bend: 0, turn: 0, cars: [], love: [], row: 60, open: [0, 1, 2, 3], loveAt: 90, bar: .5, boost: 0, gear: 1, safe: 1.5, chain: 0, close: 0, screech: 0, leg: 0, extra: 0, smoke: 0 }); while (g.row < FAR) this.fill(g); },
    begin() { this.motor ??= HG.audio.motor(); sfx("engine"); },
    stop() { this.motor?.stop(); this.motor = null; },
    frame(g, live) { if (live) this.motor ??= HG.audio.motor(); if (!live) this.motor?.hush(); else this.motor?.set(g.rpm ?? .3, clamp(g.v / 90, 0, 1), g.keys.up || g.boost > 0 ? 1 : 0, BIOMES[at(g.z).i].wind); },
    top: g => 45 + Math.min(20, g.z / MILE * 1.7),
    // One row of traffic. A lane is always left open, close enough to reach from the last open one.
    fill(g) {
      const miles = g.z / MILE; g.row += clamp(44 - miles * 1.6, 27, 44) + Math.random() * 14; const n = Math.random() < clamp(.08 + miles * .025, 0, .34) ? 3 : Math.random() < clamp(.42 + miles * .03, 0, .7) ? 2 : 1;
      let used; do { used = [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, n); } while (![0, 1, 2, 3].some(i => !used.includes(i) && g.open.some(o => Math.abs(o - i) < 2))); g.open = [0, 1, 2, 3].filter(i => !used.includes(i) && g.open.some(o => Math.abs(o - i) < 2));
      for (const i of used) { const kind = CARS[Math.random() < .14 ? 5 : Math.random() < .2 ? 4 : Math.random() * 4 | 0]; g.cars.push({ kind, lane: i, x: lane(i), z: g.row + Math.random() * 5, move: 0, calm: 3 + Math.random() * 14 }); }
    },
    step(g, dt) {
      const k = g.keys, max = this.top(g), dir = (k.right ? 1 : 0) - (k.left ? 1 : 0); g.safe -= dt; g.screech -= dt; g.boost -= dt; g.smoke -= dt;
      if ([g.hit("a"), g.hit("b")].some(Boolean) && g.boost <= 0) { if (g.bar >= .3) { g.bar -= .3; g.boost = 1.8; sfx("nitro"); } else { sfx("tick"); g.say("not enough nitro yet.", .9); } }
      g.bar = Math.min(1, g.bar + dt * .035); const want = g.boost > 0 ? max + 24 : k.down ? 9 : k.up ? max : 20, rate = g.boost > 0 ? 34 : k.down ? 34 : k.up ? 15 * (1.15 - g.v / (max + 12)) + 3 : 7; g.v += clamp(want - g.v, -rate * dt, rate * dt);
      const grip = 5.5 + g.v * .085; g.vx += clamp(dir * grip - g.vx, -46 * dt, 46 * dt); g.bend = Math.sin(g.z / 390) * .6 + Math.sin(g.z / 170 + 2) * .4; g.turn += g.bend * g.v * dt * .012; g.x += (g.vx - g.bend * g.v * .014) * dt; const wall = ROAD - .4; if (Math.abs(g.x) > wall) { g.x = clamp(g.x, -wall, wall); g.vx = 0; g.v = Math.max(16, g.v - 16 * dt); if (g.screech <= 0) { g.screech = .7; sfx("skid", true, .8); } }
      if (g.screech <= 0 && ((k.down && g.v > 30) || (dir && Math.sign(g.vx) === -dir && Math.abs(g.vx) > 5 && g.v > 38))) { g.screech = .8; sfx("skid", true); }
      const ratio = clamp(g.v / (max + 6), 0, 1), gear = Math.min(5, 1 + Math.floor(ratio * 5)); if (gear !== g.gear) { if (gear > g.gear) { sfx("shift"); if (gear === 4) sfx("turbo", true); } g.gear = gear; } g.rpm = .25 + (ratio * 5 % 1) * .5 + ratio * .25;
      const was = g.z; g.z += g.v * dt; g.row += FLOW * dt; while (g.row < g.z + FAR) this.fill(g);
      const p = at(g.z); if (p.leg !== g.leg) { g.leg = p.leg; const b = BIOMES[p.i]; g.extra += 250; g.say(p.leg === 5 ? "back to the city... it's night now. careful." : b.say, 2.6); sfx("chime"); }
      if (g.loveAt < g.z + FAR) { const i = Math.random() * 4 | 0; for (let n = 0; n < 3; n++) g.love.push({ x: lane(i), z: g.loveAt + n * 9 }); g.loveAt += 150 + Math.random() * 130; }
      for (const h of g.love) if (!h.got && h.z - g.z < 2.6 && h.z > was - 2.6 && Math.abs(h.x - g.x) < 1.9) { h.got = true; g.extra += 25; g.bar = Math.min(1, g.bar + .05); sfx("coin"); const q = spot(g, lens(g), h.x, NEAR + 1); g.pop(q.x, q.y - 14, 7); }
      for (const o of g.cars) {
        o.z += FLOW * dt; const gap = o.z - g.z, long = (o.kind.len + 4.3) / 2;
        // now and then a car well ahead changes lane, with its blinker on first, if the next lane is free all around it
        if (!o.move && !o.kind.truck && gap > 70 && gap < 190 && (o.calm -= dt) < 0) { o.calm = 9 + Math.random() * 15; const to = o.lane + (Math.random() < .5 ? -1 : 1), near = g.cars.filter(q => q !== o && Math.abs(q.z - o.z) < 22); if (to >= 0 && to < 4 && !near.some(q => q.lane === to || q.move) && new Set(near.map(q => q.lane)).size < 2) { o.to = to; o.move = 1.9; } }
        if (o.move > 0) { o.move = Math.max(0, o.move - dt); const t = 1 - Math.min(1, o.move / 1.1); o.x = lane(o.lane) + (lane(o.to) - lane(o.lane)) * t * t * (3 - 2 * t); if (!o.move) { o.lane = o.to; o.x = lane(o.lane); } }
        const side = Math.abs(o.x - g.x); if (o.hit) { o.x += o.hit * 9 * dt; continue; }
        if (Math.abs(gap) < long && side < (o.kind.w + 1.8) / 2 - .12) {
          if (g.safe > 0) continue; o.hit = Math.sign(o.x - g.x) || 1; g.safe = 2.4; g.v = 13; g.vx = -o.hit * 5; g.boost = 0; g.chain = 0; g.smoke = 2.4; const q = spot(g, lens(g), g.x, NEAR); g.pop(q.x, q.y - 20, 34, [C.rose, C.pale, C.red, "#6a5478"], 150); sfx("crash"); g.ouch(pick(["oh no... my bumper.", "it's okay. i can fix that.", "um... that was a truck, i think."].slice(0, o.kind.truck ? 3 : 2)));
          if (g.lives <= 0) return;
        } else if (!o.passed && gap < -1) { o.passed = true; if (gap > -12) { const near = side < (o.kind.w + 1.8) / 2 + 1.15; if (side < 5) sfx("pass", !near, o.kind.truck ? .7 : 1); if (near && g.safe <= 0 && g.v > FLOW + 8) { g.chain = g.time - (g.last ?? -9) < 4 ? Math.min(5, g.chain + 1) : 1; g.last = g.time; g.close++; g.extra += 40 * g.chain; g.bar = Math.min(1, g.bar + .1); g.say(g.chain > 1 ? `close one x${g.chain}` : "close one", .8); if (Math.random() < .45) sfx("horn", true, o.kind.truck ? .6 : 1); } } }
      }
      g.cars = g.cars.filter(o => o.z > g.z - 30 && Math.abs(o.x) < 16); g.love = g.love.filter(h => !h.got && h.z > g.z - 12); g.score = g.z / 10 + g.extra;
    },
    hud: g => [`${Math.floor(g.score).toLocaleString("en-US")} points`, `${(g.z / MILE).toFixed(1)} miles`, `${Math.round(g.v * 2.237)} mph`], wordsAt: g => g.w < 330 ? 98 : 52,
    draw(g, c) {
      const p = palette(g.z), L = lens(g), [top, low, ground, stripe, road, seam, edge] = p.col, quiet = HG.calm || HG.settings.vfx !== "full"; sky(top, low); backdrop(g, c, p, L);
      box(ground, -20, L.top, g.w + 40, g.h);
      // the road, two screen units at a time
      for (let y = L.top + 1.5; y < g.h + 6; y += y < L.top + 30 ? 1 : 2) {
        const d = L.high * L.f / (y - L.top); if (d > 620) continue; const z = g.z - NEAR + d, q = spot(g, L, 0, d), w = ROAD * q.s, h = y < L.top + 30 ? 1.3 : 2.3, odd = Math.floor(z / 14) % 2; if (odd) box(stripe, -20, y, g.w + 40, h);
        box(odd ? seam : road, q.x - w - 1.6 * q.s, y, w * 2 + 3.2 * q.s, h); const e = Math.max(.6, .22 * q.s); box(edge, q.x - w - e, y, e, h); box(edge, q.x + w, y, e, h); if ((z % 12 + 12) % 12 < 5) for (const i of [-1, 0, 1]) box("#cbb4d6", q.x + i * LANE * q.s - e / 2, y, e, h);
      }
      // everything standing on it, farthest first
      const list = []; for (let n = Math.floor((g.z - 4) / 15); n * 15 < g.z + FAR; n++) for (const s of [-1, 1]) { const z = n * 15 + (s > 0 ? 7 : 0), set = PROPS[BIOMES[at(z).i].id], r = hash(n * 2 + (s > 0 ? 1 : 0)), [img, h, off] = set[r < .42 ? 0 : r < .74 ? 1 : 2]; list.push({ z, img, h, x: s * (ROAD + 2 + off + hash(n + s * 40) * 5 + h * img.width / img.height / 2) , flip: s > 0 }); }
      for (const o of g.cars) if (o.z < g.z + FAR) list.push({ z: o.z, x: o.x, car: o }); for (const o of g.love) list.push({ z: o.z, x: o.x, love: 1 }); list.push({ z: g.z, me: 1 }); list.sort((a, b) => b.z - a.z);
      for (const o of list) {
        const d = o.z - g.z + NEAR; if (d < 2.2) continue; if (o.me) { this.mine(g, c, L, p, quiet); continue; } const q = spot(g, L, o.x, d); c.globalAlpha = clamp((FAR + NEAR - d) / 40, 0, 1);
        if (o.img) { const h = o.h * q.s, w = h * o.img.width / o.img.height; if (q.x + w > -20 && q.x - w < g.w + 20) { c.save(); c.translate(q.x, q.y); if (o.flip) c.scale(-1, 1); stamp(c, o.img, 0, 0, w, h); c.restore(); } }
        else if (o.love) { heart(q.x, q.y - 1.1 * q.s, .25 * q.s, C.deep); heart(q.x, q.y - 1.1 * q.s, .2 * q.s, C.pink); }
        else { const { kind, hit } = o.car, w = kind.w * q.s, h = w * kind.art.height / kind.art.width; c.globalAlpha *= .4; box(INK, q.x - w * .52, q.y - w * .06, w * 1.04, w * .1); c.globalAlpha = clamp((FAR + NEAR - d) / 40, 0, 1); c.save(); c.translate(q.x, q.y); if (hit) c.rotate(hit * .25); stamp(c, kind.art, 0, 0, w, h); c.restore(); if (o.car.move > 0 && Math.floor(g.time * 6) % 2) disc("#ffc06a", q.x + Math.sign(o.car.to - o.car.lane) * w * .45, q.y - h * .3, w * .1); }
        c.globalAlpha = 1;
      }
      if (p.i === 3 && !HG.calm && HG.settings.vfx !== "off") for (let i = 0; i < 46; i++) { c.globalAlpha = p.k * .8; const v = 30 + i % 5 * 14; box(C.ink, (i * 71 + Math.sin(g.time + i) * 12 + g.w) % g.w, (i * 43 + g.time * v) % g.h, 1.8, 1.8); } c.globalAlpha = 1;
      if (g.boost > 0 && !quiet) for (let i = 0; i < 26; i++) { const a = hash(i) * 6.283, r = 40 + (hash(i + 9) * 240 + g.time * 520) % 260, x = g.w / 2 + Math.cos(a) * r, y = L.top + 26 + Math.sin(a) * r * .7, l = 10 + r * .12; c.globalAlpha = .5; poly(i % 3 ? C.lav : C.pale, [[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l * .7], [x + Math.cos(a) * l + 1.4, y + Math.sin(a) * l * .7 + 1.4]]); } c.globalAlpha = 1;
      const y = 74; c.globalAlpha = .55; box(C.mid, 4, 4, 126, 84); c.globalAlpha = 1; box(C.mid, 9, y, 84, 9); box(g.bar >= .3 ? C.vio : "#5a4a78", 10, y + 1, 82 * g.bar, 7); box(C.pale, 10 + 82 * .3, y, 1, 9); text("Nitro", 98, y + 8, 10, C.pale, "left");
    },
    mine(g, c, L, p, quiet) {
      const q = spot(g, L, g.x, NEAR), w = 2 * q.s, h = w * HERS.height / HERS.width, lean = clamp(g.vx / 40, -.22, .22), jog = quiet ? 0 : Math.sin(g.time * 50) * g.v * .004; if (g.safe > 0 && g.time > 1.5 && Math.floor(g.time * 12) % 2) return;
      if (p.dark) { c.globalAlpha = .13; poly(C.ink, [[q.x - w * .4, q.y - h * .5], [q.x + w * .4, q.y - h * .5], [q.x + w * 1.1, L.top + 26], [q.x - w * 1.1, L.top + 26]]); c.globalAlpha = 1; }
      c.globalAlpha = .4 + Math.sin(g.time * 3) * .08; box(C.vio, q.x - w * .5, q.y - w * .05, w, w * .1); c.globalAlpha *= .5; box(C.vio, q.x - w * .58, q.y - w * .02, w * 1.16, w * .1); c.globalAlpha = 1; c.save(); c.translate(q.x, q.y + jog); c.transform(1, lean * .35, -lean, 1, 0, 0);
      if (g.boost > 0) for (const s of [-.27, .27]) { const l = w * (.3 + Math.random() * .25); poly(C.vio, [[s * w - w * .09, -w * .1], [s * w + w * .09, -w * .1], [s * w, l]]); poly(C.pale, [[s * w - w * .04, -w * .1], [s * w + w * .04, -w * .1], [s * w, l * .55]]); }
      stamp(c, HERS, 0, 0, w, h); if (g.keys.down) for (const s of [-.33, .33]) { c.globalAlpha = .6; disc(C.pink, s * w, -h * .36, w * .12); c.globalAlpha = 1; } c.restore();
      if (g.smoke > 0) for (let i = 0; i < 5; i++) { const t = (g.time * 1.4 + i * .2) % 1; c.globalAlpha = (1 - t) * .5; disc("#8b7396", q.x + Math.sin(i * 3 + g.time) * 7, q.y - h * .8 - t * 26, 3 + t * 7); } c.globalAlpha = 1;
    },
    keep: (g, old) => ({ miles: Math.max(old.miles ?? 0, g.z / MILE) }), best: b => `Best: ${(b.miles ?? 0).toFixed(1)} miles, ${Math.floor(b.score).toLocaleString("en-US")} points.`,
    total: g => `You drove ${(g.z / MILE).toFixed(1)} miles with ${g.close} close passes. Score: ${Math.floor(g.score).toLocaleString("en-US")} points.`,
    over: g => g.z > LEG * 5 ? "all the way around... she's never gone that far." : g.z > LEG * 2 ? "that was a really long drive. i liked it." : g.z > LEG ? "you drive kinda gentle. she likes you." : "it's just a scratch. i'll fix her up."
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) A.games.race.motor?.hush(); });
})();
