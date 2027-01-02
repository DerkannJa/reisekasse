import * as K from './kern.js';
import {START_KURSE,LAND_WAEHRUNG} from './daten.js';
import {SPRACHEN,spracheFuer} from './karte.js';
import {zeichne,fuelle,vergissMasse,BLATT} from './muster.js';
import {stich} from './stich.js';
import {noteFuer,aufschrift} from './noten.js';
import {erfasse,zusammenfuehren,lebend,paket,KAUF_FELDER,NAME_FELDER} from './abgleich.js';

/* ---------- Helfer und Speicher ---------- */
const $=s=>document.querySelector(s);
function h(tag,attrs={},...kinder){
  const e=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)){
    if(v==null||v===false) continue;
    if(k.startsWith('on')) e.addEventListener(k.slice(2),v);
    else if(k==='ton'){e.style.setProperty('--h1',v[0]);e.style.setProperty('--h2',v[1]);e.style.setProperty('--c',v[2]??1)}
    else if(k==='value') e.value=v;
    else e.setAttribute(k,v===true?'':v);
  }
  e.append(...kinder.flat().filter(x=>x!=null&&x!==false)); return e;
}
const svg=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','zeichen');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',d);s.append(p);return s};
const lies=(k,d)=>{try{return JSON.parse(localStorage.getItem('rk-'+k))??d}catch{return d}};
const schreib=(k,v)=>{try{localStorage.setItem('rk-'+k,JSON.stringify(v));return true}catch{return false}};
const extern=(text,href,cls='')=>h('a',{class:'knopf '+cls,href,target:'_blank',rel:'noopener'},text);
const zone=()=>K.landAusZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
// Reisen zeigen den größten Schein, den man mit der Summe füllt
const noteVon=g=>noteFuer(g.waehrung,g.summe);
/* Ein Schein: Rosette als Untergrund, gestochenes Motiv, Nennwert und Aufschrift. Der Stich entsteht
   im Hintergrund, damit Tippen und Blättern nicht stocken. */
function bedrucke(platte,n,opt){
  const s=h('div',{class:'stich'}), a=aufschrift(n.w), da=platte.dataset.w===n.w&&platte.firstElementChild;
  platte.dataset.w=n.w;
  platte.replaceChildren(da||zeichne(n.w,opt),s,h('span',{class:'nennwert'},n.wert?n.wert.toLocaleString('de-DE'):''),h('span',{class:'aufschrift',lang:a.lang},a.text));
  platte.setAttribute('aria-hidden','true');
  stich(n.motiv,n.arg).then(u=>{s.style.setProperty('--stich',u);requestAnimationFrame(()=>s.classList.add('da'))}).catch(()=>{});
  return platte;
}
function faerbe(t){const r=document.documentElement.style;r.setProperty('--h1',t[0]);r.setProperty('--h2',t[1]);r.setProperty('--c',t[2]??1)}
// Wird eine Liste neu gebaut, bleibt der Tastaturfokus auf demselben Eintrag (data-k), sonst auf der Seite
function fokusAuf(key){const e=key&&document.querySelector(`[data-k="${CSS.escape(key)}"]`);(e||$('#'+seite))?.focus({preventScroll:true})}
function erhalteFokus(wurzel,bau){const a=document.activeElement,drin=a!==wurzel&&wurzel.contains(a),key=a?.dataset?.k;bau();if(drin&&!wurzel.contains(document.activeElement))fokusAuf(key)}
const ARTEN=['Essen','Transport','Unterkunft','Einkauf','Erlebnis','Sonstiges'];

let opt={eigene:'EUR',heimat:'DE',luecke:14,von:'JPY',nach:'EUR',zuletztLand:null,...lies('einstellungen',{})};
let kaeufe=lies('kaeufe',[]), namen=lies('namen',{}), merk=lies('merkliste',{});
let kurse=lies('kurse',null); if(!kurse?.kurse||kurse.datum<START_KURSE.datum) kurse={...START_KURSE,geholt:0};
let eingabe=lies('eingabe',''), art=null, notiz=null;
let abgleich=lies('abgleich',{kaeufe:{},namen:{}}), syncLaeuft=false;
const optSichern=()=>schreib('einstellungen',opt);
function kaeufeSichern(){
  K.gruppieren(kaeufe,opt);
  if(!schreib('kaeufe',kaeufe)) melde('Speicher voll. Sichere deine Daten in den Einstellungen.');
  abgleichSichern();planeAbgleich();
}
// Merkt sich, was sich geändert hat, damit der Abgleich später nur Neues schickt und Löschungen mitnimmt
function abgleichSichern(){
  const jetzt=Date.now();
  erfasse(abgleich.kaeufe,kaeufe,jetzt,KAUF_FELDER);
  erfasse(abgleich.namen,Object.entries(namen).map(([id,v])=>({id,v})),jetzt,NAME_FELDER);
  schreib('abgleich',abgleich);
}
function melde(text,knopf,fn){
  const m=$('#meldung'); clearTimeout(melde.t);
  m.replaceChildren(h('div',{},h('span',{},text),knopf&&h('button',{onclick:()=>{m.replaceChildren();fn()}},knopf)));
  // Nicht wegnehmen, solange jemand den Knopf ansteuert
  const weg=()=>{if(m.matches(':hover')||m.contains(document.activeElement))melde.t=setTimeout(weg,2000);else m.replaceChildren()};
  melde.t=setTimeout(weg,knopf?8000:4500);
}
async function hole(url,init={},ms=15000){
  const r=await fetch(url,{...init,signal:AbortSignal.timeout(ms)}); if(!r.ok) throw Error(r.status); return r.json();
}
const tagText=(k,o={day:'numeric',month:'long'})=>new Date(k+'T12:00').toLocaleDateString('de-DE',o);

