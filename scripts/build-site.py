import json, os, re, shutil, subprocess

SRC = '/tmp/sup'
OUT = '/workspace/woofkit/site'
os.makedirs(OUT, exist_ok=True)

PAGES = ['index.html', 'app.html', 'support.html', 'privacy.html', 'terms.html', 'disclaimer.html', 'takedown.html']
ASSETS = ['style.css', 'config.js', 'lib.js', 'app.js', 'land.js', 'support.js', 'legal.js']
BINARY = ['bricolage.woff2', 'inter.woff2']

# ordered phrase replacements, most specific first
PAIRS = [
    ('Meowkit — say it with a cat', 'Woofkit — say it with a dog'),
    ('Say it with a <em>cat</em>.', 'Say it with a <em>dog</em>.'),
    ('Say it with a cat', 'Say it with a dog'),
    ('say it with a cat', 'say it with a dog'),
    ('Cat stickers &amp; memes', 'Dog stickers &amp; memes'),
    ('Cat stickers and memes', 'Dog stickers and memes'),
    ('cat stickers &amp; memes', 'dog stickers &amp; memes'),
    ('the good cat stickers', 'the good dog stickers'),
    ('The good cat stickers', 'The good dog stickers'),
    ('Search cat stickers', 'Search dog stickers'),
    ('cat stickers', 'dog stickers'),
    ('Cat stickers', 'Dog stickers'),
    ('Every cat', 'Every dog'),
    ('tap a cat, copy it', 'tap a dog, copy it'),
    ('Open a cat', 'Open a dog'),
    ('the 3am cat', 'the 3am dog'),
    ('the cat that means it', 'the dog that means it'),
    ('on the cats you want', 'on the dogs you want'),
    ('The cat does the rest.', 'The dog does the rest.'),
    ('Your next reply is a cat.', 'Your next reply is a dog.'),
    ('Find your cat', 'Find your dog'),
    ('person with a cat', 'person with a dog'),
    ('Kittens, bleps and little paws', 'Puppies, bleps and little paws'),
    ('Meme cats', 'Meme dogs'),
    ('meowkit-my-cat-pack', 'woofkit-my-dog-pack'),
    ('Buy the cat', 'Buy the dog'),
    ('buy the cat a treat', 'buy the dog a treat'),
    ('the cat', 'the dog'),
    ('a cat', 'a dog'),
    ('cats did not load', 'dogs did not load'),
    ('of the cats', 'of the dogs'),
    ('these cats', 'these dogs'),
    ('cat person', 'dog person'),
    ('MEOWKIT', 'WOOFKIT'),
    ('Meowkit', 'Woofkit'),
    ('meowkit', 'woofkit'),
    ('cats-', 'woofs-'),
]

# whole words only, so "catch" and "category" survive
WORDS = [
    (r'\bcats\b', 'dogs'), (r'\bCats\b', 'Dogs'),
    (r'\bcat\b', 'dog'), (r'\bCat\b', 'Dog'),
    (r'\bkittens\b', 'puppies'), (r'\bKittens\b', 'Puppies'),
    (r'\bkitten\b', 'puppy'), (r'\bKitten\b', 'Puppy'),
    (r'\bkitty\b', 'puppy'), (r'\bKitty\b', 'Puppy'),
]

def sub(text):
    for a, b in PAIRS:
        text = text.replace(a, b)
    for a, b in WORDS:
        text = re.sub(a, b, text)
    return text

for f in PAGES + ASSETS:
    body = open(os.path.join(SRC, f), encoding='utf-8').read()
    open(os.path.join(OUT, f), 'w', encoding='utf-8').write(sub(body))
for f in BINARY:
    shutil.copy(os.path.join(SRC, f), os.path.join(OUT, f))

