# 和风天气（Moozi 天气数据插件）

为主页的「天气」卡片提供和风天气数据：插件启用并配置好 API Host 与 API Key 后，主页天气卡片优先展示和风天气；插件未安装、未启用或未配置时自动回退 Open-Meteo。

## 使用

1. 安装并在本空间启用插件（集市 → 已下载）。
2. 点「已下载 → 和风天气」的齿轮，填写和风天气的 **API Host** 与 **API Key** 并保存（可先点「连通测试」，只用固定测试点验证 Host/Key，不绑定城市）。
   - API Host 在 [和风天气控制台](https://console.qweather.com) 的「设置」里查看；
   - API Key 在控制台的「项目管理 → 创建项目」里查看；
   - 新版接口使用账号专属 API Host（形如 `abcxyz.qweatherapi.com`），不是固定的公共域名。
3. 回到主页的「天气」卡片，点右上角齿轮输入城市并保存（首次未设置城市时直接显示“点击设置城市”）。和风天气生效时这个城市保存在插件里，否则保存为默认天气（Open-Meteo）城市。

## 说明

- 后台插件（`manifest.location = "background"`），不再单独占主页卡片，只向主页「天气」组件提供数据与城市绑定。
- 只读天气接口：`/weather/v1/current`（温度、湿度、风速、能见度）、`/weather/v1/daily` 与 `/airquality/v1/current`（空气质量），城市定位走 `/geo/v2/city/lookup`。
- 请求经 Moozi 主进程转发（`network` 权限），插件不直接访问网络。
- 天气数据展示「和风天气」来源链接，符合其数据许可要求。
- API Key 只存本机 `localStorage`，不随工作空间同步。

## 开发

```bash
npm install
npm run dev   # vite build --watch + 同步产物到 dev 插件目录
npm test      # 纯函数单测
npm run build
```
