import { readFileSync, writeFileSync, mkdirSync, cpSync, copyFileSync, rmSync, mkdtempSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { createHash } from 'node:crypto';
import { metadata, translateLayout, localizeLinks } from './localization.mjs';
const root = resolve(import.meta.dirname, '..');
const config = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));
if (!/^https:\/\/[^/]+$/.test(config.origin)) throw new Error('Set the actual HTTPS Site origin in site.config.json');
config.download = process.env.OVERFLOWBAR_DOWNLOAD_URL ?? config.download;
if (!/^https:\/\/github\.com\/EvanProgramming\/OverflowBar\/releases\/download\/v([\d.]+)\/OverflowBar-\1\.dmg$/.test(config.download)) {
  throw new Error('Set the official stable OverflowBar DMG URL');
}
if (!/^[a-f0-9]{32}$/.test(config.indexNowKey)) throw new Error('Set a 32-character lowercase hexadecimal IndexNow key in site.config.json');
const output = join(root, 'dist');
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
cpSync(join(root, 'assets'), join(output, 'assets'), { recursive: true });
if (config.googleVerificationFile) copyFileSync(join(root, config.googleVerificationFile), join(output, config.googleVerificationFile));
const filmPreload = [
  '<link rel="preload" href="/assets/film/cover-small.webp" as="image" media="(max-width: 43rem)" fetchpriority="high">',
  '<link rel="preload" href="/assets/film/cover.webp" as="image" media="(width > 43rem)" fetchpriority="high">'
].join('\n  ');
const template = readFileSync(join(root, 'src/layout.html'), 'utf8');
// The HTML generator owns routing and metadata. Vite compiles shared glass assets.
const viteOptions = { root, configFile: false, resolve: { alias: { '@': join(root, 'src') } } };
const clientEntry = 'src/glass/client.tsx';
await build({
  ...viteOptions,
  plugins: [tailwindcss()],
  build: { outDir: output, emptyOutDir: false, manifest: true, rolldownOptions: { input: clientEntry } }
});
const builtAssets = join(output, '.vite');
const client = JSON.parse(readFileSync(join(builtAssets, 'manifest.json'), 'utf8'))[clientEntry];
rmSync(builtAssets, { recursive: true });
const bundleTags = [
  ...client.css.map(path => '<link rel="stylesheet" href="/' + path + '">'),
  '<script type="module" src="/' + client.file + '"></script>'
].join('\n  ');

const renderDir = mkdtempSync(join(root, 'node_modules', '.glass-render-'));
let renderIsland;
try {
  await build({
    ...viteOptions,
    build: { ssr: 'src/glass/render.tsx', outDir: renderDir, rolldownOptions: { output: { entryFileNames: 'render.mjs' } } }
  });
  ({ renderIsland } = await import(pathToFileURL(join(renderDir, 'render.mjs')).href));
} finally {
  rmSync(renderDir, { recursive: true, force: true });
}
const noticeFiles = [
  ['Liquid Glass UI', 'src/components/liquid-glass/LICENSE'],
  ['Glimm', 'src/components/liquid-glass/LICENSE-glimm'],
  ['Distortion Waves', 'src/components/liquid-glass/LICENSE-distortion-waves'],
  ['GitHub mark (Primer Octicons)', 'src/licenses/github-octicons.txt'],
  ['Cal Sans', 'node_modules/@fontsource/cal-sans/LICENSE'],
  ['Geist', 'node_modules/@fontsource-variable/geist/LICENSE'],
  ['Geist Mono', 'node_modules/@fontsource/geist-mono/LICENSE'],
  ['React and React DOM', 'node_modules/react/LICENSE'],
  ['UI SDK', 'node_modules/@ui-sdk/react/LICENSE']
];
writeFileSync(join(output, 'third-party-licenses.txt'),
  noticeFiles.map(([name, file]) => name + '\n\n' + readFileSync(join(root, file), 'utf8').trim()).join('\n\n'));
