/* 夜窗：所有情绪球共用晶体碎裂转场。 */
(function(global){
  "use strict";
  const polygons=[
    "polygon(50% 0,100% 0,100% 45%,50% 44%)",
    "polygon(100% 0,100% 100%,81% 100%,50% 44%)",
    "polygon(50% 44%,81% 100%,50% 100%)",
    "polygon(50% 44%,50% 100%,18% 100%)",
    "polygon(50% 44%,18% 100%,0 100%,0 55%)",
    "polygon(50% 0,50% 44%,0 55%,0 0)"
  ];
  function playBurst(orb,onPeak){
    if(!orb||typeof orb.getBoundingClientRect!=="function")return Promise.reject(new TypeError("orb must be a DOM element"));
    if(orb.classList.contains("is-breaking"))return Promise.resolve(false);
    if(global.matchMedia?.("(prefers-reduced-motion: reduce)").matches){onPeak?.();return Promise.resolve(true);}
    const rect=orb.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const layer=document.createElement("div");layer.className="nw-burst-layer";layer.setAttribute("aria-hidden","true");
    layer.style.setProperty("--burst-x",x+"px");layer.style.setProperty("--burst-y",y+"px");
    layer.style.setProperty("--burst-width",rect.width+"px");layer.style.setProperty("--burst-height",rect.height+"px");
    const root=orb.closest(".skin-night-window")||document.body;
    const style=getComputedStyle(root);
    layer.style.setProperty("--nw-prism-hue",style.getPropertyValue("--nw-prism-hue").trim()||"0deg");
    layer.style.setProperty("--shard-color",style.getPropertyValue("--nw-accent-soft").trim()||"#d4e1ee");
    const seam=document.createElement("i");seam.className="nw-burst-seam";layer.append(seam);
    polygons.forEach((clip,i)=>{
      const angle=(-62+i*60)*Math.PI/180,d=rect.width*(.39+(i%2)*.12);
      const piece=document.createElement("i");piece.className="nw-burst-shard";
      piece.style.setProperty("--shard-clip",clip);
      piece.style.setProperty("--shard-x",Math.round(Math.cos(angle)*d)+"px");
      piece.style.setProperty("--shard-y",Math.round(Math.sin(angle)*d)+"px");
      piece.style.setProperty("--shard-rotation",(i%2?17:-19)+"deg");
      piece.style.setProperty("--shard-delay",(i%3*22)+"ms");
      layer.append(piece);
    });
    document.body.append(layer);orb.classList.add("is-breaking");
    return new Promise((resolve,reject)=>{
      global.setTimeout(()=>{try{onPeak?.();resolve(true);}catch(error){reject(error);}},230);
      global.setTimeout(()=>{layer.remove();orb.classList.remove("is-breaking");},850);
    });
  }
  global.NightWindowSkin=Object.freeze({playBurst});
})(window);
