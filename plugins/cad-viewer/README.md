# CAD 图纸

在附件卡片里直接预览 **DXF / DWG** 图纸，不需要安装 AutoCAD 或其它 CAD 软件。

## 功能

- 支持 `.dxf` 与 `.dwg`（DWG 由 LibreDWG 在 Web Worker 中解析）
- 滚轮缩放、按住右键平移、工具栏缩放 / 图层 / 测量
- 图纸完全在本机解析与渲染，不上传、不联网
- 解析器（约 2MB gzip 的 WASM + Worker）已内联进 `main.js`，安装后无需额外下载

## 使用

1. 安装并启用插件（后台插件，无独立面板）。
2. 在仓库中加入 `.dxf` / `.dwg` 文件作为**附件**（或把文件拖入素材/附件）。
3. 点击附件卡片即可在卡片弹窗、主面板页签或右侧栏中查看。

> 插件通过宿主的 `registerAttachmentPreviewer` 扩展点注册 DXF/DWG 预览器；
> 宿主未提供该扩展点（旧版本应用）时不会生效。

## 限制

- 只读查看，不保存/修改图纸。
- 同一时刻只渲染一个 CAD 视图（`AcApDocManager` 是页面级单例）。同时打开多个 CAD 附件时，
  最后打开的视图生效；切回上一个视图会自动重新接管。
- 插件不内置 CAD 字体（字体包体积较大），文字可能显示为占位/方框，几何图形不受影响。
- DWG 解析依赖 GPL-3.0 的 LibreDWG（`@mlightcad/libredwg-converter`），
  因此包含该依赖的插件整体按 **GPL-3.0** 分发。DXF 解析使用 MIT 的 `@mlightcad/data-model`。

## 致谢

- [mlightcad/cad-simple-viewer](https://github.com/mlightcad/cad-viewer)（MIT）
- [LibreDWG](https://www.gnu.org/software/libredwg/)（GPL-3.0）
- 参考了 [Obsidian-CAD-DWG-DXF-viewer](https://github.com/liamzy2021/Obsidian-CAD-DWG-DXF-viewer) 的内联 Worker 方案
