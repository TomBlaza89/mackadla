// Uloží celou appku do zařízení, aby běžela i bez internetu. Po každé úpravě appky zvyš číslo verze.
const V = 'mackadla-4';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/machines.js', 'js/texts.js', 'js/cams.js', 'js/OrbitControls.js', 'js/RoomEnvironment.js', 'js/three.module.min.js', 'js/three.core.min.js',
  'models/maturovka.bin', 'models/kopalovka.bin', 'icons/logo.jpg', 'icons/maturovka.jpg', 'icons/kopalovka.jpg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mackadla-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r && !r.redirected ? r : fetch(e.request)));
});
