// Run before paint, using each visitor's local Christmas week, even on cached pages.
(() => {
  const start = new Date(2026, 11, 25).getTime();
  const end = new Date(2027, 0, 1).getTime();
  let timer;

  function update() {
    clearTimeout(timer);
    const now = Date.now();
    const active = now >= start && now < end;
    document.documentElement.classList.toggle('christmas', active);
    document.querySelector('meta[name="theme-color"]').content = active ? '#020634' : '#ffffff';
    if (!active) document.querySelector('.christmas-card[open]')?.close();

    if (now < end) {
      const next = now < start ? start : end;
      timer = setTimeout(update, Math.min(next - now, 2147483647));
    }
  }

  update();
  window.addEventListener('pageshow', update);
  document.addEventListener('visibilitychange', update);
})();
