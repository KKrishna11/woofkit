#!/usr/bin/env python3
"""Build the publishable woofkit bundle from the verified dog index.

Reads data/index-woof-v2.json (title-verified pool) and removes every id recorded
in either eyeball pass (drops.json = the original 22, drops-v2.json = this pass).
Writes woofs-<n>.json shards at 900 per page plus a meta.json whose per-collection
counts come from the surviving items. items-<n>.json is written alongside so
scripts/packs-woof.mjs can build packs.json from the same pool.

Usage: python3 scripts/build-woof3.py [outdir]
"""
import json
import os
import sys
import collections

ROOT = '/workspace/woofkit'
ORDER = ['happy', 'funny', 'love', 'sad', 'angry', 'sleepy', 'confused', 'hype',
         'reactions', 'cute', 'memes', 'food', 'travel', 'money', 'goals', 'jokes']
NAMES = {
    'happy': ('Happy', 'Tail wags, tiny celebrations.'),
    'funny': ('Funny', 'Derp, chaos and perfect timing.'),
    'love': ('Love', 'Kisses, cuddles and big feelings.'),
    'sad': ('Sad', 'For the small and big feelings.'),
    'angry': ('Angry', 'Grumpy, barky, absolutely done.'),
    'sleepy': ('Sleepy', 'Naps, yawns and Monday mornings.'),
    'confused': ('Confused', 'Head tilt, zero answers.'),
    'hype': ('Hype', 'Zoomies, dancing, let us go.'),
    'reactions': ('Reactions', 'Yes, no, ok and everything else.'),
    'cute': ('Cute', 'Puppies, bleps and little paws.'),
    'memes': ('Meme dogs', 'The ones with text on them.'),
    'food': ('Food', 'Eating, snacking, begging at the table.'),
    'travel': ('Travel', 'Trips, car windows, hotel floors.'),
    'money': ('Money', 'Payday, broke, send funds.'),
    'goals': ('Goals', 'Grind, win, look good doing it.'),
    'jokes': ('Jokes', 'Laugh, troll, chaos in the group chat.'),
}
PER = 900


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else '/downloads/deploy-woof3'
    os.makedirs(out, exist_ok=True)

    idx = json.load(open(os.path.join(ROOT, 'data', 'index-woof-v2.json')))
    new_drops = json.load(open(os.path.join(ROOT, 'drops-v2.json')))
    old_drops = json.load(open(os.path.join(ROOT, 'data', 'drops.json')))

    drop_ids = {x['id'] for x in new_drops} | {x['id'] for x in old_drops}

    seen = set()
    kept = []
    hits = 0
    for it in idx:
        i = it.get('id')
        if not i or i in seen:
            continue
        seen.add(i)
        if i in drop_ids:
            hits += 1
            continue
        kept.append(it)

    for f in os.listdir(out):
        if f.endswith('.json'):
            os.remove(os.path.join(out, f))

    pages = []
    for n in range(0, len(kept), PER):
        chunk = kept[n:n + PER]
        name = 'woofs-%d.json' % len(pages)
        json.dump(chunk, open(os.path.join(out, name), 'w'), separators=(',', ':'))
        json.dump(chunk, open(os.path.join(out, 'items-%d.json' % len(pages)), 'w'), separators=(',', ':'))
        pages.append(name)

    by = collections.defaultdict(list)
    for it in kept:
        by[it['c']].append(it)

    cols = []
    for cid in ORDER:
        items = by.get(cid, [])
        if not items:
            continue          # a mood with nothing verified never ships an empty tab
        thumbs = [x['s'] for x in items[:4]]
        cols.append({'id': cid, 'name': NAMES[cid][0], 'blurb': NAMES[cid][1],
                     'count': len(items), 'thumbs': thumbs, 'cover': thumbs[0]})

    meta = {'generatedAt': '2026-12-27', 'total': len(kept), 'perPage': PER,
            'pages': pages, 'collections': cols}
    json.dump(meta, open(os.path.join(out, 'meta.json'), 'w'), separators=(',', ':'))

    # full drop ledger, both passes, one shape: id / title / why
    ledger = []
    for x in old_drops:
        ledger.append({'id': x['id'], 't': x.get('title', ''), 'why': x.get('why', ''), 'pass': 1})
    for x in new_drops:
        ledger.append({'id': x['id'], 't': x.get('t', ''), 'why': x.get('why', ''), 'pass': 2})
    json.dump(ledger, open(os.path.join(out, 'drops.json'), 'w'), indent=0)

    print('pool %d, dropped by eyeball %d, kept %d, pages %d'
          % (len(idx), hits, len(kept), len(pages)))
    for c in cols:
        print('  %-10s %d' % (c['id'], c['count']))
    print('sum', sum(c['count'] for c in cols))
    print('ledger', len(ledger))


if __name__ == '__main__':
    main()