# ---------------- logo: dog head ----------------
DOG_LOGO = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="none">'
            '<ellipse cx="8.6" cy="21.4" rx="5" ry="9.4" transform="rotate(-12 8.6 21.4)" fill="#14100D"/>'
            '<ellipse cx="31.4" cy="21.4" rx="5" ry="9.4" transform="rotate(12 31.4 21.4)" fill="#14100D"/>'
            '<circle cx="20" cy="22" r="12.2" fill="#14100D"/>'
            '<circle cx="15.4" cy="19.6" r="1.9" fill="#FFF7EF"/>'
            '<circle cx="24.6" cy="19.6" r="1.9" fill="#FFF7EF"/>'
            '<ellipse cx="20" cy="27.4" rx="4.7" ry="3.5" fill="#FFF7EF"/>'
            '<ellipse cx="20" cy="26.2" rx="2" ry="1.5" fill="#14100D"/>'
            '</svg>')
open(os.path.join(OUT, 'logo.svg'), 'w', encoding='utf-8').write(DOG_LOGO)

# inline logos in the pages use the cat svg; swap the two ear paths and the face for the dog
CAT_SVG_INLINE = '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="23" r="13" fill="#14100D"/><path d="M10.5 15 8 3.5l10.5 6.2z" fill="#14100D"/><path d="M29.5 15 32 3.5 21.5 9.7z" fill="#14100D"/><circle cx="15.6" cy="21.5" r="1.9" fill="#FFF7EF"/><circle cx="24.4" cy="21.5" r="1.9" fill="#FFF7EF"/><path d="M17.8 27.2q2.2 1.9 4.4 0" stroke="#FFF7EF" stroke-width="1.8" stroke-linecap="round"/></svg>'
DOG_SVG_INLINE = ('<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">'
                  '<ellipse cx="8.6" cy="21.4" rx="5" ry="9.4" transform="rotate(-12 8.6 21.4)" fill="#14100D"/>'
                  '<ellipse cx="31.4" cy="21.4" rx="5" ry="9.4" transform="rotate(12 31.4 21.4)" fill="#14100D"/>'
                  '<circle cx="20" cy="22" r="12.2" fill="#14100D"/>'
                  '<circle cx="15.4" cy="19.6" r="1.9" fill="#FFF7EF"/>'
                  '<circle cx="24.6" cy="19.6" r="1.9" fill="#FFF7EF"/>'
                  '<ellipse cx="20" cy="27.4" rx="4.7" ry="3.5" fill="#FFF7EF"/>'
                  '<ellipse cx="20" cy="26.2" rx="2" ry="1.5" fill="#14100D"/>'
                  '</svg>')
for f in PAGES:
    p = os.path.join(OUT, f)
    b = open(p, encoding='utf-8').read()
    if CAT_SVG_INLINE in b:
        open(p, 'w', encoding='utf-8').write(b.replace(CAT_SVG_INLINE, DOG_SVG_INLINE))

# ---------------- index: meta + shards + packs ----------------
items = json.load(open('/workspace/woofkit/data/raw.json'))
ver = json.load(open('/workspace/woofkit/data/verified.json'))
keep = []
for it in items:
    v = ver.get(it['id'])
    if not v or not v.get('ok'):
        continue
    if v.get('t'):
        it['t'] = v['t']
    keep.append(it)

ORDER = ['happy', 'funny', 'love', 'sad', 'angry', 'sleepy', 'confused', 'hype', 'reactions', 'cute', 'memes']
NAMES = {'happy': 'Happy', 'funny': 'Funny', 'love': 'Love', 'sad': 'Sad', 'angry': 'Angry', 'sleepy': 'Sleepy',
         'confused': 'Confused', 'hype': 'Hype', 'reactions': 'Reactions', 'cute': 'Cute', 'memes': 'Meme dogs'}
BLURBS = {'happy': 'Tail wags, tiny celebrations.', 'funny': 'Derp, chaos and perfect timing.',
          'love': 'Kisses, cuddles and big feelings.', 'sad': 'For the small and big feelings.',
          'angry': 'Grumpy, barky, absolutely done.', 'sleepy': 'Naps, yawns and Monday mornings.',
          'confused': 'Head tilt, zero answers.', 'hype': 'Zoomies, dancing, let us go.',
          'reactions': 'Yes, no, ok and everything else.', 'cute': 'Puppies, bleps and little paws.',
          'memes': 'The ones with text on them.'}
