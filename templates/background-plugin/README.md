# background-plugin 模板

后台插件模板：没有按钮和面板，脚本启用即生效，带设置面板与清理函数。

## 使用

1. 把本目录复制成你的插件目录（目录名 = 插件 ID）。
2. 修改 `manifest.json` 的 `name`、`version`、`description`、`author`。
3. 修改 `main.js`：
   - `ATTR`、`SETTINGS_KEY`、`SETTINGS_EVENT` 换成你自己的命名；
   - 在 `loadAndApply` 里实现视觉/数据增强；
   - 在 `registerPluginCleanup` 里撤销监听器、定时器、DOM 属性。
4. 修改 `style.css`，所有选择器都从 `html[data-...]` 或你自己的根属性开始。
5. 放进安装目录并登记 `installed.json`，或运行 `node dev-sync.js`。

设置面板会在「设置 → 集市 → 已下载」的插件卡片上显示齿轮按钮。

安装路径、API、权限、发布流程见主项目 `PLUGIN_DEVELOPMENT.md`。
