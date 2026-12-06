import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { gzipSync } from 'node:zlib'
const dist = new URL('../dist/', import.meta.url).pathname
const MIME = {'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.avif':'image/avif','.jpg':'image/jpeg','.woff2':'font/woff2'}
const server = createServer(async (req,res)=>{ try{ let p=decodeURIComponent(new URL(req.url,'http://x').pathname); if(p==='/')p='/index.html'; const buf=await readFile(join(dist,p)); const t=MIME[extname(p)]??'application/octet-stream'; if(/text|javascript/.test(t)&&(req.headers['accept-encoding']??'').includes('gzip')){res.writeHead(200,{'content-type':t,'content-encoding':'gzip'});res.end(gzipSync(buf))}else{res.writeHead(200,{'content-type':t});res.end(buf)} }catch{res.writeHead(404);res.end()} })
await new Promise(r=>server.listen(0,r))
const url=`http://127.0.0.1:${server.address().port}/`
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--use-gl=swiftshader']})
const ctx=await browser.newContext({viewport:{width:1440,height:900}})
const page=await ctx.newPage()
const cdp=await ctx.newCDPSession(page)
await cdp.send('Network.enable')
await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:40,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8})
await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
await page.goto(url,{waitUntil:'load'})
await page.waitForTimeout(3000)
const out=await page.evaluate(()=>new Promise(res=>{const es=[];new PerformanceObserver(l=>{for(const e of l.getEntries())es.push({t:Math.round(e.startTime),size:e.size,el:e.element?e.element.tagName+'.'+e.element.className:'?',url:e.url||''})}).observe({type:'largest-contentful-paint',buffered:true});setTimeout(()=>res(es),200)}))
console.log(JSON.stringify(out,null,1))
await browser.close();server.close()
