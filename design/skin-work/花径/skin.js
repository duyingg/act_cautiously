/* 花径：八种球体外观共享一次花开、花瓣随风消散的点击转场。 */
(function(global){
  "use strict";
  function playBurst(orb,onPeak){
    if(!orb||typeof orb.getBoundingClientRect!=="function")return Promise.reject(new TypeError("orb must be a DOM element"));
    if(orb.classList.contains("is-blooming"))return Promise.resolve(false);
    if(global.matchMedia?.("(prefers-reduced-motion: reduce)").matches){onPeak?.();return Promise.resolve(true);}
    const rect=orb.getBoundingClientRect();
    const layer=document.createElement("div");
    layer.className="flower-burst-layer";
    layer.setAttribute("aria-hidden","true");
    layer.style.setProperty("--burst-x",rect.left+rect.width/2+"px");
    layer.style.setProperty("--burst-y",rect.top+rect.height/2+"px");
    layer.style.setProperty("--burst-size",rect.width+"px");
    /* 保留当前球体的固定取向，使花瓣从所见位置开始飘散。 */
    const root=orb.closest(".skin-flower-path")||orb;
    const style=getComputedStyle(root);
    for(const name of ["--flower-art-angle","--flower-art-scale","--flower-art-x","--flower-art-y"]){
      const value=style.getPropertyValue(name).trim();
      if(value)layer.style.setProperty(name,value);
    }
    const glow=document.createElement("i");glow.className="flower-burst-glow";layer.append(glow);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,b=(i+1)*Math.PI/4,mid=(a+b)/2;
      const petal=document.createElement("i");petal.className="flower-burst-petal";
      petal.style.setProperty("--petal-clip",`polygon(50% 50%, ${50+54*Math.cos(a)}% ${50+54*Math.sin(a)}%, ${50+54*Math.cos(b)}% ${50+54*Math.sin(b)}%)`);
      petal.style.setProperty("--petal-x",Math.round(Math.cos(mid)*rect.width*.32)+"px");
      petal.style.setProperty("--petal-y",Math.round(Math.sin(mid)*rect.height*.22-rect.height*.26)+"px");
      petal.style.setProperty("--petal-angle",(i%2?26:-23)+"deg");
      petal.style.setProperty("--petal-delay",i%3*17+"ms");
      layer.append(petal);
    }
    document.body.append(layer);
    orb.classList.add("is-blooming");
    return new Promise((resolve,reject)=>{
      global.setTimeout(()=>{try{onPeak?.();resolve(true)}catch(error){reject(error)}},250);
      global.setTimeout(()=>{layer.remove();orb.classList.remove("is-blooming")},960);
    });
  }
  global.FlowerPathSkin=Object.freeze({playBurst});
})(window);
