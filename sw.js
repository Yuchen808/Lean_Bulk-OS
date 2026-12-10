const C='lbos-v10';const F=['./','index.html','core.js','manifest.json','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  // 只管本站的 GET、不带 query 的文件。GitHub API（私有数据和 sha）、PUT、版本检查（?_=）一律不碰，不进缓存
  if(u.origin!==location.origin||e.request.method!=='GET'||u.search)return;
  // 网络优先，并绕过浏览器 HTTP 缓存（GitHub Pages 给 10 分钟缓存，手机重开还会拿到旧版）；离线时用缓存
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{})}return r}).catch(()=>caches.match(e.request)))});
