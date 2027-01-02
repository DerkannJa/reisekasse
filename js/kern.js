// Reine Logik ohne Oberfläche, getestet in tests/kern.test.mjs
import {LAND_WAEHRUNG,ZONE_LAND} from './daten.js';
export const TAG=86400000;
export const CODES=[...new Set(Object.values(LAND_WAEHRUNG))].sort();

export function landAusZone(zone){return ZONE_LAND[zone]??null}
export function umrechnen(betrag,von,nach,kurse){
  if(!(kurse[von]>0)||!(kurse[nach]>0)) return null;
  return von===nach?betrag:betrag/kurse[von]*kurse[nach];
}
const formate={}; // Formatierer sind teuer im Anlegen, deshalb je Währung nur einer
export function stellen(code){try{return new Intl.NumberFormat('de',{style:'currency',currency:code}).resolvedOptions().maximumFractionDigits}catch{return 2}}
export function geld(n,code){
  const d=stellen(code), klein=n!==0&&Math.abs(n)<0.5*10**-d;
  return (formate[code+!!klein]??=new Intl.NumberFormat('de-DE',{style:'currency',currency:code,...(klein?{maximumSignificantDigits:2}:{})})).format(n);
}
export function kursText(n){return new Intl.NumberFormat('de-DE',{maximumSignificantDigits:n>=1000?6:5}).format(n)}
export function tippe(s,t){
  if(t==='weg') return s.slice(0,-1);
  if(t==='leer') return '';
  if(t===',') return s.includes(',')?s:(s||'0')+',';
  const [g,n]=s.split(',');
  if(n!==undefined) return n.length+t.length>3?s:s+t;
  if(g===''||g==='0') return /^0+$/.test(t)?'0':t;
  return g.length+t.length>12?s:s+t;
}
export function zahl(s){
  s=String(s).trim().replace(/\s/g,'');
  if(s.includes(',')) s=s.replace(/\./g,'').replace(',','.');
  else if(/^\d{1,3}(\.\d{3})+$/.test(s)) s=s.replace(/\./g,'');
  const n=Number(s); return s!==''&&Number.isFinite(n)?n:NaN;
}
export function tagKey(d){d=new Date(d);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
const tagNr=k=>{const [y,m,d]=k.split('-').map(Number);return Date.UTC(y,m-1,d)/TAG};

/* Ordnet jeden Kauf einer Reise zu. Fremdwährung: gleiche Währung und höchstens
   `luecke` Tage Abstand. Eigene Währung: Ausland ebenso je Land, daheim je Monat.
   Vorhandene Reise-Kennungen bleiben erhalten, damit Namen nicht verloren gehen. */
export function gruppieren(kaeufe,{eigene,heimat,luecke=14}){
  const toepfe=new Map();
  for(const k of kaeufe){
    const tag=k.tag;
    let key=k.waehrung, daheim=false;
    if(k.waehrung===eigene){ daheim=!k.land||k.land===heimat; key+=daheim?'|'+tag.slice(0,7):'|'+k.land; }
    if(!toepfe.has(key)) toepfe.set(key,{daheim,liste:[]});
    toepfe.get(key).liste.push(k);
  }
  const gruppen=[];
  for(const {daheim,liste} of toepfe.values()){
    liste.sort((a,b)=>a.tag.localeCompare(b.tag)||a.zeit-b.zeit);
    let g=null,letzter=0;
    for(const k of liste){
      const n=tagNr(k.tag);
      if(!g||(!daheim&&n-letzter>luecke)){g={daheim,kaeufe:[]};gruppen.push(g)}
      g.kaeufe.push(k);letzter=n;
    }
  }
  const vergeben=new Set();
  gruppen.sort((a,b)=>b.kaeufe.length-a.kaeufe.length);
  for(const g of gruppen){
    const z={};for(const k of g.kaeufe) if(k.reise) z[k.reise]=(z[k.reise]||0)+1;
    const id=Object.keys(z).sort((a,b)=>z[b]-z[a]).find(i=>!vergeben.has(i));
    g.id=id??'r-'+g.kaeufe[0].id; vergeben.add(g.id);
    for(const k of g.kaeufe) k.reise=g.id;
    g.waehrung=g.kaeufe[0].waehrung; g.von=g.kaeufe[0].tag; g.bis=g.kaeufe.at(-1).tag;
    g.summe=g.kaeufe.reduce((s,k)=>s+k.betrag,0); g.summeEigen=g.kaeufe.reduce((s,k)=>s+k.eigen,0);
    g.tage=tagNr(g.bis)-tagNr(g.von)+1;
    const l={};for(const k of g.kaeufe) if(k.land&&LAND_WAEHRUNG[k.land]===g.waehrung) l[k.land]=(l[k.land]||0)+1;
    g.land=Object.keys(l).sort((a,b)=>l[b]-l[a])[0]??einzigesLand(g.waehrung);
  }
  return gruppen.sort((a,b)=>b.bis.localeCompare(a.bis)||b.von.localeCompare(a.von));
}
export function einzigesLand(w){const l=Object.keys(LAND_WAEHRUNG).filter(c=>LAND_WAEHRUNG[c]===w);return l.length===1?l[0]:null}
const ln=new Intl.DisplayNames('de',{type:'region'}), wn=new Intl.DisplayNames('de',{type:'currency'});
export const landName=c=>ln.of(c); export const waehrungName=c=>wn.of(c);
export function reiseName(g){return g.daheim?'Zuhause':g.land?landName(g.land):waehrungName(g.waehrung)}

// Suche: Code, Währungs- und Ländername ohne Akzente
const glatt=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const index=CODES.map(c=>{const l=Object.keys(LAND_WAEHRUNG).filter(x=>LAND_WAEHRUNG[x]===c).map(landName);return{code:c,name:waehrungName(c),laender:l,text:glatt([c,waehrungName(c),...l].join(' '))}});
export function sucheWaehrung(q){const t=glatt(q.trim());return index.filter(i=>!t||i.text.includes(t)).sort((a,b)=>t?(glatt(b.code)===t)-(glatt(a.code)===t):0)}

export function csv(kaeufe,namen){
  const q=s=>{s=String(s??'');if(/^[=+\-@\t\r]/.test(s)&&isNaN(Number(s.replace(',','.'))))s="'"+s;return /[";\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
  const z=n=>String(Math.round(n*1e4)/1e4).replace('.',',');
  return '\ufeff'+[['Datum','Reise','Betrag','Währung','Umgerechnet','Eigene Währung','Kategorie','Notiz'],...kaeufe.map(k=>[k.tag,namen(k.reise),z(k.betrag),k.waehrung,z(k.eigen),k.eigenCode,k.kategorie||'',k.notiz||''])].map(r=>r.map(q).join(';')).join('\r\n');
}

/* ---------- Veganes Essen ---------- */
export function abstand(a,b){const r=x=>x*Math.PI/180,h=Math.sin(r(b.lat-a.lat)/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(r(b.lon-a.lon)/2)**2;return 12742000*Math.asin(Math.min(1,Math.sqrt(h)))}
const FRAGEN={indian:'indische Küche',falafel:'Falafel',ethiopian:'äthiopische Küche',lebanese:'libanesische Küche',buddhist:'buddhistische Küche',shojin_ryori:'buddhistische Tempelküche',vegetarian:'vegetarische Küche'};
export function overpassAbfrage({lat,lon},radius){
  const r=`(around:${Math.round(radius)},${lat.toFixed(5)},${lon.toFixed(5)})`, a='["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream|bar|pub)$"]';
  return `[out:json][timeout:25];nwr${a}${r}->.a;(nwr.a["diet:vegan"~"^(yes|only|limited)$"];nwr.a["diet:vegetarian"~"^(yes|only)$"];nwr.a["cuisine"~"vegan|${Object.keys(FRAGEN).join('|')}"];nwr["shop"]["diet:vegan"="only"]${r};);out center 1000;`;
}
export function stufe(t){
  const v=t['diet:vegan'], kueche=(t.cuisine||'').split(';').map(s=>s.trim());
  if(v==='only'||(v!=='no'&&v!=='limited'&&v!=='yes'&&kueche.includes('vegan'))) return{s:'rein',text:'Rein vegan'};
  if(v==='yes') return{s:'optionen',text:'Vegane Optionen'};
  if(v==='limited') return{s:'optionen',text:'Wenige vegane Optionen'};
  if(v==='no') return null;
  if(t['diet:vegetarian']==='only') return{s:'fragen',text:'Vegetarisch, vegan erfragen'};
  if(t['diet:vegetarian']==='yes') return{s:'fragen',text:'Vegetarische Gerichte, vegan erfragen'};
  const k=Object.keys(FRAGEN).find(x=>kueche.some(y=>y.includes(x)));
  return k?{s:'fragen',text:`Ohne Angabe, aber ${FRAGEN[k]}`}:null;
}
export function sichereUrl(u){if(!u) return null;u=u.split(';')[0].trim();if(!/^[a-z][a-z0-9+.-]*:/i.test(u))u='https://'+u;try{const x=new URL(u);return /^https?:$/.test(x.protocol)?x.href:null}catch{return null}}
export function lesbarerName(t){
  const n=t.name||t['name:en']||'Ohne Namen', lat=s=>s&&/\p{Script=Latin}/u.test(s)&&!/(?!\p{Script=Latin})\p{L}/u.test(s);
  const alt=[t['name:de'],t['name:en'],t['name:ja-Latn'],t['name:ja_rm'],t['name:ko-Latn'],t['name:zh-Latn-pinyin'],t['int_name']].find(x=>lat(x)&&x!==n);
  return lat(n)||!alt?{haupt:n,neben:null}:{haupt:alt,neben:n};
}
const KUECHE={japanese:'japanisch',chinese:'chinesisch',korean:'koreanisch',thai:'thailändisch',vietnamese:'vietnamesisch',indian:'indisch',italian:'italienisch',french:'französisch',german:'deutsch',mexican:'mexikanisch',greek:'griechisch',turkish:'türkisch',asian:'asiatisch',american:'amerikanisch',lebanese:'libanesisch',ethiopian:'äthiopisch',spanish:'spanisch',regional:'regional',international:'international',coffee_shop:'Café',cake:'Kuchen',bakery:'Bäckerei',burger:'Burger',sandwich:'Sandwiches',noodle:'Nudeln',ramen:'Ramen',curry:'Curry',vegetarian:'vegetarisch',vegan:'vegan',breakfast:'Frühstück',ice_cream:'Eis',shojin_ryori:'buddhistische Tempelküche',buddhist:'buddhistisch',middle_eastern:'orientalisch',salad:'Salate',local:'regional'};
export const kueche=k=>KUECHE[k]??k.replace(/_/g,' ');
export function orte(json,mitte){
  const da=new Set(),r=[];
  for(const e of json.elements||[]){
    const t=e.tags||{},lat=e.lat??e.center?.lat,lon=e.lon??e.center?.lon,s=stufe(t);
    if(lat==null||lon==null||!s||Object.keys(t).some(x=>x.startsWith('disused:'))) continue;
    const key=(t.name||e.id)+'|'+lat.toFixed(3)+lon.toFixed(3); if(da.has(key)) continue; da.add(key);
    const n=lesbarerName(t);
    r.push({id:e.type[0]+e.id,lat,lon,...n,stufe:s.s,stufeText:s.text,kueche:(t.cuisine||'').split(';').map(x=>x.trim()).filter(Boolean),zeiten:t.opening_hours||null,web:sichereUrl(t.website||t['contact:website']),tel:(t.phone||t['contact:phone']||'').split(';')[0].trim()||null,land:t['addr:country']||null,abstand:abstand(mitte,{lat,lon})});
  }
  return r.sort((a,b)=>a.abstand-b.abstand);
}
