// Portal -> hall of doors -> rooms. Builds each view from data/ and wires up sound and effects.
(() => {
  const HG = globalThis.HG, site = globalThis.HG_SITE, { videos, games = [] } = globalThis.HG_VIDEOS;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);
  const num = n => n.toLocaleString("en-US");
  const short = n => Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  const say = t => { $("#say").textContent = t; };
  const FULL = { S: "Slowed", R: "Reverb", I: "Instrumental" };
  const ORDER = ["S", "R", "I"];

  // Each door: its name, sign, the scene behind it, wood colours and arrival effect.
  const ROOMS = {
    youtube:   { name: "YouTube",   icon: "play", scene: "beat",  wood: ["#7a1a35", "#5c1228"], fx: "pulse" },
    remixes:   { name: "Remixes",   icon: "disc", scene: "vinyl", wood: ["#4a2480", "#38195f"], fx: "petals" },
    playlists: { name: "Playlists", icon: "list", scene: "rain",  wood: ["#5a1f4a", "#421537"], fx: "embers" },
    gaming:    { name: "Gaming",    icon: "pad",  scene: "gate",  wood: ["#38195f", "#24123f"], fx: "glitch" },
    tiktok:    { name: "TikTok",    icon: "note", scene: "drive", wood: ["#4a2480", "#38195f"], fx: "storm" },
    linktree:  { name: "Linktree",  icon: "tree", scene: "husky", wood: ["#7a1a35", "#5c1228"], fx: "hearts" }
  };
  const ICONS = {
    play: ["..........", ".XXXXXXXX.", "XXXXXXXXXX", "XXXoXXXXXX", "XXXoooXXXX", "XXXoooooXX", "XXXoooXXXX", "XXXoXXXXXX", ".XXXXXXXX.", ".........."],
    disc: ["...XXXX...", ".XXXXXXXX.", ".XXXXXXXX.", "XXXXooXXXX", "XXXo..oXXX", "XXXo..oXXX", "XXXXooXXXX", ".XXXXXXXX.", ".XXXXXXXX.", "...XXXX..."],
    list: ["..........", "oo.XXXXXXX", "oo.XXXXXXX", "..........", "oo.XXXXXXX", "oo.XXXXXXX", "..........", "oo.XXXXXXX", "oo.XXXXXXX", ".........."],
    note: ["....XXXXXX", "....XXXXXX", "....X....X", "....X....X", "....X....X", "....X....X", "..ooX..ooX", ".oooX.oooX", ".oooX.oooX", "..oo...oo."],
    pad: ["..........", "..........", ".XXXXXXXX.", "XXoXXXXoXX", "XoooXXoXoX", "XXoXXXXoXX", "XXXXXXXXXX", "XXX....XXX", "XX......XX", ".........."],
    bell: ["....XX....", "...XXXX...", "..XXXXXX..", "..XXXXXX..", "..XXXXXX..", "..XXXXXX..", ".XXXXXXXX.", ".XXXXXXXX.", "..........", "....oo...."],
    tree: ["....XX....", "...XXXX...", "..XXXXXX..", "...XXXX...", "..XXXXXX..", ".XXXXXXXX.", "..XXXXXX..", ".XXXXXXXX.", "....oo....", "....oo...."]
  };
  const iconTag = id => `<canvas width="10" height="10" data-icon="${esc(id)}" aria-hidden="true"></canvas>`;

  /* ---- songs and video cards ---- */
  const byId = new Map([...videos, ...games].map(v => [v.id, v]));
  const songs = new Map();
  for (const v of videos) {
    const m = v.title.match(/^(.*?)\s*\(([SRI](?:\+[SRI])*)\)$/); if (!m) continue;
    const key = ORDER.filter(k => m[2].includes(k)).join("");
    v.song = m[1]; v.version = [...key].map(k => FULL[k]).join(" + ");
    if (!songs.has(m[1])) songs.set(m[1], { name: m[1], artist: v.artist, made: {} });
    const s = songs.get(m[1]); s.made[key] = v; s.artist ||= v.artist;
  }
  for (const p of site.playlists) if (songs.has(p.song)) songs.get(p.song).artist = p.artist;
  const setlist = [...songs.values()].filter(s => Object.keys(s.made).length > 1);

  const day = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const label = v => v.song ?? (v.title.replace(/\s*#[^\s#]+/g, "").trim() || v.title);
  const thumb = (id, big) => `<span class="thumb"><img src="https://i.ytimg.com/vi/${esc(id)}/${big ? "hqdefault" : "mqdefault"}.jpg" alt="" loading="lazy"></span>`;
  const card = (v, big) => `<button type="button" class="vid${big ? " big" : ""}" data-id="${esc(v.id)}">${thumb(v.id, big)}<b>${esc(label(v))}</b><small>${v.version ? esc(v.version) + "<br>" : ""}${num(v.views)} ${v.views === 1 ? "view" : "views"}, ${day(v.date)}</small></button>`;
  const wall = list => list.slice(0, 9).map((v, i) => card(v, i === 0)).join("");
  const most = (a, b) => b.views - a.views, fresh = (a, b) => b.date.localeCompare(a.date);
  const cutoff = Date.now() - site.recentDays * 864e5, recent = videos.filter(v => new Date(v.date) > cutoff);
  const TABS = { hot: (recent.length ? recent : videos).toSorted(most), new: videos.toSorted(fresh), top: videos.toSorted(most) };
  function tab(name) {
    $("#grid").innerHTML = wall(TABS[name]);
    $$("[data-tab]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === name));
  }

  /* ---- fill the views ---- */
  const st = site.stats;
  $("#stats").innerHTML = [["subscribers", st.subscribers], ["views", st.views], ["videos", st.videos]].map(([k, v]) => `<div><dt>${k}</dt><dd>${short(v)}</dd></div>`).join("");
  $("#stats").title = `YouTube totals on ${day(st.asOf)}`;
  $("#games").innerHTML = wall(games.toSorted(most));
  $("#linklist").innerHTML = site.links.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${iconTag(l.icon)}<span><b>${esc(l.title)}</b><small>${esc(l.note)}</small></span></a></li>`).join("");
  $("#playlist-grid").innerHTML = site.playlists.map(p => { const v = Object.values(songs.get(p.song)?.made ?? {}).sort(most)[0]; return `<li><a class="vid" href="https://www.youtube.com/playlist?list=${esc(p.id)}" target="_blank" rel="noopener">${v ? thumb(v.id) : ""}<b>${esc(p.song)}</b><small>${esc(p.artist)}</small></a></li>`; }).join("");
  $("#door-list").innerHTML = Object.entries(ROOMS).map(([id, r]) => `<a class="door" href="#${id}" data-door="${id}"><canvas aria-hidden="true"></canvas><b>${r.name}</b></a>`).join("");
  $("#more").innerHTML = Object.entries(ROOMS).map(([id, r]) => `<a href="#${id}" data-go="${id}">${iconTag(r.icon)}${r.name}</a>`).join("");
  $$("[data-icon]").forEach(cv => HG.anims.pixel(cv.getContext("2d"), ICONS[cv.dataset.icon] ?? ICONS.play, { X: "#d9a191", o: "#c23a63" }, 0, 0, 1));
  document.documentElement.style.setProperty("--bricks", `url(${HG.anims.bricks()})`);
  $$("[data-anim]").forEach(cv => { cv.setAttribute("aria-hidden", "true"); HG.anims.mount(cv, cv.dataset.anim); });
  $$(".door").forEach(a => { const r = ROOMS[a.dataset.door]; HG.anims.mount(a.firstChild, r.scene, r.wood, ICONS[r.icon]); });

  /* ---- S / R / I: only the remix room bends to the switches ---- */
  const mode = { S: false, R: true, I: false };
  let song = setlist[0], view = null, busy = false;
  $("#songs").innerHTML = setlist.map((s, i) => `<button type="button" data-song="${i}"><b>${esc(s.name)}</b><span>${esc(s.artist ?? "")}</span></button>`).join("");
  function showVersion() {
    $$("[data-song]").forEach(b => b.setAttribute("aria-pressed", setlist[b.dataset.song] === song));
    if (!song) return;
    const key = ORDER.filter(k => mode[k]).join(""), v = song.made[key];
    if (v) { $("#result").innerHTML = card(v, true); return; }
    const other = Object.entries(song.made).sort((a, b) => most(a[1], b[1]))[0];
    $("#result").innerHTML = `<div class="none"><p>${key ? `${esc(song.name)} isn't out in ${[...key].map(k => FULL[k].toLowerCase()).join(" + ")} yet.` : "Turn on at least one switch to pick a version."}</p><button type="button" class="btn" data-set="${other[0]}">Try ${esc(other[1].version.toLowerCase())}</button></div>`;
  }
  function applyMode() {
    const m = view === "remixes" ? mode : { S: false, R: true, I: false };
    HG.speed = m.S ? .45 : 1; HG.reverb = m.R; HG.instrumental = m.I;
    document.documentElement.style.setProperty("--slow", m.S ? 2.2 : 1);
    $$("[data-k]").forEach(b => b.setAttribute("aria-pressed", mode[b.dataset.k]));
    HG.audio.applyMode(); showVersion();
  }

  /* ---- moving between views; the address bar and Back button follow ---- */
  function show(id, focus = true) {
    const from = view; view = id; busy = false;
    document.body.dataset.view = id;
    $$(".view").forEach(v => { v.hidden = v.id !== `view-${id}`; });
    $("footer").hidden = !ROOMS[id];
    $$("[data-go]").forEach(a => { a.hidden = a.dataset.go === id; });
    document.title = ROOMS[id] ? `${ROOMS[id].name} | Huskyganster portal` : "Huskyganster portal";
    scrollTo(0, 0); applyMode();
    $$(".door").forEach(a => HG.anims.swing(a.firstChild, 0, a.dataset.door === from ? 1 : 0)); // the door you left swings shut
    if (focus) (id === "doors" && ROOMS[from] ? $(`[data-door=${from}]`) : $(`#view-${id} h1`)).focus({ preventScroll: true });
  }
  const target = () => { const h = location.hash.slice(1); return ROOMS[h] || h === "doors" ? h : "gate"; };
  addEventListener("hashchange", () => { if (target() !== view) show(target()); });
  const go = id => { location.hash = id; if (view !== id) show(id); };
  function zoom(el, x, y, scale) {
    if (HG.calm) return;
    const r = el.getBoundingClientRect(); el.style.transformOrigin = `${x - r.x}px ${y - r.y}px`;
    el.animate([{ transform: "none" }, { transform: `scale(${scale})` }], { duration: 700, easing: "cubic-bezier(.6,0,.9,.4)" });
  }
  function arrive(id) { go(id); if (ROOMS[id] && !HG.calm) setTimeout(() => { if (view === id) HG.vfx[ROOMS[id].fx](); }, 450); }
  function travel(id) { if (busy) return; busy = true; HG.vfx.warp(() => arrive(id)); }
  function enter() {
    if (busy) return; busy = true;
    HG.audio.play("portal"); HG.portal.ripple();
    const r = $("#gate").getBoundingClientRect(); zoom($("#gate"), r.x + r.width / 2, r.y + r.height * .47, 5);
    HG.vfx.warp(() => arrive("doors"));
  }
  function openDoor(a) {
    if (busy) return; busy = true;
    const id = a.dataset.door, r = a.firstChild.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height * .55;
    HG.audio.play("door"); HG.anims.swing(a.firstChild, 1); HG.vfx.spark(x, r.bottom - 8, 26);
    if (HG.calm) { go(id); return; }
    setTimeout(() => { zoom($("#view-doors"), x, y, 4); HG.vfx.warp(() => arrive(id)); }, 520);
  }

  /* ---- video player: the music steps aside while a video is open ---- */
  const dlg = $("#player");
  function open(id) {
    const v = byId.get(id); if (!v) return;
    HG.audio.play("drop"); HG.audio.duck(true);
    $("#player-title").textContent = v.version ? `${v.song} (${v.version})` : label(v);
    dlg.querySelector("a").href = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    f.title = v.title; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.referrerPolicy = "strict-origin-when-cross-origin";
    dlg.querySelector(".screen").replaceChildren(f); dlg.showModal();
  }
  const clear = () => { dlg.querySelector(".screen").replaceChildren(); HG.audio.duck(false); };
  dlg.addEventListener("close", clear);
  dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest("button")) { clear(); dlg.close(); HG.audio.play("off"); } });

  /* ---- every click gets a sound and an effect ---- */
  function muteUi() { const m = HG.audio.muted; $("#mute").textContent = m ? "Sound off" : "Sound on"; $("#mute").classList.toggle("off", m); $("#mute").setAttribute("aria-label", m ? "Turn sound on" : "Turn sound off"); }
  document.addEventListener("click", e => {
    const b = e.target.closest("button, a"); if (dlg.contains(e.target)) return;
    if (!b) { HG.audio.play("tick"); HG.vfx.spark(e.clientX, e.clientY, 5); return; }
    const d = b.dataset, r = b.getBoundingClientRect(), x = e.clientX || r.x + r.width / 2, y = e.clientY || r.y + r.height / 2;
    const plain = !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey), own = b.matches('a[href^="#"]');
    if (own && plain) {
      e.preventDefault();
      if (b.id === "enter") enter(); else if (d.door) openDoor(b); else if (d.go) { HG.audio.play("door"); travel(d.go); }
      else { HG.audio.play("tape"); travel(b.hash.slice(1)); }
      return;
    }
    if (b.id === "gate") { HG.portal.ripple(); HG.vfx.hearts(r.x + r.width / 2, r.y + r.height * .47); return; }
    if (b.id === "husky") { HG.audio.play("howl"); HG.vfx.spark(x, y, 24); return; }
    HG.vfx.spark(x, y, 14);
    if (d.k) { mode[d.k] = !mode[d.k]; applyMode(); HG.audio.play(mode[d.k] ? "on" : "off"); HG.portal.ripple(); say(`${FULL[d.k]} ${mode[d.k] ? "on" : "off"}`); }
    else if (d.set) { ORDER.forEach(k => { mode[k] = d.set.includes(k); }); applyMode(); HG.audio.play("on"); $("#result button")?.focus(); }
    else if (d.song) { song = setlist[d.song]; showVersion(); HG.audio.play("block"); }
    else if (d.id) open(d.id);
    else if (d.tab) { tab(d.tab); HG.audio.play("block"); }
    else if (b.id === "mute") { HG.audio.setMuted(!HG.audio.muted); muteUi(); HG.audio.play("on"); }
    else HG.audio.play("heart");
  });
  document.addEventListener("pointerover", e => {
    if (e.pointerType !== "mouse") return;
    const b = e.target.closest("button, a"); if (!b || b.contains(e.relatedTarget)) return;
    HG.audio.play(b.dataset.door ? "peek" : "tick", true);
  });
  // Doors open a crack while you point at them.
  for (const a of $$(".door")) {
    for (const t of ["pointerenter", "focus"]) a.addEventListener(t, () => { if (!busy) HG.anims.swing(a.firstChild, .38); });
    for (const t of ["pointerleave", "blur"]) a.addEventListener(t, () => { if (!busy) HG.anims.swing(a.firstChild, 0); });
  }
  addEventListener("keydown", e => { if (e.key === "Escape" && !dlg.open && ROOMS[view]) { HG.audio.play("tape"); travel("doors"); } });

  // Motes drift into the portal.
  if (!HG.calm) setInterval(() => {
    if (view !== "gate" || busy || document.hidden) return;
    const r = $("#gate").getBoundingClientRect(); HG.vfx.suck(r.x + r.width / 2, r.y + r.height * .47, Math.min(r.width, r.height) * .5);
  }, 150);

  tab("hot"); muteUi(); show(target(), false);
})();
