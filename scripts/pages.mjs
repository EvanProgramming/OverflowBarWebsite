// Change 'updated' only for material edits to a page, never just for a rebuild.
// Locale pairs share a date when the article and translation are revised together.
const pages = [
  {
    path: '', source: 'home', updated: '2026-12-19',
    en: ['OverflowBar – Free Mac Menu Bar Manager with a Second Row',
      'Hide Mac menu bar icons in a second row and open their original menus in two clicks. OverflowBar is free and open source for macOS 15, 26 and 27.', 'Home'],
    zh: ['OverflowBar – 免费开源的 Mac 菜单栏管理工具',
      'Mac 菜单栏图标太多？用 OverflowBar 把不常用的图标收进第二排，点两下就能打开应用原来的菜单。支持 macOS 15、26 和 27，可免费下载或通过 Homebrew 安装。', '首页']
  },
  {
    path: 'install/', source: 'install', updated: '2026-12-19',
    en: ['Download OverflowBar for Mac – DMG or Homebrew',
      'Install OverflowBar on Apple silicon or Intel with the official DMG or Homebrew. Check macOS compatibility, set up Accessibility and choose your first icons.', 'Install'],
    zh: ['OverflowBar 下载与安装 – Mac 安装包与 Homebrew 命令',
      '下载适用于 Apple 芯片和 Intel Mac 的 OverflowBar 安装包，或复制 Homebrew 安装命令。查看系统兼容性、首次打开提示、辅助功能授权和第二排设置步骤。', '安装']
  },
  {
    path: 'help/', source: 'help', updated: '2026-12-19',
    en: ['OverflowBar Help – Restore Missing Menu Bar Icons on Mac',
      'Bring back hidden icons without losing your layout. Fix a missing OverflowBar symbol, a second row that won’t open, missing previews or permissions after an update.', 'Help'],
    zh: ['OverflowBar 帮助 – 找回消失的 Mac 菜单栏图标',
      '找不到 OverflowBar 图标、第二排打不开，或更新后权限失效？按步骤恢复菜单栏图标、保留布局，检查实时预览和 macOS 27 的应用开关。', '帮助']
  },
  {
    path: 'guides/mac-menu-bar-overflow/', source: 'guide', updated: '2026-12-19', image: 'row-open.webp',
    en: ['Mac Menu Bar Icons Hidden Behind the Notch? Three Fixes',
      'Switch to Finder, free up space and check which app owns a missing icon. Learn when a second row helps with MacBook menu bar overflow and when it won’t.', 'Menu bar guide'],
    zh: ['MacBook 刘海挡住菜单栏图标？试试这三种方法',
      'Mac 菜单栏图标太多，切换应用后有些图标就不见了？从访达和系统设置开始排查，腾出刘海右侧的空间，再看哪些图标可以放进第二排。', '菜单栏指南']
  },
  {
    path: 'guides/mac-menu-bar-managers/', source: 'comparison', updated: '2026-12-19',
    en: ['Mac Menu Bar Managers – Bartender and 4 Free Alternatives',
      'Compare OverflowBar, Ice, Thaw, Hidden Bar and Bartender side by side. See which offer a second row, icon search or profiles and what to check on macOS 27.', 'Manager comparison'],
    zh: ['Mac 菜单栏管理工具对比 – Bartender 和 4 款免费替代品',
      '一张表对比 OverflowBar、Ice、Thaw、Hidden Bar 和 Bartender。想隐藏图标、增加第二排、搜索菜单栏或切换布局？看看各自的用法和 macOS 27 的版本限制。', '管理工具对比']
  },
  {
    path: 'guides/hide-menu-bar-icons-mac/', source: 'hide', updated: '2026-12-19', image: 'layout-preview.webp',
    en: ['How to Hide Menu Bar Icons on Mac Without Quitting Apps',
      'Hide individual Mac menu bar icons using System Settings or an app’s own controls. Follow a screenshot walkthrough to keep rarely used menus in a second row.', 'Hide menu bar icons'],
    zh: ['Mac 如何隐藏菜单栏图标，又不退出应用？',
      '只想隐藏几个图标，保留整条菜单栏？按 macOS 版本找到系统和应用里的开关，跟着截图把偶尔用的图标放到第二排，需要时再恢复。', '隐藏菜单栏图标']
  },
  {
    path: 'guides/macos-27-menu-bar/', source: 'macos27', updated: '2026-12-19', image: 'second-row-redesign.webp',
    en: ['macOS 27 Menu Bar Manager Guide – App Switches & Recovery',
      'Learn why two menu bar icons can move together on macOS 27, how OverflowBar handles app switches after an upgrade and how to restore a missing icon.', 'macOS 27 menu bar'],
    zh: ['macOS 27 菜单栏管理指南 – 按应用隐藏、迁移与恢复图标',
      '升级 macOS 27 后，为什么同一应用的菜单栏图标会一起消失？了解菜单栏开关的作用、如何重新选择第二排应用，以及怎样恢复原来的图标。', 'macOS 27 菜单栏']
  },
  {
    path: '404.html', source: '404', notFound: true,
    en: ['Page Not Found – OverflowBar', 'Find your way back to OverflowBar, the free and open-source Mac menu bar manager with a second row.', 'Page not found'],
    zh: ['找不到页面 – OverflowBar', '返回 OverflowBar 官网，了解免费的开源 Mac 菜单栏管理工具。', '找不到页面']
  }
];

export const localizedPages = ['en', 'zh'].flatMap(locale => pages.map(page => {
  const [title, description, label] = page[locale];
  return {
    ...page, title, description, label,
    language: locale === 'zh' ? 'zh-CN' : 'en',
    originalPath: page.path, path: (locale === 'zh' ? 'zh/' : '') + page.path,
    article: page.path.startsWith('guides/')
  };
}));
export const publicPages = localizedPages.filter(page => !page.notFound);
export const routes = publicPages.filter(page => page.language === 'en').map(page => page.path);

export function indexNowPayload({ origin, indexNowKey }) {
  return {
    host: new URL(origin).hostname, key: indexNowKey, keyLocation: origin + '/' + indexNowKey + '.txt',
    urlList: publicPages.map(page => origin + '/' + page.path)
  };
}
