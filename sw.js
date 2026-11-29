/* Stride service worker: app shell offline, map tiles cached as you view them */
const V='stride-v3',MAP='stride-map',MAX=6000;
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
const LIBS=['https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js','https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL).then(()=>Promise.all(LIBS.map(u=>fetch(u).then(r=>r.ok&&c.put(u,r)).catch(()=>{}))))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==MAP).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
let puts=0;
async function trim(c){const ks=await c.keys();if(ks.length>MAX)for(const k of ks.slice(0,ks.length-MAX))await c.delete(k)}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin){
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})
      .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'))));return;
  }
  const lib=u.hostname==='unpkg.com',map=/(^|\.)openfreemap\.org$/.test(u.hostname)||/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!lib&&!map)return;
  e.respondWith((async()=>{
    const c=await caches.open(lib?V:MAP),hit=await c.match(r);
    const net=fetch(r).then(res=>{if(res.ok){c.put(r,res.clone());if(map&&++puts%200===0)trim(c)}return res}).catch(()=>hit||Response.error());
    return hit||net;
  })());
});
