#!/usr/bin/env node
/* Woofkit harvester. Same shape as the cat pipeline: pull ids from GIPHY's
   public search pages, keep the search page's own alt text as the title, and
   only keep a result when that title actually names a dog. Nothing is reused
   from the cat index.
   Writes data/raw.json as { id, t, c, tags, q }. */
import fs from 'node:fs';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const DOG = /\b(dog|dogs|puppy|puppies|pup|pups|doggo|doggos|doggy|doge|canine|woof|bork|boof|labrador|lab|retriever|golden retriever|husky|poodle|beagle|bulldog|shiba|shiba inu|terrier|spaniel|pug|pugs|corgi|dachshund|shepherd|chihuahua|pomeranian|rottweiler|doberman|dane|bernard|samoyed|akita|malamute|boxer|collie|dalmatian|greyhound|whippet|schnauzer|maltese|bichon|papillon|basenji|shih tzu|havanese|newfoundland|mastiff|dingo|wolfhound|good boy|good girl)\b/i;

const MOODS = {
  happy: ['happy dog', 'excited dog', 'dog smile', 'dog tail wag', 'yay dog', 'proud dog', 'joyful dog', 'dog sunshine', 'happy puppy', 'dog celebrating'],
  funny: ['funny dog', 'derp dog', 'silly dog', 'dog fail', 'goofy dog', 'dog chaos', 'weird dog', 'dog oops', 'funny puppy', 'dog bruh', 'cringe dog', 'dog zoomies fail'],
  love: ['love dog', 'dog kiss', 'dog cuddle', 'dog hug', 'valentine dog', 'dog heart', 'dog affection', 'puppy love', 'dog sweet', 'dog love you'],
  sad: ['sad dog', 'crying dog', 'dog tears', 'alone dog', 'dog miss you', 'sorry dog', 'upset dog', 'sad puppy', 'dog sad face', 'lonely dog'],
  angry: ['angry dog', 'mad dog', 'grumpy dog', 'dog growl', 'dog rage', 'annoyed dog', 'furious dog', 'dog bark', 'angry puppy', 'dog nope'],
  sleepy: ['sleepy dog', 'sleeping dog', 'tired dog', 'dog nap', 'dog yawn', 'dog bed', 'morning dog', 'monday dog', 'dog wake up', 'lazy dog'],
  confused: ['confused dog', 'dog what', 'dog huh', 'dog thinking', 'dog head tilt', 'unsure dog', 'dog really', 'dog shrug', 'puzzled dog', 'dog question'],
  hype: ['dancing dog', 'party dog', 'dog vibing', 'dog zoomies', 'hype dog', 'dog energy', 'dog dance', 'excited puppy', 'dog celebrate', 'dog jumping'],
  reactions: ['dog reaction', 'dog yes', 'dog no', 'dog ok', 'dog thumbs up', 'dog please', 'dog thanks', 'dog hi', 'dog bye', 'dog same', 'dog mood', 'dog side eye'],
  cute: ['cute dog', 'puppy', 'puppies', 'dog blep', 'dog paws', 'tiny dog', 'fluffy dog', 'baby dog', 'chonky dog', 'dog tongue', 'cute puppy', 'dog ears'],
  memes: ['dog meme', 'doge', 'dog meme face', 'dog meme funny', 'dog meme work', 'dog meme monday', 'dog meme love', 'dog meme sad', 'dog meme angry', 'dog meme happy', 'dog meme confused', 'dog meme sleepy', 'dog meme reaction', 'no thoughts dog', 'dog meme template', 'dog meme what', 'dog meme no', 'dog meme yes', 'dog meme help', 'dog meme tired', 'dog meme coffee', 'dog meme friday', 'dog meme weekend', 'dog meme gym', 'dog meme money', 'dog meme food', 'dog meme relatable', 'dog meme awkward', 'dog meme proud', 'dog meme bored'],
};

const clean = (t) => String(t || '')
  .replace(/^GIPHY Logo$/i, '')
  .replace(/\s*-\s*Find\s*&\s*Share on GIPHY\s*$/i, '')
  .replace(/\s+GIF by .*$/i, '')
  .replace(/\s*GIF\s*$/i, '')
  .replace(/\s+/g, ' ')
  .trim();

function extract(html) {
  const out = [];
  const re = /<img[^>]*src="https:\/\/media\d?\.giphy\.com\/media\/(?:v1\.[^/"]+\/)?([A-Za-z0-9]{6,})\/[^"]*"[^>]*>/g;
  let m;
  while ((m = re.exec(html))) {
    const alt = (m[0].match(/alt="([^"]*)"/) || [])[1] || '';
    out.push({ id: m[1], alt });
  }
  return out;
}

async function get(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA } });
      if (res.status === 429 || res.status >= 500) { await sleep(2000 * (i + 1)); continue; }
      if (!res.ok) return null;
      return res;
    } catch { await sleep(900 * (i + 1)); }
  }
  return null;
}

const items = new Map();
try { for (const it of JSON.parse(fs.readFileSync('data/raw.json', 'utf8'))) items.set(it.id, it); } catch {}
const done = new Set();
try { for (const q of JSON.parse(fs.readFileSync('data/queries-done.json', 'utf8'))) done.add(q); } catch {}

const report = {};
for (const [mood, queries] of Object.entries(MOODS)) {
  let added = 0, scanned = 0, notDog = 0;
  for (const q of queries) {
    const key = mood + '|' + q;
    if (done.has(key)) continue;
    const slug = q.trim().toLowerCase().replace(/\s+/g, '-');
    const res = await get('https://giphy.com/search/' + encodeURIComponent(slug));
    if (!res) { console.log('  ! fetch failed: ' + q); continue; }
    const html = await res.text();
    for (const { id, alt } of extract(html)) {
      scanned++;
      const title = clean(alt);
      if (!title || !DOG.test(title)) { notDog++; continue; }
      if (items.has(id)) continue;
      items.set(id, {
        id,
        t: title.slice(0, 80),
        c: mood,
        tags: [...new Set([mood, ...q.split(/\s+/).filter((w) => w.length > 2)])].slice(0, 8),
        q,
        by: 'GIPHY',
        u: 'https://giphy.com/gifs/' + id,
        s: 'https://media.giphy.com/media/' + id + '/200w.webp',
        f: 'https://media.giphy.com/media/' + id + '/giphy.webp',
      });
      added++;
    }
    done.add(key);
    fs.writeFileSync('data/queries-done.json', JSON.stringify([...done]));
    fs.writeFileSync('data/raw.json', JSON.stringify([...items.values()]));
    await sleep(300);
  }
  report[mood] = { added, scanned, notDog };
  console.log(mood.padEnd(10) + ' +' + added + '  (scanned ' + scanned + ', not-a-dog ' + notDog + ')');
}
console.log('raw.json:', items.size, 'items');
console.log(JSON.stringify(report));
