// オフライン用。アプリのファイルだけを端末に保存する（利用者のデータにはさわらない）
// index.html を更新したら、下の番号を1つ上げると確実に入れかわる
const CACHE = "kessai-app-10";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;   // 自分のファイル以外は扱わない
  if (url.pathname.endsWith("/catalog.json")) {                                // 台帳は毎回オンラインを優先。だめなら前回分
    return e.respondWith(caches.open(CACHE).then(c =>
      fetch(e.request).then(r => { if (r.ok) c.put("catalog.json", r.clone()); return r; }).catch(() => c.match("catalog.json").then(h => h || Response.error()))));
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;          // まず保存ずみを即表示。裏で新しい版を取りにいき、次に開いたとき反映
  }));
});
