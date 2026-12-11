// Day/night theme: the inline head script sets data-theme before first
// paint (saved choice, else system). This module flips and remembers it.
export type ThemeName = 'light' | 'dark'

const KEY = 'shiseioko-theme'

export const currentTheme = (): ThemeName =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'

export function applyTheme(theme: ThemeName, save = true) {
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#171410' : '#f6f1e7')
  document.querySelector('.switch-fallback')?.setAttribute('aria-checked', String(theme === 'dark'))
  if (save) {
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      /* private mode: theme still applies for this visit */
    }
  }
}

export const toggleTheme = (): ThemeName => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark'
  applyTheme(next)
  return next
}

// Until the visitor chooses, keep following the system live.
export function followSystem() {
  const mq = matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', (e) => {
    let saved: string | null = null
    try {
      saved = localStorage.getItem(KEY)
    } catch {
      /* ignore */
    }
    if (saved !== 'dark' && saved !== 'light') applyTheme(e.matches ? 'dark' : 'light', false)
  })
}
