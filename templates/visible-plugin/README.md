# visible-plugin 模板

可见插件模板：标题栏模块或右侧栏模块。

## 使用

1. 把本目录复制成你的插件目录（目录名 = 插件 ID，建议 kebab-case）。
2. 修改 `manifest.json`：
   - `name`、`version`、`description`、`author`；
   - `icon` 换成你自己的 16×16 SVG；
   - 要做右侧栏插件时加 `"location": "rightPanel"`，否则默认 `titleBar`。
3. 修改 `main.js` 的 `key`、`label`、组件内容。
4. 修改 `style.css` 的样式（保留 `template-plugin` 前缀或换成你自己的唯一前缀）。
5. 把 `manifest.json`、`main.js`、`style.css` 放进安装目录并登记 `installed.json`，或在插件目录运行 `node dev-sync.js`。

安装路径、API、权限、发布流程见主项目 `PLUGIN_DEVELOPMENT.md`。

## 注意

- 标题栏插件在应用启动时就会挂载，不要在 `onMounted` 里做重活。
- 右侧栏宽度有限，根元素要能纵向滚动。
- `window.registerPluginModule` 的 `icon` 是按钮图标，和 manifest 的 `icon` 是两份数据；两处都填。
- 不要打包 Vue；用 `window.Vue`。
