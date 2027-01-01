# Huskyganster portal hub

A pixel dungeon for everything Huskyganster, in wine red, midnight purple, dark purple and rose gold.

## How it works

1. **The portal**: a live heart-shaped portal. Press Enter portal.
2. **The hall**: seven dungeon doors, Aurora's small one and a staircase. They open a crack when you point at them and swing open when you click.
3. **The rooms**: YouTube, TikTok, Roblox, Discord, About me, Linktree, Aurora's room, her garage and the 2nd floor, where one door is still under construction and the other leads to the Code room. YouTube is a second hall with two doors: Music (videos, remixes and playlists) and Gaming. The Back button and Escape go up one level.

**Settings** sits at the bottom of every screen: music and SFX volume, VFX (full, less, off) and Aurora on or off. Choices are kept in the visitor's browser.

**Aurora** is a sleepy goth mechanic who roams the rooms. Tap her to feed her or ask for help; she walks visitors to the room they asked for. Her lines are pre-written, there is no AI behind her.

**Every room has its own game**, behind the Play button in that room. Best scores are kept in the visitor's browser.

| Room | Game |
| --- | --- |
| Music | Beat drop: hit the notes on the beat |
| Gaming | Glitch hunters: arcade shooter with a boss |
| TikTok | Doom scroll: tap good clips, skip bad ones |
| Roblox | Mega obby: one long level with ten checkpoints |
| Discord | Text storm: dodge messages for 60 seconds |
| About me | Fetch: catch the ball as the husky |
| Linktree | Link up: turn the links to join the chain |
| Aurora's room | Music box: repeat the tune |
| Garage | Night drive: dodge freeway traffic through five biomes |

Night drive keys: W gas, S brake, A and D steer, Space or N nitro. Escape leaves any game, and opening Settings pauses it.

**Play with me**, in Aurora's menu, opens a side-scrolling hall with a door to every game in the table above, each showing the best score. Walk to a door and press W to go in. The last door, Adventure, leads to seven platform levels: collect hearts and reach the portal. Keys: A and D (or arrows) to move, W or Space to jump, S to duck or drop through thin platforms, Escape to leave. Phones get a round joystick and a jump button. Each level has its own rules and music. Best hearts and time are kept in the visitor's browser.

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
| Links, playlists, channel totals, About me text | `data/site.js` |
| Colours | the `:root` block in `css/style.css` |
| Doors: names, order, colours, effects | `ROOMS` at the top of `js/main.js` |
| Music and SFX | `js/audio.js` |
| Screen effects | `js/vfx.js` |
| Pixel scenes and door art | `js/anims.js` |
| Aurora: look, lines, food, questions | `js/aurora.js` |
| Mini game: levels, rules, art | `js/game.js`; the levels are in `js/levels.js`. Run `npm test` after changing one: it plays them all and checks that every heart can be reached |
| Aurora's room | `js/room.js` |
| Garage, and the props on the 2nd floor | `js/places.js`; the unfinished door is the `works` kind in `js/anims.js` |
| Code room lists | `code` in `data/site.js`: `made` and `next`, both empty for now |
| Room games | `js/games.js`; the shared controls, score and panels are in `js/arcade.js` |
| Traffic racer | `js/racer.js` |
| Lullaby and level music | `js/scores.js` |
| Aurora's sprite sheet | `assets/aurora.webp`, 8 frames across, 16 rows, 112x122 each |
| Aurora in pajamas, for her room | `assets/aurora-pajamas.webp`, the same frames in the same places. Asleep in bed is drawn in `js/room.js` |
| Settings bar | `js/settings.js`, defaults in `js/portal.js` |

New uploads titled like `Song name (S+R)` join the version switches once a song has two versions.

## Refresh the videos and Roblox profile

```
npm run update
```

This reads YouTube's public feeds and Roblox's public profile data (counts and avatar), so it needs no API key. Subscriber, view and video totals are not in those feeds; change them in `data/site.js`.

## Put it online

1. Make the repository public (GitHub Pages needs this on the free plan).
2. In Settings > Pages, set Source to **GitHub Actions**.
3. In Settings > Secrets and variables > Actions > Variables, add `PAGES_ENABLED` with the value `true`.
4. Run the **Update videos and publish site** workflow. After that it refreshes twice a day.

## Credits

Songs belong to their original artists; the remixes are fan edits. Fonts are Pixelify Sans and Figtree, under the SIL Open Font License (see `assets/fonts`).
