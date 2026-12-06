// Service worker mínimo: permite instalar la app. No guarda nada en caché,
// así cada actualización llega al toque y nunca toca los datos de ella.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// La página y sus scripts se piden siempre comprobando que no haya una versión nueva
// (GitHub Pages deja usar la copia guardada del navegador hasta 10 minutos).
// Sin internet, usa lo que el navegador tenga; las imágenes no pasan por acá.
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode !== 'navigate' && !/\.(js|webmanifest)$/.test(u.pathname)) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).catch(() => fetch(r)));
});
