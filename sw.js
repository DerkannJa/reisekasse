// VERSION setzt tools/version.mjs aus dem Inhalt aller Dateien. Neue Version = App aktualisiert sich selbst.
const VERSION='d7e2f08a45';
const DATEIEN=['./','manifest.webmanifest','stil.css','js/app.js','js/kern.js','js/daten.js','js/karte.js','js/abgleich.js','js/design.js','js/muster.js','js/stich.js','js/stecher.js','js/noten.js','vendor/leaflet.js','vendor/leaflet.css','vendor/opening_hours.js','fonts/overpass-latin-wght-normal.woff2','fonts/overpass-latin-ext-wght-normal.woff2','fonts/anybody-latin-wdth-normal.woff2','icons/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open('app-'+VERSION).then(c=>c.addAll(DATEIEN.map(d=>new Request(d,{cache:'no-cache'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('app-')&&x!=='app-'+VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin) return;
  e.respondWith(caches.open('app-'+VERSION).then(async c=>await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})||fetch(e.request)));
});
