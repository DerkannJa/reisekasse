// Welcher Schein passt zum Betrag? Farbe und Motiv je Nennwert, angelehnt an die Scheine im Umlauf.
// Farben: je Währung nachgeschlagen (Wikipedia, 01/2027); KRW, THB, IDR, CZK, CAD nach Kenntnisstand.
// Motive sind freie Zeichnungen aus js/stich.js. Ohne Eintrag: Motiv nach Region, ohne Nennwert.
import {LAND_WAEHRUNG} from './daten.js';
import {farben,streu} from './muster.js';
// [Farbwinkel 1, Farbwinkel 2, Sättigung]
// Euro-Töne nach den Bildern der künftigen Serie (Entwurf H, ecb.europa.eu, gewählt am 14.12.2026)
const F={eisgrau:[232,118,.4],azur:[245,200,1.1],wiese:[140,122,1.15],sonne:[98,205,1.3],grau:[250,210,.22],rot:[22,350,1.15],blau:[252,215,1],orange:[52,25,1.2],gruen:[150,185,1],gelb:[92,70,1.35],braun:[62,35,.75],violett:[305,340,1],rosa:[350,310,1],tuerkis:[200,235,1],oliv:[112,85,.8],lavendel:[290,265,.7]};
const R=s=>s.trim().split('\n').map(z=>{const [w,...n]=z.trim().split(' ');return[w,n.map(x=>{const [wert,farbe,motiv,arg]=x.split(':');return{wert:+wert,farbe,motiv,arg:arg===undefined?undefined:isNaN(arg)?arg:+arg}})]});
export const NOTEN=Object.fromEntries(R(`
JPY 1000:blau:welle 5000:violett:glyzinie 10000:braun:bahnhof
EUR 5:eisgrau:mauerlaeufer 10:rot:eisvogel 20:azur:bienenfresser 50:orange:storch 100:wiese:saebelschnaebler 200:sonne:basstoelpel
USD 5:violett:tempelfront:attika 10:orange:tempelfront:giebel 20:gruen:tempelfront:fluegel 50:rosa:tempelfront:kuppel 100:tuerkis:tempelfront:turm
GBP 5:tuerkis:turm 10:orange:tempelfront:fluegel 20:violett:schiff 50:rot:strahlen
CHF 10:gelb:globus 20:rot:falter 50:gruen:berge 100:blau:wasser 200:braun:strahlen 1000:violett:sprache
CNY 1:gruen:pagode 5:violett:berge 10:blau:berge 20:orange:berge 50:tuerkis:berge 100:rot:tempelfront:giebel
KRW 1000:blau:berge 5000:orange:bluete 10000:gruen:globus 50000:gelb:bluete
THB 20:gruen:tempel 50:blau:tempel 100:rot:tempel 500:violett:tempel 1000:braun:tempel
VND 10000:gelb:palmen 20000:blau:pagode 50000:rosa:tempel 100000:gruen:tempel 200000:rot:schiff 500000:tuerkis:palmen
IDR 1000:oliv:bluete 2000:grau:berge 5000:braun:berge 10000:violett:palmen 20000:gruen:bluete 50000:blau:palmen 100000:rot:bluete
TRY 5:violett:atom 10:rot:strahlen 20:gruen:tempelfront:giebel 50:orange:bluete 100:blau:noten 200:rosa:moschee
SEK 20:violett:bluete 50:orange:leuchtturm 100:blau:schiff 200:gruen:berge 500:rot:bruecke 1000:braun:berge
NOK 50:gruen:leuchtturm 100:rot:schiff 200:blau:schiff 500:gelb:globus 1000:violett:wasser
DKK 50:violett:bruecke 100:orange:bruecke 200:gruen:bruecke 500:blau:bruecke
PLN 10:braun:tempelfront:giebel 20:rosa:tempelfront:kuppel 50:blau:turm 100:gruen:turm 200:gelb:tempelfront:fluegel 500:blau:tempelfront:fluegel
CZK 100:gruen:tempelfront:turm 200:orange:bluete 500:rosa:bluete 1000:violett:vogel 2000:oliv:noten 5000:lavendel:tempelfront:kuppel
CAD 5:blau:strahlen 10:violett:berge 20:gruen:berge 50:rot:schiff 100:braun:berge
AUD 5:violett:tempelfront:fluegel 10:blau:vogel 20:rot:vogel 50:gelb:vogel 100:gruen:vogel
NZD 5:orange:vogel 10:blau:vogel 20:gruen:vogel 50:violett:vogel 100:rot:vogel
MXN 20:blau:tempelfront:giebel 50:rosa:falter 100:rot:bluete 200:gruen:berge 500:braun:vogel
BRL 2:blau:schildkroete 5:violett:vogel 10:rot:vogel 20:gelb:bluete 50:braun:palmen 100:tuerkis:wasser 200:grau:savanne
INR 10:braun:bluete 20:oliv:bluete 50:tuerkis:vogel 100:lavendel:bluete 200:gelb:vogel 500:grau:bluete
TWD 100:rot:tempelfront:fluegel 200:gruen:tempelfront:turm 500:braun:berge 1000:blau:berge 2000:violett:wasser
HKD 20:blau:bluete 50:gruen:falter 100:rot:schiff 500:braun:berge 1000:gelb:schiff
SGD 2:violett:schiff 5:gruen:bluete 10:rot:schiff 50:blau:schildkroete 100:orange:schiff
MYR 1:blau:falter 5:gruen:vogel 10:rot:bluete 20:orange:schildkroete 50:tuerkis:palmen 100:violett:berge
PHP 20:orange:berge 50:rot:wasser 100:violett:berge 200:gruen:berge 500:gelb:vogel 1000:blau:schildkroete
ZAR 10:gruen:savanne 20:braun:savanne 50:violett:savanne 100:blau:savanne 200:orange:savanne
AED 5:braun:moschee 10:gruen:moschee 20:tuerkis:schiff 50:violett:moschee 100:rosa:schiff 500:blau:moschee 1000:oliv:moschee
EGP 1:braun:pyramiden 5:tuerkis:pyramiden 10:orange:pyramiden 20:gruen:pyramiden 50:rot:pyramiden 100:tuerkis:pyramiden 200:oliv:pyramiden`));
const REGION={moschee:'SA QA OM BH KW JO IQ DZ LY TN YE SY PS MA PK BD AF IR TM UZ AZ MR MV BN',savanne:'KE TZ UG RW BI ZM ZW MW MZ AO BW NA SZ LS ET SO SS SD ER DJ CD CG CM GA TD CF GQ NG GH SN CI ML BF NE TG BJ GW GN SL LR GM',palmen:'FJ WS TO VU SB PG PF NC WF KM SC MU MG ST CV BS BB JM HT DO CU TT AW CW SX BZ AG DM GD KN LC VC AI MS LK GY SR BM KY',berge:'NP BT KG TJ KZ MN GE AM CO PE BO CL AR EC VE PY UY GT HN NI CR PA LS IS MM',pagode:'KP MO',tempel:'KH LA MM',tempelfront:'RO RS HU MD UA BY RU AL MK BA LB IL GI JE GG IM',leuchtturm:'FO FK SH IS'};
const LAND={};for(const [w,l] of Object.entries({USD:'US',EUR:'DE',XAF:'CM',XOF:'SN',XPF:'PF',XCD:'AG',XCG:'CW',ILS:'IL',MAD:'MA',NOK:'NO',DKK:'DK',AUD:'AU',NZD:'NZ',GBP:'GB',CHF:'CH',ZAR:'ZA'}))LAND[w]=l;
const landVon=w=>LAND[w]??Object.keys(LAND_WAEHRUNG).find(l=>LAND_WAEHRUNG[l]===w&&w.startsWith(l))??Object.keys(LAND_WAEHRUNG).find(l=>LAND_WAEHRUNG[l]===w);

export function noteFuer(w,betrag){
  const n=NOTEN[w];
  if(n){const x=[...n].reverse().find(x=>x.wert<=betrag)??n[0];return{...x,w,ton:F[x.farbe]}}
  const l=landVon(w), motiv=Object.keys(REGION).find(m=>REGION[m].split(' ').includes(l))??'globus';
  return{w,wert:null,ton:farben(w),motiv,arg:motiv==='tempelfront'?['giebel','kuppel','turm'][streu(w)%3]:undefined};
}
// Aufschrift in der Landessprache, wie auf dem Schein
export function aufschrift(w){
  if(w==='EUR') return{text:'EURO ΕΥΡΩ ЕВРО',lang:'en'};
  try{const lang=new Intl.Locale('und-'+landVon(w)).maximize().language;return{text:new Intl.DisplayNames(lang,{type:'currency'}).of(w),lang}}catch{return{text:w,lang:'en'}}
}
