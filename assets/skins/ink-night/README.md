# 墨夜运行皮肤

`skin.css` 与 `skin.js` 分别从 `design/skin-work/墨夜/` 的同名设计源文件复制；`integration.css` 只把视觉映射到现有页面。球体、纸面纹理和碎光均由 CSS 绘制，不依赖位图。应用状态、用户文字和导航仍由 `assets/app.js` 管理。

皮肤 ID 为 `ink-night`，自选图片键以 `ink-` 开头，调色参数在 `inkTuning` 中。修改设计源文件后同步运行副本，并运行 `tests/ink-night.test.js`。
