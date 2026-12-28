// v3.0.0  Full-screen pixel effects. The canvas only runs while something is on it.
(() => {
  const HG = globalThis.HG;
  const cv = document.getElementById("vfx"), c = cv.getContext("2d");
  const page = document.getElementById("page");
  const view = () => page.querySelector(".view:not([hidden])") ?? page;
  const COL = ["#d9a191", "#f3cfc2", "#a3224a", "#6a35a8", "#8a4fd0"];
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  let sy = scrollY, bits = [], shows = [], W = 0, H = 0, last = 0, on = false, dpr = 1;

  function fit() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  addEventListener("resize", fit); fit();
  function wake() { if (!on) { on = true; sy = scrollY; last = performance.now(); requestAnimationFrame(frame); } }
  function heart(x, y, s, col) { c.fillStyle = col; HG.HEART.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === "X") c.fillRect(x + (i - 3.5) * s, y + (j - 3) * s, s + .6, s + .6); })); }
  // Settings: full, less (fewer bits, no shake, flash or glitch) or off.
  const lvl = () => HG.settings.vfx, some = n => Math.ceil(n * (lvl() === "less" ? .35 : 1));
  function bit(o) { if (lvl() !== "off" && bits.length < 900) bits.push({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, s: 6, col: pick(COL), drag: 1, ...o, max: o.life ?? 1 }); }
  function show(d, draw, wild, keep) { if (lvl() === "off" || (wild && lvl() !== "full")) return; shows.push({ t: 0, d, draw, keep }); wake(); }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, .1) * HG.speed; last = now;
    if (HG.reverb) { c.globalCompositeOperation = "destination-out"; c.fillStyle = "rgba(0,0,0,.16)"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "source-over"; }
    else c.clearRect(0, 0, W, H);
    shows = shows.filter(s => (s.t += dt) < s.d); shows.forEach(s => { c.save(); s.draw(s.t / s.d, dt); c.restore(); });
    bits = bits.filter(p => (p.life -= dt) > 0 && p.y < H + 60 && (!p.pin || HG.portal.visible));
    const dy = scrollY - sy; sy = scrollY;
    for (const p of bits) {
      if (p.pin) p.y -= dy; // motes belong to the portal, so they scroll with it
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      c.globalAlpha = Math.min(1, p.life / p.max * 2);
      if (p.heart) heart(p.x, p.y, p.s / 3, p.col); else { c.fillStyle = p.col; c.fillRect(Math.round(p.x / 3) * 3, Math.round(p.y / 3) * 3, p.s, p.s); }
    }
    c.globalAlpha = 1;
    if (bits.length || shows.length) requestAnimationFrame(frame); else { on = false; c.clearRect(0, 0, W, H); }
  }
  // Moves the page itself. Skipped when the visitor asks for less motion.
  function move(frames, ms) {
    if (HG.calm || lvl() !== "full") return;
    const el = view(); el.style.transformOrigin = `50% ${innerHeight / 2 - el.getBoundingClientRect().top}px`;
    el.animate(frames, { duration: ms / HG.speed, easing: "linear" });
  }
  function burst(x, y, n, speed) { n = some(n); for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(.2, 1) * speed; bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * .25, g: 620, drag: .985, life: rnd(.6, 1.4), s: pick([6, 9, 12]) }); } wake(); }

  const FX = {
    hearts(x = W / 2, y = H / 2, n = 26) { for (let i = 0, m = some(n); i < m; i++) { const a = rnd(0, 6.283), v = rnd(120, 560); bit({ heart: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, g: 420, drag: .98, life: rnd(1, 2), s: rnd(8, 22), col: pick(["#d9a191", "#a3224a", "#c23a63", "#f3cfc2"]) }); } wake(); HG.audio.play("heart"); },
    warp(done) {
      const max = Math.max(W, H) / 2.2, arrive = typeof done === "function" ? done : null;
      HG.audio.play("warp"); if (!HG.moving()) { arrive?.(); return; } if (arrive) setTimeout(arrive, 600 / HG.speed); // by the clock, so slow devices still get there
      show(1.15, p => {
        const grow = p < .5 ? (p / .5) ** 3 : 1; c.globalAlpha = p < .62 ? 1 : Math.max(0, 1 - (p - .62) / .38);
        ["#d9a191", "#8a1c3c", "#5b2d96", "#2a1450", "#120a24"].forEach((col, i) => { const s = max * Math.max(0, grow * 1.25 - i * .06); if (s > 1) heart(W / 2, H / 2, s, col); });
      }, false, true);
    },
    shock(x = W / 2, y = H / 2) { HG.audio.play("impact"); const R = Math.hypot(W, H) * .6;
      show(.9, p => { for (let k = 0; k < 3; k++) { const q = p - k * .1; if (q <= 0) continue; const r = R * (1 - (1 - q) ** 3), n = 72; c.fillStyle = COL[k + 1]; c.globalAlpha = 1 - q; for (let i = 0; i < n; i++) { const a = i / n * 6.283; c.fillRect(Math.round((x + Math.cos(a) * r) / 6) * 6, Math.round((y + Math.sin(a) * r) / 6) * 6, 14 - k * 3, 14 - k * 3); } } });
      burst(x, y, 60, 700); move([0, 1, -1, .7, -.7, .3, 0].map(k => ({ transform: `translate(${k * 12}px,${k * -7}px)` })), 420); },
    glitch() { HG.audio.play("glitch");
      let slices = [], tick = 0;
      show(.65, (p, dt) => { if ((tick -= dt) <= 0) { tick = .07; slices = Array.from({ length: 11 }, () => [rnd(-40, W), rnd(0, H), rnd(60, W * .5), rnd(3, 26), pick(COL)]); } c.globalAlpha = .6; slices.forEach(([x, y, w, h, col]) => { c.fillStyle = col; c.fillRect(x, y, w, h); }); }, true);
      move([0, -14, 9, 0, 20, -6, 0].map((x, i) => ({ transform: `translateX(${x}px) skewX(${i % 2 ? x / 5 : 0}deg)`, easing: "steps(1)" })), 600); },
    embers() { HG.audio.play("chime"); let acc = 0; show(4, (p, dt) => { acc += dt * some(70) * (1 - p); while (acc > 1) { acc--; bit({ x: rnd(0, W), y: H + 10, vx: rnd(-30, 30), vy: rnd(-420, -140), g: -20, life: rnd(1.5, 3.2), s: pick([3, 6, 6, 9]) }); } }); },
    petals() { HG.audio.play("chime"); let acc = 0; show(4, (p, dt) => { acc += dt * some(34) * (1 - p); while (acc > 1) { acc--; bit({ heart: 1, x: rnd(-60, W), y: -20, vx: rnd(10, 90), vy: rnd(90, 220), g: 14, life: 6, s: rnd(5, 14), col: pick(["#d9a191", "#f3cfc2", "#a3224a"]) }); } }); },
    storm() { HG.audio.play("thunder"); let x = rnd(W * .25, W * .75); const path = [[x, 0]]; for (let y = 0; y < H * .8;) { y += rnd(18, 42); x += rnd(-46, 46); path.push([x, y]); }
      show(.7, p => { c.globalAlpha = (1 - p) * .22; c.fillStyle = "#8a4fd0"; c.fillRect(0, 0, W, H); [["#6a35a8", 14], ["#f3cfc2", 5]].forEach(([col, w]) => { c.globalAlpha = 1 - p; c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "miter"; c.beginPath(); path.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke(); }); }, true);
      if (lvl() === "full") burst(...path.at(-1), 40, 420); },
    pulse() { HG.audio.play("drop"); HG.portal.ripple(); show(1.1, p => { const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.hypot(W, H) / 2); g.addColorStop(0, "rgba(138,28,60,0)"); g.addColorStop(1, "rgba(163,34,74,.75)"); c.globalAlpha = (1 - p) ** 2; c.fillStyle = g; c.fillRect(0, 0, W, H); }, true);
      move([{ transform: "scale(1)" }, { transform: "scale(1.035)", offset: .12 }, { transform: "scale(.995)", offset: .45 }, { transform: "scale(1)" }], 700); }
  };
  HG.moving = () => !HG.calm && lvl() !== "off"; // may rooms change with a transition?
  HG.vfx = {
    stop() { bits = []; shows = []; },
    leave() { bits = []; shows = shows.filter(s => s.keep); }, /* new room: only the warp carries over */ ...FX, spark(x, y, n = 9) { if (!HG.calm) burst(x, y, n, 230); }, suck(x, y, r) { const a = rnd(0, 6.283); bit({ pin: 1, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r * .42, vy: -Math.sin(a) * r * .42, life: 1.5, s: pick([3, 6, 6]) }); wake(); } };
})();
