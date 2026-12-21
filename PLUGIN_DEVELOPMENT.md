<!-- 由主项目 scripts/sync-public-docs.js 生成，请勿直接编辑此副本。 -->

# Moozi 桌面端第三方插件开发指南

本指南面向不使用应用源码、只写插件包的开发者。照着本文可以从零做出一个可安装、可调试、可发布的插件。

- 适用端：桌面端（`apps/desktop`）。移动端没有插件机制。
- 宿主：Electron + Vue 3。插件运行在主窗口渲染进程里，通过 `window.Vue` 使用 Vue，**不要自己打包 Vue**。
- 相关文档：主题开发见 `https://github.com/Li-Juan-Siwei/Moozi-themes/blob/main/THEME_README.md`；插件分发仓见 `README.md`；主题分发仓见 `https://github.com/Li-Juan-Siwei/Moozi-themes/blob/main/README.md`。

---

## 目录

1. [插件形态：后台插件与可见插件](#1-插件形态后台插件与可见插件)
2. [安装目录与加载流程](#2-安装目录与加载流程)
3. [快速开始](#3-快速开始)
4. [插件包结构与 manifest](#4-插件包结构与-manifest)
5. [后台插件](#5-后台插件)
6. [可见插件：标题栏模块](#6-可见插件标题栏模块)
7. [可见插件：右侧边栏模块与主页组件](#7-可见插件右侧边栏模块与主页组件)
8. [全局 API 参考](#8-全局-api-参考)
9. [权限与安全](#9-权限与安全)
10. [读写应用数据](#10-读写应用数据)
11. [界面规范](#11-界面规范)
12. [调试与热重载](#12-调试与热重载)
13. [打包与发布](#13-打包与发布)
14. [兼容性与升级](#14-兼容性与升级)
15. [参考位置](#15-参考位置)

---

## 1. 插件形态：后台插件与可见插件

从用户能否看到入口，插件分两类。

### 1.1 后台插件

`manifest.location = "background"`

- 没有标题栏按钮、没有面板，也没有右侧栏入口。
- 插件脚本在**启用时执行一次**，适合做 CSS 增强、DOM 观察、全局命令、数据后台处理。
- 可以有「设置」面板：在 `registerPluginModule` 里传 `settingsComponent`，用户从「设置 → 集市 → 已下载」点齿轮打开。
- 停用/卸载/热重载时，宿主会摘掉 `style.css`、注销注册的模块/命令，并执行你用 `window.registerPluginCleanup()` 登记的清理函数。
- 典型例子：`heading-numbers`（标题序号）、`bullet-threading`（列表穿线）、`list-view`（列表视图）、`desk-widget`（桌面便签增强）。

### 1.2 可见插件

可见插件有三种挂载位置，代码写法相同，只是 manifest 的 `location` 不同。

| 形态 | `location` | 入口按钮 | 面板位置 | 组件挂载时机 |
| --- | --- | --- | --- | --- |
| 标题栏模块 | `"titleBar"`（默认） | 标题栏模块按钮 | 主面板（替换日记/仓库等主内容） | 应用启动时**全部已启用的标题栏插件都会被挂载**，切换模块只切 `v-show` |
| 右侧边栏模块 | `"rightPanel"` | 右侧栏顶部按钮条（开启停靠栏后移入窗口右缘） | 右侧边栏面板 | 首次点击该按钮时才挂载，之后保活 |
| 主页组件 | `"dashboard"` | 主页右上角「组件」菜单里勾选显示 | 主页画布上的一张卡片 | 主页打开时挂载；宿主负责卡片外壳/拖拽/缩放，插件只渲染内容 |

三条重要约束：

- **标题栏插件的组件会在启动时全部挂载**。不要在 `setup`/`onMounted` 里做重活；大数据加载放在按钮首次打开后（例如监听面板激活状态），或按需懒加载。
- **右侧栏面板宽度有限（约 320–400px）**。根元素要能纵向滚动（`height: 100%; overflow: auto`），不要依赖宽屏布局。
- **主页组件的尺寸由用户决定**（默认约三分之一宽，可拖动/缩放）。不要假设宽度，也不要写 `position: fixed` 或全屏浮层；主页是启动首屏，刷新间隔建议 ≥ 1 分钟、页面隐藏时暂停。

### 1.3 其他扩展点

- **游戏子插件**：`manifest.category = "game"`，通过 `window.registerGamePlugin()` 注册，显示在「益智」模块的标签页里。当前市场不单独上架第三方游戏，属于内置/高级用法。
- **主题**：`manifest.category = "theme"`，只有 `manifest.json + style.css`，不改 JS，见 `https://github.com/Li-Juan-Siwei/Moozi-themes/blob/main/THEME_README.md`。
- **命令**：任何形态的插件都可以用 `window.registerPluginCommand()` 往 Ctrl+K 命令面板加命令。
- **自定义卡片类型**：插件可以用 `window.registerCardType()` 注册自己的卡片类型（宿主不再内置该类型），见「8.5 registerCardType」。
- **编辑器读写**：后台插件可以通过 window 事件读取当前选区、在光标处插入纯文本（语音朗读/听写一类功能的落点），见「5.3 编辑器读写」。
- **音频转写器**：后台插件用 `window.registerAudioTranscriber()` 注册后，编辑器音频块的工具栏会出现「转文字」按钮，见「5.4 音频转写器」。
- **朗读器（TTS）**：后台插件用 `window.registerTtsProvider()` 注册后，文萃等内置模块的「朗读」按钮优先使用它，见「5.5 TTS 朗读器」。
- **化学结构编辑器**：宿主内置「化学结构」块和 `/化学结构` 斜杠菜单；后台插件用 `window.registerChemistryEditor()` 注册可视化编辑器（如 Ketcher），见「5.7 化学结构编辑器」。
- **附件预览器**：后台插件用 `window.registerAttachmentPreviewer()` 注册后，附件卡片遇到 `extensions` 里的扩展名就用插件组件渲染（如 DXF / DWG 图纸），见「5.8 附件预览器」。

### 1.4 能力边界

插件可以：加模块面板、加右侧栏面板、加主页卡片、加命令、加游戏页、注册自定义卡片类型（`registerCardType`）、改 CSS、监听数据事件、经权限调用卡片/标签/随记/文件/媒体/AI 等 IPC。

插件不能：注册新的编辑器块、往编辑器工具栏/右键菜单塞按钮、改主进程代码、注册全局快捷键（主进程能力不对插件开放）。卡片类型只能走 `registerCardType` 注册，不能用 DOM 注入伪造类型；需要编辑器块这类能力时应向宿主提需求。

---

## 2. 安装目录与加载流程

### 2.1 安装目录

插件和主题都装在**存储根的共享目录**下，不是旧文档里的 `~/Documents/moozi/plugins`。

| 场景 | 存储根 | 插件目录（中文文件夹命名） |
| --- | --- | --- |
| 正式安装版 | `~/Documents/moozi-note` | `<存储根>/共享/插件/<插件ID>/` |
| 开发版（未打包） | `~/Documents/moozi-dev-note` | `<存储根>/共享/插件/<插件ID>/` |

- 文件夹命名跟随「文件夹命名语言」：繁体为 `共享/外掛`，英文为 `Shared/plugins`。
- 如果用户在设置里改过存储根，以实际存储根为准。
- `installed.json` 也在插件目录里：`<存储根>/共享/插件/installed.json`，它是**全局**的，所有工作空间共用一份。

### 2.2 启用状态按工作空间独立

`installed.json` 只记录「装没装」。某个工作空间里是否启用，存在该空间的 `配置/偏好.json` 的 `prefs.plugins.disabled` 数组里（界面上的开关会自动维护，不要手改）。

因此同一个插件在 A 空间启用、B 空间停用是正常状态。

### 2.3 加载流程

1. 读取 `installed.json`，跳过 `enabled: false` 和当前空间停用的插件。
2. 读取插件目录下的 `manifest.json`，取 `entry`（默认 `main.js`）和 `permissions`。
3. 注入 `style.css`（如果存在）。
4. 用包裹函数执行入口 JS：
   - `window.electronAPI` 和裸写的 `electronAPI` 被替换成按 `permissions` 过滤后的受限副本；
   - `window.Vue`、`window.registerPluginModule` 等注册函数可用；
   - 未声明的权限对应的方法在副本上不存在，调用会得到 `undefined`。
5. 插件调用注册函数后，模块/命令/游戏进入宿主注册表。

### 2.4 停用与热重载

- 主进程监听插件目录（递归，500ms 防抖）。目录内文件变化会通知渲染进程重新加载全部外部插件。
- 停用一个插件时：执行 `registerPluginCleanup` 登记的清理函数 → 摘 `style.css` → 注销模块/游戏/命令。
- 修改 `style.css` 或 `main.js` 后通常 1 秒内生效，不需要重启应用；改主进程/preload 才需要重启。

---

## 3. 快速开始

推荐从模板开始：`templates/`。

- 可见插件模板：`templates/visible-plugin/`
- 后台插件模板：`templates/background-plugin/`
- 同步脚本：`templates/dev-sync.js`

### 3.1 复制模板

把模板目录复制成你的插件目录，目录名就是插件 ID（建议 kebab-case，如 `my-plugin`）。然后修改：

- `manifest.json`：`name`、`version`、`description`、`author`、`icon`、`location`；
- `main.js`：注册 key、label、组件；
- `style.css`：插件样式。

### 3.2 放进安装目录

以正式安装版、中文文件夹命名为例（PowerShell）：

```powershell
$plugins = Join-Path $HOME "Documents\moozi-note\共享\插件"
New-Item -ItemType Directory -Force -Path (Join-Path $plugins "my-plugin")
Copy-Item .\manifest.json, .\main.js, .\style.css (Join-Path $plugins "my-plugin")
```

Bash（macOS / Git Bash）：

```bash
plugins="$HOME/Documents/moozi-note/共享/插件"
mkdir -p "$plugins/my-plugin"
cp manifest.json main.js style.css "$plugins/my-plugin/"
```

注意：

- 不要把 `~` 写在双引号里（`"~/Documents/..."` 不会展开）。
- 开发版把 `moozi-note` 换成 `moozi-dev-note`；英文文件夹命名用 `Shared/plugins`。
- `dev-sync.js` 会按 `folder-language.json` 自动解析目录，可以省掉手动复制。

### 3.3 登记 installed.json

只复制文件、不登记，应用不会加载。编辑 `<存储根>/共享/插件/installed.json`，在 `plugins` 数组里追加：

```json
{
  "plugins": [
    {
      "id": "my-plugin",
      "installedAt": 1756972800000,
      "enabled": true
    }
  ]
}
```

保存后目录监听通常会触发自动重载；如果没反应，重启应用。之后到「设置 → 集市 → 已下载」确认开关是打开的。

> 通过「集市」安装的插件会自动登记，不需要手写 `installed.json`。手写只用于本地开发/离线分发。

### 3.4 验证

1. 打开开发者工具（`Ctrl+Shift+I`）。
2. Console 里应看到 `[Plugin] 外部插件加载成功: my-plugin`。
3. 标题栏插件：标题栏出现按钮，点击打开主面板。
4. 右侧栏插件：右侧栏按钮条出现按钮。
5. 后台插件：没有入口，检查它改的 CSS 属性/命令面板/设置齿轮是否生效。

如果没出现，对照第 12 节逐项排查。

---

## 4. 插件包结构与 manifest

### 4.1 目录结构

```
my-plugin/
├── manifest.json   # 必须
├── main.js         # 入口，文件名以 manifest.entry 为准，默认 main.js
├── README.md       # 必须；集市详情「介绍」直接渲染该文件
└── style.css       # 可选；存在就会被注入
```

- 目录名必须等于插件 ID，也是 `installed.json` 里的 `id`。
- 每个插件目录必须包含 `README.md`：写清用途、命令/入口、设置项与限制。集市详情页「介绍」直接渲染它；缺少时只能回退为自动生成的安装步骤。发布时 `publish.js` 会把它一起拷到分发仓。
- 一个插件只能有一个入口文件；不要依赖相对路径加载 JS 模块（入口是整段执行的，不是 ES module）。
- `style.css` 里可以用相对路径引用同目录资源（CSS 由 `file://` 加载）；JS 里没有可靠的自身目录路径，需要图片时用 data URL 或远程 URL。

### 4.2 manifest 字段

| 字段 | 必填 | 类型 | 说明 |
| --- | --- | --- | --- |
| `name` | 是 | string | 显示名称 |
| `version` | 是 | string | 版本号；更新必须提升，应用靠版本差异提示更新 |
| `description` | 否 | string | 集市/已下载卡片上的描述 |
| `author` | 否 | string | 作者 |
| `icon` | 否 | string | 16×16 SVG 字符串；标题栏/右侧栏按钮使用，后台插件可省略 |
| `entry` | 否 | string | 入口文件名，默认 `main.js` |
| `category` | 否 | `module` \| `game` \| `theme` | 默认 `module`；`theme` 见主题指南 |
| `location` | 否 | `titleBar` \| `rightPanel` \| `dashboard` \| `background` | 默认 `titleBar`；非法值按 `titleBar` |
| `dependencies` | 否 | string[] | 依赖的插件 ID；市场安装时自动递归安装 |
| `permissions` | 否 | string[] | 权限 key 列表，见第 9 节；默认 `[]` |
| `modes` | 否 | string[] | 仅主题：`["light"]` / `["dark"]` / 两者 |
| `preview` | 否 | object | 仅主题：集市卡片的配色预览 |

`location` 只对 `category: "module"` 有意义。`background` 没有按钮和面板；`titleBar`/`rightPanel`/`dashboard` 是三类可见插件（主页组件挂载在主页画布，见 7.2）。

### 4.3 manifest 示例

后台插件：

```json
{
  "name": "我的后台插件",
  "version": "1.0.0",
  "description": "在后台增强编辑器显示。作为后台增强模块运行，安装启用后自动生效。",
  "author": "Your Name",
  "category": "module",
  "icon": "",
  "entry": "main.js",
  "location": "background",
  "permissions": []
}
```

标题栏插件：

```json
{
  "name": "我的插件",
  "version": "1.0.0",
  "description": "一个标题栏模块。安装后可在模块自定义显示中启用。",
  "author": "Your Name",
  "category": "module",
  "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" fill=\"currentColor\" viewBox=\"0 0 16 16\"><path d=\"...\"/></svg>",
  "entry": "main.js",
  "permissions": []
}
```

右侧栏插件：与标题栏相同，加一行 `"location": "rightPanel"`。

主页组件：与标题栏相同，加一行 `"location": "dashboard"`，描述以「安装后可在主页组件中启用。」结尾（见 7.2）。

`icon` 必须是完整 SVG 字符串（带 `xmlns`、`viewBox`、`width/height`），颜色用 `currentColor` 以跟随主题。空字符串会让按钮图标区域为空。

### 4.4 版本与依赖

- 每次发布更新都要提升 `version`，否则「已下载」不会显示更新。
- `dependencies` 只写插件 ID，不要写版本范围；宿主按 ID 递归安装。
- 依赖插件的权限会在安装确认弹窗里一起展示。

---

## 5. 后台插件

后台插件没有按钮和面板，入口脚本执行即生效。适合做「纯视觉增强 + 设置面板 + 清理」这一类。

### 5.1 完整示例

`manifest.json`：

```json
{
  "name": "我的后台插件",
  "version": "1.0.0",
  "description": "给标题加一个自定义标记。作为后台增强模块运行，安装启用后自动生效。",
  "author": "Your Name",
  "category": "module",
  "icon": "",
  "entry": "main.js",
  "location": "background",
  "permissions": []
}
```

`main.js`：

```js
(function () {
  "use strict";

  const { h, ref, onMounted } = window.Vue;
  const ATTR = "data-my-plugin";
  const SETTINGS_KEY = "settings";

  const DEFAULTS = { enabled: true };

  function normalize(raw) {
    return { ...DEFAULTS, ...(raw && typeof raw === "object" ? raw : {}) };
  }

  async function loadAndApply() {
    let settings = DEFAULTS;
    try {
      const res = await electronAPI.loadModuleData(SETTINGS_KEY);
      if (res && res.success) settings = normalize(res.data);
    } catch {
      /* 读取失败保持默认 */
    }
    document.documentElement.toggleAttribute(ATTR, !!settings.enabled);
  }

  // 设置面板保存后通过 window 事件通知主逻辑（两者在同一窗口）
  window.addEventListener("my-plugin:settings-changed", loadAndApply);

  // 工作空间切换后重新读取本空间的设置（插件数据按空间隔离）
  window.addEventListener("workspace-changed", loadAndApply);

  // 停用/卸载/热重载时执行：撤销监听器、定时器、MutationObserver、DOM 属性
  if (window.registerPluginCleanup) {
    window.registerPluginCleanup(() => {
      window.removeEventListener("my-plugin:settings-changed", loadAndApply);
      window.removeEventListener("workspace-changed", loadAndApply);
      document.documentElement.removeAttribute(ATTR);
    });
  }

  const Settings = {
    name: "MyPluginSettings",
    setup() {
      const enabled = ref(true);
      onMounted(async () => {
        try {
          const res = await electronAPI.loadModuleData(SETTINGS_KEY);
          if (res && res.success) enabled.value = normalize(res.data).enabled;
        } catch {
          /* 保持默认 */
        }
      });
      const save = async () => {
        await electronAPI.saveModuleData(SETTINGS_KEY, { enabled: enabled.value });
        window.dispatchEvent(new CustomEvent("my-plugin:settings-changed"));
      };
      return { enabled, save };
    },
    render() {
      return h("div", { class: "my-plugin-settings" }, [
        h("label", {}, [
          h("input", {
            type: "checkbox",
            checked: this.enabled,
            onChange: (e) => {
              this.enabled = e.target.checked;
              this.save();
            },
          }),
          " 启用标记",
        ]),
      ]);
    },
  };

  window.registerPluginModule({
    key: "my-plugin",
    label: "我的后台插件",
    icon: "",
    location: "background",
    // background 不会渲染面板，但 component 是必填项，传一个空壳
    component: { name: "MyPluginStub", render: () => null },
    settingsComponent: Settings,
  });

  loadAndApply();
})();
```

`style.css`：

```css
html[data-my-plugin] .ProseMirror h1::before {
  content: "◆";
  margin-right: 4px;
  color: var(--primary-color);
}
```

### 5.2 后台插件的生命周期

- 脚本在启用时执行；停用时样式被摘除、注册被注销、清理函数被执行。
- 重新启用会重新执行脚本。**所有副作用必须可重复执行且能被清理**，否则监听器/定时器会叠加。
- 清理函数后登记的先执行；异步任务请自己保存取消句柄。
- 如果宿主版本较旧没有 `registerPluginCleanup`，用 `if (window.registerPluginCleanup)` 做特性检测。

### 5.3 编辑器读写（读选区 / 插入文字）

后台插件不持有编辑器实例，做「朗读选中文字」「语音输入」这类功能时通过两个 window 事件读写**最近聚焦且可见**的编辑器：多实例共存（主面板/右侧栏/白板便签）时只有最后聚焦的那个响应，被 `v-show` / 折叠面板隐藏的编辑器不响应。两个事件都是同步派发，调用方直接从 `detail` 取结果。

| 事件 | `detail` 入参 | 宿主回填 | 说明 |
| --- | --- | --- | --- |
| `plugin-editor-selection-text` | 无（传 `{}` 即可） | `text`（string）、`cardId`（string/number/null）、`blockText`（string）、`start`/`end`（number）、`rect`（`{left,top,right,bottom}` 或 null） | 当前选区文字；`blockText` + `start/end` 是选区所在文本块的上下文（跨块选区时为空），`rect` 是选区在视口中的矩形，供查词弹窗定位 |
| `plugin-editor-insert-text` | `text`（string） | `inserted`（boolean） | 在光标处插入**纯文本**（替换当前选区）；没有可用编辑器/插入位置不接受文本时为 `false` |
| `plugin-editor-create-blank` | `hint`（string，可选）、`revealed`（boolean，可选） | `created`（boolean）、`count`（number）、`reason`（string） | 把当前选区文字包成挖空节点（隐藏原文，点击/悬停显示）；`hint` 为隐藏时显示的提示 |
| `plugin-editor-remove-blank` | `all`（boolean，可选） | `removed`（number）、`reason`（string） | 把选区里的挖空还原为文字；`all: true` 时还原全篇 |

- 挖空只在**同一段文字内**创建：空选区、跨段落或选区包含公式/提及等行内节点时不会改动文档，`created` 为 `false`，`reason` 为 `empty-selection` / `cross-block` / `unsupported-content`；没有可用编辑器时为 `no-editor`。
- 挖空是 `blank` 节点，随笔记 JSON 保存与同步；隐藏/显示是编辑器节点视图与 `.blank-*` 样式的行为，插件只需要调用上面两个事件，不要直接改编辑器 DOM。
- 两次事件同样只作用于「最近聚焦且可见」的编辑器，结果同步写回 `detail`。

```js
// 读选区
const selection = { text: "" };
window.dispatchEvent(new CustomEvent("plugin-editor-selection-text", { detail: selection }));
console.log("选中了：", selection.text);

// 光标处插入；失败自行回退（例：复制到剪贴板）
const result = { text: "识别出的文字", inserted: false };
window.dispatchEvent(new CustomEvent("plugin-editor-insert-text", { detail: result }));
if (!result.inserted) await navigator.clipboard.writeText(result.text);
```

- 插入的是纯文本节点，不解析 Markdown/HTML，也不会带格式；需要富文本请走 `cards:write` 自己构造卡片 JSON。
- 事件不带插件身份，能执行脚本的插件都能用（与现有插件模型一致，软强制而非沙箱）。
- 只支持文本光标；图片/表格等块级原子被选中时插入可能失败，按 `inserted === false` 处理。

### 5.4 音频转写器（编辑器录音的「转文字」按钮）

后台插件可以注册音频转写器：宿主在有注册时，于**编辑器音频块**的工具栏显示「转文字」图标按钮；点击后把音频地址交给插件，宿主负责弹窗、进度、取消、复制与「插入到笔记」。

```js
window.registerAudioTranscriber?.({
  id: "my-asr",
  label: "我的语音识别",
  async transcribe({ src, signal, onProgress }) {
    onProgress?.({ ratio: 0.1, message: "正在读取音频…" });
    const response = await fetch(src); // app:// 已注册 supportFetchAPI + corsEnabled
    // …识别；signal.aborted 时尽快放弃并抛 AbortError…
    return {
      text: "整段文字",
      // 可选：分句（单位秒）。弹窗按 [mm:ss] 展示，复制/插入用 text
      segments: [{ start: 0, end: 3.2, text: "第一句" }],
    };
  },
});
```

- 没有注册任何转写器时按钮不显示；停用/卸载插件时宿主按 `pluginId` 自动注销（注册时由代理注入，无需自己传）。
- `src` 是编辑器音频块的 `app://audios/...` 地址，格式可能是 webm/mp3/wav，不要假设一定是某种编码。
- 关闭弹窗/点「取消」会 abort `signal`；插件应关闭 WebSocket、定时器等资源。
- 失败直接 `throw new Error("给用户看的原因")`，弹窗会原样展示；提到「API Key」时弹窗会追加设置路径提示。
- 多个转写器同时注册时，宿主暂用第一个（按加载顺序）。

### 5.5 TTS 朗读器（文萃「朗读」）

后台插件注册朗读器后，文萃（诗词 / 成语 / 名句 / 典故 / 文赋 / 俗语 / 风物）详情右上角的「朗读」按钮会优先使用它；**全部朗读器都未配置（或没有注册）时退回浏览器自带 `speechSynthesis`**。

```js
window.registerTtsProvider?.({
  id: "my-tts",
  label: "我的语音朗读",
  isConfigured: () => !!apiKey, // 未配置 Key 时文萃直接跳过，不再弹缺 Key 提示
  async speak({ text, anchor, options }) {
    // anchor 为朗读按钮的矩形（命令触发时为 null），可把状态提示贴在按钮附近
    // options = 宿主「设置 → 语音」的语速/音量/音调（倍率，1 = 原样），按自家接口换算后使用
  },
  stop() {
    // 可选：停止当前朗读
  },
});
```

- 停用/卸载插件时宿主按 `pluginId` 自动注销（注册时由代理注入，无需自己传）。
- 宿主「设置 → 语音」可按空间选择使用哪个朗读器（`prefs.ttsProviderId`，空 = 自动取第一个已配置的；选中的未配置/未安装时回退）。
- 语速/音量/音调也由宿主「设置 → 语音」统一管理（`prefs.ttsSpeed/ttsVolume/ttsPitch`，均为 0.5~2 的倍率），**插件不要再自己做这三个滑杆**：`speak` 的 `options` 就是当前值；插件自己的 Ctrl+K 命令、设置里的「连通测试」用 `window.getTtsSpeechOptions()` 读同一套值，保证三条入口一致。
- 倍率按自家接口换算：语速/音量多数服务直接收倍率或百分比（如 `speech_rate = (speed - 1) * 100`）；音调若以半音计（豆包 `post_process.pitch`、MiniMax `voice_setting.pitch`），用 `Math.round(12 * Math.log2(pitch))` 换算并夹到 -12~12。
- 多个朗读器同时注册时，按加载顺序选**第一个 `isConfigured()` 为 true** 的；没提供 `isConfigured` 的旧插件视为已配置。再次 `speak` 由 provider 自己保证先停掉上一段。
- 宿主会把朗读按钮位置作为 `anchor`（`left/top/right/bottom/width/height`）传给 `speak`；Ctrl+K 命令触发时为 `null`，插件可据此把提示贴在按钮附近或回退到底部。
- `speak` 建议返回一个**播放结束/停止时才 resolve** 的 Promise（宿主据此给喇叭图标播放动画）；失败抛错。
- 失败直接 `throw new Error("给用户看的原因")`；文萃会弹出「朗读失败」对话框展示原因，并提供「打开插件设置」直接跳到该插件设置。
- 旧宿主可能没有 `getTtsSpeechOptions`（插件与宿主版本独立发布），取不到时按 1.0 倍率朗读即可，不要因此报错。

### 5.6 公网文件上传（声音复刻等场景）

需要把本地文件交给只接受公网 URL 的第三方服务（如百炼声音复刻）时，声明 `storage:upload` 权限后调用：

```js
const { url, key } = await window.uploadPublicFile({
  name: file.name,
  mime: file.type,
  bytes: new Uint8Array(await file.arrayBuffer()),
});
// url：1 小时有效的预签名 GET URL（私有桶也可用）
// key：对象 key，可传给 deletePublicFile 清理
await window.deletePublicFile(key);
```

- 复用「设置 → 云同步 → S3 存储」的配置；用户未配置时调用会报错，请引导去配置。
- 对象上传到 `moozi-upload/` 前缀；不会自动删除，调用方/用户负责清理或给该前缀配生命周期规则。
- 单文件上限 20MB；上传后会先 GET 校验链接可访问。
- 不要用公共图床/临时文件服务传用户录音等敏感文件。

### 5.7 化学结构编辑器（chemBlock）

宿主内置「化学结构」块和 `/化学结构` 斜杠菜单项，默认用 SMILES 输入 + SmilesDrawer 预览。插件可以注册一个更完整的可视化编辑器（provider）。双击化学块时打开**上次使用过的那个窗口**（按空间存在偏好设置 `chemEditorMode`，首次默认内置），两个窗口底部都有切换按钮：

- 内置输入框底部左侧「用 X 编辑」→ 调用 provider（带上当前草稿 SMILES）。
- provider 可以返回 `{ switchTo: "builtin", source }` 请求切回内置输入框，`source` 为 SMILES，宿主用它预填内置编辑器（不写回块）。在内置输入框切去 provider 后取消，会回到内置输入框。

```js
window.registerChemistryEditor?.({
  id: "ketcher",
  label: "Ketcher",
  async edit({ source, format, theme }) {
    // source/format：宿主传入的继续编辑值；theme："light" | "dark"
    // 打开自己的弹窗；用户取消返回 null
    // 想切回内置输入框时返回：
    //   { switchTo: "builtin", source: "CCO" }
    return {
      source: "CCO",
      format: "smiles", // "smiles" | "mol"
      svgLight: "<svg …>",
      svgDark: "<svg …>",
    };
  },
});
```

- `id` 必须小写字母开头，仅含小写字母/数字/中划线；停用/卸载/热重载时宿主按插件自动注销。偏好里记的是 provider 的 `id`，插件被停用后打开化学块会回落到内置输入框。
- `svgLight` / `svgDark` 可选：`format: "smiles"` 且没提供时宿主用 SmilesDrawer 生成；`format: "mol"` 建议由 provider 自己提供 SVG。
- provider 抛错时宿主回退到内置 SMILES 编辑器；返回 `null` 视为用户取消，不修改块。
- provider 只负责编辑 UI；化学块的 schema、斜杠菜单、持久化、导出仍由宿主负责，不要用 DOM 注入修改编辑器。

### 5.8 附件预览器（DXF / DWG 等）

附件卡片默认只显示文件信息。后台插件可以注册预览器接管某类扩展名的附件内容：仓库里的附件卡片（弹窗、主面板页签、右侧栏）打开后，宿主读取文件并把 `File` 传给插件组件的 `openFile(file)` 方法。

```js
import CadViewer from "./CadViewer.vue"; // 组件内 defineExpose({ openFile })

window.registerAttachmentPreviewer?.({
  id: "cad-viewer",
  label: "CAD 图纸",
  extensions: ["dxf", "dwg"], // 小写、不带点
  component: CadViewer,
});
```

- 组件通过 `defineExpose({ openFile })` 暴露 `openFile(file)`；宿主在预览器组件挂载后调用一次，传入 `File`（文件名保留原始扩展名）。
- 组件负责自己的加载态、错误提示与撤销副作用（`onBeforeUnmount` 停掉 Worker / 定时器）。
- 停用/卸载/热重载时宿主按 `pluginId` 自动注销（注册时由代理注入，无需自己传）；注销后附件卡片回退到普通附件视图。
- 一个扩展名只应由一个预览器认领，按注册顺序取第一个命中；不要接管 `doc/docx/xls/xlsx/ppt/pptx`（由内置的 office-viewer 处理）。
- 预览器属于后台能力，不需要 `registerPluginModule`，也没有标题栏按钮。
- 插件资源不能用 `file://` 直接创建 Worker（Chromium 阻止），需要把 Worker 源码内联成 Blob URL；Web Worker 内同样不能 `fetch(file://)` / `blob:` / `data:`，WASM 等二进制要内联进 Worker 脚本（可 gzip + `DecompressionStream` 减小体积）。

### 5.9 轻量富文本编辑器（与注释窗口共用）

需要「带格式的短文本输入」（词笔记、批注、指令模板等），又不想把 Tiptap 打进插件时，用宿主提供的轻量富文本编辑器：`window.MooziEditorKit`。它与卡片「注释 / 词条解释」窗口共用同一个编辑器组件，工具栏与格式能力完全一致（加粗/斜体/下划线/删除线/行内代码/链接、无序/有序列表、代码块、行内/块级公式），因此插件里的输入体验与注释窗口没有差别。

```js
const handle = window.MooziEditorKit?.mountRichTextEditor(el, {
  doc,            // 可选：ProseMirror JSON（再次打开时回填）
  html,           // 可选：旧 HTML（没有 doc 时按它迁移，可只传这个）
  autofocus: true,
  placeholder: "写点笔记…",
  onChange(doc) { latest = doc; },   // 每次编辑回调
});

const doc = handle.getDoc();        // ProseMirror JSON
const html = handle.getHtml();      // 序列化成 HTML（公式已渲染成 KaTeX DOM）
const empty = handle.isEmpty();
handle.destroy();                   // 关闭弹层时调用，卸载内部编辑器
```

- `htmlToRichTextDoc(html)` 可单独把旧 HTML 转成文档 JSON；`docToHtml(doc)` / `docToPlainText(doc)` / `isDocEmpty(doc)` 是配套纯函数。
- 文档结构固定为这套轻量 schema；不要往 `doc` 里塞图片、表格、提及等节点（编辑器不认，会被丢弃）。
- 编辑器是独立挂载的 Vue 应用，插件只需给它一个容器元素并保证容器有高度；工具栏由编辑器自己渲染，不要另做一套按钮。
- 停用插件时记得 `destroy()`（通常在弹层关闭/组件卸载时调用），否则监听器与编辑器实例会留在页面里。
- 宿主版本较旧没有该 API 时做特性检测，给一个纯文本 `contenteditable` 兜底即可。

### 5.9.1 完整卡片内嵌编辑器（仓库卡片直接显示与编辑）

需要在插件面板里直接显示并编辑一张仓库卡片（笔记/日记）的完整正文（支持全部块类型、拖拽、斜杠菜单等）时，用 `window.MooziNoteEditor.mountNoteEditor(el, { cardId, card?, readonly?, onChange? })`。它挂载宿主完整 `EditorSelfManaged`，直接读写仓库卡片（自动保存/跨窗口同步），返回 `{ getContent, flushSave, destroy }`（卡片不存在时返回 `null`）。`card` 可传入插件侧卡片快照（宿主内存索引没有该卡时用于补齐）；组件卸载/关闭时调用 `destroy()` 会冲刷未保存修改。需要 `cards:read` / `cards:write` 权限。

### 5.9.2 卡片 Markdown 桥接（`window.MooziNoteBridge`）

插件需要把仓库卡片导出为 Markdown，或把 Markdown 解析回卡片正文时（如 DSH 等外部 Agent 工作区桥接），用宿主提供的 `window.MooziNoteBridge`，与宿主「导出为 Markdown」及粘贴解析共用同一套规则：

```js
const md = window.MooziNoteBridge.exportCardToMarkdown(card, { workspace }); // frontmatter 含 mooziId
const patch = window.MooziNoteBridge.markdownToCardPatch(md); // { mooziId, title, tags, content }
const ctx = window.MooziNoteBridge.getActiveEditorContext(); // { cardId, text }（最近聚焦且可见的编辑器）
```

- `exportCardToMarkdown` 只对可导出类型（`note` / `journal` / `highlight`）返回正文；`mooziId` 用于导入时匹配原卡片。
- `markdownToCardPatch` 返回 `content` 为 ProseMirror `doc`；解析失败的复杂块按宿主 Markdown 粘贴规则降级。
- `getCardExportName` / `canExportCard` 也一并暴露，对应宿主导出文件名清洗与可导出判断。
- 旧宿主没有该对象时做特性检测并提示升级应用。

### 5.9.3 @ 提及（纯文本字段 / 自定义输入控件）

纯文本字段（`<textarea>`/`<input>`，如时间线事件、地图标记备注）或自绘编辑器需要「@ 提及笔记中的其他内容」时，用宿主提供的 `window.MooziMentionKit`，与编辑器 @ 提及共用同一条全局搜索（卡片 / 白板 / 随记 / 标签 / 剪藏）与点击打开逻辑；无需额外权限。

```js
// 1) 普通输入框 / 文本域：挂上后输入 @ 弹出候选，选中自动写入 token 并派发 input 事件（v-model 自动同步）
const mention = window.MooziMentionKit?.attachTextInput(textareaEl);
// 组件卸载时 mention?.destroy()

// 2) 自绘编辑器：自己处理触发串，复用宿主候选弹层与 token 编解码
const picker = window.MooziMentionKit?.createPicker({
  onPick(item) {
    if (item.insertText != null) { /* @时间/@日期时间：直接插入纯文本，不编码 token */ return; }
    /* 用 window.MooziMentionKit.encodeToken(item) 写入文本或自定义节点 */
  },
});
picker.update("查询词", { left, top, bottom, right }); // 锚点矩形（视口坐标）
if (picker.handleKeydown(event)) { event.preventDefault(); /* ... */ }
picker.close(); picker.destroy();
```

- token 是纯文本：`@[标题](moozi-card://<id>)`（白板/随记/标签/剪藏等使用 `moozi-whiteboard://`、`moozi-memoria://`、`moozi-card-tag://`、`moozi-clip://` 等 scheme），`parseTokens(text)` 拆片段、`mentionPlainText(text)` 转 `@标题` 纯文本。
- 展示成可点击 chip：`renderTextHtml(text)` 输出转义后的 `<span class="moozi-mention" data-kind data-id data-label>`（样式由宿主统一注入），点击时调 `handleClick(event)` 即可打开目标（与编辑器 mention 同通道）。`open(item)` 可直接打开某个候选。
- 空查询候选 = 今天的日记 + 最近修改卡片；无结果时返回「创建卡片：关键词」项，选中后宿主自动建卡；`ensureJournal` 的日期候选选中后宿主先补建日记卡。
- `@时间` / `@日期时间` 候选带 `insertText`（`HH:mm` / `YYYY-MM-DD HH:mm`），选中后插入该纯文本而不是 mention token；`attachTextInput` 已自动处理，自绘编辑器需在 `onPick` 先判断 `item.insertText != null`。
- 编辑器里的 Quill / ProseMirror 自定义节点若直接把 HTML 设成 `<span class="moozi-mention" data-kind data-id data-label contenteditable="false">@标题</span>`，再注册对应解析即可与宿主样式与点击共用。
- 旧宿主可能没有 `window.MooziMentionKit`（插件与宿主版本独立发布），做特性检测并退化为普通文本。

### 5.10 不要依赖的写法

- 不要用 `selectionchange` + `classList` 直接改编辑器 DOM（会让 ProseMirror 标脏重建，表现为闪烁、拖拽菜单失效）。优先用 CSS 属性选择器；必须打类时只改宿主明确放行的容器类名。
- 不要在后台插件里长期 `setInterval` 轮询数据；用 `onWarehouseCardsUpdated` / `onFileSystemChange` / `workspace-changed` 等事件。
- 不要写 `window.prompt()`（Electron 中直接抛错）。

---

## 6. 可见插件：标题栏模块

`location` 缺省或显式写 `"titleBar"`。按钮在标题栏，面板在主内容区。

### 6.1 完整示例

`manifest.json`：

```json
{
  "name": "我的插件",
  "version": "1.0.0",
  "description": "一个标题栏模块。安装后可在模块自定义显示中启用。",
  "author": "Your Name",
  "category": "module",
  "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" fill=\"currentColor\" viewBox=\"0 0 16 16\"><path d=\"M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z\"/><path d=\"M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z\"/></svg>",
  "entry": "main.js",
  "permissions": []
}
```

`main.js`：

```js
(function () {
  "use strict";

  const { h, ref, onMounted } = window.Vue;

  const MyPanel = {
    name: "MyPanel",
    setup() {
      const count = ref(0);
      const loading = ref(true);

      onMounted(async () => {
        // 标题栏插件在应用启动时就会挂载：重活放在这里按需做，
        // 或等面板真正可见时再加载（见下方“首次打开”提示）
        loading.value = false;
      });

      return { count, loading };
    },
    render() {
      if (this.loading) return h("div", { class: "my-plugin" }, "加载中…");
      return h("div", { class: "my-plugin" }, [
        h("h2", {}, "我的插件"),
        h("p", { style: "color: var(--text-secondary)" }, `点击次数：${this.count}`),
        h("button", { class: "my-plugin-btn", onClick: () => this.count++ }, "+1"),
      ]);
    },
  };

  window.registerPluginModule({
    key: "my-plugin",
    label: "我的插件",
    icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" fill=\"currentColor\" viewBox=\"0 0 16 16\"><path d=\"...\"/></svg>",
    component: MyPanel,
  });
})();
```

`style.css`：

```css
.my-plugin {
  height: 100%;
  overflow: auto;
  padding: 24px;
  box-sizing: border-box;
  color: var(--text-primary);
  background: var(--bg-primary);
}

.my-plugin-btn {
  padding: 6px 16px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--btn-primary-bg);
  color: var(--btn-primary-text);
  cursor: pointer;
}
```

### 6.2 面板挂载与保活

- 所有已启用的标题栏插件组件在应用启动时就会挂载，面板用 `v-show` 切换。
- 组件不会因为切到别的模块而卸载，`onMounted` 只执行一次；需要知道“用户是否正在看我的面板”时，监听宿主派发的面板激活状态，或在组件根元素上用 `IntersectionObserver` 判断可见性。
- 如果插件很重，建议在组件里先渲染骨架，等第一次可见时再加载数据。

### 6.3 可选注册字段

```js
window.registerPluginModule({
  key: "my-plugin",          // 模块唯一 key，建议等于插件 ID
  label: "我的插件",          // 标题栏悬停提示 / 模块设置名
  icon: "<svg ...>",         // 16×16 SVG
  color: "rgb(16,185,129)",  // 可选：按钮图标底色；缺省按 key 哈希取色
  hidden: false,             // 可选：true 则不出现在标题栏和模块设置
  settingsComponent: Settings, // 可选：设置面板组件
  component: MyPanel,        // 必填：面板组件
});
```

- `key` 建议等于插件 ID；宿主会自动注入 `pluginId` 用于停用清理和设置入口查找，自定义 key 也能正常工作。
- `component` 必填；后台插件传空壳组件。
- `settingsComponent` 会在「设置 → 集市 → 已下载」的插件卡片上生成齿轮按钮，点击后在弹层里渲染。插件自己负责界面和 `saveModuleData` 存储；保存成功后派发 `window.dispatchEvent(new CustomEvent("close-plugin-settings"))` 可关闭设置弹层。
- `hidden` 一般只给内置模块使用；外部插件不要用。

---

## 7. 可见插件：右侧边栏模块与主页组件

### 7.1 右侧边栏模块

与标题栏插件写法相同，区别只有 manifest 的 `location` 和面板尺寸。

`manifest.json`：

```json
{
  "name": "我的侧栏插件",
  "version": "1.0.0",
  "description": "一个右侧边栏模块。安装后可在模块自定义显示中启用。",
  "author": "Your Name",
  "category": "module",
  "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" fill=\"currentColor\" viewBox=\"0 0 16 16\"><path d=\"...\"/></svg>",
  "entry": "main.js",
  "location": "rightPanel",
  "permissions": []
}
```

`main.js` 与标题栏示例相同，`registerPluginModule` 里可以显式再写一次 `location: "rightPanel"`（优先于 manifest），也可以省略。

`style.css`：

```css
.my-side-plugin {
  height: 100%;
  overflow: auto;
  padding: 12px;
  box-sizing: border-box;
  color: var(--text-primary);
  background: var(--bg-primary);
}
```

右侧栏的注意点：

- 面板首次点击按钮时才挂载，之后保活；适合放会话、列表、工具面板。
- 宽度有限，避免多列大表格；长内容让根元素滚动。
- 用户开启「停靠栏」偏好后，按钮条会移到窗口右缘，插件不需要关心。
- 右侧栏插件的启用状态同样按工作空间独立。

### 7.2 主页组件

`manifest.location = "dashboard"`：组件渲染在主页画布的一张卡片里。**宿主负责卡片外壳**（标题、拖拽手柄、缩放手柄、显隐/锁定菜单、布局持久化），插件只渲染卡片内容。

`manifest.json`：

```json
{
  "name": "我的天气",
  "version": "1.0.0",
  "description": "在主页显示天气。安装后可在主页组件中启用。",
  "author": "Your Name",
  "category": "module",
  "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" fill=\"currentColor\" viewBox=\"0 0 16 16\"><path d=\"...\"/></svg>",
  "entry": "main.js",
  "location": "dashboard",
  "permissions": ["network"]
}
```

`main.js`：

```js
const MyWeatherCard = {
  template: `
    <div style="height:100%;display:flex;flex-direction:column;">
      <div style="font-size:28px;font-weight:700;">{{ t }}°</div>
      <div style="margin-top:auto;font-size:11px;color:var(--text-tertiary);">数据来源：示例</div>
    </div>`,
  setup() {
    const { ref } = window.Vue;
    const t = ref("--");
    return { t };
  },
};

window.registerPluginModule({
  key: "my-weather",
  label: "我的天气",
  icon: "<svg ...>",
  location: "dashboard",
  component: MyWeatherCard,
  // 可选：声明后卡片右上角出现齿轮，打开该设置面板（也出现在集市「已下载」里）
  settingsComponent: MyWeatherSettings,
});
```

注意点：

- 卡片宽度由用户拖动决定（最小约 180px，默认约三分之一宽），高度最小 80px。用百分比/`flex` 布局，不要写死宽度。
- 不要在卡片里用 `position: fixed`、全屏遮罩或 `z-index: 9999`；需要弹窗时用宿主事件打开设置/卡片。
- 主页是启动首屏：数据刷新间隔建议 ≥ 1 分钟，`document.hidden` 时暂停，`onBeforeUnmount` 清理定时器。主页右键「刷新」会广播 `dashboard-refresh` 事件，可监听它一起刷新。
- 组件抛错会被宿主错误边界捕获，只把这张卡替换成「组件出错/重试」，不影响其他卡片；但异步错误仍要自己 `try/catch`。
- 与内置卡片一样支持右键「锁定/隐藏组件」和主页设置菜单里的显隐开关；布局按用户拖拽结果保存。
- 一个插件在主页只显示一张卡（按注册 key）；需要多张请拆成多个插件。

---

## 8. 全局 API 参考

插件脚本里可以访问以下全局对象/函数。

| 名称 | 说明 |
| --- | --- |
| `window.Vue` | Vue 3 完整命名空间（`h`、`ref`、`computed`、`watch`、`onMounted` 等） |
| `window.registerPluginModule(config)` | 注册模块（后台/标题栏/右侧栏） |
| `window.unregisterPluginModule(key)` | 注销模块 |
| `window.registerGamePlugin(config)` | 注册益智子游戏 |
| `window.unregisterGamePlugin(key)` | 注销益智子游戏 |
| `window.registerPluginCommand(config)` | 注册 Ctrl+K 命令 |
| `window.unregisterPluginCommand(key)` | 注销命令 |
| `window.registerCardType(config)` | 注册自定义卡片类型（见 8.5） |
| `window.registerMapService(service)` | 注册地图数据服务：卡片信息位置补全经它取数 |
| `window.registerAttachmentPreviewer(config)` | 注册附件预览器（见 5.8）：附件卡片按扩展名交给插件组件渲染 |
| `window.getContentViewItems({ type, tag?, cardId? })` | 内容视图数据源（需 `cards:read`）：返回标签 / 卡盒 / 全部书籍的归一化 items（含 `coverUrl`），见 8.6 |
| `window.registerPluginCleanup(fn)` | 登记停用/卸载/热重载时执行的清理函数（新宿主提供，建议特性检测） |
| `window.electronAPI` / 裸写 `electronAPI` | 按 `manifest.permissions` 过滤后的 IPC 副本 |
| `window.addEventListener("workspace-changed", fn)` | 工作空间切换事件，`event.detail = { id, name }` |
| `window.addEventListener("workspace-settings-changed", fn)` | 当前空间设置变化（含插件启停） |

### 8.1 `registerPluginModule(config)`

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `key` | 是 | 模块唯一 key；建议等于插件 ID |
| `label` | 是 | 显示名 |
| `icon` | 是 | 16×16 SVG 字符串；后台插件可传 `""` |
| `component` | 是 | 面板组件；后台插件传空壳 |
| `location` | 否 | `titleBar` / `rightPanel` / `background`；缺省用 manifest，最后回退 `titleBar` |
| `color` | 否 | 标题栏按钮图标底色；缺省按 key 哈希 |
| `hidden` | 否 | 隐藏模块；外部插件一般不用 |
| `settingsComponent` | 否 | 设置面板组件；显示齿轮按钮 |

### 8.2 `registerPluginCommand(config)`

```js
window.registerPluginCommand({
  key: "do-something",          // 插件内唯一；宿主强制加 plugin/<插件ID>: 前缀
  label: "我的插件：做某事",      // 命令面板显示名
  keywords: "moujian mj",        // 可选：同义词/拼音缩写（空格分隔）
  icon: "<svg ...>",             // 可选：16×16 SVG
  group: "我的插件",              // 可选：分组名，缺省「插件」
  run: () => { /* 执行逻辑 */ },
});
```

命令随插件停用/卸载/热重载自动移除，不需要手动注销。`run` 不接收参数，也没有当前编辑器上下文；需要操作数据时自己调 `electronAPI`。

### 8.3 `registerPluginCleanup(fn)`

- 可以调用多次，按登记顺序的**逆序**执行。
- 停用、卸载、热重载、插件脚本加载失败时都会执行。
- 在函数里撤销：`removeEventListener`、`clearInterval/clearTimeout`、`observer.disconnect()`、移除自己加的 DOM 属性/节点等。
- 清理函数必须是同步的；异步收尾请自己处理，不要返回 Promise 期待宿主等待。

### 8.4 游戏插件（高级）

```js
window.registerGamePlugin({
  key: "my-game",
  label: "我的游戏",
  component: MyGameComponent,
});
```

游戏组件会渲染在「益智」模块的标签页里。第三方游戏目前不通过集市上架，需要手动安装；没有特殊需求不建议使用。

---

### 8.5 `registerCardType(config)`（自定义卡片类型）

插件可以注册一种宿主不内置的卡片类型。类型 id 由宿主规范为 `plugin:<插件ID>:<name>`，卡片数据存到 `<工作空间>/数据/插件卡片/<安全化类型>/<id>.json`，随工作空间同步/备份。

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `name` | 是 | 类型短名，小写字母开头，仅小写字母/数字/中划线（如 `counter`）；最终 id = `plugin:<插件ID>:<name>` |
| `label` | 是 | 仓库分类/筛选与卡片里显示的名称 |
| `icon` | 否 | 16×16 SVG 字符串 |
| `cardType` | 否 | 卡片 JSON 里实际存储的 `type` 值，默认等于上面的规范 id。仅用于**第一方插件沿用历史类型**（如 `drawing` / `map`，已有卡片与旧筛选配置不变）；不能占用内置类型，同一 `cardType` 只能被一个插件注册 |
| `previewComponent` | 否 | 仓库卡面预览组件（Vue 组件，接收 `card` prop）；不提供时仓库显示「该卡片类型没有提供预览」只读兜底 |
| `openComponent` | 否 | 卡片打开时的编辑器组件（接收 `cardId` 与 `card` prop）。提供后宿主**自动**接入卡盒内嵌预览/编辑、通用卡片弹窗（仓库/搜索/标签视图点击）、主面板页签（`tab-plugin-card`）以及「在页签中打开 / 弹窗打开」菜单，无需在宿主里按卡型写适配代码；不提供时沿用旧约定（派发 `open-plugin-card` 事件，由插件自行打开，如切到自己的标题栏模块）。自定义卡型（插件注册卡型）不支持在右侧栏页签（`rightPanelTabs`）中打开，菜单里「在右侧栏中打开」只提示暂不支持 |

```js
import CounterPreview from "./CounterPreview.vue";

const cardType = window.registerCardType({
  name: "counter",
  label: "计数器卡",
  icon: '<svg ...></svg>',
  previewComponent: CounterPreview,
});
// cardType.id === "plugin:<插件ID>:counter"

window.registerPluginCommand({
  key: "new-counter",
  label: "新建计数器卡",
  run: async () => {
    const generated = await electronAPI.generateCardId(); // 注意返回 { success, id }
    await electronAPI.saveCard({
      id: generated.id,
      type: cardType.id,
      title: "我的计数器",
      count: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});
```

说明：

- 注册本身不需要额外权限；创建/修改卡片需要 `cards:write`；`generateCardId` 是默认授权。
- 卡片的数据形状由插件定义；宿主会原样保留 `plugin:` 类型的自定义字段（不会被内置类型白名单裁掉），但 `id/type/fileName/title/tags/createdAt/updatedAt` 仍由宿主维护。用 `cardType` 沿用历史类型（如 `drawing`）时，卡片仍存放在该历史类型的目录里。
- 预览/打开组件运行在宿主渲染进程里，使用方法与其他插件组件相同；组件里可以用 `window.electronAPI`（按权限过滤）。保存成功后仓库列表会自动刷新（宿主派发 `plugin-cards-changed`）。
- **自定义卡片自动接入契约**：`previewComponent` 负责仓库/卡盒列表的卡面；`openComponent` 负责完整编辑（卡盒右侧、弹窗、页签）。两者都提供后，卡片在仓库点击、搜索/标签视图点击、卡盒内嵌、卡盒/页签「在页签中打开 / 弹窗打开」、标题栏双击重命名（组件通过 `defineExpose({ rename(title) })` 可选实现）都由宿主自动走通用链路；插件不需要监听 `open-plugin-card`，宿主也不会为某个插件卡型单独写分支。**搜索与 @ 提及自动接入**：插件卡片进入全局搜索索引与类型筛选/快捷前缀（`类型名:` / `类型名::`）、搜索弹窗卡片拾取、编辑器 @ 提及候选与点击打开的通用链路（图标取 `registerCardType` 的 `icon`，自定义字段文本自动收录索引；含富文本 `content` 的插件卡也参与 `@@` 块嵌入候选）。**右侧栏不支持自定义卡型**：右侧栏「页签」面板只承载内置卡片类型，自定义卡型（插件注册卡型，含绘图/地图）在卡片菜单、左侧页签右键/拖拽与搜索拾取中均不可加入。只提供 `previewComponent` 时卡片可展示但不可打开；都不提供时显示「插件未启用 / 没有提供预览」兜底。
- 插件停用/卸载时类型注销，卡片数据保留；分类/筛选里按「未知类型 → 附件」显示，重新启用后恢复。不要删除/迁移用户数据。第一方示例：`plugins-market/drawing` 与 `plugins-market/map` 用 `cardType` 沿用 `drawing` / `map` 历史类型，并提供 `previewComponent` / `openComponent`（绘图）或 `previewComponent` + `registerMapService`（地图）。
- 首版限制：预览/打开组件均已开放；插件卡片目录的文件监视器（外部同步写入需重启或重载界面后可见）尚未接入；搜索索引除标题与 `content` 纯文本外，会自动递归提取插件卡片 JSON 中的其它文本字段（跳过 `id/type/时间戳/tags/media/refs` 等宿主字段）。后续版本再扩展。
- 内置类型不允许被插件占用（`cardType` 与内置类型冲突会被拒绝）；`drawing` / `map` 已从内置类型表移除，由各自的第一方插件认领。

### 8.6 内容视图数据与书目弹窗（书架类插件）

`window.getContentViewItems(source)` 由宿主统一计算「某个来源里有哪些书」，插件不要自己复制标签/卡盒成员逻辑（卡盒的 types/tags/boards/rules 条件、白板归属、规则卡盒自定义字段都在宿主里）。需要 `cards:read` 权限。

```js
const result = await window.getContentViewItems({ type: "tag", tag: "科幻" });
// { success: true, items: [...], total: 12 }
```

来源：

- `{ type: "all" }`：全部书籍卡片（`type` 为 `ebook` 或历史 `pdf`）。
- `{ type: "tag", tag: "科幻" }`：带该标签的书籍卡片。
- `{ type: "cardbox", cardId: "..." }`：卡盒成员里的书籍卡片（与卡盒详情同一口径）。

每个 item 的字段：`id`、`type`、`title`、`tags`、`book`、`media`、`createdAt`、`updatedAt`、`coverUrl`。`book` 是书目元数据（作者/出版社/ISBN/简介/封面/阅读状态）；`coverUrl` 已按「书目封面 → 媒体缩略图 → 卡片缩略图缓存」解析好，插件直接当 `<img src>` 用，加载失败时自己回落占位即可。

与书籍相关的 DOM 事件：

| 事件 | 方向 | 说明 |
| --- | --- | --- |
| `open-card-in-tab` | 插件派发 | `detail = { cardId }`，宿主按卡片类型在页签中打开 |
| `open-note-card-modal` | 插件派发 | `detail = { cardId, card? }`，在全局卡片弹窗中打开指定笔记卡片（宿主会把卡片回源并补进仓库内存索引，如地图插件双击标记） |
| `open-book-in-modal` | 插件派发 | `detail = { cardId }` 打开仓库书籍弹窗；`detail = { card }` 打开临时卡片（素材库/本地 PDF，`card.media.url` 可为 `app://` 或 `blob:`）；`detail = { url, title }` 打开内嵌浏览器弹窗（微信读书等） |
| `open-book-meta-dialog` | 插件派发 | `detail = { cardId? }`；不带 `cardId` 为新建书目卡片，带则为编辑。宿主打开现有的书目弹窗（ISBN / 豆瓣查询、封面、保存），保存后派发 `warehouse-cards-updated`。`detail = { record: true, requestId, editing?, title?, book? }` 为**记录模式**：只打开表单、不创建卡片，保存后宿主派发 `book-meta-record-saved`（`{ requestId, title, book, mode }`），供书架这类插件保存为插件自己的书目记录 |
| `warehouse-cards-updated` | 宿主派发 | 卡片新增/修改后通知插件刷新；也可用 `events` 权限的 `onWarehouseCardsUpdated` |
| `open-plugin-card` | 插件派发 | `detail = { pluginId }`，打开对应插件的标题栏模块（不带卡片时用于「打开模块」命令） |

参考实现：`plugins-market/bookshelf/`（标题栏模块，手动书架 + 多选/拖拽加入 + 最近阅读），可作为第三方书架/画廊类插件的起点。注意：`getContentViewItems` 只返回仓库卡片；插件自己的「没有文件的书目记录」应存在插件数据里，点击时在插件内部详情展示，不要调用 `open-card-in-tab`（那会变成仓库页签）。给书目记录导入文件时，用 `media:write` 的 `dropFileToWarehouse` 建真卡，再用 `cards:write` 的 `loadCard` / `saveCard` 把书目写进新卡。

### 8.7 书籍来源（`registerBookSource` / `listBookSourceBooks`）

「书籍来源」让一个插件把自有书单交给宿主，书架等聚合视图按来源 id 读取（例如微信读书插件提供书架，书架插件把微信读书的书与仓库书放在一起）。

提供方注册（无需额外权限，停用/卸载时宿主按插件自动注销）：

```js
window.registerBookSource({
  id: "weread",
  label: "微信读书",
  // 可选：未配置（如没填 API Key）时返回 false，消费方看到空来源
  isConfigured: () => Boolean(apiKey),
  // 返回书籍数组；id 在同一来源内唯一
  listBooks: async () => [
    {
      id: "3300031364",
      title: "书名",
      author: "作者",
      cover: "https://…/cover.jpg",
      webUrl: "https://…/reader/…", // 可选：外部阅读地址
      progress: 12, // 可选：0~100
      status: "reading", // 可选：reading / finished / unread
    },
  ],
});
```

消费方读取（需要在 manifest 声明 `books:sources` 权限）：

```js
const books = await window.listBookSourceBooks("weread");
```

来源不存在、未配置或 `listBooks` 抛错时都返回空数组。来源注册/注销、以及提供方主动更新数据时，宿主会派发 `plugin-book-sources-changed`（`detail.id` 为来源 id，可空），消费方可据此重新拉取；同一 id 重复注册按原位替换（热重载）。

参考实现：`plugins-market/weread/`（提供方）与 `plugins-market/bookshelf/`（消费方，「微信读书」来源）。

## 9. 权限与安全

### 9.1 默认授权（无需声明）

所有插件都可以使用：

- `saveModuleData(type, data)` / `loadModuleData(type)`：插件专属数据存储，存储键会被强制改写为 `plugin/<插件ID>/<type>`；
- `generateCardId()`：生成符合宿主规范的卡片 ID；
- `getLanguage()`、`getSystemInfo()`、`getCurrentWorkspace()`、`onPluginsChanged(cb)`。

### 9.2 权限目录

权限 key、风险等级、解锁的 `electronAPI` 方法如下。未声明的权限，对应方法在插件里**不存在**。

| 权限 | 级别 | 解锁的方法 |
| --- | --- | --- |
| `cards:read` | 敏感 | `loadCard`、`loadCards`、`trashList`、`getContentViewItems`（窗口级数据源，不是 electronAPI 方法） |
| `books:sources` | 敏感 | `listBookSourceBooks`（窗口级，读取其它插件注册的书籍来源） |
| `cards:write` | 高危 | `saveCard`、`saveCards`、`deleteCard`、`sendCardContentChanging`、`onCardContentSync`、`offCardContentSync`、`trashRestore` |
| `tags` | 敏感 | `loadTagboardsData`、`saveTagboardsData` |
| `media:read` | 敏感 | `getImagePath`、`getEbookPath`、`readEbookFile`、`getMediaThumbnail`、`existsThumbnail`、`loadImageWarehouseIndex`、`listUnmanagedMedia` |
| `media:write` | 高危 | `saveImage`、`saveVideo`、`saveEbook`、`saveAudio`、`saveAttachment`、`downloadImage`、`dropFileToWarehouse`、`importFileToMediaLibrary`、`saveThumbnail`、`addAudioToWarehouse`、`updateImageWarehouseIndex`、`image-add`、`video-add`、`audio-add`、`ebook-add`、`attachment-add`、`image-rename`、`video-rename`、`audio-rename`、`ebook-rename`、`attachment-rename`、`addUnmanagedMediaToWarehouse` |
| `files:read` | 敏感 | `readFile`、`readDirectory`、`getFullPath`、`getPathForFile`、`selectPhotoPaths` |
| `files:write` | 高危 | `writeFile`、`deleteFile`、`ensureDirectory` |
| `network` | 敏感 | `s3HttpRequest`、`downloadExternalUrl`、`probeUrl`、`captureWebScreenshot` |
| `diagram:render` | 敏感 | `renderPlantuml`、`renderD2`、`checkD2Available`、`downloadD2`、`onD2DownloadProgress`、`getDrawioPreloadPath` |
| `storage:upload` | 高危 | `uploadPublicFile`、`deletePublicFile` |
| `storage:shared` | 敏感 | `saveSharedAsset(name, dataUrl)`、`loadSharedAsset(name)`、`deleteSharedAsset(name)`、`listSharedAssets()` |
| `websocket` | 高危 | `pluginWsConnect`、`pluginWsSend`、`pluginWsClose`、`onPluginWsEvent` |
| `openExternal` | 安全 | `openExternal` |
| `fonts:list` | 安全 | `listSystemFonts`（枚举本机系统字体，返回 `{ success, fonts: [{ css, label }] }`，非 Windows 返回失败） |
| `ai` | 敏感 | `chatWithAI`、`chatWithAIStream`、`onAIStreamResponse`、`offAIStreamResponse`、`testAIConnection`、`loadAIConfig` |
| `memoria` | 敏感 | `memoriaLoadItems`、`memoriaSaveItem`、`memoriaDeleteItem`、`memoriaLoadTagGroups`、`memoriaCreateTagGroup`、`memoriaDeleteTagGroup`、`memoriaRenameTagGroup`、`memoriaCreateTag`、`memoriaDeleteTag`、`memoriaRenameTag`、`memoriaMoveTag`、`onMemoriaItemsChanged`、`offMemoriaItemsChanged` |
| `uiState` | 安全 | `loadUIState`、`reloadUIState`、`saveUIState`、`updateUIState`、`batchUpdateUIState`、`getUIStateValue` |
| `events` | 安全 | `onFileSystemChange`、`offFileSystemChange`、`onWarehouseCardsUpdated`、`offWarehouseCardsUpdated` |
| `dictionary:mdx` | 敏感 | `pickDictionaryFiles`、`readDictionaryFile`（系统文件选择框选 `.mdx/.mdd`，读取只允许 `.mdx/.mdd/.css`） |
| `asr:text` | 敏感 | `asrStatus`、`asrDownloadModel`、`asrTranscribeAudio(fileName)`（只接受当前空间 audios 目录下的文件名）、`onAsrDownloadProgress`、`offAsrDownloadProgress` |
| `export:file` | 敏感 | `saveExportedFile`、`printCardPdf`（走保存对话框导出 HTML / PDF） |
| `dsh:service` | 高危 | `dshStatus`、`dshStart`、`dshStop`、`dshRestart`、`dshProbe`、`dshGetPaths`、`dshPickWorkspace`、`dshRevealPath`、`dshEnv`、`dshInstall`、`onDshInstallProgress`、`offDshInstallProgress`（启动/探活本机 DeepSeek Harness 服务、选择工作区目录、检测 Node/npm/dsh 环境与一键安装 DSH CLI） |

补充说明：

- **没有独立的 `capture` 权限**。截图走 `network` 里的 `captureWebScreenshot`。
- `storage:shared` 把图片等资源写到 `<存储根>/共享/插件数据/<插件ID>/`（与云端 `_shared` 同步、所有空间共用，文件名和插件 ID 都做了白名单校验，只能访问自己的目录；支持 png/jpeg/webp/gif/svg/json（JSON 用于插件自己的小元数据），单个文件 ≤4MB，接口收发的是 data URL）。它和默认授权的 `saveModuleData` 的区别：后者按空间隔离、适合设置项，前者全局一份、适合插件级共享图片。插件卸载不会自动删除这些文件。
- `websocket` 通过主进程桥建立连接（浏览器原生 WebSocket 不能设置 `X-Api-Key` 等请求头）；权限较高，只给确需实时长连接的插件。
- `tags` 暴露的是当前的标签树接口 `loadTagboardsData` / `saveTagboardsData`。旧接口 `loadTagsData` / `saveTagsData` 操作的是另一种文件结构，已不再对插件开放（读会为空、写会覆盖标签树）。
- 未知权限 key 会被忽略并在 Console 输出警告，用于前向兼容。
- 声明了权限的插件，安装时会弹权限清单；依赖插件的权限会一起展示。

### 9.3 安全模型是“软强制”

插件运行在主窗口的同一个 JS 上下文里，权限过滤只作用于 `window.electronAPI` 这个副本。插件仍然可以：

- 访问 `document`、`window`、`localStorage` 和页面 DOM；
- 用浏览器原生 `fetch`/`XMLHttpRequest` 发请求（不受 `network` 权限限制）；
- 通过 `document.defaultView.electronAPI` 拿到未过滤的真实 IPC 对象。

因此：

- 权限清单用于**降低误用和供应链投毒风险**，不是安全沙箱；
- 只安装可信来源的插件；
- 插件作者不要访问与本插件无关的数据，不要改用户的主题/布局等全局状态；
- 分发仓只接受经过审核的插件，见 `CONTRIBUTING.md`。

### 9.4 启用状态与数据范围

- 插件文件全局共享，启用状态按工作空间独立。
- `saveModuleData` 数据按工作空间隔离：`<空间>/数据/plugins/<插件ID>/<type>.json`（文件夹名跟随语言，英文为 `data/plugins/...`）。
- 修改数据后如果其他窗口也要刷新，调用对应的变更事件或让宿主广播（见第 10 节）。

---

## 10. 读写应用数据

以下接口都需要在 `manifest.permissions` 里声明对应权限。返回结构均为 `{ success, ... }`，失败时读 `error`。

### 10.1 插件自己的数据（默认可用）

```js
// 保存：type 只能是安全字符，存储键会变成 plugin/<插件ID>/<type>
await electronAPI.saveModuleData("settings", { theme: "auto" });

// 读取
const res = await electronAPI.loadModuleData("settings");
const settings = res.success ? res.data : null;
```

- 实际文件：`<空间>/数据/plugins/<插件ID>/<type>.json`。
- 写入时宿主会追加 `updatedAt`。
- 读取隔离键为空时会回退读旧的原始 `type`，兼容隔离机制上线前的数据。
- 插件的 API Key / Token 等本机凭证建议存 `localStorage`，并让键名以 `moozi:` 开头（如 `moozi:doubao-tts:config`，值用 JSON 字符串）。「设置 → 配置迁移」的本地导出与云备份会把所有 `moozi:` 前缀的键整组带上，换设备导入即免重配；其它前缀不会被收集。

### 10.2 卡片

最小卡片结构（以笔记为例）：

```json
{
  "id": "1774962550876_921z_00sp36",
  "type": "note",
  "fileName": "1774962550876_921z_00sp36",
  "title": "标题",
  "content": { "type": "doc", "content": [] },
  "footnotes": [],
  "tags": ["测试"],
  "createdAt": 1774962550876,
  "updatedAt": 1788273497626
}
```

- `id`：用 `electronAPI.generateCardId()` 生成，不要自己拼；前 13 位是创建时间戳，`createdAt`/版本历史/媒体引用都依赖它。
- `type`：内置类型有 `note`、`journal`、`highlight`、`cardbox`、`image`、`video`、`audio`、`ebook`、`attachment` 等；**不要凭空构造不熟悉的内置类型**。`drawing` / `map` 由各自的插件注册（本应用自带模块在启用时注册，`cardType` 沿用历史值），未启用时分类归附件。需要自己的卡片类型时，先用 `registerCardType` 注册（见 8.5），再使用它返回的 `plugin:<插件ID>:<name>` id；插件卡型的自定义字段会被原样保留。
- `content`：ProseMirror JSON（`{ type: "doc", content: [...] }`），笔记/日记的正文真相源；`html` 只是派生缓存，不要只改 `html`。
- `tags`：标签名数组（也兼容 `{ name, status }` 对象，但新插件建议只用字符串）。

读取：

```js
const one = await electronAPI.loadCard(cardId);       // { success, card }
const all = await electronAPI.loadCards();            // { success, cards: [...] }
```

保存（**先读整卡，改字段，再整卡保存**）：

```js
const res = await electronAPI.loadCard(cardId);
if (!res.success) return;
const card = res.card;
card.title = "新标题";
card.updatedAt = Date.now();
await electronAPI.saveCard(card);
```

创建：

```js
const idRes = await electronAPI.generateCardId();
if (!idRes.success) return;
const card = {
  id: idRes.id,
  type: "note",
  title: "来自插件的新笔记",
  content: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Hello" }] }] },
  footnotes: [],
  tags: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
};
await electronAPI.saveCard(card); // saveCard 要求 id/type 齐全
```

删除：

```js
await electronAPI.deleteCard(card.id, card.type); // 软删除，进回收站
const trash = await electronAPI.trashList(30);    // 最近 30 天回收站列表
```

注意事项：

- `saveCard` 是**整卡覆盖写**；传部分字段会把缺失字段写没。务必先 `loadCard` 拿完整卡片。
- `saveCards` 只是逐个调用 `saveCard`，**不是事务**；不要「load 全部 → 改一张 → save 全部」，会覆盖其他窗口/用户的修改，也会让 `updatedAt`、引用索引失真。
- 删除是软删除，物理清理由回收站负责；不要自己删 `数据/笔记卡片/*.json`。
- 跨窗口实时编辑同步用 `sendCardContentChanging` + `onCardContentSync`，一般插件不需要；保存仍走 `saveCard`。

### 10.3 标签

标签树文件是 `{ tagboards, panelWidth, tagStatusOptions, tagIndex }`，`tagboards` 是分组/标签的树：

```js
const res = await electronAPI.loadTagboardsData(); // { success, data }
const boards = res.data.tagboards;                 // [{ id, name, type: "folder", children: [...] }]

// 修改后整体保存（保留 panelWidth/tagStatusOptions/tagIndex）
await electronAPI.saveTagboardsData({ ...res.data, tagboards: boards });
```

- 标签名全局唯一，新增前先查重。
- 不要用旧的 `loadTagsData`/`saveTagsData`；它们不在权限副本里。
- 保存后其他窗口会收到宿主的 `tagboards-data-changed` 广播并重载。

### 10.4 随记

```js
const { items } = await electronAPI.memoriaLoadItems();
const one = items.find((x) => x.id === id);

await electronAPI.memoriaSaveItem({
  ...one,
  title: "新标题",
  text: "新标题",
  updatedAt: Date.now(),
});

await electronAPI.memoriaDeleteItem(id);
```

- 条目字段：`id`、`type: "memoria"`、`title`、`content`（ProseMirror JSON）、`text`、`tags`、`createdAt`、`updatedAt`、`isPinned`、`isStarred`。
- `content` 是真相源，`html` 只是派生缓存；不要只改 `html`。
- 删除会通知其他窗口（便签窗会据此关闭）。

### 10.5 界面状态

`uiState` 是**全局**状态（`配置/界面UI.json`），不按插件隔离。插件只应写自己的命名空间：

```js
await electronAPI.updateUIState("plugin.my-plugin.lastTab", "list");
const val = await electronAPI.getUIStateValue("plugin.my-plugin.lastTab", "list");
```

不要改 `global.themeSkin`、`sidebar.*`、`activeModule` 等宿主字段；这些改动会直接影响用户界面。

### 10.6 文件与媒体

```js
const file = await electronAPI.readFile("数据/notes.json");     // { success, data }
const dir = await electronAPI.readDirectory("数据/笔记卡片");    // { success, items }
await electronAPI.writeFile("数据/my-plugin/output.json", "{}");
await electronAPI.ensureDirectory("数据/my-plugin");
```

- 路径相对于当前工作空间根目录，不要写绝对路径。
- 媒体接口（`saveImage`、`getImagePath`、`loadImageWarehouseIndex` 等）返回的路径/索引结构以当前版本为准；写媒体前先读索引，避免破坏 `refs`。
- 插件自身资源不要写进用户数据目录；用插件目录或 data URL。

### 10.7 AI

```js
const res = await electronAPI.chatWithAI({
  messages: [{ role: "user", content: "你好" }],
  // 模型不传时使用应用当前配置
});
```

- 会消耗用户配置的 AI 额度，声明 `ai` 权限时要在描述里说清楚。
- 流式接口 `chatWithAIStream` + `onAIStreamResponse` 需要自己按 requestId 过滤；不熟时用非流式。

### 10.8 事件与工作空间切换

```js
const onCards = () => refresh();
electronAPI.onWarehouseCardsUpdated(onCards);

const onFs = (data) => refresh();
electronAPI.onFileSystemChange(onFs);

window.addEventListener("workspace-changed", () => refresh());
```

- `workspace-changed` 的 `event.detail` 是 `{ id, name }`；切换后所有按空间存储的数据都要重新读。
- `offWarehouseCardsUpdated()` / `offFileSystemChange()` 会移除**本窗口该事件的全部监听器**；一个插件只注册一个监听器时最安全。多个监听器时请自己合并。
- 插件停用时记得在 `registerPluginCleanup` 里移除监听器。

### 10.9 当前工作空间

```js
const ws = await electronAPI.getCurrentWorkspace();
// { success, workspaceName, workspacePath, configDir, configFiles }
```

数据按窗口绑定的空间返回；不要在插件里缓存 `workspacePath` 跨空间使用。

---

## 11. 界面规范

### 11.1 样式隔离

- 给插件根元素一个唯一 class（如 `my-plugin`），所有选择器都从它开始。
- 用 Vue SFC 的 `<style scoped>`；纯 JS 插件手写 `style.css` 时自己加前缀。
- 不要写全局 `*`、`body`、`.ProseMirror` 等宽选择器；会影响宿主和其他插件。
- 需要覆盖宿主样式时，用 `:deep()` 或提高选择器特异性，不要用 `!important` 大面积覆盖。

### 11.2 主题变量

插件界面应使用宿主 CSS 变量，自动适配浅色/深色和第三方主题。常用：

```css
color: var(--text-primary);
color: var(--text-secondary);
background: var(--bg-primary);
background: var(--bg-secondary);
border: 1px solid var(--border-color);
box-shadow: var(--shadow-md);
```

完整变量表见 `https://github.com/Li-Juan-Siwei/Moozi-themes/blob/main/THEME_README.md`。不要在插件里写死 `#fff` / `#333`，否则深色主题下会刺眼。

### 11.3 层级与浮层

- 插件根容器加 `isolation: isolate`，把自己的浮层关在内部。
- 不要用 `9999`/`10000`/`99999` 这类 z-index；宿主有统一的层级表。插件内部浮层用 `10`–`60` 这一档，覆盖全窗口的遮罩要谨慎。
- 需要覆盖全窗口的弹层时，自己处理 Esc/点外部关闭，并在 `registerPluginCleanup` 里移除。

### 11.4 图标

- 16×16 SVG 字符串，`fill="currentColor"`，`viewBox` 必填。
- 可以从 Bootstrap Icons / Lucide 复制 path，但不要依赖宿主的图标注册表（插件拿不到）。
- 不要用 emoji 当按钮图标（不同平台字形不一致）。

### 11.5 交互

- 不要用 `window.prompt()`（Electron 会抛错）；`alert`/`confirm` 是阻塞原生框，不推荐。自己画弹层。
- 长任务给进度/禁用态，不要卡住渲染线程。
- 面板根元素设置 `box-sizing: border-box`，避免 padding 撑出滚动条。

---

## 12. 调试与热重载

### 12.1 看日志

- 打开 DevTools（`Ctrl+Shift+I`），Console 里搜 `[Plugin]`。
- 加载成功：`[Plugin] 外部插件加载成功: <id>`。
- 加载失败：`[Plugin] 加载外部插件失败: <id>`，后面会带错误。
- 样式加载：`[Plugin] 插件样式加载成功` / `内联注入成功`。

### 12.2 常见问题

| 现象 | 排查 |
| --- | --- |
| 集市/已下载里看不到 | `installed.json` 没有登记；或当前空间停用；或目录名不等于 id |
| 已下载里有，但按钮不出现 | manifest `location` 写错；`category` 不是 `module`；插件注册 key 冲突 |
| 插件脚本没执行 | `entry` 文件名不对；文件不在插件根目录；manifest JSON 语法错误 |
| 调用 API 得到 `undefined` | 权限没声明；方法名拼错；该权限副本里没有这个方法 |
| 样式不生效 | `style.css` 不存在；选择器被宿主覆盖；scoped 样式没编译（纯 JS 插件要自己写前缀） |
| 改了代码没反应 | 改的是源目录不是安装目录；`dist` 没重新构建；应用没监听到（重启一次） |
| 深色主题下看不清 | 写死了浅色颜色；改用 `var(--...)` |

### 12.3 开发循环

- 纯 JS 插件：改 `main.js`/`style.css` 后复制到安装目录，或运行 `dev-sync.js` 自动复制。
- Vite 插件：`npm run build` 产出 `dist/main.js`、`dist/style.css`，再平铺复制到安装目录；`dev-sync.js` 会监听 `dist` 并同步。
- 应用监听安装目录，保存后约 1 秒自动重载；不需要每次重启。

### 12.4 查看插件是否被注册

Console 里可以执行：

```js
// 宿主没有暴露注册表，最直接的判断是看 DOM/日志：
document.getElementById("plugin-style-my-plugin"); // 样式节点是否存在
```

更可靠的是看 Console 的 `[Plugin]` 日志和界面入口。

---

## 13. 打包与发布

### 13.1 Vite 构建配置

```js
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import externalGlobals from "rollup-plugin-external-globals";

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: "./src/main.js",
      name: "MyPlugin",
      fileName: "main",
      formats: ["iife"],
    },
    rollupOptions: {
      external: ["vue"],
      plugins: [externalGlobals({ vue: "Vue" })],
    },
    cssCodeSplit: false,
    outDir: "dist",
  },
});
```

关键点：

- `formats: ["iife"]`：输出浏览器可直接执行的 IIFE。
- `external: ["vue"]` + `externalGlobals({ vue: "Vue" })`：把 `import { ref } from "vue"` 变成 `Vue.ref`，避免打包第二份 Vue。
- `cssCodeSplit: false`：CSS 输出到 `dist/style.css`。
- 产物平铺：`dist/main.js`、`dist/style.css`，与 `manifest.json` 一起构成插件包。

### 13.2 发布到官方插件仓

1. 在 `plugins/` 下新建 `<插件ID>/`，放入 `manifest.json`、入口 JS、`style.css`（可选）以及运行所需的其他文件。
2. 提升 `manifest.json` 的 `version`。
3. 运行 `node build-manifest.js` 生成 `plugins.json`（带每个文件的 SHA-256）。
4. 推送到 `Li-Juan-Siwei/Moozi-plugins`，并 purge jsDelivr 清单缓存：

   ```bash
   curl "https://purge.jsdelivr.net/gh/Li-Juan-Siwei/Moozi-plugins@main/plugins.json"
   ```

5. 应用端优先走 GitHub Contents API 拉清单、jsDelivr/raw 拉文件；文件哈希不匹配会拒绝安装。

注意事项：

- `build-manifest.js` 会对文本文件做 LF 归一化后再算哈希；不要删掉这段逻辑，否则 Windows 工作区算出的哈希与 git 提交后的字节不一致。
- 不要手改 `plugins.json`。
- 新增插件的文件是全新 URL，不需要 purge；只有 `plugins.json` 需要。
- 第三方投稿流程见 `CONTRIBUTING.md`；当前只接受审核通过的插件进入官方仓。

### 13.3 集市详情页：README 与 CHANGELOG

应用「设置 → 集市」点开插件/主题的详情页时，除 `manifest.json` 外还会**实时读取仓库里该条目目录**（`plugins/<插件ID>/`、`themes-repo/themes/<主题ID>/`）的文档，改完推送即可生效（主进程缓存 10 分钟，重开或重启应用刷新）：

| 仓库文件 | 详情页位置 | 说明 |
| --- | --- | --- |
| `README.md` | 「介绍」 | 整篇按 Markdown 渲染（标题/列表/代码块/表格/链接/图片）。**推荐写**：插件做什么、怎么开、有哪些设置项、支持哪些链接/格式、限制与注意事项 |
| `CHANGELOG.md` | 「更新」的更新记录 | 按 `## 版本号` 分节，节内 `- 条目` 逐条列出；没有这个文件时回退显示该目录的 GitHub 提交记录 |
| `manifest.json` | 「信息」 | 版本/作者等来自清单；「大小」（仓库文件合计）、「最近更新」（最新提交日期）、「源码」（目录链接）、SHA-256（入口文件哈希）由仓库自动得出 |

约定与注意：

- **文件放在插件根目录**（与 `manifest.json` 同级，即 `plugins-market/<插件ID>/README.md`）。`node plugins-market/tools/publish.js <插件ID>` 会把 `manifest.json`、`dist/*` 和这两个 markdown 一起拷到 `plugins/<插件ID>/`；主题直接在 `themes-repo/themes/<主题ID>/` 里放同名文件。
- 单仓多目录不影响：应用按「仓库 + 插件目录」取文件（`/repos/<repo>/contents/plugins/<ID>/README.md`），每个插件可以有各自的 README/CHANGELOG。
- 两个文件都是**纯文档**，不参与加载，也不进 `installed.json`；不写也完全不影响插件运行（详情页会回退为描述 + 按 manifest 生成的基本用法）。
- README 里的相对图片链接请用仓库可访问的地址（如 `https://raw.githubusercontent.com/...` 或图床）；应用内不解析相对路径。
- 文档改动不需要提升 `manifest.json` 的 `version`；只有代码/资源变更才需要升版本并重新发布清单。

### 13.4 本地分发

- 直接发插件文件夹 + `installed.json` 登记说明。
- 或让用户把文件夹放进安装目录并手动登记。
- 不要把插件打进应用安装包；外部插件和内置模块是两套机制。

---

## 14. 兼容性与升级

- 插件面向当前桌面版 API 编写；宿主升级后请回归测试。
- 目前 manifest **没有** `apiVersion`/`minAppVersion` 字段，无法声明兼容范围；以实际测试为准。
- 未知权限 key 会被忽略（前向兼容），但不要依赖这个行为做版本判断。
- `registerPluginCleanup` 是新宿主提供的；旧版本没有时用特性检测，后台插件至少保证「摘掉 style.css 后无残留视觉」。
- Vue 版本以宿主为准（Vue 3）；插件不要打包 Vue，也不要用 Vue 2 写法。
- 插件停用/卸载不会自动删除 `saveModuleData` 的数据；需要清理时由插件在设置里提供「清除数据」入口。

---

## 15. 参考位置

应用源码（开发/排查用）：

- 权限目录：`apps/desktop/pages/utils/plugin-permissions.js`
- 插件 WebSocket 桥：`apps/desktop/main/plugin-websocket.js`
- 插件加载与包裹执行：`apps/desktop/pages/render.js`
- 插件注册表：`apps/desktop/src/pluginRegistry.ts`
- 卡片存储：`apps/desktop/main/AllCardsStorage.js`
- 插件数据存储：`apps/desktop/main/storage-manager.js`（`saveModuleData` / `loadModuleData`）
- 主题变量：`apps/desktop/pages/styles/theme.css`

公开模板与分发：

- 插件模板：`templates/`
- 插件 manifest schema：`manifest.schema.json`
- 插件分发说明：`README.md`
- 主题模板：`themes-repo/templates/`
- 主题 manifest schema：`themes-repo/manifest.schema.json`
- 主题开发指南：`https://github.com/Li-Juan-Siwei/Moozi-themes/blob/main/THEME_README.md`
