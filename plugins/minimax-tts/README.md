# MiniMax语音朗读（Moozi 插件）

用 MiniMax 把笔记里选中的文字（或剪贴板文字）念出来。

这是**后台插件**（`location: "background"`）：启用后标题栏不会多出按钮、主面板也没有它的页面，功能在 **Ctrl+K 命令面板**里，设置从「设置 → 集市 → 已下载 → MiniMax语音朗读 → 齿轮」打开。

> 本插件改编自 [tau-plugin-tts-minimax](https://github.com/LastKnightCoder/tau-plugin-tts-minimax)（MIT）的请求结构、音色列表与错误码处理，按 Moozi 插件接口重写。

## 用法

1. 在笔记里选中一段文字；
2. 按 **Ctrl+K**，输入「朗读」，选「MiniMax语音：朗读选中文字」；
3. 合成完成后自动播放。

命令面板里还有「MiniMax语音：朗读剪贴板文字」和「MiniMax语音：停止朗读」。合成/播放期间底部会出现状态条，可点「停止」。

启用本插件后，文萃（诗词 / 成语 / 名句 / 典故 / 文赋 / 俗语 / 风物）详情右上角的「朗读」也会优先用 MiniMax 朗读；插件停用或无 Key 时退回浏览器语音。

## 使用前

1. 在 [MiniMax 开放平台](https://platform.minimaxi.com/)创建 API Key。
2. 在应用「设置 → 集市 → 已下载 → MiniMax语音朗读 → 设置」填写 API Key，选择模型与音色。

费用按 MiniMax 的计费规则计入你的账号；合成文字会发送到 MiniMax 服务。

## 音色

- 「音色」下拉已内置常用系统音色（`female-shaonv`、`male-qn-qingse` 等）。
- 不在列表里的系统音色、复刻/自定义音色：把音色 ID 填到「补充音色 ID」，名称可留空（留空显示 ID）；保存后出现在下拉里。
- 模型支持 `speech-2.8-hd` / `speech-2.8-turbo` / `speech-2.6-hd` / `speech-2.6-turbo`，不同模型可用音色可能不同。

## 复刻我的声音

设置面板底部的「复刻我的声音」支持用本地录音创建专属音色：

1. 选择本地录音（MP3 / M4A / WAV，≤20MB，建议 10 秒～5 分钟、环境安静）；
2. 点「开始复刻」，插件先上传参考音频（`/v1/files/upload`，`purpose=voice_clone`），再调用 `/v1/voice_clone` 创建音色；
3. 成功后自动写入「补充音色 ID」，并在「音色」下拉里选中「我的声音」。

录音只用于本次复刻上传，插件不保存音频文件；复刻与合成都会按 MiniMax 的规则计费，账号可能需要完成实名认证。

## 连通测试

设置底部的「连通测试」会用当前填写的配置（不要求先保存）朗读「你好，你正在使用莫知笔记。」，用于确认 Key、服务和音色是否可用；保存按钮在右侧。

## 权限与数据

- `network`：通过主进程转发 MiniMax HTTPS 请求（合成、上传参考音频、创建复刻音色）。
- `openExternal`：打开 MiniMax 控制台。
- API Key、音色与语速参数只保存在本机 `localStorage`（`moozi:minimax-tts:config`），不写入插件数据、不随工作空间同步。
- 合成音频只在内存中播放，不落盘；复刻用的参考音频上传后不在本机保留。

## 限制

- 单次文字上限 5000 字；服务端也有自己的限制，过长请分段。
- 一句一次请求：整段合成完成后才播放。
- 同时启用多个朗读插件（豆包 / 通义 / MiniMax）时，文萃只使用加载顺序第一个；只保留一个启用即可。

## 开发

```bash
npm install
npm test
npm run build
node dev-sync.js
```

首次使用需在 `<存储根>/共享/插件/installed.json` 登记 `minimax-tts`，或在应用「集市」安装一次。核心请求构造与响应解析在 `src/api.js`，测试见 `test/api.test.mjs`。
