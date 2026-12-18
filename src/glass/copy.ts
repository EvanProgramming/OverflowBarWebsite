export const messages = {
  en: {
    starOnGitHub: 'Star on GitHub',
    starCompact: 'Star',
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
      { value: 'closed', label: 'Closed', image: 'row-closed.webp', alt: 'The Mac menu bar with the OverflowBar second row closed.', caption: 'Selected icons are tucked behind the menu bar arrow.' },
      { value: 'open', label: 'Open', image: 'row-open.webp', alt: 'OverflowBar open beneath the Mac menu bar with four selected icons.', caption: 'Click the arrow to bring your selected icons into reach.' },
      { value: 'menu', label: 'Original menu', image: 'original-menu.webp', alt: 'The original Ollama menu opened from an icon in OverflowBar.', caption: 'Choose an icon to open its app’s own menu or popover.' }
    ],
    featureControls: { previous: 'Previous feature', next: 'Next feature', close: 'Close feature' },
    featureMedia: { screenshots: 'Screenshots', play: 'Play feature video', back: 'Back to screenshots' },
    features: [
      {
        key: 'choose', title: 'Choose what stays visible',
        description: 'Pick the supported icons you want to tuck away in OverflowBar Settings. The controls you use every day can stay in the menu bar.',
        screenshots: [
          { label: 'Settings', alt: 'The Menu Bar pane in OverflowBar Settings.' },
          { label: 'Selected icons', alt: 'A close-up of the checked menu bar icons and the Hide selected icons setting.' }
        ]
      },
      {
        key: 'reveal', title: 'Reveal icons on demand',
        description: 'Click the OverflowBar arrow to bring back your selected icons in a second row. You can also enable hover reveal in Settings.',
        screenshots: [
          { label: 'Open', alt: 'Five selected icons in the open second row beneath the Mac menu bar.' },
          { label: 'Closed', alt: 'The same menu bar with the second row tucked away.' }
        ]
      },
      {
        key: 'menus', title: 'Open the original menus',
        description: 'Click an icon in the second row to open its original menu or popover, with the same controls you already use.',
        screenshots: [
          { label: 'App menu', alt: 'Amphetamine’s native menu and session controls opened from the second row.' },
          { label: 'Icon row', alt: 'The Amphetamine icon at the right of the open second row, before its menu opens.' },
          { label: 'Ollama', alt: 'Another example of an original app menu, opened from the Ollama icon.' }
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
    starOnGitHub: '在 GitHub 加星',
    starCompact: '加星',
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
      { value: 'closed', label: '收起', image: 'row-closed.webp', alt: 'OverflowBar 第二排收起时的 Mac 菜单栏。', caption: '选中的图标收在菜单栏箭头后。' },
      { value: 'open', label: '展开', image: 'row-open.webp', alt: 'OverflowBar 在 Mac 菜单栏下方展开第二排，显示四个已选图标。', caption: '点击箭头，就能看到第二排的已选图标。' },
      { value: 'menu', label: '原有菜单', image: 'original-menu.webp', alt: '从 OverflowBar 第二排的图标打开 Ollama 原有菜单。', caption: '点击图标，打开应用原有的菜单或弹出面板。' }
    ],
    featureControls: { previous: '上一项功能', next: '下一项功能', close: '关闭功能介绍' },
    featureMedia: { screenshots: '截图', play: '播放功能演示', back: '返回截图' },
    features: [
      {
        key: 'choose', title: '常用图标留在原位',
        description: '在 OverflowBar 设置中选择要收起的受支持图标。每天都用的控件可以继续留在菜单栏。',
        screenshots: [
          { label: '设置', alt: 'OverflowBar 设置中的菜单栏面板。' },
          { label: '已选图标', alt: '已勾选的菜单栏图标及隐藏所选图标的设置。' }
        ]
      },
      {
        key: 'reveal', title: '需要时展开第二排',
        description: '点击 OverflowBar 的箭头，选中的图标就会出现在第二排。你也可以在设置里开启悬停展开。',
        screenshots: [
          { label: '展开', alt: 'Mac 菜单栏下方展开的第二排显示五个已选图标。' },
          { label: '收起', alt: '同一个菜单栏，第二排已收起。' }
        ]
      },
      {
        key: 'menus', title: '照常打开应用菜单',
        description: '点击第二排的图标，就能打开应用原有的菜单或弹出面板，继续使用熟悉的控件。',
        screenshots: [
          { label: '应用菜单', alt: '从第二排打开的 Amphetamine 原有菜单和会话控件。' },
          { label: '图标栏', alt: '展开第二排后，右侧显示 Amphetamine 图标，菜单尚未打开。' },
          { label: 'Ollama', alt: '另一个示例，从第二排的 Ollama 图标打开应用原有菜单。' }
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
