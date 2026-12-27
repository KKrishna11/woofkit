# Woofkit

Dog stickers and memes, collected by mood. 1,204 of them. Search, copy one, send it, or take a whole mood as a WhatsApp sticker pack.

Live: **https://kkrishna11.github.io/woofkit/**

## How it works

A static index, not a media library. Nothing lives here but JSON and the site itself.

- `meta.json` holds the total, the moods and the shard list. `woofs-0.json` and `woofs-1.json` hold the items. Every entry is an id, a real GIPHY title, a mood, tags, a thumbnail (`200w.webp`, about 18 KB), the full URL and creator credit.
- The app loads `meta.json` and the first shard, renders, and pulls the next shard as you scroll. A search fetches the rest in the background and searches everything.
- Shards are fetched with the browser's default cache policy, with one cache-busted retry if a request fails. A shard that still fails does not stop the others: the grid fills with what did load and the app says how many pages were missing.
- Images come from GIPHY's CDN, which sends `access-control-allow-origin: *`, so copy, canvas resize, the share sheet and pack building all work without us hosting a byte.
- No accounts, no backend, no analytics, no counters. Nothing on the site writes to a server.

## The index

Every item was checked on its own, not by query, and then looked at. `scripts/harvest-dogs.mjs` pulled ids from GIPHY's search pages for 118 dog queries and kept a result only when the search page's own title named a dog. `scripts/verify-dogs.mjs` re-checked all 1,284 survivors one by one against the title GIPHY serves for that exact gif: 1,237 passed, 47 dropped. Two more filters ran after that. Thirteen whose title named a cat as well as a dog were dropped as ambiguous, and every mood grid was rendered as a numbered contact sheet and looked at tile by tile, which removed 22 more: cats the title had mislabelled as dogs, frames with no animal in them, blank thumbnails and non-animal graphics. `data/drops.json` in the build folder records each one with its mood, cell number, id, title and reason. No cat item is reused here.

Per mood: Happy 115, Funny 148, Love 89, Sad 87, Angry 80, Sleepy 90, Confused 96, Hype 77, Reactions 100, Cute 145, Meme dogs 177. That is thinner than the cat site on purpose: one honest harvest pass, not a padded index. It widens by adding queries and running the same scripts again.

## Files

```
index.html            landing page
app.html              the collection app
support.html          tip jar page
privacy.html          legal pages: privacy, terms, disclaimer, takedown
config.js             the one file you edit: tip link
lib.js                data loading, copy, download, share, pack building
app.js                the grid, the sheet, the pack tray
land.js               landing page covers and tilt
style.css             everything visual
meta.json             total, moods, shard list
woofs-N.json          the index shards
packs.json            the curated pack sets
scripts/              harvest, verify and build scripts
.github/workflows/deploy.yml  publishes the repo root to Pages
```

## Packs

Built in the browser to WhatsApp's published limits: 3 to 30 stickers per pack, every sticker exactly 512x512 WebP under 100 KB, tray icon 96x96 under 50 KB. A browser cannot re-encode an animation, so pack stickers are stills; the animated originals stay animated on the site.

## Config

```js
support: { upi: 'upi://pay?pa=you@bank&pn=Your%20Name' }
```

One slot, one button on `support.html`. Leave it empty and the page says the link is coming soon instead of showing a button that does nothing.

## Deploy

GitHub Actions on every push to main, and by hand from the Actions tab. No build step, no dependencies.

## Credit and terms

Images stay on GIPHY's CDN; every sticker sheet names the creator where GIPHY gives one and links back to the original. Anything that does not allow hotlinking is not indexed. If a creator wants something removed, use the takedown page.
