// Screenshots + assertions for the alpaca + chronicle update:
// desktop 1440 / mobile 390 × day / night, full pages, alpaca close-up,
// click-jump frame, exact timeline text, reduced-motion stillness.
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { mkdirSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url).pathname
const outDir = new URL('../screenshots/', import.meta.url).pathname
mkdirSync(outDir, { recursive: true })

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml',
}
const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    if (p === '/') p = '/index.html'
    const buf = await readFile(join(dist, p))
    res.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream' })
    res.end(buf)
  } catch {
    res.writeHead(404); res.end('not found')
  }
})
await new Promise((r) => server.listen(0, r))
const url = `http://127.0.0.1:${server.address().port}/`

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-gl=swiftshader'],
})

let failed = false
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`)
  if (!ok) failed = true
}

const EXPECTED = [
  '2026年11月 - 至今 · 1个月|User|Muse',
  '2024年4月 - 至今 · 2年8个月|Being banned|Anthropic',
  '2024年2月 - 至今 · 2年10个月|Subscriber|Google Gemini',
  '2023年1月 - 至今 · 3年11个月|Subscriber|ChatGPT',
  '2023年1月 - 至今 · 3年11个月|User|X',
]

for (const [name, viewport] of [
  ['desktop-1440', { width: 1440, height: 900 }],
  ['mobile-390', { width: 390, height: 844 }],
]) {
  for (const theme of ['light', 'dark']) {
    const label = theme === 'dark' ? 'night' : 'day'
    const page = await browser.newPage({ viewport, deviceScaleFactor: 2 })
    const errors = []
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()) })
    page.on('pageerror', (err) => errors.push(String(err)))
    await page.addInitScript((t) => localStorage.setItem('shiseioko-theme', t), theme)
    await page.goto(url, { waitUntil: 'load' })
    await page.waitForSelector('[data-glass-host]', { timeout: 8000 }).catch(() => {})
    await page.waitForTimeout(1500)
    const state = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      links: [...document.querySelectorAll('#glass-actions a')].map((a) => a.getAttribute('href')),
      switchLabel: document.querySelector('#theme-switch button')?.getAttribute('aria-label'),
      alpaca: !!document.querySelector('#alpaca svg'),
      entries: [...document.querySelectorAll('.entry')].map((e) =>
        [
          e.querySelector('.entry-period')?.textContent.trim(),
          e.querySelector('.entry-role')?.textContent.trim(),
          e.querySelector('.entry-org')?.textContent.trim(),
        ].join('|'),
      ),
    }))
    check(`${name}-${label} theme attr`, state.theme === theme, state.theme)
    check(`${name}-${label} mailto link`, state.links.includes('mailto:shiseioko@gmail.com'))
    check(`${name}-${label} switch aria-label`, state.switchLabel === '切换昼夜主题')
    check(`${name}-${label} alpaca present`, state.alpaca)
    check(
      `${name}-${label} timeline exact`,
      JSON.stringify(state.entries) === JSON.stringify(EXPECTED),
      state.entries.join(' // '),
    )
    await page.screenshot({ path: join(outDir, `${name}-${label}.png`) })
    // Scroll the chronicle into view so the reveal fires, then full page.
    await page.evaluate(() => document.querySelector('.chronicle')?.scrollIntoView())
    await page.waitForTimeout(1400)
    await page.screenshot({ path: join(outDir, `${name}-${label}-full.png`), fullPage: true })
    check(`${name}-${label} no console errors`, errors.length === 0, errors.join(' | '))
    await page.close()
  }
}

// Alpaca close-up + click jump (desktop, day).
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (err) => errors.push(String(err)))
  await page.addInitScript(() => localStorage.setItem('shiseioko-theme', 'light'))
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  const box = await page.locator('#alpaca').boundingBox()
  check('alpaca bounding box', !!box && box.width > 80, JSON.stringify(box))
  const clip = {
    x: Math.max(0, box.x - 70), y: Math.max(0, box.y - 50),
    width: box.width + 190, height: box.height + 130,
  }
  await page.screenshot({ path: join(outDir, 'alpaca-closeup.png'), clip })
  // The breathing animation never reads as "stable" to Playwright; click by coordinates.
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await page.waitForTimeout(420) // mid-jump, petals flying
  const happy = await page.evaluate(() => ({
    cls: document.getElementById('alpaca').className,
    petals: document.querySelectorAll('.burst-petal').length,
  }))
  check('click happy + petals', happy.cls.includes('happy') && happy.petals === 7, JSON.stringify(happy))
  await page.screenshot({ path: join(outDir, 'alpaca-jump.png'), clip })
  check('alpaca interaction no page errors', errors.length === 0, errors.join(' | '))
  await page.close()
}

// Reduced motion: alpaca still, chronicle visible without reveal.
{
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  const page = await ctx.newPage()
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForTimeout(600)
  const state = await page.evaluate(() => ({
    alpacaAnim: getComputedStyle(document.getElementById('alpaca')).animationName,
    revealArmed: document.querySelector('.chronicle').classList.contains('reveal'),
    entryOpacity: getComputedStyle(document.querySelector('.entry')).opacity,
  }))
  check('reduced-motion alpaca still', state.alpacaAnim === 'none', state.alpacaAnim)
  check('reduced-motion chronicle visible', !state.revealArmed && state.entryOpacity === '1', JSON.stringify(state))
  await ctx.close()
}

await browser.close()
server.close()
console.log(failed ? 'SHOTS-V3 FAILED' : 'shots-v3 done -> ' + outDir)
process.exit(failed ? 1 : 0)
