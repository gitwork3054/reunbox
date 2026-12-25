(() => {
  const toggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('site-nav');
  const mobile = matchMedia('(max-width:1140px)');
  if (!toggle || !nav) return;
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  function setOpen(open, restoreFocus = false) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    if (restoreFocus && mobile.matches) toggle.focus();
  }
  toggle.addEventListener('click', () => setOpen(!isOpen()));
  nav.addEventListener('click', event => {
    if (event.target.closest('a') && isOpen()) setOpen(false, true);
  });
  document.addEventListener('click', event => {
    if (isOpen() && !nav.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      setOpen(false, true);
    }
  });
  window.addEventListener('hashchange', () => setOpen(false));
  mobile.addEventListener('change', () => setOpen(false));
})();
