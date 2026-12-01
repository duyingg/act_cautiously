# 三思而后行 · Act Cautiously

在情绪与行动之间，留一点思考的时间。

一款在本机使用的 Android 情绪自省应用。选择当下的情绪，读一读留给自己的警示词，再通过连续的「为什么」梳理想法。

[下载 Android 安装包](https://github.com/duyingg/act_cautiously/releases/latest) · [更新记录](CHANGELOG.md) · [反馈问题](https://github.com/duyingg/act_cautiously/issues)

![Android 8.0+](https://img.shields.io/badge/Android-8.0%2B-3DDC84?logo=android&logoColor=white)
![Version](https://img.shields.io/badge/version-1.3.28-blue)
![Code license MIT](https://img.shields.io/badge/code_license-MIT-green)

## 界面预览

<p>
  <img src="docs/images/home.png" alt="首页情绪球" width="30%">
  <img src="docs/images/emotion.png" alt="情绪警示词与连续为什么提问" width="30%">
  <img src="docs/images/settings.png" alt="设置页" width="30%">
</p>

## 功能

- **八种默认情绪**。生气、焦虑、兴奋、疲惫、烦躁、害怕、低落、堕落，支持新增、改名、编辑和隐藏。
- **写给自己的话**。每种情绪可保存自定义文字、警示词与搜索关键词。
- **连续追问为什么**。从「你想要做什么？」开始，依据上一次回答继续提问，在本机按常见中文词语调整句式。
- **搜索与隐藏入口**。隐藏状态在浏览时通过搜索进入，也能在编辑列表直接修改。隐藏功能只控制入口。
- **复盘记录**。查看情绪使用次数、已记录的解决结果和自己的复盘笔记，支持清空。
- **十款皮肤**。夜航、纸灯、墨夜、苔石、云栖、夜窗、茶庭、花径、星核、澄礁，配有情绪球和动效。
- **外观与操作设置**。字号实时预览、滑动灵敏度、左右手模式、点击与切换动效，可选择共用背景或情绪专属背景并调整色彩。
- **备份与恢复**。导出状态树，或连同复盘记录一起导出 JSON，支持旧版备份迁移和导入回退。

社区页已预留，目前显示本机警示词及未开放状态。其他用户内容、快捷应用和分享尚待社区服务接入。

## 安装与使用

在 [Releases](https://github.com/duyingg/act_cautiously/releases/latest) 下载 APK，支持 Android 8.0 及以上。当前版本为 **v1.3.28**，应用 ID 为 `cn.shenxing.app`。当前提供 Android 安装包。

升级时覆盖安装即可。请先导出备份并保管，卸载应用会清除本机内容。用户选择的背景图片独立保存在本机，JSON 备份包含状态树与所选复盘数据。

| 页面 | 操作 |
| --- | --- |
| 首页 | 左右滑动选择情绪，点击情绪球进入 |
| 搜索 | 首页下滑进入，在搜索页上滑返回首页 |
| 复盘 | 首页上滑进入，在复盘页下滑返回首页 |
| 情绪页 | 输入并提交回答，继续追问为什么，右上角进入编辑 |
| 编辑 | 修改文字和隐藏状态，点「完成」保存，输入过程会保留草稿 |
| 社区占位页 | 复盘页左右滑动进入，横向滑动返回复盘 |

## 数据

状态文字、复盘记录、草稿和自选背景保存在本机。应用无需注册，Android 清单未申请网络权限。应用使用 WebView 加载内置页面，中文句式判断在本机完成。

状态树可导出为 JSON。升级时保留自写内容，迁移补齐默认情绪与空白警示词，用户主动删除的状态在迁移完成后会保持删除。

## 从源码构建

当前构建脚本面向 Windows，需要以下环境。

- JDK 21
- Android SDK Platform 36 和 Build Tools 36.0.0
- PowerShell

克隆后运行以下命令，将参数替换为本机依赖路径。

```powershell
git clone https://github.com/duyingg/act_cautiously.git
cd act_cautiously
.\build.ps1 -SdkPath 'D:\Dependencies\Android\Sdk' -JavaPath 'C:\Program Files\Java\jdk-21'
```

输出文件为 `build/shenxing-v1.3.28.apk`。

发布签名文件由维护者本机保存。首次自行构建时，脚本会生成本机开发签名文件 `prototype.keystore`。自行构建的 APK 使用独立签名，安装到已安装官方版本的设备时，需要为签名差异安排数据备份与安装。签名文件已由 `.gitignore` 排除。

可直接在现代浏览器打开 `assets/index.html` 预览网页界面。浏览器预览通过 localStorage 保存数据，Android 原生文件交互由 `Native` 桥接实现。

## 项目结构

| 路径 | 用途 |
| --- | --- |
| `assets/` | WebView 页面、交互逻辑、树模型、句式判断和皮肤运行资源 |
| `src/` | Android 原生外壳、文件选择、导入导出与本机存储桥接 |
| `res/` | Android 图标及样式资源 |
| `design/` | 皮肤设计源文件、对接文档及历史素材 |
| `docs/` | 产品、美术、架构说明及截图 |
| `tests/` | 数据逻辑与浏览器回归测试 |
| `build.ps1` | 资源打包、编译及 APK 签名脚本 |

皮肤配色与动效由独立的 CSS、JavaScript 实现，`integration.css` 负责接入应用页面。涉及视觉冲突时，以美术确认的设计与资源为准。

## 验证与贡献

数据逻辑测试使用 Node.js，可运行以下命令。

```powershell
node tests/engine.test.js
node tests/tree.test.js
node tests/why.test.js
```

浏览器测试需要本机可用的 Playwright 与 Microsoft Edge。现有测试通过本机 Edge 可执行文件启动浏览器，使用其他安装路径时需调整测试中的 `executablePath`。

重点回归项包括 `page-polish.test.js`、`maintenance.test.js`、`hidden-editor-and-cleanup.test.js`、`editor-touch-scroll.test.js` 和 `default-warnings-community.test.js`。Android 软键盘、系统文件选择器与设备生命周期需要真机验证。

欢迎提交 Issue 和 Pull Request。反馈界面问题时请附上版本、皮肤、设备型号及复现步骤。

## 许可证

程序代码、构建脚本、测试和技术文档采用 [MIT](LICENSE) 许可证。皮肤插画、背景、图标和设计稿的授权范围见 [NOTICE](NOTICE)。

## 维护文档

- [程序架构与代码功能交接](docs/三思而后行-程序架构与代码功能交接.md)
- [程序美术规范](docs/慎行-程序美术规范.md)
- [运营交接手册](docs/慎行-运营交接手册.md)

部分交接文档保留历史版本内容，当前功能请以本 README、更新记录与实际程序为准。