const pages = [
  { path: '', source: 'home', title: 'OverflowBar — Mac Menu Bar Manager with a Second Row', description: 'Organize a crowded Mac menu bar with a second row for selected icons. OverflowBar is a free, open-source macOS menu bar manager.', label: 'Home' },
  { path: 'install/', source: 'install', title: 'Install OverflowBar for Mac — Download & Setup', description: 'Download OverflowBar for macOS 15, 26, and 27. Check verified macOS 27 support, Accessibility requirements, and setup steps.', label: 'Install' },
  { path: 'help/', source: 'help', title: 'OverflowBar Help — Missing Mac Menu Bar Icons & Fixes', description: 'Troubleshoot missing Mac menu bar icons, the OverflowBar arrow, previews, and permissions. Learn how to restore icons and check compatibility.', label: 'Help' },
  { path: 'guides/mac-menu-bar-overflow/', source: 'guide', title: 'Mac Menu Bar Icons Hidden by the Notch? | OverflowBar', description: 'Find why Mac menu bar icons disappear near the notch, what macOS settings can do, and how a second-row manager can help with supported icons.', label: 'Mac menu bar overflow' },
  { path: 'guides/mac-menu-bar-managers/', source: 'comparison', title: 'Mac Menu Bar Managers Compared: Choose What Fits', description: 'Compare Mac menu bar managers by second-row access, search, profiles, automation, permissions, compatibility, and how each workflow differs.', label: 'Mac menu bar manager comparison' },
  { path: '404.html', source: '404', title: 'Page Not Found — OverflowBar', description: 'Find your way back to OverflowBar, the free and open-source Mac menu bar manager with a second row.', label: 'Page not found', notFound: true }
];
const localizedPages = pages.map(page => ({ ...page, path: 'zh/' + page.path, originalPath: page.path, title: metadata[page.source][0], description: metadata[page.source][1], label: metadata[page.source][2], language: 'zh-CN' }));
const brandAssets = ['app-icon.png', 'favicon.png', 'social-preview.png'].map(name => {
  const hash = createHash('sha256').update(readFileSync(join(root, 'assets', name))).digest('hex').slice(0, 12);
  return ['/assets/' + name, '/assets/' + name + '?v=' + hash];
});
const languageHash = createHash('sha256').update(readFileSync(join(root, 'assets/language.js'))).digest('hex').slice(0, 12);
for (const page of [...pages, ...localizedPages]) {
  const chinese = page.language === 'zh-CN';
  const language = chinese ? 'zh-CN' : 'en';
  const originalPath = chinese ? page.originalPath : page.path;
  const localeHome = config.origin + (chinese ? '/zh/' : '/');
  const url = config.origin + '/' + page.path;
  const graph = [{ '@type': 'WebSite', '@id': localeHome + '#website', name: config.product, url: localeHome, inLanguage: language }];
  if (page.source === 'home') graph.push({ '@type': 'SoftwareApplication', '@id': config.origin + '/#software', name: config.product, url: config.origin + '/', description: chinese ? page.description : 'A free, open-source menu bar manager for Mac with a second row for selected supported icons.', applicationCategory: 'UtilitiesApplication', operatingSystem: 'macOS 15, macOS 26, macOS 27', isAccessibleForFree: true, license: config.repository + '/blob/main/LICENSE', downloadUrl: config.download, sameAs: config.repository, image: config.origin + '/assets/social-preview.png', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', url: config.download } });
  if (originalPath && !page.notFound) graph.push({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'OverflowBar', item: localeHome }, { '@type': 'ListItem', position: 2, name: page.label, item: url }] });
  const values = { CONTENT: readFileSync(join(root, 'src', chinese ? 'zh' : '', page.source + '.html'), 'utf8'), TITLE: page.title.replaceAll('&', '&amp;'), DESCRIPTION: page.description.replaceAll('&', '&amp;'), CANONICAL: url, ORIGIN: config.origin, DOWNLOAD: config.download, REPOSITORY: config.repository, ROBOTS: page.notFound ? 'noindex, follow' : 'index, follow', BODY_CLASS: page.source === 'home' ? 'home-page' : 'document-page', PRELOAD: page.source === 'home' ? filmPreload : '', SCHEMA: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c') };
  let html = chinese ? localizeLinks(translateLayout(template)) : template;
  if (chinese) values.CONTENT = localizeLinks(values.CONTENT);
  const alternateEn = config.origin + '/' + originalPath;
  const alternateZh = config.origin + '/zh/' + originalPath;
  const alternates = page.notFound ? '' : '<link rel="alternate" hreflang="en" href="' + alternateEn + '"><link rel="alternate" hreflang="zh-Hans" href="' + alternateZh + '"><link rel="alternate" hreflang="x-default" href="' + alternateEn + '">';
  const switcher = '<nav class="language-switch" aria-label="' + (chinese ? '切换语言' : 'Language') + '"><a data-language="en" lang="en" hreflang="en" href="/' + originalPath + '?lang=en"' + (!chinese ? ' aria-current="true"' : '') + '>EN</a><span aria-hidden="true">/</span><a data-language="zh" lang="zh-CN" hreflang="zh-Hans" href="/zh/' + originalPath + '?lang=zh"' + (chinese ? ' aria-current="true"' : '') + '>中文</a></nav>';
  html = html.replace('{{LANGUAGE}}', language).replace('{{ALTERNATES}}', alternates).replace('{{LANGUAGE_SWITCH}}', switcher).replace('{{LANGUAGE_HASH}}', languageHash).replace('{{OG_LOCALE}}', chinese ? 'zh_CN' : 'en_US');
  for (const key of ['CONTENT', 'TITLE', 'DESCRIPTION', 'CANONICAL', 'ORIGIN', 'DOWNLOAD', 'REPOSITORY', 'ROBOTS', 'BODY_CLASS', 'PRELOAD', 'SCHEMA']) html = html.replaceAll('{{' + key + '}}', values[key]);
  html = html.replace('{{BUNDLE}}', bundleTags);
  for (const [path, versioned] of brandAssets) html = html.replaceAll(path, versioned);
  let islandIndex = 0;
  html = html.replace(/<(span|div) data-glass="([a-z]+)"(?: data-href="([^"]+)")?><\/\1>/g, (_, tag, name, href) => {
    const prefix = 'glass-' + ++islandIndex + '-';
    const attributes = href ? ' data-href="' + href + '"' : '';
    return '<' + tag + ' data-glass="' + name + '" data-glass-id="' + prefix + '"' + attributes + '>'
      + renderIsland(name, language, prefix, href) + '</' + tag + '>';
  });
  if (/\{\{[A-Z_]+\}\}/.test(html)) throw new Error('Unresolved template value on ' + page.path);
  const destination = page.notFound ? join(output, page.path) : join(output, page.path, 'index.html');
  mkdirSync(resolve(destination, '..'), { recursive: true });
  writeFileSync(destination, html);
}
const urls = [...pages, ...localizedPages].filter(page => !page.notFound).map(page => '<url><loc>' + config.origin + '/' + page.path + '</loc></url>').join('');
writeFileSync(join(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + '</urlset>\n');
writeFileSync(join(output, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + config.origin + '/sitemap.xml\n');
writeFileSync(join(output, 'llms.txt'), readFileSync(join(root, 'src/llms.txt'), 'utf8')
  .replaceAll('{{ORIGIN}}', config.origin).replaceAll('{{DOWNLOAD}}', config.download));
writeFileSync(join(output, config.indexNowKey + '.txt'), config.indexNowKey + '\n');
writeFileSync(join(output, 'CNAME'), new URL(config.origin).hostname + '\n');
writeFileSync(join(output, '.nojekyll'), '');
writeFileSync(join(output, '_headers'), '/assets/*\n  Cache-Control: public, max-age=86400\n  X-Content-Type-Options: nosniff\n/*\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n');
if (process.env.QA_PREVIEW === '1') writeFileSync(join(output, '__responsive-review.html'), readFileSync(join(root, 'scripts/mobile-preview.html')));
console.log('Built ten localized static pages, localized 404 pages, crawl guidance, IndexNow verification, metadata, and product assets.');
