// v3.5.0  Portal -> hall of doors -> rooms. Builds each view from data/ and wires up sound and effects.
(() => {
  const HG = globalThis.HG, site = globalThis.HG_SITE, { videos, games = [] } = globalThis.HG_VIDEOS;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);
  const num = n => n.toLocaleString("en-US");
  const short = n => Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  const say = t => { $("#say").textContent = t; };
  const FULL = { S: "Slowed", R: "Reverb", I: "Instrumental" };
  const ORDER = ["S", "R", "I"];

  // The map. parent: where Back leads. hall: a view full of doors. Each door has a sign (icon),
  // the scene behind it, wood colours and an arrival effect (fx).
  const RED = ["#7a1a35", "#5c1228"], PURPLE = ["#4a2480", "#38195f"], DARK = ["#38195f", "#24123f"], PLUM = ["#5a1f4a", "#421537"];
  const ROOMS = {
    youtube:  { name: "YouTube",  parent: "doors",   icon: "play", scene: "beat",   wood: RED,    fx: "pulse", hall: "#youtube-doors" },
    tiktok:   { name: "TikTok",   parent: "doors",   icon: "note", scene: "drive",  wood: PURPLE, fx: "storm" },
    roblox:   { name: "Roblox",   parent: "doors",   icon: "cube", scene: "blocks", wood: PLUM,   fx: "shock" },
    discord:  { name: "Discord",  parent: "doors",   icon: "chat", scene: "chat",   wood: DARK,   fx: "embers" },
    about:    { name: "About me", parent: "doors",   icon: "love", scene: "den",    wood: PURPLE, fx: "petals" },
    linktree: { name: "Linktree", parent: "doors",   icon: "tree", scene: "husky",  wood: RED,    fx: "hearts" },
    bedroom:  { name: "Aurora's room", sign: "Aurora", parent: "doors", icon: "wrench", scene: "snow", wood: ["#8d5450", "#6b3a40"], fx: "petals", small: true },
    garage:   { name: "Garage",   parent: "doors",   icon: "car",  scene: "garage", wood: DARK,   fx: "shock", kind: "roll" },
    code:     { name: "Code",     parent: "upstairs", icon: "code", scene: "code",   wood: PURPLE, fx: "glitch" },
    upstairs: { name: "2nd floor", parent: "doors",  icon: "stairs", scene: "snow", wood: DARK,   fx: "embers", kind: "stairs", hall: "#upstairs-doors" },
    music:    { name: "Music",    parent: "youtube", icon: "disc", scene: "vinyl",  wood: PURPLE, fx: "petals" },
    gaming:   { name: "Gaming",   parent: "youtube", icon: "pad",  scene: "gate",   wood: PLUM,   fx: "glitch" }
  };
  // Addresses that open a part of the Music room.
  const PANELS = { music: "Videos", remixes: "Remixes", playlists: "Playlists" };
  const roomOf = id => id in PANELS ? "music" : id;
  const nameOf = id => id !== "music" && PANELS[id] || ROOMS[id]?.name;
  const ICONS = {
    play: ["..........", ".XXXXXXXX.", "XXXXXXXXXX", "XXXoXXXXXX", "XXXoooXXXX", "XXXoooooXX", "XXXoooXXXX", "XXXoXXXXXX", ".XXXXXXXX.", ".........."],
    disc: ["...XXXX...", ".XXXXXXXX.", ".XXXXXXXX.", "XXXXooXXXX", "XXXo..oXXX", "XXXo..oXXX", "XXXXooXXXX", ".XXXXXXXX.", ".XXXXXXXX.", "...XXXX..."],
    cube: ["..........", "..XXXXXXXX", "..XXXXXXXX", "..XXXXXXXX", ".XXXooXXX.", ".XXXooXXX.", "XXXXXXXX..", "XXXXXXXX..", "XXXXXXXX..", ".........."],
    chat: ["..........", ".XXXXXXXX.", "XXXXXXXXXX", "XXooXXooXX", "XXooXXooXX", "XXXXXXXXXX", ".XXXXXXXX.", "..XXX.....", "..XX......", "..X......."],
    love: ["..........", ".XXX..XXX.", "XXoXXXXXXX", "XoXXXXXXXX", "XXXXXXXXXX", ".XXXXXXXX.", "..XXXXXX..", "...XXXX...", "....XX....", ".........."],
    list: ["..........", "oo.XXXXXXX", "oo.XXXXXXX", "..........", "oo.XXXXXXX", "oo.XXXXXXX", "..........", "oo.XXXXXXX", "oo.XXXXXXX", ".........."],
    note: ["....XXXXXX", "....XXXXXX", "....X....X", "....X....X", "....X....X", "....X....X", "..ooX..ooX", ".oooX.oooX", ".oooX.oooX", "..oo...oo."],
    pad: ["..........", "..........", ".XXXXXXXX.", "XXoXXXXoXX", "XoooXXoXoX", "XXoXXXXoXX", "XXXXXXXXXX", "XXX....XXX", "XX......XX", ".........."],
    bell: ["....XX....", "...XXXX...", "..XXXXXX..", "..XXXXXX..", "..XXXXXX..", "..XXXXXX..", ".XXXXXXXX.", ".XXXXXXXX.", "..........", "....oo...."],
    wrench: [".XX....XX.", ".XX....XX.", ".XXX..XXX.", "..XXXXXX..", "...XooX...", "....XX....", "....XX....", "....XX....", "....XX....", "....XX...."],
    car: ["..........", "..........", "...XXXX...", "..XooXoX..", ".XXooXooX.", "XXXXXXXXXX", "XXXXXXXXXX", "XooXXXXooX", ".oo....oo.", ".........."],
    code: ["..........", "..........", "..X....X..", ".X..o...X.", "X...o....X", "X..o.....X", ".X.o....X.", "..X....X..", "..........", ".........."],
    stairs: ["..........", ".......XXX", ".......Xoo", ".....XXXoo", ".....Xoooo", "...XXXoooo", "...Xoooooo", ".XXXoooooo", ".Xoooooooo", ".........."],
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
  const doorTag = ([id, r]) => `<a class="door${r.small ? " small" : ""}${r.kind ? ` ${r.kind}` : ""}" href="#${id}" data-door="${id}"${r.sign ? ` aria-label="${r.name}"` : ""}><canvas aria-hidden="true"></canvas><b>${r.sign ?? r.name}</b></a>`;
  for (const [hall, box] of [["doors", "#door-list"], ["youtube", "#youtube-doors"], ["upstairs", "#upstairs-doors"]]) $(box).innerHTML = Object.entries(ROOMS).filter(([, r]) => r.parent === hall).map(doorTag).join("");
  // Beside the Code door: one that isn't finished, with the tools lying around it.
  const prop = (id, name) => `<button type="button" class="prop" data-site="${id}" aria-label="${name}"><canvas aria-hidden="true"></canvas></button>`;
  $("#upstairs-doors").insertAdjacentHTML("beforeend", `<div id="works"><button type="button" class="door" data-site="door"><canvas aria-hidden="true"></canvas><b>Under construction</b></button>${prop("planks", "Loose planks")}${prop("lantern", "Lantern")}${prop("box", "Toolbox")}</div>`);
  $("#more").innerHTML = Object.entries(ROOMS).filter(([, r]) => !r.hall).map(([id, r]) => `<a href="#${id}" data-go="${id}">${iconTag(r.icon)}${r.name}</a>`).join("");
  $$("[data-icon]").forEach(cv => HG.anims.pixel(cv.getContext("2d"), ICONS[cv.dataset.icon] ?? ICONS.play, { X: "#d9a191", o: "#c23a63" }, 0, 0, 1));
  document.documentElement.style.setProperty("--bricks", `url(${HG.anims.bricks()})`);
  $$("[data-anim]").forEach(cv => { cv.setAttribute("aria-hidden", "true"); HG.anims.mount(cv, cv.dataset.anim); });
  $$(".door").forEach(a => { const r = ROOMS[a.dataset.door] ?? { scene: "snow", wood: DARK, icon: "wrench", kind: "works" }; HG.anims.mount(a.firstChild, r.scene, r.wood, ICONS[r.icon], r.kind); });

  /* ---- Roblox, Discord, About me ---- */
  const rbx = globalThis.HG_ROBLOX;
  $("#roblox-add").href = site.roblox; $("#discord-add").href = site.discord;
  if (rbx) $("#roblox-stats").innerHTML = [["friends", num(rbx.friends)], ["followers", num(rbx.followers)], ["following", num(rbx.following)], ["joined", rbx.since]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
  $("#roblox-avatar").addEventListener("error", e => { e.target.hidden = true; });
  $("#about-welcome").textContent = site.about.welcome;
  // spot: left, top, width, height of the object in the picture, in percent.
  const SPOTS = { artists: ["Vinyl player", 4, 36, 30, 34], reverb: ["Glowing heart", 36, 4, 28, 40], games: ["Game screen", 66, 26, 30, 38], name: ["Husky", 39, 58, 22, 38] };
  $("#spots").innerHTML = site.about.facts.map(f => { const [label, x, y, w, h] = SPOTS[f.id]; return `<button type="button" data-fact="${esc(f.id)}" aria-label="${label}: ${esc(f.title)}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></button>`; }).join("");
  $("#about-list").innerHTML = site.about.facts.map(f => `<div data-card="${esc(f.id)}"><dt>${esc(f.title)}</dt><dd>${esc(f.text)}</dd></div>`).join("");
  function fact(id) {
    const f = site.about.facts.find(f => f.id === id);
    $("#about-caption").textContent = f.text; $$("[data-card]").forEach(c => c.classList.toggle("lit", c.dataset.card === id));
    HG.audio.play({ artists: "chime", reverb: "heart", games: "on", name: "howl" }[id]);
  }

  /* ---- Code room: two boards, filled from data/site.js ---- */
  for (const k of ["made", "next"]) { const list = site.code?.[k] ?? []; $(`#code-${k}`).innerHTML = list.length ? list.map(i => `<li><b>${esc(i.title)}</b>${i.note ? `<small>${esc(i.note)}</small>` : ""}</li>`).join("") : `<li class="empty">Nothing here yet.</li>`; }

  /* ---- S / R / I: only the Remixes panel bends to the switches ---- */
  const mode = { S: false, R: true, I: false };
  // at: the current address (gate, doors, a room or a Music panel). trip: number of the running transition.
  let song = setlist[0], at = null, busy = false, trip = 0;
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
    const m = at === "remixes" ? mode : { S: false, R: true, I: false };
    HG.speed = m.S ? .45 : 1; HG.reverb = m.R; HG.instrumental = m.I;
    document.documentElement.style.setProperty("--slow", m.S ? 2.2 : 1);
    $$("[data-k]").forEach(b => b.setAttribute("aria-pressed", mode[b.dataset.k]));
    HG.audio.applyMode(); showVersion();
  }

  /* ---- moving around; the address bar and the browser's Back button follow ---- */
  const parentOf = id => id === "doors" ? "gate" : ROOMS[roomOf(id)]?.parent;
  function show(id, focus = true) {
    const from = at, room = roomOf(id), same = from && roomOf(from) === room;
    at = id; busy = false; trip++; // a transition still running is now out of date
    document.body.dataset.view = room;
    $$(".view").forEach(v => { v.hidden = v.id !== `view-${room}`; });
    if (room === "music") {
      $("#view-music").dataset.panel = id;
      $$(".panel").forEach(p => { p.hidden = p.id !== `panel-${id}`; });
      $$("[data-panel-link]").forEach(a => { if (a.dataset.panelLink === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    }
    const leaf = ROOMS[room] && !ROOMS[room].hall, up = parentOf(id);
    $("footer").hidden = !leaf;
    $$("[data-go]").forEach(a => { a.hidden = a.dataset.go === room; });
    if (ROOMS[room]) { $(".back").setAttribute("href", `#${up}`); /* a full address here would skip our own click handling */ $(".back").textContent = up === "doors" ? "Back to the doors" : `Back to ${ROOMS[up].name}`; }
    document.title = nameOf(id) ? `${nameOf(id)} | Huskyganster portal` : "Huskyganster portal";
    applyMode();
    if (!same) {
      HG.vfx.leave(); scrollTo(0, 0);
      const left = $(`#view-${room} [data-door="${from && roomOf(from)}"]`);
      $$(".door").forEach(a => HG.anims.swing(a.firstChild, 0, a === left ? 1 : 0)); // the door you left swings shut
      if (focus) (left ?? $(`#view-${room} h1`)).focus({ preventScroll: true });
    }
    dispatchEvent(new CustomEvent("hg-view", { detail: { from, at } }));
  }
  const target = () => { const h = location.hash.slice(1); return h in ROOMS || h in PANELS || h === "doors" ? h : "gate"; };
  addEventListener("hashchange", () => { if (target() !== at) show(target()); });
  function go(id) {
    // Switching panels replaces the address, so the browser's Back button leaves the room.
    if (at && at !== id && roomOf(at) === roomOf(id)) history.replaceState(null, "", `#${id}`); else if (at !== id) location.hash = id;
    if (at !== id) show(id); else { busy = false; trip++; }
  }
  function zoom(el, x, y, scale) {
    if (!HG.moving()) return;
    const r = el.getBoundingClientRect(); el.style.transformOrigin = `${x - r.x}px ${y - r.y}px`;
    el.animate([{ transform: "none" }, { transform: `scale(${scale})` }], { duration: 700, easing: "cubic-bezier(.6,0,.9,.4)" });
  }
  function arrive(id, mine) {
    if (mine !== trip) return; // the visitor went somewhere else meanwhile
    go(id);
    if (ROOMS[id]) setTimeout(() => { if (at === id) { if (HG.calm) return; HG.vfx[ROOMS[id].fx](); dispatchEvent(new CustomEvent("hg-fx", { detail: ROOMS[id].fx })); } }, 450);
  }
  function travel(id) { if (busy) return; busy = true; const mine = ++trip; HG.vfx.warp(() => arrive(id, mine)); }
  function enter() {
    if (busy) return;
    HG.audio.play("portal"); HG.portal.ripple();
    const r = $("#gate").getBoundingClientRect(); zoom($("#gate"), r.x + r.width / 2, r.y + r.height * .47, 5);
    travel("doors");
  }
  function openDoor(a) {
    if (busy) return; busy = true; const mine = ++trip;
    const id = a.dataset.door, r = a.firstChild.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height * .55;
    HG.audio.play({ roll: "shutter", stairs: "steps" }[ROOMS[id].kind] ?? "door"); HG.anims.swing(a.firstChild, 1); if (HG.moving()) HG.vfx.spark(x, r.bottom - 8, 26);
    if (HG.calm) { arrive(id, mine); return; }
    setTimeout(() => { if (mine !== trip) return; zoom(a.closest(".view"), x, y, 4); HG.vfx.warp(() => arrive(id, mine)); }, 520);
  }
  function up() { if (parentOf(at)) { HG.audio.play("tape"); travel(parentOf(at)); } }
  HG.ICONS = ICONS;
  HG.nav = {
    get at() { return at; }, go, name: nameOf, roomOf, wood: id => ROOMS[id].wood,
    // The next thing to press on the way to dest: a panel tab, a door or Back.
    step(dest) {
      if (at === "gate") return $("#enter");
      if (roomOf(at) === roomOf(dest)) return $(`[data-panel-link="${dest}"]`);
      for (let id = roomOf(dest); id; id = parentOf(id)) if (parentOf(id) === at) return $(`[data-door="${id}"]`);
      return $(".back");
    }
  };

  /* ---- video player: the music steps aside while a video is open ---- */
  const dlg = $("#player");
  function open(id) {
    const v = byId.get(id); if (!v) return;
    HG.audio.play("drop"); HG.audio.duck(true); document.body.classList.add("watching");
    $("#player-title").textContent = v.version ? `${v.song} (${v.version})` : label(v);
    dlg.querySelector("a").href = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    f.title = v.title; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.referrerPolicy = "strict-origin-when-cross-origin";
    dlg.querySelector(".screen").replaceChildren(f); dlg.showModal();
  }
  const clear = () => { dlg.querySelector(".screen").replaceChildren(); HG.audio.duck(false); document.body.classList.remove("watching"); };
  dlg.addEventListener("close", clear);
  dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest("button")) { clear(); dlg.close(); HG.audio.play("off"); } });

  /* ---- every click gets a sound and an effect ---- */
  function muteUi() { const m = HG.audio.muted; $("#mute").textContent = m ? "Sound off" : "Sound on"; $("#mute").classList.toggle("off", m); $("#mute").setAttribute("aria-label", m ? "Turn sound on" : "Turn sound off"); }
  document.addEventListener("click", e => {
    const b = e.target.closest("button, a"); if (dlg.contains(e.target) || e.target.closest("#aurora, #bubble, #game, #arcade")) return;
    if (!b && e.target.closest("#settings")) return;
    if (!b) { HG.audio.play("tick"); HG.vfx.spark(e.clientX, e.clientY, 5); return; }
    const d = b.dataset, r = b.getBoundingClientRect(), x = e.clientX || r.x + r.width / 2, y = e.clientY || r.y + r.height / 2;
    const plain = !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey), own = b.matches('a[href^="#"]');
    if (own && plain) {
      e.preventDefault();
      if (b.id === "enter") enter(); else if (d.panelLink) { if (d.panelLink !== at) go(d.panelLink); HG.audio.play("block"); HG.vfx.spark(x, y, 14); } else if (d.door) openDoor(b); else if (d.go) { HG.audio.play("door"); travel(d.go); }
      else { HG.audio.play("tape"); travel(b.hash.slice(1)); }
      return;
    }
    if (b.id === "gate") { HG.portal.ripple(); HG.vfx.hearts(r.x + r.width / 2, r.y + r.height * .47); return; }
    if (b.id === "husky") { HG.audio.play("howl"); HG.vfx.spark(x, y, 24); return; }
    HG.vfx.spark(x, y, 14);
    if (d.k) { mode[d.k] = !mode[d.k]; applyMode(); HG.audio.play(mode[d.k] ? "on" : "off"); HG.portal.ripple(); say(`${FULL[d.k]} ${mode[d.k] ? "on" : "off"}`); }
    else if (d.set) { ORDER.forEach(k => { mode[k] = d.set.includes(k); }); applyMode(); HG.audio.play("on"); $("#result button")?.focus(); }
    else if (d.song) { song = setlist[d.song]; showVersion(); HG.audio.play("block"); }
    else if (d.fact) fact(d.fact);
    else if (d.den) HG.room.tap(d.den);
    else if (d.part) HG.garage.tap(d.part);
    else if (d.site) HG.upstairs.tap(d.site);
    else if (d.play) HG.arcade.open(d.play);
    else if (d.id) open(d.id);
    else if (d.tab) { tab(d.tab); HG.audio.play("block"); }
    else if (b.id === "mute") { HG.audio.setMuted(!HG.audio.muted); muteUi(); HG.audio.play("on"); }
    else HG.audio.play("heart");
  });
  document.addEventListener("pointerover", e => {
    if (e.pointerType !== "mouse") return;
    const b = e.target.closest("button, a"); if (!b || b.contains(e.relatedTarget) || b.id === "aurora-body") return;
    HG.audio.play(b.dataset.door || b.dataset.site === "door" ? "peek" : "tick", true);
  });
  // Doors open a crack while you point at them.
  for (const a of $$(".door")) {
    for (const t of ["pointerenter", "focus"]) a.addEventListener(t, () => { if (!busy) HG.anims.swing(a.firstChild, .38); });
    for (const t of ["pointerleave", "blur"]) a.addEventListener(t, () => { if (!busy) HG.anims.swing(a.firstChild, 0); });
  }
  addEventListener("keydown", e => { if (e.key === "Escape" && !dlg.open && !busy && ROOMS[roomOf(at)]) up(); }); // one level up

  // Motes drift into the portal.
  if (!HG.calm) setInterval(() => {
    if (at !== "gate" || document.body.classList.contains("playing") || (HG.settings.vfx === "less" && Math.random() > .35) || busy || document.hidden) return;
    const r = $("#gate").getBoundingClientRect(); HG.vfx.suck(r.x + r.width / 2, r.y + r.height * .47, Math.min(r.width, r.height) * .5);
  }, 150);

  tab("hot"); muteUi(); show(target(), false);
})();
