// Loads in <head>, so the saved theme is set before the first paint.
(function () {
  const root = document.documentElement;

  function paint(theme) {
    root.dataset.theme = theme;
    const button = document.getElementById('theme');
    if (button) button.setAttribute('aria-label', 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' theme');
  }

  function saved() {
    try { return localStorage.getItem('theme'); } catch (_) { return null; }
  }

  paint(saved() === 'dark' ? 'dark' : 'light');

  document.addEventListener('DOMContentLoaded', function () {
    const button = document.getElementById('theme');
    button.hidden = false;
    paint(root.dataset.theme);
    button.addEventListener('click', function () {
      paint(root.dataset.theme === 'dark' ? 'light' : 'dark');
      try { localStorage.setItem('theme', root.dataset.theme); } catch (_) { /* storage is blocked */ }
    });
  });
})();