/* ---------- Kurse ---------- */
async function ladeKurse(tag){
  const v=tag??'latest', quellen=[
    async()=>hole(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${v}/v1/currencies/eur.min.json`),
    async()=>hole(`https://${v}.currency-api.pages.dev/v1/currencies/eur.min.json`)];
  if(!tag) quellen.push(async()=>{const j=await hole('https://open.er-api.com/v6/latest/EUR');return{date:new Date(j.time_last_update_unix*1000).toISOString().slice(0,10),eur:Object.fromEntries(Object.entries(j.rates).map(([k,x])=>[k.toLowerCase(),x]))}});
  let bester=null; // jsDelivr hält „latest“ teils tagelang vor: ist der Stand alt, nächste Quelle fragen, neuester gewinnt
  for(const q of quellen) try{
    const j=await q(), n={}; for(const c of K.CODES){const x=j.eur[c.toLowerCase()];if(Number.isFinite(x)&&x>0)n[c]=x}
    if(Object.keys(n).length>100&&n.EUR===1&&/^\d{4}-\d\d-\d\d$/.test(j.date)){
      if(!bester||j.date>bester.datum) bester={datum:j.date,kurse:n};
      if(tag||Date.now()-new Date(j.date)<1.5*K.TAG) break;
    }
  }catch{}
  return bester;
}
let laeuft=false;
async function aktualisiereKurse(){
  if(laeuft||!navigator.onLine) return; laeuft=true;
  try{
    if(Date.now()-(kurse.geholt||0)>3*3600e3){
      const n=await ladeKurse();
      if(n&&n.datum>=kurse.datum){kurse={datum:n.datum,kurse:{...kurse.kurse,...n.kurse},geholt:Date.now()};schreib('kurse',kurse);zeigeWerte()}
    }
    // Offline oder nachträglich erfasste Käufe bekommen den Kurs ihres Kauftags
    const offen=kaeufe.filter(k=>k.kursOffen), cache={};
    for(const k of offen){
      const n=cache[k.tag]??=k.tag>=kurse.datum?kurse:await ladeKurse(k.tag);
      if(!n||!kaeufe.includes(k)) continue;
      const w=K.umrechnen(k.betrag,k.waehrung,opt.eigene,n.kurse); if(w==null) continue;
      k.eigen=w;k.eigenCode=opt.eigene;k.kursTag=n.datum;k.kursOffen=false;
    }
    if(offen.length){kaeufeSichern();if(seite!=='umrechnen')zeige()}
  }finally{laeuft=false}
}
// Tageskurse erscheinen nachts (UTC), deshalb gilt ein Tag Abstand als aktuell
const kursAlt=tag=>Math.abs(new Date(tag)-new Date(kurse.datum))>1.5*K.TAG;
function bewerte(k){
  k.eigen=K.umrechnen(k.betrag,k.waehrung,opt.eigene,kurse.kurse);k.eigenCode=opt.eigene;k.kursTag=kurse.datum;k.kursOffen=kursAlt(k.tag);
}

/* ---------- Umrechnen ---------- */
let w={};
const zahnrad=()=>h('button',{class:'rund','aria-label':'Einstellungen',onclick:einstellungen},svg('M4 7h9m5 0h2M4 17h2m5 0h9M13 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M6 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0'));
const ruhig=matchMedia('(prefers-reduced-motion: reduce)');
let platz=0, dreh=0;
function bauUmrechnen(){
  const taste=(t,label,cls,kind)=>h('button',{'aria-label':label,class:cls,onclick:()=>tippen(t)},kind??t);
  const schein=(k,l,...extra)=>{
    w[k+'B']=h('b');w[k+'S']=h('span');w[k]=h('output',{'aria-label':l});w[k+'R']=h('div',{class:'platte'});
    return w[k+'H']=h('section',{class:'halt '+k},w[k+'R'],h('div',{class:'zeile'},h('button',{onclick:()=>waehleWaehrung(k)},w[k+'B'],w[k+'S']),...extra),w[k]);
  };
  w.kurs=h('p',{class:'kurs'});
  const t=[['1'],['2'],['3'],['weg','Letzte Ziffer löschen','neben',svg('M9 6h11v12H9l-6-6zM12 9.5l5 5m0-5-5 5')],['4'],['5'],['6'],['leer','Betrag leeren','neben','C'],['7'],['8'],['9'],['00',null,'neben'],[',','Komma'],['0',null,'breit'],['000',null,'neben']].map(x=>taste(...x));
  const tausch=h('button',{class:'tausch','aria-label':'Währungen tauschen',onclick:()=>{[opt.von,opt.nach]=[opt.nach,opt.von];optSichern();dreh+=90;zeigeWerte()}},svg('M8 4v16m0 0-4-4m4 4 4-4M16 20V4m0 0-4 4m4-4 4 4'));
  w.arten=h('div',{class:'chips',role:'group','aria-label':'Kategorie, freiwillig'},ARTEN.map(a=>h('button',{'aria-pressed':'false',onclick:()=>{art=art===a?null:a;zeigeWerte()}},a)));
  w.sichern=h('button',{class:'knopf haupt sichern',onclick:kaufSpeichern},'Kauf speichern');
  $('#umrechnen').append(h('h1',{class:'unsichtbar'},'Umrechnen'),h('div',{class:'scheine'},schein('von','Betrag'),h('div',{class:'naht'},w.kurs,tausch),schein('nach','Umgerechnet')),w.arten,h('div',{class:'tasten'},t),w.sichern);
  new ResizeObserver(([e])=>{platz=e.contentRect.width;passeAn()}).observe(w.von);
  document.fonts.load('700 100px Anybody').then(()=>{vergissMasse();passeAn()}).catch(()=>{});
}
function passeAn(){const k=innerHeight<700?.72:1;fuelle(w.von,platz,88*k);fuelle(w.nach,platz,64*k)}
// Der obere Schein wandert in die Reisen: zeigt, wo der Kauf gelandet ist.
// JavaScript statt CSS, weil Start und Ziel je nach Gerät anders liegen; bewegt nur transform und opacity.
function einstecken(){
  const ziel=$('nav a[href="#reisen"]'); if(ruhig.matches||!w.vonH.animate) return;
  const a=w.vonH.getBoundingClientRect(), b=ziel.getBoundingClientRect(), k=w.vonH.cloneNode(true);
  k.className='halt von flug';k.setAttribute('aria-hidden','true');k.inert=true;
  Object.assign(k.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px',borderRadius:'12px'});document.body.append(k);
  const x=b.left+b.width/2-a.left-a.width/2, y=b.top+b.height/2-a.top-a.height/2;
  k.animate([{transform:'none'},{transform:`translate(${x*.25}px,${y*.3}px) scale(.62) rotate(-5deg)`,offset:.45},{transform:`translate(${x}px,${y}px) scale(.1) rotate(3deg)`,opacity:.9}],{duration:620,easing:'cubic-bezier(.5,0,.3,1)'}).finished.finally(()=>{k.remove();ziel.firstElementChild.animate([{transform:'scale(1)'},{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'})});
}
function tippen(t){dreh+=t==='weg'||t==='leer'?-17:17;eingabe=K.tippe(eingabe,t);schreib('eingabe',eingabe);zeigeWerte()}
function zeigeWerte(){
  const n=K.zahl(eingabe||'0')||0, e=K.umrechnen(n,opt.von,opt.nach,kurse.kurse), eins=K.umrechnen(1,opt.von,opt.nach,kurse.kurse);
  const [g,d]=(eingabe||'0').split(',');
  w.von.textContent=Number(g).toLocaleString('de-DE')+(d!==undefined?','+d:'');
  w.nach.textContent=e==null?'Kein Kurs':K.geld(e,opt.nach);
  for(const k of ['von','nach']){
    const c=opt[k]; w[k+'B'].textContent=c;w[k+'S'].textContent=K.waehrungName(c);
    const note=noteFuer(c,k==='von'?n:e??0), id=c+note.wert;
    if(w[k+'C']!==id){w[k+'C']=id;bedrucke(w[k+'R'],note);for(const e of k==='nach'?[w.nachH,w.kurs]:[w.vonH])['--h1','--h2','--c'].forEach((v,i)=>e.style.setProperty(v,note.ton[i]??1));if(k==='von'){w.ton=note.ton;if(seite==='umrechnen')faerbe(note.ton)}}
    w[k+'R'].style.setProperty('--dreh',(k==='von'?dreh:-dreh)+'deg');
  }
  passeAn();
  w.kurs.replaceChildren(eins==null?'':eins>=0.1?`1 ${opt.von} = ${K.kursText(eins)} ${opt.nach}`:`1 ${opt.nach} = ${K.kursText(1/eins)} ${opt.von}`,h('span',{},'Kurs vom '+tagText(kurse.datum)));
  [...w.arten.children].forEach((b,i)=>b.setAttribute('aria-pressed',ARTEN[i]===art));
  w.sichern.disabled=!(n>0);
  w.sichern.textContent=notiz?`Kauf bei ${notiz} speichern`:'Kauf speichern';
}
function kaufSpeichern(){
  const betrag=K.zahl(eingabe); if(!(betrag>0)) return;
  const k={id:crypto.randomUUID(),zeit:Date.now(),tag:K.tagKey(Date.now()),betrag,waehrung:opt.von,land:zone(),kategorie:art,notiz};
  bewerte(k); kaeufe.push(k); kaeufeSichern();
  einstecken(); const alt={eingabe,art,notiz}; eingabe='';art=null;notiz=null;schreib('eingabe','');zeigeWerte();
  navigator.vibrate?.(30);
  const g=K.gruppieren(kaeufe,opt).find(g=>g.id===k.reise);
  melde(`${K.geld(betrag,k.waehrung)} gespeichert in „${nameVon(g)}“`,'Rückgängig',()=>{kaeufe=kaeufe.filter(x=>x!==k);kaeufeSichern();({eingabe,art,notiz}=alt);schreib('eingabe',eingabe);zeige()});
  navigator.storage?.persist?.();
}
function landPruefen(){
  const l=zone(); if(!l||l===opt.zuletztLand) return;
  opt.zuletztLand=l; const c=LAND_WAEHRUNG[l];
  if(c&&c!==opt.eigene){opt.von=c;opt.nach=opt.eigene}
  optSichern();
}
let oeffner;
function oeffne(titel,...inhalt){
  const d=$('#blatt'); d.className='';d.removeAttribute('style'); if(!d.open) oeffner=document.activeElement?.dataset?.k;
  const bau=()=>d.replaceChildren(h('div',{class:'inhalt'},h('header',{class:'kopf'},h('h2',{},titel),h('button',{class:'rund','aria-label':'Schließen',onclick:zu},svg('M6 6l12 12M18 6 6 18'))),...inhalt));
  d.open?erhalteFokus(d,bau):bau();
  if(!d.open){d.showModal();history.pushState({blatt:1},'')} d.scrollTop=0; return d;
}
// Zurück-Geste schließt zuerst das Blatt
function zu(){if($('#blatt').open){$('#blatt').close();if(history.state?.blatt)history.back()}}
addEventListener('popstate',()=>{if($('#blatt').open&&!history.state?.blatt)$('#blatt').close()});
$('#blatt').addEventListener('close',()=>{if(document.activeElement===document.body)fokusAuf(oeffner)});
$('#blatt').addEventListener('cancel',e=>{e.preventDefault();zu()});
$('#blatt').addEventListener('click',e=>{if(e.target===$('#blatt'))zu()});

function waehleWaehrung(feld){
  const liste=h('ul',{class:'wahl'}), q=h('input',{class:'feld',type:'search',placeholder:'Land oder Währung','aria-label':'Land oder Währung suchen',autocomplete:'off',oninput:()=>fuelle()});
  const zuletzt=lies('zuletzt',['JPY','USD','GBP','CHF']);
  function fuelle(){
    let r=K.sucheWaehrung(q.value); if(!q.value.trim()){const v=[...new Set([opt.eigene,...zuletzt])];r=[...v.map(c=>r.find(x=>x.code===c)).filter(Boolean),...r.filter(x=>!v.includes(x.code))]}
    liste.replaceChildren(...(r.length?r.map(x=>h('li',{},h('button',{onclick:()=>{const a=feld==='von'?'nach':'von';if(opt[a]===x.code)opt[a]=opt[feld];opt[feld]=x.code;optSichern();schreib('zuletzt',[x.code,...zuletzt.filter(c=>c!==x.code)].slice(0,6));zeigeWerte();zu()}},h('b',{},x.code),h('span',{},x.name,h('small',{},x.laender.join(', ')))))):[h('li',{class:'leise'},'Nichts gefunden. Versuche den Ländernamen oder das Kürzel, etwa JPY.')]));
  }
  fuelle(); oeffne(feld==='von'?'Bezahlt in':'Umrechnen in',q,liste);
}

/* ---------- Reisen ---------- */
const nameVon=g=>namen[g.id]||K.reiseName(g);
function zeitraum(g){
  const o={day:'numeric',month:'short',year:'numeric'};
  if(g.daheim) return tagText(g.von,{month:'long',year:'numeric'});
  return g.von===g.bis?tagText(g.von,o):new Intl.DateTimeFormat('de-DE',o).formatRange(new Date(g.von+'T12:00'),new Date(g.bis+'T12:00'));
}
const anzahl=n=>n===1?'1\u00a0Kauf':n+'\u00a0Käufe';
function bauReisen(){
  const g=K.gruppieren(kaeufe,opt);
  $('#reisen').replaceChildren(h('header',{class:'kopf'},h('h1',{},'Reisen'),zahnrad()),
    g.length?h('ul',{class:'reisen'},g.map(x=>h('li',{},h('a',{'data-k':x.id,href:'#reise/'+encodeURIComponent(x.id),ton:noteVon(x).ton},bedrucke(h('div',{class:'platte'}),noteVon(x),{fein:false,blaetter:3+Math.min(x.kaeufe.length,24)}),h('b',{},nameVon(x)),h('span',{class:'betrag'},K.geld(x.summeEigen,opt.eigene)),h('span',{class:'leise klein'},zeitraum(x)+', '+anzahl(x.kaeufe.length)),x.waehrung!==opt.eigene&&h('span',{class:'betrag klein leise'},K.geld(x.summe,x.waehrung))))))
    :h('div',{class:'leer'},h('h2',{},'Noch keine Käufe'),h('p',{},'Rechne einen Betrag um und tippe auf „Kauf speichern“. Käufe in derselben Währung und im selben Zeitraum landen automatisch in einer Reise.'),h('a',{class:'knopf haupt',href:'#umrechnen'},'Betrag umrechnen')));
}
function bauReise(id){
  const g=K.gruppieren(kaeufe,opt).find(x=>x.id===id); if(!g){location.replace('#reisen');return}
  const summen={};for(const k of g.kaeufe){const a=k.kategorie||'Ohne Kategorie';summen[a]=(summen[a]||0)+k.eigen}
  const tage={};for(const k of g.kaeufe)(tage[k.tag]??=[]).push(k);
  const offen=g.kaeufe.filter(k=>k.kursOffen).length;
  faerbe(noteVon(g).ton);
  $('#reise').replaceChildren(h('div',{},h('h1',{class:'unsichtbar'},nameVon(g)),
    h('div',{class:'reisekopf'},bedrucke(h('div',{class:'platte'}),noteVon(g),{blaetter:3+Math.min(g.kaeufe.length,24)}),h('header',{class:'kopf'},h('a',{class:'rund',href:'#reisen','aria-label':'Zurück zu den Reisen'},svg('M15 5l-7 7 7 7')),h('input',{class:'titel','aria-label':'Name der Reise',value:nameVon(g),maxlength:60,onchange:e=>{const n=e.target.value.trim();if(n&&n!==K.reiseName(g))namen[g.id]=n;else delete namen[g.id];schreib('namen',namen);abgleichSichern();planeAbgleich();e.target.value=nameVon(g)}})),
    h('p',{class:'summe'},K.geld(g.summeEigen,opt.eigene)),
    h('p',{class:'leise'},(g.waehrung!==opt.eigene?K.geld(g.summe,g.waehrung)+', ':'')+(g.daheim||g.tage===1?'':'im Schnitt '+K.geld(g.summeEigen/g.tage,opt.eigene)+' pro Tag, ')+zeitraum(g))),
    offen>0&&h('p',{class:'klein leise'},`${anzahl(offen)} noch mit vorläufigem Kurs. Der Kurs vom Kauftag wird online automatisch nachgetragen.`),
    h('ul',{class:'arten'},Object.entries(summen).sort((a,b)=>b[1]-a[1]).map(([a,s])=>h('li',{},h('span',{},a),h('span',{class:'betrag'},K.geld(s,opt.eigene)),h('i',{style:`--teil:${s/g.summeEigen*100}%`})))),
    h('ol',{class:'tage'},Object.keys(tage).sort().reverse().map(t=>h('li',{},h('div',{class:'tag'},h('span',{},tagText(t,{weekday:'short',day:'numeric',month:'long'})),h('span',{class:'betrag'},K.geld(tage[t].reduce((s,k)=>s+k.eigen,0),opt.eigene))),tage[t].sort((a,b)=>b.zeit-a.zeit).map(k=>h('button',{class:'kauf','data-k':k.id,onclick:()=>bearbeite(k)},h('span',{},k.notiz||k.kategorie||'Kauf',k.notiz&&k.kategorie&&h('small',{},k.kategorie)),h('span',{class:'betrag'},K.geld(k.betrag,k.waehrung),k.waehrung!==opt.eigene&&h('small',{},K.geld(k.eigen,opt.eigene)))))))),
    h('button',{class:'knopf',onclick:()=>teile(`${nameVon(g)}.csv`,'text/csv',K.csv(g.kaeufe,()=>nameVon(g)))},'Als Tabelle exportieren')));
}
function waehrungsFeld(wert){return h('select',{class:'feld'},K.sucheWaehrung('').map(x=>h('option',{value:x.code,selected:x.code===wert},`${x.code} ${x.name}`)))}
function bearbeite(k){
  const b=h('input',{class:'feld',inputmode:'decimal',value:String(k.betrag).replace('.',',')}),c=waehrungsFeld(k.waehrung),t=h('input',{class:'feld',type:'date',value:k.tag,max:K.tagKey(Date.now())}),a=h('select',{class:'feld'},['',...ARTEN].map(x=>h('option',{value:x,selected:x===(k.kategorie||'')},x||'Ohne Kategorie'))),n=h('input',{class:'feld',value:k.notiz||'',maxlength:120,placeholder:'z. B. Ramen in Shibuya'});
  const pruefe=()=>{sichern.disabled=!(K.zahl(b.value)>0&&t.value)};b.oninput=t.oninput=pruefe;
  const sichern=h('button',{class:'knopf haupt',onclick:()=>{
    const x=K.zahl(b.value); if(!(x>0)||!t.value) return;
    const neu=x!==k.betrag||c.value!==k.waehrung||t.value!==k.tag, nurBetrag=c.value===k.waehrung&&t.value===k.tag;
    if(nurBetrag&&k.betrag>0) k.eigen*=x/k.betrag;
    Object.assign(k,{betrag:x,waehrung:c.value,tag:t.value,kategorie:a.value||null,notiz:n.value.trim()||null}); if(neu&&!nurBetrag) bewerte(k);
    kaeufeSichern();zu();melde('Änderung gespeichert');zeigeNachBlatt(k);aktualisiereKurse();
  }},'Änderung speichern');
  oeffne('Kauf bearbeiten',h('div',{class:'zwei'},h('label',{},'Betrag',b),h('label',{},'Währung',c)),h('div',{class:'zwei'},h('label',{},'Datum',t),h('label',{},'Kategorie',a)),h('label',{},'Notiz',n),sichern,h('button',{class:'knopf gefahr',onclick:()=>{kaeufe=kaeufe.filter(x=>x!==k);kaeufeSichern();zu();zeigeNachBlatt(k);melde('Kauf gelöscht','Rückgängig',()=>{kaeufe.push(k);kaeufeSichern();zeige()})}},'Kauf löschen'));
}
function zeigeNachBlatt(k){ // Kauf kann in eine andere Reise gewandert sein
  const id=decodeURIComponent(location.hash.split('/')[1]||'');
  if(seite==='reise'&&!kaeufe.some(x=>x.reise===id)) setTimeout(()=>location.replace(kaeufe.includes(k)?'#reise/'+encodeURIComponent(k.reise):'#reisen'),60); else zeige();
}
async function teile(name,typ,text){
  const f=new File([text],name.replace(/[\\/:*?"<>|]/g,'-'),{type:typ});
  if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches) try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}
  const u=URL.createObjectURL(f);h('a',{href:u,download:f.name}).click();setTimeout(()=>URL.revokeObjectURL(u),5000);return true;
}

/* ---------- Gemeinsam abgleichen ---------- */
// Adresse und Zugangscode liegen nur auf diesem Gerät (nicht in der Sicherung, nicht im Code)
// Jede Änderung geht kurz darauf von selbst raus; mehrere schnell hintereinander zusammen
let syncTimer=0, syncOffen=false;
function planeAbgleich(){syncOffen=true;clearTimeout(syncTimer);syncTimer=setTimeout(()=>abgleichen(false),1200)}
async function abgleichen(manuell){
  const c=lies('sync',null);
  if(!c?.url||!c?.code){if(manuell)melde('Bitte Adresse und Zugangscode eintragen');return}
  if(syncLaeuft) return;
  syncLaeuft=true; syncOffen=false; clearTimeout(syncTimer); abgleichSichern(); let ok=false;
  try{
    const daten=JSON.stringify({kaeufe:paket(abgleich.kaeufe),namen:paket(abgleich.namen)}), vorher=JSON.stringify([kaeufe,namen]);
    const r=await fetch(c.url.replace(/\/+$/,'')+'/api/sync',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+c.code},body:daten,keepalive:daten.length<30000/* läuft weiter, wenn die App geschlossen wird; Browsergrenze 64 KB */,signal:AbortSignal.timeout(20000)});
    if(r.status===401) throw new Error('Zugangscode stimmt nicht');
    if(r.status===429) throw new Error('Zu viele Versuche, bitte später erneut');
    if(!r.ok) throw new Error('Server antwortet mit '+r.status);
    const j=await r.json();
    // Was während der Anfrage gespeichert, geändert oder gelöscht wurde, ist jünger und bleibt erhalten
    abgleich={kaeufe:zusammenfuehren(abgleich.kaeufe,j.kaeufe),namen:zusammenfuehren(abgleich.namen,j.namen)};
    // Vorhandene Käufe behalten ihr Objekt, sonst liefen „Rückgängig“ und ein offenes Bearbeiten ins Leere
    const da=new Map(kaeufe.map(k=>[k.id,k]));
    kaeufe=lebend(abgleich.kaeufe).map(n=>{const k=da.get(n.id)??{id:n.id};for(const f of KAUF_FELDER)k[f]=n[f]??null;return k});
    namen=Object.fromEntries(lebend(abgleich.namen).map(x=>[x.id,x.v]));
    K.gruppieren(kaeufe,opt);
    schreib('kaeufe',kaeufe); schreib('namen',namen); schreib('abgleich',abgleich);
    schreib('sync',{...c,zuletzt:Date.now()});
    ok=true;
    // Nur neu zeichnen, wenn etwas dazukam, und nie in einen Namen hinein, der gerade getippt wird
    if(!$('#blatt').open&&!document.activeElement?.matches('.titel')&&JSON.stringify([kaeufe,namen])!==vorher) zeige();
    if(manuell) melde('Abgleich erledigt');
  }catch(e){
    if(manuell) melde('Abgleich fehlgeschlagen: '+(e.name==='TimeoutError'?'Server antwortet nicht':e instanceof TypeError?'keine Verbindung zum Server':e.message));
  }finally{syncLaeuft=false;if(!ok)syncOffen=true;else if(syncOffen)planeAbgleich()}
}

/* ---------- Einstellungen ---------- */
function einstellungen(){
  const laender=Object.keys(LAND_WAEHRUNG).map(c=>[c,K.landName(c)]).sort((a,b)=>a[1].localeCompare(b[1],'de'));
  const e=waehrungsFeld(opt.eigene),l=h('select',{class:'feld'},laender.map(([c,n])=>h('option',{value:c,selected:c===opt.heimat},n))),p=h('select',{class:'feld'},[7,14,30,60].map(n=>h('option',{value:n,selected:n===opt.luecke},`nach ${n} Tagen ohne Kauf`)));
  e.onchange=()=>{const alt=opt.eigene;opt.eigene=e.value;if(opt.nach===alt)opt.nach=e.value;if(opt.von===opt.nach)opt.von=alt;for(const k of kaeufe){const x=K.umrechnen(k.eigen,alt,opt.eigene,kurse.kurse);if(k.waehrung===opt.eigene){k.eigen=k.betrag;k.kursOffen=false}else{k.eigen=x;k.kursOffen=true}k.eigenCode=opt.eigene}optSichern();kaeufeSichern();zeigeWerte();aktualisiereKurse()};
  l.onchange=()=>{opt.heimat=l.value;optSichern();kaeufeSichern()};p.onchange=()=>{opt.luecke=Number(p.value);optSichern();kaeufeSichern()};
  const datei=h('input',{type:'file',accept:'.json,application/json',hidden:true,onchange:async()=>{try{
    const j=JSON.parse(await datei.files[0].text()); if(j.app!=='reisekasse'||!Array.isArray(j.kaeufe)) throw 0;
    const ok=j.kaeufe.filter(k=>typeof k.id==='string'&&k.betrag>0&&Number.isFinite(k.eigen)&&K.CODES.includes(k.waehrung)&&K.CODES.includes(k.eigenCode)&&/^\d{4}-\d\d-\d\d$/.test(k.tag)), da=new Set(kaeufe.map(k=>k.id)), neu=ok.filter(k=>!da.has(k.id));
    for(const k of neu) if(k.eigenCode!==opt.eigene){k.eigen=K.umrechnen(k.eigen,k.eigenCode,opt.eigene,kurse.kurse);k.eigenCode=opt.eigene}
    kaeufe.push(...neu);namen={...j.namen,...namen};merk={...j.merkliste,...merk};schreib('namen',namen);schreib('merkliste',merk);kaeufeSichern();zu();melde(`${anzahl(neu.length)} wiederhergestellt`);zeige();
  }catch{melde('Das ist keine Sicherung der Reisekasse.')}}});
  const sc=lies('sync',{})||{};
  const syncUrl=h('input',{class:'feld',type:'url',placeholder:'https://…',value:sc.url||'',autocomplete:'off',autocapitalize:'off',spellcheck:false,'aria-label':'Server-Adresse'});
  const syncCode=h('input',{class:'feld',type:'password',value:sc.code||'',autocomplete:'off',autocapitalize:'off',spellcheck:false,'aria-label':'Zugangscode'});
  const standText=()=>{const z=lies('sync',{})?.zuletzt;return z?'Zuletzt abgeglichen: '+new Date(z).toLocaleString('de-DE',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'Noch nicht abgeglichen.'};
  const st=h('p',{class:'leise klein'},standText());
  const speichereSync=()=>{const u=syncUrl.value.trim(),cd=syncCode.value;if(!u&&!cd) return schreib('sync',null);schreib('sync',{...(lies('sync',{})||{}),url:u,code:cd})};
  const aus=lies('design','auto'),design=h('select',{class:'feld',onchange:()=>{schreib('design',design.value);dispatchEvent(new Event('design'))}},[['auto','Wie am Gerät'],['hell','Hell'],['dunkel','Dunkel']].map(([v,n])=>h('option',{value:v,selected:v===aus},n)));
  oeffne('Einstellungen',h('label',{},'Design',design),h('label',{},'Eigene Währung',e),h('label',{},'Heimatland',l),h('label',{},'Neue Reise beginnt',p),
    h('h2',{},'Gemeinsam mit Lisa'),h('p',{class:'leise klein'},'Ihr beide tragt dieselbe Adresse und denselben Zugangscode ein. Käufe und Reisenamen gleichen sich dann ab. Die Merkliste bleibt auf jedem Gerät.'),
    h('label',{},'Server-Adresse',syncUrl),h('label',{},'Zugangscode',syncCode),
    h('div',{class:'zwei'},h('button',{class:'knopf',onclick:async()=>{speichereSync();await abgleichen(true);st.textContent=standText()}},'Jetzt abgleichen'),h('button',{class:'knopf gefahr',onclick:()=>{schreib('sync',null);syncUrl.value='';syncCode.value='';st.textContent='Abgleich ist ausgeschaltet.';melde('Abgleich ausgeschaltet')}},'Abgleich trennen')),
    st,
    h('h2',{},'Deine Daten'),h('p',{class:'leise klein'},'Ohne Abgleich liegen Käufe nur auf diesem Gerät. Eine Sicherung schützt dich, wenn das Handy verloren geht.'),
    h('div',{class:'zwei'},h('button',{class:'knopf',onclick:()=>teile(`Reisekasse-${K.tagKey(Date.now())}.json`,'application/json',JSON.stringify({app:'reisekasse',kaeufe,namen,merkliste:merk}))},'Sichern'),h('button',{class:'knopf',onclick:()=>datei.click()},'Wiederherstellen')),datei,
    h('button',{class:'knopf',onclick:()=>{const g=Object.fromEntries(K.gruppieren(kaeufe,opt).map(x=>[x.id,nameVon(x)]));teile('Reisekasse.csv','text/csv',K.csv([...kaeufe].sort((a,b)=>a.tag.localeCompare(b.tag)),i=>g[i]))}},'Alle Käufe als Tabelle'),
    h('p',{class:'leise klein'},'Kurse: Mittelkurse von currency-api, ersatzweise ExchangeRate-API. Deine Bank rechnet meist etwas schlechter. Restaurants: © OpenStreetMap-Mitwirkende.'));
}

/* ---------- Vegan essen ---------- */
let ort=null, treffer=[], filter='alle', karte, pins, status='', sucht=0, abruf=0, essenBereit=false, radius=0, stand=null;
let teile_={}, laedt=false;
const RADIEN=[1500,5000,20000];
const meter=m=>m<950?Math.round(m/10)*10+' m':(m/1000).toLocaleString('de-DE',{maximumFractionDigits:m<9500?1:0})+' km';
function bauEssen(){
  const q=h('input',{type:'search',placeholder:'Stadt oder Adresse','aria-label':'Ort suchen',enterkeyhint:'search'});
  teile_={status:h('p',{class:'leise',role:'status'}),liste:h('ul',{class:'orte'}),filter:h('div',{class:'chips',role:'group','aria-label':'Filter'}),hilfen:h('div',{class:'chips links'}),text:h('span'),vorzeigen:null,karte:h('div',{id:'karte',role:'region','aria-label':'Karte'})};
  teile_.vorzeigen=h('button',{class:'passkarte',onclick:()=>zeigeKarte()},h('div',{class:'platte'},zeichne('vegan')),teile_.text);
  $('#essen').append(h('header',{class:'kopf'},h('h1',{},'Vegan essen'),h('button',{class:'rund','aria-label':'Meinen Standort verwenden',onclick:()=>standort()},svg('M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8M12 2v4m0 12v4M2 12h4m12 0h4'))),
    h('form',{class:'suche',onsubmit:e=>{e.preventDefault();q.blur();sucheOrt(q.value)}},q,h('button',{class:'knopf'},'Suchen')),teile_.karte,teile_.vorzeigen,teile_.hilfen,teile_.filter,teile_.status,teile_.liste);
  karte=L.map(teile_.karte,{zoomControl:false}).setView([35.68,139.76],5);karte.attributionControl.setPrefix(false);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(karte);
  pins=L.layerGroup().addTo(karte);
  const s=document.createElement('script');s.src='vendor/opening_hours.js';s.onload=()=>zeigeOrte();document.head.append(s);
  zeigeOrte(); standort();
}
function standort(){
  status='Dein Standort wird gesucht.';laedt=true;zeigeOrte(); const n=++sucht;
  const fehl=()=>{if(n!==sucht)return;const l=lies('ort',null);if(l){setzeOrt(l);melde('Standort nicht verfügbar. Gezeigt wird der letzte Ort.')}else{laedt=false;status='Standort nicht verfügbar. Erlaube den Zugriff in den App-Einstellungen oder suche oben nach einem Ort.';zeigeOrte()}};
  if(!navigator.geolocation) return fehl();
  navigator.geolocation.getCurrentPosition(p=>{if(n===sucht)setzeOrt({lat:p.coords.latitude,lon:p.coords.longitude,land:zone(),ich:true})},fehl,{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
}
async function sucheOrt(text){
  if(!text.trim()) return standort(); const n=++sucht; status=`„${text.trim()}“ wird gesucht.`;laedt=true;zeigeOrte();
  try{const j=await hole('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&accept-language=de&q='+encodeURIComponent(text.trim()));
    if(n!==sucht) return; if(!j[0]){laedt=false;status='Ort nicht gefunden. Prüfe die Schreibweise oder ergänze das Land.';zeigeOrte();return}
    setzeOrt({lat:+j[0].lat,lon:+j[0].lon,land:j[0].address?.country_code?.toUpperCase()||null,name:j[0].name||text.trim()});
  }catch{if(n===sucht){laedt=false;status=navigator.onLine?'Die Ortssuche antwortet gerade nicht. Versuche es gleich noch einmal.':'Offline. Die Ortssuche braucht Internet.';zeigeOrte()}}
}
function setzeOrt(o){ort=o;schreib('ort',o);treffer=[];stand=null;radius=0;karte.setView([o.lat,o.lon],15);ladeOrte(0)}
// Die freien Server sind unterschiedlich ausgelastet: nach 4 s ohne Antwort (oder sofort bei Fehler)
// kommt der nächste dazu, die erste gültige Antwort gewinnt und der Rest wird abgebrochen.
let bester=0;
function fragOverpass(frage){
  const S=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass.kumi.systems/api/interpreter'];
  const reihe=S.map((_,i)=>(i+bester)%S.length), ab=new AbortController();
  return new Promise(ok=>{
    let gestartet=0,fertig=0,t,ende=false; const schluss=x=>{if(ende)return;ende=true;clearTimeout(t);ab.abort();ok(x)};
    const los=()=>{
      clearTimeout(t); if(ende||gestartet===S.length) return; const s=reihe[gestartet++]; t=setTimeout(los,4000);
      fetch(S[s],{method:'POST',body:new URLSearchParams({data:frage}),signal:AbortSignal.any([ab.signal,AbortSignal.timeout(30000)])})
        .then(r=>{if(!r.ok)throw 0;return r.json()}).then(x=>{if(!Array.isArray(x.elements)||/error/i.test(x.remark||''))throw 0;if(!ende)bester=s;schluss(x)})
        .catch(()=>{if(ende)return;if(++fertig===S.length)schluss(null);else los()});
    }; los();
  });
}
let erneut=false;
async function ladeOrte(stufe){
  erneut=false;
  const n=++abruf,o=ort,cache=lies('orte',[]);
  const passend=cache.filter(c=>K.abstand(c,o)<Math.max(400,c.radius*.25)).sort((a,b)=>b.zeit-a.zeit);
  const nimm=(c)=>{treffer=c.liste.map(x=>({...x,abstand:K.abstand(o,x)})).sort((a,b)=>a.abstand-b.abstand);radius=c.radius;stand=c.zeit};
  const frisch=passend.find(c=>Date.now()-c.zeit<K.TAG&&c.radius>=RADIEN[stufe]);
  if(frisch){laedt=false;nimm(frisch);status='';zeigeOrte(true);return}
  if(passend[0]&&!treffer.length){nimm(passend[0]);zeigeOrte(true)}
  for(let i=stufe;i<RADIEN.length;i++){
    laedt=true;status=`Umkreis ${meter(RADIEN[i])} wird durchsucht.`;zeigeOrte(); let j=null;
    // Lehnen alle Server ab (meist kurz überlastet), von selbst noch zweimal versuchen
    for(const warte of [0,6000,12000]){
      if(!navigator.onLine||n!==abruf) break;
      if(warte){status='Die Restaurantserver sind ausgelastet. Neuer Versuch läuft gleich von selbst.';zeigeOrte();await new Promise(r=>setTimeout(r,warte));if(n!==abruf)return}
      j=await fragOverpass(K.overpassAbfrage(o,RADIEN[i])); if(j) break;
    }
    if(n!==abruf) return;
    if(!j){erneut=true;laedt=false;status=treffer.length?`${navigator.onLine?'Suche antwortet gerade nicht':'Offline'}. Gespeicherter Stand.`:navigator.onLine?'Die Restaurantsuche antwortet gerade nicht. Nutze so lange Google Maps oder HappyCow.':'Offline und für diesen Ort ist noch nichts gespeichert. Öffne die Suche einmal mit Internet, danach geht es auch ohne.';zeigeOrte();return}
    laedt=false;treffer=K.orte(j,o);radius=RADIEN[i];stand=Date.now();
    let c=[{lat:o.lat,lon:o.lon,radius,zeit:stand,liste:treffer},...cache.filter(c=>K.abstand(c,o)>300)].slice(0,8); while(c.length&&!schreib('orte',c)) c=c.slice(0,-1);
    status='';zeigeOrte(true);
    if(treffer.filter(t=>t.stufe!=='fragen').length>=8) return;
  }
}
function offen(t){
  if(!t.zeiten||!window.opening_hours||(ort?.land&&ort.land!==zone())) return null;
  try{const oh=new opening_hours(t.zeiten,{lat:t.lat,lon:t.lon,address:{country_code:(ort?.land||'').toLowerCase(),state:''}},{locale:'de'});if(oh.getUnknown())return null;const n=oh.getNextChange();return{auf:oh.getState(),text:(oh.getState()?'Geöffnet':'Geschlossen')+(n&&n-Date.now()<K.TAG?(oh.getState()?' bis ':', öffnet ')+n.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}):'')}}catch{return null}
}
const FILTER={alle:['Alle',()=>true],rein:['Rein vegan',t=>t.stufe==='rein'],optionen:['Vegane Optionen',t=>t.stufe==='optionen'],offen:['Jetzt geöffnet',t=>offen(t)?.auf],neu:['Noch nicht probiert',t=>!merk[t.id]?.probiert],gemerkt:['Gemerkt',t=>merk[t.id]?.gemerkt]};
function zeigeOrte(zoom){
  const T=teile_; if(!T.liste) return;
  let liste=treffer; if(filter==='gemerkt'){const da=new Set(treffer.map(t=>t.id));liste=[...treffer,...Object.values(merk).filter(m=>m.ort&&!da.has(m.ort.id)).map(m=>({...m.ort,abstand:ort?K.abstand(ort,m.ort):null}))]}
  liste=liste.filter(FILTER[filter][1]);
  if(!T.filter.firstChild) T.filter.append(...Object.entries(FILTER).map(([k,[n]])=>h('button',{'data-f':k,onclick:()=>{filter=k;zeigeOrte(true)}},n)));
  for(const b of T.filter.children) b.setAttribute('aria-pressed',String(b.dataset.f===filter));
  T.status.textContent=status||(ort?(liste.length?`${liste.length} Treffer`:'Keine Treffer')+` im Umkreis von ${meter(radius)}${ort.name?' um '+ort.name:''}.`+(stand&&Date.now()-stand>K.TAG?` Stand ${new Date(stand).toLocaleDateString('de-DE')}.`:''):'');
  const sp=SPRACHEN[spracheFuer(ort?.land||zone())];
  T.text.textContent=`Vegan-Karte auf ${sp[0]} zeigen`;
  T.hilfen.replaceChildren(erneut?h('button',{class:'knopf haupt',onclick:()=>ladeOrte(0)},'Erneut versuchen'):'',
    ...(ort?[extern('Google Maps',`https://www.google.com/maps/search/${encodeURIComponent(sp[3])}/@${ort.lat},${ort.lon},15z`),extern('HappyCow',`https://www.happycow.net/searchmap?lat=${ort.lat}&lng=${ort.lon}`)]:[]),
    extern('Speisekarte übersetzen','https://translate.google.com/?sl=auto&tl=de&op=images'),
    ort&&radius&&radius<20000&&!status?h('button',{class:'knopf',onclick:()=>ladeOrte(RADIEN.indexOf(radius)+1)},'Weiter weg suchen'):'');
  // Beim Suchen stehen Platzhalter in Form der späteren Einträge
  const geist=laedt&&!liste.length&&filter!=='gemerkt'; T.liste.setAttribute('aria-busy',String(laedt));
  if(geist){if(!T.liste.querySelector('.geist'))T.liste.replaceChildren(...[70,52,63,45,58].map(b=>h('li',{class:'ort geist','aria-hidden':'true'},h('span',{class:'punkt'}),h('span',{},h('i',{style:`width:${b}%`}),h('i',{style:`width:${b*.6}%`}),h('i',{style:'width:30%'})))))}
  else erhalteFokus(T.liste,()=>T.liste.replaceChildren(...liste.slice(0,150).map(t=>{const o=offen(t);return h('li',{},h('button',{class:'ort','data-k':t.id,onclick:()=>zeigeOrt(t)},h('span',{class:'punkt '+t.stufe,'aria-hidden':'true'}),h('span',{},h('b',{},t.haupt),t.neben&&h('small',{},t.neben),h('small',{},t.stufeText+(merk[t.id]?.probiert?', probiert':'')),o&&h('small',{class:o.auf?'offen':''},o.text)),h('span',{class:'leise'},t.abstand==null?'':meter(t.abstand))))})));
  pins.clearLayers();
  // Ohne Tastatur-Halt: dieselben Orte stehen in der Liste darunter
  for(const t of liste) L.marker([t.lat,t.lon],{keyboard:false,icon:L.divIcon({className:'pin '+t.stufe,iconSize:[24,24]}),title:t.haupt,alt:t.haupt}).on('click',()=>zeigeOrt(t)).addTo(pins);
  if(ort){L.marker([ort.lat,ort.lon],{icon:L.divIcon({className:'ich',iconSize:[18,18]}),interactive:false,keyboard:false}).addTo(pins);
    if(zoom&&liste.length&&!T.karte.closest('[hidden]')) karte.fitBounds(L.latLngBounds([[ort.lat,ort.lon],...liste.slice(0,12).map(t=>[t.lat,t.lon])]),{padding:[25,25],maxZoom:16,animate:false})}
}
function zeigeOrt(t){
  const m=merk[t.id]||{},o=offen(t),um=k=>{merk[t.id]={...m,[k]:!m[k],ort:t};if(!merk[t.id].gemerkt&&!merk[t.id].probiert)delete merk[t.id];schreib('merkliste',merk);zeigeOrte();zeigeOrt(t)};
  oeffne(t.haupt,h('div',{},t.neben&&h('p',{class:'vorzeigen'},t.neben),h('p',{},h('b',{},t.stufeText)),t.kueche.length>0&&h('p',{class:'leise'},'Küche: '+t.kueche.map(K.kueche).join(', ')),o&&h('p',{},o.text),t.zeiten&&h('p',{class:'leise klein'},'Öffnungszeiten: '+t.zeiten)),
    extern('Route starten',`https://www.google.com/maps/dir/?api=1&destination=${t.lat},${t.lon}`,'haupt'),
    h('div',{class:'zwei'},extern('Fotos, Bewertungen',`https://www.google.com/maps/search/${encodeURIComponent(t.neben||t.haupt)}/@${t.lat},${t.lon},18z`),h('button',{class:'knopf',onclick:()=>zeigeKarte()},'Vegan-Karte zeigen'),
      t.web&&extern('Website auf Deutsch','https://translate.google.com/translate?sl=auto&tl=de&u='+encodeURIComponent(t.web)),t.tel&&h('a',{class:'knopf',href:'tel:'+t.tel.replace(/[^+\d]/g,'')},'Anrufen'),
      h('button',{class:'knopf','data-k':'gemerkt',onclick:()=>um('gemerkt')},m.gemerkt?'Nicht mehr merken':'Merken'),h('button',{class:'knopf','data-k':'probiert',onclick:()=>um('probiert')},m.probiert?'Doch nicht probiert':'Probiert')),
    h('button',{class:'knopf',onclick:()=>{art='Essen';notiz=t.haupt.slice(0,40);const c=LAND_WAEHRUNG[zone()];if(c&&c!==opt.eigene){opt.von=c;opt.nach=opt.eigene;optSichern()}zu();setTimeout(()=>{location.hash='#umrechnen'},60)}},'Kauf hier erfassen'));
}
function zeigeKarte(s=spracheFuer(ort?.land||zone())){
  const a=SPRACHEN[s],rtl=s==='ar'?'rtl':'ltr',wahl=h('select',{class:'feld','aria-label':'Sprache',onchange:()=>zeigeKarte(wahl.value)},Object.entries(SPRACHEN).map(([k,v])=>h('option',{value:k,selected:k===s},v[0])));
  const d=oeffne('Zum Vorzeigen',h('div',{class:'platte'},zeichne('vegan')),wahl,h('p',{class:'vorzeigen',lang:s,dir:rtl},a[1]),h('p',{class:'vorzeigen frage',lang:s,dir:rtl},a[2]),
    window.speechSynthesis&&h('button',{class:'knopf',onclick:()=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(a[1]+' '+a[2]);u.lang=s;u.rate=.9;speechSynthesis.speak(u)}},'Vorlesen'),
    s!=='de'&&h('details',{},h('summary',{},'Was steht hier?'),h('p',{},SPRACHEN.de[1]),h('p',{},SPRACHEN.de[2])));
  d.className='voll';d.style.setProperty('--h1',BLATT[0]);d.style.setProperty('--h2',BLATT[1]);
}

/* ---------- Navigation: jede Seite behält ihre Position ---------- */
let seite=null; const rollen={};
function zeige(){
  const [s,id]=location.hash.slice(1).split('/'), ziel=['reisen','reise','essen'].includes(s)?s:'umrechnen', key=x=>x+(x==='reise'?id:'');
  if(seite) rollen[zeige.key]=$('#'+seite).scrollTop;
  for(const m of document.querySelectorAll('.seite')) m.hidden=m.id!==ziel;
  seite=ziel;zeige.key=key(ziel);
  for(const a of document.querySelectorAll('nav a')) a.hash==='#'+(ziel==='reise'?'reisen':ziel)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  faerbe(ziel==='essen'?BLATT:w.ton??noteFuer(opt.von,K.zahl(eingabe||'0')).ton);
  if(ziel==='umrechnen') zeigeWerte(); if(ziel==='reisen') erhalteFokus($('#reisen'),bauReisen); if(ziel==='reise') erhalteFokus($('#reise'),()=>bauReise(decodeURIComponent(id||'')));
  if(ziel==='essen'){if(!essenBereit){essenBereit=true;bauEssen()}else karte.invalidateSize()}
  $('#'+ziel).scrollTop=rollen[zeige.key]||0;
}
addEventListener('hashchange',zeige);
addEventListener('keydown',e=>{
  if(seite!=='umrechnen'||$('#blatt').open||e.ctrlKey||e.metaKey||e.altKey) return;
  const t=/^\d$/.test(e.key)?e.key:e.key===','||e.key==='.'?',':e.key==='Backspace'?'weg':null;
  if(t){e.preventDefault();tippen(t)} else if(e.key==='Enter'&&document.activeElement===document.body) kaufSpeichern();
});
addEventListener('online',()=>{aktualisiereKurse();if(syncOffen)abgleichen(false)});
let neuLaden=false;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(syncOffen)abgleichen(false);if(neuLaden)location.reload();return}
  landPruefen();if(seite==='umrechnen')zeigeWerte();aktualisiereKurse();abgleichen(false);navigator.serviceWorker?.getRegistration().then(r=>r?.update()).catch(()=>{});
});

landPruefen(); bauUmrechnen(); zeige(); aktualisiereKurse(); abgleichen(false);
if('serviceWorker' in navigator){
  const hatte=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  // Neue Version übernehmen, sobald die App im Hintergrund ist
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hatte){if(document.hidden)location.reload();else neuLaden=true}});
}
