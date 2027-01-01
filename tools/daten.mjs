// Erzeugt js/daten.js (Land->Währung, Zeitzone->Land, Startkurse).
// Aufruf: node tools/daten.mjs <Pfad zu node_modules>
import {createRequire} from 'node:module'; import {readFileSync,writeFileSync} from 'node:fs'; import {resolve} from 'node:path'; import {pathToFileURL} from 'node:url';
const nm=resolve(process.argv[2]); const req=createRequire(nm+'/');
const ct=req(nm+'/countries-and-timezones');
const m=await import(pathToFileURL(nm+'/country-to-currency/index.js')); const land=m.default??m.countryToCurrency;
const k=JSON.parse(readFileSync(nm+'/@fawazahmed0/currency-api/v1/currencies/eur.json'));
const codes=[...new Set(Object.values(land))].sort(); const kurse={};
for(const c of codes){const v=k.eur[c.toLowerCase()]; if(!(v>0)) throw Error('Kein Kurs: '+c); kurse[c]=v;}
const zonen={}; for(const [z,t] of Object.entries(ct.getAllTimezones())) if(t.countries?.length) zonen[z]=t.countries[0];
// Bei diesen Zonen nennt die Quelle nicht verlässlich das gemeinte Land zuerst
Object.assign(zonen,{'Europe/Berlin':'DE','Europe/Zurich':'CH','Asia/Bangkok':'TH','Asia/Dubai':'AE','Asia/Singapore':'SG','Europe/Paris':'FR','Europe/Brussels':'BE','Asia/Tokyo':'JP','Asia/Kolkata':'IN','Asia/Calcutta':'IN','Europe/London':'GB','Europe/Rome':'IT','Europe/Prague':'CZ','Europe/Belgrade':'RS'});
for(const [z,l] of Object.entries({'Europe/Amsterdam':'NL','Europe/Copenhagen':'DK','Europe/Oslo':'NO','Europe/Stockholm':'SE','Europe/Luxembourg':'LU','Europe/Monaco':'MC','Europe/Zagreb':'HR','Europe/Ljubljana':'SI','Europe/Sarajevo':'BA','Europe/Skopje':'MK','Europe/Podgorica':'ME','Europe/Bratislava':'SK','Europe/Vaduz':'LI','Europe/San_Marino':'SM','Europe/Vatican':'VA','Atlantic/Reykjavik':'IS','Asia/Phnom_Penh':'KH','Asia/Vientiane':'LA','Asia/Kuala_Lumpur':'MY','Asia/Muscat':'OM','Asia/Bahrain':'BH','Asia/Kuwait':'KW','Europe/Dublin':'IE','Europe/Jersey':'JE','Europe/Guernsey':'GG','Europe/Isle_of_Man':'IM'})) zonen[z]=l;
// Alte Zonennamen: Chrome meldet z. B. Asia/Saigon statt Asia/Ho_Chi_Minh
for(const [z,t] of Object.entries(ct.getAllTimezones({deprecated:true}))) if(!zonen[z]&&zonen[t.aliasOf]) zonen[z]=zonen[t.aliasOf];
Object.assign(zonen,{'Asia/Saigon':'VN','Asia/Katmandu':'NP','Asia/Rangoon':'MM','America/Buenos_Aires':'AR'});
writeFileSync('js/daten.js',`// Erzeugt von tools/daten.mjs, nicht von Hand ändern\nexport const LAND_WAEHRUNG=${JSON.stringify(land)};\nexport const ZONE_LAND=${JSON.stringify(zonen)};\nexport const START_KURSE={datum:${JSON.stringify(k.date)},kurse:${JSON.stringify(kurse)}};\n`);
console.log(codes.length,'Währungen',Object.keys(zonen).length,'Zonen');
