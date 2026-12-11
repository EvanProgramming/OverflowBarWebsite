export const messages = {
  en: {
    download: 'Download for Mac',
    preview: 'Second row preview',
    play: 'Play demo',
    pause: 'Pause demo',
    resume: 'Resume demo',
    replay: 'Replay demo',
    video: 'Recording of OverflowBar opening the second row',
    unavailable: 'The recording could not play. You can still explore the screenshots.',
    states: [
      { value: 'closed', label: 'Closed', image: 'row-closed.webp', alt: 'The Mac menu bar with the OverflowBar second row closed.', caption: 'Selected icons are tucked behind the menu bar arrow.' },
      { value: 'open', label: 'Open', image: 'row-open.webp', alt: 'OverflowBar open beneath the Mac menu bar with four selected icons.', caption: 'Click the arrow to bring your selected icons into reach.' },
      { value: 'menu', label: 'Original menu', image: 'original-menu.webp', alt: 'The original Ollama menu opened from an icon in OverflowBar.', caption: 'Choose an icon to open its app’s own menu or popover.' }
    ],
    faq: [
      { key: 'permissions', question: 'Which permissions does it need?', answer: 'Accessibility lets OverflowBar arrange icons and open their controls. Screen Recording is optional and adds live icon previews.' },
      { key: 'restore', question: 'How do I get my icons back?', answer: 'Turn off Hide selected icons to reveal them. Reset Icon Selection restores icons and clears your selection. Quitting also reveals icons.' },
      { key: 'privacy', question: 'Where do the icon previews go?', answer: 'Preview captures stay in memory on your Mac. OverflowBar’s updater contacts GitHub to check for updates.' }
    ]
  },
  'zh-CN': {
    download: '下载 Mac 版',
    preview: '第二排预览',
    play: '播放演示',
    pause: '暂停演示',
    resume: '继续播放',
    replay: '重新播放',
    video: 'OverflowBar 展开第二排的录屏',
    unavailable: '录屏暂时无法播放，仍可查看各状态的截图。',
    states: [
      { value: 'closed', label: '收起', image: 'row-closed.webp', alt: 'OverflowBar 第二排收起时的 Mac 菜单栏。', caption: '选中的图标收在菜单栏箭头后。' },
      { value: 'open', label: '展开', image: 'row-open.webp', alt: 'OverflowBar 在 Mac 菜单栏下方展开第二排，显示四个已选图标。', caption: '点击箭头，就能看到第二排的已选图标。' },
      { value: 'menu', label: '原有菜单', image: 'original-menu.webp', alt: '从 OverflowBar 第二排的图标打开 Ollama 原有菜单。', caption: '点击图标，打开应用原有的菜单或弹出面板。' }
    ],
    faq: [
      { key: 'permissions', question: '需要哪些权限？', answer: '辅助功能权限用于整理图标和打开对应控件。屏幕录制权限可选，用于生成实时图标预览。' },
      { key: 'restore', question: '怎样恢复图标？', answer: '关闭 Hide selected icons 即可显示图标。Reset Icon Selection 会恢复图标并清空选择。退出应用也会恢复图标。' },
      { key: 'privacy', question: '图标预览存在哪里？', answer: '预览只保留在 Mac 的内存中。OverflowBar 的更新程序会连接 GitHub 检查更新。' }
    ]
  }
} as const;

export type Language = keyof typeof messages;
export type Copy = (typeof messages)[Language];
