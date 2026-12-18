// The links work before hydration. CSS selects the cut, including without JS.
export function enhanceFilm(dialog: HTMLDialogElement) {
  if (!dialog.showModal) return;
  const video = dialog.querySelector('video')!;
  const message = dialog.querySelector('p')!;
  const direct = message.querySelector('a')!;
  const chinese = document.documentElement.lang === 'zh-CN';

  document.querySelectorAll<HTMLAnchorElement>('.film-link').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      document.querySelectorAll('video').forEach(other => other.pause());
      // Hold the selected source and playhead across rotation.
      dialog.classList.toggle('portrait', link.classList.contains('film-mobile'));
      direct.href = link.href;
      message.hidden = true;
      video.hidden = false;
      dialog.showModal();
      video.src = link.href;
      const track = document.createElement('track');
      track.kind = 'captions';
      track.label = chinese ? '简体中文' : 'English';
      track.srclang = chinese ? 'zh-Hans' : 'en';
      track.default = chinese;
      track.src = video.dataset.captions!;
      video.append(track);
      if (chinese) track.track.mode = 'showing';
      // Keep native controls available if play requires another gesture.
      video.play().catch(() => {});
    });
  });

  video.addEventListener('error', () => {
    if (!dialog.open || !video.error) return;
    video.hidden = true;
    message.hidden = false;
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.querySelector('button')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    video.pause();
    video.removeAttribute('src');
    video.replaceChildren();
    video.load();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
  });
}
