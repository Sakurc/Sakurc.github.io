// Post-build squeeze, run after `vite build`:
//  1. minify the hand-written critical <style> (lightningcss)
//  2. inline the tiny entry JS module into index.html (one less request
//     on the critical path; the glass chunk stays a lazy dynamic import)
//  3. minify HTML whitespace/comments outside script/style
//  4. generate dist/sw.js — versioned precache of shell + assets so
//     repeat visits paint from cache (stale-while-revalidate for HTML)
//  5. report real transfer sizes (gzip)
import { readFileSync, writeFileSync, readdirSync, statSync, rmSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { transform } from 'lightningcss'

const dist = process.env.DIST_DIR ?? new URL('../dist/', import.meta.url).pathname
const htmlPath = join(dist, 'index.html')
let html = readFileSync(htmlPath, 'utf8')

// 1. Critical CSS minify. (A stylesheet <link> should no longer exist —
//    Tailwind rides with the lazy glass chunk. If one appears, inline it
//    rather than block first paint on a request.)
// Only a stray link in <head> counts; the chronicle stylesheet link
// sits in <noscript> in the body on purpose and must stay a file.
const headEnd = html.indexOf('</head>')
const linkRe = /<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/
const link = html.slice(0, headEnd).match(linkRe)
if (link) {
  const cssPath = join(dist, link[1].replace(/^\.\//, ''))
  html = html.replace(link[0], `<style>${readFileSync(cssPath, 'utf8')}</style>`)
  rmSync(cssPath)
  console.log('inlined stray stylesheet link')
}
html = html.replace(/<style>([\s\S]*?)<\/style>/g, (_, css) => {
  const { code } = transform({ filename: 'critical.css', code: Buffer.from(css), minify: true })
  return `<style>${code.toString()}</style>`
})

// 2. Inline entry JS.
const scriptRe = /<script type="module" crossorigin src="\.\/(assets\/(?:main|index)-[^"]+\.js)"><\/script>/
const script = html.match(scriptRe)
// Capsule rule (2026-12-12): the entry module stays a separate
// low-priority request so the HTML first flight stays minimal; module
// scripts are deferred anyway and never block first paint.
if (script && process.env.INLINE_ENTRY) {
  const jsPath = join(dist, script[1])
  let js = readFileSync(jsPath, 'utf8')
  // Inline the shared preload helper too: its separate request would
  // otherwise compete with the LCP portrait on the critical path.
  // (The file stays in dist for the lazy glass chunk.)
  const sharedRe = /import\{(\w+) as (\w+)\}from"\.\/(shared-[^"]+\.js)";?/
  const shared = js.match(sharedRe)
  if (shared) {
    const sharedJs = readFileSync(join(dist, 'assets', shared[3]), 'utf8')
      .replace(/export\{(\w+) as \w+\};?$/, 'return $1')
    js = js.replace(shared[0], `const ${shared[2]}=(()=>{${sharedJs}})();`)
    console.log(`inlined shared helper: ${sharedJs.length} B raw`)
  }
  // Dynamic imports were relative to assets/; from the document they
  // need the assets/ prefix. Static imports would too (none expected).
  js = js
    .replaceAll('import(`./', 'import(`./assets/')
    .replaceAll('"./', '"./assets/')
    .replaceAll('</script', '<\\/script')
  html = html.replace(script[0], `<script type="module">${js}</script>`)
  rmSync(jsPath)
  console.log(`inlined entry JS: ${js.length} B raw`)
} else if (script) {
  html = html.replace(script[0], script[0].replace('<script ', '<script fetchpriority="low" '))
  console.log('entry JS external, fetchpriority=low')
} else {
  console.log('WARNING: entry script tag not found')
}

// 3. HTML minify outside script/style segments.
html = html
  .split(/(<script[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>)/g)
  .map((seg) =>
    seg.startsWith('<script') || seg.startsWith('<style>')
      ? seg
      : seg.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').replace(/> </g, '><'),
  )
  .join('')
  .trim()
writeFileSync(htmlPath, html)
console.log(`index.html: ${html.length} B raw, ${gzipSync(html).length} B gzip`)

// 4. Service worker with content-versioned precache.
const collect = (dir, prefix = '') => {
  const out = []
  for (const name of readdirSync(dir).sort()) {
    if (name.startsWith('.')) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...collect(p, `${prefix}${name}/`))
    else out.push(`${prefix}${name}`)
  }
  return out
}
const precache = collect(dist).filter(
  (f) => f !== 'sw.js' && f !== 'img/og.jpg' && f !== 'img/icon-180.png' && !f.endsWith('.map'),
)
const version = createHash('sha256')
for (const f of precache) version.update(f).update(readFileSync(join(dist, f)))
const cacheName = `shiseioko-${version.digest('hex').slice(0, 12)}`
const sw = `// Generated at build time by scripts/inline-css.mjs. Do not edit.
const CACHE = ${JSON.stringify(cacheName)}
const PRECACHE = ${JSON.stringify(['./', ...precache])}
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  if (request.mode === 'navigate') {
    // Stale-while-revalidate per page (homepage + notes/*): instant paint
    // from cache, fresh copy next time. Directory URLs map to index.html.
    const path = new URL(request.url).pathname.replace(/^\\//, '')
    const key = './' + (path === '' || path.endsWith('/') ? path + 'index.html' : path)
    e.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(key)
        const network = fetch(request)
          .then((res) => { if (res.ok) cache.put(key, res.clone()); return res })
          .catch(() => cached)
        return cached ?? network
      }),
    )
    return
  }
  // Hashed assets + versioned cache name: cache-first is safe.
  e.respondWith(
    caches.match(request).then((cached) =>
      cached ??
      fetch(request).then((res) => {
        if (res.ok) {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(request, copy))
        }
        return res
      }),
    ),
  )
})
`
writeFileSync(join(dist, 'sw.js'), sw)
console.log(`sw.js: cache ${cacheName}, precache ${precache.length + 1} entries`)

// 5. Sizes.
const kb = (n) => `${(n / 1024).toFixed(1)} KB`
console.log('\n--- dist sizes (raw / gzip) ---')
for (const f of collect(dist)) {
  const buf = readFileSync(join(dist, f))
  console.log(`${f.padEnd(36)} ${kb(buf.length).padStart(9)} / ${kb(gzipSync(buf, { level: 9 }).length).padStart(9)}`)
}
