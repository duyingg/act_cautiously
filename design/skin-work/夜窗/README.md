# 夜窗｜2.0 夜间模式皮肤

## 视觉与交互

低亮度蓝灰窗景是背景底图；远处只有稀疏窗灯，首页中央的情绪球是一枚不规则折面星晶。背景窗框、星晶棱线、输入区边框使用相同的直线语言。与「夜航」海潮球和「墨夜」月影球区分。五组情绪色只改变晶体折光与控件强调色，不把整张夜景染亮。情绪名称由程序填入，图片不含文字。

八种晶体外观以原图的棱面取向、位置和大小作固定扰动，内部光缝保持低亮度。八种情绪共用浮动、扫光与晶片碎裂；约 230 ms 执行进入状态的回调，850 ms 清理动画。系统减少动态效果时立即执行回调。

## 文件与控件映射

| 文件 | 内容 | 程序对应控件 |
| --- | --- | --- |
| `assets/night-window.svg` | 夜间窗景底图 | 页面背景 `.skin-night-window` |
| `assets/star-prism.svg` | 透明星晶美术图 | 首页情绪按钮内的 `.nw-orb-art` 与破碎碎片 |
| `skin.css` | 五组情绪色、八种晶体外观、统一待机与碎裂转场、面板与输入控件样式 | 页面根节点、情绪球、对话面板、输入框、提交按钮 |
| `skin.js` | `NightWindowSkin.playBurst(orb, navigate)` | 八种情绪均使用晶片碎裂转场 |
| `preview/index.html` | 可独立打开的首页、动效、控件预览 | 仅用于设计验收 |

## 2.0 程序对接

- 建议皮肤 ID：`night-window`。页面根节点加 `.skin-night-window`，并按情绪设置 `data-emotion`：`still`、`ember`、`rain`、`amber`、`violet`。未知情绪回退 `still`。
- 首页真实按钮结构：`.nw-orb-wrap > button.nw-orb > .nw-orb-art + .nw-orb-slit + .nw-orb-label`。两个装饰节点设 `aria-hidden`。按钮用实际状态名设置文本和 `aria-label`；不要把状态名写进 SVG。
- 在根节点设置独立的 `data-orb-variant`，取值见下表；与 `data-emotion` 配色相互独立。未设置时保留原有通用晶体。
- 点击时调用 `NightWindowSkin.playBurst(orb, navigate)`；已有的关闭动效偏好为关闭时直接执行 `navigate`。脚本只创建视觉碎片，不读写用户数据。
- 对话区可选：`.nw-panel`、`.nw-panel-title`、`.nw-bubble`、`.nw-input-row`、`.nw-input`、`.nw-button`。其他页面沿用同组色值：`--nw-ink`、`--nw-muted`、`--nw-line`、`--nw-surface`、`--nw-accent`。
- 用户自选背景应覆盖 `night-window.svg` 所在背景层；图片键建议以 `night-window-` 开头，调色参数单独存储，避免影响其他皮肤。页面滚动和尺寸结构仍由程序基础样式负责。

设计源文件位于本文件夹；本次交付为设计皮肤，尚未加入 APK。

## 八种情绪球外观

| 造型键 | 原星晶的固定棱面扰动 |
| --- | --- |
| `angry` | 逆转 9°，略放大，尖棱偏右上 |
| `anxious` | 顺转 7°，稍收小、偏左下 |
| `excited` | 顺转 15°，略放大、偏上 |
| `tired` | 逆转 4°，稍收小、偏下 |
| `irritable` | 逆转 16°，棱面偏右 |
| `afraid` | 顺转 12°，稍收小、偏左 |
| `low` | 顺转 2°，收小、偏下 |
| `downfall` | 逆转 13°，收小、偏左下 |

八种造型共用约 8 秒的浮动、晶体扫光和晶片碎裂转场。参数固定，不会每次进入时重新随机取值。默认情绪对应关系见[共用映射](../情绪球变体映射.md)。