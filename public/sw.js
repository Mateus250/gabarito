// Guarda o app no aparelho para abrir sem internet.
// A versão e a lista de arquivos são preenchidas no build (vite.config.ts).
const CACHE = 'gabarito-' + '__VERSAO__';
const ARQUIVOS = [/* __ARQUIVOS__ */];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('gabarito-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.mode === 'navigate') {
    // Página: tenta a versão nova na internet; sem conexão, abre a guardada.
    e.respondWith(fetch(request).catch(() => caches.match('./')));
    return;
  }
  e.respondWith(caches.match(request).then((r) => r ?? fetch(request)));
});
