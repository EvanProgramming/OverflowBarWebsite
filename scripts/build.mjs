import { readFileSync, writeFileSync, mkdirSync, cpSync, copyFileSync, rmSync, mkdtempSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { createHash } from 'node:crypto';
import { translateLayout, localizeLinks } from './localization.mjs';
import { localizedPages, publicPages } from './pages.mjs';
import { structuredData } from './metadata.mjs';
const root = resolve(import.meta.dirname, '..');
const config = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));
if (!/^https:\/\/[^/]+$/.test(config.origin)) throw new Error('Set the actual HTTPS Site origin in site.config.json');
config.download = process.env.OVERFLOWBAR_DOWNLOAD_URL ?? config.download;
const release = config.download.match(/^https:\/\/github\.com\/EvanProgramming\/OverflowBar\/releases\/download\/v(\d+\.\d+\.\d+)\/OverflowBar-\1\.dmg$/);
if (!release) {
  throw new Error('Set the official stable OverflowBar DMG URL');
}
config.version = release[1];
if (!/^[a-f0-9]{32}$/.test(config.indexNowKey)) throw new Error('Set a 32-character lowercase hexadecimal IndexNow key in site.config.json');
const output = join(root, 'dist');
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
cpSync(join(root, 'assets'), join(output, 'assets'), { recursive: true });
// Some crawlers request /favicon.ico even with a PNG declared in the page.
// An ICO can store the existing PNG intact after its header and directory entry.
const favicon = readFileSync(join(output, 'assets/favicon.png'));
const iconHeader = Buffer.alloc(22);
iconHeader.writeUInt16LE(1, 2); // Icon
iconHeader.writeUInt16LE(1, 4); // One image
iconHeader[6] = iconHeader[7] = 64;
iconHeader.writeUInt16LE(1, 10); // Color planes
iconHeader.writeUInt16LE(32, 12); // RGBA
iconHeader.writeUInt32LE(favicon.length, 14);
iconHeader.writeUInt32LE(iconHeader.length, 18);
writeFileSync(join(output, 'favicon.ico'), Buffer.concat([iconHeader, favicon]));

