// Static-first loader: the hero above is plain HTML + inline CSS and paints
// immediately. React + the liquid-glass engine load on idle (or on first
// pointer intent over the actions) and swap the fallback pills for real
// refracting glass — same geometry, no layout shift, links work either way.
import './index.css'

let started = false
function loadGlass() {
  if (started) return
  started = true
  void import('./glass')
}

const actions = document.getElementById('glass-actions')
actions?.addEventListener('pointerover', loadGlass, { once: true })
actions?.addEventListener('focusin', loadGlass, { once: true })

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
