# Woofkit

Dog stickers and memes, collected by mood. 3,214 of them. Search, copy one, send it, or take a whole mood as a WhatsApp sticker pack.

Live: **https://kkrishna11.github.io/woofkit/**

## How it works

A static index, not a media library. Nothing lives here but JSON and the site itself.

- `meta.json` holds the total, the moods and the shard list. `woofs-0.json` through `woofs-3.json` hold the items, 900 per shard. Every entry is an id, a real GIPHY title, a mood, tags, a thumbnail (`200w.webp`, about 18 KB), the full URL and creator credit.
- The app loads `meta.json` and the first shard, renders, and pulls the next shard as you scroll. A search fetches the rest in the background and searches everything.
- Shards are fetched with the browser's default cache policy, with one cache-busted retry if a request fails. A shard that still fails does not stop the others: the grid fills with what did load and the app says how many pages were missing.
- Images come from GIPHY's CDN, which sends `access-control-allow-origin: *`, so copy, canvas resize, the share sheet and pack building all work without us hosting a byte.
- No accounts, no backend, no analytics, no counters. Nothing on the site writes to a server.

## The index

Every item was checked on its own, not by query, and then looked at.

`scripts/harvest-dogs.mjs` pulled ids from GIPHY's search pages for 538 dog queries and kept a result only when the search page's own title named a dog: moods, 34 breeds crossed with moods, the named meme dogs, and the food, travel, money, goals and jokes families. GIPHY search pages do not paginate, so breadth comes from distinct queries, not from depth inside one. That pass returned 3,771 title-verified dogs. 2,534 of them were new against the 1,237 already shipped; the rest were the existing set.

`scripts/verify-dogs.mjs` re-checks each survivor against the title GIPHY serves for that exact gif.

Then every mood grid was rendered as a numbered contact sheet and looked at tile by tile, 23 sheets this pass, drawn on a middle frame so an animation is not mistaken for a blank. That removed 535: cats and other animals the title had mislabelled, frames with no dog in them, text cards and graphics, rooms, streets and beaches with nobody in them. `drops.json` records every one of the 557 drops from both passes with its id, title and reason, so nothing disappears silently.

Per mood: Happy 499, Funny 378, Cute 356, Memes 335, Reactions 222, Sleepy 219, Confused 200, Angry 199, Travel 151, Food 124, Goals 101, Love 95, Sad 89, Hype 84, Jokes 83, Money 79.

A thin mood stays thin. Where a query family ran dry the count above is what survived, not a padded number.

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
drops.json            every item removed by the eyeball pass, with its reason
scripts/              harvest, verify and build scripts
.github/workflows/deploy.yml  publishes the repo root to Pages
```

## Packs

Sixteen packs, one per mood. Membership is the item's own mood, so a pack cannot fill with stickers from another theme; a mood that cannot field three clean stickers gets no pack rather than a padded one.

Built in the browser to WhatsApp's published limits: 3 to 30 stickers per pack, every sticker exactly 512x512 WebP under 100 KB, tray icon 96x96 under 50 KB. A browser cannot re-encode an animation, so pack stickers are stills; the animated originals stay animated on the site.

## Credits

Every gif belongs to its creator, credited on the sticker sheet and linked back to its GIPHY page. Takedown requests: use the takedown page.
