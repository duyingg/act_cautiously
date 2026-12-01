/* 云栖：云片动效只负责视觉转场。 */
(function(global){
  "use strict";
  function playBurst(orb,onPeak){
    if(!orb||typeof orb.getBoundingClientRect!=="function")return Promise.reject(new TypeError("orb must be a DOM element"));
    if(orb.classList.contains("is-breaking"))return Promise.resolve(false);
    if(global.matchMedia?.("(prefers-reduced-motion: reduce)").matches){onPeak?.();return Promise.resolve(true);}
    const rect=orb.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const layer=document.createElement("div");layer.className="cloud-burst-layer";layer.setAttribute("aria-hidden","true");
    layer.style.setProperty("--burst-x",x+"px");layer.style.setProperty("--burst-y",y+"px");
    const color=getComputedStyle(orb).getPropertyValue("--cloud-orb-mid").trim()||"#b7d3d7";
    for(let i=0;i<9;i++){
      const angle=(i*40-12)*Math.PI/180,d=rect.width*(.44+(i%3)*.07);
      const piece=document.createElement("i");piece.className="cloud-burst-fragment";
      piece.style.setProperty("--fragment-x",Math.round(Math.cos(angle)*d)+"px");
      piece.style.setProperty("--fragment-y",Math.round(Math.sin(angle)*d)+"px");
      piece.style.setProperty("--fragment-rotate",(i%2?34:-29)+"deg");
      piece.style.setProperty("--fragment-width",(22+i%3*7)+"px");
      piece.style.setProperty("--fragment-height",(15+i%3*5)+"px");
      piece.style.setProperty("--fragment-delay",(i%4*20)+"ms");
      piece.style.setProperty("--fragment-color",color);layer.append(piece);
    }
    document.body.append(layer);orb.classList.add("is-breaking");
    return new Promise((resolve,reject)=>{
      global.setTimeout(()=>{try{onPeak?.();resolve(true);}catch(error){reject(error);}},240);
      global.setTimeout(()=>{layer.remove();orb.classList.remove("is-breaking");},860);
    });
  }
  global.CloudRestSkin=Object.freeze({playBurst});
})(window);
