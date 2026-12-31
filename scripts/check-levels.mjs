// v1.0.0  npm test: plays every level without a browser. A search tries moves, takes them back and keeps going
// until it has cleared the level without losing a heart and has seen which hearts and huskies can be reached.
import { readFileSync } from "node:fs";
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
const read = f => readFileSync(new URL(`../js/${f}`, import.meta.url), "utf8");
if (isMainThread) {
  const levels = new Function(`${read("levels.js")}; return globalThis.HG_LEVELS`)(), seconds = Number(process.argv[2] ?? 40);
  const results = await Promise.all(levels.map(l => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { id: l.id, seconds } }); w.on("message", ok); w.on("error", no); })));
  for (const r of results) console.log(`${r.ok ? "ok  " : "FAIL"} ${r.id.padEnd(9)} ${r.text}`);
  if (results.some(r => !r.ok)) process.exit(1);
} else {
  // Just enough of a page for js/game.js to load.
  const stub = () => new Proxy(function () {}, { get: (t, k) => k in t ? t[k] : k === "hidden" ? true : k === Symbol.toPrimitive ? () => 0 : k === "getBoundingClientRect" ? () => ({ x: 0, y: 0, width: 1280, height: 750 }) : (t[k] = stub()), set: (t, k, v) => { t[k] = v; return true; }, apply: () => stub() });
  for (const [k, v] of Object.entries({ document: stub(), addEventListener() {}, dispatchEvent() {}, matchMedia: () => ({ matches: false }), innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1, navigator: { maxTouchPoints: 0 }, requestAnimationFrame() {}, cancelAnimationFrame() {}, localStorage: { getItem: () => null, setItem() {} }, Image: class {}, CustomEvent: class {} })) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  const none = () => {};
  globalThis.HG = { settings: { vfx: "off" }, calm: true, level: 0, HEART: [], ICONS: {}, anims: { pixel: none }, audio: { play: none, scene: none, mix: none, dip: none, prepare: none, clock: () => null }, vfx: { warp: f => f?.(), leave: none, hearts: none }, nav: { at: "doors", roomOf: x => x }, settingsUi: { toggle: none }, inGame: () => false };
  new Function(read("levels.js"))(); new Function(read("game.js"))();
  const G = globalThis.HG.game, { id, seconds } = workerData, level = globalThis.HG_LEVELS.find(l => l.id === id), climb = !!level.climb;
  G.open(); G.start(id);
  const MOVES = [["right"], ["right", "jump"], ["jump"], ["left"], ["left", "jump"], ["right", "down"], []];
  const progress = s => climb ? -s.y : s.x, hearts = new Set(), pups = new Set();
  const note = () => { G.world.hearts.forEach((h, i) => h.got && hearts.add(i)); G.world.pups.forEach((p, i) => p.got && pups.add(i)); };
  const key = s => `${Math.round(s.x / (s.duck ? 3 : 9))},${Math.round(s.y / 9)},${Math.round(s.vy / 130)},${s.ground ? 1 : 0},${s.duck ? 1 : 0},${Math.floor(s.time / .45) % 12}`;
  // Buckets by progress: mostly the furthest state first, now and then any other, so side paths get explored too.
  const open = [], seen = new Set(), from = Date.now(); let cleared = null, n = 0, rand = 7;
  const random = () => (rand = rand * 16807 % 2147483647) / 2147483647;
  const push = (state, s) => open.push({ state, p: progress(s) });
  push(G.keep(), G.state);
  let best = -Infinity;
  while (open.length && Date.now() - from < seconds * 1000 && !(cleared && hearts.size === level.hearts.length && pups.size === (level.pups?.length ?? 0))) {
    let i = 0;
    if (!cleared && random() < .8) { const from = Math.max(0, open.length - 400); i = from; for (let j = from; j < open.length; j++) if (open[j].p > open[i].p) i = j; } else i = Math.floor(random() * open.length);
    const node = open[i]; open[i] = open.at(-1); open.pop(); n++;
    for (const keys of MOVES) {
      G.back(node.state); const lives = G.state.lives; for (const k of keys) G.press(k);
      for (let t = 0; t < 3 && !G.state.over; t++) G.advance(.05);
      const s = G.state; note();
      if (s.won) { cleared = cleared ? Math.min(cleared, s.time) : s.time; continue; }
      if (s.over || s.lives < lives) continue;
      best = Math.max(best, progress(s)); const k = key(s); if (seen.has(k)) continue; seen.add(k); push(G.keep(), s);
    }
  }
  const missing = level.hearts.filter((h, i) => !hearts.has(i)), lost = (level.pups ?? []).filter((p, i) => !pups.has(i)), ok = !!cleared && !missing.length && !lost.length;
  parentPort.postMessage({ id, ok, text: `${cleared ? `cleared in ${cleared.toFixed(1)} s with all lives` : `NOT cleared, got as far as tile ${climb ? ((208 - 34 + best) / 16).toFixed(1) : (best / 16).toFixed(1)}`}, hearts ${hearts.size} of ${level.hearts.length}${missing.length ? ` (missing ${JSON.stringify(missing)})` : ""}${level.pups ? `, huskies ${pups.size} of ${level.pups.length}${lost.length ? ` (missing ${JSON.stringify(lost)})` : ""}` : ""}, ${n} positions tried` });
}
