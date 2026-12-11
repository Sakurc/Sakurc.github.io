import './index.css'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { Switch } from '@/components/liquid-glass/controls/Switch'

// Theme helpers duplicated (tiny) instead of imported from ./theme:
// sharing a module with the entry would make this chunk import the
// entry file, which the build inlines into index.html and deletes.
const currentTheme = (): 'dark' | 'light' =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
function applyTheme(theme: 'dark' | 'light') {
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#171410' : '#f6f1e7')
  try {
    localStorage.setItem('shiseioko-theme', theme)
  } catch {
    /* private mode */
  }
}

const TelegramIcon = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
  </svg>
)

const XIcon = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
  </svg>
)

const MailIcon = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
  </svg>
)

// Clear glass over the sakura wash: the pink field behind gives the lens
// something to bend (taste rule: clear glass needs colour behind it).
function Actions() {
  return (
    <>
      <GlassButton asChild size="lg" icon={TelegramIcon} iconPosition="start">
        <a href="https://t.me/RealSakural" target="_blank" rel="noopener noreferrer">
          Telegram
        </a>
      </GlassButton>
      <GlassButton asChild size="lg" icon={XIcon} iconPosition="start">
        <a href="https://x.com/shiseioko" target="_blank" rel="noopener noreferrer">
          X
        </a>
      </GlassButton>
      <GlassButton asChild size="lg" icon={MailIcon} iconPosition="start">
        <a href="mailto:shiseioko@gmail.com">shiseioko@gmail.com</a>
      </GlassButton>
    </>
  )
}

const host = document.getElementById('glass-actions')
if (host) createRoot(host).render(<Actions />)

// Day/night: checked = 墨夜. Vermilion track ties the seal; the glass
// engine re-themes itself off data-theme on <html>.
function ThemeToggle() {
  const [night, setNight] = useState(currentTheme() === 'dark')
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    // The kit Switch takes no aria-label prop; name its button directly.
    ref.current?.querySelector('button')?.setAttribute('aria-label', '切换昼夜主题')
  }, [])
  return (
    <span ref={ref} className="inline-flex">
      <Switch
        size="md"
        label=""
        color="#c73e2c"
        checked={night}
        onChange={(next) => {
          setNight(next)
          applyTheme(next ? 'dark' : 'light')
        }}
      />
    </span>
  )
}

const switchHost = document.getElementById('theme-switch')
if (switchHost) createRoot(switchHost).render(<ThemeToggle />)
