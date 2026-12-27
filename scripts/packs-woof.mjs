#!/usr/bin/env node
/* Builds woofkit's packs.json: one ready-made pack per mood.
   A pack is a set someone would want whole, not 9 sequential items off a shard.
   Membership is the item's own mood, so a pack can never fill with strangers from
   another theme: if a mood cannot field 3 clean stickers, its pack is skipped. */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.argv[2] || '.');
const DATA = fs.existsSync(path.join(ROOT, 'data')) ? path.join(ROOT, 'data') : ROOT;

const PER_PACK = 9;          // 3..30 is WhatsApp's range; 9 reads as a set

const THEMES = [
  { id: 'happy', name: 'Good mood', blurb: 'Tail wag energy.' },
  { id: 'funny', name: 'Dog chaos', blurb: 'Derp, zoomies, perfect timing.' },
  { id: 'love', name: 'Puppy love', blurb: 'Kisses and cuddles.' },
  { id: 'sad', name: 'Sad pup', blurb: 'For the heavy days.' },
  { id: 'angry', name: 'Grumpy dog', blurb: 'Bark first, think later.' },
  { id: 'sleepy', name: 'Nap time', blurb: 'Curl up, yawn, repeat.' },
  { id: 'confused', name: 'Head tilt', blurb: 'No idea what is happening.' },
  { id: 'hype', name: 'Zoomies', blurb: 'Let us go, right now.' },
  { id: 'reactions', name: 'Reaction dogs', blurb: 'Yes, no, ok.' },
  { id: 'cute', name: 'Cute pups', blurb: 'Puppies and bleps.' },
  { id: 'memes', name: 'Meme dogs', blurb: 'The ones with text on them.' },
  { id: 'food', name: 'Snack time', blurb: 'Begging, chewing, crumbs.' },
  { id: 'travel', name: 'Road trip', blurb: 'Car windows and new smells.' },
  { id: 'money', name: 'Payday', blurb: 'Broke dog, rich dog.' },
  { id: 'goals', name: 'Big goals', blurb: 'Grind, win, good boy.' },
  { id: 'jokes', name: 'Group chat jokes', blurb: 'Laugh, troll, chaos.' },
];

const files = fs.readdirSync(DATA).filter((f) => /^items-\d+\.json$/.test(f));
if (!files.length) throw new Error('no items-*.json in ' + DATA);
const items = files.flatMap((f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')));

const NOISE = /for iOS & Android|Sticker by |\| GIPHY/;   // GIPHY marketing titles are not dogs
const seen = new Set();
const pool = items.filter((it) => {
  if (!it || !it.id || seen.has(it.id) || !it.s || !it.f) return false;
  if (NOISE.test(it.t || '')) return false;
  seen.add(it.id);
  return true;
});

const used = new Set();
const packs = [];

for (const theme of THEMES) {
  const ranked = pool
    .filter((it) => it.c === theme.id)
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  if (ranked.length < 3) { console.warn(`skip ${theme.id}: only ${ranked.length} matches`); continue; }
  const picks = [];
  for (const pass of [0, 1]) {                 // prefer stickers not already used in another pack
    for (const it of ranked) {
      if (picks.length >= PER_PACK) break;
      if (picks.some((p) => p.id === it.id)) continue;
      if (pass === 0 && used.has(it.id)) continue;
      picks.push(it);
    }
  }
  picks.forEach((p) => used.add(p.id));
  packs.push({
    id: theme.id,
    name: theme.name,
    blurb: theme.blurb,
    count: picks.length,
    cover: picks[0].s,
    items: picks.map(({ id, t, c, tags, s, f, u, by }) => ({ id, t, c, tags, s, f, u, by })),
  });
}

const out = { built: new Date().toISOString().slice(0, 10), total_items: pool.length, packs };
fs.writeFileSync(path.join(DATA, 'packs.json'), JSON.stringify(out));
const kb = (fs.statSync(path.join(DATA, 'packs.json')).size / 1024).toFixed(1);
console.log(`${packs.length} packs, ${kb} KB -> ${path.join(DATA, 'packs.json')}`);
for (const p of packs) console.log(`  ${p.id.padEnd(11)} ${String(p.count).padStart(2)} stickers  ${p.name} — ${p.items.slice(0, 3).map((i) => i.t).join(' / ')}`);
