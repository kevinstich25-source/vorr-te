// Hält die App-Dateien und schon gesehene Produktfotos auf dem Gerät bereit.
const CACHE = 'vorrat-0.5.0-1046b2ca24';
const PHOTOS = 'vorrat-fotos';
const MAX_PHOTOS = 400;
// Groß und nur zum Freistellen nötig: erst beim ersten Foto laden, dann behalten.
const TOOLS = 'vorrat-freistellen';
const TOOL_FILES = ["./assets/ort-wasm-simd-threaded-DcHrbrbl.wasm","./assets/u2netp-DLqaPuCM.onnx"];
const FILES = ["./assets/barlow-condensed-latin-600-normal-BFJEwTuo.woff","./assets/barlow-condensed-latin-600-normal-DepVgxBB.woff2","./assets/barlow-condensed-latin-700-normal-Dmwat-ge.woff","./assets/barlow-condensed-latin-700-normal-v1xN8_Wq.woff2","./assets/barlow-latin-400-normal-fsAxiSwU.woff","./assets/barlow-latin-400-normal-qiz4-Cze.woff2","./assets/barlow-latin-500-normal-BPAOfeC8.woff2","./assets/barlow-latin-500-normal-C1h8hMer.woff","./assets/barlow-latin-600-normal-CNwfPWQD.woff","./assets/barlow-latin-600-normal-DILqtrty.woff2","./assets/fallback-DMd-ITSS.js","./assets/index-Brhlp1IB.css","./assets/index-CZQyJoN1.js","./assets/preload-helper-BaqTQVoV.js","./assets/schibsted-grotesk-latin-ext-wght-normal-hsMS0n0O.woff2","./assets/schibsted-grotesk-latin-wght-normal-Bb8VGrTG.woff2","./assets/worker-UyeRSc3p.js","./assets/zxing_reader-BfrfrggN.js","./assets/zxing_reader-xXr49bmf.wasm","./icon-192.png","./icon-512.png","./","./lizenzen.txt","./manifest.webmanifest"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Nur eigene alte Stände löschen: unter derselben Adresse liegen auch andere Apps.
    for (const k of await caches.keys()) if (k.startsWith('vorrat-') && k !== CACHE && k !== PHOTOS && k !== TOOLS) await caches.delete(k);
    const tools = await caches.open(TOOLS);
    const keep = TOOL_FILES.map((f) => new URL(f, self.registration.scope).href);
    for (const r of await tools.keys()) if (!keep.includes(r.url)) await tools.delete(r);
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => { if (e.data === 'uebernehmen') self.skipWaiting(); });

async function tool(request) {
  const cache = await caches.open(TOOLS);
  const hit = await cache.match(request.url);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) await cache.put(request.url, res.clone());
  return res;
}
async function photo(request) {
  const cache = await caches.open(PHOTOS);
  const hit = await cache.match(request.url);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok || res.type === 'opaque') {
    await cache.put(request.url, res.clone());
    const keys = await cache.keys();
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX_PHOTOS))) await cache.delete(k);
  }
  return res;
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === self.location.origin) {
    if (!url.href.startsWith(self.registration.scope)) return;
    if (TOOL_FILES.some((f) => new URL(f, self.registration.scope).href === url.href)) { e.respondWith(tool(e.request)); return; }
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = e.request.mode === 'navigate' ? await cache.match('./') : await cache.match(e.request, { ignoreSearch: true });
      return hit ?? fetch(e.request);
    })());
  } else if (e.request.destination === 'image' && url.hostname.startsWith('images.open')) {
    e.respondWith(photo(e.request));
  }
});
