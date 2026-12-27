import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { chromium, webkit } from 'playwright';
import { routes, publicPages } from './pages.mjs';

const browsers = (process.env.TEST_BROWSERS ?? 'chromium').split(',');
const engine = { chromium, webkit };
const output = process.env.SCREENSHOT_DIR ?? 'review';
const server = spawn(process.execPath, ['scripts/serve.mjs'], {
  env: { ...process.env, PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit']
});

try {
  const [listening] = await once(server.stdout, 'data', { signal: AbortSignal.timeout(6000) });
  const origin = listening.toString().trim().slice('OverflowBar preview: '.length);
  await mkdir(output, { recursive: true });
  for (const name of browsers) {
    const launchOptions = name === 'chromium' && process.env.CHROMIUM_CHANNEL
      ? { channel: process.env.CHROMIUM_CHANNEL } : {};
    const browser = await engine[name].launch(launchOptions);
    try {
      await verifyChristmas(browser, name, origin);
      await verifyFilm(browser, name, origin);
      await verify(browser, name, origin);
    } finally {
      await browser.close();
    }
  }
} finally {
  server.kill();
}

async function verify(browser, name, origin) {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1440, height: 980 } });
  const page = await context.newPage();
  const pageErrors = [];
  const initialRequests = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const record = request => initialRequests.push(request);
  page.on('request', record);
  await page.goto(origin);
  await page.getByRole('radio', { name: 'Open', exact: true }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${output}/${name}-home-desktop.png`, animations: 'disabled' });
  // WebKit includes same-origin blob URLs in its network events.
  assert.ok(initialRequests.every(request => {
    const url = new URL(request.url());
    return url.origin === origin && request.resourceType() !== 'media' && !url.pathname.endsWith('.mp4');
  }),
    'First paint uses only same-origin assets and loads no video');
  page.off('request', record);
  assert.deepEqual(await page.evaluate(async () => {
    const icon = new Image();
    icon.src = '/favicon.ico';
    await icon.decode();
    return [icon.naturalWidth, icon.naturalHeight];
  }), [64, 64], 'Browsers can decode the default favicon URL');
  const groups = page.getByRole('radiogroup');
  await page.locator('#how-it-works').scrollIntoViewIfNeeded();
  await groups.nth(1).waitFor();
  const tabColors = () => groups.evaluateAll(tracks => tracks.map(track => {
    const highlight = track.querySelector('[data-glass-highlight]');
    return {
      track: getComputedStyle(track).backgroundColor,
      fill: getComputedStyle(highlight).backgroundColor,
      text: getComputedStyle(highlight.parentElement).color
    };
  }));
  await page.emulateMedia({ colorScheme: 'light' });
  const lightTabs = await tabColors();
  await page.emulateMedia({ colorScheme: 'dark' });
  assert.deepEqual(await tabColors(), lightTabs,
    'The preview and gallery tabs keep the light site palette when the OS is dark');
  await page.emulateMedia({ colorScheme: 'light' });

  const selected = page.getByRole('radio', { name: 'Open', exact: true });
  await selected.focus();
  await page.keyboard.press('ArrowRight');
  await page.getByAltText('The second row with Edit Layout and Settings on the right.').waitFor();
  await page.getByRole('radio', { name: 'Closed' }).click();
  await page.getByAltText('The Mac menu bar with the OverflowBar second row closed.').waitFor();

  const player = page.locator('.preview-media video');
  // Slow this short recording so a loaded CI runner can exercise the pause window.
  await player.evaluate(video => { video.defaultPlaybackRate = 0.125; });
  await page.getByRole('button', { name: 'Play demo' }).click();
  await page.getByRole('button', { name: 'Pause demo' }).waitFor();
  await page.getByRole('button', { name: 'Pause demo' }).click();
  await page.getByRole('button', { name: 'Resume demo' }).waitFor();
  assert.equal(await player.isVisible(), true, 'Pause keeps the current video frame visible');
  await page.getByRole('button', { name: 'Resume demo' }).click();
  await page.getByRole('button', { name: 'Pause demo' }).waitFor();
  await page.getByRole('radio', { name: 'Closed' }).click();
  assert.equal(await player.isVisible(), false);
  assert.equal(await player.getAttribute('src'), null);

  await page.route('**/assets/reveal.mp4', route => route.abort());
  await page.getByRole('button', { name: 'Play demo' }).click();
  await page.getByText('The recording could not play.', { exact: false }).waitFor();
  assert.equal(await player.isVisible(), false);
  await page.unroute('**/assets/reveal.mp4');

  const tour = page.locator('#how-it-works');
  const panel = tour.locator('[data-glass-accordion-panel][data-open]');
  const next = tour.getByRole('button', { name: 'Next feature' });
  const previous = tour.getByRole('button', { name: 'Previous feature' });
  await panel.getByRole('heading', { name: 'Choose what stays visible' }).waitFor();
  const layoutLink = panel.getByRole('link', { name: 'Menu Bar Layout with Find icons', exact: false });
  await layoutLink.press('Enter');
  const viewer = page.getByRole('dialog', { name: 'Screenshot viewer' });
  await viewer.getByRole('button', { name: 'Full size' }).click();
  assert.equal(await viewer.locator('img').evaluate(image => image.clientWidth), 1240);
  await page.keyboard.press('Escape');
  assert.equal(await layoutLink.evaluate(link => link === document.activeElement), true, 'Escape returns to the same screenshot');
  await panel.getByRole('radio', { name: 'Layout' }).press('ArrowRight');
  const setupPreview = panel.getByRole('img', { name: 'OverflowBar Setup with a sample second row', exact: false });
  await setupPreview.waitFor();
  const setupLink = panel.getByRole('link', { name: 'OverflowBar Setup with a sample', exact: false });
  await setupLink.press('Enter');
  await viewer.getByRole('img', { name: 'OverflowBar Setup with a sample', exact: false }).waitFor();
  assert.equal(await viewer.locator('img').evaluate(async image => { await image.decode(); return image.naturalWidth; }), 1072);
  await page.keyboard.press('Escape');
  assert.equal(await setupLink.evaluate(link => link === document.activeElement), true, 'Focus follows the active gallery tab');
  await panel.getByRole('radio', { name: 'Access', exact: true }).click();
  await panel.getByRole('img', { name: 'The permission guide showing', exact: false }).waitFor();
  await panel.getByRole('radio', { name: 'Setup', exact: true }).click();
  await verifyFeatureVideo(page, panel, 'permission-guide.mp4', 'Watch permission guide');
  const back = panel.getByRole('button', { name: 'Back to screenshots' });
  await back.press('Enter');
  await setupPreview.waitFor();
  assert.equal(await panel.getByRole('button', { name: 'Watch permission guide' }).evaluate(node => node === document.activeElement), true,
    'Returning to the gallery retains focus on the video button');
  await tour.locator('.feature-stage').screenshot({ path: `${output}/${name}-features-desktop.png`, animations: 'disabled' });
  await next.click();
  await panel.getByRole('heading', { name: 'Reveal icons on demand' }).waitFor();
  await panel.getByRole('radio', { name: 'Closed' }).click();
  await panel.getByRole('img', { name: 'The same menu bar with the second row tucked away.' }).waitFor();
  await verifyFeatureVideo(page, panel, 'reveal.mp4');
  await previous.click();
  await tour.locator('video').waitFor({ state: 'detached' });
  await panel.getByRole('heading', { name: 'Choose what stays visible' }).waitFor();
  await tour.getByRole('button', { name: 'Close feature' }).click();
  await panel.waitFor({ state: 'detached' });
  const original = tour.getByRole('button', { name: 'Open the original menus' });
  await original.press('Enter');
  await panel.getByRole('heading', { name: 'Open the original menus' }).waitFor();
  assert.equal(await panel.evaluate(element => element === document.activeElement), true,
    'The open feature card receives keyboard focus');
  await panel.getByRole('radio', { name: 'Ollama' }).click();
  await panel.getByRole('img', { name: 'Ollama’s own menu with Open Ollama and Settings.', exact: false }).waitFor();
  await verifyFeatureVideo(page, panel, 'feature-media/original-menu-demo.mp4');
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'detached' });
  await original.waitFor();
  assert.equal(await original.evaluate(element => element === document.activeElement), true,
    'Escape returns focus to the feature pill');

  await page.locator('.faq-section').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Which permissions does it need?' }).click();
  await page.getByText('Accessibility lets OverflowBar arrange', { exact: false }).waitFor();
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  assert.deepEqual(audit.violations.map(failure => [failure.id, failure.nodes.map(node => node.target)]), []);

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 940 });
    for (const prefix of ['', 'zh/']) {
      const lang = prefix ? 'zh' : 'en';
      for (const path of routes) {
        const response = await page.goto(`${origin}/${prefix}${path}?lang=${lang}`);
        assert.equal(response.status(), 200);
        assert.equal(await page.locator('h1').count(), 1);
        await page.evaluate(() => document.fonts.ready);
        if (width === 390 && path) {
          const report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
          assert.deepEqual(report.violations.map(failure => [failure.id, failure.nodes.map(node => node.target)]), [], prefix + path);
          if (path.startsWith('guides/')) {
            await page.screenshot({ path: `${output}/${name}-${lang}-${path.split('/')[1]}.png`, fullPage: true });
          }
        }
        const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
        assert.ok(fits, `Horizontal page overflow at ${prefix}${path} / ${width}px`);
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 940 });
  await page.goto(`${origin}/zh/?lang=zh`);
  await page.getByRole('radio', { name: '展开' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${output}/${name}-home-mobile-zh.png`, animations: 'disabled' });
  await page.getByRole('radio', { name: '收起' }).click();
  await page.getByAltText('OverflowBar 第二排收起时的 Mac 菜单栏。').waitFor();

  await tour.scrollIntoViewIfNeeded();
  const nextChinese = tour.getByRole('button', { name: '下一项功能' });
  await tour.screenshot({ path: `${output}/${name}-features-mobile-zh.png`, animations: 'disabled' });
  await panel.getByRole('img', { name: '布局编辑器上方', exact: false }).click();
  const shot = page.getByRole('dialog', { name: '查看截图' });
  await shot.getByRole('button', { name: '原始大小' }).click();
  assert.ok(await shot.locator('.shot-viewport').evaluate(view => view.scrollWidth > view.clientWidth));
  await shot.getByRole('button', { name: '适应窗口' }).click();
  await shot.getByRole('button', { name: '关闭' }).click();
  await nextChinese.click();
  await panel.getByRole('heading', { name: '需要时展开第二排' }).waitFor();
  await nextChinese.click();
  await panel.getByRole('heading', { name: '照常打开应用菜单' }).waitFor();
  await panel.getByRole('radio', { name: 'Ollama' }).click();
  await panel.getByRole('img', { name: 'Ollama 原来的菜单，可打开应用或进入设置。' }).waitFor();
  await panel.getByRole('radio', { name: '应用菜单' }).click();
  await panel.screenshot({ path: `${output}/${name}-features-menu-mobile-zh.png`, animations: 'disabled' });
  await page.setViewportSize({ width: 320, height: 940 });
  assert.equal(await panel.evaluate(node => node.getBoundingClientRect().right <= innerWidth), true,
    'The open feature card fits at 320px');

  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async text => { window.testCopiedCommands = text; } }
  }));
  await page.goto(`${origin}/zh/install/?lang=zh#homebrew`);
  await verifyPermissionCaptions(page, 'zh-CN');
  await page.getByRole('button', { name: '复制命令' }).click();
  await page.getByText('两条命令已复制。').waitFor();
  assert.match(await page.evaluate(() => window.testCopiedCommands), /brew tap[\s\S]+brew install --cask/);
  await page.getByRole('link', { name: 'EN', exact: true }).click();
  await page.waitForURL('**/install/#homebrew');
  await verifyPermissionCaptions(page, 'en');
  await page.goto(origin + '/guides/macos-27-menu-bar/?ref=guide');
  await page.locator('.document-toc a[href="#restore"]').click();
  await page.getByRole('link', { name: '中文', exact: true }).click();
  await page.waitForURL('**/zh/guides/macos-27-menu-bar/?ref=guide#restore');
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
  assert.deepEqual(pageErrors, [], 'No script errors while opening or using the pages');

  const slow = await browser.newPage({ locale: 'en-US' });
  let allowBundle;
  const blockedBundle = new Promise(resolve => { allowBundle = resolve; });
  await slow.route('**/assets/client-*.js', async route => {
    await blockedBundle;
    await route.continue();
  });
  await slow.goto(origin, { waitUntil: 'commit' });
  const nativeQuestion = slow.locator('summary').filter({ hasText: 'Which permissions does it need?' });
  try {
    await nativeQuestion.focus();
    await slow.keyboard.press('Enter');
  } finally {
    allowBundle();
  }
  await slow.locator('.film-link[aria-haspopup="dialog"]:visible').waitFor();
  await slow.locator('.hero-preview').scrollIntoViewIfNeeded();
  await slow.getByRole('radio', { name: 'Open' }).waitFor();
  assert.equal(await nativeQuestion.evaluate(node => node.parentElement.open && node === document.activeElement), true,
    'A native FAQ opened before the bundle arrives stays open and focused');

  const plain = await browser.newPage({ javaScriptEnabled: false, locale: 'en-US' });
  await plain.goto(origin);
  await plain.getByAltText('Five sample icons in a glass row', { exact: false }).waitFor();
  assert.equal(await plain.locator('#how-it-works article').count(), 3,
    'All three feature stories are available without JavaScript');
  assert.equal(await plain.locator('#how-it-works article .shot-link img').count(), 7);
  assert.equal(await plain.getByRole('link', { name: 'Watch permission guide' }).count(), 1);
  assert.equal(await plain.getByRole('link', { name: 'Play feature video' }).count(), 2);
  const fallbackFilm = plain.locator('.film-link:visible');
  assert.equal(await fallbackFilm.getAttribute('href'), '/assets/film/one-more-row.mp4');
  await plain.setViewportSize({ width: 390, height: 844 });
  assert.equal(await fallbackFilm.getAttribute('href'), '/assets/film/one-more-row-portrait.mp4');
  const downloadUrl = await plain.getByRole('link', { name: 'Download for Mac' }).first().getAttribute('href');
  assert.match(downloadUrl, /^https:\/\/github\.com\/EvanProgramming\/OverflowBar\/releases\/download\/v([\d.]+)\/OverflowBar-\1\.dmg$/);
  await plain.getByText('Which permissions does it need?', { exact: true }).click();
  await plain.getByText('Accessibility lets OverflowBar arrange', { exact: false }).waitFor();
  for (const { path, language } of publicPages) {
    const pageResponse = await plain.goto(origin + '/' + path);
    assert.equal(pageResponse.status(), 200);
    assert.equal(await plain.locator('html').getAttribute('lang'), language);
    assert.equal(await plain.locator('main h1').count(), 1);
    assert.ok(await plain.locator('main').innerText());
    assert.equal(await plain.locator('nav.language-switch a[href*="?"]').count(), 0);
  }
  for (const prefix of ['', 'zh/']) {
    const response = await plain.goto(`${origin}/${prefix}no-such-page`);
    assert.equal(response.status(), 404);
    assert.equal(await plain.locator('h1').textContent(), prefix ? '找不到页面。' : 'Page not found.');
  }

  const fallback = await browser.newPage({ colorScheme: 'dark', reducedMotion: 'reduce', locale: 'en-US' });
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : getContext.call(this, kind, ...args);
    };
  });
  await fallback.goto(origin);
  await fallback.locator('.hero-preview').scrollIntoViewIfNeeded();
  await fallback.getByRole('radio', { name: 'Closed' }).click();
  await fallback.getByAltText('The Mac menu bar with the OverflowBar second row closed.').waitFor();
  await fallback.locator('#how-it-works').scrollIntoViewIfNeeded();
  await fallback.getByRole('button', { name: 'Next feature' }).click();
  await fallback.locator('#how-it-works [data-glass-accordion-panel][data-open]').getByRole('heading', { name: 'Reveal icons on demand' }).waitFor();

  await fallback.route(downloadUrl, route => route.abort());
  for (const [path, count, status] of [
    ['/?lang=en', 2, 'Download started'],
    ['/install/?lang=en', 1, 'Download started'],
    ['/guides/mac-menu-bar-overflow/?lang=en', 1, 'Download started'],
    ['/guides/mac-menu-bar-managers/?lang=en', 1, 'Download started'],
    ['/zh/?lang=zh', 2, '已开始下载'],
    ['/zh/install/?lang=zh', 1, '已开始下载'],
    ['/zh/guides/mac-menu-bar-overflow/?lang=zh', 1, '已开始下载'],
    ['/zh/guides/mac-menu-bar-managers/?lang=zh', 1, '已开始下载']
  ]) {
    await fallback.goto(origin + path);
    const navDownload = fallback.locator('.nav-download a[data-glass-host]');
    assert.equal(await navDownload.getAttribute('href', { timeout: 2000 }), downloadUrl);
    await Promise.all([fallback.waitForRequest(downloadUrl), navDownload.press('Enter')]);
    assert.equal(fallback.url(), origin + path);

    await fallback.locator('[data-glass="download"]').last().scrollIntoViewIfNeeded();
    const buttons = fallback.locator('[data-glass="download"] button');
    await buttons.nth(count - 1).waitFor();
    assert.equal(await buttons.count(), count);
    for (let index = 0; index < count; index++) {
      const button = buttons.nth(index);
      const [request] = await Promise.all([fallback.waitForRequest(downloadUrl), button.press('Enter')]);
      assert.equal(request.method(), 'GET');
      assert.equal(fallback.url(), origin + path);
      const success = button.and(fallback.locator('[data-state="success"]'));
      await success.waitFor();
      assert.equal(await success.getByRole('status').textContent(), status);
      assert.equal(await fallback.locator('canvas[data-sweep-band]').count(), 0);
    }
  }
  console.log(`${name}: ${publicPages.length} routes at four widths, both 404s, downloads, keyboard, video, feature accordion, FAQ, locale switching, copy, Axe, and fallbacks passed.`);
}

