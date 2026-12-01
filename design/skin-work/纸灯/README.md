# 纸灯｜慎行 2.0 第二款皮肤

## 设计概念

暖白纸张、银杏影子与浅杏色水彩组成背景。**情绪球由折叠银杏纸叶围成**，外缘有叶片起伏，中央留出安静的透光区域给情绪文字。八种外观轻微调整原纸叶的折向、取景及纸芯剪影；待机和点击时的纸叶舒展动作完全相同。聊天控件采用奶油色卡片、浅色气泡和陶土色按钮。状态名与聊天文字始终由程序填入，背景不含文字。

本文件夹是 2.0 皮肤设计源文件。程序包中已有纸灯旧版资源；本次新增的八种球体变体尚未同步进入 APK，需按下列约定接入。

## 文件清单

| 文件 | 内容 |
| --- | --- |
| `assets/paper-ginkgo.png` | 941×1672 竖屏纸纹银杏底图，约 2.49 MB。 |
| `assets/ginkgo-fold-orb.png` | 带透明通道的折叠银杏纸叶球原图，1254×1254；中心透明，由 CSS 填入情绪色内芯。 |
| `skin.css` | 背景、纸灯球、统一待机动效、情绪色组、聊天气泡、输入框、按钮、纸叶舒展转场、减少动态效果。 |
| `skin.js` | `PaperLanternSkin.playBurst(orbElement, onPeak)`，将纸叶球分成 8 组花瓣片并在亮光峰值触发切页。 |
| `preview/index.html` | 独立首页和聊天控件预览，可切换五个色组。 |

## 控件与文件对接

| 2.0 控件 / 事件 | 文件与选择器 | 接入动作 |
| --- | --- | --- |
| 页面背景与基础文字 | `skin.css` `.skin-paper-lantern`、`.paper-veil`；`assets/paper-ginkgo.png` | 页面根节点加 `skin-paper-lantern`，保留一层 `.paper-veil`；底图使用 `cover`。 |
| 顶栏和文字按钮 | `skin.css` `.paper-header`、`.paper-brand`、`.paper-text-button` | 把首页和聊天页顶栏映射到对应类。 |
| 情绪球与状态名 | `assets/ginkgo-fold-orb.png`；`skin.css` `.paper-orb-wrap`、`.paper-orb`、`.paper-orb-center`、`.paper-orb-art`、`.paper-orb-light`、`.paper-orb-label` | 纸叶图没有文字和中心填色。程序用真实按钮与文本填入状态名；三个装饰节点设 `aria-hidden`。纸叶的轻微舒张由 CSS 运行。 |
| 情绪配色与球体造型 | `skin.css` 根节点 `data-emotion`、`data-orb-variant` | 原有 5 个色组继续使用；另用 `data-orb-variant` 选择 8 种纸叶取向及纸芯剪影。两个属性互不依赖，按钮无需新增装饰节点。 |
| 点击转场和切页 | `skin.js` `PaperLanternSkin.playBurst`；`skin.css` `.paper-burst-*` | 用户激活球体时调用 `playBurst(orb, () => navigateToEmotion())`。八种造型统一使用纸叶舒展转场；约 260 ms 调用切页回调，920 ms 清理动画层。同一球正在转场时不重复触发。 |
| 聊天区域与消息 | `skin.css` `.paper-panel`、`.paper-panel-title`、`.paper-chat`、`.paper-bubble--assistant`、`.paper-bubble--user` | 将 2.0 原有聊天 DOM 映射到这些类，不改变消息存储与发送逻辑。 |
| 输入框与按钮 | `skin.css` `.paper-input-row`、`.paper-input`、`.paper-button`、`.paper-button--quiet` | 应用于输入、发送及可选次级操作；提交事件仍由程序处理。 |

## 最小 DOM

```html
<main class="skin-paper-lantern" data-emotion="warm" data-orb-variant="angry">
  <div class="paper-veil" aria-hidden="true"></div>
  <div class="paper-orb-wrap">
    <button class="paper-orb" type="button">
      <span class="paper-orb-center" aria-hidden="true"></span>
      <span class="paper-orb-art" aria-hidden="true"></span>
      <span class="paper-orb-light" aria-hidden="true"></span>
      <span class="paper-orb-label">生气</span>
    </button>
  </div>
</main>
```

加载 `skin.css` 和 `skin.js`；CSS 背景路径相对皮肤目录为 `./assets/paper-ginkgo.png`。转场层挂到 `document.body`，路由切换时不要立即卸载皮肤 CSS。若 2.0 使用 CSP，请允许同源 CSS、JS 和 PNG。皮肤不读写聊天记录或用户背景。

## 验证要点

- 纸叶以约 6.8 秒周期微幅舒张，内芯柔光以约 8 秒周期缓慢移动，无快速闪烁。
- 点击统一使用纸叶舒展，约 260 ms 调用切页；动画 920 ms 后清理。

## 八种情绪球外观

| 造型键 | 原纸叶和纸芯的固定扰动 |
| --- | --- |
| `angry` | 纸叶逆转 14°，纸芯略扩张且不对称 |
| `anxious` | 纸叶顺转 7°，纸芯稍偏左 |
| `excited` | 纸叶顺转 17°，纸芯略扩张 |
| `tired` | 纸叶逆转 5°，纸芯稍缩小、下沉 |
| `irritable` | 纸叶逆转 19°，纸芯稍偏右 |
| `afraid` | 纸叶顺转 12°，纸芯收小、偏左 |
| `low` | 纸叶顺转 2°，纸芯收小、下沉 |
| `downfall` | 纸叶逆转 11°，纸芯下沉 |

八种造型共用约 6.8 秒的纸叶呼吸、约 8 秒的透光移动和纸叶舒展点击转场。参数固定，不会每次进入时重新随机取值。默认情绪对应关系见[共用映射](../情绪球变体映射.md)。

系统设置 `prefers-reduced-motion: reduce` 时待机停止、点击动效跳过并立即切页。2.0 接入后仍需检查窄屏、长状态名和 WebView 性能。
