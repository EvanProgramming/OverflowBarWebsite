import { routes } from './pages.mjs';
export const layoutWords = {
  'Skip to content': '跳转到正文', 'OverflowBar home': 'OverflowBar 首页', 'Main navigation': '主导航',
  'How it works': '使用方式', 'Install': '安装', 'Help': '帮助', 'Download for Mac': '下载 Mac 版',
  'Star on GitHub': '在 GitHub 加星', 'Star': '加星',
  'A little more room for your Mac.': '为你的 Mac 多留一点空间。', 'Free. Open source. Made for macOS.': '免费、开源，专为 macOS 而作。',
  'Get started': '开始使用', 'Guides': '指南', 'Project': '项目',
  'Footer': '页脚导航', 'Download': '下载', 'Install &amp; compatibility': '安装与兼容性', 'Troubleshooting': '故障排查',
  'Hide menu bar icons': '隐藏菜单栏图标', 'MacBook notch fixes': '刘海遮挡怎么办', 'Compare menu bar managers': '菜单栏管理工具对比',
  'macOS 27 menu bar': 'macOS 27 菜单栏', 'Privacy': '隐私说明', 'License': '许可证', 'Acknowledgements': '致谢', 'Website licenses': '网站许可证', 'Website language': '网站语言',
  'OverflowBar is licensed under GPL-3.0. Its native engine includes work from': 'OverflowBar 采用 GPL-3.0 许可证，其原生引擎包含以下项目的贡献：',
  'and': '与', 'OverflowBar. Give your menu bar a second row. A real second row open beneath the Mac menu bar.': 'OverflowBar：为菜单栏增加第二排。真实 Mac 菜单栏下方展开的第二排图标。'
};
export function translateLayout(html) {
  return html.split(/(<[^>]+>)/g).map(part => {
    if (part.startsWith('<')) return part.replace(/(aria-label|alt|content)="([^"]*)"/g, (match, attr, value) => attr + '="' + (layoutWords[value] || value) + '"');
    const value = part.trim();
    return layoutWords[value] ? part.replace(value, layoutWords[value]) : part;
  }).join('');
}
export function localizeLinks(html) {
  return html.replace(/href="(\/[^"]*)"/g, (match, path) => {
    const route = path.slice(1).split(/[?#]/)[0];
    return routes.includes(route) ? 'href="/zh' + path + '"' : match;
  });
}
