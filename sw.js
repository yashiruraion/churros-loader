const CACHE='churros-shell-v4';
const SHELL=new URL('index.html',self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([new Request(SHELL,{cache:'reload'}),'./manifest.json']);
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name=>name.startsWith('churros-shell-')&&name!==CACHE)
    .map(name=>caches.delete(name)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||e.request.mode!=='navigate')return;
  const cache=caches.open(CACHE);
  const cached=cache.then(c=>c.match(SHELL));
  const fresh=fetch(SHELL,{cache:'no-store'}).then(async response=>{
    if(response.ok){
      const previous=await cached;
      if(!previous||await previous.text()!==await response.clone().text()){
        await (await cache).put(SHELL,response.clone());
      }
    }
    return response;
  });
  e.respondWith(cached.then(response=>response?response.clone():fresh).catch(()=>Response.error()));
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
