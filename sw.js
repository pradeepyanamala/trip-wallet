// Keeps Trip Wallet opening with no signal. Google sync requests are never cached.
const CACHE='trip-wallet-v2',FILES=['./','index.html','app.bin','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('trip-wallet-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const key=e.request.mode==='navigate'?'./':e.request;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),old=await c.match(key);
    const net=fetch(e.request).then(r=>{if(r.ok)e.waitUntil(c.put(key,r.clone()));return r});
    if(!old)return net;
    // weak signal: wait 3 seconds for the newest copy, then open the saved one
    e.waitUntil(net.catch(()=>{}));
    return Promise.race([net.then(r=>r.ok?r:old).catch(()=>old),new Promise(r=>setTimeout(()=>r(old),3000))]);
  })());
});
