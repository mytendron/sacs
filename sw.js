/* Service worker : permet l'installation sur l'écran d'accueil et l'ouverture de l'app sans réseau.
   La page est toujours rechargée depuis le serveur quand le réseau est là (mises à jour immédiates).
   Les échanges avec Google (données) ne sont jamais mis en cache. */
var CACHE = 'sacs-2.4.1';
var FICHIERS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './html5-qrcode.min.js', './montserrat-400.woff2', './montserrat-600.woff2', './montserrat-700.woff2', './qrcode-generator.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || /script\.google(usercontent)?\.com$/.test(url.hostname)) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('.html')) {
    e.respondWith(fetch(req).then(function (r) {
      var copie = r.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', copie); }); return r;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  // Icônes, bibliothèques de scan et d'Excel : cache d'abord, puis réseau.
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (r) {
      if (r.ok || r.type === 'opaque') { var copie = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copie); }); }
      return r;
    });
  }));
});
