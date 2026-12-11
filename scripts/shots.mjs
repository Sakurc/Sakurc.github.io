// Screenshots at desktop 1440 + mobile 390, console errors, and a check
// that the glass buttons mounted (data-glass-ready present) with right hrefs.
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { mkdirSync } from 'node:fs'

const dist = process.env.DIST_DIR ?? new URL('../dist/', import.meta.url).pathname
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
const port = server.address().port
const url = `http://127.0.0.1:${port}/`

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-gl=swiftshader'],
})

for (const [name, viewport] of [
  ['desktop-1440', { width: 1440, height: 900 }],
  ['mobile-390', { width: 390, height: 844 }],
]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 })
  const errors = []
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('pageerror', (err) => errors.push(String(err)))
  await page.goto(url, { waitUntil: 'load' })
  // Wait for the idle-loaded glass to mount, then let springs settle.
  await page.waitForSelector('[data-glass-ready]', { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(1600)
  const links = await page.$$eval('#glass-actions a', (as) =>
    as.map((a) => ({ href: a.href, text: a.textContent.trim(), glass: a.hasAttribute('data-glass-ready') })),
  )
  await page.screenshot({ path: join(outDir, `${name}.png`) })
  await page.screenshot({ path: join(outDir, `${name}-full.png`), fullPage: true })
  console.log(name, JSON.stringify({ links, errors }))
  await page.close()
}

await browser.close()
server.close()
console.log('shots done ->', outDir)
