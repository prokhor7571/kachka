// VERSION и FILES обновляет tools/stamp.mjs: запускай его перед каждой публикацией
const VERSION = '7bb3d1939d';
const FILES = ["./","manifest.webmanifest","css/app.css","js/anatomy.js","js/app.js","js/chart.js","js/cloud.js","js/demo-view.js","js/demos.js","js/editor.js","js/exercises.js","js/format.js","js/friends.js","js/logic.js","js/rest.js","js/share.js","js/store.js","js/sync.js","js/ui.js","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png"];
const CACHE = `kachka-${VERSION}`;

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('kachka-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', (ev) => { if (ev.data === 'activate') self.skipWaiting(); });
self.addEventListener('fetch', (ev) => {
  if (ev.request.method !== 'GET' || !ev.request.url.startsWith(self.registration.scope)) return;
  const key = ev.request.mode === 'navigate' ? './' : ev.request;
  ev.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true })).then((hit) => hit || fetch(ev.request)));
});
