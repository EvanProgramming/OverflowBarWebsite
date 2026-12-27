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

The setup and layout windows come from [OverflowBar 1.6.4](https://github.com/EvanProgramming/OverflowBar/tree/v1.6.4/docs/assets). The permission video and poster use the replay example from the same tag. The captions describe the gesture in English and Simplified Chinese.

The open, closed and tools screenshots and the silent reveal clip show the [setup sample](https://github.com/EvanProgramming/OverflowBar/blob/v1.6.4/OverflowBar/Onboarding/OnboardingView.swift) running in an isolated macOS 26 window. They use the built-in wallpaper, sample icons and native Liquid Glass. The two app menu examples come from the owner’s Amphetamine and Ollama recordings. They show the original apps’ menus. Their source footage is in the website history at `cb4148d` under `assets/feature-media/original-menu-demo.mp4` and `assets/original-menu.mp4`.

The checked-in exports are sufficient for a normal build. To refresh them, capture just the 536 × 178 point setup example at 2× as `open.png`, `closed.png` and `tools-open.png`, plus a silent `native-row.mp4` in the same directory. Run `sh scripts/prepare-media.sh /path/to/tagged/OverflowBar /path/to/captures` with cwebp and FFmpeg installed. Check the caption timings and regenerate the share card with the brand script below. Keep the label, alt text and dimensions of each screenshot in sync in both languages.

## Product accuracy

Review installation, permissions, troubleshooting, and release-check reports in the application repository when updating copy. Do not infer runtime compatibility from a universal build or a deployment target. Downloads go directly to the stable release's universal DMG. Local builds use the URL in `site.config.json`, while Pages resolves the latest stable release at build time and checks daily for a new disk image. The download URL supplies the version used in release links, visible labels and software metadata. To test the Pages path locally, set `OVERFLOWBAR_DOWNLOAD_URL` when running `npm run build`.

Application licensing and upstream notices are linked from every page. Product source: https://github.com/EvanProgramming/OverflowBar.

## Deployment

GitHub Actions builds and tests the site, then deploys `dist/` to GitHub Pages when changes reach `main`. Before publishing, the workflow compares the new main content and metadata with the live pages and checks the previous sitemap for removed URLs. After a successful deployment, it sends IndexNow only new, changed or removed pages. If a live comparison fails, the affected page stays eligible. Unchanged builds skip the notification. Acceptance confirms delivery only. Check indexing separately in Google Search Console and Bing Webmaster Tools.

## Search and publishing

Add each pair of English and Chinese pages to `scripts/pages.mjs`. Use an original title and description for each language. Update the editorial date when the page changes substantially. The sitemap, visible guide dates and structured data use this date, so avoid advancing it on routine builds. Guide pages should include a visible byline and `{{UPDATED}}`. Only specify an article image that readers can see on the page.

Link each guide from the homepage and relevant instructions. Use the same fragment IDs for corresponding sections in both languages. The build localizes internal links. Run `npm test` to check sitemap coverage, metadata, translations, sections, and download URLs. Run `TEST_BROWSERS=chromium,webkit npm run test:browser` with both Playwright engines installed for responsive, accessibility and interaction checks.

## English and Simplified Chinese

English URLs are retained; Chinese equivalents live under /zh/. Both are fully rendered at build time with self-canonical URLs, reciprocal hreflang links, localized metadata and internal navigation. Screenshots remain authentic, and English app control names in Chinese setup instructions refer to the actual application UI.

The language switcher preserves query parameters and fragments and accepts legacy `?lang=en` and `?lang=zh` links. Manual choices take priority over IP detection, are remembered on the homepage and leave direct links in their requested language. Explicit `/zh/` pages, 404s, local previews and internal navigation do not trigger country lookups.

On entry to a published, unprefixed page with no preference, the browser asks [Country.is](https://country.is/) for the country of its public IP. Only `CN` redirects to the corresponding Simplified Chinese page. English stays available throughout and remains the default on errors, after 2.5 seconds, or if the visitor starts interacting. The request omits credentials and referrer. The script stores neither the IP nor the result. Browser language and time zone play no role.

## One More Row

The homepages use two custom WebP stills from the launch film's 3D scene. Keep the responsive preload in `scripts/build.mjs` in sync with the picture sources. Phone layouts link directly to the portrait cut, including when JavaScript is unavailable. The dialog attaches just the chosen video and localized WebVTT track on activation and releases both on close.

The 24-second web editions in `assets/film/` use H.264 at 60 fps, 1280 × 720 and 720 × 1280, with stereo AAC. They were encoded from the 4K and portrait masters using Lanczos scaling, two-pass x264 at 540 kbps, 128 kbps AAC and MP4 fast start. Each stays under the site's 2 MiB video budget. Keep the masters outside the deployment.

To refresh the site icon, favicon and social preview together, install Playwright Chromium and run `node scripts/prepare-brand.mjs /path/to/OverflowBar/assets/overflowbar-icon.png`. Commit the three exported PNGs. The build versions their URLs by content hash and packages the same 64×64 favicon in `/favicon.ico` for clients that request the default path.

## Christmas week 2026

The English and Chinese pages use the visitor’s local clock from December 25, 2026 through December 31, 2026. The one-time window in `src/christmas/calendar.js` runs before paint and resets open tabs at midnight on January 1, 2027. No scheduled deployment or manual rollback is needed. Without JavaScript the normal site remains available.

The village, present and aurora wallpapers were created for OverflowBar with ImageGen. Only opening the gift requests the postcard preview. The full-size JPEGs download on request. Run `npm run test:browser` to exercise both date boundaries, the dialog and downloads with a simulated clock.
