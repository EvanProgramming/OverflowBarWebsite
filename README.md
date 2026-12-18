# OverflowBar website

Official product website for the open-source macOS app: https://overflowbar.top/. English and Simplified Chinese pages are generated as static HTML at build time. Static HTML includes navigation, downloads, product screenshots, and FAQ content. React enhances the Liquid Glass controls in the browser. All fonts and assets are served by the site.

## Build and check

Requires Node.js 24 or newer.

    npm ci
    npm run build
    npm test
    npm run dev

The preview is served on port 4173. To run the interaction and accessibility checks, install the Chromium test browser with `npx playwright install chromium`, then run `npm run test:browser`. This also saves review screenshots. Its local server returns the actual 404 page with HTTP status 404.

The site.config.json file holds the real published origin and official project links. Change the origin, rebuild, and deploy when migrating domains. Canonical links, social metadata, schema, robots, and the sitemap share this source.

## Design assets

The real Liquid Glass UI files are copied from [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass/tree/81a9f3aa223391c22fc56289734bfc2e73143d9c) without source edits. Customize them through props and site styles. Vite compiles the CSS and browser bundle, and the Node generator renders the glass sections into the static pages. The site uses Cal Sans, Geist and Geist Mono from the reference. Their notices and the component license are in the generated `third-party-licenses.txt`.

## Media

The app icon comes from the official OverflowBar repository. Product media is derived from recordings provided by the project owner in this chat. Original footage is not modified or bundled with the website. The prepare-media.py script documents source paths, cut points, and crop regions for this session; the web-ready derivatives in assets/ are versioned and sufficient to rebuild the site.

- Second-row reveal: export-1792814595309.mp4.
- Settings and selection: export-1792813725484.mp4.
- Original menu: authentic screen region of overflowbar-review-v4.1.mp4.

Recording metadata did not establish exact app/macOS versions. No claim that the footage independently verifies a particular release is made. The installation guide reflects current release compatibility, including verified macOS 27 support in OverflowBar 1.6.0. [Installation and compatibility](https://overflowbar.top/install/#compatibility)

## Product accuracy

Review installation, permissions, troubleshooting, and release-check reports in the application repository when updating copy. Do not infer runtime compatibility from a universal build or a deployment target. Downloads go directly to the stable release's universal DMG. Local builds use the URL in `site.config.json`, while Pages resolves the latest stable release at build time and checks daily for a new disk image.

Application licensing and upstream notices are linked from every page. Product source: https://github.com/EvanProgramming/OverflowBar.

## Deployment

GitHub Actions builds and tests the site, then deploys `dist/` to GitHub Pages when changes reach `main`. After deployment, the workflow notifies IndexNow about the ten public English and Chinese URLs; an accepted notification does not mean a search engine has indexed them.


## English and Simplified Chinese

English URLs are retained; Chinese equivalents live under /zh/. Both are fully rendered at build time with self-canonical URLs, reciprocal hreflang links, localized metadata and internal navigation. Screenshots remain authentic, and English app control names in Chinese setup instructions refer to the actual application UI.

The small language script runs in the head. A valid ?lang=en or ?lang=zh choice is saved in localStorage. Explicit /zh/ URLs stay Chinese unless the query explicitly selects another language. English entry pages use the saved choice, then the first supported language in navigator.languages, then a Chinese-region time zone only if browser languages cannot identify English or Chinese. All other cases default to English. No IP lookup, geolocation permission, or external language service is used. Storage/Intl failures are handled. Switching languages preserves the equivalent page and fragment. Chinese currently means Simplified Chinese (zh-Hans); zh-TW browser preferences also select this version.

## One More Row

The homepages use two custom WebP stills from the launch film's 3D scene. Keep the responsive preload in `scripts/build.mjs` in sync with the picture sources. Phone layouts link directly to the portrait cut, including when JavaScript is unavailable. The dialog attaches just the chosen video and localized WebVTT track on activation and releases both on close.

The 24-second web editions in `assets/film/` use H.264 at 60 fps, 1280 × 720 and 720 × 1280, with stereo AAC. They were encoded from the 4K and portrait masters using Lanczos scaling, two-pass x264 at 540 kbps, 128 kbps AAC and MP4 fast start. Each stays under the site's 2 MiB video budget. Keep the masters outside the deployment.

To refresh the site icon, favicon and social preview together, install Playwright Chromium and run `node scripts/prepare-brand.mjs /path/to/OverflowBar/assets/overflowbar-icon.png`. Commit the three exported PNGs. The build versions their URLs by content hash.
