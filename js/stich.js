// Kupferstich: Motive werden als Grautöne gezeichnet und dann in an- und abschwellende Linien übersetzt,
// wie bei gestochenen Banknoten. Eigene, freie Zeichnungen, keine Kopien der Originale. Ergebnis ist eine
// Maske (nur Deckkraft), die Druckfarbe kommt aus stil.css. Zeichenfläche 400 x 170, Motiv rechts ab x=200.
const B=400,H=170,S=3,TAU=Math.PI*2;
const zufall=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function flaeche(){const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(B*S,H*S):Object.assign(document.createElement('canvas'),{width:B*S,height:H*S});const x=c.getContext('2d',{willReadFrequently:true});x.scale(S,S);return[c,x]}

// z.f(Pfad, Ton) füllt eine Form (Ton 0 bis 1 oder [oben, unten]) und gibt ihr eine Kontur, z.l zieht nur eine Linie
function zeichner(ton,kontur){
  const p=d=>typeof d==='string'?new Path2D(d):d;
  return{
    f(d,t=.5,k=.7){const q=p(d);let s;if(Array.isArray(t)){const [a,b,y0=0,y1=H,x0=0,x1=0]=t;s=ton.createLinearGradient(x0,y0,x1,y1);for(const [o,v] of [[0,a],[1,b]])s.addColorStop(o,grau(v))}else s=grau(t);
      ton.fillStyle=s;ton.fill(q);kontur.globalCompositeOperation='destination-out';kontur.fill(q);kontur.globalCompositeOperation='source-over';if(k){kontur.lineWidth=k;kontur.stroke(q)}},
    l(d,k=.7){kontur.lineWidth=k;kontur.stroke(p(d))},
    t(d,t,k=1){ton.strokeStyle=grau(t);ton.lineWidth=k;ton.stroke(p(d))}};
}
const grau=v=>{const g=Math.round(255*(1-v));return`rgb(${g},${g},${g})`};
const kreis=(x,y,r,ry=r)=>{const p=new Path2D();p.ellipse(x,y,r,ry,0,0,TAU);return p};
const eck=(x,y,b,h)=>`M${x} ${y}h${b}v${h}h${-b}z`;
const bogenform=(x,y,b,h)=>`M${x} ${y+h}V${y+b/2}A${b/2} ${b/2} 0 0 1 ${x+b} ${y+b/2}V${y+h}z`;
const spitz=(x,y,b,h)=>`M${x} ${y+h}V${y+b*.8}Q${x+b*.05} ${y+b*.25} ${x+b/2} ${y}Q${x+b*.95} ${y+b*.25} ${x+b} ${y+b*.8}V${y+h}z`;
const himmel=(z,a=.04,b=.2)=>z.f(eck(0,0,B,H),[b,a],0);
const blatt=(x,y,l,w,a)=>{const p=new Path2D();p.ellipse(x+Math.cos(a)*l/2,y+Math.sin(a)*l/2,l/2,w/2,a,0,TAU);return p};
// Federn rund um ein Gelenk, Länge läuft über l[0], l[1], l[2]
const faecher=(z,x,y,a0,a1,l,n,w,[t0,t1])=>{for(let i=0;i<n;i++){const t=i/(n-1),a=a0+(a1-a0)*t,L=t<.5?l[0]+(l[1]-l[0])*t*2:l[1]+(l[2]-l[1])*(t*2-1);z.f(blatt(x+Math.cos(a)*L*.12,y+Math.sin(a)*L*.12,L*.88,w,a),[t0,t1,y,y+Math.sin(a)*L,x,x+Math.cos(a)*L],.6)}};

