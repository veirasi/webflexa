// Recebe os avisos com o app fechado. Não guarda nem intercepta nenhum arquivo do site.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const iphone = /iPhone|iPad|iPod/.test(self.navigator.userAgent) || (/Macintosh/.test(self.navigator.userAgent) && /Safari/.test(self.navigator.userAgent) && !/Chrome/.test(self.navigator.userAgent));
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json().data || {}; } catch (_) { /* aviso sem conteúdo */ }
  e.waitUntil((async () => {
    const abas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // Com o app na frente, o sino já mostra. A Apple exige mostrar sempre.
    if (!iphone && abas.some((c) => c.visibilityState === 'visible' && c.focused)) return;
    await self.registration.showNotification(d.titulo || 'Flech', {
      body: d.corpo || '', icon: 'img/app-192.png', badge: 'img/aviso-badge.png', lang: 'pt-BR',
      tag: d.tag || undefined, renotify: Boolean(d.tag), vibrate: [120, 60, 120], data: { url: d.url || './' }
    });
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './', self.registration.scope);
  if (url.origin !== self.location.origin) return;
  e.waitUntil((async () => {
    const cliente = url.hash.startsWith('#/cliente');
    const abas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const aba = abas.find((c) => { const u = new URL(c.url); return !u.hash.includes('/admin') && /^#\/(cliente|rastreio)/.test(u.hash) === cliente; });
    if (!aba) return self.clients.openWindow(url.href);
    aba.postMessage({ fxAviso: url.search });
    return aba.focus();
  })());
});
