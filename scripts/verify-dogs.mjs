#!/usr/bin/env node
/* Woofkit per-item verification. One oEmbed call per item: the title GIPHY
   itself serves for that gif has to name a dog, or the item does not enter the
   index. Resumable through data/verified.json. */
import fs from 'node:fs';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DOG = /\b(dog|dogs|puppy|puppies|pup|pups|doggo|doggos|doggy|doge|canine|woof|bork|boof|labrador|lab|retriever|golden retriever|husky|poodle|beagle|bulldog|shiba|shiba inu|terrier|spaniel|pug|pugs|corgi|dachshund|shepherd|chihuahua|pomeranian|rottweiler|doberman|dane|bernard|samoyed|akita|malamute|boxer|collie|dalmatian|greyhound|whippet|schnauzer|maltese|bichon|papillon|basenji|shih tzu|havanese|newfoundland|mastiff|dingo|wolfhound|good boy|good girl)\b/i;

const raw = JSON.parse(fs.readFileSync('data/raw.json', 'utf8'));
let done = {};
try { done = JSON.parse(fs.readFileSync('data/verified.json', 'utf8')); } catch {}

const clean = (t) => String(t || '').replace(/\s+GIF by .*$/i, '').replace(/\s*GIF\s*$/i, '').replace(/\s+/g, ' ').trim();

async function oembed(id) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch('https://giphy.com/services/oembed?url=' + encodeURIComponent('https://giphy.com/gifs/' + id), { headers: { 'user-agent': UA } });
      if (r.status === 429 || r.status >= 500) { await sleep(1200 * (i + 1)); continue; }
      if (!r.ok) return null;
      return await r.json();
    } catch { await sleep(600 * (i + 1)); }
  }
  return null;
}

let checked = 0, passed = 0, failed = 0, missing = 0;
const todo = raw.filter((it) => done[it.id] === undefined);
let cursor = 0;
async function worker() {
  while (cursor < todo.length) {
    const it = todo[cursor++];
    const d = await oembed(it.id);
    if (!d) { done[it.id] = { ok: false, why: 'no-oembed' }; missing++; }
    else {
      const title = clean(d.title || '');
      const ok = DOG.test(title);
      done[it.id] = { ok, t: title.slice(0, 100) };
      if (ok) passed++; else failed++;
    }
    checked++;
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
fs.writeFileSync('data/verified.json', JSON.stringify(done));
const total = Object.keys(done).length;
const okTotal = Object.values(done).filter((v) => v.ok).length;
console.log('this run: checked ' + checked + ', passed ' + passed + ', failed ' + failed + ', no-oembed ' + missing);
console.log('cumulative: ' + total + '/' + raw.length + ' checked, ' + okTotal + ' verified dogs');
