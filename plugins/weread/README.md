# 微信读书（Moozi 插件）

把微信读书的书架、划线和想法带进 Moozi 主面板（标题栏模块）。数据来自微信读书官方 Agent 网关，只读写当前工作空间。

## 功能

- 连接微信读书 API Key（[获取页](https://weread.qq.com/r/weread-skills)），校验后同步书架。
- 显示位置可在「设置 → 集市 → 已下载 → 微信读书 → 设置」里切换：标题栏（主面板）、右侧栏，或两处同时显示，立即生效。
- 书架：搜索书名/作者，按「全部 / 在读 / 读完 / 有笔记」筛选。
- 主面板双栏：左侧书架，右侧显示当前选中书的笔记；右侧栏模式仍是单栏（书架与详情切换）。
- 单书笔记：按章节查看划线与想法，单条复制、整本复制为 Markdown。
- 导入为笔记卡片：每本书生成/更新一张笔记卡片，带标签「微信读书」「读书笔记」；重复导入覆盖正文，保留用户额外标签。
- 本地缓存：书架与笔记存在插件数据里，离线可看；API Key 只存本机 localStorage，不随空间同步。
- 书籍来源：注册宿主「书籍来源」扩展点（`window.registerBookSource`，id `weread`），书架插件的「微信读书」分类可直接读取最近同步的书架；同步完成后书架会自动刷新。

## 权限

- `network`：通过主进程转发微信读书网关请求（绕开浏览器 CORS）。
- `openExternal`：打开微信读书获取页/阅读页。
- `cards:read` / `cards:write`：读取与创建/更新导入的笔记卡片。

## 开发

```bash
npm install
npm run build
node dev-sync.js   # 监听构建并同步到开发版安装目录
```

首次使用需在 `<存储根>/共享/插件/installed.json` 登记 `weread`，或在应用「集市」安装一次。

## 数据

- API Key：`localStorage["moozi:weread:apiKey"]`（仅本机）。
- 书架缓存：`saveModuleData("shelf", …)` → `<空间>/数据/plugins/weread/shelf.json`。
- 笔记缓存：`saveModuleData("notes", …)` → `<空间>/数据/plugins/weread/notes.json`。
- 导入映射：`saveModuleData("state", { imported: { bookId: cardId } })`。

## 说明

微信读书网关不是公开稳定 API；接口变化时以 `src/api.js` 为准，错误会显示在面板里。API Key 等同于账号凭证，不要分享或截图。
