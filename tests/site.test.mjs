import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const origin = JSON.parse(readFileSync(join(root, 'site.config.json'))).origin;
const directDownload = /^https:\/\/github\.com\/EvanProgramming\/OverflowBar\/releases\/download\/v([\d.]+)\/OverflowBar-\1\.dmg$/;
import { routes, publicPages, indexNowPayload } from '../scripts/pages.mjs';
const read = path => existsSync(path) ? readFileSync(path, 'utf8') : '';

test('each public route has complete, uniquely described HTML without JavaScript', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const route of routes) {
    const html = read(join(dist, route, 'index.html'));
    assert.ok(html.length > 5000, 'Missing complete HTML for /' + route);
    assert.match(html, /<html lang="en">/);
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
    assert.equal((html.match(/<main[ >]/g) || []).length, 1);
    assert.ok(html.includes('rel="canonical" href="' + origin + '/' + route + '"'));
    const title = html.match(/<title>(.*?)<\/title>/s)?.[1];
    const description = html.match(/name="description" content="([^"]+)"/)?.[1];
    assert.ok(title && description);
    titles.add(title); descriptions.add(description);
    const downloadLinks = [...html.matchAll(/<a[^>]+href="([^"]+)"[^>]*\bdownload=""/g)];
    assert.ok(downloadLinks.length > 0, 'Missing direct download link on /' + route);
    for (const [, href] of downloadLinks) assert.match(href, directDownload);
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
      assert.doesNotThrow(() => JSON.parse(json));
      assert.ok(!json.includes('aggregateRating'));
    }
  }
  assert.equal(titles.size, routes.length);
  assert.equal(descriptions.size, routes.length);
});

test('all local links and assets resolve, including nested routes and crawl files', () => {
  for (const route of routes) {
    const html = read(join(dist, route, 'index.html'));
    assert.ok(html, 'Page missing');
    for (const [, url] of html.matchAll(/(?:href|src|poster)="(\/[^"#]*)(?:#[^"]*)?"/g)) {
      const file = join(dist, new URL(url, origin).pathname);
      assert.ok(existsSync(file), 'Broken local URL: ' + url);
      if (statSync(file).isDirectory()) assert.ok(existsSync(join(file, 'index.html')));
    }
  }
  assert.match(read(join(dist, 'robots.txt')), /Allow: \/\nSitemap: https:\/\//);
  const sitemap = read(join(dist, 'sitemap.xml'));
  for (const route of routes) assert.ok(sitemap.includes(origin + '/' + route));
  assert.ok(existsSync(join(dist, '404.html')));
});

test('installation explains material permission, signing, and compatibility limits', () => {
  const html = read(join(dist, 'install/index.html'));
  for (const text of ['Accessibility', 'Screen Recording', 'not notarized', 'macOS 27', 'Intel', 'not physically tested', 'brew tap EvanProgramming/overflowbar', 'brew install --cask EvanProgramming/overflowbar/overflowbar']) assert.ok(html.includes(text), 'Missing: ' + text);
  assert.ok(!html.includes('spctl --master-disable'));
});

test('both languages advertise verified macOS 27 compatibility', () => {
  for (const [prefix, homeVersions, supportStatus] of [
    ['', 'macOS 15, 26 &amp; 27', 'Supported and verified.'],
    ['zh/', 'macOS 15、26 和 27', '已支持并通过实机验证。']
  ]) {
    const home = read(join(dist, prefix, 'index.html'));
    const install = read(join(dist, prefix, 'install/index.html'));
    assert.ok(home.includes(homeVersions));
    assert.match(home, /"operatingSystem":"macOS 15, macOS 26, macOS 27"/);
    assert.ok(install.includes('<th scope="row">macOS 27</th><td><strong>' + supportStatus + '</strong>'));
  }
});

test('media and page enhancements remain within lightweight transfer budgets', () => {
  const home = read(join(dist, 'index.html'));
  const entry = home.match(/<script type="module" src="([^"]+)">/)?.[1];
  assert.ok(entry, 'Missing local enhancement bundle');
  const js = read(join(dist, entry));
  assert.ok(js.length > 100, 'Missing website interactions');
  assert.ok(gzipSync(js).length < 150 * 1024, 'Glass enhancement exceeds its transfer budget');
  for (const file of [
    'reveal.mp4', 'selection.mp4', 'original-menu.mp4',
    'film/one-more-row.mp4', 'film/one-more-row-portrait.mp4',
    'feature-media/reveal-demo.mp4', 'feature-media/original-menu-demo.mp4'
  ]) {
    const path = join(dist, 'assets', file);
    assert.ok(existsSync(path), 'Missing product media: ' + file);
    assert.ok(statSync(path).size < 2 * 1024 * 1024, 'Video exceeds budget: ' + file);
  }
});

test('every useful public page can be reached through another page', () => {
  for (const target of routes.filter(Boolean)) {
    assert.ok(routes.filter(route => route !== target).some(route => read(join(dist, route, 'index.html')).includes('href="/' + target + '"')), 'Orphaned page: /' + target);
  }
});

test('JavaScript-dependent controls are hidden until initialized', () => {
  for (const locale of ['', 'zh/']) {
    const home = read(join(dist, locale, 'index.html'));
    const install = read(join(dist, locale, 'install/index.html'));
    assert.match(home, /class="preview-controls" hidden=""/);
    assert.match(install, /<div hidden="" class="code-actions"/);
  }
});

test('small informational labels meet WCAG AA contrast', () => {
  const css = read(join(root, 'src/site.css'));
  const luminance = hex => {
    const rgb = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
  };
  const color = name => {
    const value = css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];
    assert.ok(value, 'Missing color: ' + name);
    return value;
  };
  const muted = color('muted');
  const blue = color('blue');
  const mist = color('mist');
  const paper = color('paper');
  for (const [selector, foreground, background] of [
    ['Contents label', muted, mist],
    ['License footer', muted, mist],
    ['Preview caption', muted, mist],
    ['Compatibility note', muted, paper],
    ['Text links', blue, mist],
    ['Quiet glass button text', color('ink'), color('control-fill')],
    ['Download text', paper, blue]
  ]) {
    const values = [luminance(foreground), luminance(background)].sort((a, b) => a - b);
    const contrast = (values[1] + .05) / (values[0] + .05);
    assert.ok(contrast >= 4.5, selector + ' contrast is ' + contrast.toFixed(2));
  }
});

