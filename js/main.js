// Builds the page from data/ and wires up the controls.
(() => {
  const HG = globalThis.HG, site = globalThis.HG_SITE, videos = globalThis.HG_VIDEOS.videos;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);
  const num = n => n.toLocaleString("en-US");
  const short = n => Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  const say = t => { $("#say").textContent = t; };
  const FULL = { S: "Slowed", R: "Reverb", I: "Instrumental" };
  const ORDER = ["S", "R", "I"];

  /* ---- videos ---- */
  const byId = new Map(videos.map(v => [v.id, v]));
  const songs = new Map();
  for (const v of videos) {
    const m = v.title.match(/^(.*?)\s*\(([SRI](?:\+[SRI])*)\)$/); if (!m) continue;
    const key = ORDER.filter(k => m[2].includes(k)).join("");
    v.song = m[1]; v.version = [...key].map(k => FULL[k]).join(" + ");
    if (!songs.has(m[1])) songs.set(m[1], { name: m[1], artist: v.artist, made: {} });
    const s = songs.get(m[1]); s.made[key] = v; s.artist ||= v.artist;
  }
  for (const p of site.playlists) if (songs.has(p.song)) songs.get(p.song).artist = p.artist;
  // Only songs that are getting the full set of versions.
  const setlist = [...songs.values()].filter(s => Object.keys(s.made).length > 1);

  const day = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const card = (v, big) => `<button type="button" class="vid${big ? " big" : ""}" data-id="${esc(v.id)}"><span class="thumb"><img src="https://i.ytimg.com/vi/${esc(v.id)}/${big ? "hqdefault" : "mqdefault"}.jpg" alt="" loading="lazy"></span><b>${esc(v.song ?? v.title)}</b><small>${v.version ? esc(v.version) + "<br>" : ""}${num(v.views)} ${v.views === 1 ? "view" : "views"}, ${day(v.date)}</small></button>`;
  const cutoff = Date.now() - site.recentDays * 864e5;
  const most = (a, b) => b.views - a.views;
  const recent = videos.filter(v => new Date(v.date) > cutoff);
  const TABS = {
    hot: [recent.length ? recent.toSorted(most) : videos.toSorted(most), `Most viewed uploads from the last ${Math.round(site.recentDays / 30)} months.`],
    new: [videos.toSorted((a, b) => b.date.localeCompare(a.date)), "The latest uploads, newest first."],
    top: [videos.toSorted(most), "The most viewed uploads on the channel."]
  };
  function tab(name) {
    const [list, note] = TABS[name];
    $("#grid").innerHTML = list.slice(0, 9).map((v, i) => card(v, i === 0)).join("");
    $("#grid-note").textContent = note;
    $$(".tabs button").forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === name));
  }

  /* ---- stats, links, playlists ---- */
  const st = site.stats;
  $("#stats").innerHTML = [["subscribers", st.subscribers], ["views", st.views], ["videos", st.videos]].map(([k, v]) => `<div><dt>${k}</dt><dd>${short(v)}</dd></div>`).join("");
  $("#stats").title = `YouTube totals on ${day(st.asOf)}`;
  $("#linklist").innerHTML = site.links.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><canvas width="10" height="10" data-icon="${esc(l.icon)}" aria-hidden="true"></canvas><span><b>${esc(l.title)}</b><small>${esc(l.note)}</small></span></a></li>`).join("");
  $("#playlists").innerHTML = site.playlists.map(p => `<li><a href="https://www.youtube.com/playlist?list=${esc(p.id)}" target="_blank" rel="noopener">${esc(p.song)}<span>${esc(p.artist)}</span></a></li>`).join("");
  const ICONS = {
    play: ["..........", ".XXXXXXXX.", "XXXXXXXXXX", "XXXoXXXXXX", "XXXoooXXXX", "XXXoooooXX", "XXXoooXXXX", "XXXoXXXXXX", ".XXXXXXXX.", ".........."],
    note: ["....XXXXXX", "....XXXXXX", "....X....X", "....X....X", "....X....X", "....X....X", "..ooX..ooX", ".oooX.oooX", ".oooX.oooX", "..oo...oo."],
    pad: ["..........", "..........", ".XXXXXXXX.", "XXoXXXXoXX", "XoooXXoXoX", "XXoXXXXoXX", "XXXXXXXXXX", "XXX....XXX", "XX......XX", ".........."],
    bell: ["....XX....", "...XXXX...", "..XXXXXX..", "..XXXXXX..", "..XXXXXX..", "..XXXXXX..", ".XXXXXXXX.", ".XXXXXXXX.", "..........", "....oo...."],
    tree: ["....XX....", "...XXXX...", "..XXXXXX..", "...XXXX...", "..XXXXXX..", ".XXXXXXXX.", "..XXXXXX..", ".XXXXXXXX.", "....oo....", "....oo...."]
  };
  $$("[data-icon]").forEach(cv => HG.anims.pixel(cv.getContext("2d"), ICONS[cv.dataset.icon] ?? ICONS.play, { X: "#d9a191", o: "#a3224a" }, 0, 0, 1));

  /* ---- S / R / I ---- */
  const mode = { S: false, R: true, I: false };
  let song = setlist[0];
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
    HG.speed = mode.S ? .45 : 1; HG.reverb = mode.R; HG.instrumental = mode.I;
    document.documentElement.style.setProperty("--slow", mode.S ? 2.2 : 1);
    $$("[data-k]").forEach(b => b.setAttribute("aria-pressed", mode[b.dataset.k]));
    HG.audio.applyMode(); showVersion();
  }

  /* ---- loops, pads, effects, animations ---- */
  const LOOPS = [["midnight", "Midnight purple", "Slow pads and soft plucks"], ["drive", "Night drive", "Bass, drums and a neon lead"], ["rain", "Rain window", "Rain with quiet piano notes"]];
  $("#loops").innerHTML = LOOPS.map(([id, name, note]) => `<div class="loop" data-box="${id}"><div class="eq" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--h:${(.3 + (i * 37 % 70) / 100).toFixed(2)};--d:${(.3 + (i * 53 % 40) / 100).toFixed(2)}s"></i>`).join("")}</div><h3>${name}</h3><p>${note}</p><div class="row"><button type="button" class="btn" data-loop="${id}" aria-label="Play ${name}">Play</button><button type="button" class="save" data-saveloop="${id}">Save WAV</button></div></div>`).join("");
  const tint = ["#5c1228", "#4a2480", "#8a1c3c", "#d9a191"];
  const pad = (attr, id, name, i, key) => { const c = tint[(i + (i >> 2)) % 4]; return `<button type="button" class="pad${c === "#d9a191" ? " light" : ""}" style="--c:${c}" data-${attr}="${id}"><b>${name}</b>${key ? `<kbd>${key}</kbd>` : ""}</button>`; };
  const PADS = [["portal", "Portal open", "Q"], ["warp", "Warp", "W"], ["heart", "Heart pop", "E"], ["block", "Block place", "R"], ["drop", "Bass drop", "A"], ["riser", "Riser", "S"], ["glitch", "Glitch", "D"], ["tape", "Tape stop", "F"], ["chime", "Chime", "Z"], ["howl", "Husky howl", "X"], ["impact", "Impact", "C"], ["thunder", "Thunder", "V"]];
  $("#pads").innerHTML = PADS.map(([id, name, key], i) => `<div class="padbox">${pad("sfx", id, name, i, key)}<button type="button" class="save" data-savesfx="${id}" aria-label="Save ${name} as WAV">Save WAV</button></div>`).join("");
  const FX = [["hearts", "Heart burst"], ["warp", "Portal warp"], ["shock", "Shockwave"], ["glitch", "Glitch"], ["embers", "Embers"], ["petals", "Falling hearts"], ["storm", "Lightning"], ["pulse", "Bass pulse"]];
  $("#fx").innerHTML = FX.map(([id, name], i) => `<div class="padbox">${pad("fx", id, name, i + 1)}</div>`).join("");
  $("#anims").innerHTML = Object.entries(HG.anims.list).map(([id, a]) => `<figure><canvas data-anim="${id}" role="img" aria-label="${a.name} pixel animation"></canvas><figcaption>${a.name}${HG.anims.canRecord ? `<button type="button" class="save" data-rec="${id}" aria-label="Save ${a.name} clip">Save clip</button>` : ""}</figcaption></figure>`).join("");
  if (!HG.anims.canRecord) $("#anim-lead").textContent = "Original loops, drawn pixel by pixel.";
  $$("[data-anim]").forEach(cv => HG.anims.mount(cv, cv.dataset.anim));

  function hit(b) { b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); }
  function firePad(b) { hit(b); HG.audio.play(b.dataset.sfx); const r = b.getBoundingClientRect(); if (!HG.calm) HG.vfx.spark(r.x + r.width / 2, r.y + r.height / 2); }

  /* ---- player ---- */
  const dlg = $("#player");
  function open(id) {
    const v = byId.get(id); if (!v) return;
    const url = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
    HG.audio.stopLoop();
    $("#player-title").textContent = v.version ? `${v.song} (${v.version})` : v.title;
    dlg.querySelector("a").href = url;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    f.title = v.title; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin";
    dlg.querySelector(".screen").replaceChildren(f); dlg.showModal();
  }
  const clear = () => dlg.querySelector(".screen").replaceChildren();
  dlg.addEventListener("close", clear);
  dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest("button")) { clear(); dlg.close(); } });

  /* ---- one click handler for everything ---- */
  document.addEventListener("click", async e => {
    const b = e.target.closest("button, a"); if (!b || dlg.contains(b)) return;
    const d = b.dataset;
    if (d.k) { mode[d.k] = !mode[d.k]; applyMode(); HG.audio.play(mode[d.k] ? "on" : "off"); say(`${FULL[d.k]} ${mode[d.k] ? "on" : "off"}`); }
    else if (d.set) { ORDER.forEach(k => { mode[k] = d.set.includes(k); }); applyMode(); HG.audio.play("on"); $("#result button")?.focus(); }
    else if (d.song) { song = setlist[d.song]; showVersion(); HG.audio.play("block"); }
    else if (d.id) open(d.id);
    else if (d.tab) { tab(d.tab); HG.audio.play("tick"); }
    else if (d.loop) HG.audio.loop(d.loop);
    else if (d.sfx) firePad(b);
    else if (d.fx) { hit(b); HG.vfx[d.fx](); }
    else if (d.savesfx || d.saveloop || d.rec) {
      const label = b.textContent; b.disabled = true; b.textContent = d.rec ? "Recording…" : "Saving…";
      try {
        if (d.rec) { if (await HG.anims.record(d.rec) === false) say("Another clip is still recording."); }
        else await (d.savesfx ? HG.audio.saveSfx(d.savesfx) : HG.audio.saveLoop(d.saveloop));
      } catch (err) { console.error(err); say("That file couldn't be saved. Try again."); }
      b.disabled = false; b.textContent = label;
    }
    else if (b.id === "enter") HG.vfx.warp(() => $("#versions").scrollIntoView({ behavior: "instant" }));
    else if (b.id === "gate") { HG.portal.ripple(); if (HG.calm) HG.audio.play("heart"); else { const r = b.getBoundingClientRect(); HG.vfx.hearts(r.x + r.width / 2, r.y + r.height * .47); } }
    else if (b.id === "mute") { HG.audio.setMuted(!HG.audio.muted); HG.audio.play("on"); }
    else HG.audio.play("tick");
  });
  addEventListener("hg-audio", audioUi);
  function audioUi() {
    const m = HG.audio.muted, on = HG.audio.playing;
    $("#mute").textContent = m ? "Sound off" : "Sound on"; $("#mute").setAttribute("aria-pressed", m);
    LOOPS.forEach(([id, name]) => { const p = $(`[data-loop=${id}]`); p.textContent = on === id ? "Stop" : "Play"; p.setAttribute("aria-label", `${p.textContent} ${name}`); $(`[data-box=${id}]`).classList.toggle("on", on === id); });
  }

  let boardOn = false;
  new IntersectionObserver(es => { boardOn = es.at(-1).isIntersecting; }, { threshold: .3 }).observe($("#pads"));
  addEventListener("keydown", e => {
    if (!boardOn || e.repeat || e.ctrlKey || e.metaKey || e.altKey || dlg.open) return;
    const p = PADS.find(p => p[2] === e.key.toUpperCase()); if (p) firePad($(`[data-sfx=${p[0]}]`));
  });

  // Highlight the section on screen.
  const nav = $$(".top nav a");
  const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) nav.forEach(a => a.classList.toggle("here", a.hash === "#" + e.target.id)); }), { rootMargin: "-35% 0px -60% 0px" });
  ["home", "versions", "videos", "links", "sounds", "vfx-lab"].forEach(id => spy.observe(document.getElementById(id)));

  // The big switches do the same job, so hide the small ones beside them.
  // On phones it would also cover the hero buttons.
  const near = new Set(), hide = new IntersectionObserver(es => {
    es.forEach(e => near[e.isIntersecting ? "add" : "delete"](e.target));
    $(".modes").classList.toggle("away", near.has($(".switches")) || (innerWidth <= 800 && near.has($(".hero .row"))));
  });
  hide.observe($(".switches")); hide.observe($(".hero .row"));

  // Motes drift into the portal.
  if (!HG.calm) setInterval(() => {
    if (!HG.portal.visible || document.hidden || dlg.open) return;
    const r = $("#gate").getBoundingClientRect(); HG.vfx.suck(r.x + r.width / 2, r.y + r.height * .47, r.width * .46);
  }, 150);

  tab("hot"); applyMode(); audioUi();
})();