async function verifyPermissionCaptions(page, language) {
  const demo = page.locator('.permission-demo video');
  await demo.scrollIntoViewIfNeeded();
  await demo.evaluate(async video => {
    video.textTracks[0].mode = 'showing';
    await video.play();
  });
  await page.waitForFunction(() => document.querySelector('.permission-demo track').readyState === 2);
  const track = await demo.evaluate(video => {
    video.pause();
    const captions = video.textTracks[0];
    return { language: captions.language, cues: captions.cues.length };
  });
  assert.deepEqual(track, { language, cues: 2 }, 'Both permission steps have captions in the page language');
}

async function verifyFeatureVideo(page, panel, file, name = 'Play feature video') {
  await panel.getByRole('button', { name }).click();
  const path = `/assets/${file}`;
  await page.waitForFunction(src => {
    const video = document.querySelector(`#how-it-works video[src="${src}"]`);
    return video && video.currentTime > 0;
  }, path);
  assert.equal(await panel.locator('video').evaluate(video => video.controls && video.muted), true);
}

async function verifyFilm(browser, name, origin) {
  for (const mobile of [false, true]) {
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 980 };
    const page = await browser.newPage({ viewport, locale: 'en-US', hasTouch: mobile, isMobile: mobile });
    const requests = [];
    page.on('request', r => { if (r.url().includes('/assets/film/')) requests.push(new URL(r.url()).pathname); });
    const file = '/assets/film/one-more-row' + (mobile ? '-portrait' : '') + '.mp4';
    const label = name + (mobile ? '-mobile' : '-desktop');
    await page.goto(origin + (mobile ? '/zh/' : '/'));
    const link = page.locator('.film-link:visible');
    await page.locator('.film-link[aria-haspopup=dialog]:visible').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${output}/${label}-cover.png` });
    assert.equal(await link.getAttribute('href'), file);
    assert.deepEqual(requests, ['/assets/film/cover' + (mobile ? '-small' : '') + '.webp']);
    const dialog = page.getByRole('dialog');
    const video = dialog.locator('video');
    if (mobile) await link.tap();
    else await link.press('Enter');
    await dialog.waitFor();
    await page.waitForFunction(() => document.querySelector('.film-player video').currentTime > .1, null, { timeout: 8000 });
    assert.equal(await video.evaluate(v => new URL(v.src).pathname), file);
    assert.equal(await video.evaluate(v => v.controls && v.playsInline && !v.muted), true);
    assert.equal(await video.evaluate(v => v.videoHeight > v.videoWidth), mobile);
    assert.ok(requests.filter(url => url.endsWith('.mp4')).every(url => url === file));
    await video.evaluate(v => { v.currentTime = 6.9; v.pause(); });
    await page.waitForFunction(() => !document.querySelector('.film-player video').seeking);
    if (mobile) await page.waitForFunction(() => document.querySelector('.film-player track').readyState === 2);
    await page.screenshot({ path: `${output}/${label}-film.png` });
    if (mobile) {
      await page.setViewportSize({ width: 844, height: 390 });
      assert.equal(await video.evaluate(v => new URL(v.src).pathname), file);
      await dialog.getByRole('button').click();
      await page.setViewportSize(viewport);
    } else {
      await page.keyboard.press('Escape');
      assert.ok(await link.evaluate(el => el === document.activeElement));
    }
    await page.waitForSelector('.film-player video:not([src])', { state: 'attached' });
    await page.route('**' + file, route => route.abort());
    await link.click();
    await dialog.getByRole('alert').waitFor({ timeout: 8000 });
    assert.equal(await dialog.getByRole('link').evaluate(a => new URL(a.href).pathname), file);
    await dialog.getByRole('button').click();
    await page.close();
  }
}

// Keep both sides of the local-midnight change testable all year.
async function verifyChristmas(browser, name, origin) {
  for (const mobile of [false, true]) {
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
    const context = await browser.newContext({
      viewport, isMobile: mobile, hasTouch: mobile, timezoneId: 'Asia/Tokyo',
      reducedMotion: mobile ? 'reduce' : 'no-preference'
    });
    const page = await context.newPage();
    const requests = [];
    page.on('request', request => requests.push(request.url()));
    await page.clock.install({ time: new Date('2026-12-24T23:55:00+09:00') });
    await page.goto(origin + (mobile ? '/zh/' : '/'));
    const present = page.locator('.christmas-present');
    const card = page.locator('.christmas-card');
    assert.equal(await present.isVisible(), false);
    assert.ok(!requests.some(url => /\/(village|present|postcard)-/.test(url)));

    await page.clock.fastForward(5 * 60 * 1000);
    await present.waitFor();
    assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), '#020634');
    assert.ok(!requests.some(url => /\/(aurora|postcard)-/.test(url)));
    if (mobile) await present.tap();
    else await present.press('Enter');
    await card.waitFor();
    assert.equal(await card.locator('h2').innerText(), mobile ? '圣诞快乐！' : 'Merry Christmas!');
    if (mobile) assert.equal(await card.evaluate(el => getComputedStyle(el).animationName), 'none');
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(audit.violations.map(v => v.id), []);
    const device = mobile ? 'phone' : 'mac';
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      card.locator('a[href$="-' + device + '.jpg"]').click()
    ]);
    assert.deepEqual(await readFile(await download.path()), await readFile('assets/christmas/aurora-' + device + '.jpg'));
    if (mobile) await card.getByRole('button').tap();
    else await page.keyboard.press('Escape');
    await card.waitFor({ state: 'hidden' });
    if (!mobile) assert.ok(await present.evaluate(el => el === document.activeElement));

    await page.clock.fastForward(7 * 86400000 - 5 * 60000);
    await present.press('Enter');
    await card.waitFor();
    await page.clock.fastForward(5 * 60000);
    assert.equal(await card.isVisible(), false);
    assert.equal(await present.isVisible(), false);
    assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), '#ffffff');
    assert.equal(await page.locator('html').evaluate(el => el.classList.contains('christmas')), false);
    await page.clock.setFixedTime(new Date('2027-12-25T12:00:00+09:00'));
    await page.reload();
    assert.equal(await present.isVisible(), false);
    await context.close();
  }
  console.log(name + ': Christmas dates, accessible card, both wallpaper downloads and open-tab expiry passed.');
}
