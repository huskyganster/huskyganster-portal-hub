# Huskyganster portal hub

A pixel dungeon for everything Huskyganster, in wine red, midnight purple, dark purple and rose gold.

## How it works

1. **The portal**: a live heart-shaped portal. Press Enter portal.
2. **The hall**: six dungeon doors. They open a crack when you point at them and swing open when you click.
3. **The rooms**: YouTube, Remixes, Playlists, Gaming, TikTok and Linktree. Go back to the hall any time with the button, the browser's Back button or Escape.

Ambient music plays in the background, and clicks, doors and room changes have their own sounds and effects. All audio is made in code, so there are no samples in it.

Browsers block sound until a visitor's first click, tap or key press. The site tries to play straight away; if the browser says no, the music starts on that first press, which is Enter portal at the latest.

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
| Doors: names, order, colours, effects | `ROOMS` at the top of `js/main.js` |
| Music and SFX | `js/audio.js` |
| Screen effects | `js/vfx.js` |
| Pixel scenes and door art | `js/anims.js` |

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
