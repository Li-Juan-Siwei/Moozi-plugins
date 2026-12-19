# CSS 片段模板

1. 复制本目录到 `plugins/<kebab-case-id>/`
2. 修改 `manifest.json`（`category` 必须为 `css`，不需要 `entry`）
3. 在 `style.css` 中编写样式（禁止 `@import` 与远程 `url()`）
4. 运行 `node build-manifest.js` 生成 `plugins.json`

CSS 片段安装并在本空间启用后全局生效，可叠加多个片段，并排在主题样式之后加载。
