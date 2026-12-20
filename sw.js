const CACHE='churros-shell-v10';
const SHELL=new URL('index.html',self.registration.scope).href;
const MANIFEST=new URL('manifest.json',self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([new Request(SHELL,{cache:'reload'}),MANIFEST]);
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if(name.startsWith('churros-shell-')&&name!==CACHE)await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const navigation=e.request.mode==='navigate';
  if(!navigation&&e.request.url!==MANIFEST)return;
  const url=navigation?SHELL:MANIFEST;
  const cache=caches.open(CACHE).catch(()=>null);
  const cached=cache.then(c=>c?.match(url)).catch(()=>undefined);
  const fresh=fetch(url,{cache:'no-store'}).then(async response=>{
    if(response.ok){
      const previous=await cached;
      if(!previous||await previous.clone().text()!==await response.clone().text()){
        try{await (await cache)?.put(url,response.clone());}catch{}
      }
    }
    return response;
  });
  e.respondWith(cached.then(response=>response||fresh).catch(()=>Response.error()));
  e.waitUntil(fresh.then(()=>{},()=>{}));
});
