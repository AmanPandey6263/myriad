// network first, saved copy when offline
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'privacy.html', 'manifest.json', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open('myriad').then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) {
      const copy = res.clone();
      caches.open('myriad').then(c => c.put(e.request, copy));
    }
    return res;
  }).catch(() => caches.match(e.request)));
});