test('GitHub Pages output uses the owned domain and excludes temporary review pages', () => {
  assert.equal(origin, 'https://overflowbar.top');
  assert.equal(read(join(dist, 'CNAME')).trim(), 'overflowbar.top');
  assert.ok(existsSync(join(dist, '.nojekyll')));
  assert.ok(!existsSync(join(dist, '__responsive-review.html')));
  const verificationFile = JSON.parse(readFileSync(join(root, 'site.config.json'))).googleVerificationFile;
  assert.equal(read(join(dist, verificationFile)).trim(), 'google-site-verification: ' + verificationFile);
});

test('the LLM summary documents verified product facts and only canonical public pages', () => {
  const summary = read(join(dist, 'llms.txt'));
  for (const fact of ['Accessibility permission is required', 'Screen Recording permission is optional', 'macOS 15, 26, and 27', 'macOS 27 support is verified', 'not notarized', 'GPL-3.0', 'Ice', 'Thaw', 'does not provide search', 'overflowbar.top']) assert.ok(summary.includes(fact), 'Missing verified LLM fact: ' + fact);
  for (const route of routes) assert.ok(summary.includes(origin + '/' + route), 'Missing canonical page: /' + route);
  assert.match(summary.match(/Latest official download: (\S+)/)?.[1] ?? '', directDownload);
  assert.ok(!summary.includes('profiles, or a global toggle shortcut coming soon'));
});

test('the IndexNow key is a matching 32-character hexadecimal root file', () => {
  const key = JSON.parse(readFileSync(join(root, 'site.config.json'))).indexNowKey;
  assert.match(key, /^[a-f0-9]{32}$/);
  assert.equal(read(join(dist, key + '.txt')).trim(), key);
});

test('the guide states icon support limits and links to help and compatibility', () => {
  const html = read(join(dist, 'guides/mac-menu-bar-overflow/index.html'));
  const answer = html.slice(html.indexOf('<article class="document-content">'), html.indexOf('<section id="space">'));
  assert.match(answer, /selected supported icons/i);
  assert.match(answer, /cannot manage every icon hidden by a MacBook notch/i);
  assert.match(answer, /protected controls/i);
  assert.match(answer, /href="\/help\/"/);
  assert.match(answer, /href="\/install\/#compatibility"/);
});

