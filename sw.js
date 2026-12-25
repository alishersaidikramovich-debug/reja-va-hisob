// Dasturni internetsiz ochish uchun: avval saqlangan nusxa, fonda yangilanadi.
const PRE='reja-va-hisob-',C=PRE+'1',FILES=['./','local.js','manifest.webmanifest','font.woff2','font-ext.woff2','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(PRE)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 const key=e.request.mode==='navigate'?self.registration.scope:e.request;
 const net=caches.open(C).then(c=>fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)return c.put(key,r.clone()).then(()=>r);return r}));
 e.waitUntil(net.catch(()=>{}));e.respondWith(caches.open(C).then(c=>c.match(key)).then(h=>h||net));
});
