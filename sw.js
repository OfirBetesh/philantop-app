// רשת קודם, ואם אין קליטה - העותק האחרון. לא נוגעים בבקשות לשרת הנתונים.
const C='philantop-3';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','style.css','app.js','config.js','img/hello.webp','img/calm.webp'])))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const key=e.request.mode==='navigate'?'./':e.request; // לא שומרים קישורים אישיים
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(key,x))}return r}).catch(()=>caches.match(key)));
});
