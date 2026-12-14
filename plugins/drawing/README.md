# 绘图

绘图模块与「绘图」卡片类型的实现插件（宿主不再内置）。

## 功能

- 标题栏「绘制」模块：八个画板页签
  - Excalidraw（React + `@excalidraw/excalidraw`）
  - Draw.io（webview 嵌入宿主 `drawio-wrapper.html`）
  - Mermaid（工具栏最左侧切换 Mermaid / Pele 渲染引擎）/ D2 / D3 / Graphviz / PlantUML / TikZ
- 注册卡片类型 `drawing`（`cardType: "drawing"`，沿用历史类型，卡片 JSON 不变）：
  - 仓库卡面预览（`previewComponent`：Mermaid/Pele/Graphviz/D2/PlantUML/Excalidraw 渲染 SVG，其余类型显示占位）
  - 打开编辑器（`openComponent`：按 `card.drawingType` 挂载对应画板）

## 权限

- `cards:read` / `cards:write`：读写绘图卡片
- `network`：PlantUML 在线渲染（经主进程）
- `diagram:render`：D2 主进程引擎、Draw.io 包装页 preload 路径

## 说明

- 卡片模式下（主面板/弹窗）：编辑器内的标题行整行隐藏；双击卡片顶部标题栏重命名；标签用宿主「卡片信息」按钮编辑；已入库的绘图由自动保存更新，卡片顶部工具栏只有「局部关系图 / 卡片信息 / 更多操作」。模块模式（新建绘图）保留编辑器内的标题行，不显示标签与保存状态；未入库草稿显示「添加到仓库」图标按钮（与编辑器图片块同款 `layers` 图标），新建绘图默认名为「绘图-YYYYMMDD-HHmmss」；编辑器工具栏右侧常驻宿主注入的「局部关系图 / 卡片信息 / 更多操作」（`card-actions` 插槽），草稿未入库时三个按钮置灰并提示「保存到仓库后可用」，从仓库打开卡片或点击「添加到仓库」后由 `card-id-change` 回传卡片 id 自动启用。

- 模块页签栏右侧「+ 新增」：清掉当前画布（不建卡、不删除已入库卡片），回到**同一类型**的空白绘图，默认名重新生成「绘图-时间戳」；每个页签自己记草稿版本，新建 D2 不会影响 Excalidraw 的草稿。
- 自动延迟保存只对**已入库**的绘图生效：编辑停止约 1.5 秒后更新卡片，保存期间继续输入的内容会等本次保存结束后补存。新绘图默认只存本地草稿（默认名「绘图-YYYYMMDD-HHmmss」），点「添加到仓库」图标才创建卡片（由用户决定是否入库）。标题即完整名称（名称 + 格式扩展名，如 `.excalidraw` / `.drawio` / `.mmd`），仓库卡片同口径。
- Mermaid 渲染失败不会把错误 SVG 留在 body：`renderWithMermaid` 在 `finally` 移除 `d<id>` 临时容器，另有 `div[id^="ddrawing-mermaid-"]` 固定到视口外兜底，避免把页面撑高。
- 卡片保存走 `window.electronAPI.saveCard`（成功后宿主派发 `plugin-cards-changed` 刷新仓库）。
- 标签直接写在卡片的 `tags` 字段，宿主标签树会自动对账补登。
- 插件停用/卸载后卡片保留，仓库里归「附件」分类；重新启用恢复。
- Excalidraw / Mermaid / Pele / Graphviz 等库随插件打包，宿主不再内置这些编辑器。
- 八个画板的标题栏统一 40px；代码类画板（Mermaid/Pele、D2、D3、Graphviz、PlantUML、TikZ）的编辑区与预览区之间复用宿主 `apps/desktop/pages/components/resizer.vue` 调宽（分隔条 `z-index: 0`，低于全局插件弹层），宽度按画板记在本机 localStorage；各代码画板的模板/分类按钮放在左侧编辑区顶部左上角，与文本框一起包在 `.editor-shell` 内（同一外边框、无中间分割线，按钮内边距 8/12）；引擎下拉、渲染按钮、Mermaid/Pele 切换绝对定位在编辑区右上角（top 8/right 12，不占布局行，只作遮罩）；渲染按钮与分类按钮统一 28px 高，工具栏不再放这些控件；绘图 UI 的圆角统一为直角，但选中的画板页签沿用左侧选中页签的 6px 圆角与背景（浅色 var(--bg-hover) / 深色 var(--bg-tertiary)）；Excalidraw 画布内部保持原样。
- 画板内容背景统一取 `var(--bg-primary)`（与主面板同色）：模块/卡片根、页签栏、代码区、预览区、TikZ iframe 内 body、卡面预览区；页签下方工具栏保留原 `var(--bg-tertiary)` 以区分区块；代码区聚焦不再显示主题色描边。Excalidraw / Draw.io 的画布由第三方渲染，保持自身背景；PlantUML 渲染结果自带的白底也不改。
- 页签栏右侧两个按钮均为图标（取宿主 `common/icons.js` 注册表）：左侧为新建（plus2），右侧为编辑模式——左侧编辑用「在右侧栏中打开」的 openPanel 图标旋转 180°，弹窗编辑用 popupEditor（双窗口图标），模式切换只换图标与提示、颜色不变；两个按钮都是无外框的 30×30 图标按钮（内边距显式归零，否则会被页签按钮的 6px 16px 内边距把 16px 图标压成 0）；模式存本机 localStorage，重开应用保持。
- 代码画板支持两种编辑模式（模块页签栏右侧按钮切换，六个画板共用）：
  - 左侧编辑：编辑区与预览区并排，可拖动中间分隔条。
  - 弹窗编辑：隐藏左侧编辑区、预览铺满，右上角「编辑」打开弹窗。弹窗默认 400×300、半透明（55% 底色、不加背景模糊，能看清背后的预览），以主面板（`#main-panel-root`）为中心居中；按住顶部一行（分类按钮与引擎切换之间）的空白处可拖动窗口，位移限制在主面板内、每个画板各自独立，新建空白画板后回到默认居中；拖右缘/下缘/右下角可调宽高（居中前提是对称伸缩），单边最大 800px。没有标题栏，点弹窗外或按 Esc 立即关闭，关闭时先落盘（跳过 1.5s 自动保存防抖）再收起；切换页签/卡片自动收起。
  - 模式存本机 localStorage `moozi:drawing:code-editor-mode`。
- Mermaid 与 Pele 共用同一份 Mermaid 源码：Pele 是 Mermaid 画板内的渲染引擎选项，不再单独占页签；旧 Pele 卡片仍按 `drawingType: "pele"` 打开并默认 Pele。已入库卡片切换引擎随自动保存更新 `drawingType`（`mermaid` / `pele`），一个引擎失败时另一个自动接手。
