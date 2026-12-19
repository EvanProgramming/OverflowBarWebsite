import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { changedUrls, notifyIndexNow } from '../scripts/indexnow.mjs';

const root = resolve(import.meta.dirname, '..');
const { origin, indexNowKey } = JSON.parse(readFileSync(resolve(root, 'site.config.json')));
const built = path => readFileSync(resolve(root, 'dist', path.slice(1) + (path.endsWith('/') ? 'index.html' : '')), 'utf8');
const sitemap = built('/sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);

// Stand in for the old Pages deployment. No external requests during tests.
const published = overrides => async (url, options) => {
  assert.equal(new URL(url).origin, origin);
  assert.equal(options.redirect, 'manual');
  const path = new URL(url).pathname;
  return overrides[path] ?? new Response(built(path));
};

test('no change, asset rebuilds and shared footer edits do not trigger a submission', async t => {
  const log = t.mock.method(console, 'log', () => {});
  const pages = published({
    '/': new Response(built('/').replace('/assets/language.js', '/assets/previous.js')
      .replace('<footer ', '<footer data-layout="old" '))
  });
  const changed = await changedUrls(pages);
  assert.deepEqual(changed, []);
  await notifyIndexNow(changed, () => assert.fail('empty update sent'));
  assert.match(log.mock.calls[0].arguments[0], /Skipping IndexNow/);
});

test('only changed content, metadata, new URLs and removed local pages are selected', async () => {
  const removed = origin + '/guides/old/';
  const old = sitemap.replace('</urlset>', [removed, removed, 'https://example.org/ignore/',
    origin + '/?bad=1', origin + '/404.html'].map(url => '<url><loc>' + url + '</loc></url>').join('') + '</urlset>');
  const changed = await changedUrls(published({
    '/sitemap.xml': new Response(old),
    '/zh/': new Response(built('/zh/').replace(/alt="OverflowBar 应用图标[^"]*"/, 'alt=""')),
    '/install/': new Response(built('/install/').replaceAll(/OverflowBar-[\d.]+\.dmg/g, 'previous.dmg')),
    '/help/': new Response(built('/help/').replace('<title>', '<title>Previous ')),
    '/guides/macos-27-menu-bar/': new Response(null, { status: 404 })
  }));
  assert.deepEqual(changed, ['/install/', '/help/', '/guides/macos-27-menu-bar/', '/zh/', '/guides/old/'].map(path => origin + path));
});

test('a failed comparison keeps only the affected page eligible', async t => {
  const warn = t.mock.method(console, 'warn', () => {});
  assert.deepEqual(await changedUrls(published({ '/zh/help/': new Response(null, { status: 503 }) })), [origin + '/zh/help/']);
  assert.equal(warn.mock.callCount(), 1);
});

test('an unavailable site keeps current sitemap URLs eligible without inventing removals', async t => {
  const warn = t.mock.method(console, 'warn', () => {});
  assert.deepEqual(await changedUrls(async () => new Response(null, { status: 503 })), urls);
  assert.equal(warn.mock.callCount(), urls.length + 1);
});

test('IndexNow receives just the selected URLs and rejects unsuccessful delivery', async t => {
  const log = t.mock.method(console, 'log', () => {});
  const selected = [origin + '/help/', origin + '/zh/help/'];
  const send = async (url, options) => {
    assert.equal(url, 'https://api.indexnow.org/indexnow');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), {
      host: new URL(origin).hostname, key: indexNowKey, keyLocation: origin + '/' + indexNowKey + '.txt', urlList: selected
    });
    return new Response(null, { status: 202 });
  };
  await notifyIndexNow(selected, send);
  assert.match(log.mock.calls[0].arguments[0], /accepted notification for 2 URLs .*Indexing is unconfirmed/);
  await notifyIndexNow(urls, async () => new Response(null, { status: 200 }));
  await assert.rejects(notifyIndexNow(['https://example.org/'], () => assert.fail('wrong domain sent')), /Invalid/);
  await assert.rejects(notifyIndexNow(selected, async () => new Response(null, { status: 429 })), /429/);
});

test('Pages compares before publishing and only notifies after a successful deploy', () => {
  const workflow = readFileSync(resolve(root, '.github/workflows/pages.yml'), 'utf8');
  assert.match(workflow, /await changedUrls\(\)[\s\S]*actions\/deploy-pages@[\s\S]*await notifyIndexNow\(/);
  assert.ok(workflow.includes('changed_urls: ${{ steps.indexnow.outputs.urls }}'));
  assert.ok(workflow.includes('CHANGED_URLS: ${{ needs.build.outputs.changed_urls }}'));
  assert.ok(workflow.includes('JSON.parse(process.env.CHANGED_URLS)'));
});
