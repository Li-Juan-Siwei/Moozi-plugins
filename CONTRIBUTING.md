# 插件投稿与审核

本仓是 Moozi 桌面端的官方插件分发仓，只接受经过审核的插件。插件是可执行 JS，加载后拥有渲染进程的大部分能力；审核门槛高于普通前端资源。

## 投稿前自检

- [ ] 已读 [`PLUGIN_DEVELOPMENT.md`](./PLUGIN_DEVELOPMENT.md)，插件形态（后台 / 标题栏 / 右侧栏）与 manifest 一致。
- [ ] `manifest.json` 通过 [`manifest.schema.json`](./manifest.schema.json) 的基本约束；`name`、`version`、`description`、`author` 完整。
- [ ] 更新了 `version`；`build-manifest.js` 已重新生成 `plugins.json`。
- [ ] 在真实应用中安装、启用、停用、卸载、切换工作空间各测一遍。
- [ ] 权限最小化：`permissions` 只声明实际用到的 key，没有“先全开再说”。
- [ ] 没有 `window.prompt()`；`alert`/`confirm` 已替换为自绘弹层。
- [ ] 后台插件（`location: background`）在 `registerPluginCleanup` 里撤销了监听器、定时器、MutationObserver、DOM 属性。
- [ ] 写卡片/标签/随记时遵守“先读完整对象、改字段、整卡保存”；没有 load 全量 → save 全量。
- [ ] 样式有唯一前缀/作用域；没有用 `9999+` z-index；插件根容器有 `isolation: isolate`。
- [ ] 没有打包 Vue；使用 `window.Vue`；Vite 产物平铺为 `main.js` + `style.css`。
- [ ] 没有把 `node_modules`、源码映射、测试文件、密钥、token、个人路径带进插件目录。
- [ ] 图标/截图/描述不夸大功能，权限说明与描述一致。

## 审核清单（维护者）

**代码**

- 没有混淆、压缩到不可读的第三方代码；没有 `eval`/`new Function` 二次执行外部内容。
- 没有读取与本插件无关的用户数据；没有把数据发往未声明用途的服务器。
- 网络请求地址明确、必要；没有把用户笔记内容上传到不可信域名。
- 没有删除/覆盖用户数据的危险逻辑；`cards:write`、`files:write`、`media:write` 的使用有明确产品理由。
- 依赖链干净：`dependencies` 指向本仓已审核插件；没有循环依赖。
- 停用/卸载后无残留监听器、定时器、全局样式或 DOM 属性。

**体验**

- 标题栏插件没有在启动时做重活；右侧栏插件在窄宽度下可用。
- 浅色/深色主题下可读；没有写死浅色背景/深色文字。
- 空状态、加载态、错误态有处理；长列表/大文件不会卡死渲染线程。
- 图标为 16×16 SVG，`currentColor`，不依赖 emoji 字形。

**合规**

- 作者有权分发代码与图标/字体等资源；没有复制未授权代码。
- 插件不会诱导用户关闭安全提示、伪造系统弹窗或修改应用签名信息。
- 描述、权限、实际行为一致。

任一不通过则退回修改；无法确认来源的代码不进入官方仓。

## 提交流程

1. Fork 本仓，在 `plugins/<plugin-id>/` 下提交插件目录。
2. 运行 `node build-manifest.js`，把生成的 `plugins.json` 一并提交。
3. 开 Pull Request，说明：插件用途、权限理由、测试环境、是否需要宿主新 API。
4. 维护者按上面的清单审核；通过后合并并 purge `plugins.json` 缓存。
5. 版本更新走同样的流程；不要直接改已发布版本的哈希。

当前只支持官方仓分发；应用没有“添加第三方插件源”的用户界面。自建源只适合本地调试（`MOOZI_PLUGIN_SOURCES` 环境变量）。

## 安全说明

- 插件的权限过滤是软强制，不是沙箱；审核是最后一道防线。
- 不要把仓库写权限交给未信任的人。
- 发现已发布插件有恶意行为时，先下架/回滚 `plugins.json`，再排查影响范围。
- 提交即表示你有权分发该插件，并同意按仓库现有许可证/授权方式发布；如仓库没有明确许可证，以仓库说明为准。