keep.sort(key=lambda x: (ORDER.index(x['c']) if x['c'] in ORDER else 99, x['t'].lower()))
SHARD = 900
pages = []
for i in range(0, len(keep), SHARD):
    name = 'woofs-%d.json' % (i // SHARD)
    json.dump(keep[i:i + SHARD], open(os.path.join(OUT, name), 'w'), ensure_ascii=False, separators=(',', ':'))
    pages.append(name)

from collections import Counter
cnt = Counter(x['c'] for x in keep)
collections = []
for m in ORDER:
    if not cnt[m]:
        continue
    pool = [x for x in keep if x['c'] == m][:4]
    collections.append({'id': m, 'name': NAMES[m], 'blurb': BLURBS[m], 'count': cnt[m],
                        'thumbs': [x['s'] for x in pool], 'cover': pool[0]['s']})
meta = {'generatedAt': '2026-12-27', 'total': len(keep), 'perPage': SHARD, 'pages': pages, 'collections': collections}
json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

PACK_NAMES = {'happy': ('Good mood', 'Tail wag energy.'), 'funny': ('Dog chaos', 'Derp, zoomies, perfect timing.'),
              'love': ('Puppy love', 'Kisses and cuddles.'), 'sad': ('Sad pup', 'For the heavy days.'),
              'angry': ('Grumpy dog', 'Bark first, think later.'), 'sleepy': ('Nap time', 'Curl up, yawn, repeat.'),
              'confused': ('Head tilt', 'No idea what is happening.'), 'hype': ('Zoomies', 'Let us go, right now.'),
              'reactions': ('Reaction dogs', 'Yes, no, ok.'), 'cute': ('Cute pups', 'Puppies and bleps.'),
              'memes': ('Meme dogs', 'The ones with text on them.')}
packs = []
for m in ORDER:
    pool = [x for x in keep if x['c'] == m][:9]
    if len(pool) < 3:
        continue
    nm, bl = PACK_NAMES[m]
    packs.append({'id': m, 'name': nm, 'blurb': bl, 'count': len(pool), 'cover': pool[0]['s'],
                  'items': [{k: x[k] for k in ('id', 't', 'c', 'tags', 's', 'f', 'u', 'by') if k in x} for x in pool]})
json.dump({'built': '2026-12-27', 'total_items': len(keep), 'packs': packs},
          open(os.path.join(OUT, 'packs.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

# ---------------- cross strips ----------------
DOG_STRIP = '''
  <section id="woof">
    <div class="wrap">
      <p class="eyebrow">Dogs, too</p>
      <h2 style="margin:10px 0 8px">More of a dog person?</h2>
      <p style="max-width:54ch;color:var(--ink2)">woofkit is the same collection for dogs: every mood, one-tap copy, the same WhatsApp packs.</p>
      <a class="btn" href="https://kkrishna11.github.io/woofkit/" style="margin-top:16px">Open woofkit</a>
    </div>
  </section>
'''
CAT_STRIP = '''
  <section id="meow">
    <div class="wrap">
      <p class="eyebrow">Cats, too</p>
      <h2 style="margin:10px 0 8px">More of a cat person?</h2>
      <p style="max-width:54ch;color:var(--ink2)">meowkit is the same collection for cats: every mood, one-tap copy, the same WhatsApp packs.</p>
      <a class="btn" href="https://kkrishna11.github.io/meowkit/" style="margin-top:16px">Open meowkit</a>
    </div>
  </section>
'''
# woofkit landing: cat strip just before the closing band
p = os.path.join(OUT, 'index.html')
b = open(p, encoding='utf-8').read()
anchor = '  <section>\n    <div class="wrap">\n      <div class="band">'
assert anchor in b, 'band anchor'
b = b.replace(anchor, CAT_STRIP + anchor, 1)
open(p, 'w', encoding='utf-8').write(b)

# meowkit landing: dog strip in the same place
p = os.path.join('/workspace/woofkit', 'meowkit-index.html')
b = open(os.path.join(SRC, 'index.html'), encoding='utf-8').read()
assert anchor in b, 'meowkit band anchor'
open(p, 'w', encoding='utf-8').write(b.replace(anchor, DOG_STRIP + anchor, 1))

print('site files:', sorted(os.listdir(OUT)))
print('total', len(keep), 'packs', len(packs), 'collections', len(collections))
