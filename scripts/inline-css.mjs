// Post-build: inline the compiled CSS into index.html so first paint needs
// zero stylesheet requests, then report real transfer sizes (gzip).
import { readFileSync, writeFileSync, readdirSync, statSync, rmSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

const dist = new URL('../dist/', import.meta.url).pathname
const htmlPath = join(dist, 'index.html')
let html = readFileSync(htmlPath, 'utf8')

const linkRe = /<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/
const m = html.match(linkRe)
if (m) {
  const cssPath = join(dist, m[1].replace(/^\.\//, ''))
  const css = readFileSync(cssPath, 'utf8')
  html = html.replace(m[0], `<style>${css}</style>`)
  rmSync(cssPath)
  console.log(`inlined CSS: ${css.length} B raw, ${gzipSync(css).length} B gzip`)
} else {
  console.log('no stylesheet link found (already inlined?)')
}
writeFileSync(htmlPath, html)

const kb = (n) => `${(n / 1024).toFixed(1)} KB`
console.log('\n--- dist sizes (raw / gzip) ---')
const walk = (dir, prefix = '') => {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, `${prefix}${name}/`)
    else {
      const buf = readFileSync(p)
      console.log(`${prefix}${name.padEnd(34)} ${kb(buf.length).padStart(9)} / ${kb(gzipSync(buf).length).padStart(9)}`)
    }
  }
}
walk(dist)
