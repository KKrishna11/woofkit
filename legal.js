/* Legal pages: fills the contact address from config.js so the address lives
   in exactly one place. Kept as a file rather than an inline script so the
   site can run a content security policy without 'unsafe-inline'. */
(() => {
  const c = (window.WOOFKIT && window.WOOFKIT.legal && window.WOOFKIT.legal.contact) || '';
  document.querySelectorAll('[data-contact]').forEach((el) => {
    if (c) {
      const a = document.createElement('a');
      a.href = 'mailto:' + c;
      a.textContent = c;
      el.textContent = '';
      el.append(a);
    } else {
      el.textContent = 'the contact address, which is being set up';
      el.classList.add('pending');
    }
  });
})();
