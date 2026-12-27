(() => {
  const { $, $$, meta, loadPage, loadAll, toast, copyItem, downloadItem, shareItem, buildPack, state, picks, PER_PACK, esc, safeUrl, still } = MK;
  const { tidy } = MK;
  const S = { filter: 'all', q: '', current: null, collections: [], total: 0, loadingAll: false, packs: null };
  const MAX_Q_CHARS = 64, MAX_Q_WORDS = 8;
  function cleanQuery(raw) {
    const flat = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, MAX_Q_CHARS);
    return flat.split(' ').slice(0, MAX_Q_WORDS).join(' ');
  }
  // the like and download counters are gone; clear the keys they left behind
  function dropOldCountKeys() {
    try {
      localStorage.removeItem('woofkit.counts.v2');
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.indexOf('mk.liked.') === 0) localStorage.removeItem(k);
      }
    } catch {}
  }

  const params = new URLSearchParams(location.search);
  if (params.get('q')) S.q = cleanQuery(params.get('q'));
  if (params.get('c')) S.filter = params.get('c');

  function score(it, q) {
    const t = it.t.toLowerCase();
    const tags = (it.tags || []).join(' ');
    let s = 0;
    if (t === q) s += 100;
    if (t.startsWith(q)) s += 40;
    if (t.includes(q)) s += 25;
    if (tags.includes(q)) s += 18;
    if (it.c === q) s += 22;
    for (const w of q.split(/\s+/).filter(Boolean)) {
      if (t.includes(w)) s += 8;
      else if (tags.includes(w)) s += 5;
      else if (it.c.includes(w)) s += 4;
      else return 0;
    }
    return s;
  }

  function pool() {
    let list = state.items;
    if (S.filter !== 'all') list = list.filter((i) => i.c === S.filter);
    return list;
  }

  function visible() {
    const q = S.q.trim().toLowerCase();
    const list = pool();
    if (!q) return list;
    return list.map((it) => [score(it, q), it]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, it]) => it);
  }

  /* one tile = tap to open (copy is the first action there) + a + to pocket it */
  const tile = (it) => `<div class="tilew">
      <button class="tile-btn" data-id="${it.id}" aria-label="${esc(tidy(it.t, it.c))}">
        <img src="${esc(still(it))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">
      </button>
      <button class="add" data-add="${it.id}" aria-label="Add to my pack" aria-pressed="false" title="Add to my pack">+</button>
    </div>`;

  function render() {
    const list = visible();
    const shown = list.slice(0, 400);
    $('#grid').innerHTML = shown.map(tile).join('');
    $('#empty').hidden = list.length > 0;
    const label = S.q ? `“${esc(S.q)}”` : (S.filter === 'all' ? 'All dogs' : (S.collections.find((c) => c.id === S.filter) || {}).name || '');
    const n = S.q || S.filter !== 'all' ? list.length : S.total;
    $('#count').innerHTML = `<b>${n.toLocaleString('en-IN')}</b> ${n === 1 ? 'dog' : 'dogs'} · ${esc(label)}` +
      (list.length > shown.length ? `<span class="more">showing the first ${shown.length}</span>` : '');
    paintAdds();
  }

  function paintAdds() {
    $$('.add').forEach((el) => {
      const on = picks.has(el.dataset.add);
      el.classList.toggle('on', on);
      el.textContent = on ? '✓' : '+';
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
      el.setAttribute('aria-label', on ? 'Remove from my pack' : 'Add to my pack');
    });
  }

  /* ---------- the tray: the user's own pack ---------- */
  function paintTray() {
    const n = picks.count();
    const tray = $('#tray');
    if (!tray) return;
    tray.hidden = n === 0;
    document.body.classList.toggle('has-tray', n > 0);
    $('#trayN').textContent = n;
    $('#trayLbl').textContent = n === 1 ? 'sticker picked' : 'stickers picked';
    paintAdds();
  }

  function addToPack(id) {
    const it = state.items.find((i) => i.id === id);
    if (!it) return;
    if (picks.has(id)) {
      picks.remove(id);
      toast('Removed from your pack.');
    } else {
      const r = picks.add(it);
      if (!r.ok && r.full) { toast(`${PER_PACK} is WhatsApp's limit for one pack. Remove one first.`, 3200); return; }
      toast(`Added. ${r.n} in your pack${r.n < 3 ? `, ${3 - r.n} more for a WhatsApp pack` : ''}.`, 2400);
    }
    paintTray();
    if ($('#packSheet').classList.contains('on')) renderPacks();
    if (S.current && S.current.id === id) paintSheetAdd();
  }

  function paintSheetAdd() {
    const it = S.current; if (!it) return;
    const on = picks.has(it.id);
    const b = $('#actAdd');
    b.classList.toggle('on', on);
    $('#actAddT').textContent = on ? 'In your pack' : 'Add to pack';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function chips() {
    const mk = (id, label, n) => `<button class="chip" data-f="${id}" aria-pressed="${S.filter === id}">${label}${n != null ? ` <span class="n">${n.toLocaleString('en-IN')}</span>` : ''}</button>`;
    $('#chips').innerHTML = mk('all', 'All', S.total) + S.collections.map((c) => mk(esc(c.id), esc(c.name), c.count)).join('');
  }

  function openSheet(id) {
    const it = state.items.find((i) => i.id === id);
    if (!it) return;
    S.current = it;
    const img = $('#pvImg');
    img.src = it.s || it.f; img.alt = tidy(it.t, it.c); img.referrerPolicy = 'no-referrer';
    const mood = S.collections.find((c) => c.id === it.c);
    $('#pvTitle').textContent = tidy(it.t, mood ? mood.name : 'Sticker');
    $('#pvSub').textContent = `${mood ? mood.name : 'Dog'} · tap copy, then paste anywhere`;
    const tg = (it.tg || []).map((t) => `<span class="pill tg">${t === 'new' ? 'New \u00b7 27 Dec' : t.charAt(0).toUpperCase() + t.slice(1)}</span>`).join('');
    $('#pvTags').innerHTML = tg + (it.tags || []).slice(0, 4).map((t) => `<span class="pill">${esc(t)}</span>`).join('');
    const credit = safeUrl(it.u);
    const who = it.by && it.by !== 'GIPHY' ? esc(it.by) : '';
    $('#pvCredit').innerHTML = credit
      ? `GIPHY${who ? ' · by ' + who : ''} — <a href="${esc(credit)}" target="_blank" rel="noopener noreferrer">see the original</a>`
        + `<span class="rawt">GIPHY title: ${esc(MK.dec(it.t))}</span>`
      : `GIPHY${who ? ' · by ' + who : ''}`;
    $('#pvMood').textContent = `More ${mood ? mood.name.toLowerCase() : ''} dogs →`;
    $('#pvMood').href = `?c=${it.c}`;
    paintSheetAdd();
    show('#sheet');
    history.replaceState(null, '', `?id=${it.id}${S.q ? '&q=' + encodeURIComponent(S.q) : ''}`);
  }

  const show = (sel) => { $(sel).classList.add('on'); $('#scrim').classList.add('on'); document.body.style.overflow = 'hidden'; };
  const hideAll = () => {
    $$('.sheet').forEach((s) => s.classList.remove('on'));
    $('#scrim').classList.remove('on');
    document.body.style.overflow = '';
    const url = new URL(location.href);
    if (url.searchParams.has('id')) {          // keep the mood, drop the sticker
      url.searchParams.delete('id');
      history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
    }
  };

  /* ---------- ready-made packs: small, thematic, built from packs.json ---------- */
  async function getPacks() {
    if (S.packs) return S.packs;
    S.packs = await fetch('packs.json', { cache: 'force-cache' }).then((r) => r.json()).catch(() => ({ packs: [] }));
    return S.packs;
  }

  async function renderPacks() {
    const data = await getPacks();
    const list = (data.packs || []);
    $('#packList').innerHTML = list.map((p) => `<div class="packrow">
        <img class="pc-cover" src="${p.cover}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">
        <span class="nm">${esc(p.name)}<span class="ct">${p.count} stickers · ${esc(p.blurb || '')}</span></span>
        <button class="go" data-pack="${p.id}">Get</button>
      </div>`).join('') || '<p class="hint">Packs are loading. Try again in a second.</p>';
    renderMine();
    const sup = (window.WOOFKIT && window.WOOFKIT.support) || {};
    const href = safeUrl(sup.upi || sup.razorpay || sup.intl || '') || 'support.html';
    $('#supportStrip').innerHTML = `<a class="sup-link" href="${esc(href)}" ${href === 'support.html' ? '' : 'target="_blank" rel="noopener noreferrer"'}>♡ ${esc(sup.label || 'Buy me a coffee')}${href === 'support.html' ? ' (link coming soon)' : ''}</a>
      <span>Dog stickers are free, always. The tip jar just buys the dog treats.</span>`;
  }

  function renderMine() {
    const mine = picks.list();
    $('#mineN').textContent = mine.length ? `${mine.length} picked` : 'empty';
    $('#mineRow').innerHTML = mine.map((it) => `<button class="mine-thumb" data-unpick="${it.id}" aria-label="Remove ${esc(tidy(it.t, it.c))}">
        <img src="${esc(still(it))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span>✕</span></button>`).join('');
    $('#mineGo').disabled = mine.length === 0;
    $('#mineGo').textContent = mine.length === 0 ? 'Build my pack' : `Build my pack (${mine.length})`;
    $('#mineNeed').textContent = mine.length === 0
      ? 'Tap + on any dog, from any mood, and it lands here.'
      : (mine.length < 3 ? `WhatsApp needs at least 3 stickers. ${3 - mine.length} more and this can be a real pack.`
        : (mine.length >= PER_PACK ? `That is WhatsApp's limit of ${PER_PACK}. Remove one to swap.` : 'Ready. This builds one .wastickers file from exactly these picks.'));
    $('#mineClear').hidden = mine.length === 0;
  }

  async function buildMine(btn) {
    const mine = picks.list();
    if (mine.length < 3) {
      toast(`A WhatsApp pack needs at least 3 stickers. You have ${mine.length}.`, 3600);
      renderMine();
      return;
    }
    const label = btn ? btn.textContent : '';
    try {
      if (btn) { btn.disabled = true; btn.textContent = 'Packing 0/' + mine.length + '…'; }
      const out = await buildPack('mine', mine.slice(0, PER_PACK), 'My dog pack', (n, t) => { if (btn) btn.textContent = `Packing ${n}/${t}…`; });
      if (!out || !out.blob) { toast('Could not build that pack. Try removing one dog and building again.', 3600); return; }
      MK.saveBlob(out.blob, 'woofkit-my-dog-pack.wastickers');
      toast(`Your pack is saved: ${out.count} stickers${out.skipped ? `, ${out.skipped} skipped` : ''}. Open it with Sticker Maker.`, 4600);
    } catch {
      toast('That pack could not be built. Try again in a moment.', 3600);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = label; }
    }
  }

  async function downloadPack(id) {
    const data = await getPacks();
    const pack = (data.packs || []).find((p) => p.id === id);
    const go = $(`[data-pack="${id}"]`);
    if (!pack || !go) return;
    const label = go.textContent;
    try {
      go.textContent = 'Packing…';
      go.disabled = true;
      const out = await buildPack(id, pack.items, pack.name, (n, t) => { go.textContent = `${n}/${t}`; });
      if (!out || !out.blob) { toast('Could not build that pack. Try another one.'); return; }
      MK.saveBlob(out.blob, `woofkit-${id}.wastickers`);
      toast(`${pack.name} saved: ${out.count} stickers${out.skipped ? `, ${out.skipped} skipped` : ''}. Open it with a sticker app.`, 4200);
    } catch {
      toast('That pack could not be built. Try again in a moment.');
    } finally {
      go.textContent = label;
      go.disabled = false;
    }
  }

  document.addEventListener('click', (e) => {
    const addEl = e.target.closest('[data-add]');
    if (addEl) { addToPack(addEl.dataset.add); return; }
    const unpick = e.target.closest('[data-unpick]');
    if (unpick) { picks.remove(unpick.dataset.unpick); paintTray(); renderMine(); return; }
    const tileEl = e.target.closest('.tile-btn');
    if (tileEl) { openSheet(tileEl.dataset.id); return; }
    const chip = e.target.closest('.chip');
    if (chip) {
      S.filter = chip.dataset.f;
      history.replaceState(null, '', S.q ? `?q=${encodeURIComponent(S.q)}` : (S.filter !== 'all' ? `?c=${S.filter}` : location.pathname));
      chips();
      const col = S.collections.find((c) => c.id === S.filter);
      loadEverything(S.filter === 'all' ? 'all dogs' : `${col ? col.name : 'these'} dogs`).then(render);
      return;
    }
    const packRow = e.target.closest('[data-pack]');
    if (packRow) { downloadPack(packRow.dataset.pack); return; }
    if (e.target.id === 'scrim') hideAll();
  });

  const openPacks = () => { show('#packSheet'); renderPacks(); };
  $('#packBtn').addEventListener('click', openPacks);
  $('#packBtn2').addEventListener('click', (e) => { e.preventDefault(); openPacks(); });
  $('#trayGo').addEventListener('click', () => { openPacks(); setTimeout(() => { const el = $('#mineGo'); if (el && !el.disabled) el.scrollIntoView({ block: 'center' }); }, 120); });
  $('#trayClear').addEventListener('click', () => { picks.clear(); paintTray(); toast('Pack cleared.'); });
  $('#mineGo').addEventListener('click', (e) => buildMine(e.currentTarget));
  $('#mineClear').addEventListener('click', () => { picks.clear(); paintTray(); renderMine(); });
  $('#actAdd').addEventListener('click', () => S.current && addToPack(S.current.id));

  const q = $('#q');
  q.value = S.q;
  let qt;
  q.addEventListener('input', () => {
    $('#searchWrap').classList.toggle('has', !!q.value);
    clearTimeout(qt);
    qt = setTimeout(async () => {
      const capped = cleanQuery(q.value);
      if (capped !== q.value) q.value = capped;
      S.q = capped;
      if (S.q.trim()) await ensureAll();
      render();
      history.replaceState(null, '', S.q ? `?q=${encodeURIComponent(S.q)}` : location.pathname);
    }, 150);
  });
  $('#clr').addEventListener('click', () => { q.value = ''; S.q = ''; $('#searchWrap').classList.remove('has'); render(); });

  async function loadEverything(what) {
    if (S.loadingAll) return;
    let failed = 0;
    try {
      const m = await meta();
      if (state.pages.filter(Boolean).length >= m.pages.length) return;
      S.loadingAll = true;
      $('#count').innerHTML = `<b>Loading ${m.total.toLocaleString('en-IN')} dogs</b> so ${esc(what)} is complete…`;
      await loadAll();
      failed = state.failed.size;
    } catch {
      failed = Math.max(1, state.failed.size);
    } finally {
      S.loadingAll = false;
      render();
    }
    // speak up only when something really did not load, and say what did
    if (failed) {
      toast(failed + " of the dogs' pages did not load. Showing the " + state.items.length.toLocaleString('en-IN') + ' that did; tap the mood again to retry.', 4200);
    }
  }
  const ensureAll = () => loadEverything('search');

  function sentinel() {
    const el = document.createElement('div');
    el.id = 'sentinel'; el.style.height = '1px';
    $('#grid').after(el);
    const io = new IntersectionObserver(async (ents) => {
      if (!ents[0].isIntersecting) return;
      const m = await meta();
      const next = state.pages.filter(Boolean).length;
      if (next >= m.pages.length) { io.disconnect(); return; }
      await loadPage(next);
      chips(); render();
    }, { rootMargin: '800px' });
    io.observe(el);
  }

  $('#actCopy').addEventListener('click', () => S.current && copyItem(S.current));
  $('#actShare').addEventListener('click', () => S.current && shareItem(S.current));
  $('#actDl').addEventListener('click', () => { if (S.current) downloadItem(S.current); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') hideAll(); });

  (async () => {
    try {
      const m = await meta();
      S.collections = m.collections || [];
      S.total = m.total || 0;
      await loadPage(0);
      loadPage(1).catch(() => {});
      chips(); render(); paintTray();
      dropOldCountKeys();
      sentinel();
      if (S.filter !== 'all' && !S.q) { await loadEverything((S.collections.find((c) => c.id === S.filter) || {}).name || 'this mood'); render(); }
      if (params.get('id')) {
        // deep link from the landing page: open that sticker, copy is one tap away
        const want = params.get('id');
        if (!state.items.some((i) => i.id === want)) { await loadAll().catch(() => {}); }
        openSheet(want);
      }
      if (location.hash === '#pack') openPacks();
    } catch (e) {
      $('#count').textContent = 'Could not load the dogs. Reload?';
    }
  })();
})();
