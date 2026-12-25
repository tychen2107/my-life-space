// Starsea-only static shell; never intercept linked Apps or external images.
const CACHE="starsea-shell-v1.3-nav";
const FILES=[
  "./",
  "index.html",
  "walk.js?v=star13-back",
  "walk.css?v=star13-back",
  "layout.mjs?v=10-guide",
  "stars.js?v=7",
  "terrain.mjs?v=6",
  "station-skins.mjs",
  "starsea.webmanifest?v=2",
  "starsea-icon-180.png?v=2",
  "starsea-icon-192.png?v=2",
  "starsea-icon-512.png?v=2",
  "starsea-icon-maskable.png?v=2",
  "blue-astronaut.webp",
  "critter-bird.webp",
  "critter-cat.webp",
  "critter-rabbit.webp",
  "guide-icon-billion-together.png",
  "guide-icon-chuliyouhave.png",
  "guide-icon-cloud-ledger.png",
  "guide-icon-daily-journal.png",
  "guide-icon-drink-cup.png",
  "guide-icon-eat-today.png",
  "guide-icon-gugu-stock.png",
  "guide-icon-healthy-life.png",
  "guide-icon-little-vault.png",
  "guide-icon-my-life-space.webp",
  "guide-icon-travel-ledger.png",
  "hillside-bay.webp",
  "pink-astronaut.webp",
  "skin-1.webp",
  "skin-2.webp",
  "skin-3.webp",
  "skin-4.webp",
  "skin-5.webp",
  "skin-6.webp",
  "sky-near.webp",
  "sky-nebula.webp",
  "sky-planets.webp",
  "station-1.webp",
  "station-10.webp",
  "station-11.webp",
  "station-2.webp",
  "station-3.webp",
  "station-4.webp",
  "station-5.webp",
  "station-6.webp",
  "station-7.webp",
  "station-8.webp",
  "station-9.webp",
  "station-empty.svg",
  "terraces.webp",
  "woodland-wash.webp"
];
const ROOT=new URL("./",self.registration.scope);
const URLS=new Set(FILES.map(file=>new URL(file,ROOT).href));
const INDEX=new URL("index.html",ROOT).href;
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(file=>new Request(new URL(file,ROOT),{cache:"reload"})))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const old=(await caches.keys()).filter(key=>key==="universe-v1.3.13"||(key.startsWith("starsea-shell-")&&key!==CACHE));
  await Promise.all(old.map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 const req=event.request;
 if(req.method!=="GET")return;
 const url=new URL(req.url);
 if(url.origin!==ROOT.origin||!url.pathname.startsWith(ROOT.pathname))return;
 const navigation=req.mode==="navigate"&&(url.pathname===ROOT.pathname||url.pathname===new URL(INDEX).pathname);
 if(!navigation&&!URLS.has(url.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(navigation){
   try{
    const res=await fetch(req);
    if(res.ok)await cache.put(INDEX,res.clone());
    return res;
   }catch{
    return (await cache.match(INDEX))??Response.error();
   }
  }
  return (await cache.match(req))??fetch(req);
 })());
});
