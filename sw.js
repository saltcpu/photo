// 앱 파일만 다룬다. 다른 사이트로는 아무것도 보내거나 받지 않는다
const C="photo-34";
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(["./","style.css?v=34",...["render","align","store","export","date","heal","ui"].map(n=>`js/${n}.js?v=34`),"manifest.json","licenses.txt","icon-180.png","icon-512.png","cat.png"])))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("photo-")&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request;
  if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(a=>{if(a.ok){const k=a.clone();e.waitUntil(caches.open(C).then(c=>c.put(r,k)).catch(()=>{}))}return a}).catch(()=>caches.match(r).then(a=>a||Response.error())))});
