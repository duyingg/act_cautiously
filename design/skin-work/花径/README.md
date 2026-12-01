# 花径｜慎行 2.0 花草皮肤

## 设计

晨雾中的野花小径留出安静的中央空间；情绪球是一团带露水的真实花草，花瓣、枝叶和小白花构成不规则的立体轮廓，与背景使用同一绘画语言。色彩以鼠尾草绿、浅粉、奶油白和晨光杏色为主。八种默认情绪只对原花草图的角度、取景、大小及中心柔光轮廓作固定的小幅扰动；同一皮肤的待机和点击动效完全相同，不按情绪增加线纹或切换动画。

本文件夹是 2.0 设计源文件，目前未同步进入 Android 软件包。

## 文件与程序控件

| 文件 | 内容 | 对应控件 |
| --- | --- | --- |
| `assets/wildflower-path.png` | 竖屏野花小径底图 | 页面背景 `.skin-flower-path` |
| `assets/meadow-orb.png` | 透明花草球原图 | 首页 `.flower-orb-art` 与点击花瓣 |
| `skin.css` | 背景、8 种固定外观、统一待机和转场、可选聊天控件、减少动态效果 | 页面根节点、球体按钮、消息、输入框、按钮 |
| `skin.js` | `FlowerPathSkin.playBurst(orb, onPeak)` | 点击球体后的统一花开与花瓣飘散转场 |
| `preview/index.html` | 8 种外观、5 个配色组和聊天控件预览 | 设计验收 |

## 2.0 接入

- 皮肤 ID 建议用 `flower-path`。页面根节点加 `.skin-flower-path`；背景遮罩节点用 `.flower-veil`。
- `data-emotion` 可取 `meadow`、`rose`、`sky`、`sun`、`dusk`，仅控制控件强调色，未知值回退草绿。`data-orb-variant` 独立选择球体外观，取值见下表；未设置时保留原图。
- 首页按钮结构：`.flower-orb-wrap > button.flower-orb > .flower-orb-haze + .flower-orb-art + .flower-orb-dew + .flower-orb-label`。前三个节点是装饰，设 `aria-hidden="true"`。程序把真实状态名填入 `.flower-orb-label`，并同步设置按钮的 `aria-label`。
- 点击时调用 `FlowerPathSkin.playBurst(orb, () => navigateToEmotion())`。所有情绪使用同一花开、花瓣飘散转场；约 250 ms 执行回调，约 960 ms 清理。转场层挂在 `document.body`，路由切换时保留 CSS 至转场结束。重复点击被忽略。系统 `prefers-reduced-motion: reduce` 时直接执行回调。
- 可选聊天控件：`.flower-panel`、`.flower-panel-title`、`.flower-chat`、`.flower-bubble--assistant`、`.flower-bubble--user`、`.flower-input-row`、`.flower-input`、`.flower-button`、`.flower-button--quiet`。仅映射视觉，不更改聊天数据与提交逻辑。页面滚动仍由程序基础样式负责。

## 八种固定外观

| 默认情绪 | `data-orb-variant` | 花草球原图扰动 |
| --- | --- | --- |
| 生气 | `angry` | 逆转 12°，略放大，花枝偏右上 |
| 焦虑 | `anxious` | 顺转 7°，略收小，花枝偏左下 |
| 兴奋 | `excited` | 顺转 18°，稍放大，花朵偏上 |
| 疲惫 | `tired` | 逆转 4°，收小并偏下 |
| 烦躁 | `irritable` | 逆转 19°，花枝偏右 |
| 害怕 | `afraid` | 顺转 12°，收小并偏左 |
| 低落 | `low` | 顺转 2°，收小并偏下 |
| 堕落 | `downfall` | 逆转 16°，收小并偏左下 |

所有取值都是固定参数，不在运行时重新生成随机数。八种外观共用约 8 秒的轻漂移和露光移动，以及同一点击转场。默认状态映射见[共用映射](../情绪球变体映射.md)。`irritable` 是设计键，程序当前需为「烦躁」增加独立状态 ID 或显式映射。

底图与花草球使用内置 imagegen 生成，生成提示概要分别为「晨雾野花小径，中央留白，边缘花草，竖屏，无文字」和「透明背景、带露水的立体花草球、中央留白，无文字」。预览是设计验收页，实际 Android WebView 集成仍需程序测试。
