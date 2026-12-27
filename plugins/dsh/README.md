# DSH

在莫知笔记中内嵌 DeepSeek Harness（DSH）Web UI，并通过 MCP 让 DSH 对话直接读写莫知笔记。

## 功能

- **内嵌 DSH Web UI**：可在标题栏主面板或右侧栏打开（设置里可选位置），支持缩放、自定义 CSS 与在浏览器打开。
- **环境检测与一键安装**：面板检测本机 Node.js / npm / DSH CLI 版本，校验 Node 版本是否满足 DSH 要求；DSH 未安装且 Node/npm 就绪时显示「一键安装 DSH」按钮（执行 `npm install -g @deepseek-ai/dsh` 并查看安装日志），也可复制安装命令、打开 Node 下载页或重新检测。安装完成后自动重新检测并在条件满足时启动 DSH。
- **本机服务管理**：托管模式下自动启动/停止/重启本机 `dsh web`，解析启动输出里的带 token 链接；也支持连接已经运行的外部 DSH（填写启动链接）。
- **MCP 直连**：托管模式启动 DSH 时自动生成 `userData/dsh/moozi-mcp.cordis.yml` 并经 `--patch` 注入，把莫知本地 MCP 服务（`http://127.0.0.1:34567/mcp`，Bearer API Token 鉴权）接到 DSH 的 MCP 客户端。DSH 会话里直接可用 `mcp__moozi__*` 工具读写卡片 JSON（不经过文件夹或 Markdown 存储）：`search_notes`、`list_notes`、`get_note`、`create_note`、`update_note`、`append_to_note`。写入后会通知莫知窗口刷新（编辑器与仓库列表）。服务端附带 MCP `instructions` 使用说明（DSH 会拼进模型系统提示词），所以在对话里直接写 `@《笔记标题》` 或提到笔记名时，模型会先查莫知笔记再回答；说「加入笔记 / 加入仓库 / 加入莫知 / 加入莫知笔记 / 加入莫知仓库」（含「（中）」等后缀）时，会把当前内容新建为一篇笔记卡片存入莫知仓库。每次 DSH 写入或更新卡片后，工具返回的 `cardLink` 会要求 DSH 在回复里列出卡片名称并写成 `[卡片名称](moozi-card://<卡片id>)` 链接；点击该链接时插件拦截 webview 导航，笔记/日记卡片派发宿主 `open-note-card-modal`、高亮卡片派发 `open-card-in-modal`，在莫知笔记中弹窗打开对应卡片。外部模式可手动在启动 `dsh web` 时加 `--patch <userData>/dsh/moozi-mcp.cordis.yml`（该文件在托管模式启动过一次后会生成）。
- **命令面板**：`打开 DSH`。

## 环境要求

- 本机已安装 DeepSeek Harness CLI（`npm install -g @deepseek-ai/dsh`），或在设置里填写可用的自定义启动命令。
- DSH 自身对 Node 版本有要求（例如 DSH 0.3.x 要求 `^24.22.3 || >=26.13.1`）；Node 版本不满足时 `dsh` 会启动失败，需升级 Node 或使用兼容的 DSH 版本。
- 托管模式默认执行 `dsh web --host 127.0.0.1 --port 3080 --no-open`；自定义命令支持 `{port}`、`{host}` 占位符。
- 外部模式需先自行运行 `dsh web`，并把启动输出中的 `dsh web: http://127.0.0.1:<port>/?token=...` 链接填入设置。
- DSH 的模型 API Key 在 DSH 界面「设置 → 模型」里配置，本插件不保存模型 Key。

## 权限

- `dsh:service`：启动/停止/探活本机 DSH 服务，以及在文件管理器中显示日志文件。
- `cards:read`：点击 DSH 回复里的卡片链接时按 id 读取卡片，供弹窗打开。
- `openExternal`：在系统浏览器打开 DSH。

## 限制

- 内嵌使用沙箱 webview 加载 DSH Web UI，与 DSH 官方界面一致；不同 DSH 版本的认证方式变化可能需要更新插件。
- MCP 工具按当前活跃工作空间读写卡片；改动主进程/preload 后需重启莫知应用，重新生成 API Token 后需重启 DSH 服务（overlay 里的 Token 才会更新）。
- MCP 写回为整篇替换正文（`update_note`）或末尾追加（`append_to_note`），删除卡片不支持；笔记中的复杂块在 Markdown 表示下可能有损。
