// Capture frame sequences for motion GIFs: alpaca click jump + chronicle ticks crop.
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { mkdirSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url).pathname
const framesDir = '/tmp/alpaca-frames'
mkdirSync(framesDir, { recursive: true })
const outDir = new URL('../screenshots/', import.meta.url).pathname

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
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
await page.addInitScript(() => localStorage.setItem('shiseioko-theme', 'light'))
await page.goto(url, { waitUntil: 'load' })
await page.waitForTimeout(1600)
const box = await page.locator('#alpaca').boundingBox()
const clip = {
  x: Math.max(0, box.x - 80), y: Math.max(0, box.y - 60),
  width: box.width + 200, height: box.height + 150,
}
await page.screenshot({ path: join(framesDir, 'f00.png'), clip })
await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
for (let i = 1; i <= 11; i++) {
  await page.waitForTimeout(85)
  await page.screenshot({ path: join(framesDir, `f${String(i).padStart(2, '0')}.png`), clip })
}
// Chronicle rail ticks close crop.
await page.evaluate(() => document.querySelector('.chronicle')?.scrollIntoView())
await page.waitForTimeout(1600)
const rail = await page.locator('.timeline').boundingBox()
await page.screenshot({
  path: join(outDir, 'chronicle-rail.png'),
  clip: { x: Math.max(0, rail.x - 30), y: rail.y - 10, width: 560, height: 520 },
})
await browser.close()
server.close()
console.log('frames ->', framesDir)
