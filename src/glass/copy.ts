export const messages = {
  en: {
    download: 'Download for Mac',
    downloadPending: 'Starting download…',
    downloadStarted: 'Download started',
    preview: 'Second row preview',
    play: 'Play demo',
    pause: 'Pause demo',
    resume: 'Resume demo',
    replay: 'Replay demo',
    video: 'Recording of OverflowBar opening the second row',
    unavailable: 'The recording could not play. You can still explore the screenshots.',
    states: [
      { value: 'closed', label: 'Closed', image: 'row-closed.webp', alt: 'The Mac menu bar with the OverflowBar second row closed.', caption: 'Selected icons are hidden until you open the second row.' },
      { value: 'open', label: 'Open', image: 'row-open.webp', alt: 'Five sample icons in a glass row beneath the menu bar in OverflowBar Setup.', caption: 'Click the OverflowBar symbol to reach your selected icons.' },
      { value: 'tools', label: 'With tools', image: 'second-row-redesign.webp', alt: 'The second row with Edit Layout and Settings on the right.', caption: 'To add these two buttons, turn on Show Edit Layout and Settings in Settings → General.' }
    ],
    featureControls: { previous: 'Previous feature', next: 'Next feature', close: 'Close feature' },
    featureMedia: {
      screenshots: 'Screenshots', permissions: 'Watch permission guide', play: 'Play feature video', back: 'Back to screenshots',
      track: '/assets/permission-guide.en.vtt', language: 'en'
    },
    features: [
      {
        key: 'choose', title: 'Choose what stays visible',
        description: 'Allow Accessibility in setup. In Menu Bar Layout, press ⌘F to find an icon. Drag it into Second Row and click Apply.',
        screenshots: [
          { label: 'Layout', alt: 'Menu Bar Layout with Find icons in the toolbar and Music and Shortcuts in the second row.' },
          { label: 'Setup', alt: 'OverflowBar Setup with a sample second row and the Allow Accessibility button.' },
          { label: 'Access', alt: 'The permission guide showing how to drag OverflowBar into the list in System Settings.' }
        ]
      },
      {
        key: 'reveal', title: 'Reveal icons on demand',
        description: 'Click the OverflowBar symbol to show your selected icons in a second row. You can also enable hover reveal in Settings.',
        screenshots: [
          { label: 'Open', alt: 'Five sample icons in the open second row beneath the Mac menu bar.' },
          { label: 'Closed', alt: 'The same menu bar with the second row tucked away.' }
        ]
      },
      {
        key: 'menus', title: 'Open the original menus',
        description: 'Click an icon in the second row to open its original menu or popover, with the same controls you already use.',
        screenshots: [
          { label: 'App menu', alt: 'Amphetamine’s native menu and session controls opened from the second row.' },
          { label: 'Ollama', alt: 'Ollama’s own menu with Open Ollama and Settings.' }
        ]
      }
    ],
    faq: [
      { key: 'permissions', question: 'Which permissions does it need?', answer: 'Accessibility lets OverflowBar arrange icons and open their controls. On macOS 15 and 26, optional Screen Recording adds live icon previews. On macOS 27, the second row uses app icons.' },
      { key: 'restore', question: 'How do I get my icons back?', answer: 'In Menu Bar Layout, move icons back to Menu Bar and click Apply. Reset Icon Selection clears your choices. Quitting restores managed icons and keeps your choices.' },
      { key: 'privacy', question: 'Where do the icon previews go?', answer: 'Preview captures stay in memory on your Mac. OverflowBar’s updater contacts GitHub to check for updates.' }
    ]
  },
  'zh-CN': {
    download: '下载 Mac 版',
    downloadPending: '正在启动下载…',
    downloadStarted: '已开始下载',
    preview: '第二排预览',
    play: '播放演示',
    pause: '暂停演示',
    resume: '继续播放',
    replay: '重新播放',
    video: 'OverflowBar 展开第二排的录屏',
    unavailable: '录屏暂时无法播放，仍可查看各状态的截图。',
    states: [
      { value: 'closed', label: '收起', image: 'row-closed.webp', alt: 'OverflowBar 第二排收起时的 Mac 菜单栏。', caption: '收起第二排，选中的图标就会隐藏。' },
      { value: 'open', label: '展开', image: 'row-open.webp', alt: '设置向导的菜单栏下方，玻璃质感的第二排显示五个示例图标。', caption: '点击 OverflowBar 图标，就能看到第二排。' },
      { value: 'tools', label: '显示工具', image: 'second-row-redesign.webp', alt: '第二排右侧多了编辑布局和设置两个按钮。', caption: '在 Settings → General 中打开 Show Edit Layout and Settings，就能加上右侧的两个按钮。' }
    ],
    featureControls: { previous: '上一项功能', next: '下一项功能', close: '关闭功能介绍' },
    featureMedia: {
      screenshots: '截图', permissions: '观看授权演示', play: '播放功能演示', back: '返回截图',
      track: '/assets/permission-guide.zh.vtt', language: 'zh-CN'
    },
    features: [
      {
        key: 'choose', title: '常用图标留在原位',
        description: '先在设置向导中允许辅助功能访问。在 Menu Bar Layout 里按 ⌘F 找到图标，拖到 Second Row，再点 Apply。',
        screenshots: [
          { label: '布局', alt: '布局编辑器上方有搜索框，“音乐”和“快捷指令”已移到第二排。' },
          { label: '设置向导', alt: 'OverflowBar 设置向导中的第二排示例和 Allow Accessibility 按钮。' },
          { label: '授权', alt: '授权向导演示如何把 OverflowBar 拖进系统设置的权限列表。' }
        ]
      },
      {
        key: 'reveal', title: '需要时展开第二排',
        description: '点击 OverflowBar 图标，选中的图标就会出现在第二排。你也可以在设置里开启悬停展开。',
        screenshots: [
          { label: '展开', alt: 'Mac 菜单栏下方展开的第二排显示五个示例图标。' },
          { label: '收起', alt: '同一个菜单栏，第二排已收起。' }
        ]
      },
      {
        key: 'menus', title: '照常打开应用菜单',
        description: '点击第二排的图标，就能打开应用原有的菜单或弹出面板，继续使用熟悉的控件。',
        screenshots: [
          { label: '应用菜单', alt: '从第二排打开的 Amphetamine 原有菜单和会话控件。' },
          { label: 'Ollama', alt: 'Ollama 原来的菜单，可打开应用或进入设置。' }
        ]
      }
    ],
    faq: [
      { key: 'permissions', question: '需要哪些权限？', answer: '辅助功能权限用于整理图标和打开对应控件。在 macOS 15 和 26 上，可授予屏幕录制权限以显示实时预览。macOS 27 的第二排使用应用图标。' },
      { key: 'restore', question: '怎样恢复图标？', answer: '在菜单栏布局中将图标移回 Menu Bar（菜单栏），再点击 Apply（应用）。Reset Icon Selection 会清除选择。退出应用也会恢复图标，并保留选择。' },
      { key: 'privacy', question: '图标预览存在哪里？', answer: '预览只保留在 Mac 的内存中。OverflowBar 的更新程序会连接 GitHub 检查更新。' }
    ]
  }
} as const;

export type Language = keyof typeof messages;
export type Copy = (typeof messages)[Language];
