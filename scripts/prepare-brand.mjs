// Export browser-sized icons and a share card from the official app artwork.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const asset = name => resolve(root, 'assets', name);
const data = (mime, path) => 'data:' + mime + ';base64,' + readFileSync(path).toString('base64');
const icon = data('image/png', process.argv[2]);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`<!doctype html>
    <style>
      @font-face { font-family: Geist; src: url(${data('font/woff2', resolve(root, 'node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2'))}); font-weight: 100 900; }
      body { margin: 0; background: #fafaf9; color: #151a29; font-family: Geist; padding: 44px 64px; }
      header { display: flex; align-items: center; gap: 16px; font-size: 34px; font-weight: 650; letter-spacing: -.04em; }
      h1 { margin: 24px 0 16px; font-size: 76px; line-height: .98; letter-spacing: -.055em; font-weight: 650; }
      span { color: #244cc8; }
      p { margin: 0; font-size: 24px; color: #424248; }
      main { margin-top: 32px; height: 222px; border-radius: 22px; overflow: hidden; }
      main img { display: block; width: 100%; }
    </style>
    <header><img width="68" height="68" src="${icon}">OverflowBar</header>
    <h1>Give your menu bar<br><span>a second row.</span></h1>
    <p>Free &amp; open source. Made for Mac.</p>
    <main><img src="${data('image/webp', asset('row-open.webp'))}"></main>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: asset('social-preview.png') });
  for (const [name, size] of [['app-icon.png', 180], ['favicon.png', 64]]) {
    await page.setContent(`<body style="margin:0"><img src="${icon}" width="${size}" height="${size}">`);
    await page.locator('img').screenshot({ path: asset(name), omitBackground: true });
  }
} finally {
  await browser.close();
}
