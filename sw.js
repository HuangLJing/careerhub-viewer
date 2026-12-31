const version='xy-reader-2'
const url=part=>new URL(part,self.registration.scope).href
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(version)
 await c.addAll(['./','reader.js','manifest.webmanifest','192.png','512.png'].map(f=>new Request(url(f),{cache:'reload'})))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('xy-reader-')&&k!==version)await caches.delete(k)
 await self.clients.claim()
})())
self.onfetch=e=>{
 const u=e.request.url
 if(!u.startsWith(self.registration.scope)||u===url('data.bin')||u===url('cloud.bin'))return
 e.respondWith((async()=>{
 const c=await caches.open(version)
 return (await c.match(e.request.mode==='navigate'?url('./'):e.request))||fetch(e.request)
 })())
}