export const MOTIVE={
  welle(z){ himmel(z,.06,.3);
    z.f('M270 128L306 92Q311 88 316 92L352 128z',[.12,.6,90,128]);z.f('M293 105L306 92Q311 88 316 92L328 104L320 102L314 107L308 101L301 108z',0,.5);
    z.f('M180 170V130Q205 118 222 96Q236 60 268 42Q300 26 330 38Q352 47 355 66Q345 58 334 60Q340 66 338 74Q328 66 317 68Q322 75 319 82Q308 74 298 78Q302 84 298 91Q288 86 281 93Q276 112 292 128Q312 145 345 140Q375 134 400 118V170z',[.2,.85,40,160]);
    for(let i=0;i<7;i++){const a=i*6.5;z.l(`M${186+a*1.1} 170Q${222+a} ${146-a*.5} ${233+a*.9} ${112-a*.5}Q${246+a*.8} ${74-a*.2} ${280+a*.6} ${54+a*.35}`,1)}
    // Schaumkrallen
    z.f('M268 42Q300 24 332 36Q356 46 357 68Q351 61 346 61Q349 67 346 73Q341 65 335 64Q340 71 336 78Q331 69 324 69Q328 77 323 84Q318 75 310 76Q313 83 308 89Q303 81 295 84Q298 91 292 97Q288 88 283 92Q286 76 300 66Q316 56 330 54Q312 48 294 54Q276 60 262 76Q262 56 268 42z',.03,.9);
    const r=zufall(4);for(let i=0;i<34;i++)z.f(kreis(290+r()*92,48+r()*52,.6+r()*1.5),0,.55);
    z.f('M296 141Q330 152 376 128Q366 146 340 151Q312 154 296 141z',.25);for(let i=0;i<6;i++)z.f(kreis(315+i*8,144-i*1.9,2.3),.7,.5);
    z.f('M180 170V152Q212 138 236 148Q266 162 300 154Q350 150 400 138V170z',[.45,.95,140,170]);for(let i=0;i<4;i++)z.l(`M190 ${156+i*4}Q236 ${146+i*5} 270 ${160+i*3}T400 ${146+i*6}`,.8);},
  glyzinie(z){ himmel(z,.02,.1);const r=zufall(9);
    z.t('M190 14Q260 2 320 16T410 10',.8,5);z.l('M190 12Q260 0 320 14T410 8',.8);
    for(let i=0;i<22;i++){const x=205+r()*190,a=.3+r()*2.4;z.f(blatt(x,16+r()*8,17+r()*9,7,a),[.3,.75])}
    for(const [x,l] of [[232,92],[262,128],[295,104],[326,142],[358,112],[388,134]])for(let y=24;y<l+18;y+=6.4){const t=(y-24)/l,b=(1-t)*12+2.2;for(let k=-1;k<=1;k++){const q=x+k*b*.72+(r()-.5)*3,s=(1-t)*4.6+1.5;z.f(kreis(q,y+(r()-.5)*3,s,s*.85),[.12,.62,y-s,y+s],.6);z.f(kreis(q,y-s*.2,s*.4),.05,.35)}}},
  bahnhof(z){ himmel(z,.03,.22);const Y=142;
    const haus=(x,b,h,t=.45)=>{z.f(eck(x,Y-h,b,h),t);z.f(`M${x-2} ${Y-h}L${x+4} ${Y-h-13}H${x+b-4}L${x+b+2} ${Y-h}z`,.8);for(let e=0;e<3;e++){z.l(`M${x} ${Y-h+3+e*17}H${x+b}`,1);for(let q=x+4;q<x+b-5;q+=8.5)z.f(e===0?bogenform(q,Y-h+6+e*17,4.4,9):eck(q,Y-h+6+e*17,4.4,9),.06,.6)}};
    haus(196,210,52);
    for(const x of [238,352]){z.f(eck(x-26,Y-64,52,64),.35);for(let e=0;e<3;e++)for(let q=-21;q<=17;q+=9.6)z.f(bogenform(x+q,Y-58+e*19,5,12),.08,.6);
      z.f(`M${x-27} ${Y-64}Q${x-25} ${Y-102} ${x} ${Y-106}Q${x+25} ${Y-102} ${x+27} ${Y-64}z`,[.25,.9,0,0,x-20,x+27]);for(const q of [-15,-5,5,15])z.l(`M${x+q*1.5} ${Y-65}Q${x+q*1.3} ${Y-95} ${x+q*.3} ${Y-105}`,.6);z.f(eck(x-6,Y-115,12,10),.3);z.f(`M${x-7} ${Y-115}Q${x} ${Y-124} ${x+7} ${Y-115}z`,.7);z.l(`M${x} ${Y-120}v-9`,1);
      for(const q of [-19,19]){z.f(eck(x+q-5,Y-76,10,12),.25);z.f(`M${x+q-6} ${Y-76}L${x+q} ${Y-88}L${x+q+6} ${Y-76}z`,.7)}}
    z.f(eck(283,Y-62,24,62),.3);z.f(`M281 ${Y-62}L295 ${Y-77}L309 ${Y-62}z`,.6);z.f(bogenform(289,Y-22,12,22),.75);
    z.f(eck(180,Y,230,30),[.4,.1,Y,H]);},
  // Euro: Vögel und Flusslandschaften des Entwurfs, den die EZB am 14.12.2026 gewählt hat
  mauerlaeufer(z){ himmel(z,.05,.3);z.f('M180 128L214 78L230 96L262 44L288 92L318 62L350 104L376 74L410 118V170H180z',.12);z.f('M262 44L288 92L318 62L350 104V130H276L280 104z',.3,0);z.f('M180 142Q240 122 300 140T410 128V170H180z',[.2,.5,126,170]);
    faecher(z,322,92,-1.95,-.55,[62,80,70],13,15,[.35,.95]);faecher(z,322,92,-1.75,-.75,[36,44,40],8,12,[.1,.5]);
    faecher(z,300,98,2.25,3.45,[60,84,72],13,15,[.35,.95]);faecher(z,300,98,2.45,3.3,[36,46,42],8,12,[.1,.5]);
    faecher(z,338,118,.55,1.25,[34,38,34],6,10,[.5,.95]);
    z.f('M276 62Q286 54 297 62Q318 74 340 104Q348 120 340 126Q318 126 302 108Q290 92 280 78Q272 72 276 62z',[.02,.55,56,126,286,330]);z.f('M277 64Q262 54 240 53Q260 58 275 69z',.9);z.f(kreis(286,66,2.4),1);for(let i=0;i<5;i++)z.l(`M${300+i*7} ${80+i*8}q8 0 12 7`,.5)},
  eisvogel(z){ himmel(z,.05,.22);z.f('M180 92L204 76L224 82L236 96V170H180z',[.35,.8,76,170]);z.f('M262 104L286 92L410 112V170H262z',[.3,.7,92,170]);z.f('M228 0H256Q254 60 262 104Q268 140 262 170H226Q236 120 230 84z',.02);for(let i=0;i<7;i++)z.l(`M${232+i*3.6} 0Q${231+i*3.6} 70 ${236+i*3.8} 104T${232+i*4.4} 170`,.5);for(const r of [14,24,34])z.l(kreis(384,58,r,r*.35),.5);
    z.f('M236 160Q300 138 408 126V133Q310 146 240 168z',[.6,.95,126,166]);z.f('M330 118L346 158L336 160L322 122z',[.6,.9]);
    z.f('M292 62Q276 92 294 120Q308 138 326 134Q350 122 350 92Q348 66 334 54z',[.05,.6,0,0,284,350]);z.f('M332 52Q356 66 356 98Q354 122 338 134Q346 104 332 78Q324 62 332 52z',[.6,.95,52,134]);for(let i=0;i<6;i++)z.l(`M${338+i*1.5} ${72+i*9}q8 2 12 -2`,.6);
    z.f('M282 46Q284 20 312 18Q338 20 340 46Q338 64 318 68Q294 70 282 58z',[.55,.9,18,66]);z.f('M284 48L226 46Q222 48 226 50L286 58z',[.75,1,46,58]);z.l('M228 48.5L288 53',.6);z.f('M288 54Q302 50 316 54Q312 64 296 64z',.3);z.f('M316 54Q332 52 336 60Q330 68 318 66z',0);z.f('M288 62Q300 72 318 68Q308 78 292 72z',0,.5);z.f(kreis(302,43,5.4),1);z.f(kreis(300.5,41.3,1.5),0,0);for(let i=0;i<5;i++)for(let k=0;k<4;k++)z.f(kreis(296+i*8,24+k*5+Math.abs(i-2),.9),0,0);z.l('M312 134v8M322 134v7',2)},
  bienenfresser(z){ himmel(z,.05,.3);z.f('M180 72Q214 58 240 92Q256 116 262 138H180z',[.3,.65,62,138]);z.f('M410 64Q372 62 346 96Q330 116 322 138H410z',[.25,.6,62,138]);z.f('M180 138Q250 118 292 122Q350 124 410 138V170H180z',[.08,.4,120,170]);for(let i=0;i<6;i++)z.l(`M${262-i*14} ${128+i*7}q20 -4 40 0t40 0 30 0`,.6);
    z.f('M196 84Q270 92 330 108Q374 120 408 138V143Q370 127 326 114Q266 98 196 90z',[.7,1]);
    for(const [x,y,s,d] of [[252,90,1,1],[318,106,1,1],[372,122,.92,-1]]){const X=v=>x+v*s*d,Y=v=>y+v*s,q=(a,b)=>`${X(a)} ${Y(b)}`;
      z.f(`M${q(-6,-8)}L${q(-20,44)}L${q(-14,46)}L${q(-9,38)}L${q(-7,48)}L${q(-3,40)}L${q(5,-4)}z`,[.4,.9,Y(0),Y(46)]);
      z.f(`M${q(-10,-44)}Q${q(-20,-20)} ${q(-10,2)}Q${q(0,10)} ${q(9,-4)}Q${q(18,-24)} ${q(11,-44)}z`,[.1,.65,0,0,X(12),X(-14)]);z.f(`M${q(-10,-38)}Q${q(-22,-10)} ${q(-10,16)}Q${q(0,-4)} ${q(-1,-28)}z`,[.45,.9,Y(-38),Y(14)]);
      z.f(kreis(X(2),Y(-50),12,10.5),[.25,.7,Y(-60),Y(-42)]);z.f(`M${q(-2,-44)}Q${q(10,-34)} ${q(13,-46)}z`,0,.5);z.f(`M${q(-8,-50)}Q${q(2,-55)} ${q(14,-53)}Q${q(28,-54)} ${q(37,-45)}Q${q(26,-49)} ${q(13,-48)}Q${q(2,-47)} ${q(-8,-50)}z`,1);z.f(kreis(X(6),Y(-52),1.1),0,0)}},
  storch(z){ himmel(z,.2,.42);z.f('M180 96Q240 82 300 92T410 86V170H180z',[.25,.55,86,170]);z.f('M388 94Q352 98 366 106Q388 114 352 122Q306 130 330 142Q352 156 300 170H384Q400 150 372 138Q358 130 384 122Q408 112 388 104Q376 99 396 95z',.02);z.l('M180 112Q230 104 290 112M180 130Q220 122 282 132M392 130q10 4 18 2',.5);
    faecher(z,322,76,-1.5,-.62,[66,82,78],11,13,[.7,1]);faecher(z,316,80,-1.5,-.55,[44,50,44],8,14,[0,.14]);
    faecher(z,296,96,1.95,2.85,[66,84,76],11,13,[.7,1]);faecher(z,300,92,1.9,2.9,[42,50,46],8,14,[0,.14]);
    z.f('M340 106L388 136L392 142L384 139L336 112z',.75);z.f('M232 62Q240 54 250 60Q274 66 304 70Q332 82 348 110Q352 118 342 118Q312 112 294 94Q272 78 246 72Q234 70 232 62z',[0,.16,58,118]);z.f('M236 60L192 54Q190 56 193 58L235 67z',.7);z.f(kreis(242,62,1.9),1)},
  saebelschnaebler(z){ himmel(z,.2,.42);z.f('M180 74Q260 66 410 72V170H180z',[.08,.45,72,170]);for(let i=0;i<9;i++)z.l(`M${186+i%3*18} ${82+i*10}h${60+i*5}m22 0h${50+i*4}`,.5);
    z.l('M330 104L334 158M346 104L344 158M240 124L244 160M252 124L252 160',2);z.l('M326 159h16M338 160h16M238 161h20',.8);
    z.f('M300 30Q304 18 318 20Q332 24 330 42Q328 56 342 62Q370 66 384 84L392 92Q366 108 340 108Q314 102 312 76Q316 56 310 44Q302 40 300 30z',[0,.14,20,108]);z.f('M300 30Q304 18 318 20Q332 24 331 42Q330 52 334 58Q322 52 318 40Q310 34 300 34z',.95);z.f('M302 31Q280 38 262 30Q258 27 256 24Q262 42 284 41Q296 40 304 36z',1);z.f('M330 66Q356 68 386 88Q366 88 346 80z',.95);z.f('M326 82Q348 96 380 94Q352 106 332 98z',.9);z.f(kreis(311,29,1.3),0,0);
    z.f('M220 142Q212 138 214 128Q218 118 226 112Q246 92 284 90L290 88Q282 108 260 122Q240 130 230 128Q228 138 220 142z',[0,.14,88,142]);z.f('M212 134Q212 124 222 114Q230 106 236 106Q228 118 226 130Q226 140 218 142z',.95);z.f('M216 140Q214 156 200 166Q206 152 210 138z',1);z.f('M240 104Q260 94 288 90Q270 104 248 108z',.95);
    const r=zufall(6);for(let i=0;i<22;i++){const x=362+r()*40,h=24+r()*40;z.l(`M${x} 170Q${x+1} ${170-h*.6} ${x+(r()-.3)*12} ${170-h}`,.9)}},
  basstoelpel(z){ himmel(z,.2,.42);for(let i=0;i<5;i++){const y=92+i*17,a=i%2?-1:1;z.f(`M180 ${y}Q225 ${y-13*a} 270 ${y}T350 ${y}T430 ${y}V170H180z`,i%2?.1+i*.06:.3+i*.08,.6)}
    z.f('M312 68Q310 34 330 2L338 -12L362 -12Q350 24 344 72z',[0,.16,0,0,312,352]);z.f('M322 18L338 -12H364Q354 6 350 30Q336 22 322 18z',.95);
    z.f('M308 86Q292 118 296 150L302 182H318Q322 140 340 98z',[0,.16,0,0,298,338]);z.f('M296 140L302 182H318L322 146Q308 150 296 140z',.95);
    z.f('M246 58Q256 50 268 57Q300 62 334 74Q362 86 396 104Q362 104 332 100Q300 96 276 80Q258 76 248 70z',[0,.16,56,104]);z.f('M249 57Q226 58 204 66Q226 70 250 69z',[.3,.7,57,70]);z.l('M208 66L252 64',.8);z.f(kreis(257,61,2.6),.1);z.f(kreis(257,61,1.3),1,0);for(let i=0;i<5;i++)z.l(`M${318+i*4} ${8+i*12}q12 3 26 -2M${300+i*3} ${138-i*9}q10 4 22 0`,.4);
    for(const [x,y] of [[222,24],[242,34],[380,54]])z.l(`M${x-9} ${y-3}q6 -4 9 3q3 -7 10 -3`,1.2)},
  tempelfront(z,art='giebel'){ himmel(z,.02,.2);const Y=146,x=218,b=164;
    for(let i=0;i<4;i++)z.f(eck(x-8-i*4,Y-8+i*5,b+16+i*8,5),[.08,.3,Y-8+i*5,Y-3+i*5]);
    if(art!=='turm'){
      if(art==='fluegel'){z.f(eck(198,Y-52,204,44),.28);for(let q=203;q<396;q+=12){z.f(eck(q,Y-45,5,12),.8);z.f(eck(q,Y-24,5,12),.8)}}
      const X=art==='fluegel'?258:art==='kuppel'?252:x,W=art==='fluegel'?84:art==='kuppel'?96:b,h=art==='kuppel'?40:62,n=art==='fluegel'?6:art==='kuppel'?8:10;
      if(art==='kuppel'){z.f(eck(196,Y-42,208,34),.25);for(let q=202;q<398;q+=11)z.f(bogenform(q,Y-34,5,20),.75);}
      z.f(eck(X,Y-h-8,W,h),.82);for(let i=0;i<n;i++){const q=X+3+i*(W-11)/(n-1);z.f(eck(q,Y-h-6,6,h-2),[.02,.6,0,0,q,q+6]);z.f(eck(q-1.3,Y-h-9,8.6,3),.15)}
      z.f(eck(X-4,Y-h-19,W+8,10),.18);
      if(art==='giebel'||art==='fluegel'||art==='kuppel'){z.f(`M${X-6} ${Y-h-19}L${X+W/2} ${Y-h-(art==='giebel'?46:36)}L${X+W+6} ${Y-h-19}z`,.25);z.l(`M${X+8} ${Y-h-21}L${X+W/2} ${Y-h-(art==='giebel'?40:32)}L${X+W-8} ${Y-h-21}z`,.6)}
      if(art==='attika'){z.f(eck(X+12,Y-h-42,W-24,22),.25);for(let q=X+18;q<X+W-16;q+=12)z.f(kreis(q,Y-h-31,3),.6)}
      if(art==='kuppel'){z.f(eck(278,58,44,18),.2);for(let q=281;q<320;q+=6)z.f(eck(q,60,2.6,15),.75);z.f('M276 58Q276 24 300 20Q324 24 324 58z',[.08,.85,0,0,278,324]);for(const q of [-15,-5,5,15])z.l(`M${300+q*1.5} 57Q${300+q*1.3} 30 ${300+q*.3} 21`,.5);z.f(eck(295,10,10,11),.3);z.l('M300 10V2',1.6)}
    } else { z.f(eck(212,Y-44,176,36),.5);z.f('M208 102L222 88H378L392 102z',.75);for(let q=220;q<382;q+=14.5){z.f(eck(q,Y-37,7,11),.05);z.f(eck(q,Y-20,7,12),.05)}
      z.f(eck(283,52,34,86),.35);z.f(kreis(300,66,9),.03,1);z.l('M300 66V59.5M300 66L304.5 68',1.1);z.f(bogenform(294,84,12,18),.8);z.f(bogenform(294,Y-28,12,20),.85);z.f('M280 52h40l-5-6h-30z',.5);z.f(eck(289,26,22,20),.2);for(const q of [292,302])z.f(bogenform(q,30,6,14),.8);z.f('M287 26Q300 12 313 26z',.7);z.f('M297 17L300 0L303 17z',.4)}},
  globus(z){ himmel(z,.02,.12);const x=304,y=84,r=66;z.f(kreis(x,y,r),[.05,.6,0,0,x-r,x+r]);z.f('M280 34Q300 26 318 34Q330 44 320 54Q308 58 306 70Q292 74 284 62Q270 52 280 34zM300 84Q322 78 334 94Q332 116 316 134Q306 126 304 108Q294 98 300 84zM340 52Q356 54 364 74Q352 78 344 68z',.85,.6);for(const q of [.25,.6,.88])z.l(kreis(x,y,r*q,r),.5);for(const q of [-44,-22,0,22,44]){const b=Math.sqrt(r*r-q*q);z.l(`M${x-b} ${y+q}Q${x} ${y+q+7} ${x+b} ${y+q}`,.5)}z.l(kreis(x,y,r+5),.5);for(let a=0;a<60;a++){const q=a/60*TAU;z.l(`M${x+(r+5)*Math.cos(q)} ${y+(r+5)*Math.sin(q)}L${x+(r+(a%5?8:12))*Math.cos(q)} ${y+(r+(a%5?8:12))*Math.sin(q)}`,.7)}},
  falter(z){ himmel(z,.02,.1);const f=s=>{const q=(a,b)=>`${302+s*a} ${b}`;z.f(`M${q(3,70)}C${q(20,20)} ${q(66,4)} ${q(86,24)}C${q(92,46)} ${q(70,78)} ${q(4,86)}z`,[.15,.75,10,86]);z.f(`M${q(3,86)}C${q(40,84)} ${q(70,98)} ${q(62,126)}C${q(48,152)} ${q(22,140)} ${q(3,96)}z`,[.7,.2,86,146]);for(const [a,b] of [[80,26],[84,42],[72,60],[54,13]])z.l(`M${q(4,80)}Q${q(a*.5,b+12)} ${q(a,b)}`,.8);for(const [a,b] of [[58,108],[56,128],[38,140]])z.l(`M${q(4,90)}L${q(a,b)}`,.8);z.f(kreis(302+s*62,34,8),.04);z.f(kreis(302+s*62,34,3.6),.9);z.f(kreis(302+s*42,118,6),.04);z.f(kreis(302+s*42,118,2.6),.9)};f(1);f(-1);z.f(kreis(302,88,3.6,26),.85);z.f(kreis(302,60,4.4),.8);z.l('M301 57Q292 36 280 32M303 57Q312 36 324 32',.9)},
  berge(z){ himmel(z,.03,.3);z.f(kreis(344,40,17),0,.9);for(let a=0;a<24;a++){const q=a/24*TAU;z.l(`M${344+21*Math.cos(q)} ${40+21*Math.sin(q)}L${344+(a%2?25:30)*Math.cos(q)} ${40+(a%2?25:30)*Math.sin(q)}`,.7)}
    z.f('M180 150L214 92L232 106L262 52L290 92L306 76L340 118L366 88L410 140V170H180z',.28);z.f('M262 52L290 92L306 76L340 118V170H268L274 116L262 92z',.7,0);z.f('M262 52L248 78L256 75L261 86L268 74L276 80z',0,.6);z.f('M366 88L357 100L364 98L369 105L376 99z',0,.5);z.f('M214 92L206 106L213 103L219 108L223 99z',0,.5);
    z.f('M180 150Q230 124 280 142T410 132V170H180z',[.35,.85,130,170]);for(let i=0;i<5;i++)z.l(`M180 ${154+i*4}Q240 ${134+i*5} 290 ${150+i*3}T410 ${140+i*6}`,.5);const r=zufall(3);for(let i=0;i<20;i++){const x=200+r()*195,y=150+r()*14,h=9+r()*9;z.f(`M${x} ${y-h}L${x+h*.3} ${y}H${x-h*.3}z`,.85,.4)}},
  palmen(z){ himmel(z,.05,.25);z.f(kreis(236,76,20),0,.8);z.f(eck(180,92,230,60),[.2,.55,92,140],0);for(let i=0;i<9;i++)z.l(`M180 ${94+i*5}q12 -3 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0`,.5);
    z.f('M196 110L206 84Q218 86 226 110z',.1);z.f('M194 111H232L226 118H202z',.8);
    z.f('M230 170Q300 126 410 134V170z',[.06,.35,126,170]);
    for(const [x,y,X,Y,s] of [[318,150,338,44,1],[356,152,372,70,.8]]){z.f(`M${x-4} ${y}Q${x+2} ${(y+Y)/2} ${X-2} ${Y}L${X+3} ${Y}Q${x+10} ${(y+Y)/2} ${x+5} ${y}z`,[.2,.8,0,0,x,x+12]);for(let i=1;i<14;i++){const t=i/14;z.l(`M${x-3+(X-x)*t*t+t*2} ${y-(y-Y)*t}l7 1`,.5)}for(const [a,l] of [[-2.9,46],[-2.4,44],[-1.9,38],[-1.2,38],[-.7,44],[-.2,46],[.35,36],[2.75,36]]){const ex=X+Math.cos(a)*l*s,ey=Y+Math.sin(a)*l*s*.8+12*s,mx=X+Math.cos(a)*l*.55*s,my=Y+Math.sin(a)*l*.9*s-8*s;z.f(`M${X} ${Y}Q${mx} ${my-3} ${ex} ${ey}Q${mx} ${my+12*s} ${X} ${Y}z`,[.35,.85,Y-30,Y+30],.6)}for(const q of [-4,2,6])z.f(kreis(X+q,Y+5,3.2*s),.7)}},
  moschee(z){ himmel(z,.03,.24);const Y=148,k=(x,y,r,t=[.08,.8,0,0,x-r,x+r])=>{z.f(`M${x-r} ${y}C${x-r*1.25} ${y-r*.8} ${x-r*.5} ${y-r*1.15} ${x} ${y-r*1.65}C${x+r*.5} ${y-r*1.15} ${x+r*1.25} ${y-r*.8} ${x+r} ${y}z`,t);z.l(`M${x} ${y-r*1.6}v-8`,1);z.l(`M${x-2} ${y-r*1.6-12}a3 3 0 1 0 4 0`,.9)};
    for(const x of [212,388]){z.f(eck(x-5,42,10,Y-42),[.08,.7,0,0,x-5,x+5]);z.f(eck(x-8,62,16,5),.4);z.f(eck(x-8,98,16,5),.4);k(x,42,6)}
    z.f(eck(230,96,140,Y-96),.25);k(300,80,34);z.f(eck(266,80,68,16),.35);for(let q=270;q<330;q+=8.6)z.f(bogenform(q,83,4.5,11),.85);for(const x of [246,354])k(x,96,13);
    z.f(eck(276,98,48,Y-98),.12);z.f(spitz(283,104,34,Y-104),.55);z.f(spitz(289,114,22,Y-114),.92);for(const q of [236,252,328,346])z.f(spitz(q,112,11,26),.75);z.f(eck(200,Y,200,4),.3);z.f(eck(180,Y+4,230,20),[.35,.05,Y,H])},
  tempel(z){ himmel(z,.03,.24);const Y=150,dach=(x,y,b,h,t=.75)=>{z.f(`M${x-b} ${y}Q${x-b*.45} ${y-h*.25} ${x} ${y-h}Q${x+b*.45} ${y-h*.25} ${x+b} ${y}l4 -6q-2 8 -8 9H${x-b+4}q-6 -1 -8 -9z`,t)};
    for(const [x,s] of [[226,.72],[378,.72]]){for(let i=0;i<9;i++){const b=(26-i*2.7)*s;z.f(eck(x-b,Y-(i+1)*9*s,b*2,9*s),[.08,.75,0,0,x-b,x+b],.6)}z.f(`M${x-4*s} ${Y-81*s}Q${x-2*s} ${Y-116*s} ${x} ${Y-142*s}Q${x+2*s} ${Y-116*s} ${x+4*s} ${Y-81*s}z`,.5)}
    z.f(eck(256,98,92,Y-98),.3);for(let q=260;q<346;q+=14){z.f(eck(q,102,5,Y-102),[.02,.5,0,0,q,q+5]);if(q<332)z.f(spitz(q+6,110,7,Y-110),.88,.5)}
    dach(302,100,64,40,.5);dach(302,80,48,36,.7);dach(302,60,32,46,.55);for(let i=-3;i<4;i++)z.l(`M302 ${18}Q${302+i*4} 48 ${302+i*8.5} 60`,.4);z.l('M302 16V4',1.4);z.f(eck(212,Y,180,5),.2);z.f(eck(204,Y+5,196,6),.4)},
  pagode(z){ MOTIVE.berge(z);for(let i=0;i<5;i++){const y=148-i*22,b=36-i*5;z.f(eck(300-b*.62,y-15,b*1.24,15),.18);for(let q=-2;q<=2;q++)z.f(eck(300+q*b*.24-1.6,y-12,3.2,12),.8,.4);z.f(`M${300-b} ${y-12}Q${300-b*.6} ${y-15} ${300-b*.45} ${y-23}H${300+b*.45}Q${300+b*.6} ${y-15} ${300+b} ${y-12}l3 -5q0 7 -5 7H${300-b+2}q-5 0 -5 -7z`,[.55,.95,y-23,y-10])}z.l('M300 37V14',1.8);for(const y of [30,25,20])z.l(`M297 ${y}h6`,1.1)},
  savanne(z){ himmel(z,.02,.4);z.f(kreis(330,92,34),.02,1);z.f(eck(180,124,230,50),[.3,.75,124,170]);const baum=(x,y,s)=>{z.f(`M${x-3*s} ${y}Q${x} ${y-24*s} ${x-16*s} ${y-46*s}L${x-12*s} ${y-47*s}Q${x} ${y-32*s} ${x+1} ${y-28*s}Q${x+6*s} ${y-40*s} ${x+18*s} ${y-47*s}l3 1Q${x+6*s} ${y-26*s} ${x+5*s} ${y}z`,.95);for(const [q,h,b] of [[-20,-50,24],[12,-54,30],[0,-60,26]])z.f(kreis(x+q*s,y+h*s,b*s,8*s),[.45,.95,y+h*s-8,y+h*s+8])};baum(262,136,1.25);baum(384,130,.6);const r=zufall(5);for(let i=0;i<60;i++){const x=190+r()*210,y=134+r()*34;z.l(`M${x} ${y}q${-1-r()*2} -4 ${-2-r()*3} ${-6-r()*5}M${x} ${y}q1 -5 2 -8`,.6)}for(const [x,y] of [[300,40],[316,48],[288,52]])z.l(`M${x-7} ${y-3}q5 -3 7 2q2 -5 7 -2`,1)},
  bluete(z){ himmel(z,.02,.1);const x=306,y=80;z.t('M306 110Q296 140 270 172',.8,4);for(const [a,l] of [[2.5,62],[.55,58]]){const p=blatt(x-8,y+62,l,20,a>1?a+.5:a-.9);z.f(p,[.3,.8])}for(const [n,R,w,o] of [[9,66,27,0],[9,50,23,.35],[7,33,18,.1]])for(let i=0;i<n;i++){const a=o+i/n*TAU;z.f(blatt(x+Math.cos(a)*5,y+Math.sin(a)*5,R,w,a),[.05,.75,y+Math.sin(a)*R,y,x+Math.cos(a)*R,x]);for(const q of [-.12,0,.12])z.l(`M${x+14*Math.cos(a)} ${y+14*Math.sin(a)}L${x+(R-9)*Math.cos(a+q)} ${y+(R-9)*Math.sin(a+q)}`,.4)}z.f(kreis(x,y,10),.8);for(let i=0;i<14;i++){const a=i*2.4,r=2.2*Math.sqrt(i);z.f(kreis(x+r*Math.cos(a),y+r*Math.sin(a),1),0,.3)}},
  schiff(z){ himmel(z,.03,.28);z.f(eck(180,122,230,50),[.3,.8,122,170]);for(let i=0;i<8;i++)z.l(`M180 ${126+i*6}q10 -4 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0`,.6);z.f('M232 112Q300 124 376 104Q370 128 352 134H256Q240 130 232 112z',[.45,.95,104,134]);z.l('M238 118Q300 129 372 111',.7);for(const [x,h,n,b] of [[262,26,3,19],[302,8,4,25],[342,24,3,19]]){z.l(`M${x} 118V${h}`,1.7);const H2=(108-h)/n;for(let i=0;i<n;i++){const y=h+4+i*H2,w=b*(.55+.45*(i+1)/n);z.f(`M${x-w*.85} ${y}H${x+w*.85}Q${x+w*1.35} ${y+H2*.5} ${x+w} ${y+H2-3}Q${x} ${y+H2-9} ${x-w} ${y+H2-3}Q${x-w*.6} ${y+H2*.5} ${x-w*.85} ${y}z`,[.02,.55,0,0,x-w,x+w*1.3])}}z.f('M360 104L396 84L350 50z',.15);z.l('M262 26L302 8L342 24L398 84M232 112L262 30',.5)},
  vogel(z){ himmel(z,.02,.16);z.f('M196 138Q260 118 410 130V137Q262 128 198 146z',.75);for(const [x,a] of [[226,-2.3],[246,.6],[372,-.9],[386,.7]])z.f(blatt(x,131,26,10,a),[.2,.8]);
    z.f('M288 122L262 168L276 166L282 170L304 124z',[.5,.9]);z.f('M284 124Q272 84 302 54Q306 30 328 26Q348 26 352 44Q354 62 346 76Q344 110 312 128Q296 132 284 124z',[.05,.6,0,0,350,285]);z.f('M290 118Q278 88 304 66Q326 72 330 92Q324 116 290 118z',[.45,.9,66,118]);for(let i=0;i<7;i++)z.l(`M${294+i*4} ${114-i*3}Q${288+i*5} ${92-i*2} ${304+i*3} ${70+i*2}`,.6);z.f('M350 38Q372 38 370 58Q362 50 349 52z',.8);z.f(kreis(339,41,4.4),.02);z.f(kreis(339.6,41,2.2),1);z.l('M306 128v8M318 126v8',1.8);for(let i=0;i<5;i++)z.l(`M${322+i*4} ${62+i*6}q6 1 9 -3`,.5)},
  schildkroete(z){ himmel(z,.1,.28);for(let i=0;i<7;i++)z.l(`M190 ${20+i*22}q14 -6 28 0t28 0 28 0 28 0 28 0 28 0 28 0 28 0`,.5);z.f('M276 62Q236 26 212 40Q232 58 262 84z',[.3,.75]);z.f('M336 56Q352 16 388 14Q380 46 356 76z',[.3,.75]);z.f('M270 116Q246 128 240 152Q268 144 288 126z',.6);z.f('M346 110Q368 120 378 146Q350 142 334 124z',.6);z.f('M352 78Q372 66 388 76Q396 88 384 96Q368 102 352 96z',.35);z.f(kreis(381,81,1.8),1);z.f(kreis(308,88,52,39),[.15,.85,50,127],1.1);for(const x of [274,308,342])z.f(`M${x-15} 88l8 -16h14l8 16l-8 16h-14z`,[.05,.55,72,104]);z.l('M281 72L274 58M295 72L301 50M315 72L317 50M335 72L342 60M281 104L274 118M295 104L300 126M315 104L317 126M335 104L342 116M259 88h-3M357 88h3',.8)},
  atom(z){ himmel(z,.02,.1);const x=306,y=84;for(const a of [0,1.05,2.1]){const p=new Path2D();p.ellipse(x,y,76,25,a,0,TAU);z.l(p,1.5);const q=new Path2D();q.ellipse(x,y,71,21,a,0,TAU);z.l(q,.5);z.f(kreis(x+76*Math.cos(a),y+76*Math.sin(a),5.5),[.1,.9,y-60,y+60])}for(const [q,w] of [[-6,-3],[6,-4],[0,7],[-1,-9],[9,5],[-9,6]])z.f(kreis(x+q,y+w,7),[.05,.85,y+w-7,y+w+7])},
  strahlen(z){ himmel(z,.02,.1);const r=zufall(12),x=304,y=84;z.l(kreis(x,y,20),.7);z.l(kreis(x,y,44),.6);z.l(kreis(x,y,70),1);for(let i=0;i<16;i++)z.f(blatt(x+72*Math.cos(i/16*TAU),y+72*Math.sin(i/16*TAU),12,7,i/16*TAU),.55);for(let i=0;i<46;i++){const a=r()*TAU,l=26+r()*44,k=(r()-.5)*1.5;z.l(`M${x} ${y}Q${x+l*.5*Math.cos(a)} ${y+l*.5*Math.sin(a)} ${x+l*Math.cos(a+k)} ${y+l*Math.sin(a+k)}`,.5+r()*.7);z.f(kreis(x+l*Math.cos(a+k),y+l*Math.sin(a+k),1+r()*1.8),.9,.3)}z.f(kreis(x,y,5),1)},
  bruecke(z){ himmel(z,.03,.28);z.f(eck(180,126,230,46),[.25,.7,126,170]);for(let i=0;i<7;i++)z.l(`M180 ${131+i*6}q12 -4 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0`,.5);for(const x of [256,352]){for(const q of [-7,4])z.f(`M${x+q} 140L${x+q+1} 18h4L${x+q+6} 140z`,[.1,.8,0,0,x+q,x+q+6]);for(const y of [34,62])z.f(eck(x-5,y,11,4),.5);for(let i=1;i<11;i++){z.l(`M${x} ${20+i*5.6}L${x-i*8.5} 101`,.55);z.l(`M${x} ${20+i*5.6}L${x+i*8.5} 101`,.55)}}z.f('M180 101H410V107H180z',.65);z.l('M180 110H410',.8)},
  leuchtturm(z){ himmel(z,.05,.35);z.f('M304 40L190 12V62z',.02,0);z.f('M316 40L410 20V58z',.02,0);z.f(eck(180,126,230,46),[.3,.75,126,170]);for(let i=0;i<7;i++)z.l(`M180 ${131+i*6}q12 -5 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0`,.6);z.f('M262 150Q276 122 300 128Q330 118 360 150Q350 164 300 162Q268 162 262 150z',[.35,.95,120,162]);z.f('M299 50H321L328 132H292z',[.02,.65,0,0,294,328]);z.f('M298 66H322.5L324.3 86H296.2z',.85);z.f('M294.6 104H325.6L327.3 122H292.9z',.85);z.f(eck(294,46,32,5),.6);z.f(eck(302,32,16,14),.05);z.l('M307 32v14M313 32v14',.7);z.f('M299 32Q310 18 321 32z',.8);z.l('M310 24v-8',1.2)},
  turm(z){ himmel(z,.03,.26);z.f(eck(196,112,210,40),.35);for(let q=200;q<400;q+=9)z.f(spitz(q,118,5,26),.85,.5);for(let q=200;q<404;q+=18)z.f(`M${q-2} 112L${q} 100L${q+2} 112z`,.6);z.f(eck(290,44,34,108),.28);for(const q of [294,301,308,315])z.f(eck(q,76,4,68),.65,.5);for(const y of [72,96,120])z.l(`M290 ${y}h34`,1.1);z.f(eck(286,38,42,32),.2);z.f(kreis(307,54,13),0,1.3);for(let i=0;i<12;i++){const a=i/12*TAU;z.l(`M${307+10*Math.cos(a)} ${54+10*Math.sin(a)}L${307+12.4*Math.cos(a)} ${54+12.4*Math.sin(a)}`,.8)}z.l('M307 54V45M307 54L313 58',1.3);z.f('M284 38L296 24H318L330 38z',.7);z.f(eck(298,14,18,10),.15);for(const q of [300,306,312])z.f(eck(q,15,2.6,8),.85,.4);z.f('M296 14L307 -14L318 14z',.75);z.f(eck(180,152,230,20),[.5,.2,152,170])},
  noten(z){ himmel(z,.02,.1);for(let i=0;i<5;i++)z.l(`M196 ${62+i*11}Q260 ${38+i*11} 312 ${62+i*11}T410 ${58+i*11}`,1);const n=(x,y,h=36)=>{const p=new Path2D();p.ellipse(x,y,7,5,-.4,0,TAU);z.f(p,.9);z.l(`M${x+6.4} ${y-2}V${y-h}`,1.7)};n(226,84);n(258,78);z.f('M232.4 48L264.4 42V48L232.4 54z',.9);n(296,92);z.f('M302 56Q316 66 308 80Q312 68 302 64z',.9);n(334,104,40);n(366,98,40);z.f('M340.4 64L372.4 58V64L340.4 70z',.9);n(392,82)},
  wasser(z){ himmel(z,.02,.14);const r=zufall(8);z.f('M284 18Q318 66 318 92A34 34 0 0 1 250 92Q250 66 284 18z',[.02,.75,0,0,256,322],1.2);z.f('M266 88Q264 108 280 114Q270 102 271 86z',0,.5);z.f('M350 52Q368 78 368 92A18 18 0 0 1 332 92Q332 78 350 52z',[.02,.7,0,0,334,370],1);for(let i=0;i<5;i++)z.l(kreis(300,146,24+i*22,5+i*5.5),1-.1*i)},
  sprache(z){ himmel(z,.02,.12);const b=(x,y,w,h,t,s)=>{z.f(`M${x-w} ${y}Q${x-w} ${y-h} ${x} ${y-h}T${x+w} ${y}T${x+s*w*.1} ${y+h*.98}L${x+s*w*.72} ${y+h*1.5}L${x+s*w*.3} ${y+h*.93}Q${x-w} ${y+h} ${x-w} ${y}z`,t,1.1);for(let i=-2;i<3;i++)z.l(`M${x-w*.68+Math.abs(i)*5} ${y+i*h*.3}H${x+w*.68-Math.abs(i)*5}`,1)};b(264,60,48,34,[.03,.3,20,94],-1);b(342,86,50,36,[.25,.7,50,122],1)},
  pyramiden(z){ himmel(z,.02,.34);z.f(kreis(356,42,15),0,.8);for(const [x,y,b,h] of [[366,128,46,58],[292,136,74,96],[222,142,40,48]]){z.f(`M${x-b} ${y}L${x} ${y-h}L${x+b} ${y}z`,.2,1);z.f(`M${x} ${y-h}L${x+b} ${y}H${x+b*.3}z`,.82,.5);for(let i=1;i<14;i++){const t=i/14;z.l(`M${x-b*t} ${y-h+h*t}L${x+b*.3*t} ${y-h+h*t}`,.35)}}z.f('M180 142Q250 124 320 138T410 130V170H180z',[.08,.5,126,170]);for(let i=0;i<5;i++)z.l(`M180 ${148+i*5}Q250 ${132+i*6} 320 ${144+i*5}T410 ${138+i*6}`,.5);z.f('M346 152q2 -10 7 -9q4 -8 8 0q4 -1 5 -9q5 -2 7 1l-2 2q-2 13 -7 14l1 11h-2l-2 -10h-9l-1 10h-2z',.95,.4)},
};

