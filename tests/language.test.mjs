import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, existsSync } from 'node:fs';
import { routes } from '../scripts/pages.mjs';
const scriptURL = new URL('../assets/language.js', import.meta.url);
function visit({
  path = '/', languages = ['en-US'], zone = 'UTC', saved, blocked = false, query = '', hash = '',
  referrer = '', origin = 'https://overflowbar.top', fetch
} = {}) {
  const storage = new Map(saved ? [['overflowbar.language', saved]] : []);
  let redirected;
  const location = new URL(origin + path + query + hash);
  const window = new EventTarget();
  location.replace = value => { redirected = value; };
  const english = path.replace(/^\/zh\//, '/');
  const links = ['en', 'zh'].map(language => ({
    href: location.origin + (language === 'zh' ? '/zh' : '') + english,
    dataset: { language }, addEventListener(_, callback) { this.click = callback; }
  }));
  const context = vm.createContext({
    location, URL, navigator: { languages },
    window, fetch, AbortController, setTimeout, clearTimeout,
    document: {
      referrer, querySelectorAll: () => links,
      querySelector: selector => selector.includes('canonical') ? { href: 'https://overflowbar.top' + path } : routes.includes(english.slice(1))
    },
    localStorage: { getItem: key => { if (blocked) throw Error('blocked'); return storage.get(key) || null; }, setItem: (key, value) => { if (blocked) throw Error('blocked'); storage.set(key, value); } },
    Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: zone }) }) }
  });
  assert.ok(existsSync(scriptURL), 'Language selection script is missing');
  const done = vm.runInContext(readFileSync(scriptURL, 'utf8'), context);
  return { get redirected() { return redirected; }, storage, links, window, done };
}

test('a browser language or time zone cannot override a canonical URL', () => {
  for (const path of ['/', '/zh/', '/install/', '/zh/help/', '/unknown/']) {
    assert.equal(visit({ path, languages: ['zh-TW', 'en'], zone: 'Asia/Shanghai' }).redirected, undefined);
    assert.equal(visit({ path, languages: [], zone: 'Asia/Shanghai' }).redirected, undefined);
  }
});

test('manual language choice is remembered on the root, without hijacking shared links', () => {
  const result = visit({ path: '/help/', hash: '#permissions', query: '?ref=home' });
  assert.equal(result.links[1].href, 'https://overflowbar.top/zh/help/?ref=home#permissions');
  result.links[1].click();
  assert.equal(result.storage.get('overflowbar.language'), 'zh');
  assert.equal(visit({ saved: 'zh' }).redirected, 'https://overflowbar.top/zh/');
  assert.equal(visit({ saved: 'zh', path: '/help/' }).redirected, undefined);
  assert.equal(visit({ saved: 'en', path: '/zh/' }).redirected, undefined);
  assert.equal(visit({ blocked: true, saved: 'zh' }).redirected, undefined);
  assert.doesNotThrow(() => visit({ blocked: true }).links[1].click());
});

test('legacy language parameters still work, including with storage disabled', () => {
  assert.equal(visit({ path: '/zh/help/', query: '?lang=en', hash: '#privacy', blocked: true }).redirected, 'https://overflowbar.top/help/?lang=en#privacy');
  assert.equal(visit({ path: '/zh/help/', query: '?lang=garbage', saved: 'en' }).redirected, undefined);
  assert.equal(visit({ path: '/unknown/', query: '?lang=zh' }).redirected, undefined);
  assert.equal(visit({ query: '?lang=en', saved: 'zh' }).storage.get('overflowbar.language'), 'en');
});
test('all Chinese pages are statically translated and advertise language alternates', () => {
  for (const route of routes) {
    const url = new URL('../dist/zh/' + route + 'index.html', import.meta.url);
    assert.ok(existsSync(url), 'Missing Chinese route: ' + route);
    const html = readFileSync(url, 'utf8');
    assert.match(html, /<html lang="zh-CN">/);
    assert.match(html, /下载 Mac 版/);
    assert.ok(html.includes('href="https://overflowbar.top/zh/' + route + '"'));
    assert.match(html, /hreflang="en"/);
    assert.match(html, /hreflang="zh-Hans"/);
    assert.match(html, /data-language="en"/);
    if (route === 'guides/mac-menu-bar-managers/') assert.ok(html.includes('href="/zh/guides/mac-menu-bar-managers/"'));
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) assert.doesNotThrow(() => JSON.parse(json));
    for (const [, href] of html.matchAll(/(?:href|src|poster)="(\/[^"#]*)(?:#[^"]*)?"/g)) {
      const path = new URL(href, 'https://overflowbar.top').pathname;
      assert.ok(existsSync(new URL('../dist' + path, import.meta.url)), 'Broken Chinese page asset/link: ' + href);
    }
  }
  const sitemap = readFileSync(new URL('../dist/sitemap.xml', import.meta.url), 'utf8');
  assert.equal((sitemap.match(/<url>/g) || []).length, routes.length * 2);
});

