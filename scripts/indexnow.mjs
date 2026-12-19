import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { publicPages } from './pages.mjs';

const root = resolve(import.meta.dirname, '..');
const { origin, indexNowKey: key } = JSON.parse(readFileSync(resolve(root, 'site.config.json')));

function isSitePage(url) {
  return typeof url === 'string' && url.startsWith(origin + '/') && /^\/(?:[a-z0-9-]+\/)*$/.test(url.slice(origin.length));
}

// Compare the static generator's page-specific markup. Bundle hashes and the
// shared navigation and footer change independently of the actual articles.
function searchContent(html) {
  const metadata = html.match(/<title>.*?<\/title>|<meta [^>]+>|<link rel="(?:canonical|alternate)" [^>]+>|<script type="application\/ld\+json">.*?<\/script>/gs);
  const main = html.match(/<main\b[^>]*>.*?<\/main>/s);
  return [metadata?.join('\n'), main?.[0]].join('\n');
}

export async function changedUrls(request = fetch) {
  // Read only known site URLs before Pages replaces the previous version.
  // A missing or unreachable copy keeps the new page eligible for notification.
  async function previous(url) {
    try {
      const response = await request(url, {
        redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { 'Cache-Control': 'no-cache' }
      });
      if (response.ok) return await response.text();
      if (response.status === 404 || response.status === 410) return '';
      throw new Error('HTTP ' + response.status);
    } catch (error) {
      console.warn('Could not compare ' + url + ' with production: ' + error.message);
      return '';
    }
  }

  const urls = publicPages.map(page => origin + '/' + page.path);
  const [sitemap, ...live] = await Promise.all([origin + '/sitemap.xml', ...urls].map(previous));
  const changed = urls.filter((_, index) => {
    const html = readFileSync(resolve(root, 'dist', publicPages[index].path, 'index.html'), 'utf8');
    return searchContent(html) !== searchContent(live[index]);
  });

  // A removed page no longer has a build output. Only accept clean directory
  // URLs on this domain from the old sitemap, and never fetch those values.
  const removed = new Set();
  for (const [, url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    if (isSitePage(url) && !urls.includes(url)) removed.add(url);
  }
  return [...changed, ...removed];
}

export async function notifyIndexNow(urlList, request = fetch) {
  if (!Array.isArray(urlList) || !urlList.every(isSitePage)) throw new Error('Invalid IndexNow page list');
  if (!urlList.length) {
    console.log('No search content changes. Skipping IndexNow.');
    return;
  }
  const { status } = await request('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ host: new URL(origin).hostname, key, keyLocation: origin + '/' + key + '.txt', urlList })
  });
  if (status !== 200 && status !== 202) throw new Error('IndexNow submission failed with HTTP ' + status);
  console.log('IndexNow accepted notification for ' + urlList.length + ' URLs (HTTP ' + status + '). Indexing is unconfirmed.');
}
