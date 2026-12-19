/**
 * 生成 plugins.json 清单
 *
 * 扫描 plugins/ 下每个插件目录，读取 manifest.json，并对目录内所有文件
 * 计算 SHA-256 哈希（应用端下载后逐文件校验，防止 CDN 缓存污染/传输损坏）。
 *
 * 用法：node build-manifest.js
 */

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const pluginsDir = path.join(__dirname, 'plugins')
const outputPath = path.join(__dirname, 'plugins.json')

// 文本文件按 LF 归一化后再算哈希：git（.gitattributes eol=lf）提交时会把 CRLF
// 转成 LF，CDN 发的是 LF 内容，哈希必须与提交后的字节一致，否则应用端校验失败
const TEXT_EXT = new Set(['.js', '.mjs', '.cjs', '.json', '.css', '.html', '.md', '.svg', '.txt', '.vue'])

function sha256(filePath) {
    let buf = fs.readFileSync(filePath)
    if (TEXT_EXT.has(path.extname(filePath).toLowerCase())) {
        buf = Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n'), 'utf8')
    }
    return crypto.createHash('sha256').update(buf).digest('hex')
}

const problems = []
const list = []

function check(condition, message) {
    if (!condition) problems.push(message)
}

for (const entry of fs.readdirSync(pluginsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const id = entry.name
    const dir = path.join(pluginsDir, id)
    const manifestPath = path.join(dir, 'manifest.json')
    if (!fs.existsSync(manifestPath)) {
        console.warn(`跳过 ${id}：缺少 manifest.json`)
        continue
    }

    let manifest
    try {
        manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
    } catch (e) {
        problems.push(`${id}: manifest.json 不是合法 JSON（${e.message}）`)
        continue
    }

    const before = problems.length
    const isCss = manifest.category === 'css'
    const entryFile = isCss ? 'style.css' : manifest.entry || 'main.js'
    check(/^[a-z0-9][a-z0-9-]*$/.test(id), `${id}: 目录名必须是 kebab-case（小写字母/数字/连字符）`)
    check(!!manifest.name, `${id}: 缺少 name`)
    check(!!manifest.version, `${id}: 缺少 version`)
    if (manifest.category !== undefined) {
        check(
            manifest.category === 'module' || manifest.category === 'game' || manifest.category === 'css',
            `${id}: category 只能是 module/game/css（主题请放 themes 仓）`
        )
    }
    if (manifest.location !== undefined) {
        check(
            ['titleBar', 'rightPanel', 'dashboard', 'background'].includes(manifest.location),
            `${id}: location 只能是 titleBar/rightPanel/dashboard/background`
        )
    }
    check(
        fs.existsSync(path.join(dir, entryFile)),
        `${id}: ${isCss ? '样式文件不存在（style.css）' : `入口文件不存在（entry=${entryFile}）`}`
    )
    if (manifest.dependencies !== undefined) {
        check(Array.isArray(manifest.dependencies), `${id}: dependencies 必须是数组`)
    }
    if (manifest.permissions !== undefined) {
        check(Array.isArray(manifest.permissions), `${id}: permissions 必须是数组`)
    }
    if (problems.length > before) continue

    const files = {}
    for (const f of fs.readdirSync(dir)) {
        const fp = path.join(dir, f)
        if (fs.statSync(fp).isFile()) files[f] = sha256(fp)
    }

    list.push({
        id,
        name: manifest.name || id,
        version: manifest.version || '1.0.0',
        description: manifest.description || '',
        author: manifest.author || '',
        icon: manifest.icon || '',
        entry: entryFile,
        category: manifest.category || 'module',
        dependencies: manifest.dependencies || [],
        permissions: Array.isArray(manifest.permissions) ? manifest.permissions : [],
        files
    })
}

if (problems.length) {
    console.error('插件清单校验失败：')
    for (const message of problems) console.error(`  - ${message}`)
    process.exit(1)
}

fs.writeFileSync(outputPath, JSON.stringify(list, null, 2) + '\n', 'utf-8')
console.log(`已生成 plugins.json（${list.length} 个插件）`)
