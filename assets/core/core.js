// Reusable page behaviour: theme toggle and a play/pause button.
// Importing this file outside a browser does nothing.

/** Makes a button switch between its data-pause and data-play labels. */
export function playPause(button, onChange) {
  let paused = false;
  button.addEventListener('click', () => {
    paused = !paused;
    button.textContent = button.dataset[paused ? 'play' : 'pause'];
    button.setAttribute('aria-pressed', String(paused));
    onChange(paused);
  });
}

function themeToggle(button) {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : system.matches);
  const sync = () => button.setAttribute('aria-pressed', String(isDark()));
  button.addEventListener('click', () => {
    const theme = isDark() ? 'light' : 'dark';
    root.dataset.theme = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // Storage can be blocked. The choice then lasts for this page view.
    }
    sync();
  });
  system.addEventListener('change', sync);
  sync();
}

if (typeof document !== 'undefined') {
  const button = document.querySelector('#theme-toggle');
  if (button) themeToggle(button);
}
