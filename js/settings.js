// v1.1.0  The Settings bar: music, SFX, VFX and Aurora. Choices are kept for the next visit.
(() => {
  const HG = globalThis.HG, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const bar = $("#settings-bar"), panel = $("#settings-panel");
  function paint() {
    const s = HG.settings;
    for (const k of ["music", "sfx"]) { $(`#set-${k}`).value = s[k]; $(`#out-${k}`).textContent = s[k] ? `${s[k]}%` : "Off"; $(`#set-${k}`).style.setProperty("--fill", `${s[k]}%`); }
    $$("[data-vfx]").forEach(b => b.setAttribute("aria-pressed", b.dataset.vfx === s.vfx));
    $$("[data-helper]").forEach(b => b.setAttribute("aria-pressed", (b.dataset.helper === "on") === s.aurora));
  }
  function set(change) {
    Object.assign(HG.settings, change);
    try { localStorage.setItem("hg-settings", JSON.stringify(HG.settings)); } catch {}
    if (HG.settings.vfx === "off") HG.vfx.stop();
    HG.audio.levels(); paint(); dispatchEvent(new CustomEvent("hg-settings"));
  }
  function toggle(open = panel.hidden) {
    if (open === !panel.hidden) return;
    panel.hidden = !open; bar.setAttribute("aria-expanded", open); bar.textContent = open ? "Close settings" : "Settings";
    dispatchEvent(new CustomEvent("hg-floor"));
  }
  bar.addEventListener("click", () => toggle());
  $("#set-music").addEventListener("input", e => set({ music: +e.target.value }));
  $("#set-sfx").addEventListener("input", e => set({ sfx: +e.target.value }));
  $("#set-sfx").addEventListener("change", () => HG.audio.play("heart")); // a sample at the new level
  $$("[data-vfx]").forEach(b => b.addEventListener("click", () => set({ vfx: b.dataset.vfx })));
  $$("[data-helper]").forEach(b => b.addEventListener("click", () => set({ aurora: b.dataset.helper === "on" })));
  $("#settings-reset").addEventListener("click", () => set({ ...HG.DEFAULTS }));
  // Esc closes this panel before it does anything else.
  addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden && !$("#player").open) { e.stopImmediatePropagation(); toggle(false); bar.focus(); } });
  document.addEventListener("pointerdown", e => { if (!panel.hidden && !e.target.closest("#settings, #aurora, #bubble")) toggle(false); });
  HG.inGame = () => !!(HG.game?.active || HG.arcade?.active); // a mini game has the screen
  HG.settingsUi = { toggle, get height() { return $("#settings").offsetHeight; } };
  paint();
})();
