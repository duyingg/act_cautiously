/* 夜航：所有情绪球共用潮涡转场。 */
(function (global) {
  "use strict";
  function playBurst(orb, onPeak) {
    if (!orb || typeof orb.getBoundingClientRect !== "function") return Promise.reject(new TypeError("orb must be a DOM element"));
    if (orb.classList.contains("is-bursting")) return Promise.resolve(false);
    const reduced = global.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { onPeak?.(); return Promise.resolve(true); }
    const rect = orb.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const layer = document.createElement("div");
    layer.className = "night-burst-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.style.setProperty("--burst-x", x + "px");
    layer.style.setProperty("--burst-y", y + "px");
    layer.style.setProperty("--burst-size", Math.round(rect.width * 1.05) + "px");
    const hue = getComputedStyle(orb).getPropertyValue("--night-hue").trim() || "0deg";
    layer.style.setProperty("--night-hue", hue);
    const whorl = document.createElement("i");
    whorl.className = "night-burst-whorl";
    layer.append(whorl);
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const spray = document.createElement("i");
      spray.className = "night-burst-spray";
      spray.style.setProperty("--spray-x", Math.round(Math.cos(angle) * rect.width * .68) + "px");
      spray.style.setProperty("--spray-y", Math.round(Math.sin(angle) * rect.height * .68) + "px");
      spray.style.setProperty("--spray-size", 2 + i % 3 * 2 + "px");
      spray.style.setProperty("--spray-delay", i % 4 * 17 + "ms");
      layer.append(spray);
    }
    document.body.append(layer);
    orb.classList.add("is-bursting");
    orb.parentElement?.classList.add("is-bursting");
    return new Promise((resolve, reject) => {
      global.setTimeout(() => { try { onPeak?.(); resolve(true); } catch (error) { reject(error); } }, 220);
      global.setTimeout(() => { layer.remove(); orb.classList.remove("is-bursting"); orb.parentElement?.classList.remove("is-bursting"); }, 900);
    });
  }
  global.NightVoyageSkin = Object.freeze({ playBurst });
})(window);
