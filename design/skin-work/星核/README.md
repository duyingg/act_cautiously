# 星核｜慎行 2.0 科幻皮肤

## 设计

深空观测舱和窗外的行星弧面构成背景。情绪球是一枚半透明流体能量核，青蓝与紫色光带在体积内回旋；它与夜窗的折面星晶、夜航的海潮球在材质和轮廓上区分。界面控件使用深色玻璃、低亮度边框与克制的霓光。

八种情绪仅对能量核原图的固定角度、位置、大小和内部暗场轮廓做小幅扰动。待机运动与点击转场在同一皮肤中完全一致，不按情绪添加线纹或切换动画。本文件夹是 2.0 皮肤设计源文件，尚未同步到 Android 软件包。

## 文件与程序控件

| 文件 | 内容 | 对应控件 |
| --- | --- | --- |
| `assets/orbital-observatory.png` | 竖屏深空观测舱底图 | 页面背景 `.skin-stellar-core` |
| `assets/plasma-core.png` | 带透明通道的流体能量核 | 首页 `.sc-orb-art` 与点击旋拢 |
| `skin.css` | 8 种静态外观、统一待机与脉冲转场、5 组配色和聊天控件 | 页面根节点、球体、消息、输入框、按钮 |
| `skin.js` | `StellarCoreSkin.playBurst(orb, onPeak)` | 点击时旋拢光核、扩散脉冲并调用切页回调 |
| `preview/index.html` | 8 种外观、配色组和聊天控件预览 | 设计验收 |

## 2.0 接入

- 皮肤 ID 建议用 `stellar-core`。页面根节点加 `.skin-stellar-core`，背景遮罩为 `.sc-scrim`。
- `data-emotion` 可取 `cyan`、`magenta`、`amber`、`mint`、`violet`，仅控制强调色与球体色相；未知值回退蓝色。`data-orb-variant` 独立控制固定外观；未知值显示原图。
- 首页按钮结构：`.sc-orb-wrap > button.sc-orb > .sc-orb-art + .sc-orb-field + .sc-orb-label`。前两个节点设 `aria-hidden="true"`；程序把状态名写入 `.sc-orb-label` 并同步设置按钮的 `aria-label`。图片不含文字。
- 激活球体时调用 `StellarCoreSkin.playBurst(orb, () => navigateToEmotion())`。八种情绪均使用同一光核旋拢与脉冲扩散；约 260 ms 执行回调，约 910 ms 清理动画层。转场层挂在 `document.body`，路由切换后应保留 CSS 至清理。重复激活被忽略；`prefers-reduced-motion: reduce` 时直接执行回调。
- 可选控件映射：`.sc-panel`、`.sc-panel-title`、`.sc-chat`、`.sc-bubble--assistant`、`.sc-bubble--user`、`.sc-input-row`、`.sc-input`、`.sc-button`、`.sc-button--quiet`。文本和提交逻辑仍由程序负责。页面滚动仍由程序基础样式负责。

## 八种固定外观

| 默认情绪 | `data-orb-variant` | 能量核原图扰动 |
| --- | --- | --- |
| 生气 | `angry` | 逆转 14°，略放大，亮流偏右上 |
| 焦虑 | `anxious` | 顺转 8°，略收小，亮流偏左下 |
| 兴奋 | `excited` | 顺转 20°，稍放大，亮流偏上 |
| 疲惫 | `tired` | 逆转 5°，收小并偏下 |
| 烦躁 | `irritable` | 逆转 21°，亮流偏右 |
| 害怕 | `afraid` | 顺转 13°，收小并偏左 |
| 低落 | `low` | 顺转 2°，收小并偏下 |
| 堕落 | `downfall` | 逆转 18°，收小并偏左下 |

所有扰动均为固定参数，不在运行时重新抽取随机数。八种外观共用约 7.8 秒的轻浮动及暗场呼吸，以及同一点击转场。默认状态映射见[共用映射](../情绪球变体映射.md)。`irritable` 是设计键，程序当前需为「烦躁」增加独立状态 ID 或显式映射。

底图与能量核由内置 imagegen 生成，提示概要分别为「深空观测舱、窗外行星、中央留白、竖屏、无文字」及「透明背景、青蓝紫流体能量核、中央可放状态名、无文字」。预览用于设计验收，实际 Android WebView 接入仍需程序测试。
