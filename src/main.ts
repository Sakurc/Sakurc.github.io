// Static-first loader: the hero above is plain HTML + inline CSS and paints
// immediately. React + the liquid-glass engine load on idle (or on first
// pointer intent over the actions) and add refraction to the existing links.
import { applyTheme, currentTheme, followSystem, toggleTheme } from './theme'

// Fallback switch works from first paint; the glass Switch replaces it on idle.
const fallback = document.querySelector<HTMLButtonElement>('.switch-fallback')
if (fallback) {
  fallback.setAttribute('aria-checked', String(currentTheme() === 'dark'))
  fallback.addEventListener('click', () => {
    toggleTheme()
    // Velocity-stretch the knob for this flip only (fluid-toggle homage).
    fallback.classList.remove('flipping')
    void fallback.offsetWidth
    fallback.classList.add('flipping')
    fallback.addEventListener('animationend', () => fallback.classList.remove('flipping'), {
      once: true,
    })
  })
}
document.addEventListener('shiseioko:set-theme', (event) => {
  if (!(event instanceof CustomEvent) || typeof event.detail !== 'boolean') return
  applyTheme(event.detail ? 'dark' : 'light')
})
followSystem()

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

// Muse the alpaca: click → happy jump + a burst of sakura petals.
// Pure delight; the CSS handles the motion, this just arms it.
const alpaca = document.getElementById('alpaca')
if (alpaca) {
  let timer: number | undefined
  alpaca.addEventListener('click', () => {
    alpaca.classList.remove('happy')
    void alpaca.offsetWidth // restart the jump animation
    alpaca.classList.add('happy')
    const burst = alpaca.querySelector('.burst')
    if (burst && !reducedMotion.matches) {
      burst.replaceChildren()
      for (let i = 0; i < 7; i++) {
        const petal = document.createElement('span')
        petal.className = 'burst-petal'
        const angle = (i / 7) * Math.PI * 2 + Math.random() * 0.5
        const dist = 46 + Math.random() * 32
        petal.style.setProperty('--dx', `${(Math.cos(angle) * dist).toFixed(0)}px`)
        petal.style.setProperty('--dy', `${(Math.sin(angle) * dist - 28).toFixed(0)}px`)
        petal.style.setProperty('--rot', `${(Math.random() * 260 - 130).toFixed(0)}deg`)
        burst.appendChild(petal)
      }
    }
    window.clearTimeout(timer)
    timer = window.setTimeout(() => alpaca.classList.remove('happy'), 950)
  })
}

// Cormorant (chronicle Latin voice) loads only when the chronicle
// nears the viewport — it never competes with the LCP portrait.
// No-JS visitors get the @font-face from the <noscript> block instead.
let cormorantLoaded = false
function loadCormorant() {
  if (cormorantLoaded) return
  cormorantLoaded = true
  // Even when the chronicle is in view (desktop), wait for idle so the
  // 13KB never shares the wire/CPU with first paint.
  if (document.readyState !== 'complete' && 'requestIdleCallback' in window) {
    cormorantLoaded = false
    requestIdleCallback(loadCormorant, { timeout: 3000 })
    return
  }
  if (!('FontFace' in window)) return
  for (const [style, file] of [
    ['normal', 'fonts/cormorant-Medium.woff2'],
    ['italic', 'fonts/cormorant-MediumItalic.woff2'],
  ] as const) {
    const face = new FontFace('Cormorant Garamond Sub', `url(${file}) format('woff2')`, {
      weight: '500',
      style,
      display: 'swap',
    })
    document.fonts.add(face)
    void face.load().catch(() => {})
  }
}

// Chronicle reveal on scroll. Armed by JS only, so no-JS and
// reduced-motion visitors simply see the entries.
const chronicle = document.querySelector('.chronicle')
if (chronicle && 'IntersectionObserver' in window) {
  const fontIo = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        loadCormorant()
        fontIo.disconnect()
      }
    },
    // 0px, not 200px: on mobile the chronicle sits just below the fold
    // and a 200px margin fired during first paint, putting 13KB of
    // Cormorant in contention with the LCP portrait.
    { rootMargin: '0px' },
  )
  fontIo.observe(chronicle)
} else {
  loadCormorant()
}
if (chronicle && !reducedMotion.matches && 'IntersectionObserver' in window) {
  chronicle.classList.add('reveal')
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('in')
          io.unobserve(e.target)
        }
      }
    },
    { threshold: 0.18 },
  )
  chronicle.querySelectorAll('.chronicle-head, .entry').forEach((el) => io.observe(el))
}

let started = false
function loadGlass() {
  if (started) return
  started = true
  void import('./glass').catch(() => {
    // The initial HTML remains interactive if the enhancement cannot load.
  })
}

for (const host of [document.getElementById('glass-actions'), document.querySelector('.theme-toggle')]) {
  host?.addEventListener('pointerover', loadGlass, { once: true })
  host?.addEventListener('focusin', loadGlass, { once: true })
}

// Only after window load, so the glass chunk never competes with LCP.
function schedule() {
  const settle = () => document.documentElement.classList.add('settled')
  if ('requestIdleCallback' in window) {
    requestIdleCallback(settle, { timeout: 2500 })
    requestIdleCallback(loadGlass, { timeout: 3000 })
  } else {
    setTimeout(settle, 600)
    setTimeout(loadGlass, 900)
  }
}
if (document.readyState === 'complete') schedule()
else window.addEventListener('load', schedule, { once: true })

// Repeat visits: service worker precaches the shell + assets (generated
// at build time with a content version), so the second open paints from
// cache while a fresh copy is fetched in the background.
if ('serviceWorker' in navigator) {
  window.addEventListener(
    'load',
    () => {
      const register = () => void navigator.serviceWorker.register('sw.js').catch(() => {})
      if ('requestIdleCallback' in window) requestIdleCallback(register, { timeout: 4000 })
      else setTimeout(register, 1500)
    },
    { once: true },
  )
}
