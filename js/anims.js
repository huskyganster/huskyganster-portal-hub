// Six looping pixel animations, drawn by code on 96x60 canvases.
(() => {
  const HG = globalThis.HG;
  const W = 96, H = 60;
  const C = { mid: "#120a24", dark: "#24123f", pur: "#4a2480", vio: "#7a44bd", wine: "#5c1228", red: "#a3224a", rose: "#d9a191", pale: "#f3cfc2" };
  const box = (c, col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const map = (c, rows, pal, x, y, s) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) box(c, pal[ch], x + i * s, y + j * s, s, s); }));
  const heart = (c, col, cx, cy, s) => map(c, HG.HEART, { X: col }, Math.round(cx - 3.5 * s), Math.round(cy - 3 * s), s);
  const disc = (c, col, cx, cy, r) => { for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); box(c, col, cx - w, cy + y, w * 2 + 1, 1); } };
  const half = [".kk.....", ".kpk....", ".kppk...", ".kppkkkk", ".kkkkkkk", "kkkkkkkw", "kkkwwkkw", "kkwwwwkw", "kkwEEwkw", "kkwEEwkw", "kkwwwwww", "kwwwwwww", ".wwwwwnn", ".wwwwwwn", "..wwwwwm", "...wwwww"];
  const husky = half.map(r => r + [...r].reverse().join(""));

  const ANIMS = {
    beat: { name: "Heartbeat", draw(c, t) {
      box(c, C.dark, 0, 0, W, H); const p = t % 1, k = p < .12 || (p > .24 && p < .34);
      for (let x = 0; x < W; x += 2) { const q = ((x / W * 2 - t) % 1 + 1) % 1, y = q < .06 ? -9 : q < .12 ? 11 : q < .18 ? -4 : 0; box(c, C.pur, x, 30 + y, 2, 2); }
      heart(c, C.mid, 49, 31, 6); heart(c, k ? C.red : C.wine, 48, 30, k ? 7 : 6); heart(c, k ? C.rose : C.red, 48, 30, k ? 4 : 3);
    } },
    husky: { name: "Husky howl", draw(c, t) {
      box(c, C.mid, 0, 0, W, H); disc(c, C.rose, 74, 15, 9); disc(c, C.mid, 70, 13, 8);
      for (let i = 0; i < 14; i++) if ((i * 7 + Math.floor(t * 2)) % 5) box(c, C.vio, i * 37 % W, i * 23 % 40);
      const q = t % 5, howl = q > 3, blink = q > 1.4 && q < 1.55, bob = howl ? -3 : Math.round(Math.sin(t * 2.4));
      box(c, C.wine, 0, 52, W, 8); box(c, C.dark, 28, 44 + bob, 32, 16 - bob); box(c, C.pale, 37, 46 + bob, 14, 14 - bob);
      map(c, husky, { k: "#3a2360", p: C.red, w: C.pale, E: blink || howl ? "#3a2360" : C.vio, n: C.mid, m: howl ? C.wine : C.rose }, 20, 4 + bob, 3);
      if (!blink && !howl) { box(c, C.mid, 31, 30 + bob, 2, 3); box(c, C.mid, 56, 30 + bob, 2, 3); }
      if (howl) for (let i = 0; i < 3; i++) { const a = (q - 3) * 14 - i * 8; if (a > 0) { box(c, C.rose, 68 + a, 40 - a * .7, 2, 6); box(c, C.rose, 66 + a, 45 - a * .7, 3, 2); } }
    } },
    drive: { name: "Night drive", draw(c, t) {
      [C.mid, C.dark, "#3a1650", C.wine].forEach((col, i) => box(c, col, 0, i * 8, W, 8)); for (let y = 13; y < 32; y++) if (y < 20 || (y - 20) % 4 > (y - 20) / 7) { const w = Math.floor(Math.sqrt(169 - (y - 26) ** 2)); box(c, C.rose, 48 - w, y, w * 2 + 1, 1); }
      for (let x = 0; x < W; x += 3) { const h = 4 + Math.abs(Math.sin(x * .17) * 9 + Math.sin(x * .41) * 4); if (Math.abs(x - 48) > 10) box(c, C.dark, x, 32 - h, 3, h); }
      box(c, C.mid, 0, 32, W, 28); for (let i = 0; i < 7; i++) { const z = (i + t * 1.6 % 1) / 7; box(c, C.pur, 0, 32 + z * z * 28, W, 1); }
      for (let y = 32; y < H; y++) { const z = (y - 32) / 28; box(c, "#1c0f35", 48 - 5 - z * 34, y, 10 + z * 68, 1); box(c, C.vio, 48 - 5 - z * 34, y); box(c, C.vio, 53 + z * 34, y); if (((1 / (z + .16)) * 1.8 + t * 3) % 1 < .5) box(c, C.rose, 48 - z * 1.5, y, 1 + z * 3, 1); }
      const s = Math.round(Math.sin(t * 1.3) * 3); box(c, C.mid, 35 + s, 55, 26, 4); box(c, C.wine, 34 + s, 46, 28, 10); box(c, C.dark, 38 + s, 41, 20, 6); box(c, C.red, 35 + s, 49, 7, 3); box(c, C.red, 54 + s, 49, 7, 3); box(c, C.pale, 36 + s, 50, 3); box(c, C.pale, 57 + s, 50, 3);
    } },
    vinyl: { name: "Slowed vinyl", draw(c, t) {
      box(c, C.wine, 0, 0, W, H); box(c, C.dark, 12, 4, 72, 52); disc(c, C.mid, 42, 30, 23); [20, 16, 12].forEach(r => { for (let a = 0; a < 90; a++) { const g = a / 90 * 6.283 + t * 1.4; box(c, a % 45 < 7 ? C.vio : "#1f1238", 42 + Math.cos(g) * r, 30 + Math.sin(g) * r); } });
      disc(c, C.rose, 42, 30, 8); const g = t * 1.4; heart(c, C.wine, 42 + Math.cos(g) * 2, 30 + Math.sin(g) * 2, 1); box(c, C.mid, 42, 30);
      box(c, C.rose, 74, 9, 5, 5); for (let i = 0; i < 26; i++) box(c, C.pale, 76 - i * .55 + Math.sin(t) * .6, 13 + i, 2, 1); box(c, C.red, 60, 37, 5, 4);
      for (let i = 0; i < 5; i++) { const h = 2 + Math.abs(Math.sin(t * 3 + i * 1.3)) * 8; box(c, C.rose, 69 + i * 3, 53 - h, 2, h); }
    } },
    rain: { name: "Rain window", draw(c, t) {
      box(c, C.dark, 0, 0, W, H); for (let i = 0; i < 12; i++) { const h = 14 + i * 29 % 26; box(c, C.mid, i * 8, H - h, 8, h); for (let y = H - h + 3; y < H; y += 5) if ((i * 5 + y + Math.floor(t * .5 + i)) % 4 < 1.5) box(c, i % 3 ? C.rose : C.red, i * 8 + 2 + y % 3, y, 2, 2); }
      for (let i = 0; i < 34; i++) { const y = (i * 17.3 + t * (28 + i % 5 * 9)) % 70 - 6; box(c, i % 4 ? C.vio : C.pale, i * 41 % W, y, 1, 3 + i % 3); }
      box(c, C.wine, 0, 0, W, 3); box(c, C.wine, 0, H - 4, W, 4); box(c, C.wine, 0, 0, 3, H); box(c, C.wine, W - 3, 0, 3, H); box(c, C.wine, 47, 0, 3, H); box(c, C.wine, 0, 28, W, 2);
    } },
    gate: { name: "Tiny portal", draw(c, t) {
      box(c, C.wine, 0, 0, W, H); box(c, C.mid, 0, 48, W, 12); for (let x = 0; x < W; x += 6) box(c, C.dark, x, 48, 5, 2);
      box(c, "#8d5450", 32, 2, 32, 50); for (let y = 2; y < 52; y += 6) for (const x of [32, 58]) { box(c, C.rose, x, y, 5, 5); } for (let x = 38; x < 58; x += 6) { box(c, C.rose, x, 2, 5, 5); box(c, C.rose, x, 46, 5, 5); }
      for (let y = 8; y < 46; y += 2) for (let x = 38; x < 58; x += 2) { const s = Math.sin(x * .35 + t * 2 + Math.sin(y * .22 - t) * 2) + Math.sin(y * .3 - t * 1.6); box(c, s > 1 ? C.rose : s > .2 ? C.vio : s > -.8 ? C.pur : C.dark, x, y, 2, 2); }
      for (let i = 0; i < 16; i++) { const p = (t * .5 + i * .137) % 1, a = i * 2.4, r = (1 - p) * 40; box(c, i % 2 ? C.pale : C.vio, 48 + Math.cos(a) * r, 27 + Math.sin(a) * r * .6, 2, 2); }
    } }
  };
  const live = new Map();
  let time = 1.8, last = 0, saving = false;
  const watch = new IntersectionObserver(es => es.forEach(e => { live.get(e.target).on = e.isIntersecting; }));
  function mount(cv, id) {
    cv.width = W; cv.height = H; const c = cv.getContext("2d");
    live.set(cv, { c, id, on: true }); watch.observe(cv); ANIMS[id].draw(c, time);
  }
  function tick(now) {
    time += Math.min((now - last) / 1000, .05) * HG.speed; last = now;
    for (const v of live.values()) if (v.on) ANIMS[v.id].draw(v.c, time);
    requestAnimationFrame(tick);
  }
  if (!HG.calm) requestAnimationFrame(tick);

  const type = () => typeof MediaRecorder === "undefined" ? null : ["video/mp4;codecs=avc1.42E01F", "video/webm;codecs=vp9", "video/webm"].find(m => MediaRecorder.isTypeSupported(m));
  // Records five seconds of one animation at 960x600.
  async function record(id) {
    const mime = type(); if (!mime || saving) return false;
    saving = true;
    try {
      const small = document.createElement("canvas"), big = document.createElement("canvas"); small.width = W; small.height = H; big.width = W * 10; big.height = H * 10;
      const s = small.getContext("2d"), b = big.getContext("2d"); b.imageSmoothingEnabled = false;
      const paint = t => { ANIMS[id].draw(s, t); b.drawImage(small, 0, 0, big.width, big.height); }; paint(0);
      const parts = [], rec = new MediaRecorder(big.captureStream(30), { mimeType: mime, videoBitsPerSecond: 6e6 });
      rec.ondataavailable = e => e.data.size && parts.push(e.data);
      const done = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = no; }), start = performance.now(); rec.start();
      const timer = setInterval(() => { const t = (performance.now() - start) / 1000; if (t < 5) paint(t * HG.speed); else { clearInterval(timer); rec.stop(); } }, 33);
      await done; HG.save(new Blob(parts, { type: mime }), `huskyganster-${id}.${mime.includes("mp4") ? "mp4" : "webm"}`); return true;
    } finally { saving = false; }
  }
  HG.anims = { list: ANIMS, mount, record, canRecord: !!type(), pixel: map };
})();
