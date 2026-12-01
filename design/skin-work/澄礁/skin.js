/* 澄礁：八种贝珠外观共用珠心涟漪和气泡上浮转场。 */
(function(global){
  "use strict";
  function playBurst(orb,onPeak){
    if(!orb||typeof orb.getBoundingClientRect!=="function")return Promise.reject(new TypeError("orb must be a DOM element"));
    if(orb.classList.contains("is-floating-away"))return Promise.resolve(false);
    if(global.matchMedia?.("(prefers-reduced-motion: reduce)").matches){onPeak?.();return Promise.resolve(true);}
    const rect=orb.getBoundingClientRect();
    const layer=document.createElement("div");layer.className="reef-burst-layer";layer.setAttribute("aria-hidden","true");
    layer.style.setProperty("--burst-x",rect.left+rect.width/2+"px");
    layer.style.setProperty("--burst-y",rect.top+rect.height/2+"px");
    layer.style.setProperty("--pearl-y",rect.top+rect.height*.58+"px");
    layer.style.setProperty("--burst-size",rect.width+"px");
    layer.style.setProperty("--pearl-size",Math.round(rect.width*.39)+"px");
    const root=orb.closest(".skin-clear-reef")||orb;
    const style=getComputedStyle(root);
    for(const name of ["--reef-art-angle","--reef-art-scale","--reef-art-x","--reef-art-y"]){
      const value=style.getPropertyValue(name).trim();
      if(value)layer.style.setProperty(name,value);
    }
    for(const name of ["reef-burst-shell","reef-burst-ring"]){
      const part=document.createElement("i");part.className=name;layer.append(part);
    }
    for(let i=0;i<12;i++){
      const bubble=document.createElement("i");bubble.className="reef-burst-bubble";
      const angle=i*137.5*Math.PI/180;
      const radius=rect.width*(.08+i%4*.033);
      bubble.style.setProperty("--bubble-start-x",Math.round(Math.cos(angle)*radius)+"px");
      bubble.style.setProperty("--bubble-start-y",Math.round(Math.sin(angle)*radius*.55)+"px");
      bubble.style.setProperty("--bubble-drift-x",Math.round(Math.sin(angle)*rect.width*.18)+"px");
      bubble.style.setProperty("--bubble-rise-y",-Math.round(rect.height*(.45+i%3*.08))+"px");
      bubble.style.setProperty("--bubble-size",5+i%4*3+"px");
      bubble.style.setProperty("--bubble-delay",i%4*24+"ms");
      layer.append(bubble);
    }
    document.body.append(layer);orb.classList.add("is-floating-away");
    return new Promise((resolve,reject)=>{
      global.setTimeout(()=>{try{onPeak?.();resolve(true)}catch(error){reject(error)}},270);
      global.setTimeout(()=>{layer.remove();orb.classList.remove("is-floating-away")},980);
    });
  }
  global.ClearReefSkin=Object.freeze({playBurst});
})(window);
