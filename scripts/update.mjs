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
// YouTube turns away requests that come close together (GitHub's computers get about one through per pause),
// so ask for one list every 15 seconds, newest uploads first, and come back later for the refused ones.
const wait = ms => new Promise(r => setTimeout(r, ms));
const results = [], ROUNDS = 4, GAP = 15000, stopAt = Date.now() + 8 * 60000; // eight minutes at most
let todo = [...jobs].sort((a, b) => b[0].startsWith("channel_id") - a[0].startsWith("channel_id")), asked = 0;
for (let round = 1; todo.length && round <= ROUNDS && Date.now() < stopAt; round++) {
  const refused = [];
  for (const [q, into] of todo) {
    if (Date.now() > stopAt) { refused.push([q, into]); continue; }
    if (asked++) await wait(GAP);
    try {
      const r = await fetch(`https://www.youtube.com/feeds/videos.xml?${q}`, { signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      results.push([parseFeed(await r.text()), into]);
    } catch {
      refused.push([q, into]);
    }
  }
  console.log(`Round ${round}: ${todo.length - refused.length} of ${todo.length} lists read`);
  todo = refused;
}
for (const [q] of todo) console.warn(`Skipped ${q}: YouTube kept refusing it. Its old data was kept.`);
const good = results;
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

// Roblox: public counts and a saved copy of the avatar. A failure here keeps the old files.
try {
  const id = site.roblox.match(/users\/(\d+)/)[1];
  const get = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`HTTP ${r.status} from ${new URL(url).host}`); return r; };
  const json = async url => (await get(url)).json();
  const count = kind => json(`https://friends.roblox.com/v1/users/${id}/${kind}/count`).then(d => { if (!Number.isInteger(d.count)) throw new Error(`no ${kind} count`); return d.count; });
  const [user, friends, followers, following, shot] = await Promise.all([
    json(`https://users.roblox.com/v1/users/${id}`), count("friends"), count("followers"), count("followings"),
    json(`https://thumbnails.roblox.com/v1/users/avatar?userIds=${id}&size=420x420&format=Png&isCircular=false`)
  ]);
  const data = { friends, followers, following, since: user.created.slice(0, 4) };
  await writeFile(new URL("../data/roblox.js", import.meta.url), `// Written by scripts/update.mjs. Do not edit by hand.\nglobalThis.HG_ROBLOX = ${JSON.stringify(data)};\n`);
  const pic = new URL(shot.data[0].imageUrl);
  if (pic.protocol !== "https:" || !pic.hostname.endsWith(".rbxcdn.com")) throw new Error("unexpected avatar address");
  const bytes = Buffer.from(await (await get(pic.href)).arrayBuffer());
  if (bytes.readUInt32BE(0) !== 0x89504e47) throw new Error("avatar is not a PNG");
  await writeFile(new URL("../assets/roblox-avatar.png", import.meta.url), bytes);
  console.log(`Roblox: ${friends} friends, ${followers} followers, avatar ${bytes.length} bytes`);
} catch (err) { console.warn(`Roblox kept as it was: ${err.message}`); }
