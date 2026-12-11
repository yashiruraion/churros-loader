const CACHE = 'churros-shell-v3';
const INIT = 'https://cpohqbrwjixaiyhwjkiq.supabase.co/functions/v1/init';
self.addEventListener('install', e => e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(['./','./index.html','./manifest.json']);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const names = await caches.keys();
  await Promise.all(names.filter(name => /^churros-shell-v\d+$/.test(name) && Number(name.slice('churros-shell-v'.length)) < Number(CACHE.slice('churros-shell-v'.length))).map(name => caches.delete(name)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.mode !== 'navigate' && e.request.url !== INIT) return;
  const cached=caches.open(CACHE).then(cache=>cache.match(e.request.mode==='navigate'?'./index.html':e.request));
  if(e.request.mode==='navigate'){
    e.respondWith(cached.then(response=>response||fetch(e.request)));
    return;
  }
  const fresh=fetch(e.request).then(async response=>{
    if(response.ok||response.type==='opaque'){
      try{await (await caches.open(CACHE)).put(e.request,response.clone());}catch{}
    }
    return response;
  });
  e.respondWith(cached.then(response=>response||fresh).catch(()=>Response.error()));
  e.waitUntil(fresh.then(()=>{},()=>{}));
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
