const CACHE = 'churros-shell-v3';
const INIT = 'https://cpohqbrwjixaiyhwjkiq.supabase.co/functions/v1/init';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./','./index.html','./manifest.json']))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const names = await caches.keys();
  await Promise.all(names.filter(name => /^churros-shell-v\d+$/.test(name) && Number(name.slice('churros-shell-v'.length)) < Number(CACHE.slice('churros-shell-v'.length))).map(name => caches.delete(name)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.mode !== 'navigate' && e.request.url !== INIT) return;
  let cacheWrite = Promise.resolve();
  const responsePromise = (async () => {
    const cache = await caches.open(CACHE);
    if(e.request.mode === 'navigate') {
      const shell = await cache.match('./index.html');
      if(shell) return shell;
    }
    try {
      const response = await fetch(e.request);
      if (response.ok || response.type === 'opaque') cacheWrite = cache.put(e.request,response.clone()).catch(()=>{});
      return response;
    } catch {
      return (await cache.match(e.request)) || (e.request.mode === 'navigate' && await cache.match('./')) || Response.error();
    }
  })();
  e.respondWith(responsePromise);
  e.waitUntil(responsePromise.then(()=>cacheWrite));
});
self.addEventListener('push', e => {
  let data = {};
  try { data = e.data?.json() || {}; } catch {}
  e.waitUntil(self.registration.showNotification(data.title || 'CHURROS',{body:data.body || ''}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow(self.registration.scope));
});
