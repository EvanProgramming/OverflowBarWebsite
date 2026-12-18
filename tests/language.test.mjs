import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, existsSync } from 'node:fs';
import { routes } from '../scripts/pages.mjs';
const scriptURL = new URL('../assets/language.js', import.meta.url);
function visit({ path = '/', languages = ['en-US'], zone = 'UTC', saved, blocked = false, query = '', hash = '' } = {}) {
  const storage = new Map(saved ? [['overflowbar.language', saved]] : []);
  let redirected;
  const location = new URL('https://overflowbar.top' + path + query + hash);
  location.replace = value => { redirected = value; };
  const english = path.replace(/^\/zh\//, '/');
  const links = ['en', 'zh'].map(language => ({
    href: location.origin + (language === 'zh' ? '/zh' : '') + english,
    dataset: { language }, addEventListener(_, callback) { this.click = callback; }
  }));
  const context = vm.createContext({
    location, URL, navigator: { languages },
    window: { addEventListener() {} },
    document: { querySelectorAll: () => links, querySelector: () => routes.includes(english.slice(1)) },
    localStorage: { getItem: key => { if (blocked) throw Error('blocked'); return storage.get(key) || null; }, setItem: (key, value) => { if (blocked) throw Error('blocked'); storage.set(key, value); } },
    Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: zone }) }) }
  });
  assert.ok(existsSync(scriptURL), 'Language selection script is missing');
  vm.runInContext(readFileSync(scriptURL, 'utf8'), context);
  return { redirected, storage, links };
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
  assert.equal(visit({ path: '/zh/help/', query: '?lang=en', hash: '#privacy', blocked: true }).redirected, 'https://overflowbar.top/help/#privacy');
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
