// 插件开发同步脚本（无第三方依赖，放在插件目录根运行）
//
//   node dev-sync.js                 # 同步到正式安装版存储根
//   node dev-sync.js --dev           # 同步到开发版 moozi-dev-note
//   node dev-sync.js --root <目录>   # 指定自定义存储根
//   node dev-sync.js --out <目录>    # 直接指定目标插件目录
//
// 应用主进程监听插件安装目录，文件同步后约 1 秒自动重载。
// 首次使用仍需在 installed.json 里登记插件（或在应用「集市」安装一次）。
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const pluginDir = __dirname;
const pluginId = path.basename(pluginDir);

const SHARED_DIR = { zh: "共享", zht: "共享", en: "Shared" };
const PLUGINS_DIR = { zh: "插件", zht: "外掛", en: "plugins" };

function readArg(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : null;
}

const useDev = process.argv.includes("--dev");
const explicitRoot = readArg("--root");
const explicitOut = readArg("--out");

function readFolderLanguage(root) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(root, "folder-language.json"), "utf-8"));
    return data.language || "zh";
  } catch {
    return "zh";
  }
}

function resolveInstallDir() {
  if (explicitOut) return path.resolve(explicitOut);
  const root = explicitRoot
    ? path.resolve(explicitRoot)
    : path.join(os.homedir(), "Documents", useDev ? "moozi-dev-note" : "moozi-note");
  const lang = readFolderLanguage(root);
  return path.join(
    root,
    SHARED_DIR[lang] || SHARED_DIR.zh,
    PLUGINS_DIR[lang] || PLUGINS_DIR.zh,
    pluginId
  );
}

const installDir = resolveInstallDir();

function readManifest() {
  try {
    return JSON.parse(fs.readFileSync(path.join(pluginDir, "manifest.json"), "utf-8"));
  } catch {
    return {};
  }
}

function copyFile(srcRel, destRel = srcRel) {
  const src = path.join(pluginDir, srcRel);
  if (!fs.existsSync(src)) return;
  const dest = path.join(installDir, destRel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  console.log(`[dev-sync] ${srcRel} -> ${dest}`);
}

function syncAll() {
  const manifest = readManifest();
  const entry = manifest.entry || "main.js";

  // Vite 构建类：dist 产物平铺到安装目录根
  if (fs.existsSync(path.join(pluginDir, "dist", "main.js"))) {
    copyFile("dist/main.js", "main.js");
    copyFile("dist/style.css", "style.css");
    copyFile("manifest.json");
    return;
  }

  // 纯 JS 类：根目录的入口与样式
  copyFile("manifest.json");
  copyFile(entry);
  copyFile("style.css");
}

function scheduleSync() {
  clearTimeout(scheduleSync.timer);
  scheduleSync.timer = setTimeout(syncAll, 200);
}

fs.mkdirSync(installDir, { recursive: true });
syncAll();
console.log(`[dev-sync] 插件 ${pluginId} 同步目录: ${installDir}`);
console.log("[dev-sync] 如应用未加载，请先在 installed.json 登记该插件（或在集市安装一次）");

try {
  fs.watch(pluginDir, { recursive: true }, scheduleSync);
  console.log("[dev-sync] 监听中，修改源码/执行构建后自动同步");
} catch (e) {
  // Linux 不支持 recursive；退化为监听关键文件
  for (const name of ["manifest.json", "main.js", "style.css", "dist"]) {
    const p = path.join(pluginDir, name);
    if (fs.existsSync(p)) {
      try {
        fs.watch(p, { recursive: name === "dist" }, scheduleSync);
      } catch {
        /* 忽略无法监听的文件 */
      }
    }
  }
  console.log("[dev-sync] 监听中（降级模式）");
}
