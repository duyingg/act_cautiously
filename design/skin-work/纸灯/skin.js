/* 纸灯：所有情绪球共用纸叶舒展转场。 */
(function (global) {
  "use strict";
  function playBurst(orb, onPeak) {
    if (!orb || typeof orb.getBoundingClientRect !== "function") return Promise.reject(new TypeError("orb must be a DOM element"));
    if (orb.classList.contains("is-breaking")) return Promise.resolve(false);
    if (global.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      onPeak?.();
      return Promise.resolve(true);
    }
    const rect = orb.getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    const layer = document.createElement("div");
    layer.className = "paper-burst-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.style.setProperty("--burst-x", x + "px");
    layer.style.setProperty("--burst-y", y + "px");
    layer.style.setProperty("--burst-size", Math.round(rect.width * 1.03) + "px");
    for (const name of ["paper-burst-flash", "paper-burst-halo"]) {
      const part = document.createElement("i");
      part.className = name;
      layer.append(part);
    }
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4;
      const mid = (a + b) / 2;
      const part = document.createElement("i");
      part.className = "paper-burst-piece";
      part.style.setProperty("--petal-clip", `polygon(50% 50%, ${50 + 53 * Math.cos(a)}% ${50 + 53 * Math.sin(a)}%, ${50 + 53 * Math.cos(b)}% ${50 + 53 * Math.sin(b)}%)`);
      part.style.setProperty("--piece-x", Math.round(Math.cos(mid) * rect.width * .28) + "px");
      part.style.setProperty("--piece-y", Math.round(rect.height * (.4 + (i % 3) * .08)) + "px");
      part.style.setProperty("--piece-rotation", (i % 2 ? 28 : -24) + "deg");
      part.style.setProperty("--piece-delay", i * 22 + "ms");
      layer.append(part);
    }
    document.body.append(layer);
    orb.classList.add("is-breaking");
    orb.parentElement?.classList.add("is-breaking");
    return new Promise((resolve, reject) => {
      global.setTimeout(() => {
        try { onPeak?.(); resolve(true); }
        catch (error) { reject(error); }
      }, 260);
      global.setTimeout(() => { layer.remove(); orb.classList.remove("is-breaking"); orb.parentElement?.classList.remove("is-breaking"); }, 920);
    });
  }
  global.PaperLanternSkin = Object.freeze({ playBurst });
})(window);
