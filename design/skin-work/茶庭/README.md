# 茶庭｜2.0 绿色护眼皮肤

## 设计

浅鼠尾草绿纸纹与虚化竹影构成背景；中心留白承托一只俯视的抹茶陶盏。情绪球的主体是陶瓷器物，而非「苔石」的不规则卵石。低饱和背景保持稳定，五组情绪只微调按钮、边框和标题的强调色，不把整张背景染成高亮绿。

八种茶面外观以原图叶纹的固定角度和取景轻微变化产生；陶盏呼吸与热气上升节奏相同。点击时均由茶香上升、杯影渐隐；约 250 ms 执行进入状态的回调，950 ms 清理。系统减少动态效果时立即执行回调。

## 文件与控件映射

| 文件 | 内容 | 程序对应控件 |
| --- | --- | --- |
| `assets/tea-garden.png` | 浅绿纸纹、竹影与地形线底图 | 页面背景 `.skin-tea-garden` |
| `assets/matcha-bowl.png` | 透明陶盏与抹茶叶纹 | 首页情绪球 `.tea-orb-art` 及蒸散转场 |
| `skin.css` | 五组情绪色、八种茶面取向、统一待机与蒸散转场、面板与输入控件样式 | 页面根节点、情绪球、对话面板、输入框、提交按钮 |
| `skin.js` | `TeaGardenSkin.playBurst(orb, navigate)` | 八种情绪均使用茶香蒸散转场 |
| `preview/index.html` | 首页、五组色彩、动效及控件的独立预览 | 设计验收 |

## 2.0 程序对接

- 建议皮肤 ID：`tea-garden`。页面根节点加 `.skin-tea-garden`，按情绪设置 `data-emotion`：`leaf`、`clay`、`rain`、`light`、`lilac`。未知情绪回退 `leaf`。
- 首页按钮结构：`.tea-orb-wrap > button.tea-orb > .tea-orb-art + .tea-steam + .tea-orb-label`。两个装饰节点设 `aria-hidden`。状态名由程序填入 `.tea-orb-label` 并同步设置按钮的 `aria-label`；图片本身不含文字。
- 在根节点设置独立的 `data-orb-variant`，取值见下表；与 `data-emotion` 配色相互独立。未设置时保留原有通用陶盏。
- 点击调用 `TeaGardenSkin.playBurst(orb, navigate)`；程序的“关闭点击动效”偏好为关闭时直接执行 `navigate`。脚本不读写用户内容。
- 可选控件映射：`.tea-panel`、`.tea-panel-title`、`.tea-bubble`、`.tea-input-row`、`.tea-input`、`.tea-button`。其他页面使用 `--tea-ink`、`--tea-muted`、`--tea-line`、`--tea-surface`、`--tea-accent`。
- 用户自选背景覆盖纸纹底图层；图片键建议以 `tea-garden-` 开头，调色参数单独存储。页面布局和滚动规则仍归程序基础样式管理。

两张 PNG 使用内置 imagegen 生成。陶盏提示词概要：正俯视手作米白陶盏、低饱和抹茶、轻微叶形奶泡、透明背景。底图提示词概要：浅鼠尾草绿手工纸、边缘柔化竹影、下方淡地形线、中央留白。完整交付图已存入 `assets/`。本次交付为设计皮肤，尚未加入 APK。

## 八种情绪球外观

| 造型键 | 原茶面叶纹的固定取向 |
| --- | --- |
| `angry` | 逆转 13°，略放大，叶纹偏右上 |
| `anxious` | 顺转 8°，叶纹偏左下 |
| `excited` | 顺转 19°，略放大、偏上 |
| `tired` | 逆转 5°，稍收小、偏下 |
| `irritable` | 逆转 20°，叶纹偏右 |
| `afraid` | 顺转 13°，稍收小、偏左 |
| `low` | 顺转 2°，收小、偏下 |
| `downfall` | 逆转 18°，收小、偏左下 |

八种造型共用约 8.5 秒的陶盏呼吸、约 6.5 秒的热气上升和茶香蒸散转场。参数固定，不会每次进入时重新随机取值。默认情绪对应关系见[共用映射](../情绪球变体映射.md)。