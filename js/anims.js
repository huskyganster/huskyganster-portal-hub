// v3.3.0  Pixel scenes on 96x60 canvases, and the doors that open onto them: wooden, roll-up, stairs and a half-built one.
(() => {
  const HG = globalThis.HG;
  const W = 96, H = 60;
  const C = { mid: "#120a24", dark: "#24123f", pur: "#4a2480", vio: "#7a44bd", wine: "#5c1228", red: "#a3224a", rose: "#d9a191", pale: "#f3cfc2" };
  const box = (c, col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const map = (c, rows, pal, x, y, s) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) box(c, pal[ch], x + i * s, y + j * s, s, s); }));
  const heart = (c, col, cx, cy, s) => map(c, HG.HEART, { X: col }, Math.round(cx - 3.5 * s), Math.round(cy - 3 * s), s);
  const disc = (c, col, cx, cy, r) => { for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); box(c, col, cx - w, cy + y, w * 2 + 1, 1); } };
  // A filled shape in whole pixels, so slanted edges stay blocky.
  function poly(c, col, pts, x = 0, y = 0) {
    c.fillStyle = col; const ys = pts.map(p => p[1]);
    for (let j = Math.floor(Math.min(...ys)); j < Math.max(...ys); j++) {
      const hits = []; for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) { const [a, b] = pts[i], [e, f] = pts[k]; if ((b > j + .5) !== (f > j + .5)) hits.push(a + (j + .5 - b) / (f - b) * (e - a)); }
      hits.sort((a, b) => a - b); for (let i = 0; i + 1 < hits.length; i += 2) { const l = Math.round(hits[i]), r = Math.round(hits[i + 1]); if (r > l) c.fillRect(x + l, y + j, r - l, 1); }
    }
  }
  const half = [".kk.....", ".kpk....", ".kppk...", ".kppkkkk", ".kkkkkkk", "kkkkkkkw", "kkkwwkkw", "kkwwwwkw", "kkwEEwkw", "kkwEEwkw", "kkwwwwww", "kwwwwwww", ".wwwwwnn", ".wwwwwwn", "..wwwwwm", "...wwwww"];
  const husky = half.map(r => r + [...r].reverse().join(""));

  const ANIMS = {
    beat: { draw(c, t) {
      box(c, C.dark, 0, 0, W, H); const p = t % 1, k = p < .12 || (p > .24 && p < .34);
      for (let x = 0; x < W; x += 2) { const q = ((x / W * 2 - t) % 1 + 1) % 1, y = q < .06 ? -9 : q < .12 ? 11 : q < .18 ? -4 : 0; box(c, C.pur, x, 30 + y, 2, 2); }
      heart(c, C.mid, 49, 31, 6); heart(c, k ? C.red : C.wine, 48, 30, k ? 7 : 6); heart(c, k ? C.rose : C.red, 48, 30, k ? 4 : 3);
    } },
    husky: { draw(c, t) {
      box(c, C.mid, 0, 0, W, H); disc(c, C.rose, 74, 15, 9); disc(c, C.mid, 70, 13, 8);
      for (let i = 0; i < 14; i++) if ((i * 7 + Math.floor(t * 2)) % 5) box(c, C.vio, i * 37 % W, i * 23 % 40);
      const q = t % 5, howl = q > 3, blink = q > 1.4 && q < 1.55, bob = howl ? -3 : Math.round(Math.sin(t * 2.4));
      box(c, C.wine, 0, 52, W, 8); box(c, C.dark, 28, 44 + bob, 32, 16 - bob); box(c, C.pale, 37, 46 + bob, 14, 14 - bob);
      map(c, husky, { k: "#3a2360", p: C.red, w: C.pale, E: blink || howl ? "#3a2360" : C.vio, n: C.mid, m: howl ? C.wine : C.rose }, 20, 4 + bob, 3);
      if (!blink && !howl) { box(c, C.mid, 31, 30 + bob, 2, 3); box(c, C.mid, 56, 30 + bob, 2, 3); }
      if (howl) for (let i = 0; i < 3; i++) { const a = (q - 3) * 14 - i * 8; if (a > 0) { box(c, C.rose, 68 + a, 40 - a * .7, 2, 6); box(c, C.rose, 66 + a, 45 - a * .7, 3, 2); } }
    } },
    drive: { draw(c, t) {
      [C.mid, C.dark, "#3a1650", C.wine].forEach((col, i) => box(c, col, 0, i * 8, W, 8)); for (let y = 13; y < 32; y++) if (y < 20 || (y - 20) % 4 > (y - 20) / 7) { const w = Math.floor(Math.sqrt(169 - (y - 26) ** 2)); box(c, C.rose, 48 - w, y, w * 2 + 1, 1); }
      for (let x = 0; x < W; x += 3) { const h = 4 + Math.abs(Math.sin(x * .17) * 9 + Math.sin(x * .41) * 4); if (Math.abs(x - 48) > 10) box(c, C.dark, x, 32 - h, 3, h); }
      box(c, C.mid, 0, 32, W, 28); for (let i = 0; i < 7; i++) { const z = (i + t * 1.6 % 1) / 7; box(c, C.pur, 0, 32 + z * z * 28, W, 1); }
      for (let y = 32; y < H; y++) { const z = (y - 32) / 28; box(c, "#1c0f35", 48 - 5 - z * 34, y, 10 + z * 68, 1); box(c, C.vio, 48 - 5 - z * 34, y); box(c, C.vio, 53 + z * 34, y); if (((1 / (z + .16)) * 1.8 + t * 3) % 1 < .5) box(c, C.rose, 48 - z * 1.5, y, 1 + z * 3, 1); }
      const s = Math.round(Math.sin(t * 1.3) * 3); box(c, C.mid, 35 + s, 55, 26, 4); box(c, C.wine, 34 + s, 46, 28, 10); box(c, C.dark, 38 + s, 41, 20, 6); box(c, C.red, 35 + s, 49, 7, 3); box(c, C.red, 54 + s, 49, 7, 3); box(c, C.pale, 36 + s, 50, 3); box(c, C.pale, 57 + s, 50, 3);
    } },
    vinyl: { draw(c, t) {
      box(c, C.wine, 0, 0, W, H); box(c, C.dark, 12, 4, 72, 52); disc(c, C.mid, 42, 30, 23); [20, 16, 12].forEach(r => { for (let a = 0; a < 90; a++) { const g = a / 90 * 6.283 + t * 1.4; box(c, a % 45 < 7 ? C.vio : "#1f1238", 42 + Math.cos(g) * r, 30 + Math.sin(g) * r); } });
      disc(c, C.rose, 42, 30, 8); const g = t * 1.4; heart(c, C.wine, 42 + Math.cos(g) * 2, 30 + Math.sin(g) * 2, 1); box(c, C.mid, 42, 30);
      box(c, C.rose, 74, 9, 5, 5); for (let i = 0; i < 26; i++) box(c, C.pale, 76 - i * .55 + Math.sin(t) * .6, 13 + i, 2, 1); box(c, C.red, 60, 37, 5, 4);
      for (let i = 0; i < 5; i++) { const h = 2 + Math.abs(Math.sin(t * 3 + i * 1.3)) * 8; box(c, C.rose, 69 + i * 3, 53 - h, 2, h); }
    } },
    rain: { draw(c, t) {
      box(c, C.dark, 0, 0, W, H); for (let i = 0; i < 12; i++) { const h = 14 + i * 29 % 26; box(c, C.mid, i * 8, H - h, 8, h); for (let y = H - h + 3; y < H; y += 5) if ((i * 5 + y + Math.floor(t * .5 + i)) % 4 < 1.5) box(c, i % 3 ? C.rose : C.red, i * 8 + 2 + y % 3, y, 2, 2); }
      for (let i = 0; i < 34; i++) { const y = (i * 17.3 + t * (28 + i % 5 * 9)) % 70 - 6; box(c, i % 4 ? C.vio : C.pale, i * 41 % W, y, 1, 3 + i % 3); }
      box(c, C.wine, 0, 0, W, 3); box(c, C.wine, 0, H - 4, W, 4); box(c, C.wine, 0, 0, 3, H); box(c, C.wine, W - 3, 0, 3, H); box(c, C.wine, 47, 0, 3, H); box(c, C.wine, 0, 28, W, 2);
    } },
    blocks: { draw(c, t) {
      box(c, C.dark, 0, 0, W, H); disc(c, C.vio, 78, 12, 7); for (let i = 0; i < 3; i++) { const x = (i * 41 + t * 3) % 120 - 20; box(c, "#3a2360", x, 8 + i * 7, 18, 3); box(c, "#3a2360", x + 4, 6 + i * 7, 9, 2); }
      const off = t * 14, top = k => [44, 38, 42, 34, 40][((k % 5) + 5) % 5];
      for (let k = Math.floor(off / 24) - 1; k < off / 24 + 5; k++) { const x = k * 24 - off, y = top(k); box(c, k % 2 ? C.wine : C.pur, x, y, 17, 60 - y); box(c, k % 2 ? C.red : C.vio, x, y, 17, 3); for (let s = 2; s < 15; s += 5) box(c, C.rose, x + s, y - 1, 3, 1); }
      const px = 30, u = (off + px) / 24, k = Math.floor(u), f = u - k, a = top(k), b2 = top(k + 1), air = Math.max(0, (f - .45) / .55), y = (f < .45 ? a : a + (b2 - a) * air) - Math.sin(air * Math.PI) * 12 - 15, sw = air > 0 ? 2 : Math.floor(t * 8) % 2;
      box(c, C.pale, px + 2, y, 5, 4); box(c, C.mid, px + 3, y + 1); box(c, C.mid, px + 5, y + 1); box(c, C.red, px + 1, y + 4, 7, 5); box(c, C.pale, px - 1, y + 4 - (air > 0 ? 3 : 0), 2, 5); box(c, C.pale, px + 8, y + 4 - (air > 0 ? 3 : 0), 2, 5); box(c, C.rose, px + 1, y + 9, 3, 5 - sw); box(c, C.rose, px + 5, y + 9, 3, 3 + sw);
    } },
    chat: { draw(c, t) {
      box(c, C.mid, 0, 0, W, H); for (let i = 0; i < 20; i++) if ((i * 7 + Math.floor(t * 1.5)) % 4) box(c, C.pur, i * 37 % W, i * 23 % H);
      [[8, 7, 40, C.pur], [44, 24, 44, C.wine], [12, 41, 36, C.pur]].forEach(([x, y, w, col], i) => { const q = (t * .5 + 3 - i * .55) % 3.2; if (q > 2.6) return; const up = q < .15 ? 3 : 0; box(c, col, x + 1, y + up, w - 2, 13); box(c, col, x, y + 1 + up, w, 11); box(c, col, i === 1 ? x + w - 7 : x + 4, y + 13 + up, 3, 2);
        if (q < .8) for (let d = 0; d < 3; d++) box(c, C.pale, x + w / 2 - 7 + d * 5, y + 5 + up - (Math.floor(t * 6) % 3 === d ? 2 : 0), 3, 3); else if (i === 1) heart(c, C.rose, x + w / 2, y + 6 + up, 1.0001); else { box(c, C.rose, x + 5, y + 4 + up, w - 16, 2); box(c, C.rose, x + 5, y + 8 + up, w - 24, 2); } });
    } },
    den: { draw(c, t) {
      box(c, "#2a1750", 0, 0, W, 44); for (let y = 0; y < 44; y += 6) for (let x = (y / 6 % 2) * 6; x < W; x += 12) box(c, C.dark, x, y, 1, 5); for (let y = 5; y < 44; y += 6) box(c, C.dark, 0, y, W, 1);
      box(c, C.wine, 0, 44, W, 16); for (let x = 0; x < W; x += 12) box(c, "#3d0b1c", x, 44, 1, 16); box(c, C.pur, 24, 50, 48, 7); box(c, C.vio, 26, 51, 44, 1); box(c, C.vio, 26, 55, 44, 1);
      const p = t % 1.2 < .15; c.globalAlpha = .16; disc(c, C.red, 48, 14, p ? 15 : 13); disc(c, C.red, 48, 14, 10); c.globalAlpha = 1; heart(c, C.rose, 48, 14, 3); heart(c, p ? "#c23a63" : C.red, 48, 14, 2);
      box(c, "#3b2a4d", 4, 34, 28, 3); box(c, "#3b2a4d", 6, 37, 2, 11); box(c, "#3b2a4d", 28, 37, 2, 11); box(c, C.wine, 7, 29, 22, 5); for (let r = 0; r < 3; r++) box(c, C.mid, 9 + r, 28 - r, 14 - r * 2, 1); box(c, Math.floor(t * 4) % 2 ? C.vio : C.rose, 13, 27, 2, 1); box(c, C.rose, 25, 25, 1, 5); box(c, C.rose, 20, 25, 5, 1);
      box(c, "#3b2a4d", 64, 37, 28, 3); box(c, "#3b2a4d", 66, 40, 2, 9); box(c, "#3b2a4d", 88, 40, 2, 9); box(c, C.mid, 66, 18, 24, 16); box(c, C.pur, 67, 19, 22, 14); box(c, C.mid, 76, 34, 4, 3);
      for (let i = 0; i < 5; i++) box(c, i % 2 ? C.rose : C.red, 68 + i * 4, 32 - (3 + Math.abs(Math.sin(t * 1.7 + i)) * 7), 3, 3 + Math.abs(Math.sin(t * 1.7 + i)) * 7);
      const b = Math.round(Math.sin(t * 2)); box(c, "#3a2360", 42, 50 + b, 12, 7 - b); box(c, C.pale, 45, 51 + b, 6, 6 - b); map(c, husky, { k: "#3a2360", p: C.red, w: C.pale, E: t % 4 < .15 ? "#3a2360" : C.mid, n: C.mid, m: C.rose }, 40, 37 + b, 1);
    } },
    snow: { draw(c, t) {
      box(c, "#1a0f38", 0, 0, W, H); disc(c, C.pale, 70, 13, 7); for (let i = 0; i < 16; i++) { const h = 12 + i * 29 % 24; box(c, C.dark, i * 6, H - h, 6, h); box(c, "#e6d8f5", i * 6, H - h, 6, 1); if (i % 2) box(c, C.rose, i * 6 + 2, H - h + 4, 2, 2); }
      for (let i = 0; i < 30; i++) box(c, i % 3 ? "#cdb8ee" : C.pale, (i * 41 + Math.sin(t + i) * 3 + W) % W, (i * 17.3 + t * (7 + i % 4 * 3)) % H, 1, 1);
    } },
    garage: { draw(c, t) { // her car from the front, lights coming up
      box(c, "#1c1033", 0, 0, W, H); for (let x = 0; x < W; x += 12) box(c, C.dark, x, 0, 1, 40); box(c, C.mid, 0, 42, W, 18); box(c, Math.floor(t * 6) % 23 ? C.vio : C.pur, 14, 5, 68, 2); c.globalAlpha = .2; box(c, C.vio, 10, 7, 76, 5); c.globalAlpha = 1;
      poly(c, C.wine, [[30, 24], [36, 12], [60, 12], [66, 24]]); poly(c, C.mid, [[34, 23], [38, 14], [58, 14], [62, 23]]); box(c, C.wine, 22, 23, 52, 20); box(c, C.red, 22, 23, 52, 2); box(c, C.mid, 24, 39, 48, 5); box(c, C.mid, 25, 44, 9, 6); box(c, C.mid, 62, 44, 9, 6); box(c, C.mid, 38, 30, 20, 6);
      const on = .6 + Math.sin(t * 2) * .4; for (const x of [25, 60]) { box(c, C.pale, x, 29, 11, 6); c.globalAlpha = .25 * on; disc(c, C.pale, x + 5, 32, 10); c.globalAlpha = 1; } c.globalAlpha = .5; box(c, C.vio, 20, 50, 56, 3); c.globalAlpha = 1;
    } },
    code: { draw(c, t) { // two screens, a blinking cursor and nothing typed yet
      box(c, "#170c2c", 0, 0, W, H); for (let i = 0; i < 16; i++) { const x = i * 6 + 1, y = (i * 23 + t * (9 + i % 5 * 4)) % 80 - 12; for (let k = 0; k < 4; k++) { c.globalAlpha = .5 - k * .11; box(c, i % 3 ? C.pur : C.wine, x, y - k * 5, 3, 3); } } c.globalAlpha = 1;
      box(c, "#3b2a4d", 0, 50, W, 10); box(c, "#4a3560", 0, 50, W, 1);
      for (const [x, w] of [[8, 42], [56, 32]]) { box(c, "#3b2a4d", x, 14, w, 30); box(c, C.mid, x + 2, 16, w - 4, 25); box(c, "#3b2a4d", x + w / 2 - 3, 44, 6, 4); box(c, "#3b2a4d", x + w / 2 - 8, 48, 16, 2); }
      box(c, C.rose, 13, 20, 2, 1); box(c, C.rose, 14, 21); box(c, C.rose, 13, 22, 2, 1); if (Math.floor(t * 1.6) % 2) box(c, C.pale, 18, 20, 3, 4); heart(c, C.wine, 72, 28, 2);
      box(c, C.dark, 14, 52, 34, 5); for (let i = 0; i < 10; i++) box(c, i === Math.floor(t * 3) % 10 ? C.rose : C.pur, 16 + i * 3, 54, 2, 1);
    } },
    gate: { draw(c, t) {
      box(c, C.wine, 0, 0, W, H); box(c, C.mid, 0, 48, W, 12); for (let x = 0; x < W; x += 6) box(c, C.dark, x, 48, 5, 2);
      box(c, "#8d5450", 32, 2, 32, 50); for (let y = 2; y < 52; y += 6) for (const x of [32, 58]) { box(c, C.rose, x, y, 5, 5); } for (let x = 38; x < 58; x += 6) { box(c, C.rose, x, 2, 5, 5); box(c, C.rose, x, 46, 5, 5); }
      for (let y = 8; y < 46; y += 2) for (let x = 38; x < 58; x += 2) { const s = Math.sin(x * .35 + t * 2 + Math.sin(y * .22 - t) * 2) + Math.sin(y * .3 - t * 1.6); box(c, s > 1 ? C.rose : s > .2 ? C.vio : s > -.8 ? C.pur : C.dark, x, y, 2, 2); }
      for (let i = 0; i < 16; i++) { const p = (t * .5 + i * .137) % 1, a = i * 2.4, r = (1 - p) * 40; box(c, i % 2 ? C.pale : C.vio, 48 + Math.cos(a) * r, 27 + Math.sin(a) * r * .6, 2, 2); }
    } }
  };

  /* ---- doors: 64x92, stone arch, two wooden leaves, torches ---- */
  const DW = 64, DH = 92, rnd = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return v - Math.floor(v); };
  const reach = (y, r) => y < 30 ? (30 - y > r ? -1 : Math.floor(Math.sqrt(r * r - (30 - y) ** 2))) : r; // half-width of the arch at row y
  function sheet(w, h, draw) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")); return cv; }
  function door(wood, icon, kind) {
    const stone = sheet(DW, DH, c => { for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
      const d = Math.abs(x - 31.5), out = reach(y, 23), inn = reach(y, 16); if (d > out || (inn >= 0 && d < inn)) continue;
      const a = y < 30 ? Math.floor((Math.atan2(30 - y, x - 31.5) / Math.PI) * 9) : Math.floor(y / 8) + (x < 32 ? 20 : 40), edge = y >= 30 ? y % 8 === 7 : Math.hypot(x - 31.5, 30 - y) > 22 || (Math.atan2(30 - y, x - 31.5) / Math.PI * 9 % 1) < .12;
      const k = rnd(a, 3) * .5 + rnd(x, y) * .22; c.fillStyle = edge ? "#6b3a40" : k > .5 ? "#e0ab9b" : k > .28 ? "#cb9084" : "#b0736d"; c.fillRect(x, y, 1, 1);
    } });
    if (kind === "stairs" || kind === "works") return { kind, stone };
    if (kind === "roll") return { kind, stone, scene: sheet(W, H, () => {}), leaves: sheet(32, 78, c => { for (let y = 0; y < 78; y++) { const s = y % 6; box(c, s === 0 ? "#2b1c3d" : s === 1 ? "#8b7396" : s < 4 ? "#6a5478" : "#54406a", 0, y, 32, 1); } map(c, icon, { X: C.mid, o: C.mid }, 7, 27, 2); map(c, icon, { X: C.rose, o: C.red }, 6, 26, 2); for (let x = -8; x < 32; x += 8) for (let j = 0; j < 5; j++) box(c, C.rose, x + j, 70 + j, 4, 1); box(c, C.mid, 0, 69, 32, 1); box(c, C.mid, 0, 75, 32, 3); box(c, C.rose, 12, 76, 8, 1); }) };
    const leaves = sheet(32, 78, c => { for (let y = 0; y < 78; y++) for (let x = 0; x < 32; x++) {
      if (Math.abs(x - 15.5) > reach(y + 14, 16)) continue;
      const seam = x % 5 === 0 || x === 15 || x === 16, band = [22, 23, 24, 62, 63, 64].includes(y);
      c.fillStyle = band ? (y % 20 === 2 ? "#a87a86" : "#3b2a4d") : seam ? C.mid : rnd(x / 5 | 0, y / 9 | 0) > .5 ? wood[0] : wood[1]; c.fillRect(x, y, 1, 1);
    }
      map(c, icon, { X: C.mid, o: C.mid }, 7, 33, 2); map(c, icon, { X: C.rose, o: C.pale }, 6, 32, 2);
      box(c, C.rose, 12, 56, 2, 4); box(c, C.rose, 18, 56, 2, 4); });
    return { stone, leaves, scene: sheet(W, H, () => {}) };
  }
  function flame(c, x, y, t) {
    c.globalAlpha = .1; for (const r of [13, 9, 6]) disc(c, C.red, x, y - 2, r + Math.round(Math.sin(t * 9 + x) * .8)); c.globalAlpha = 1;
    box(c, "#6b3a40", x - 1, y + 3, 3, 9); box(c, C.rose, x - 2, y + 2, 5, 2);
    const h = 5 + Math.round(Math.sin(t * 11 + x) + Math.sin(t * 17 + x * 2)); box(c, C.red, x - 2, y + 2 - h, 5, h); box(c, C.rose, x - 1, y + 3 - h * .8, 3, h * .8 - 1); box(c, C.pale, x, y - 1, 1, 3); box(c, C.red, x + Math.round(Math.sin(t * 6)), y - h - 1, 1, 3);
  }
  // A stone staircase climbing into the light, with a sign that glows brighter when you point at it.
  function drawStairs(c, t, open) {
    for (let y = 14; y < DH; y++) { const w = reach(y, 16); if (w > 0) box(c, y < 46 ? "#3a1a5e" : C.dark, 32 - w, y, w * 2, 1); }
    c.globalAlpha = .25 + open * .5; for (const r of [15, 11, 7]) { c.save(); c.beginPath(); c.rect(16, 14, 32, 50); c.clip(); disc(c, r === 7 ? C.pale : C.rose, 32, 32, r); c.restore(); } c.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const y = 84 - i * 5, w = 32 - i * 1.6, k = i / 9; box(c, ["#6b3a40", "#7a4548", "#8d5450"][Math.min(2, Math.floor(k * 3))], 32 - w / 2, y, w, 8); box(c, i > 5 ? C.pale : C.rose, 32 - w / 2, y, w, 1); box(c, C.mid, 32 - w / 2, y + 5, w, 1); }
    const up = Math.floor(t * 3) % 3; for (let i = 0; i < 3; i++) { c.globalAlpha = i === up ? 1 : .35; box(c, C.pale, 31, 60 - i * 8, 2, 1); box(c, C.pale, 30, 61 - i * 8, 4, 1); box(c, C.pale, 29, 62 - i * 8, 2, 1); box(c, C.pale, 33, 62 - i * 8, 2, 1); } c.globalAlpha = 1;
  }
  // Still being built: loose planks with a gap to peek through, and caution tape. It only ever gives a little.
  function drawWorks(c, t, open, shake, stone) {
    const clip = () => { c.beginPath(); for (let y = 14; y < DH; y++) { const w = reach(y, 16); if (w > 0) c.rect(32 - w, y, w * 2, 1); } c.clip(); }, sh = shake < .7 ? Math.round(Math.sin(shake * 46) * (1 - shake / .7) * 2) : 0;
    c.save(); clip(); box(c, "#0c0518", 16, 14, 32, 78); c.globalAlpha = .28 + Math.sin(t * 1.1) * .08 + open * .5; for (const r of [15, 11, 7]) disc(c, r === 7 ? C.rose : C.vio, 33, 50, r); c.globalAlpha = 1; // a light behind it
    const give = Math.round(open * 5); // pointing at it nudges the planks apart
    for (const [x, top, d] of [[17, 31, -1], [24, 18, -1], [36, 21, 1], [43, 34, 1]]) { const a = x + sh + d * Math.min(give, 2); box(c, C.mid, a - 1, top, 8, DH - top); box(c, "#7a4548", a, top, 6, DH - top); box(c, "#8d5450", a, top, 2, DH - top); box(c, "#a86a62", a, top, 6, 1); box(c, C.mid, a + 3, top + 14, 1, 9); box(c, C.pale, a + 2, top + 5, 2, 2); box(c, C.pale, a + 2, DH - 9, 2, 2); }
    box(c, "#3b2a4d", 16 + sh, 43, 32, 4); box(c, "#a87a86", 16 + sh, 43, 32, 1); box(c, "#3b2a4d", 16 + sh, 78, 23, 4); box(c, "#a87a86", 16 + sh, 78, 23, 1); c.restore(); // the lower band is still short
    c.drawImage(stone, 0, 0);
    for (const [y0, y1] of [[38, 55], [74, 61]]) for (let x = 8; x < 56; x++) { const k = (x - 8) / 47, y = Math.round(y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 3); box(c, C.mid, x, y + 5, 1, 1); box(c, Math.floor((x + y) / 4) % 2 ? C.red : C.pale, x, y, 1, 5); }
  }
  function drawDoor(v, t) {
    const { c, art, open } = v; c.clearRect(0, 0, DW, DH);
    if (art.kind === "stairs") { flame(c, 4, 42, t); flame(c, DW - 5, 42, t + 3); drawStairs(c, t, open); c.drawImage(art.stone, 0, 0); return; }
    flame(c, 3 + 1, 42, t); flame(c, DW - 5, 42, t + 3);
    if (art.kind === "works") { drawWorks(c, t, open, v.shook == null || HG.calm ? 9 : t - v.shook, art.stone); return; }
    if (open > .01) {
      ANIMS[v.id].draw(art.scene.getContext("2d"), t);
      for (let y = 14; y < DH; y++) { const w = reach(y, 16); if (w > 0) c.drawImage(art.scene, 48 - w, (y - 14) / 78 * 59, w * 2, 1, 32 - w, y, w * 2, 1); }
    }
    if (art.kind === "roll") { const h = Math.round(78 * (1 - open * .86)); c.save(); c.beginPath(); for (let y = 14; y < DH; y++) { const r = reach(y, 16); if (r > 0) c.rect(32 - r, y, r * 2, 1); } c.clip(); if (h) c.drawImage(art.leaves, 0, 78 - h, 32, h, 16, 14, 32, h); c.restore(); c.drawImage(art.stone, 0, 0); return; }
    const w = 16 * (1 - open * .82); c.drawImage(art.leaves, 0, 0, 16, 78, 16, 14, w, 78); c.drawImage(art.leaves, 16, 0, 16, 78, 48 - w, 14, w, 78);
    c.drawImage(art.stone, 0, 0);
  }

  const live = new Map();
  let time = 1.8, last = 0;
  const watch = new IntersectionObserver(es => es.forEach(e => { live.get(e.target).on = e.isIntersecting; }));
  const paint = v => v.art ? drawDoor(v, time) : ANIMS[v.id].draw(v.c, time);
  function mount(cv, id, wood, icon, kind) {
    cv.width = wood ? DW : W; cv.height = wood ? DH : H;
    const v = { c: cv.getContext("2d"), id, on: true, open: 0, goal: 0, art: wood && door(wood, icon, kind) }; v.c.imageSmoothingEnabled = false;
    live.set(cv, v); watch.observe(cv); paint(v);
  }
  // Swings a door towards 0 (shut) or 1 (open).
  function swing(cv, goal, from) { const v = live.get(cv); v.goal = goal; if (from != null) v.open = from; if (HG.calm) { v.open = goal; paint(v); } }
  function rattle(cv) { live.get(cv).shook = time; }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, .1); time += dt * HG.speed; last = now;
    for (const v of live.values()) if (v.on) { v.open += (v.goal - v.open) * Math.min(1, dt * 7); paint(v); }
    requestAnimationFrame(tick);
  }
  if (!HG.calm) requestAnimationFrame(tick);
  function bricks() {
    return sheet(48, 32, c => { for (let y = 0; y < 32; y++) for (let x = 0; x < 48; x++) {
      const row = y >> 3, bx = (x + (row % 2) * 8) % 48, id = bx >> 4, mortar = y % 8 === 7 || bx % 16 === 15;
      c.fillStyle = mortar ? "#150b29" : ["#24143f", "#291747", "#2f1a4d", "#331a45"][Math.floor(rnd(id, row) * 4)]; c.fillRect(x, y, 1, 1);
      if (!mortar && (y % 8 === 0 || rnd(x, y) > .93)) { c.fillStyle = "rgba(217,161,145,.09)"; c.fillRect(x, y, 1, 1); }
    } }).toDataURL();
  }
  HG.anims = { box, mount, swing, rattle, bricks, pixel: map, poly, disc };
})();
