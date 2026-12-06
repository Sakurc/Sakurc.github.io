// Screenshots desktop 1440 + mobile 390, day + night, plus assertions:
// glass links, switch aria-label, click flips theme, choice persists.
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

for (const [name, viewport] of [
  ['desktop-1440', { width: 1440, height: 900 }],
  ['mobile-390', { width: 390, height: 844 }],
]) {
  for (const theme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 2 })
    const errors = []
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()) })
    page.on('pageerror', (err) => errors.push(String(err)))
    await page.addInitScript((t) => localStorage.setItem('shiseioko-theme', t), theme)
    await page.goto(url, { waitUntil: 'load' })
    await page.waitForSelector('[data-glass-host]', { timeout: 8000 }).catch(() => {})
    await page.waitForTimeout(1600)
    const state = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      links: [...document.querySelectorAll('#glass-actions a')].map((a) => a.getAttribute('href')),
      switchLabel: document.querySelector('#theme-switch button')?.getAttribute('aria-label'),
      switchChecked: document.querySelector('#theme-switch button')?.getAttribute('aria-checked'),
    }))
    check(`${name}-${theme} theme attr`, state.theme === theme, state.theme)
    check(`${name}-${theme} mailto link`, state.links.includes('mailto:shiseioko@gmail.com'), state.links.join(','))
    check(`${name}-${theme} switch aria-label`, state.switchLabel === '切换昼夜主题', String(state.switchLabel))
    check(`${name}-${theme} no console errors`, errors.length === 0, errors.join(' | '))
    await page.screenshot({ path: join(outDir, `${name}-${theme === 'dark' ? 'night' : 'day'}.png`) })
    if (name === 'mobile-390') {
      await page.screenshot({ path: join(outDir, `${name}-${theme === 'dark' ? 'night' : 'day'}-full.png`), fullPage: true })
    }
    await page.close()
  }
}

// Interaction: system-dark default, click to day, persists across reload.
{
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    colorScheme: 'dark',
  })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(String(err)))
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForSelector('[data-glass-host]', { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(1200)
  const before = await page.evaluate(() => document.documentElement.dataset.theme)
  check('system dark default', before === 'dark', before)
  await page.click('#theme-switch button')
  await page.waitForTimeout(1000)
  const after = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    saved: localStorage.getItem('shiseioko-theme'),
  }))
  check('click flips to day + saves', after.theme === 'light' && after.saved === 'light', JSON.stringify(after))
  await page.reload({ waitUntil: 'load' })
  await page.waitForTimeout(600)
  const reloaded = await page.evaluate(() => document.documentElement.dataset.theme)
  check('choice persists over system', reloaded === 'light', reloaded)
  check('interaction no page errors', errors.length === 0, errors.join(' | '))
  await ctx.close()
}

await browser.close()
server.close()
console.log(failed ? 'SHOTS-THEME FAILED' : 'shots-theme done -> ' + outDir)
process.exit(failed ? 1 : 0)
