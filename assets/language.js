(() => {
  'use strict';
  // Clean, static links work without JS. Keep older ?lang= links working too.
  const links = document.querySelectorAll('[data-language]');
  if (!links.length || !document.querySelector('link[rel="alternate"][hreflang]')) return;
  const url = new URL(location.href);
  const explicit = url.searchParams.get('lang');
  const key = 'overflowbar.language';
  const remember = language => {
    try { localStorage.setItem(key, language); } catch { /* Storage is optional. */ }
  };
  const updateLinks = () => {
    for (const link of links) {
      const target = new URL(link.href);
      target.search = location.search;
      target.searchParams.delete('lang');
      target.hash = location.hash;
      link.href = target.href;
    }
  };
  updateLinks();
  window.addEventListener('hashchange', updateLinks);
  for (const link of links) {
    link.addEventListener('click', () => remember(link.dataset.language));
  }
  let preference;
  if (explicit === 'en' || explicit === 'zh') {
    remember(explicit);
    preference = explicit;
  } else if (url.pathname === '/') {
    // Only a visitor's own choice can redirect a return visit to the homepage.
    try { preference = localStorage.getItem(key); } catch { /* Use the requested URL. */ }
  }
  const target = Array.from(links).find(link => link.dataset.language === preference);
  if (target && new URL(target.href).pathname !== url.pathname) location.replace(target.href);
})();
