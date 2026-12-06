// Static-first loader: the hero above is plain HTML + inline CSS and paints
// immediately. React + the liquid-glass engine load on idle (or on first
// pointer intent over the actions) and swap the fallback pills for real
// refracting glass — same geometry, no layout shift, links work either way.
import './index.css'
import { currentTheme, followSystem, toggleTheme } from './theme'

// Fallback switch works from first paint; the glass Switch replaces it on idle.
const fallback = document.querySelector<HTMLButtonElement>('.switch-fallback')
if (fallback) {
  const sync = () => fallback.setAttribute('aria-checked', String(currentTheme() === 'dark'))
  sync()
  fallback.addEventListener('click', () => {
    toggleTheme()
    sync()
  })
}
followSystem()

let started = false
function loadGlass() {
  if (started) return
  started = true
  void import('./glass')
}

for (const host of [document.getElementById('glass-actions'), document.querySelector('.theme-toggle')]) {
  host?.addEventListener('pointerover', loadGlass, { once: true })
  host?.addEventListener('focusin', loadGlass, { once: true })
}

// Only after window load, so the glass chunk never competes with LCP.
function schedule() {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(loadGlass, { timeout: 3000 })
  } else {
    setTimeout(loadGlass, 900)
  }
}
if (document.readyState === 'complete') schedule()
else window.addEventListener('load', schedule, { once: true })
