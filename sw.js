// 온라인에서 문서는 항상 다시 확인하고, 연결이 끊기면 마지막 게임을 연다.
const C='dongmul-v3';
const root=self.registration.scope;
const home=new URL('index.html',root).href;
const assets=['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
const urls=assets.map(name=>new URL(name,root).href);

self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const cache=await caches.open(C);
    const files=[home,...urls.map(u=>u+'?v=096')];
    await cache.addAll(files.map(u=>new Request(u,{cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    // 같은 도메인의 다른 게임 캐시는 보존한다.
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
  const page=url.href===root||url.href===home;
  const asset=urls.includes(url.href);
  if(!page&&!asset)return;
  const key=page?home:url.href+'?v=096';
  e.respondWith((async()=>{
    const cache=await caches.open(C);
    let res;
    try{res=await fetch(req,{cache:'no-cache'})}catch(err){
      const saved=await cache.match(key);
      if(saved)return saved;
      throw err;
    }
    if(res.ok&&res.status!==206){
      try{await cache.put(key,res.clone())}catch(_){}
    }
    return res;
  })());
});
