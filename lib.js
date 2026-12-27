/* Woofkit shared helpers: paged index, CDN images, share/copy, .wastickers packing */
const MK = (() => {
  const state = { meta: null, pages: [], pending: {}, items: [], ids: new Set(), failed: new Set() };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* every value that goes into HTML passes through here */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* only https links are ever put in an href */
  const safeUrl = (u) => {
    try { const x = new URL(String(u), location.href); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; }
  };


  /* GIPHY titles are machine text: entity-encoded, prefixed with "Video gif.", and
     long descriptions. Turn one into something a person would read. The raw title is
     never thrown away - the sheet shows it in the credit line. */
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '\u2026', mdash: '\u2014', ndash: '\u2013', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d' };
  const decodeEnt = (s) => s
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d))
    .replace(/&([a-z]+);/gi, (m, n) => (ENT[n.toLowerCase()] !== undefined ? ENT[n.toLowerCase()] : m));
  const tidyTitle = (raw, fallback) => {
    let s = decodeEnt(String(raw == null ? '' : raw));
    s = s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/^(?:[a-z0-9'’]+ )?gif\s*[.:\-\u2013]\s*/i, '');
    s = s.replace(/^(video|animated|sticker)\s*[.:\-\u2013]\s*/i, '');
    s = s.replace(/^gif by [^\-–|]*[\-–|]\s*/i, '');
    s = s.replace(/\s*[-\u2013|]\s*find\s*&\s*share on giphy\.?$/i, '');
    s = s.replace(/\s*[|]\s*giphy\.?$/i, '').replace(/\s*find\s*&\s*share on giphy\.?$/i, '');
    s = s.replace(/\s*[-\u2013|]\s*giphy\.?$/i, '');
    s = s.replace(/\s+for (ios|android)(\s*&\s*(ios|android))?.*$/i, '');
    s = s.replace(/^\s*(sticker|gif|video)\s+by\s+.*$/i, '');
    s = s.replace(/\s+(sticker|gif|video)\s+by\s+.*$/i, '');
    const first = s.match(/^(.{3,60}?[.!?])(\s|$)/);
    if (first) s = first[1];
    if (s.length > 60) {
      const cut = s.slice(0, 60);
      const sp = cut.lastIndexOf(' ');
      s = (sp > 30 ? cut.slice(0, sp) : cut).replace(/[,;:\-\u2013\s]+$/, '') + '\u2026';
    }
    s = s.replace(/\s+/g, ' ').trim();
    s = s.replace(/\s+gif$/i, '').trim();
    const flat = s.replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();
    if (!flat || /^(gif|video|animated|sticker|image|dog|cat|dogs|cats)$/.test(flat)) return String(fallback || 'Sticker');
    return s;
  };

  async function meta() {
    if (!state.meta) state.meta = await fetch('meta.json', { cache: 'force-cache' }).then((r) => r.json());
    return state.meta;
  }

  async function loadPage(i) {
    if (state.pages[i]) return state.pages[i];
    if (state.pending[i]) return state.pending[i];      // one fetch per shard, never two
    const m = await meta();
    if (!m.pages[i]) return [];
    // No forced cache: a 404 stored during an outage must never be replayed.
    // Try the plain request, then one cache-busted retry.
    const grab = async (url) => {
      const r = await fetch(url, { cache: 'no-cache' });
      if (!r.ok) throw new Error('shard ' + r.status);
      return r.json();
    };
    state.pending[i] = grab(m.pages[i])
      .catch(() => grab(m.pages[i] + '?retry=' + Date.now()))
      .then((arr) => {
        state.pages[i] = arr;
        state.failed.delete(i);
        for (const it of arr) if (!state.ids.has(it.id)) { state.ids.add(it.id); state.items.push(it); }
        return arr;
      })
      .catch((e) => { state.failed.add(i); throw e; })
      .finally(() => { delete state.pending[i]; });
    return state.pending[i];
  }

  async function loadAll(onPage) {
    const m = await meta();
    for (let i = 0; i < m.pages.length; i++) {
      if (state.pages[i]) continue;
      try {
        await loadPage(i);
      } catch {
        // one bad shard must not stop the rest: keep going, report at the end
        state.failed.add(i);
      }
      if (onPage) onPage(state.items, i);
    }
    return state.items;
  }

  const src = (it, size = 's') => (size === 'f' ? it.f : it.s);
  /* GIPHY serves a still rendition at ~18 KB average against ~650 KB for the
     original, so the sheet, copy, share and pack build use the still. */
  const still = (it) => (it && it.id ? `https://media.giphy.com/media/${encodeURIComponent(it.id)}/giphy_s.webp` : (it && it.s) || '');
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

  function toast(msg, ms = 2400) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.append(t); }
    t.textContent = msg;
    requestAnimationFrame(() => t.classList.add('on'));
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove('on'), ms);
  }

  async function toPngBlob(url, size = 512) {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('image ' + res.status);
    const blob = await res.blob();
    const bmp = await createImageBitmap(blob);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    const scale = Math.min(size / bmp.width, size / bmp.height);
    const w = bmp.width * scale, h = bmp.height * scale;
    ctx.drawImage(bmp, (size - w) / 2, (size - h) / 2, w, h);
    return await new Promise((r) => c.toBlob(r, 'image/png'));
  }

  /* still first, original only if the still is missing */
  async function itemPng(it) {
    try { return await toPngBlob(still(it)); } catch { return await toPngBlob(it.f); }
  }

  async function copyItem(it) {
    try {
      const png = itemPng(it);
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
        toast('Copied. Paste it anywhere.');
        return;
      }
      throw new Error('no clipboard');
    } catch (e) {
      try {
        saveBlob(await itemPng(it), `${slug(tidyTitle(it.t, it.c || 'dog')) || 'dog'}-woofkit.png`);
        toast('Saved. Long-press the image to copy.');
      } catch { toast('Could not fetch that image. Try another.'); }
    }
  }

  function saveBlob(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 6000);
  }

  /* returns true when the file really saved, false when the browser refused */
  function saveBlobChecked(blob, name) {
    try { saveBlob(blob, name); return true; } catch { return false; }
  }

  async function downloadItem(it) {
    try {
      saveBlob(await itemPng(it), `${slug(it.t) || 'dog'}-woofkit.png`);
      toast('Saved to your downloads.');
      return true;
    } catch {
      const w = window.open(still(it) || it.f, '_blank');
      toast(w ? 'Opened the image. Long-press to save.' : 'Your browser blocked the new tab. Long-press the sticker instead.');
      return false;
    }
  }

  async function shareItem(it) {
    const name = `${slug(tidyTitle(it.t, it.c || 'dog')) || 'dog'}-woofkit`;
    try {
      const blob = await itemPng(it);
      const file = new File([blob], name + '.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Woofkit', text: tidyTitle(it.t, it.c || '') });
        return;
      }
      throw new Error('no share');
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      try { saveBlob(await itemPng(it), name + '.png'); toast('Saved. Open WhatsApp or Instagram and attach it.'); }
      catch { toast('Could not fetch that image. Try another.'); }
    }
  }

  /* ---------- the user's own pack: picks kept across moods ---------- */
  const PICKS_KEY = 'mk.picks';
  const picks = {
    list() {
      try { const a = JSON.parse(localStorage.getItem(PICKS_KEY) || '[]'); return Array.isArray(a) ? a.filter((x) => x && x.id && x.f) : []; }
      catch { return []; }
    },
    save(a) { try { localStorage.setItem(PICKS_KEY, JSON.stringify(a.slice(0, PER_PACK))); } catch {} },
    has(id) { return picks.list().some((x) => x.id === id); },
    add(it) {
      const a = picks.list();
      if (a.some((x) => x.id === it.id)) return { ok: true, n: a.length, dup: true };
      if (a.length >= PER_PACK) return { ok: false, n: a.length, full: true };
      a.push({ id: it.id, t: it.t, c: it.c, tags: it.tags, s: it.s, f: it.f, u: it.u, by: it.by });
      picks.save(a);
      return { ok: true, n: a.length };
    },
    remove(id) { const a = picks.list().filter((x) => x.id !== id); picks.save(a); return a.length; },
    clear() { picks.save([]); },
    count() { return picks.list().length; },
  };

  /* ---------- store-only zip writer ---------- */
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function zipStore(files) {
    const enc = new TextEncoder();
    const chunks = [], central = [];
    let offset = 0;
    const now = new Date();
    const time = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() / 2)) & 0xffff;
    const date = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xffff;
    for (const f of files) {
      const name = enc.encode(f.name);
      const data = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data);
      const crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      chunks.push(new Uint8Array(lh.buffer), name, data);
      const cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true);
      cd.setUint16(8, 0x0800, true); cd.setUint16(10, 0, true); cd.setUint16(12, time, true); cd.setUint16(14, date, true);
      cd.setUint32(16, crc, true); cd.setUint32(20, data.length, true); cd.setUint32(24, data.length, true);
      cd.setUint16(28, name.length, true); cd.setUint16(30, 0, true); cd.setUint16(32, 0, true);
      cd.setUint16(34, 0, true); cd.setUint16(36, 0, true); cd.setUint32(38, 0, true); cd.setUint32(42, offset, true);
      central.push(new Uint8Array(cd.buffer), name);
      offset += 30 + name.length + data.length;
    }
    const cdSize = central.reduce((a, b) => a + b.length, 0);
    const eocd = new DataView(new ArrayBuffer(22));
    eocd.setUint32(0, 0x06054b50, true);
    eocd.setUint16(8, files.length, true); eocd.setUint16(10, files.length, true);
    eocd.setUint32(12, cdSize, true); eocd.setUint32(16, offset, true);
    return new Blob([...chunks, ...central, new Uint8Array(eocd.buffer)], { type: 'application/octet-stream' });
  }

  /* ---------- WhatsApp-compliant sticker encoding ----------
     Rules (WhatsApp sticker docs + their open-source Limits.swift):
       sticker 512x512 webp, static <= 100 KB, animated <= 500 KB
       tray 96x96, <= 50 KB
       pack holds 3 to 30 stickers
     A browser cannot re-encode an animation, so every sticker is drawn to a
     512x512 canvas from GIPHY's still rendition and encoded as a still webp
     under the static limit. That is the one way to guarantee the importer
     accepts the file, and it keeps a 30-sticker pack near half a megabyte. */
  const MAX_STATIC = 100 * 1024;
  const MAX_TRAY = 50 * 1024;
  const PER_PACK = 30;

  async function encodeSticker(it) {
    let blob = null;
    for (const url of [still(it), it.f]) {
      try {
        const res = await fetch(url, { mode: 'cors' });
        if (!res.ok) continue;
        blob = await res.blob();
        break;
      } catch { /* try the next rendition */ }
    }
    if (!blob) throw new Error('fetch');
    const bmp = await createImageBitmap(blob);
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);
    const scale = Math.min(512 / bmp.width, 512 / bmp.height);
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    ctx.drawImage(bmp, (512 - w) / 2, (512 - h) / 2, w, h);
    for (const q of [0.92, 0.85, 0.75, 0.65, 0.55, 0.45, 0.35]) {
      const b = await new Promise((r) => c.toBlob(r, 'image/webp', q));
      if (!b) break;
      if (b.type !== 'image/webp') throw new Error('webp-unsupported');
      if (b.size <= MAX_STATIC) return { bytes: new Uint8Array(await b.arrayBuffer()), canvas: c };
    }
    throw new Error('too-big');
  }

  async function encodeTray(canvas) {
    const t = document.createElement('canvas');
    t.width = t.height = 96;
    t.getContext('2d').drawImage(canvas, 0, 0, 96, 96);
    const b = await new Promise((r) => t.toBlob(r, 'image/png'));
    if (!b) throw new Error('tray');
    return new Uint8Array(await b.arrayBuffer());
  }

  async function buildPack(collectionId, items, collectionName, onProgress) {
    const files = [];
    const enc = new TextEncoder();
    let skipped = 0, firstCanvas = null;
    const slice = items.slice(0, PER_PACK);
    for (let i = 0; i < slice.length; i++) {
      if (onProgress) onProgress(i, slice.length);
      try {
        const { bytes, canvas } = await encodeSticker(slice[i]);
        if (!firstCanvas) firstCanvas = canvas;
        files.push({ name: `${files.length + 1}.webp`, data: bytes });
      } catch { skipped++; }
    }
    if (files.length < 3) return { blob: null, count: files.length, skipped };
    if (firstCanvas) files.push({ name: 'tray.png', data: await encodeTray(firstCanvas) });
    files.push({ name: 'title.txt', data: enc.encode(collectionName.slice(0, 128)) });
    files.push({ name: 'author.txt', data: enc.encode('Woofkit') });
    return { blob: zipStore(files), count: files.length - 3, skipped };
  }

  return { $, $$, esc, safeUrl, tidy: tidyTitle, dec: decodeEnt, meta, loadPage, loadAll, src, still, picks, toast, copyItem, downloadItem, shareItem, saveBlob, saveBlobChecked, zipStore, buildPack, slug, toPngBlob, state, PER_PACK, MAX_STATIC };
})();
