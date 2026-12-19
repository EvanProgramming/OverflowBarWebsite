import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { publicPages, routes } from '../scripts/pages.mjs';

const root = resolve(import.meta.dirname, '..');
const { origin } = JSON.parse(readFileSync(join(root, 'site.config.json')));
const output = join(root, 'dist');
const read = path => readFileSync(join(output, path), 'utf8');
const html = new Map(publicPages.map(({ path }) => ['/' + path, read(path + 'index.html')]));

test('only production HTTP visits upgrade, preserving paths, query strings and fragments', () => {
  const insecure = origin.replace('https:', 'http:');
  for (const [path, doc] of html) {
    const script = doc.match(/<head>[\s\S]*?<script>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(script, path);
    const suffix = path + '?source=readme&lang=zh#setup';
    for (const base of [insecure, origin, 'http://localhost:4141', 'http://example.test']) {
      const location = new URL(base + suffix);
      const redirects = [];
      location.replace = url => redirects.push(url);
      runInNewContext(script, { location });
      assert.deepEqual(redirects, base === insecure ? [origin + suffix] : []);
    }
  }
});

test('the sitemap lists all canonical pages with stable editorial dates', () => {
  const sitemap = read('sitemap.xml');
  const entries = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod><\/url>/g)];
  assert.equal(entries.length, html.size);
  for (const { path, updated } of publicPages) {
    assert.equal(entries.find(([,url]) => url === origin + '/' + path)?.[2], updated);
    assert.match(updated, /^\d{4}-\d\d-\d\d$/);
    assert.equal(new Date(updated).toISOString().slice(0, 10), updated);
  }
  for (const path of ['404.html', 'zh/404.html']) {
    assert.match(read(path), /name="robots" content="noindex, follow"/);
    assert.doesNotMatch(read(path), /rel="alternate"|application\/ld\+json/);
  }
});

test('both homepages describe the two-row illustration and identify the download icon', () => {
  for (const path of ['/', '/zh/']) {
    const doc = html.get(path);
    const picture = doc.match(/<img src="\/assets\/film\/cover\.webp"[^>]* alt="([^"]+)"/)?.[1];
    const icon = doc.match(/<img src="\/assets\/app-icon\.png[^"]*" width="72"[^>]* alt="([^"]+)"/)?.[1];
    assert.match(picture ?? '', path === '/' ? /second row/i : /第二排/);
    assert.match(icon ?? '', path === '/' ? /OverflowBar app icon/ : /OverflowBar.*图标/);
  }
});

test('canonical, social and alternate URLs agree in both directions', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const { path, originalPath, language, title, description } of publicPages) {
    const doc = html.get('/' + path);
    const url = origin + '/' + path;
    assert.deepEqual([...doc.matchAll(/rel="canonical" href="([^"]+)"/g)].map(m => m[1]), [url]);
    assert.ok(doc.includes('property="og:url" content="' + url + '"'));
    assert.ok(doc.includes('<html lang="' + language + '"'));
    assert.ok(doc.includes('<title>' + title.replaceAll('&', '&amp;') + '</title>'));
    assert.ok(doc.includes('name="description" content="' + description.replaceAll('&', '&amp;') + '"'));
    assert.match(doc, /name="robots" content="index, follow, max-image-preview:large"/);
    titles.add(title);
    descriptions.add(description);
    const en = '/' + originalPath;
    const zh = '/zh/' + originalPath;
    assert.deepEqual([...doc.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(([,lang,href]) => [lang,href]),
      [['en', origin + en], ['zh-Hans', origin + zh], ['x-default', origin + en]]);
    assert.deepEqual([...doc.matchAll(/<a data-language="[^"]+"[^>]+href="([^"]+)"/g)].map(m => m[1]), [en, zh]);
  }
  assert.equal(titles.size, html.size);
  assert.equal(descriptions.size, html.size);
});

test('rendered resources belong in the head, and headings and captions label their content', () => {
  for (const [path, doc] of html) {
    const [head, body] = doc.split('</head>');
    assert.equal((head.match(/data-href="liquid-glass"/g) ?? []).length, 1, path);
    assert.doesNotMatch(body, /<style\b/, path);
    if (path.includes('/guides/')) {
      assert.match(body, /<article\b[^>]*>[\s\S]*?<h1>[\s\S]*?<\/h1>[\s\S]*?<\/article>/, path);
    }
    for (const [, figure] of body.matchAll(/<figure\b[^>]*>([\s\S]*?)<\/figure>/g)) {
      if (figure.includes('<figcaption')) assert.match(figure, /<\/figcaption>\s*$/, path);
    }
  }
});

test('every guide has localized content links and anchors point to real sections', () => {
  for (const [path, doc] of html) {
    const ids = [...doc.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, path + ' has duplicate IDs');
    const main = doc.split('<main id="main">')[1].split('</main>')[0];
    for (const [,link] of doc.matchAll(/<a\b[^>]*?\shref="([/#][^"]*)"/g)) {
      const { pathname, hash } = new URL(link, origin + path);
      if (!pathname.endsWith('/')) continue;
      const target = html.get(pathname);
      assert.ok(target, path + ' missing link target ' + link);
      if (hash) assert.ok(target.includes('id="' + hash.slice(1) + '"'), path + ' missing anchor ' + link);
      if (main.includes('href="' + link + '"')) {
        assert.equal(pathname.startsWith('/zh/'), path.startsWith('/zh/'), path + ' wrong language ' + link);
      }
    }
    if (path === '/' || path === '/zh/') {
      for (const route of routes.filter(route => route.startsWith('guides/'))) {
        assert.ok(main.includes('href="' + path + route + '"'), path + ' homepage missing ' + route);
      }
    }
  }
});

test('page, software and article markup is attached to the canonical page and visible content', () => {
  for (const { path, source, article, updated, language, title } of publicPages) {
    const doc = html.get('/' + path);
    const graph = JSON.parse(doc.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])['@graph'];
    const entity = type => graph.find(node => node['@type'] === type);
    const web = entity('WebPage');
    assert.equal(web.url, origin + '/' + path);
    assert.equal(web.inLanguage, language);
    assert.equal(web.isPartOf['@id'], origin + '/#website');
    assert.equal(entity('WebSite').url, origin + '/');
    if (source === 'home') {
      const app = entity('SoftwareApplication');
      assert.equal(app['@id'], web.mainEntity['@id']);
      assert.ok(app.downloadUrl.endsWith('/OverflowBar-' + app.softwareVersion + '.dmg'));
      assert.ok(doc.includes('href="' + app.downloadUrl + '"'));
      assert.equal(app.offers.price, '0');
      assert.equal(app.aggregateRating, undefined);
    } else {
      assert.deepEqual(entity('BreadcrumbList').itemListElement.map(entry => entry.item), [
        origin + (language === 'en' ? '/' : '/zh/'), web.url
      ]);
    }
    assert.equal(Boolean(entity('Article')), article);
    if (article) {
      const item = entity('Article');
      assert.equal(item['@id'], web.mainEntity['@id']);
      assert.equal(item.headline, title);
      assert.equal(item.dateModified, updated);
      assert.equal(item.inLanguage, language);
      assert.ok(doc.includes('<time datetime="' + updated + '">'));
      if (item.image) {
        const { pathname } = new URL(item.image);
        assert.ok(existsSync(join(output, pathname)) && doc.includes('src="' + pathname + '"'));
      }
    }
  }
});
