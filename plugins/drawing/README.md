# 绘图

绘图模块与「绘图」卡片类型的实现插件（宿主不再内置）。

## 功能

- 标题栏「绘制」模块：八个画板页签
  - Excalidraw（React + `@excalidraw/excalidraw`）
  - Draw.io（webview 嵌入宿主 `drawio-wrapper.html`）
  - Mermaid / D2 / D3 / Graphviz / PlantUML / TikZ
- 注册卡片类型 `drawing`（`cardType: "drawing"`，沿用历史类型，卡片 JSON 不变）：
  - 仓库卡面预览（`previewComponent`：Mermaid/Graphviz/D2/PlantUML/Excalidraw 渲染 SVG，其余类型显示占位）
  - 打开编辑器（`openComponent`：按 `card.drawingType` 挂载对应画板）

## 权限

- `cards:read` / `cards:write`：读写绘图卡片
- `network`：PlantUML 在线渲染（经主进程）
- `diagram:render`：D2 主进程引擎、Draw.io 包装页 preload 路径

## 说明

- 卡片模式下（主面板/弹窗）：编辑器内的标题行整行隐藏；双击卡片顶部标题栏重命名；标签用宿主「卡片信息」按钮编辑；已入库的绘图由自动保存更新，卡片顶部工具栏只有「局部关系图 / 卡片信息 / 更多操作」。模块模式（新建绘图）保留编辑器内的标题行，不显示标签与保存状态；未入库草稿显示「添加到仓库」图标按钮（与编辑器图片块同款 `layers` 图标），新建绘图默认名为「绘图-YYYYMMDD-HHmmss」；编辑器工具栏右侧常驻宿主注入的「局部关系图 / 卡片信息 / 更多操作」（`card-actions` 插槽），草稿未入库时三个按钮置灰并提示「保存到仓库后可用」，从仓库打开卡片或点击「添加到仓库」后由 `card-id-change` 回传卡片 id 自动启用。

- 模块页签栏右侧「+ 新增」：清掉当前画布（不建卡、不删除已入库卡片），回到**同一类型**的空白绘图，默认名重新生成「绘图-时间戳」；每个页签自己记草稿版本，新建 D2 不会影响 Excalidraw 的草稿。
- 自动延迟保存只对**已入库**的绘图生效：编辑停止约 1.5 秒后更新卡片，保存期间继续输入的内容会等本次保存结束后补存。新绘图默认只存本地草稿（默认名「绘图-YYYYMMDD-HHmmss」），点「添加到仓库」图标才创建卡片（由用户决定是否入库）。标题栏不显示 `.excalidraw` / `.drawio` 扩展名。
- 卡片保存走 `window.electronAPI.saveCard`（成功后宿主派发 `plugin-cards-changed` 刷新仓库）。
- 标签直接写在卡片的 `tags` 字段，宿主标签树会自动对账补登。
- 插件停用/卸载后卡片保留，仓库里归「附件」分类；重新启用恢复。
- Excalidraw / Mermaid / Graphviz 等库随插件打包，宿主不再内置这些编辑器。
