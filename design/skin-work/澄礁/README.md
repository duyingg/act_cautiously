# 澄礁｜慎行 2.0 海洋皮肤

## 设计

透光的浅海珊瑚礁构成背景；情绪球是一枚贝壳托起的珍珠。它与「夜航」的深夜海潮漩涡在光线、材质、轮廓和点击转场上明确区分。界面控件使用半透明贝白色面板、海玻璃蓝绿按钮与低饱和珊瑚点色。

八种默认情绪只对贝珠原图的固定取向、位置、大小和珍珠柔光作小幅扰动。同一皮肤的待机与点击运动完全相同，没有按情绪增加线纹或切换动效。本文件夹是 2.0 皮肤设计源文件，尚未同步进入 Android 软件包。

## 文件与控件

| 文件 | 内容 | 程序对应控件 |
| --- | --- | --- |
| `assets/sunlit-reef.png` | 竖屏透光珊瑚礁底图 | 页面背景 `.skin-clear-reef` |
| `assets/pearl-shell.png` | 带透明通道的贝壳与珍珠原图 | 首页 `.reef-orb-art` 与点击淡出 |
| `skin.css` | 8 种静态外观、统一待机和气泡转场、5 组控件配色 | 页面根节点、球体、聊天、输入框和按钮 |
| `skin.js` | `ClearReefSkin.playBurst(orb, onPeak)` | 点击球体后生成珠心涟漪和上浮气泡 |
| `preview/index.html` | 8 种外观、配色与控件预览 | 设计验收 |

## 2.0 对接

- 皮肤 ID 建议用 `clear-reef`。页面根节点加 `.skin-clear-reef`，背景遮罩为 `.reef-veil`。
- `data-emotion` 可取 `reef`、`coral`、`lagoon`、`sand`、`lilac`，仅控制强调色和珍珠柔光；未知值回退礁湖蓝绿。`data-orb-variant` 独立控制固定外观，未知值显示原图。
- 首页按钮结构：`.reef-orb-wrap > button.reef-orb > .reef-orb-art + .reef-pearl-glow + .reef-orb-label`。前两个节点设 `aria-hidden="true"`；程序把状态名填入 `.reef-orb-label` 并同步设置按钮的 `aria-label`。图片本身不含文字。
- 点击球体时调用 `ClearReefSkin.playBurst(orb, () => navigateToEmotion())`。八种情绪均使用同一贝珠淡出、珠心涟漪与气泡上浮转场；约 270 ms 执行回调，约 980 ms 清理动画层。转场层挂在 `document.body`，路由切换后应保留 CSS 至清理。重复激活被忽略，`prefers-reduced-motion: reduce` 时立即执行回调。
- 可选控件映射：`.reef-panel`、`.reef-panel-title`、`.reef-chat`、`.reef-bubble--assistant`、`.reef-bubble--user`、`.reef-input-row`、`.reef-input`、`.reef-button`、`.reef-button--quiet`。文本、提交与页面滚动仍由程序基础逻辑负责。

## 八种固定外观

| 默认情绪 | `data-orb-variant` | 贝珠原图扰动 |
| --- | --- | --- |
| 生气 | `angry` | 逆转 8°，略放大，珠光偏左 |
| 焦虑 | `anxious` | 顺转 5°，略收小，珠光偏右 |
| 兴奋 | `excited` | 顺转 9°，稍放大，珠光偏上 |
| 疲惫 | `tired` | 逆转 3°，收小并偏下 |
| 烦躁 | `irritable` | 逆转 10°，贝缘偏右 |
| 害怕 | `afraid` | 顺转 8°，收小并偏左 |
| 低落 | `low` | 顺转 1°，收小并偏下 |
| 堕落 | `downfall` | 逆转 7°，收小并偏左下 |

所有扰动均为固定参数，不在运行时重新抽取随机数。八种外观共用约 8.4 秒的水下轻摇与珍珠光影呼吸，以及同一点击转场。默认状态映射见[共用映射](../情绪球变体映射.md)。`irritable` 是设计键，程序当前需为「烦躁」增加独立状态 ID 或显式映射。

底图与贝珠由内置 imagegen 生成，提示概要分别为「阳光穿过浅海珊瑚礁、中央留白、竖屏、无文字」和「透明背景、开口贝壳托起大珍珠、珍珠中央可放状态名、无文字」。预览是设计验收页，实际 Android WebView 接入仍需程序测试。
