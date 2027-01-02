// Oberflächentest mit nachgestellten Diensten. Aufruf: NODE_PATH=$(npm root -g) node tests/oberflaeche.mjs [Bildordner]
import {createRequire} from 'node:module';import http from 'node:http';import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');const bilder=process.argv[2];
const typ={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/manifest+json',woff2:'font/woff2',png:'image/png'};
const srv=http.createServer(async(q,r)=>{try{let p=new URL(q.url,'http://x').pathname;if(p==='/')p='/index.html';const d=await readFile('.'+p);r.setHeader('content-type',typ[p.split('.').pop()]||'text/plain');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(0);
const url=`http://localhost:${srv.address().port}/`;const b=await chromium.launch();
const {START_KURSE}=await import('../js/daten.js');const fehler=[];
const E=(id,lat,lon,tags)=>({type:'node',id,lat,lon,tags});
const osm={elements:[E(1,35.6601,139.7005,{name:'菜食キッチン','name:en':'Saishoku Kitchen','diet:vegan':'only',opening_hours:'24/7',website:'https://example.com',cuisine:'japanese'}),E(2,35.6622,139.703,{name:'麺屋みどり','name:en':'Menya Midori','diet:vegan':'yes',cuisine:'ramen',opening_hours:'Mo-Su 11:00-22:00'}),E(3,35.658,139.698,{name:'Curry House Asha',cuisine:'indian'}),E(4,35.664,139.699,{name:'<img src=x onerror=alert(1)>','diet:vegan':'limited'})]};
let ablehnen=0;
async function neu(o={}){const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'de-DE',timezoneId:'Asia/Tokyo',geolocation:{latitude:35.6595,longitude:139.7005},permissions:['geolocation'],serviceWorkers:'block',...o});
  await c.route(u=>u.hostname!=='localhost',r=>{const u=r.request().url();
    if(u.includes('currency-api')){const t=u.match(/@(\d{4}-\d\d-\d\d)/)?.[1];return r.fulfill({json:{date:t||new Date().toISOString().slice(0,10),eur:Object.fromEntries(Object.entries({...START_KURSE.kurse,JPY:t?100:160}).map(([k,v])=>[k.toLowerCase(),v]))},headers:{'access-control-allow-origin':'*'}})}
    if(u.includes('/interpreter')&&ablehnen-->0)return r.fulfill({status:504,headers:{'access-control-allow-origin':'*'}});if(u.includes('/interpreter'))return r.fulfill({json:osm,headers:{'access-control-allow-origin':'*'}});
    if(u.includes('nominatim'))return r.fulfill({json:[{lat:'13.75',lon:'100.5',name:'Bangkok',address:{country_code:'th'}}],headers:{'access-control-allow-origin':'*'}});
    return r.abort()});
  const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>fehler.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|status of 504/.test(m.text()))fehler.push(m.text())});p.on('dialog',d=>{fehler.push('Dialog');d.dismiss()});await p.goto(url);return p}