if (config.googleVerificationFile) copyFileSync(join(root, config.googleVerificationFile), join(output, config.googleVerificationFile));
const filmPreload = [
  '<link rel="preload" href="/assets/film/cover-small.webp" as="image" media="(max-width: 43rem)" fetchpriority="high">',
  '<link rel="preload" href="/assets/film/cover.webp" as="image" media="(width > 43rem)" fetchpriority="high">'
].join('\n  ');
const template = readFileSync(join(root, 'src/layout.html'), 'utf8')
  .replace('{{CHRISTMAS_CALENDAR}}', readFileSync(join(root, 'src/christmas/calendar.js'), 'utf8'));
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
const brandAssets = ['app-icon.png', 'favicon.png', 'social-preview.png'].map(name => {
  const hash = createHash('sha256').update(readFileSync(join(root, 'assets', name))).digest('hex').slice(0, 12);
  return ['/assets/' + name, '/assets/' + name + '?v=' + hash];
});
const languageHash = createHash('sha256').update(readFileSync(join(root, 'assets/language.js'))).digest('hex').slice(0, 12);
for (const page of localizedPages) {
  const chinese = page.language === 'zh-CN';
  const language = chinese ? 'zh-CN' : 'en';
  const { originalPath } = page;
  const url = config.origin + '/' + page.path;
  const values = {
    CONTENT: readFileSync(join(root, 'src', chinese ? 'zh' : '', page.source + '.html'), 'utf8'),
    TITLE: page.title.replaceAll('&', '&amp;'), DESCRIPTION: page.description.replaceAll('&', '&amp;'),
    CANONICAL: url, ORIGIN: config.origin, DOWNLOAD: config.download, REPOSITORY: config.repository,
    VERSION: config.version, RELEASE: config.repository + '/releases/tag/v' + config.version,
    ROBOTS: page.notFound ? 'noindex, follow' : 'index, follow, max-image-preview:large',
    BODY_CLASS: page.source === 'home' ? 'home-page' : 'document-page',
    PRELOAD: page.source === 'home' ? filmPreload : '', SCHEMA: structuredData(page, config),
    OG_TYPE: page.article ? 'article' : 'website', OTHER_LOCALE: chinese ? 'en_US' : 'zh_CN',
    UPDATED: page.article ? '<time datetime="' + page.updated + '">' + new Intl.DateTimeFormat(language, {
      dateStyle: 'long', timeZone: 'UTC'
    }).format(new Date(page.updated)) + '</time>' : ''
  };
  let html = chinese ? localizeLinks(translateLayout(template)) : template;
  if (chinese) values.CONTENT = localizeLinks(values.CONTENT);
  const alternateEn = config.origin + '/' + originalPath;
  const alternateZh = config.origin + '/zh/' + originalPath;
  const alternates = page.notFound ? '' : '<link rel="alternate" hreflang="en" href="' + alternateEn + '"><link rel="alternate" hreflang="zh-Hans" href="' + alternateZh + '"><link rel="alternate" hreflang="x-default" href="' + alternateEn + '">';
  const languagePath = page.notFound ? '' : originalPath;
  const switcher = '<nav class="language-switch" aria-label="' + (chinese ? '切换语言' : 'Language') + '"><a data-language="en" lang="en" hreflang="en" href="/' + languagePath + '"' + (!chinese ? ' aria-current="true"' : '') + '>EN</a><span aria-hidden="true">/</span><a data-language="zh" lang="zh-CN" hreflang="zh-Hans" href="/zh/' + languagePath + '"' + (chinese ? ' aria-current="true"' : '') + '>中文</a></nav>';
  html = html.replace('{{LANGUAGE}}', language).replace('{{ALTERNATES}}', alternates).replace('{{LANGUAGE_SWITCH}}', switcher).replace('{{LANGUAGE_HASH}}', languageHash).replace('{{OG_LOCALE}}', chinese ? 'zh_CN' : 'en_US');
  for (const [key, value] of Object.entries(values)) html = html.replaceAll('{{' + key + '}}', value);
  html = html.replace('{{BUNDLE}}', bundleTags);
  for (const [path, versioned] of brandAssets) html = html.replaceAll(path, versioned);
  // React emits its shared styles once per renderToString call. Put one copy in
  // the document head so the server HTML and the hydrated page agree.
  const islandStyles = new Set();
  let islandIndex = 0;
  html = html.replace(/<(span|div) data-glass="([a-z]+)"(?: data-href="([^"]+)")?><\/\1>/g, (_, tag, name, href) => {
    const prefix = 'glass-' + ++islandIndex + '-';
    const attributes = href ? ' data-href="' + href + '"' : '';
    const content = renderIsland(name, language, prefix, href)
      .replace(/<style\b[^>]*\bdata-precedence="[^"]+"[^>]*>[\s\S]*?<\/style>/g, style => {
        islandStyles.add(style);
        return '';
      });
    return '<' + tag + ' data-glass="' + name + '" data-glass-id="' + prefix + '"' + attributes + '>'
      + content + '</' + tag + '>';
  });
  html = html.replace('</head>', () => [...islandStyles, '</head>'].join('\n'));
  if (/\{\{[A-Z_]+\}\}/.test(html)) throw new Error('Unresolved template value on ' + page.path);
  const destination = page.notFound ? join(output, page.path) : join(output, page.path, 'index.html');
  mkdirSync(resolve(destination, '..'), { recursive: true });
  writeFileSync(destination, html);
}
const urls = publicPages.map(page =>
  '  <url><loc>' + config.origin + '/' + page.path + '</loc><lastmod>' + page.updated + '</lastmod></url>'
).join('\n');
writeFileSync(join(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '\n</urlset>\n');
writeFileSync(join(output, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + config.origin + '/sitemap.xml\n');
writeFileSync(join(output, 'llms.txt'), readFileSync(join(root, 'src/llms.txt'), 'utf8')
  .replaceAll('{{ORIGIN}}', config.origin).replaceAll('{{DOWNLOAD}}', config.download));
writeFileSync(join(output, config.indexNowKey + '.txt'), config.indexNowKey + '\n');
writeFileSync(join(output, 'CNAME'), new URL(config.origin).hostname + '\n');
writeFileSync(join(output, '.nojekyll'), '');
writeFileSync(join(output, '_headers'), '/assets/*\n  Cache-Control: public, max-age=86400\n  X-Content-Type-Options: nosniff\n/*\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n');
if (process.env.QA_PREVIEW === '1') writeFileSync(join(output, '__responsive-review.html'), readFileSync(join(root, 'scripts/mobile-preview.html')));
console.log('Built ' + publicPages.length + ' localized static pages, localized 404 pages, crawl guidance, IndexNow verification, metadata, and product assets.');
