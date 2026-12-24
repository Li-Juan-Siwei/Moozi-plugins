# 书架

把仓库里的 PDF / EPUB 书籍卡片与插件自己的书目记录整理成封面书架。交互参考 [HiLighter](https://github.com/PandoraReads/HiLighter) 的 Bookshelf（Recent reading / Books / 自定义书架），重做在莫知插件体系里，并移除了原项目的高亮、标注、笔记本、思维导图、闪卡、AI 对话等笔记主链路功能。

## 功能

- 标题栏「书架」模块，顶部没有页签，导航都在左侧书架栏：
  - **最近阅读**：按插件记录的最近打开时间排序，没有记录时回落到卡片更新时间；入口在书架栏的「管理书架」上方。
  - **全部书籍 / 来源分类 / 书架**：点击后进入书籍视图。
- 书架：
  - 模块左侧是**书架栏**（可用标题栏左侧的 « / » 按钮收起/展开，状态按空间保存）：**全部书籍**（含总数）→ 五个来源分类（缩进）→ 分隔线 → **最近阅读** → 分隔线 → **管理书架…** → 书架列表（含本数）。
  - **管理书架…** 点击在书架列表末尾追加一个空名称书架行，就地输入名称（回车/失焦建好，Esc 放弃，同名会提示），创建后停留在当前视图不自动跳转。**双击书架行**就地重命名（预填原名并全选，回车/失焦保存，Esc 放弃），悬停只保留删除按钮，删除是行内二次确认。
  - 书架行悬停出现重命名 / 删除按钮：重命名复用同一个名称弹窗（预填原名），删除在行内二次确认（删除书架不删书）。
  - **全部书籍**：所有来源的虚拟总表（仓库书籍卡 + 插件书目记录 + 微信读书书架）。
  - **微信读书**：来源已接入——书架插件通过宿主「书籍来源」注册表（`window.listBookSourceBooks("weread")`，需 `books:sources` 权限）读取微信读书插件最近同步的书架；需要安装并启用微信读书插件、填好 API Key 且至少同步过一次。微信读书的书可以搜索/筛选、拖入书架、多选加入；点击在网页弹窗里打开 weread 阅读地址，不能在这里编辑书目。
  - **素材库**：列出素材库里未入仓库的电子书（`listUnmanagedMedia`，需 `media:read`，支持 PDF / EPUB / AZW3 / KFX / MOBI），文件仍在素材库，不建卡；PDF/EPUB 点击直接在弹窗阅读，AZW3/KFX/MOBI 显示与仓库一致的占位说明。
  - **本地文件目录**：点击该来源后，书架里显示一个**书卡大小的「添加本地文件」占位卡**（有书时排在最后一格，无书时就是唯一一格），点击打开系统文件选择框，可多选 PDF / EPUB / AZW3 / KFX / MOBI（与 `EbookCard` 支持的格式一致）；文件保留在原位置，不复制进仓库或素材库、不建卡。PDF/EPUB 点击在弹窗阅读，AZW3/KFX/MOBI 显示占位说明；PDF 卡片用 pdfjs 渲染首页预览（>20MB 或第 20 个之后保留占位）。
  - **自定义书架**：手动书架，书架名称就是分类，不依赖标签/卡盒/规则。工具栏「多选」勾选一批书 →「加入书架」；也可以点卡片右侧「加入书架」逐本勾选，或直接把书籍卡片拖到左侧某个书架行上（多选状态下拖动选中项会一起加入，拖到书架行时该行高亮）。同一本书可以同时加入多个书架，一个书架也可以混合多个来源的书。
  - 在「加入书架」弹窗里可以直接新建书架并加入（已存在同名书架时改为加入现有书架）。
- 工具栏：搜索书名 / 作者 / 出版社 / ISBN / 标签；格式（PDF / EPUB / AZW3 / KFX / MOBI / 无文件）、阅读状态、收藏筛选；排序（最近更新 / 最近阅读 / 书名 / 添加时间）；多选；分页（20/50/100/200）。标题栏最右侧：添加书目、大封面 / 小封面 / 列表。
- 「全部书籍」下的来源分类（缩进在左侧书架栏的「全部书籍」下方）：仓库 / 素材库 / 愿望书目 / 本地文件目录 / 微信读书，只作为「全部书籍」的子筛选，每项右侧显示数量；微信读书、素材库、本地文件目录均已接入（见上）。点击后自动切到书籍视图。
- 卡片角标：左下角显示书籍来源、右下角显示文件格式；进入五个来源分类时不再重复显示来源角标。愿望书目卡片显示书目封面（没有封面时占位）。
- 工具栏的宽度收放顺序：书架/右栏变窄时先收缩工具栏右侧与「N 本」计数之间的空隙，计数紧靠左侧控件后才缩短搜索框（最大 300px、最小 110px，再窄则整条工具栏换行）。宽度由 `ResizeObserver` 实时计算，不依赖固定断点。
- 封面：优先使用书目 `book.cover`（由「添加书目」自动从豆瓣补齐），其次宿主缩略图；没有封面时显示占位。
- 收藏、最近打开记录、书架定义和**没有文件的书目记录**都存在插件模块数据里，按工作空间保存。
- 「添加书目」只在模块工具栏：没有文件的书保存为**插件书目记录**，不创建仓库卡片、不开页签；点击后在插件内部的书目详情里查看/编辑/删除，或导入 PDF/EPUB（导入后创建真正的书籍卡片并移除记录）。
- 打开方式：仓库书籍、素材库 PDF、本地目录 PDF 都走宿主统一的「书籍弹窗」（`open-book-in-modal` → `BookModalHost` 的 EbookCard），微信读书在网页弹窗（同一事件的 `url` 分支）打开；都不会新建页签。弹窗内「在页签中打开」仍可手动升级为页签。
- 有文件的书籍卡片在宿主页签中打开（从仓库模块等其它入口）；书架自身统一用弹窗。
- 拖入 PDF / EPUB 到书架区域，调用宿主导入（`dropFileToWarehouse`）后刷新；单文件导入后会打开书目弹窗补全书目。内部书籍拖拽（拖到书架栏）不会触发导入遮罩。

## 不包含（原项目功能，宿主已有或不属于书架）

- 高亮/标注、PDF / EPUB 阅读器、四色高亮、标注跳转与编辑
- 笔记本（highlight notebooks）、思维导图、FSRS 闪卡
- AI 翻译 / 解释 / 聊天、词典、Quote Cards、Card Studio
- IndexedDB 高亮库、`.hilighter/sync-data.json` 同步、Obsidian vault 扫描

## 数据

- 有文件的书 = 宿主仓库里的 `ebook` 卡片；没有文件的书 = 插件自己的书目记录（`state.records`），不创建仓库卡片。
- 书架结构：`shelves[]` 每项 `{ id, name, items }`，`items` 是书籍引用 `card:<卡片id>` / `record:<记录id>` / `weread:<微信读书书籍id>` / `media-library:<素材库媒体id>` / `local:<本地文件路径>`（手动书架）。书目记录导入成真卡时引用自动改成 `card:<新id>`，删除记录时从所有书架摘掉。
- 微信读书书籍是插件级外部条目（`type: "external"`, `source: "weread"`，不落库），每次刷新经 `window.listBookSourceBooks("weread")` 拉取；来源更新时宿主/微信读书插件派发 `plugin-book-sources-changed`，书架重新拉取。
- 素材库书籍实时来自 `listUnmanagedMedia()`（未入仓库的电子书，支持 PDF/EPUB/AZW3/KFX/MOBI）；本地文件存在 `state.localFiles`（选中的绝对路径，最多 500 个），文件本身不复制、不建卡，PDF/EPUB 打开时 `readEbookFile` 读字节生成 blob URL，AZW3/KFX/MOBI 走宿主占位说明。
- 这两类 PDF 的卡片封面由插件内 pdfjs 渲染首页（`pdf.worker.min.js?raw` 内联成 Blob worker，构建产物约 1.4MB；超过 20MB 或第 20 个之后的文件保留占位，不阻塞列表）。
- 旧版的规则型书架（来源/分类/卡盒）不再支持：加载时只保留其中手动加入过的书作为 `items`，纯规则书架会变空，需要重新多选加入。
- 插件状态（书架定义 / 收藏 / 最近打开 / 书目记录 / 视图设置 / 书架栏显隐）通过 `saveModuleData("state")` 存在当前工作空间的插件数据目录。
- 旧版遗留的「没有 media.url 的 ebook 卡」会在加载时迁移成书目记录（旧卡文件保留为隐藏备份，不在仓库/书架展示；`dismissedLegacyCardIds` 防止重复迁移）。
- 依赖宿主接口：
  - `cards:read` 中的 `loadCards` 与**宿主注入的** `getContentViewItems({ type: "all" })`（返回 `{ items, total }`，每项带 `coverUrl`）。
  - `books:sources` 的 `listBookSourceBooks(sourceId)`（读取微信读书插件注册的书架）。
  - `files:read` 的 `getPathForFile`（本地文件选择用 `<input type="file">` + `getPathForFile`）+ `media:read` 的 `listUnmanagedMedia` / `readEbookFile`（素材库与本地文件来源）+ `media:write` 的 `dropFileToWarehouse`（拖入/导入）。
  - `cards:write` 的 `loadCard` / `saveCard`（给书目记录导入文件时把书目写入新建的真卡）。
  - `events` 的卡片变更通知（刷新书架）。
  - 宿主 `open-book-meta-dialog` 的 record 模式（`detail.record: true` + `requestId`），保存时宿主回传 `book-meta-record-saved`，不创建卡片。
- DOM 事件：
  - 派发 `open-book-in-modal`：`{ cardId }` 打开仓库书籍弹窗、`{ card }` 打开临时/外部卡片（素材库/本地电子书）、`{ url, title }` 打开网页弹窗（微信读书）。
  - 派发 `open-card-in-tab` 打开仓库书籍（弹窗内手动「在页签中打开」仍可升级）。
  - 派发 `open-book-meta-dialog`（`detail.cardId` 可选）打开宿主书目弹窗；宿主保存后会派发 `warehouse-cards-updated`。
  - 监听 `plugin-book-sources-changed` 重新拉取微信读书书架。

## 开发

- 构建：在插件目录执行 `node ../../node_modules/vite/bin/vite.js build`（或先 `npm install` 后 `npm run build`），产物为 `dist/main.js` + `dist/style.css`。
- 测试：`node test/data.test.mjs`（纯 Node，覆盖书架成员归一化/解析/批量增删/引用迁移、来源/格式/状态/收藏筛选、排序、分页）。
- 开发同步：`node dev-sync.js`（构建 watch + 同步到 `Documents/moozi-dev-note/共享/插件/bookshelf/`）。
- 安装：把 `main.js`、`style.css`、`manifest.json` 放进 `<存储根>/共享/插件/bookshelf/`，在「设置 → 集市 → 已下载」启用；首次安装后需要在模块自定义显示中启用「书架」。改主进程/preload（宿主接口）后需重启应用。

## 许可与来源

书架交互设计参考 [HiLighter](https://github.com/PandoraReads/HiLighter)（0BSD License），仅保留书架/书籍管理的交互思路；高亮与笔记相关实现未移植。书架插件本身由莫知维护。
