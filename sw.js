const cacheName = 'ambience-shell-v3';
const shell = ['./','index.html','noisli.html','analytics.html','scorecard.html','manifest.json','icon-192.svg','calendar.js','sync.js','playback.js'];
self.addEventListener('install', e => e.waitUntil(
    caches.open(cacheName).then(cache => cache.addAll(shell)).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil((async () => {
    for (const key of await caches.keys()) {
        if (key === 'calm-v1' || (key.startsWith('ambience-shell-') && key !== cacheName)) await caches.delete(key);
    }
    await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
    const req = e.request;
    if (req.method !== 'GET' || !shell.some(path => new URL(path,self.registration.scope).href === req.url)) return;
    e.respondWith(fetch(req).catch(() => caches.match(req)));
});