const bild=(p,n)=>bilder&&p.screenshot({path:`${bilder}/${n}.png`});
const tip=async(p,s)=>{for(const t of s)await p.locator('.tasten button',{hasText:new RegExp(`^${t}$`)}).click()};
const p=await neu();
assert.equal(await p.locator('.halt b').first().textContent(),'JPY');await p.waitForTimeout(300);
await tip(p,'1600');assert.match(await p.locator('.halt output').nth(1).textContent(),/^10,00/);
await p.getByRole('button',{name:'Essen',exact:true}).click();await bild(p,'1-umrechnen');assert.ok(await p.evaluate(()=>{const e=document.querySelector('.halt.von'),o=e.querySelector('output');const r=document.createRange();r.selectNodeContents(o);const b=r.getBoundingClientRect();return b.right<=innerWidth-12&&b.width>innerWidth*.45&&document.body.scrollLeft===0}),'Betrag füllt die Zeile nicht');
await p.getByRole('button',{name:'Kauf speichern'}).click();assert.match(await p.locator('#meldung').textContent(),/gespeichert in „Japan“/);
await p.getByRole('button',{name:'Rückgängig'}).click();assert.equal(await p.evaluate(()=>JSON.parse(localStorage['rk-kaeufe']).length),0);
await p.getByRole('button',{name:'Kauf speichern'}).click();
// Bestand aus mehreren Reisen
await p.evaluate(()=>{const T=86400000,t=n=>{const d=new Date(Date.now()-n*T);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};const k=JSON.parse(localStorage['rk-kaeufe']);let i=0;const a=(n,b,w,e,l,c,z)=>k.push({id:'t'+i++,zeit:i,tag:t(n),betrag:b,waehrung:w,eigen:e,eigenCode:'EUR',land:l,kategorie:c,notiz:z});a(1,13200,'JPY',82.5,'JP','Unterkunft','Ryokan');a(1,420,'JPY',2.63,'JP','Transport',null);a(2,2980,'JPY',18.63,'JP','Essen','Ramen in Shibuya');a(3,5400,'JPY',33.75,'JP','Erlebnis','Spielhalle');a(90,48,'CHF',51,'CH','Essen',null);a(200,62.4,'EUR',62.4,'ES','Essen','Tapas');a(201,9,'EUR',9,'ES','Transport',null);a(240,31,'EUR',31,'DE','Einkauf',null);localStorage['rk-kaeufe']=JSON.stringify(k)});
await p.reload();await p.getByRole('link',{name:'Reisen'}).click();await p.locator('.reisen li').first().waitFor();assert.equal(await p.locator('.reisen li').count(),4);await bild(p,'2-reisen');
await p.locator('.reisen a').first().click();await p.locator('.kauf').first().waitFor();await bild(p,'3-reise');
await p.getByLabel('Name der Reise').fill('Tokio');await p.getByLabel('Name der Reise').blur();
// Tastatur: nach dem Speichern steht der Fokus wieder auf demselben Kauf, auch wenn die Liste neu gebaut wurde
const fokus=s=>s.evaluate(()=>document.activeElement.textContent.trim());assert.equal(await p.locator('#reise h1').count(),1);
await p.locator('.kauf',{hasText:'Ramen'}).focus();await p.keyboard.press('Enter');await p.getByLabel('Notiz').fill('Ramen und Tee');await p.getByRole('button',{name:'Änderung speichern'}).focus();await p.keyboard.press('Enter');await p.waitForTimeout(300);assert.match(await fokus(p),/Ramen und Tee/);
// Datum zurückversetzen: wandert in neue Reise, Tageskurs (100) wird nachgeladen
await p.locator('.kauf',{hasText:'Spielhalle'}).click();await bild(p,'4-bearbeiten');
await p.getByRole('textbox',{name:'Betrag'}).fill('');assert.ok(await p.getByRole('button',{name:'Änderung speichern'}).isDisabled(),'leerer Betrag speicherbar');await p.getByRole('textbox',{name:'Betrag'}).fill('5400');await p.getByLabel('Datum').fill('2026-02-02');await p.getByRole('button',{name:'Änderung speichern'}).click();await p.waitForTimeout(500);
assert.equal(await p.evaluate(()=>JSON.parse(localStorage['rk-kaeufe']).find(k=>k.notiz==='Spielhalle').eigen),54);
await p.getByRole('link',{name:'Zurück zu den Reisen'}).click();await p.locator('.reisen li').first().waitFor();assert.equal(await p.locator('.reisen li').count(),5);assert.match(await p.locator('.reisen b').first().textContent(),/Tokio/);
// Essen
await p.getByRole('link',{name:'Vegan essen'}).click();await p.locator('button.ort').first().waitFor();await p.waitForTimeout(900);
assert.equal(await p.locator('.ort').count(),4);assert.match(await p.locator('.ort').first().textContent(),/Saishoku.*Rein vegan.*Geöffnet/);await bild(p,'5-essen');
await p.getByRole('button',{name:'Rein vegan',exact:true}).focus();await p.keyboard.press('Enter');assert.equal(await fokus(p),'Rein vegan');assert.equal(await p.locator('.ort').count(),1);await p.getByRole('button',{name:'Alle',exact:true}).click();
await p.locator('.ort').first().focus();await p.keyboard.press('Enter');await bild(p,'6-ort');await p.getByRole('button',{name:'Merken',exact:true}).focus();await p.keyboard.press('Enter');assert.equal(await fokus(p),'Nicht mehr merken');await p.keyboard.press('Escape');await p.waitForTimeout(200);assert.match(await fokus(p),/Saishoku/);await p.locator('.ort').first().click();await p.getByRole('button',{name:'Vegan-Karte zeigen'}).click();assert.match(await p.locator('.vorzeigen').first().textContent(),/ヴィーガン/);await bild(p,'7-karte');
await p.goBack();assert.equal(await p.locator('dialog[open]').count(),0);assert.match(p.url(),/essen/);
await p.getByLabel('Ort suchen').fill('Bangkok');await p.getByRole('button',{name:'Suchen'}).click();await p.getByText('Vegan-Karte auf Thailändisch zeigen').waitFor();
await p.getByRole('button',{name:'Gemerkt'}).click();assert.match(await p.locator('.ort').first().textContent(),/Saishoku/);
await p.locator('.ort').first().click();await p.getByRole('button',{name:'Kauf hier erfassen'}).click();await p.getByText('Kauf bei Saishoku Kitchen speichern').waitFor();
// Währungswahl
await p.locator('.halt button').first().click();await p.getByLabel('Land oder Währung suchen').fill('türkei');await p.locator('.wahl button').first().click();assert.equal(await p.locator('.halt b').first().textContent(),'TRY');
await p.getByRole('link',{name:'Reisen'}).click();await p.getByRole('button',{name:'Einstellungen'}).click();await bild(p,'8-einstellungen');await p.getByLabel('Eigene Währung').selectOption('CHF');await p.getByRole('button',{name:'Schließen'}).click();
await p.getByRole('link',{name:'Reisen'}).click();await p.locator('.reisen li').first().waitFor();assert.match(await p.locator('.reisen .betrag').first().textContent(),/CHF/);
// Klein, dunkel; nichts ragt seitlich heraus
const q=await neu({viewport:{width:360,height:640},colorScheme:'dark'});await tip(q,'98765');for(const t of ['4321','000'])await tip(q,t==='000'?['000']:t);assert.ok(await q.evaluate(()=>[...document.querySelectorAll('.halt output')].every(o=>{const r=document.createRange();r.selectNodeContents(o);return r.getBoundingClientRect().right<=innerWidth-8})),'langer Betrag ragt heraus');for(const s of ['umrechnen','reisen','essen']){await q.evaluate(s=>location.hash=s,s);await q.waitForTimeout(700);assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.seite:not([hidden])')].every(x=>x.scrollWidth<=x.clientWidth)),s+' zu breit');await bild(q,'klein-'+s)}
// Design: Auswahl schlägt das Handy, bleibt nach dem Neuladen und lässt sich zurückstellen
{const hell=()=>q.evaluate(()=>{const c=document.createElement('canvas').getContext('2d');c.fillStyle=getComputedStyle(document.body).backgroundColor;c.fillRect(0,0,1,1);return c.getImageData(0,0,1,1).data[1]>128});
const waehle=async n=>{await q.evaluate(()=>location.hash='reisen');await q.getByRole('button',{name:'Einstellungen'}).click();await q.getByLabel('Design').selectOption(n);await q.waitForTimeout(350);await bild(q,'design-'+n);await q.getByRole('button',{name:'Schließen'}).click();await q.waitForTimeout(200)};
assert.equal(await hell(),false);await waehle('hell');assert.equal(await hell(),true);await q.reload();assert.equal(await hell(),true);await q.waitForTimeout(700);await bild(q,'hell-reisen');await waehle('auto');assert.equal(await hell(),false);await q.emulateMedia({colorScheme:'light'});await q.waitForTimeout(350);assert.equal(await hell(),true);await waehle('dunkel');assert.equal(await hell(),false)}
// Alle drei Server lehnen einmal ab: die App versucht es von selbst noch einmal
ablehnen=3;const a=await neu();await a.evaluate(()=>location.hash='essen');await a.getByText('sind ausgelastet').waitFor();assert.equal(await a.locator('.geist').count(),5);await a.locator('button.ort').first().waitFor({timeout:9000});assert.equal(await a.locator('.geist').count(),0);
// Offline-Start über den Service Worker
const c=await b.newContext({serviceWorkers:'allow',locale:'de-DE',timezoneId:'Europe/Berlin'});const o=await c.newPage();await o.goto(url);await o.evaluate(()=>navigator.serviceWorker.ready);await o.waitForTimeout(800);srv.closeAllConnections();await c.setOffline(true);await o.reload();assert.equal(await o.getByRole('button',{name:'Kauf speichern'}).count(),1);assert.match(await o.locator('.halt output').nth(1).textContent(),/€/);
await b.close();srv.close();assert.deepEqual(fehler,[]);console.log('Oberfläche: alles in Ordnung');
