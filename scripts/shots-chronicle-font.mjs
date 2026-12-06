// Screenshots + assertions for the chronicle typography change
// (Cormorant Garamond): desktop 1440 / mobile 390 × day / night,
// chronicle close-ups, exact timeline text, font actually applied.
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

for (const [vpName, width, height] of [['desktop-1440', 1440, 900], ['mobile-390', 390, 844]]) {
  for (const theme of ['day', 'night']) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
    const errors = []
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('pageerror', (e) => errors.push(String(e)))
    await page.addInitScript((t) => localStorage.setItem('shiseioko-theme', t), theme === 'night' ? 'dark' : 'light')
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.querySelector('.chronicle').scrollIntoView())
    await page.waitForTimeout(1600)
    const el = await page.$('.chronicle')
    await el.screenshot({ path: join(outDir, `chronicle-font-${vpName}-${theme}.png`) })
    if (vpName === 'mobile-390' && theme === 'night') {
      const entries = await page.$$eval('.entry', (els) =>
        els.map((e) => [
          e.querySelector('.entry-period').textContent.trim(),
          e.querySelector('.entry-role').textContent.trim(),
          e.querySelector('.entry-org').textContent.trim(),
        ].join('|')))
      check('timeline text exact', JSON.stringify(entries) === JSON.stringify(EXPECTED), entries.join(' / '))
      const fonts = await page.evaluate(async () => {
        await document.fonts.ready
        const cs = (s) => getComputedStyle(document.querySelector(s))
        return {
          role: cs('.entry-role').fontFamily,
          orgStyle: cs('.entry-org').fontStyle,
          period: cs('.entry-period').fontFamily,
          loaded: [...document.fonts].filter((f) => f.family.includes('Cormorant')).map((f) => `${f.weight} ${f.style} ${f.status}`),
        }
      })
      check('role font is Cormorant', fonts.role.includes('Cormorant'), fonts.role)
      check('org italic', fonts.orgStyle === 'italic')
      check('period font Cormorant+Mincho', fonts.period.includes('Cormorant') && fonts.period.includes('Shippori'), fonts.period)
      check('cormorant faces loaded', fonts.loaded.length === 3 && fonts.loaded.every((s) => s.endsWith('loaded')), fonts.loaded.join(', '))
    }
    check(`${vpName} ${theme} console clean`, errors.length === 0, errors.join('; '))
    await page.close()
  }
}

await browser.close()
server.close()
console.log(failed ? 'SOME CHECKS FAILED' : 'ALL CHECKS PASS')
process.exit(failed ? 1 : 0)
