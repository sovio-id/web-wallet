export type Theme = 'system' | 'light' | 'dark';

export const savedTheme = (): Theme => {
  const value = localStorage.getItem('sovio.theme');
  return value === 'light' || value === 'dark' ? value : 'system';
};

const deviceDark = matchMedia('(prefers-color-scheme: dark)');

function apply(theme: Theme) {
  const name = theme === 'dark' || (theme === 'system' && deviceDark.matches) ? 'dark' : 'light';
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(name);
  root.dataset.theme = name;
}

export function setTheme(theme: Theme) {
  if (theme === 'system') localStorage.removeItem('sovio.theme');
  else localStorage.setItem('sovio.theme', theme);
  apply(theme);
}

deviceDark.addEventListener('change', () => apply(savedTheme()));
