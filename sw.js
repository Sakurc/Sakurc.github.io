// Generated at build time by scripts/inline-css.mjs. Do not edit.
const CACHE = "shiseioko-1e43490bf6cc"
const PRECACHE = ["./","assets/glass-CA-YORlY.css","assets/glass-TOMOi9KG.js","assets/index-CScX6OR8.js","assets/runtime-DWyuu5vo.js","assets/shared-Do0izRBh.js","deferred.css","fonts/cormorant-Medium.woff2","fonts/cormorant-MediumItalic.woff2","fonts/shippori-Medium.woff2","img/avatar-184.avif","img/avatar-184.webp","img/avatar-224.avif","img/avatar-224.webp","img/avatar-336.avif","img/avatar-336.webp","img/portrait-320.avif","img/portrait-320.webp","img/portrait-480.avif","img/portrait-480.webp","img/portrait-562.avif","img/portrait-562.webp","index.html"]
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
    const path = new URL(request.url).pathname.replace(/^\//, '')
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
