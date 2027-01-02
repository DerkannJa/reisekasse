// Guillochen: Linienrosetten wie auf Geldscheinen, je Währung eigen und immer gleich.
// Dazu die zwei Druckfarben (Farbwinkel für oklch, die Helligkeit regelt stil.css).
const FARBEN={JPY:[8,300],EUR:[258,195],USD:[152,110],GBP:[310,350],CHF:[22,345],KRW:[178,230],THB:[335,285],CNY:[16,340],AUD:[200,145],CAD:[285,220],TRY:[240,305],VND:[168,215],IDR:[275,335],SEK:[225,170],NOK:[195,250],DKK:[345,300],PLN:[145,195],CZK:[295,245]};
export function streu(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
export function farben(w){if(FARBEN[w])return FARBEN[w];const h=streu(w),a=125+h%250;return[a%360,(a+45+(h>>>9)%45)%360]}
export const BLATT=[155,120];

// Ein Ring: k gegeneinander verschobene Wellen ergeben das Geflecht
function ring(r,hub,n,m,k,schritte){
  let d='';
  for(let i=0;i<k;i++){
    const f=i/k*2*Math.PI;
    for(let s=0;s<schritte;s++){
      const t=s/schritte*2*Math.PI, x=r+hub*Math.cos(n*t+f)*(.62+.38*Math.cos(m*t));
      d+=(s?'L':'M')+(x*Math.cos(t)).toFixed(1)+' '+(x*Math.sin(t)).toFixed(1);
    }
    d+='Z';
  }
  return d;
}
export function rosette(saat,{fein=true,blaetter}={}){
  const h=streu(saat), g=streu('#'+saat), v=(b,w)=>((g>>>b)%64/63-.5)*w, z=(b,n)=>(h>>>b)%n, n=blaetter??7+z(0,9), s=fein?300:150, k=fein?12:7;
  return{
    aussen:ring(74,21+v(0,7),n,2+z(4,4),k,s)+ring(95,4,n*3,1,fein?4:3,s),
    innen:ring(36+v(7,6),15+v(14,6),3+z(8,6),3+z(12,3),k,s)+ring(13,8,5+z(16,4),1,fein?8:5,fein?140:90)};
}
let nr=0; const NS='http://www.w3.org/2000/svg';
export function zeichne(saat,opt){
  const r=rosette(saat,opt), e=document.createElement('div'); e.className='rosette'; e.setAttribute('aria-hidden','true');
  for(const teil of ['aussen','innen']){
    const id='iris'+ ++nr, svg=document.createElementNS(NS,'svg'); svg.setAttribute('viewBox','-100 -100 200 200'); svg.setAttribute('class',teil);
    const g=document.createElementNS(NS,'linearGradient'); g.id=id; g.setAttribute('gradientUnits','userSpaceOnUse');
    for(const [a,v] of [['x1',-90],['x2',90],['y1',-60],['y2',60]]) g.setAttribute(a,v);
    for(const [o,c] of [[0,'iris-a'],[1,'iris-b']]){const st=document.createElementNS(NS,'stop');st.setAttribute('offset',o);st.setAttribute('class',c);g.append(st)}
    const p=document.createElementNS(NS,'path'); p.setAttribute('d',r[teil]); p.setAttribute('stroke',`url(#${id})`); p.setAttribute('vector-effect','non-scaling-stroke');
    svg.append(g,p); e.append(svg);
  }
  return e;
}

/* Zahlen füllen ihre Zeile: die Schriftbreite (50 bis 150 %) passt sich der Länge an.
   Zeichenbreiten werden je Zeichen einmal gemessen, danach wird nur noch gerechnet. */
const STUFEN=[50,100,150]; let mass={}, lineal;
export function vergissMasse(){mass={}}
function miss(c){
  if(mass[c]) return mass[c];
  if(!lineal){lineal=document.createElement('span');lineal.className='lineal';lineal.setAttribute('aria-hidden','true');document.body.append(lineal)}
  lineal.textContent=(c===' '?'\u00a0':c).repeat(10);
  return mass[c]=STUFEN.map(b=>{lineal.style.fontStretch=b+'%';return lineal.getBoundingClientRect().width/1000});
}
export function breite(zeichen,platz,groesse){
  const w=STUFEN.map((_,i)=>zeichen.reduce((s,m)=>s+m[i],0)*groesse);
  if(platz>=w[2]) return{stretch:150,groesse};
  if(platz<=w[0]) return{stretch:50,groesse:groesse*platz/w[0]};
  const i=platz<w[1]?0:1; return{stretch:STUFEN[i]+50*(platz-w[i])/(w[i+1]-w[i]),groesse};
}
export function fuelle(el,platz,groesse){
  if(!(platz>0)) return; const r=breite([...el.textContent].map(miss),platz*.985,groesse);
  el.style.fontStretch=r.stretch.toFixed(1)+'%'; el.style.fontSize=r.groesse.toFixed(1)+'px';
}
