// Local load measurement: FCP / LCP / CLS / transfer bytes, cold cache,
// with 4x CPU throttling + simulated fast-4G-ish network via CDP.
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { gzipSync } from 'node:zlib'

const dist = new URL('../dist/', import.meta.url).pathname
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
    const type = MIME[extname(p)] ?? 'application/octet-stream'
    const compressible = /text|javascript|svg/.test(type)
    if (compressible && (req.headers['accept-encoding'] ?? '').includes('gzip')) {
      res.writeHead(200, { 'content-type': type, 'content-encoding': 'gzip' })
      res.end(gzipSync(buf))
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
  const ctx = await browser.newContext({ viewport })
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 40,
    downloadThroughput: (1.6 * 1024 * 1024) / 8, // ~1.6 Mbps, slow-4G-ish
    uploadThroughput: (750 * 1024) / 8,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })

  let transfer = 0
  const resources = []
  page.on('response', async (res) => {
    try {
      const buf = await res.body()
      transfer += buf.length
      resources.push(`${new URL(res.url()).pathname} ${(buf.length / 1024).toFixed(1)}KB`)
    } catch {}
  })

  await page.goto(url, { waitUntil: 'load' })
  await page.waitForTimeout(3500) // let idle glass chunk arrive too
  const metrics = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let lcp = 0
        let cls = 0
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) lcp = e.startTime
        }).observe({ type: 'largest-contentful-paint', buffered: true })
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) if (!e.hadRecentInput) cls += e.value
        }).observe({ type: 'layout-shift', buffered: true })
        setTimeout(() => {
          const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1
          resolve({ fcp: Math.round(fcp), lcp: Math.round(lcp), cls: +cls.toFixed(4) })
        }, 300)
      }),
  )
  console.log(
    `${name}: FCP ${metrics.fcp}ms · LCP ${metrics.lcp}ms · CLS ${metrics.cls} · total transfer ${(transfer / 1024).toFixed(1)}KB (incl. idle glass chunk)`,
  )
  console.log('  resources:', resources.join(' | '))
  await ctx.close()
}

await browser.close()
server.close()
