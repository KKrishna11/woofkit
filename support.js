/* Support page: each tip button reads its own slot from config.js, so a button
   only links somewhere the owner actually set. Kept out of the page so the site
   can run a content security policy without 'unsafe-inline'. */
(() => {
  const sup = (window.WOOFKIT && window.WOOFKIT.support) || {};
  const safe = (u) => {
    try {
      const x = new URL(String(u), location.href);
      return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : '';
    } catch { return ''; }
  };
  let any = false;
  document.querySelectorAll('.sup-cta').forEach((a) => {
    const link = safe(sup[a.dataset.tip] || '');
    if (link) {
      any = true;
      a.href = link;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    } else {
      a.href = '#';
      a.setAttribute('aria-disabled', 'true');
      a.style.opacity = '.55';
      a.addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('supNote').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  });
  if (any) {
    document.getElementById('supNote').textContent = 'Tips go straight to the person who keeps this collection going. Thank you, genuinely.';
  }
})();
