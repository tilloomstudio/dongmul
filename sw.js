// 새 버전을 먼저 받고, 오프라인일 때는 마지막으로 받은 게임을 연다.
const C='dongmul-v2';
const root=self.registration.scope;
const home=new URL('index.html',root).href;

self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const cache=await caches.open(C);
    await cache.addAll(['./index.html','./manifest.webmanifest','./icon-192.png']);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    // 같은 GitHub Pages 도메인에서 운영하는 다른 게임의 캐시는 보존한다.
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>/^dongmul-v\d+$/.test(k)&&k!==C).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||!req.url.startsWith(root))return;
  const url=new URL(req.url);
  url.search='';
  const key=url.href===root||url.href===home?home:req;
  e.respondWith((async()=>{
    let res;
    try{res=await fetch(req)}catch(err){
      const saved=await caches.open(C).then(c=>c.match(key));
      if(saved)return saved;
      throw err;
    }
    if(res.ok&&res.status!==206){
      try{await (await caches.open(C)).put(key,res.clone())}catch(_){}
    }
    return res;
  })());
});