test('the manager comparison is sourced, transparent, and accurate for OverflowBar', () => {
  const html = read(join(dist, 'guides/mac-menu-bar-managers/index.html'));
  for (const text of ['Mac menu bar managers', 'OverflowBar team', '<table>', 'Bartender and four free alternatives', '<time datetime=', 'Bartender', 'Ice', 'Thaw', 'Hidden Bar', 'Screen Recording', 'macOS 27 support is verified', 'does not provide item search']) assert.ok(html.includes(text), 'Missing comparison fact: ' + text);
  for (const link of ['https://www.macbartender.com/', 'https://icemenubar.app/', 'https://github.com/thaw-app/Thaw', 'https://github.com/consolelabs/hidden']) assert.ok(html.includes(link), 'Missing primary product source: ' + link);
  assert.match(html, /rel="canonical" href="https:\/\/overflowbar\.top\/guides\/mac-menu-bar-managers\/"/);
  assert.ok(read(join(dist, 'sitemap.xml')).includes('https://overflowbar.top/guides/mac-menu-bar-managers/'));
});

test('Pages notifies IndexNow after deployment and reports receipt without claiming indexing', () => {
  const workflow = read(join(root, '.github/workflows/pages.yml'));
  assert.match(workflow, /api\.indexnow\.org\/indexnow/);
  assert.match(workflow, /200\|202/);
  assert.match(workflow, /accepted notification/);
  assert.match(workflow, /JSON.stringify\(indexNowPayload\(config\)\)/);
  const payload = indexNowPayload(JSON.parse(read(join(root, 'site.config.json'))));
  assert.equal(payload.host, new URL(origin).hostname);
  assert.equal(payload.keyLocation, origin + '/' + payload.key + '.txt');
  const urls = [...read(join(dist, 'sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(payload.urlList, urls);
  assert.equal(new Set(urls).size, publicPages.length);
  assert.ok(!urls.some(url => /404|[?#]/.test(url)));
});

test('both homepages prerender the product preview, download and FAQ', () => {
  for (const route of ['', 'zh/']) {
    const html = read(join(dist, route, 'index.html'));
    assert.match(html, /data-glass="preview"/);
    for (const video of ['selection.mp4', 'feature-media/reveal-demo.mp4', 'feature-media/original-menu-demo.mp4']) {
      assert.ok(html.includes(`href="/assets/${video}"`), `Missing fallback link to ${video}`);
    }
    assert.match(html, /data-glass="faq"[\s\S]+?<details>/);
    for (const [, href] of html.matchAll(/data-glass="(?:navdownload|download)"[^>]+data-href="([^"]+)"/g)) {
      assert.match(href, directDownload);
    }
    assert.match(html, /<video[^>]*preload="none"/);
    assert.doesNotMatch(html, /src="[^"]*\.mp4"/);
  }
});

test('film covers fit the initial load and both cuts can start progressively', () => {
  for (const [cover, budget] of [['cover.webp', 30], ['cover-small.webp', 18]]) {
    assert.ok(statSync(join(dist, 'assets/film', cover)).size < budget * 1024);
  }
  for (const suffix of ['', '-portrait']) {
    const bytes = readFileSync(join(dist, 'assets/film', 'one-more-row' + suffix + '.mp4'));
    assert.ok(bytes.indexOf('moov') > 0 && bytes.indexOf('moov') < bytes.indexOf('mdat'));
  }
});

test('both languages reference the current brand exports on every page', () => {
  for (const lang of ['', 'zh/']) {
    for (const route of [...routes, '404.html']) {
      const html = read(join(dist, lang, route, route === '404.html' ? '' : 'index.html'));
      for (const name of ['app-icon', 'favicon', 'social-preview']) {
        const path = '/assets/' + name + '.png';
        const hash = createHash('sha256').update(readFileSync(join(dist, path))).digest('hex').slice(0, 12);
        const uses = html.split(path).slice(1);
        assert.ok(uses.length && uses.every(use => use.startsWith('?v=' + hash)), lang + route + ' ' + name);
      }
    }
  }
});
