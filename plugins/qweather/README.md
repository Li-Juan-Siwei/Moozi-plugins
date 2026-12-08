# 和风天气（Moozi 主页插件）

在 Moozi 主页显示和风天气的实时温度、湿度与今日天气，卡片由宿主负责拖动/缩放，插件只渲染内容。

## 使用

1. 安装并在本空间启用插件（集市 → 已下载）。
2. 打开主页，右上角「组件」菜单里勾选「和风天气」。
3. 点卡片齿轮，填写和风天气的 **API Host** 与 **API Key**，查询城市后保存。
   - API Host / Key 在 [和风天气控制台](https://console.qweather.com) 的「项目管理 → 凭据」里查看；
   - 新版接口使用账号专属 API Host（形如 `abcxyz.qweatherapi.com`），不是固定的公共域名。
4. 设置里可先点「连通测试」确认 Key、Host、城市都对，再保存。

## 说明

- 需要桌面端支持「主页组件」（`manifest.location = "dashboard"`）的版本；更旧的版本会把它当作标题栏模块加载，显示效果不正确。
- 只读天气接口：`/weather/v1/current` 与 `/weather/v1/daily`，城市定位走 `/geo/v2/city/lookup`。
- 请求经 Moozi 主进程转发（`network` 权限），插件不直接访问网络。
- 卡片每 10 分钟自动刷新（页面隐藏时暂停），也可点卡片上的 ↻ 或主页右键「刷新」。
- 天气数据展示「和风天气」来源链接，符合其数据许可要求。
- API Key 只存本机 `localStorage`，不随工作空间同步。

## 开发

```bash
npm install
npm run dev   # vite build --watch + 同步产物到 dev 插件目录
npm test      # 纯函数单测
npm run build
```
