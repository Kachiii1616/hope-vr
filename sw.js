// HOPE しごとタウン の Service Worker（ホーム画面に 置いた アプリを オフラインでも 起動できるように する）
// 中身を かえて 配りなおす ときは VERSION を 1 つ 上げる（古い キャッシュを 消すため）
const VERSION = 'v1';
const CACHE = 'hope-town-' + VERSION;
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const OMAMORI = ['p04-2', 'p05-2', 'p07-1', 'p07-2', 'p08-1', 'p09-1', 'p10-1', 'p11-1', 'p11-2', 'p12-2', 'p13-2', 'p14-2', 'p17-2', 'p18-1', 'p19-1', 'p19-2', 'p20-1', 'p21-2', 'p22-1', 'p22-2'].map((f) => 'omamori/' + f + '.jpg');
const PRECACHE = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', THREE].concat(OMAMORI);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('hope-town-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// ネットが ある ときは 新しい ものを とり、キャッシュも 入れかえる。ない ときは キャッシュ
function networkFirst(req, key) {
  return fetch(req).then((res) => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key || req, copy)); }
    return res;
  }).catch(() => caches.match(key || req).then((hit) => hit || Promise.reject(new Error('offline'))));
}
// かわらない もの（版の 決まった ライブラリ・フォント・写真）は キャッシュを 先に
function cacheFirst(req) {
  return caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return; // スプレッドシートへの 保存（POST）は そのまま
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    // ページ本体は いつも 新しい 版を 先に（Pages に 出した 変更が すぐ とどくように）
    if (req.mode === 'navigate') { e.respondWith(networkFirst(req, './')); return; }
    e.respondWith(cacheFirst(req));
    return;
  }
  if (url.href === THREE || url.hostname === 'fonts.gstatic.com') { e.respondWith(cacheFirst(req)); return; }
  if (url.hostname === 'fonts.googleapis.com') { e.respondWith(networkFirst(req)); return; }
  // GAS（script.google.com）など ほかは さわらない
});
