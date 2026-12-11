// Cover preview screenshots: desktop/mobile x day/night from dist-preview.
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { gzipSync } from 'node:zlib'

const dist = new URL('../dist-preview/', import.meta.url).pathname
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml',
}
const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    if (p === '/') p = '/index.html'
    const buf = await readFile(join(dist, p))
    const type = MIME[extname(p)] ?? 'application/octet-stream'
    if (/text|javascript|svg/.test(type) && (req.headers['accept-encoding'] ?? '').includes('gzip')) {
      res.writeHead(200, { 'content-type': type, 'content-encoding': 'gzip' })
      res.end(gzipSync(buf, { level: 9 }))
    } else {
      res.writeHead(200, { 'content-type': type })
      res.end(buf)
    }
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

for (const [name, viewport] of [
  ['desktop-1440', { width: 1440, height: 900 }],
  ['mobile-390', { width: 390, height: 844 }],
]) {
  for (const theme of ['day', 'night']) {
    const ctx = await browser.newContext({
      viewport,
      colorScheme: theme === 'night' ? 'dark' : 'light',
    })
    const page = await ctx.newPage()
    const errors = []
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('pageerror', (e) => errors.push(String(e)))
    await page.goto(url, { waitUntil: 'load' })
    await page.waitForTimeout(3200) // glass idle mount + entrance settle
    const state = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      pills: document.querySelectorAll('#glass-actions a').length,
      glassCanvas: document.querySelectorAll('#glass-actions canvas').length,
      switchBtn: !!document.querySelector('#theme-switch button'),
      chronicle: document.querySelectorAll('.entry').length,
      alpaca: !!document.getElementById('alpaca'),
    }))
    await page.screenshot({ path: `screenshots/cover-${name}-${theme}.png` })
    console.log(name, theme, JSON.stringify(state), 'errors:', errors.length ? errors : 'none')
    await ctx.close()
  }
}
await browser.close()
server.close()
