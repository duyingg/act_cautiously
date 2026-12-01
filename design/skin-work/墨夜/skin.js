/* 墨夜：月晕碎光只负责视觉转场，不访问应用数据。 */
(function(global){
  "use strict";
  function playBurst(orb,onPeak){
    if(!orb||typeof orb.getBoundingClientRect!=="function")return Promise.reject(new TypeError("orb must be a DOM element"));
    if(orb.classList.contains("is-breaking"))return Promise.resolve(false);
    if(global.matchMedia?.("(prefers-reduced-motion: reduce)").matches){onPeak?.();return Promise.resolve(true);}
    const rect=orb.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const layer=document.createElement("div");layer.className="ink-burst-layer";layer.setAttribute("aria-hidden","true");
    layer.style.setProperty("--burst-x",x+"px");layer.style.setProperty("--burst-y",y+"px");layer.style.setProperty("--burst-size",Math.round(rect.width*1.08)+"px");
    const color=getComputedStyle(orb).getPropertyValue("--ink-night-accent").trim()||"#96aab4";
    const flash=document.createElement("i");flash.className="ink-burst-flash";layer.append(flash);
    for(let i=0;i<12;i++){
      const a=(i*30-12)*Math.PI/180,d=rect.width*(.48+(i%3)*.08);
      const fragment=document.createElement("i");fragment.className="ink-burst-fragment";
      fragment.style.setProperty("--fragment-x",Math.round(Math.cos(a)*d)+"px");
      fragment.style.setProperty("--fragment-y",Math.round(Math.sin(a)*d)+"px");
      fragment.style.setProperty("--fragment-rotate",(i%2?44:-38)+"deg");
      fragment.style.setProperty("--fragment-width",(9+i%4*4)+"px");
      fragment.style.setProperty("--fragment-height",(19+i%3*6)+"px");
      fragment.style.setProperty("--fragment-delay",(i%4*17)+"ms");
      fragment.style.setProperty("--fragment-color",color);layer.append(fragment);
    }
    document.body.append(layer);orb.classList.add("is-breaking");
    return new Promise((resolve,reject)=>{
      global.setTimeout(()=>{try{onPeak?.();resolve(true);}catch(error){reject(error);}},240);
      global.setTimeout(()=>{layer.remove();orb.classList.remove("is-breaking");},840);
    });
  }
  global.InkNightSkin=Object.freeze({playBurst});
})(window);
