# Moozi-plugins

Moozi 桌面端的公开插件分发仓。应用通过 GitHub Contents API / jsDelivr / raw 拉取清单与插件文件，下载后逐文件 SHA-256 校验，再安装到本地用户目录（与主题仓库 [Moozi-themes](https://github.com/Li-Juan-Siwei/Moozi-themes) 同一套机制）。

- **完整开发指南**：[`PLUGIN_DEVELOPMENT.md`](./PLUGIN_DEVELOPMENT.md)（由主项目同步生成，包含插件形态、manifest、API、权限、数据读写、调试、发布）
- **最小模板**：[`templates/visible-plugin/`](./templates/visible-plugin/)（标题栏/右侧栏）、[`templates/background-plugin/`](./templates/background-plugin/)（后台插件）、[`templates/css-snippet/`](./templates/css-snippet/)（CSS 片段）
- **manifest schema**：[`manifest.schema.json`](./manifest.schema.json)
- **投稿/审核**：[`CONTRIBUTING.md`](./CONTRIBUTING.md)

## 插件形态

| 形态 | manifest 字段 | 入口 | 面板 |
| --- | --- | --- | --- |
| 后台插件 | `location: "background"` | 无按钮无面板，脚本启用即生效 | 可选设置面板（`settingsComponent`） |
| 可见插件 · 标题栏 | `location: "titleBar"`（默认） | 标题栏模块按钮 | 主面板 |
| 可见插件 · 右侧栏 | `location: "rightPanel"` | 右侧栏按钮条 | 右侧边栏面板 |
| CSS 片段 | `category: "css"` | 只有 `manifest.json` + `style.css`，无需 `main.js`，启用后叠加在主题之上 | — |

主题不放这里，请去 [Moozi-themes](https://github.com/Li-Juan-Siwei/Moozi-themes)。

## 仓库结构

```
plugins-repo/
├── plugins.json              # 插件清单（应用拉取的入口，由脚本生成，勿手改）
├── build-manifest.js         # 清单生成 + manifest 校验
├── manifest.schema.json      # manifest JSON Schema（编辑器补全用）
├── PLUGIN_DEVELOPMENT.md     # 完整开发指南（主项目同步生成）
├── CONTRIBUTING.md           # 投稿与审核
├── templates/                # 插件模板（不参与清单生成）
│   ├── visible-plugin/
│   ├── background-plugin/
│   ├── css-snippet/
│   └── dev-sync.js
└── plugins/
    └── <plugin-id>/          # 每个插件一个目录，plugin-id 即目录名
        ├── manifest.json
        ├── main.js           # 入口，文件名以 manifest.entry 为准，默认 main.js
        └── style.css         # 可选
```

## 快速开始

```bash
# 1. 复制模板（目录名 = 插件 ID，建议 kebab-case）
cp -r templates/visible-plugin ../my-plugin
cd ../my-plugin

# 2. 修改 manifest.json / main.js / style.css

# 3. 同步到应用安装目录（自动解析存储根与文件夹命名语言）
node ../../plugins-repo/templates/dev-sync.js
```

首次使用还需要在 `<存储根>/共享/插件/installed.json` 登记插件 ID（或在应用「集市」安装一次）。应用监听安装目录，保存源码后约 1 秒自动重载。

安装路径、API、权限、数据读写、调试和发布细节见 [`PLUGIN_DEVELOPMENT.md`](./PLUGIN_DEVELOPMENT.md)。

## plugins.json 格式

数组，每项字段从对应插件的 `manifest.json` 提取，另带 `files` 哈希表：

```json
[
  {
    "id": "heading-numbers",
    "name": "标题序号",
    "version": "1.0.0",
    "description": "……",
    "author": "Moozi Team",
    "icon": "<svg …></svg>",
    "entry": "main.js",
    "category": "module",
    "dependencies": [],
    "permissions": [],
    "files": {
      "manifest.json": "<sha256>",
      "main.js": "<sha256>",
      "style.css": "<sha256>"
    }
  }
]
```

- `id` 必须与 `plugins/` 下的目录名一致。
- `files` 记录插件目录内每个文件的 SHA-256；应用下载后逐文件校验，校验失败拒绝安装。
- `category` 为 `module`（功能模块）或 `game`（益智游戏）；主题请放到 Moozi-themes。
- `build-manifest.js` 会校验目录名、必填字段、`category`、`location`、入口文件是否存在、`permissions`/`dependencies` 类型；不通过时退出码为 1，不写清单。

## 应用端拉取顺序

应用按以下顺序依次尝试，全部失败时使用本地磁盘缓存：

1. 清单：GitHub Contents API（实时）→ GitHub raw → jsDelivr → 本地缓存
2. 插件文件：jsDelivr → GitHub raw → GitHub Contents API（逐文件 SHA-256 校验）

插件文件路径为 `<base>/plugins/<plugin-id>/<file>`。

## 新增 / 更新插件

1. 在 `plugins/` 下新建 `<plugin-id>/`，编写 `manifest.json` 和入口 JS，可选 `style.css`。
2. 提升 `manifest.json` 的 `version`。
3. 运行 `node build-manifest.js` 重新生成 `plugins.json`（自动计算 SHA-256 并校验 manifest）。
4. 推送到本仓库后，purge jsDelivr 清单缓存：

   ```bash
   curl "https://purge.jsdelivr.net/gh/Li-Juan-Siwei/Moozi-plugins@main/plugins.json"
   ```

   新增插件的文件路径是全新 URL，不需要 purge；只有 `plugins.json` 需要。

### 换行符红线

`plugins.json` 的 SHA-256 必须与 git 提交后的字节一致。`.gitattributes` 会把文本文件统一为 LF，`build-manifest.js` 在算哈希前对文本文件做 LF 归一化。**不要删掉这段逻辑**，否则 Windows 工作区算出的哈希会与 CDN 内容不一致，安装时报“哈希不匹配”。

## 开发指南副本

`PLUGIN_DEVELOPMENT.md` 是主项目 `scripts/sync-public-docs.js` 生成的分发副本，不要直接编辑。改主项目的 `PLUGIN_DEVELOPMENT.md` 后运行：

```bash
node scripts/sync-public-docs.js
```

再提交本仓库。

## 安全说明

插件是可执行 JS，加载后拥有渲染进程的完整能力（权限过滤是软强制，不是沙箱）。请务必：

- 只推送经过审阅的插件代码；不要把仓库写权限交给未信任的人。
- 不要修改 `build-manifest.js` 的哈希生成逻辑来绕过校验。
- 审核清单见 [`CONTRIBUTING.md`](./CONTRIBUTING.md)。
- 第三方投稿目前只接受审核通过的插件进入官方仓；不接受来源不明的代码。

## 投稿

见 [`CONTRIBUTING.md`](./CONTRIBUTING.md)。提交即表示你有权分发该插件，并同意按仓库现有许可证/授权方式发布（如无明确许可证，以仓库说明为准）。
