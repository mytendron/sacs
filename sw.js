/* Service worker : permet l'installation sur l'écran d'accueil et l'ouverture de l'app sans réseau.
   La page est toujours rechargée depuis le serveur quand le réseau est là (mises à jour immédiates).
   Les échanges avec Google (données) ne sont jamais mis en cache. */
var CACHE = 'sacs-2.5.5';
var FICHIERS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './theme-mytendron.css', './logo/logo-mytendron.svg', './logo/logo-mytendron-dark.svg', './logo/icon-mytendron.svg', './apple-touch-icon.png', './html5-qrcode.min.js', './qrcode-generator.js', './montserrat-400.woff2', './montserrat-600.woff2', './montserrat-700.woff2'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.startsWith('sacs-') && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || /script\.google(usercontent)?\.com$/.test(url.hostname)) return;
  var racine = new URL('./', self.registration.scope);
  if (req.mode === 'navigate' && url.origin === racine.origin && (url.pathname === racine.pathname || url.pathname === racine.pathname + 'index.html')) {
    e.respondWith(fetch(req).then(function (r) {
      if (r.ok) {
        var copie = r.clone();
        e.waitUntil(caches.open(CACHE).then(function (c) { return c.put('./index.html', copie); }).catch(function () {}));
      }
      return r;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  // Icônes, bibliothèques de scan et d'Excel : cache d'abord, puis réseau.
  e.respondWith(caches.open(CACHE).then(function (c) { return c.match(req); }).then(function (hit) {
    return hit || fetch(req).then(function (r) {
      if (r.ok || r.type === 'opaque') { var copie = r.clone(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(req, copie); }).catch(function () {})); }
      return r;
    });
  }));
});