test('the comparison guide preserves the chosen language and deep link', () => {
  const result = visit({
    path: '/guides/mac-menu-bar-managers/', query: '?lang=zh&ref=footer', hash: '#ice'
  });
  assert.equal(result.storage.get('overflowbar.language'), 'zh');
  assert.equal(result.redirected, 'https://overflowbar.top/zh/guides/mac-menu-bar-managers/?ref=footer#ice');
});

test('only CN routes incoming visits to their matching Chinese page without storing an inferred choice', async () => {
  for (const path of routes) {
    const calls = [];
    const page = visit({
      path: '/' + path, query: '?source=menu&source=mac', hash: '#setup',
      fetch: async (url, options) => {
        calls.push({ url, options });
        return Response.json({ country: 'CN' });
      }
    });
    await page.done;
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://api.country.is/');
    assert.equal(calls[0].options.credentials, 'omit');
    assert.equal(calls[0].options.referrerPolicy, 'no-referrer');
    assert.equal(calls[0].options.redirect, 'error');
    assert.equal(page.redirected, 'https://overflowbar.top/zh/' + path + '?source=menu&source=mac#setup');
    assert.equal(page.storage.size, 0);
  }
});

test('other countries and failed or malformed lookups keep English regardless of browser settings', async () => {
  for (const fetch of [
    ...['US', 'JP', 'HK', 'MO', 'TW', null].map(country => async () => Response.json({ country })),
    async () => Response.json({ country: 'CN' }, { status: 429 }),
    async () => new Response('not json'),
    async () => { throw new Error('offline'); }
  ]) {
    const page = visit({ languages: ['zh-CN'], zone: 'Asia/Shanghai', fetch });
    await page.done;
    assert.equal(page.redirected, undefined);
    assert.equal(page.storage.size, 0);
  }
});

test('manual settings, Chinese URLs, internal navigation, previews and unknown pages skip IP lookup', async () => {
  let calls = 0;
  for (const options of [
    { query: '?lang=en' }, { query: '?lang=zh' }, { saved: 'en' }, { saved: 'zh' },
    { path: '/zh/help/' }, { path: '/zh/' }, { path: '/unknown/' },
    { referrer: 'https://overflowbar.top/install/' }, { origin: 'http://localhost:4173' }
  ]) {
    await visit({ ...options, fetch: async () => { calls++; return Response.json({ country: 'CN' }); } }).done;
  }
  assert.equal(calls, 0);
});

test('manual English selection works with blocked storage even for CN visitors', async () => {
  const fetch = async () => Response.json({ country: 'CN' });
  const incoming = visit({ blocked: true, fetch });
  await incoming.done;
  assert.equal(incoming.redirected, 'https://overflowbar.top/zh/');
  const page = visit({ path: '/zh/', query: '?ref=share', hash: '#how-it-works', blocked: true, fetch });
  page.links[0].click();
  assert.equal(page.links[0].href, 'https://overflowbar.top/?ref=share&lang=en#how-it-works');
  const english = visit({ query: new URL(page.links[0].href).search, blocked: true, fetch });
  await english.done;
  assert.equal(english.redirected, undefined);
});

test('a late result cannot interrupt interaction, navigation or the timeout', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const event of ['click', 'keydown', 'hashchange', 'pagehide', 'timeout']) {
    let signal;
    const page = visit({ fetch: async (_, options) => {
      signal = options.signal;
      return Response.json({ country: 'CN' });
    } });
    if (event === 'timeout') t.mock.timers.tick(2500);
    else page.window.dispatchEvent(new Event(event));
    assert.equal(signal.aborted, true);
    await page.done;
    assert.equal(page.redirected, undefined);
  }
});
