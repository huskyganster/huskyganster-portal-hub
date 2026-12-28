// Refreshes data/videos.js from YouTube's public feeds. No API key needed.
// Videos already in the file are kept, so the song list grows over time.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const OUT = new URL("../data/videos.js", import.meta.url);
await import("../data/site.js");
await import("../data/videos.js");
const site = globalThis.HG_SITE;
const pool = new Map(globalThis.HG_VIDEOS.videos.map(v => [v.id, v]));
const games = new Map((globalThis.HG_VIDEOS.games ?? []).map(v => [v.id, v]));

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

const top = id => `playlist_id=UULP${id.slice(2)}`; // a channel's most viewed videos
const jobs = [
  ...[`channel_id=${site.channelId}`, top(site.channelId), ...site.playlists.map(p => `playlist_id=${p.id}`)].map(q => [q, pool]),
  ...[`channel_id=${site.gamingId}`, top(site.gamingId)].map(q => [q, games])
];
const results = await Promise.all(jobs.map(async ([q, into]) => {
  try {
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?${q}`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return [parseFeed(await r.text()), into];
  } catch (err) { console.warn(`Skipped ${q}: ${err.message}`); return null; }
}));
const good = results.filter(Boolean);
if (!good.length) { console.error("No feed could be read. The old data was kept."); process.exit(1); }
for (const [list, into] of good) for (const v of list) {
  const old = into.get(v.id);
  // Feeds can disagree by a few minutes, so keep the higher count.
  into.set(v.id, { ...old, ...v, views: Math.max(v.views, old?.views ?? 0) });
}
const rows = m => [...m.values()].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)).map(v => JSON.stringify(v)).join(",\n");
const text = `// Written by scripts/update.mjs. Do not edit by hand.\nglobalThis.HG_VIDEOS = {"videos":[\n${rows(pool)}\n],"games":[\n${rows(games)}\n]};\n`;
if (text !== await readFile(OUT, "utf8")) await writeFile(OUT, text);
console.log(`${pool.size} videos and ${games.size} gaming videos from ${good.length}/${jobs.length} feeds -> ${fileURLToPath(OUT)}`);
