// Share cover (og:image 1200x630) + apple-touch-icon, rendered from HTML
// so the typography is exact. Design judgment after VaneAILab's cover
// catalog (versatile-cover-designer): #35 雨中纪实 (rain portrait, washi
// whitespace, vertical text), #1 雪山留白 (vermilion vertical serif),
// #8 东方式极简 / #98 纸鹤光影 (rice paper, fine type, one ruled edge).
import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync } from 'node:fs'
const b64 = (p, mime) => `data:${mime};base64,${readFileSync(p).toString('base64')}`

const root = new URL('../', import.meta.url).pathname
const pub = `${root}public/`
mkdirSync(`${root}screenshots`, { recursive: true })

const ogHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'Shippori';src:url('${b64(`${pub}fonts/shippori-Medium.woff2`, 'font/woff2')}') format('woff2');font-weight:500}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;position:relative;color:#2b2620;
 font-family:'Shippori','Hiragino Mincho ProN','Songti SC',serif;
 background:
  radial-gradient(700px 460px at 8% 96%,rgba(233,183,196,.38),transparent 64%),
  radial-gradient(560px 420px at 96% 2%,rgba(199,62,44,.08),transparent 60%),
  linear-gradient(180deg,#f8f3ea,#f0e7d4)}
.cover-frame{position:absolute;inset:18px;border:1px solid rgba(43,38,32,.22)}
.eyebrow{position:absolute;left:84px;top:78px;display:flex;align-items:center;gap:14px;
 font-family:ui-monospace,Menlo,monospace;font-size:15px;letter-spacing:.42em;color:#756a5c}
.eyebrow::before{content:'';width:9px;height:9px;border-radius:50%;background:#c73e2c}
.eyebrow::after{content:'';width:64px;height:1px;background:rgba(43,38,32,.25)}
.name{position:absolute;left:80px;top:128px;font-size:168px;font-weight:500;line-height:1.04;letter-spacing:.05em}
.tagline{position:absolute;left:86px;top:352px;display:flex;align-items:center;gap:18px;
 font-size:34px;font-weight:500;letter-spacing:.22em}
.tagline::before{content:'';width:38px;height:2px;background:#c73e2c}
.handle{position:absolute;left:86px;top:430px;font-family:ui-monospace,Menlo,monospace;
 font-size:19px;letter-spacing:.18em;color:#756a5c}
.foot{position:absolute;left:84px;width:540px;bottom:56px;display:flex;justify-content:space-between;
 padding-top:20px;border-top:1px solid rgba(43,38,32,.2);
 font-family:ui-monospace,Menlo,monospace;font-size:15px;letter-spacing:.22em;color:#756a5c}
.foot b{font-family:'Shippori',serif;font-weight:500;font-size:19px;letter-spacing:.3em;color:#2b2620}
.vertical{position:absolute;right:52px;top:50%;transform:translateY(-50%);writing-mode:vertical-rl;
 font-size:21px;font-weight:500;letter-spacing:.55em;color:#756a5c}
.vertical::after{content:'';display:block;width:1px;height:64px;margin:20px auto 0;
 background:linear-gradient(180deg,#c73e2c,transparent)}
.figure{position:absolute;right:124px;top:58px;width:330px}
.frame{position:relative;padding:14px;background:#fbf8f1;border:1px solid rgba(43,38,32,.22);
 box-shadow:0 30px 60px -30px rgba(43,38,32,.4)}
.frame::after{content:'';position:absolute;inset:0;z-index:-1;border:1px solid rgba(43,38,32,.22);
 transform:translate(14px,14px)}
.frame img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover}
.seal{position:absolute;right:30px;bottom:30px;width:54px;height:54px;border-radius:8px;
 display:grid;place-items:center;background:#c73e2c;color:#f8f3ea;font-size:29px;font-weight:500;
 transform:rotate(-3deg);box-shadow:inset 0 0 0 1px rgba(248,243,234,.35)}
.avatar{position:absolute;left:-42px;bottom:36px;width:118px;height:118px;border-radius:50%;
 object-fit:cover;border:5px solid #f6f1e7;outline:1px solid rgba(43,38,32,.22)}
</style></head><body>
<div class="cover-frame"></div>
<p class="eyebrow">SHISEIOKO</p>
<h1 class="name">桜非存</h1>
<p class="tagline">进入混沌时代</p>
<p class="handle">@ShiseiOko</p>
<figure class="figure"><div class="frame">
<img src="${b64(`${pub}img/portrait-562.webp`, 'image/webp')}">
<span class="seal">桜</span></div>
<img class="avatar" src="${b64(`${pub}img/avatar-336.webp`, 'image/webp')}"></figure>
<div class="vertical">進入混沌時代</div>
<footer class="foot"><b>一期一会</b><span>SAKURC.GITHUB.IO</span></footer>
</body></html>`

const iconHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'Shippori';src:url('${b64(`${pub}fonts/shippori-Medium.woff2`, 'font/woff2')}') format('woff2');font-weight:500}
*{margin:0}body{width:180px;height:180px;display:grid;place-items:center;background:#c73e2c;
 color:#f8f3ea;font-family:'Shippori',serif;font-weight:500;font-size:104px}
</style></head><body>桜</body></html>`

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-gl=swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(ogHtml, { waitUntil: 'load' })
await page.waitForTimeout(600)
await page.screenshot({ path: `${pub}img/og.jpg`, type: 'jpeg', quality: 86 })
await page.screenshot({ path: `${root}screenshots/og-cover.png` })
const icon = await browser.newPage({ viewport: { width: 180, height: 180 } })
await icon.setContent(iconHtml, { waitUntil: 'load' })
await icon.waitForTimeout(300)
await icon.screenshot({ path: `${pub}img/icon-180.png` })
await browser.close()
console.log('og.jpg + icon-180.png done')