export async function stechen(motiv,arg){
  const [tc,ton]=flaeche(),[kc,kon]=flaeche(),[ac,aus]=flaeche();
  ton.fillStyle='#fff';ton.fillRect(0,0,B,H);kon.lineJoin=kon.lineCap='round';
  MOTIVE[motiv](zeichner(ton,kon),arg);
  const px=ton.getImageData(0,0,B*S,H*S).data, rand=x=>{const t=Math.min(1,Math.max(0,(x-176)/56));return t*t*(3-2*t)};
  const wert=(x,y)=>{const X=x*S|0,Y=y*S|0;return X<0||Y<0||X>=B*S||Y>=H*S?0:(1-px[(Y*B*S+X)*4]/255)*rand(x)};
  // Schwelllinien: je dunkler, desto dicker; tiefe Schatten bekommen eine zweite, schräge Lage
  const lage=(abstand,winkel,ab,kraft)=>{
    const c=Math.cos(winkel),s=Math.sin(winkel);
    for(let v=-B;v<B;v+=abstand){ let oben=[],unten=[];
      const ende=()=>{if(oben.length>1){aus.beginPath();oben.forEach(([x,y],i)=>i?aus.lineTo(x,y):aus.moveTo(x,y));unten.reverse().forEach(([x,y])=>aus.lineTo(x,y));aus.fill()}oben=[];unten=[]};
      for(let u=-60;u<B+160;u+=.8){ const q=v+1.3*Math.sin(u/19+v/40), x=u*c-q*s, y=u*s+q*c;
        if(x<170||x>B+2||y<-2||y>H+2){ende();continue}
        const t=(wert(x,y)-ab)/(1-ab); if(t<=.004){ende();continue}
        const d=abstand*.5*Math.min(.92,(.03+t*.92)*kraft); oben.push([x+s*d,y-c*d]);unten.push([x-s*d,y+c*d]); }
      ende(); }
  };
  lage(2.05,0,.015,1);lage(2.6,-.95,.5,.62);
  aus.drawImage(kc,0,0,B,H);
  const weich=aus.createLinearGradient(178,0,236,0);weich.addColorStop(0,'rgba(0,0,0,0)');weich.addColorStop(1,'#000');aus.globalCompositeOperation='destination-in';aus.fillStyle=weich;aus.fillRect(0,0,B,H);aus.globalCompositeOperation='source-over';aus.fillStyle='#000';
  // Aufdruck nach den EZB-Regeln für Abbildungen
  aus.save();aus.translate(308,88);aus.rotate(-.5);aus.font='700 27px Arial, sans-serif';aus.textAlign='center';aus.textBaseline='middle';
  aus.globalCompositeOperation='destination-out';aus.globalAlpha=.5;aus.fillText('SPECIMEN',0,0);aus.globalCompositeOperation='source-over';aus.globalAlpha=.75;aus.lineWidth=.4;aus.strokeText('SPECIMEN',0,0);aus.restore();
  return ac.convertToBlob?ac.convertToBlob():new Promise(ok=>ac.toBlob(ok));
}

const speicher=new Map(), wartet=new Map(); let arbeiter,nr=0;
function auftrag(motiv,arg){
  if(arbeiter===null||typeof OffscreenCanvas!=='function'||typeof Worker!=='function') return stechen(motiv,arg);
  if(!arbeiter){
    arbeiter=new Worker(new URL('./stecher.js',import.meta.url),{type:'module'});
    arbeiter.onmessage=({data})=>{const w=wartet.get(data.id);wartet.delete(data.id);data.bild?w.ok(data.bild):w.selbst()};
    arbeiter.onerror=()=>{arbeiter=null;for(const w of wartet.values())w.selbst();wartet.clear()};
  }
  return new Promise((ok,nein)=>{const id=++nr;wartet.set(id,{ok,selbst:()=>stechen(motiv,arg).then(ok,nein)});arbeiter.postMessage({id,motiv,arg})});
}
// Jedes Motiv wird je Sitzung nur einmal gestochen
export function stich(motiv,arg){
  const key=motiv+'|'+(arg??'');
  if(!speicher.has(key)) speicher.set(key,auftrag(motiv,arg).then(b=>`url(${URL.createObjectURL(b)})`));
  return speicher.get(key);
}
