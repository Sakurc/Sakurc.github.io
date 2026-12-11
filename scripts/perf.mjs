// Local load measurement: FCP / LCP / CLS / wire bytes, cold cache,
// 4x CPU throttling + 1.6 Mbps / 40ms RTT via CDP. RUNS=n for median of n.
// REPEAT=1 also measures second navigations in the same context
// (HTTP cache / service worker warm).
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { gzipSync } from 'node:zlib'

const dist = process.env.DIST_DIR ?? new URL('../dist/', import.meta.url).pathname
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
    // No cache headers locally: cold runs stay cold, and the service
    // worker is what makes repeat visits fast (GitHub Pages CDN aside).
    if (compressible && (req.headers['accept-encoding'] ?? '').includes('gzip')) {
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

const RUNS = Number(process.env.RUNS ?? 3)
const median = (xs) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)]

async function measure(ctx, label) {
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 40,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForTimeout(3500)
  const m = await page.evaluate(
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
          const nav = performance.getEntriesByType('navigation')[0]
          const res = performance.getEntriesByType('resource').map((r) => ({
            name: new URL(r.name).pathname,
            wire: r.transferSize,
            end: Math.round(r.responseEnd),
          }))
          resolve({
            fcp: Math.round(fcp), lcp: Math.round(lcp), cls: +cls.toFixed(4),
            navWire: nav?.transferSize ?? 0, res,
            sw: !!navigator.serviceWorker?.controller,
          })
        }, 300)
      }),
  )
  const wire = m.navWire + m.res.reduce((s, r) => s + r.wire, 0)
  const wireToLcp = m.navWire + m.res.filter((r) => r.end <= m.lcp).reduce((s, r) => s + r.wire, 0)
  console.log(
    `${label}: FCP ${m.fcp}ms · LCP ${m.lcp}ms · CLS ${m.cls} · wire ${(wire / 1024).toFixed(1)}KB total, ${(wireToLcp / 1024).toFixed(1)}KB by LCP · SW ${m.sw ? 'on' : 'off'}`,
  )
  console.log('  ', [`/ ${(m.navWire / 1024).toFixed(1)}KB`, ...m.res.map((r) => `${r.name} ${(r.wire / 1024).toFixed(1)}KB@${r.end}ms`)].join(' | '))
  await page.close()
  return { ...m, wire, wireToLcp }
}

const ALL = [
  ['desktop-1440', { width: 1440, height: 900 }],
  ['mobile-390', { width: 390, height: 844 }],
]
for (const [name, viewport] of ALL.filter(([n]) => !process.env.VIEWPORT || n.startsWith(process.env.VIEWPORT))) {
  const fcps = [], lcps = [], clss = [], wires = []
  for (let i = 0; i < RUNS; i++) {
    const ctx = await browser.newContext({ viewport })
    const m = await measure(ctx, `${name} cold#${i + 1}`)
    fcps.push(m.fcp); lcps.push(m.lcp); clss.push(m.cls); wires.push(m.wireToLcp)
    if (process.env.REPEAT && i === 0) {
      await measure(ctx, `${name} repeat`)
      await measure(ctx, `${name} repeat2`)
    }
    await ctx.close()
  }
  console.log(
    `== ${name} median of ${RUNS}: FCP ${median(fcps)}ms · LCP ${median(lcps)}ms · CLS ${median(clss)} · wire-by-LCP ${(median(wires) / 1024).toFixed(1)}KB\n`,
  )
}

await browser.close()
server.close()
