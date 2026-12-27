// Keep normal image links for visitors without JS and for opening a new tab.
export function enhanceScreenshots() {
  if (!document.querySelector('.shot-link') || !window.HTMLDialogElement?.prototype.showModal) return;
  const chinese = document.documentElement.lang === 'zh-CN';
  const dialog = document.createElement('dialog');
  dialog.className = 'shot-viewer';
  dialog.setAttribute('aria-label', chinese ? '查看截图' : 'Screenshot viewer');
  const toolbar = document.createElement('div');
  const zoom = document.createElement('button');
  const close = document.createElement('button');
  close.textContent = chinese ? '关闭' : 'Close';
  close.autofocus = true;
  toolbar.append(zoom, close);
  const viewport = document.createElement('div');
  viewport.className = 'shot-viewport';
  const photo = new Image();
  viewport.append(photo);
  dialog.append(toolbar, viewport);
  document.body.append(dialog);

  function setZoom(full: boolean, x = 0.5, y = 0.5) {
    dialog.classList.toggle('full-size', full);
    zoom.textContent = full ? (chinese ? '适应窗口' : 'Fit to window') : (chinese ? '原始大小' : 'Full size');
    viewport.tabIndex = full ? 0 : -1;
    if (full) viewport.scrollTo(x * photo.clientWidth - viewport.clientWidth / 2, y * photo.clientHeight - viewport.clientHeight / 2);
  }
  zoom.onclick = () => setZoom(!dialog.classList.contains('full-size'));
  photo.onclick = event => {
    if (!zoom.hidden) setZoom(!dialog.classList.contains('full-size'), event.offsetX / photo.clientWidth, event.offsetY / photo.clientHeight);
  };
  function updateZoom() {
    if (!dialog.open || !photo.naturalWidth) return;
    zoom.hidden = !dialog.classList.contains('full-size') && photo.clientWidth >= photo.naturalWidth;
  }
  photo.onload = updateZoom;
  new ResizeObserver(updateZoom).observe(photo);
  close.onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
  dialog.onclose = () => { if (!dialog.open) photo.removeAttribute('src'); };

  // The gallery can replace its links on hydration and when switching tabs.
  document.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a.shot-link');
    if (!link) return;
    const thumbnail = link.querySelector('img');
    if (!thumbnail) return;
    event.preventDefault();
    link.focus({ preventScroll: true });
    // A tab can be opened before its lazy thumbnail finishes loading.
    zoom.hidden = true;
    photo.alt = thumbnail.alt;
    photo.src = link.href;
    setZoom(false);
    dialog.showModal();
    updateZoom();
  });
}
