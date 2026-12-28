# Huskyganster portal hub

An animated home for everything Huskyganster: remixes, links, sounds, SFX, VFX and pixel animations, in wine red, midnight purple, dark purple and rose gold.

## What's in it

- **Heart portal**: a live pixel shader shaped like the channel avatar. Tap it.
- **Versions**: pick a song and flip S (slowed), R (reverb) and I (instrumental) to get that exact video. The switches also change the site's speed, echo and loops.
- **Videos**: popular recent, newest and all-time, played on the page.
- **Links**: YouTube, TikTok, gaming channel, Linktree and every "All Versions" playlist.
- **Sounds and SFX**: 3 loops and 12 one-shots, made in code. Each one saves as a WAV.
- **VFX lab**: 8 full-screen effects.
- **Pixel animations**: 6 loops that save as five-second clips.

## Open it

Double-click `index.html`, or run a local server so videos can play on the page (YouTube blocks its player on plain files):

```
npm start
```

Then open http://localhost:4173. There is nothing to install besides Node.js.

## Change things

| To change | Edit |
| --- | --- |
| Links, playlists, channel totals | `data/site.js` |
| Colours | the `:root` block in `css/style.css` |
| Loops and SFX | `js/audio.js` |
| Screen effects | `js/vfx.js` |
| Pixel animations | `js/anims.js` |

New uploads titled like `Song name (S+R)` join the version switches once a song has two versions.

## Refresh the videos

```
npm run update
```

This reads YouTube's public feeds, so it needs no API key. Subscriber, view and video totals are not in those feeds; change them in `data/site.js`.

## Put it online

1. Make the repository public (GitHub Pages needs this on the free plan).
2. In Settings > Pages, set Source to **GitHub Actions**.
3. In Settings > Secrets and variables > Actions > Variables, add `PAGES_ENABLED` with the value `true`.
4. Run the **Update videos and publish site** workflow. After that it refreshes twice a day.

## Credits

Songs belong to their original artists; the remixes are fan edits. Fonts are Pixelify Sans and Figtree, under the SIL Open Font License (see `assets/fonts`).
