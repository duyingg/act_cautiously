/* 星核：所有情绪球共用光核旋拢与脉冲扩散。 */
(function(global){
  "use strict";
  function playBurst(orb,onPeak){
    if(!orb||typeof orb.getBoundingClientRect!=="function")return Promise.reject(new TypeError("orb must be a DOM element"));
    if(orb.classList.contains("is-collapsing"))return Promise.resolve(false);
    if(global.matchMedia?.("(prefers-reduced-motion: reduce)").matches){onPeak?.();return Promise.resolve(true);}
    const rect=orb.getBoundingClientRect();
    const layer=document.createElement("div");layer.className="sc-burst-layer";layer.setAttribute("aria-hidden","true");
    layer.style.setProperty("--burst-x",rect.left+rect.width/2+"px");
    layer.style.setProperty("--burst-y",rect.top+rect.height/2+"px");
    layer.style.setProperty("--burst-size",rect.width+"px");
    /* 只继承静态取向与配色，不按情绪改变动画。 */
    const root=orb.closest(".skin-stellar-core")||orb;
    const style=getComputedStyle(root);
    for(const name of ["--sc-art-angle","--sc-art-scale","--sc-art-x","--sc-art-y","--sc-hue","--sc-accent"]){
      const value=style.getPropertyValue(name).trim();
      if(value)layer.style.setProperty(name,value);
    }
    for(const name of ["sc-burst-core","sc-burst-pulse","sc-burst-flare"]){
      const part=document.createElement("i");part.className=name;layer.append(part);
    }
    document.body.append(layer);orb.classList.add("is-collapsing");
    return new Promise((resolve,reject)=>{
      global.setTimeout(()=>{try{onPeak?.();resolve(true)}catch(error){reject(error)}},260);
      global.setTimeout(()=>{layer.remove();orb.classList.remove("is-collapsing")},910);
    });
  }
  global.StellarCoreSkin=Object.freeze({playBurst});
})(window);
