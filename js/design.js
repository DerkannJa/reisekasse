// Hell oder dunkel: läuft vor dem ersten Bild, damit beim Öffnen nichts umspringt.
// Ohne Auswahl gilt die Einstellung des Handys.
(()=>{
  const system=matchMedia('(prefers-color-scheme: dark)'), wurzel=document.documentElement;
  const wahl=()=>{try{return JSON.parse(localStorage.getItem('rk-design'))}catch{return null}};
  const setze=()=>{
    const w=wahl(), dunkel=w==='dunkel'||(w!=='hell'&&system.matches);
    wurzel.toggleAttribute('data-dunkel',dunkel);
    document.querySelector('meta[name=theme-color]').content=dunkel?'#1D0F16':'#F6E4E6';
  };
  setze(); system.addEventListener('change',setze); addEventListener('design',setze);
})();
