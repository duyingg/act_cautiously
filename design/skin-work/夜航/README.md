# 夜航｜慎行 2.0 第一款皮肤

## 设计概念

深蓝海面留出安静的中部空间。**情绪球与背景使用同一夜海笔触**：球内是潮汐漩涡、青色浪光与稀疏星点，外缘保留柔软的水纹。八种潮纹由原图的固定角度、取景和大小轻微变化产生；待机运动相同，点击时均旋入潮涡。控件使用深色半透明面板、青色主按钮和少量暖金色标题。状态名始终由程序填入。

本文件夹是 **2.0 皮肤设计源文件**。程序包中已有夜航旧版资源；本次新增的八种球体变体尚未同步进入 APK，需按下列约定接入。

## 文件

| 文件 | 用途 |
| --- | --- |
| `assets/night-sea.png` | 全页面共用竖屏背景，生成原图，约 2.15 MB；`cover` 裁切。 |
| `assets/tide-orb.png` | 带透明通道的潮汐球原图，1254×1254；CSS 显示和潮涡转场均使用同一素材。 |
| `skin.css` | 背景、八种球体取向、统一待机动画、聊天气泡、输入框、按钮、潮涡转场及减少动态效果规则。 |
| `skin.js` | `NightVoyageSkin.playBurst(orbElement, onPeak)`，生成统一的潮涡转场并调用切页回调。 |
| `preview/index.html` | 可在浏览器打开的首页、聊天控件和情绪色组预览。 |

## 2.0 对接表

| 控件或阶段 | 对应文件 / 类名 | 程序接入方式 |
| --- | --- | --- |
| 页面背景与全局文字色 | `skin.css` `.skin-night-voyage`、`.night-scrim`；`assets/night-sea.png` | 在皮肤页面根节点加 `skin-night-voyage`，背景层保留 `.night-scrim`。应覆盖整个视口；页面内容独立滚动。 |
| 顶栏、文字操作 | `skin.css` `.night-header`、`.night-brand`、`.night-text-button` | 2.0 的首页/聊天页顶栏映射这些类。 |
| 情绪球及状态名 | `assets/tide-orb.png`；`skin.css` `.night-orb-wrap`、`.night-orb`、`.night-orb-art`、`.night-orb-tide`、`.night-orb-label` | 图片仅绘潮纹，不含文字；程序渲染按钮和状态名。`.night-orb-art` 是必需的装饰节点，设 `aria-hidden`。待机时球体微漂移，潮光慢转。 |
| 情绪配色与球体造型 | `skin.css` 根节点 `data-emotion`、`data-orb-variant` | 原有 5 个色组继续使用；另用 `data-orb-variant` 选择 8 种固定的潮纹取向。两个属性互不依赖，按钮无需新增装饰节点。 |
| 点击转场与切页 | `skin.js` `NightVoyageSkin.playBurst`；`skin.css` `.night-burst-*` | 用户激活球体时调用 `playBurst(orb, () => navigateToEmotion())`。八种造型统一旋入潮涡；回调约 220 ms 执行，动画层 900 ms 后清理。切页时不要卸载全局 CSS。脚本拒绝同一次激活重复触发。 |
| 聊天面板与双方消息 | `skin.css` `.night-panel`、`.night-panel-title`、`.night-chat`、`.night-bubble--assistant`、`.night-bubble--user` | 2.0 聊天组件把现有消息 DOM 映射到对应类；文本仍由程序渲染。 |
| 输入框与按钮 | `skin.css` `.night-input-row`、`.night-input`、`.night-button`、`.night-button--quiet` | 用于聊天输入、发送按钮与可选次级按钮；提交行为由程序保留。 |

## DOM 最小示例

```html
<main class="skin-night-voyage" data-emotion="warm" data-orb-variant="angry">
  <div class="night-scrim" aria-hidden="true"></div>
  <div class="night-orb-wrap">
    <button class="night-orb" type="button">
      <span class="night-orb-art" aria-hidden="true"></span>
      <span class="night-orb-tide" aria-hidden="true"></span>
      <span class="night-orb-label">生气</span>
    </button>
  </div>
</main>
```

先加载 `skin.css`，再加载 `skin.js`；资源路径以皮肤文件夹为根，CSS 内背景 URL 已写为 `./assets/night-sea.png`。若 2.0 有 CSP，需要允许同源 CSS、JS 和 PNG。皮肤只读 UI，不读写聊天记录或用户图片。

## 动效与检查

- 待机：球体约 8.2 秒微幅漂移，潮光约 13 秒缓慢旋转。
- 点击：统一潮涡旋拢；约 220 ms 时触发切页。

## 八种情绪球外观

| 造型键 | 原潮汐球的固定扰动 |
| --- | --- |
| `angry` | 逆时针 13°，略放大，潮峰偏右上 |
| `anxious` | 顺时针 8°，潮纹偏左下 |
| `excited` | 顺时针 19°，略放大，亮浪偏上 |
| `tired` | 逆时针 5°，略收小，潮纹偏下 |
| `irritable` | 逆时针 20°，潮峰偏右 |
| `afraid` | 顺时针 13°，略收小，潮纹偏左 |
| `low` | 顺时针 2°，潮纹偏下 |
| `downfall` | 逆时针 18°，潮纹偏左下 |

八种造型共用约 8.2 秒的球体微漂移、约 13 秒的潮光旋转和潮涡点击转场。参数固定，不会每次进入时重新随机取值。默认情绪对应关系见[共用映射](../情绪球变体映射.md)。

系统设置 `prefers-reduced-motion: reduce` 时待机停止、点击动效跳过并立即切页。2.0 接入后仍需检查长状态名、窄屏、软键盘与 WebView 性能。
