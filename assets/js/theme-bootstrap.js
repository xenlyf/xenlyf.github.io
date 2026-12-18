// Apply the last explicitly selected theme before the main stylesheet paints.
// IndexedDB remains the source of truth; app.js reconciles this hint on startup.
(() => {
  const allowed = new Set(['system', 'light', 'dark', 'dracula', 'catppuccin', 'amoled']);
  let theme = 'system';
  try {
    const stored = localStorage.getItem('xenlyf-theme');
    if (allowed.has(stored)) theme = stored;
  } catch { /* Storage can be unavailable in strict privacy modes. */ }
  const effective = theme === 'system'
    ? (window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light')
    : theme;
  document.documentElement.dataset.theme = theme;
  const scheme = document.querySelector('meta[name="color-scheme"]');
  if (scheme) scheme.content = effective === 'light' ? 'light' : 'dark';
  const browserColor = document.querySelector('meta[name="theme-color"]');
  if (browserColor) browserColor.content = ({
    light: '#f4f7f4', dark: '#101713', dracula: '#242633',
    catppuccin: '#1e1e2e', amoled: '#000000'
  })[effective] || '#f4f7f4';
})();
