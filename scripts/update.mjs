// Refreshes data/videos.js from YouTube's public feeds. No API key needed.
// Videos already in the file are kept, so the song list grows over time.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const OUT = new URL("../data/videos.js", import.meta.url);
await import("../data/site.js");
await import("../data/videos.js");
const site = globalThis.HG_SITE;
const pool = new Map(globalThis.HG_VIDEOS.videos.map(v => [v.id, v]));

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = s => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (m, d, h, n) =>
  d ? String.fromCodePoint(+d) : h ? String.fromCodePoint(parseInt(h, 16)) : ENT[n] ?? m);

export function parseFeed(xml) {
  return xml.split("<entry>").slice(1).map(e => {
    const get = re => e.match(re)?.[1] ?? "";
    const v = {
      id: get(/<yt:videoId>([\w-]{11})</),
      title: decode(get(/<title>([^<]*)</)),
      date: get(/<published>(\d{4}-\d\d-\d\d)/),
      views: Number(get(/<media:statistics views="(\d+)"/)) || 0
    };
    const artist = decode(get(/Original artist: *([^\n<]+)/)).trim();
    if (artist) v.artist = artist;
    return v;
  }).filter(v => v.id && v.title);
}

const key = site.channelId.slice(2);
const feeds = [
  `channel_id=${site.channelId}`,
  `playlist_id=UULP${key}`, // most viewed videos
  ...site.playlists.map(p => `playlist_id=${p.id}`)
];

let ok = 0;
for (const q of feeds) {
  try {
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?${q}`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    for (const v of parseFeed(await r.text())) {
      const old = pool.get(v.id);
      // Feeds can disagree by a few minutes, so keep the higher count.
      pool.set(v.id, { ...old, ...v, views: Math.max(v.views, old?.views ?? 0) });
    }
    ok++;
  } catch (err) {
    console.warn(`Skipped ${q}: ${err.message}`);
  }
}
if (!ok) { console.error("No feed could be read. The old data was kept."); process.exit(1); }

const videos = [...pool.values()].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
const text = "// Written by scripts/update.mjs. Do not edit by hand.\nglobalThis.HG_VIDEOS = {\"videos\":[\n"
  + videos.map(v => JSON.stringify(v)).join(",\n") + "\n]};\n";
if (text !== await readFile(OUT, "utf8")) await writeFile(OUT, text);
console.log(`${videos.length} videos from ${ok}/${feeds.length} feeds -> ${fileURLToPath(OUT)}`);
