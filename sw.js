// Usa a internet quando há; sem rede, usa a cópia guardada
const CACHE = 'financas-v3';
const FICHEIROS = ['./', 'index.html', 'estilos.css', 'app.js', 'dados.js', 'carteira.js',
  'copia.js', 'sheets.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e =>
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHEIROS)).then(() => self.skipWaiting())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(resposta => {
    if (resposta.ok) {
      const copia = resposta.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia)));
    }
    return resposta;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
