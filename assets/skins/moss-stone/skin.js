/* 苔石：视觉碎片不读写应用数据。 */
(function(global){
  "use strict";
  function playBurst(orb,onPeak){
    if(!orb||typeof orb.getBoundingClientRect!=="function")return Promise.reject(new TypeError("orb must be a DOM element"));
    if(orb.classList.contains("is-breaking"))return Promise.resolve(false);
    if(global.matchMedia?.("(prefers-reduced-motion: reduce)").matches){onPeak?.();return Promise.resolve(true);}
    const rect=orb.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const layer=document.createElement("div");layer.className="moss-burst-layer";layer.setAttribute("aria-hidden","true");
    layer.style.setProperty("--burst-x",x+"px");layer.style.setProperty("--burst-y",y+"px");
    const color=getComputedStyle(orb).getPropertyValue("--moss-accent").trim()||"#557b65";
    for(let i=0;i<10;i++){
      const angle=(i*36-15)*Math.PI/180,d=rect.width*(.49+(i%3)*.08);
      const piece=document.createElement("i");piece.className="moss-burst-fragment";
      piece.style.setProperty("--fragment-x",Math.round(Math.cos(angle)*d)+"px");
      piece.style.setProperty("--fragment-y",Math.round(Math.sin(angle)*d)+"px");
      piece.style.setProperty("--fragment-rotate",(i%2?72:-58)+"deg");
      piece.style.setProperty("--fragment-size",(17+i%4*5)+"px");
      piece.style.setProperty("--fragment-delay",(i%4*18)+"ms");
      piece.style.setProperty("--fragment-color",color);layer.append(piece);
    }
    document.body.append(layer);orb.classList.add("is-breaking");
    return new Promise((resolve,reject)=>{
      global.setTimeout(()=>{try{onPeak?.();resolve(true);}catch(error){reject(error);}},230);
      global.setTimeout(()=>{layer.remove();orb.classList.remove("is-breaking");},820);
    });
  }
  global.MossStoneSkin=Object.freeze({playBurst});
})(window);
