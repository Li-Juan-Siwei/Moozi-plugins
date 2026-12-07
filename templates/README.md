# 插件模板

两个最小可运行模板：

- `visible-plugin/`：可见插件。默认 `location: titleBar`（标题栏按钮 + 主面板），在 manifest 里加 `"location": "rightPanel"` 即变成右侧边栏插件。
- `background-plugin/`：后台插件。无按钮无面板，脚本启用即生效，带设置面板与 `registerPluginCleanup` 清理示例。

## 快速使用

```bash
cp -r templates/visible-plugin ../my-plugin
cd ../my-plugin
# 修改 manifest.json / main.js / style.css
node dev-sync.js
```

`dev-sync.js` 会自动解析存储根与文件夹命名语言，把文件同步到：

- 正式安装版：`<存储根>/共享/插件/<插件ID>/`
- 开发版：`node dev-sync.js --dev` → `~/Documents/moozi-dev-note/共享/插件/<插件ID>/`
- 自定义存储根：`node dev-sync.js --root "D:/Moozi"`
- 直接指定目标：`node dev-sync.js --out "D:/Moozi/共享/插件/my-plugin"`

首次使用仍需在 `installed.json` 登记插件 ID，或在应用「集市」安装一次；之后保存源码即可在运行中的应用里看到效果。

## 参考

- 完整开发指南：主项目 `PLUGIN_DEVELOPMENT.md`
- manifest schema：`../manifest.schema.json`
- 分发仓说明：`../README.md`
