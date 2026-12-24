(() => {
  'use strict';
  // Clean, static links work without JS. Keep older ?lang= links working too.
  const links = document.querySelectorAll('[data-language]');
  if (!links.length || !document.querySelector('link[rel="alternate"][hreflang]')) return;
  const url = new URL(location.href);
  const key = 'overflowbar.language';
  const remember = link => {
    try {
      localStorage.setItem(key, link.dataset.language);
    } catch {
      // An English choice must survive the next load even without storage or a referrer.
      if (link.dataset.language === 'en') {
        const target = new URL(link.href);
        target.searchParams.set('lang', 'en');
        link.href = target.href;
      }
    }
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
    link.addEventListener('click', () => remember(link));
  }

  const navigate = (language, save = false) => {
    const target = Array.from(links).find(link => link.dataset.language === language);
    if (!target) return;
    if (save) remember(target);
    if (new URL(target.href).pathname !== url.pathname) location.replace(target.href);
  };
  const explicit = url.searchParams.get('lang');
  if (explicit === 'en' || explicit === 'zh') return navigate(explicit, true);
  if (url.pathname.startsWith('/zh/')) return;

  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Storage is optional. */ }
  if (saved === 'en' || saved === 'zh') {
    if (url.pathname === '/') navigate(saved);
    return;
  }

  // Only look up incoming visits to the published site. Internal links already
  // point to the selected language. Never save the IP or inferred preference.
  const canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical || new URL(canonical.href).origin !== url.origin ||
      document.referrer.startsWith(url.origin + '/')) return;

  async function detectLanguage() {
    const controller = new AbortController();
    const { signal } = controller;
    const cancel = () => controller.abort();
    const timeout = setTimeout(cancel, 2500);
    // Don't change pages under someone who has started using the site.
    for (const event of ['pointerdown', 'keydown', 'click', 'wheel', 'hashchange', 'pagehide']) {
      window.addEventListener(event, cancel, { capture: true, passive: true, signal });
    }
    try {
      const response = await fetch('https://api.country.is/', {
        credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error', signal
      });
      if (!response.ok) return;
      const result = await response.json();
      if (!signal.aborted && result?.country === 'CN') navigate('zh');
    } catch {
      // English is already rendered if the lookup is blocked, slow or unavailable.
    } finally {
      clearTimeout(timeout);
      cancel();
    }
  }
  if (typeof fetch === 'function' && typeof AbortController === 'function') return detectLanguage();
})();
