// Zwei Geräte gegen den echten Abgleich-Server. Aufruf: NODE_PATH=$(npm root -g) node tests/zweigeraete.mjs
import {createRequire} from 'node:module';import http from 'node:http';import {readFile} from 'node:fs/promises';import {mkdtempSync} from 'node:fs';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';
import {baueServer} from '../sync/server.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const typ={html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2',png:'image/png'};
const srv=http.createServer(async(q,r)=>{try{let p=new URL(q.url,'http://x').pathname;if(p==='/')p='/index.html';const d=await readFile('.'+p);r.setHeader('content-type',typ[p.split('.').pop()]||'text/plain');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(0);
const url=`http://localhost:${srv.address().port}`, code='nur-fuer-diesen-test-'+Date.now();
const nas=baueServer({token:code,dataDir:mkdtempSync(path.join(os.tmpdir(),'rk-')),origin:url,log(){}}).listen(0), ziel=`http://localhost:${nas.address().port}`;
const b=await chromium.launch(); let bremse=0;
async function geraet(){
  const c=await b.newContext({serviceWorkers:'block',locale:'de-DE',timezoneId:'Europe/Berlin',bypassCSP:true});await c.route(u=>u.hostname!=='localhost',r=>r.abort());
  await c.route(ziel+'/**',async r=>{const a=await r.fetch();await new Promise(x=>setTimeout(x,bremse));await r.fulfill({response:a})});
  const p=await c.newPage();p.setDefaultTimeout(6000);await p.goto(url);await p.evaluate(s=>localStorage['rk-sync']=JSON.stringify(s),{url:ziel,code});await p.reload();await p.waitForTimeout(300);return p}
const anzahl=p=>p.evaluate(()=>JSON.parse(localStorage['rk-kaeufe']||'[]').length);
const kauf=async(p,t)=>{await p.evaluate(()=>location.hash='umrechnen');await p.locator('.tasten button',{hasText:new RegExp(`^${t}$`)}).click();await p.getByRole('button',{name:'Kauf speichern'}).click()};
const oeffne=async p=>{await p.reload();await p.waitForTimeout(400+bremse)};
const A=await geraet(),B=await geraet();
await kauf(A,'5');await A.waitForTimeout(1700);await oeffne(B);assert.equal(await anzahl(B),1,'Kauf ohne Kategorie kommt nicht an');
// Speichern, Rückgängig und Ändern, während ein langsamer Abgleich läuft
bremse=1200;await B.reload();await B.waitForTimeout(200);await kauf(B,'7');await B.waitForTimeout(1500);assert.equal(await anzahl(B),2,'Kauf während des Abgleichs verloren');
await B.getByRole('button',{name:'Rückgängig'}).click();assert.equal(await anzahl(B),1,'Rückgängig nach dem Abgleich wirkungslos');
await B.reload();await B.evaluate(()=>location.hash='reisen');await B.locator('.reisen a').first().click();await B.locator('.kauf').first().click();await B.getByLabel('Notiz').fill('Tee');await B.waitForTimeout(1500);await B.getByRole('button',{name:'Änderung speichern'}).click();await B.waitForTimeout(300);
assert.equal(await B.evaluate(()=>JSON.parse(localStorage['rk-kaeufe'])[0].notiz),'Tee','Änderung während des Abgleichs verloren');
bremse=0;await oeffne(B);await oeffne(A);assert.equal(await A.evaluate(()=>JSON.parse(localStorage['rk-kaeufe'])[0].notiz),'Tee');
// Offline gespeichert: geht von selbst raus, sobald wieder Internet da ist
await A.context().setOffline(true);await kauf(A,'9');await A.waitForTimeout(1500);await A.context().setOffline(false);await A.waitForTimeout(600);await oeffne(B);assert.equal(await anzahl(B),2,'Offline-Kauf kommt nicht nach');
await A.getByRole('button',{name:'Rückgängig'}).click();await A.waitForTimeout(1700);await oeffne(B);assert.equal(await anzahl(B),1,'Rückgängig kommt nicht an');
// Ein Name, der gerade getippt wird, bleibt beim Abgleich stehen
await B.evaluate(()=>location.hash='reisen');await B.locator('.reisen a').first().click();await B.getByLabel('Name der Reise').fill('Halb get');
await kauf(A,'3');await A.waitForTimeout(1700);await B.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await B.waitForTimeout(600);
assert.equal(await anzahl(B),2);assert.equal(await B.getByLabel('Name der Reise').inputValue(),'Halb get','Abgleich überschreibt getippten Namen');
await B.getByLabel('Name der Reise').fill('Tokio');await B.getByLabel('Name der Reise').blur();await B.waitForTimeout(1700);await oeffne(A);assert.ok(await A.evaluate(()=>localStorage['rk-namen'].includes('Tokio')),'Reisename kommt nicht an');
// Löschen kommt auf dem anderen Gerät an
await A.evaluate(()=>location.hash='reisen');await A.locator('.reisen a').first().click();await A.locator('.kauf').first().click();await A.getByRole('button',{name:'Kauf löschen'}).click();await A.waitForTimeout(1700);await oeffne(B);assert.equal(await anzahl(B),1,'Löschung kommt nicht an');
await b.close();srv.close();nas.close();console.log('Zwei Geräte: alles in Ordnung');process.exit(0);
