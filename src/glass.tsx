import './index.css'
import { useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { GlassLayer } from '@/components/liquid-glass/glass-layer'
import { Switch } from '@/components/liquid-glass/controls/Switch'

const anchors = document.querySelectorAll<HTMLAnchorElement>('#glass-actions a')
const contactOptics = { dark: { tint: 0.72, tintColor: '#351d19' } }

// Mount only the optical layer. Links keep their original DOM, size and focus.
if (anchors.length) {
  createRoot(document.createElement('div')).render(
    Array.from(anchors, (anchor) => createPortal(<GlassLayer optics={contactOptics} />, anchor, anchor.href)),
  )
}

const isNight = () => document.documentElement.dataset.theme === 'dark'

function subscribeToTheme(update: () => void) {
  const observer = new MutationObserver(update)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

function ThemeToggle() {
  const night = useSyncExternalStore(subscribeToTheme, isNight)
  return (
    <Switch
      size="md"
      label=""
      ariaLabel="切换昼夜主题"
      color="#c73e2c"
      checked={night}
      onChange={(checked) => document.dispatchEvent(new CustomEvent('shiseioko:set-theme', { detail: checked }))}
    >
      <span className="knob" aria-hidden="true" />
    </Switch>
  )
}

const switchHost = document.getElementById('theme-switch')
if (switchHost) {
  const mount = () => createRoot(switchHost).render(<ThemeToggle />)
  // A keyboard user can finish interacting with the original control.
  const focused = document.activeElement
  if (focused && switchHost.contains(focused)) {
    focused.addEventListener('blur', mount, { once: true })
  } else {
    mount()
  }
}
