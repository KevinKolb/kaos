// Versioned, narrowly scoped cache for the KAOS globe only.
const CACHE='kaos-globe-2027-v7';
const ASSETS=['globe.html','globe.webmanifest','globe-icon.png','vendor/three-r128.min.js','globe-world-satellite.jpg','globe-usa-satellite.jpg'].map(x=>new URL(x,self.registration.scope).href);
const GLOBE=ASSETS[0];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(ASSETS.map(x=>new Request(x,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(x=>x.startsWith('kaos-globe-2027-')&&x!==CACHE).map(x=>caches.delete(x)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);url.search='';url.hash='';
  if(!ASSETS.includes(url.href))return; // don't touch other KAOS pages
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    // Update the live page whenever possible, but instantly use the stored
    // version if the connection is absent or too slow at the projection site.
    if(url.href===GLOBE){
      try{
        const response=await Promise.race([fetch(event.request),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Timed out')),3500))]);
        if(response.ok){await cache.put(GLOBE,response.clone());return response;}
      }catch(e){}
      return (await cache.match(GLOBE))||Response.error();
    }
    const saved=await cache.match(url.href);
    if(saved)return saved;
    const response=await fetch(event.request);
    if(response.ok)await cache.put(url.href,response.clone());
    return response;
  })());
});
