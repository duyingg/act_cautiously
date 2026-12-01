/* 茶庭：所有情绪球共用茶香蒸散转场。 */
(function(global){
  "use strict";
  function playBurst(orb,onPeak){
    if(!orb||typeof orb.getBoundingClientRect!=="function")return Promise.reject(new TypeError("orb must be a DOM element"));
    if(orb.classList.contains("is-breaking"))return Promise.resolve(false);
    if(global.matchMedia?.("(prefers-reduced-motion: reduce)").matches){onPeak?.();return Promise.resolve(true);}
    const rect=orb.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const layer=document.createElement("div");layer.className="tea-burst-layer";layer.setAttribute("aria-hidden","true");
    layer.style.setProperty("--burst-x",x+"px");layer.style.setProperty("--burst-y",y+"px");layer.style.setProperty("--burst-size",rect.width+"px");
    const vapor=document.createElement("i");vapor.className="tea-burst-vapor";layer.append(vapor);
    document.body.append(layer);orb.classList.add("is-breaking");
    return new Promise((resolve,reject)=>{
      global.setTimeout(()=>{try{onPeak?.();resolve(true);}catch(error){reject(error);}},250);
      global.setTimeout(()=>{layer.remove();orb.classList.remove("is-breaking");},950);
    });
  }
  global.TeaGardenSkin=Object.freeze({playBurst});
})(window);
