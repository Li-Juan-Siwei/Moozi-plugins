(function() {
	// src/config.js
	var CONFIG_KEY = "moozi:eagle-importer:config";
	var DEFAULT_CONFIG = {
		libraryPath: "",
		target: "library",
		filters: {
			folderIds: [],
			includeTags: [],
			excludeTags: [],
			extensions: [],
			minStar: 0,
			modifiedDays: 0,
			includeDeleted: false
		},
		options: {
			useItemName: true,
			importTags: true,
			tagPrefix: "",
			folderTags: false,
			folderTagPrefix: "Eagle/",
			extraTags: "Eagle"
		},
		autoImport: false
	};
	var MAX_LIST = 500;
	var MAX_TEXT = 2e3;
	function stringList(value) {
		if (!Array.isArray(value)) return [];
		const out = [];
		const seen = /* @__PURE__ */ new Set();
		for (const item of value) {
			if (typeof item !== "string") continue;
			const text = item.trim();
			if (!text || seen.has(text)) continue;
			seen.add(text);
			out.push(text);
			if (out.length >= MAX_LIST) break;
		}
		return out;
	}
	function shortText(value, max = 200) {
		return typeof value === "string" ? value.trim().slice(0, max) : "";
	}
	function dedupeNormalizedExts(list) {
		const out = [];
		const seen = /* @__PURE__ */ new Set();
		for (const raw of list) {
			const ext = raw.replace(/^\./, "").toLowerCase();
			if (!ext || seen.has(ext)) continue;
			seen.add(ext);
			out.push(ext);
		}
		return out;
	}
	function normalizeConfig(raw) {
		const src = raw && typeof raw === "object" ? raw : {};
		const filters = src.filters && typeof src.filters === "object" ? src.filters : {};
		const options = src.options && typeof src.options === "object" ? src.options : {};
		const minStar = Math.min(5, Math.max(0, Math.round(Number(filters.minStar) || 0)));
		const modifiedDays = Math.min(3650, Math.max(0, Math.round(Number(filters.modifiedDays) || 0)));
		return {
			libraryPath: shortText(src.libraryPath, MAX_TEXT),
			target: src.target === "warehouse" ? "warehouse" : "library",
			filters: {
				folderIds: stringList(filters.folderIds),
				includeTags: stringList(filters.includeTags),
				excludeTags: stringList(filters.excludeTags),
				extensions: dedupeNormalizedExts(stringList(filters.extensions)),
				minStar,
				modifiedDays,
				includeDeleted: filters.includeDeleted === true
			},
			options: {
				useItemName: options.useItemName !== false,
				importTags: options.importTags !== false,
				tagPrefix: shortText(options.tagPrefix, 60),
				folderTags: options.folderTags === true,
				folderTagPrefix: shortText(options.folderTagPrefix, 60) || DEFAULT_CONFIG.options.folderTagPrefix,
				extraTags: typeof options.extraTags === "string" ? shortText(options.extraTags, 400) : DEFAULT_CONFIG.options.extraTags
			},
			autoImport: src.autoImport === true
		};
	}
	function loadConfigFromStorage(storage = globalThis.localStorage) {
		try {
			const raw = storage?.getItem(CONFIG_KEY);
			if (!raw) return normalizeConfig(null);
			return normalizeConfig(JSON.parse(raw));
		} catch {
			return normalizeConfig(null);
		}
	}
	function saveConfigToStorage(config, storage = globalThis.localStorage) {
		try {
			storage?.setItem(CONFIG_KEY, JSON.stringify(normalizeConfig(config)));
			return true;
		} catch {
			return false;
		}
	}
	function splitTagText(text) {
		return String(text ?? "").split(/[,，、;；\n\r]+/).map((tag) => tag.trim()).filter(Boolean);
	}
	// src/filter.js
	function normalizeExt(ext) {
		return String(ext ?? "").trim().replace(/^\./, "").toLowerCase();
	}
	function tagKey(tag) {
		return String(tag ?? "").trim().toLowerCase();
	}
	function buildFolderIndex(folders = []) {
		const byId = /* @__PURE__ */ new Map();
		const childrenById = /* @__PURE__ */ new Map();
		for (const folder of folders) {
			const id = String(folder?.id ?? "");
			if (!id) continue;
			byId.set(id, folder);
			const parentId = folder.parentId ? String(folder.parentId) : "";
			if (parentId) {
				if (!childrenById.has(parentId)) childrenById.set(parentId, []);
				childrenById.get(parentId).push(id);
			}
		}
		return {
			byId,
			childrenById
		};
	}
	function collectFolderSubtreeIds(folders = [], ids = []) {
		const { childrenById } = buildFolderIndex(folders);
		const out = /* @__PURE__ */ new Set();
		const stack = [...ids].map(String);
		while (stack.length) {
			const id = stack.pop();
			if (out.has(id)) continue;
			out.add(id);
			for (const child of childrenById.get(id) || []) stack.push(child);
		}
		return out;
	}
	function folderPathMap(folders = []) {
		const { byId } = buildFolderIndex(folders);
		const map = /* @__PURE__ */ new Map();
		for (const folder of folders) {
			const id = String(folder?.id ?? "");
			if (!id) continue;
			const parts = [];
			let current = folder;
			let guard = 0;
			while (current && guard < 64) {
				parts.unshift(String(current.name ?? ""));
				current = current.parentId ? byId.get(String(current.parentId)) : null;
				guard += 1;
			}
			map.set(id, parts.filter(Boolean).join("/") || String(folder.name ?? ""));
		}
		return map;
	}
	function matchesFilters(item, filters = {}, context = {}) {
		if (!item || !item.hasFile) return false;
		if (!filters.includeDeleted && item.isDeleted) return false;
		if ((filters.folderIds || []).length) {
			const allowed = context.allowedFolderIds;
			if (!(allowed instanceof Set)) return false;
			if (!(item.folders || []).some((id) => allowed.has(String(id)))) return false;
		}
		const itemTags = (item.tags || []).map(tagKey).filter(Boolean);
		const includeTags = filters.includeTags || [];
		if (includeTags.length) {
			const itemTagSet = new Set(itemTags);
			if (!includeTags.some((tag) => itemTagSet.has(tagKey(tag)))) return false;
		}
		const excludeTags = filters.excludeTags || [];
		if (excludeTags.length) {
			const itemTagSet = new Set(itemTags);
			if (excludeTags.some((tag) => itemTagSet.has(tagKey(tag)))) return false;
		}
		const extensions = filters.extensions || [];
		if (extensions.length) {
			if (!new Set(extensions.map(normalizeExt)).has(normalizeExt(item.ext))) return false;
		}
		const minStar = Number(filters.minStar) || 0;
		if (minStar > 0 && (Number(item.star) || 0) < minStar) return false;
		const modifiedDays = Number(filters.modifiedDays) || 0;
		if (modifiedDays > 0) {
			const now = Number(context.now) || Date.now();
			const modifiedMs = Number(item.modifiedMs) || 0;
			if (!modifiedMs || now - modifiedMs > modifiedDays * 864e5) return false;
		}
		return true;
	}
	function filterItems(items = [], filters = {}, context = {}) {
		return items.filter((item) => matchesFilters(item, filters, context));
	}
	// src/library.js
	var INFO_RE = /\.info$/i;
	var THUMB_RE = /(?:^|[_-])thumbnail\.(?:png|jpe?g|webp|gif)$/i;
	var IGNORED_RE = /(?:^metadata\.json$|^desktop\.ini$|^\.ds_store$|\.url$)/i;
	function normalizeLibraryPath(raw) {
		let path = String(raw ?? "").trim().replace(/^["']|["']$/g, "");
		if (!path) return "";
		path = path.replace(/[\\/]+$/, "");
		const libraryIndex = path.toLowerCase().lastIndexOf(".library");
		if (libraryIndex !== -1) return path.slice(0, libraryIndex + 8);
		if (/[\\/]images$/i.test(path)) return path.replace(/[\\/]images$/i, "");
		if (INFO_RE.test(path)) return path.replace(/[\\/][^\\/]+\.info$/i, "").replace(/[\\/]images$/i, "");
		return path;
	}
	function joinPath(base, name) {
		const left = String(base ?? "").replace(/[\\/]+$/, "");
		const right = String(name ?? "").replace(/^[\\/]+/, "");
		if (!left) return right;
		if (!right) return left;
		return `${left}/${right}`;
	}
	function extensionOf(fileName) {
		const name = String(fileName ?? "");
		const dot = name.lastIndexOf(".");
		if (dot <= 0 || dot === name.length - 1) return "";
		return normalizeExt(name.slice(dot + 1));
	}
	function flattenFolders(tree, parentId = null, depth = 0, out = []) {
		for (const node of Array.isArray(tree) ? tree : []) {
			if (!node || typeof node !== "object") continue;
			const id = node.id != null ? String(node.id) : "";
			if (!id) continue;
			out.push({
				id,
				name: String(node.name ?? "未命名"),
				parentId,
				depth
			});
			flattenFolders(node.children, id, depth + 1, out);
		}
		return out;
	}
	function isIgnoredSidecar(name) {
		const text = String(name ?? "");
		return IGNORED_RE.test(text) || THUMB_RE.test(text);
	}
	function pickAssetFile(dirEntry, meta = {}) {
		const files = (dirEntry?.children || []).filter((entry) => entry && !entry.isDirectory && !isIgnoredSidecar(entry.name));
		if (!files.length) return null;
		const name = String(meta?.name ?? "").trim();
		const ext = normalizeExt(meta?.ext);
		if (name && ext) {
			const exact = files.find((file) => file.name.toLowerCase() === `${name}.${ext}`.toLowerCase());
			if (exact) return exact;
			const byName = files.find((file) => file.name.toLowerCase().startsWith(`${name}.`.toLowerCase()));
			if (byName) return byName;
		}
		if (!ext) return files.length === 1 ? files[0] : null;
		const sameExt = files.filter((file) => extensionOf(file.name) === ext);
		return (sameExt.length ? sameExt : files).slice().sort((a, b) => (Number(b.size) || 0) - (Number(a.size) || 0))[0];
	}
	function buildItemFromDir(dirEntry, dirPath, meta = {}) {
		const dirId = String(dirEntry?.name ?? "").replace(INFO_RE, "");
		const asset = pickAssetFile(dirEntry, meta);
		const ext = normalizeExt(meta?.ext) || (asset ? extensionOf(asset.name) : "");
		const modifiedMs = Number(meta?.lastModified) || Number(meta?.modificationTime) || Number(meta?.mtime) || Number(asset?.modifiedAt) || 0;
		return {
			id: dirId,
			name: String(meta?.name ?? "").trim() || (asset ? asset.name.replace(/\.[^.]+$/, "") : dirId),
			ext,
			size: Number(meta?.size) || Number(asset?.size) || 0,
			width: Number(meta?.width) || 0,
			height: Number(meta?.height) || 0,
			tags: Array.isArray(meta?.tags) ? meta.tags.filter((tag) => typeof tag === "string" && tag.trim()).map((tag) => tag.trim()) : [],
			folders: Array.isArray(meta?.folders) ? meta.folders.filter((id) => id != null).map((id) => String(id)) : [],
			star: Math.min(5, Math.max(0, Number(meta?.star) || 0)),
			isDeleted: meta?.isDeleted === true,
			annotation: typeof meta?.annotation === "string" ? meta.annotation : "",
			url: typeof meta?.url === "string" ? meta.url : "",
			modifiedMs,
			hasFile: Boolean(asset),
			fileName: asset ? String(asset.name) : "",
			filePath: asset ? joinPath(dirPath, asset.name) : "",
			dirName: String(dirEntry?.name ?? "")
		};
	}
	function addCount(map, key, amount = 1) {
		if (!key) return;
		map.set(key, (map.get(key) || 0) + amount);
	}
	function collectTagStats(items = []) {
		const byKey = /* @__PURE__ */ new Map();
		for (const item of items) for (const raw of item.tags || []) {
			const name = String(raw ?? "").trim();
			if (!name) continue;
			const key = name.toLowerCase();
			const current = byKey.get(key);
			if (current) current.count += 1;
			else byKey.set(key, {
				name,
				count: 1
			});
		}
		return [...byKey.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "zh"));
	}
	function collectExtStats(items = []) {
		const map = /* @__PURE__ */ new Map();
		for (const item of items) {
			if (!item.hasFile) continue;
			addCount(map, normalizeExt(item.ext) || "无扩展名");
		}
		return [...map.entries()].map(([ext, count]) => ({
			ext,
			count
		})).sort((a, b) => b.count - a.count || a.ext.localeCompare(b.ext));
	}
	function computeFolderCounts(items = [], folders = []) {
		const parentById = /* @__PURE__ */ new Map();
		for (const folder of folders) parentById.set(String(folder.id), folder.parentId || null);
		const counts = /* @__PURE__ */ new Map();
		for (const item of items) {
			const seen = /* @__PURE__ */ new Set();
			for (const rawId of item.folders || []) {
				let id = String(rawId);
				let guard = 0;
				while (id && parentById.has(id) && guard < 64) {
					if (!seen.has(id)) {
						seen.add(id);
						addCount(counts, id);
					}
					id = parentById.get(id) || "";
					guard += 1;
				}
			}
		}
		return Object.fromEntries(counts);
	}
	function mapLimit(list, limit, worker) {
		const size = Math.max(1, Math.min(Number(limit) || 1, list.length || 1));
		let cursor = 0;
		const runners = Array.from({ length: size }, async () => {
			while (cursor < list.length) {
				const index = cursor++;
				await worker(list[index], index);
			}
		});
		return Promise.all(runners);
	}
	function libraryNameOf(path) {
		const parts = String(path ?? "").split(/[\\/]+/).filter(Boolean);
		return (parts[parts.length - 1] || "Eagle 资源库").replace(/\.library$/i, "");
	}
	async function scanLibrary(api, libraryPath, options = {}) {
		if (!api?.readDirectory || !api?.readFile) throw new Error("插件运行环境不可用");
		const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
		const concurrency = Number(options.concurrency) || 6;
		const root = normalizeLibraryPath(libraryPath);
		if (!root) throw new Error("请先选择 Eagle 资源库目录");
		onProgress({
			phase: "root",
			done: 0,
			total: 0
		});
		let rootMeta = null;
		try {
			const result = await api.readFile(joinPath(root, "metadata.json"), { encoding: "utf-8" });
			if (result?.success && result.data) rootMeta = JSON.parse(result.data);
		} catch {}
		const folders = flattenFolders(rootMeta?.folders || []);
		const imagesDir = joinPath(root, "images");
		const dirResult = await api.readDirectory(imagesDir);
		if (!dirResult?.success) throw new Error(`无法读取资源库 images 目录：${dirResult?.error || "路径不存在或不是 Eagle 资源库"}`);
		const infoDirs = (dirResult.items || []).filter((entry) => entry?.isDirectory && INFO_RE.test(entry.name));
		if (!infoDirs.length) throw new Error("资源库里还没有素材（images 下没有 .info 条目）");
		const items = [];
		let unreadableCount = 0;
		let done = 0;
		onProgress({
			phase: "parse",
			done: 0,
			total: infoDirs.length
		});
		await mapLimit(infoDirs, concurrency, async (dirEntry) => {
			const dirPath = joinPath(imagesDir, dirEntry.name);
			let meta = {};
			try {
				const file = await api.readFile(joinPath(dirPath, "metadata.json"), { encoding: "utf-8" });
				if (file?.success && file.data) meta = JSON.parse(file.data);
				else unreadableCount += 1;
			} catch {
				unreadableCount += 1;
			}
			items.push(buildItemFromDir(dirEntry, dirPath, meta));
			done += 1;
			if (done % 10 === 0 || done === infoDirs.length) onProgress({
				phase: "parse",
				done,
				total: infoDirs.length
			});
		});
		items.sort((a, b) => (Number(b.modifiedMs) || 0) - (Number(a.modifiedMs) || 0) || a.name.localeCompare(b.name, "zh"));
		const hasFileCount = items.filter((item) => item.hasFile).length;
		const deletedCount = items.filter((item) => item.isDeleted).length;
		const bookmarkCount = items.length - hasFileCount;
		return {
			libraryPath: root,
			libraryName: libraryNameOf(root),
			folders,
			items,
			total: items.length,
			hasFileCount,
			deletedCount,
			bookmarkCount,
			unreadableCount,
			tagStats: collectTagStats(items),
			extStats: collectExtStats(items),
			folderCounts: computeFolderCounts(items, folders),
			scannedAt: Date.now()
		};
	}
	// src/importer.js
	var MAX_TAGS = 60;
	var MAX_ERRORS = 100;
	function buildTagsForItem(item, options = {}, folderPaths = /* @__PURE__ */ new Map()) {
		const tags = [];
		const seen = /* @__PURE__ */ new Set();
		const push = (raw) => {
			const tag = String(raw ?? "").trim();
			if (!tag) return;
			const key = tag.toLowerCase();
			if (seen.has(key)) return;
			seen.add(key);
			tags.push(tag);
		};
		for (const tag of splitTagText(options.extraTags)) push(tag);
		if (options.importTags !== false) {
			const prefix = String(options.tagPrefix ?? "").trim();
			for (const raw of item.tags || []) push(prefix + String(raw ?? "").trim());
		}
		if (options.folderTags === true) {
			const prefix = String(options.folderTagPrefix ?? "").trim();
			for (const id of item.folders || []) {
				const path = folderPaths.get(String(id));
				if (path) push(prefix + path);
			}
		}
		return tags.slice(0, MAX_TAGS);
	}
	async function runImport(config = {}) {
		const { api, items = [], state, options = {}, target = "library", folderPaths = /* @__PURE__ */ new Map(), onProgress = () => {}, shouldCancel = () => false, saveState = async () => {}, saveEvery = 50, yieldEvery = 4, now = () => Date.now() } = config;
		if (target === "library" && !api?.importFileToMediaLibrary) throw new Error("当前应用版本不支持导入素材库，请重启或升级应用后重试");
		if (target === "warehouse" && !api?.dropFileToWarehouse) throw new Error("插件运行环境不可用");
		if (!state?.map) throw new Error("导入记录未加载");
		const result = {
			imported: 0,
			failed: 0,
			skipped: 0,
			cancelled: false,
			errors: []
		};
		const total = items.length;
		let processed = 0;
		for (const item of items) {
			if (shouldCancel()) {
				result.cancelled = true;
				break;
			}
			if (state.map[item.id]) {
				result.skipped += 1;
				processed += 1;
				continue;
			}
			if (!item.hasFile || !item.filePath) {
				result.failed += 1;
				addError(result, item, "没有可导入的实体文件（网页书签或预览条目）");
				processed += 1;
				onProgress(summaryProgress(result, processed, total, item));
				continue;
			}
			let response;
			try {
				response = target === "warehouse" ? await api.dropFileToWarehouse(item.filePath, {
					title: options.useItemName === false ? void 0 : item.name,
					tags: buildTagsForItem(item, options, folderPaths)
				}) : await api.importFileToMediaLibrary(item.filePath);
			} catch (error) {
				response = {
					success: false,
					error: error?.message || String(error)
				};
			}
			if (response?.success) {
				state.map[item.id] = {
					cardId: response.cardId != null ? String(response.cardId) : "",
					mediaId: response.id != null ? String(response.id) : "",
					type: response.type || "",
					target,
					fileName: response.fileName || item.fileName || "",
					importedAt: now()
				};
				result.imported += 1;
			} else {
				result.failed += 1;
				addError(result, item, response?.error || "导入失败");
			}
			processed += 1;
			onProgress(summaryProgress(result, processed, total, item));
			if (saveEvery > 0 && processed % saveEvery === 0) await saveState(state);
			if (yieldEvery > 0 && processed % yieldEvery === 0) await new Promise((resolve) => setTimeout(resolve, 0));
		}
		await saveState(state);
		return result;
	}
	function summaryProgress(result, processed, total, item) {
		return {
			done: processed,
			total,
			imported: result.imported,
			failed: result.failed,
			skipped: result.skipped,
			current: item?.name || ""
		};
	}
	function addError(result, item, message) {
		if (result.errors.length >= MAX_ERRORS) return;
		result.errors.push({
			key: item?.id || "",
			name: item?.name || item?.fileName || item?.id || "未命名",
			error: String(message ?? "导入失败")
		});
	}
	// src/state.js
	var STATE_TYPE = "import-state";
	function normalizeImportState(raw) {
		const src = raw && typeof raw === "object" ? raw : {};
		const map = {};
		if (src.map && typeof src.map === "object") for (const [key, value] of Object.entries(src.map)) {
			if (!key || !value || typeof value !== "object") continue;
			map[key] = {
				cardId: value.cardId != null ? String(value.cardId) : "",
				mediaId: value.mediaId != null ? String(value.mediaId) : "",
				type: typeof value.type === "string" ? value.type : "",
				target: value.target === "warehouse" ? "warehouse" : "library",
				fileName: typeof value.fileName === "string" ? value.fileName : "",
				importedAt: Number(value.importedAt) || 0
			};
		}
		return {
			map,
			lastRunAt: Number(src.lastRunAt) || 0,
			lastImported: Number(src.lastImported) || 0,
			lastFailed: Number(src.lastFailed) || 0
		};
	}
	async function loadImportState(api) {
		try {
			const result = await api?.loadModuleData?.(STATE_TYPE);
			if (result?.success) return normalizeImportState(result.data);
		} catch (error) {
			console.warn("[EagleImporter] 读取导入记录失败:", error);
		}
		return normalizeImportState(null);
	}
	async function saveImportState(api, state) {
		if (!api?.saveModuleData) return;
		try {
			const payload = JSON.parse(JSON.stringify(normalizeImportState(state)));
			await api.saveModuleData(STATE_TYPE, payload);
		} catch (error) {
			console.warn("[EagleImporter] 保存导入记录失败:", error);
		}
	}
	// src/ui.js
	var toastTimer = null;
	var toastEl = null;
	var progressEl = null;
	var progressTextEl = null;
	var progressTitleEl = null;
	var progressBarEl = null;
	var progressCancelEl = null;
	function notify(message) {
		if (!message || typeof document === "undefined") return;
		removeToast();
		toastEl = document.createElement("div");
		toastEl.className = "eagle-importer-toast";
		toastEl.textContent = String(message);
		document.body.appendChild(toastEl);
		requestAnimationFrame(() => toastEl?.classList.add("is-visible"));
		toastTimer = setTimeout(() => {
			toastEl?.classList.remove("is-visible");
			toastTimer = setTimeout(removeToast, 200);
		}, 3200);
	}
	function removeToast() {
		clearTimeout(toastTimer);
		toastTimer = null;
		toastEl?.remove();
		toastEl = null;
	}
	function showProgress(onCancel) {
		if (typeof document === "undefined") return;
		if (!progressEl) {
			progressEl = document.createElement("div");
			progressEl.className = "eagle-importer-progress";
			progressEl.innerHTML = `
      <div class="eagle-importer-progress-title"></div>
      <div class="eagle-importer-progress-text"></div>
      <div class="eagle-importer-progress-bar"><i></i></div>
      <button type="button" class="eagle-importer-progress-cancel">取消</button>
    `;
			progressTitleEl = progressEl.querySelector(".eagle-importer-progress-title");
			progressTextEl = progressEl.querySelector(".eagle-importer-progress-text");
			progressBarEl = progressEl.querySelector(".eagle-importer-progress-bar i");
			progressCancelEl = progressEl.querySelector(".eagle-importer-progress-cancel");
		}
		progressCancelEl.onclick = () => {
			if (typeof onCancel === "function") onCancel();
		};
		if (!progressEl.isConnected) document.body.appendChild(progressEl);
	}
	function updateProgress({ title, text, percent } = {}) {
		if (!progressEl) return;
		if (progressTitleEl && title != null) progressTitleEl.textContent = title;
		if (progressTextEl && text != null) progressTextEl.textContent = text;
		if (progressBarEl) {
			const value = Math.max(0, Math.min(100, Number(percent) || 0));
			progressBarEl.style.width = `${value.toFixed(1)}%`;
		}
		progressBarEl?.parentElement?.classList.toggle("is-indeterminate", !(Number(percent) > 0));
	}
	function hideProgress() {
		progressEl?.remove();
		progressEl = null;
		progressTitleEl = null;
		progressTextEl = null;
		progressBarEl = null;
		progressCancelEl = null;
	}
	// src/store.js
	function getApi() {
		return globalThis.window?.electronAPI;
	}
	function emptyProgress() {
		return {
			done: 0,
			total: 0,
			imported: 0,
			failed: 0,
			skipped: 0,
			current: ""
		};
	}
	function createStore() {
		const config = Vue.reactive(loadConfigFromStorage());
		const scan = Vue.shallowRef(null);
		const importState = Vue.shallowRef(normalizeImportState(null));
		const ui = Vue.reactive({
			workspaceName: "",
			stateLoaded: false,
			scanning: false,
			scanPhase: "",
			scanDone: 0,
			scanTotal: 0,
			libraryError: "",
			importing: false,
			progress: emptyProgress(),
			summary: "",
			errors: []
		});
		let runToken = null;
		let autoTimer = null;
		const folders = Vue.computed(() => scan.value?.folders || []);
		const folderPaths = Vue.computed(() => folderPathMap(folders.value));
		const allowedFolderIds = Vue.computed(() => collectFolderSubtreeIds(folders.value, config.filters.folderIds));
		const matchedItems = Vue.computed(() => {
			const result = scan.value;
			if (!result) return [];
			return filterItems(result.items, config.filters, {
				allowedFolderIds: allowedFolderIds.value,
				now: Date.now()
			});
		});
		const pendingItems = Vue.computed(() => {
			const map = importState.value.map;
			return matchedItems.value.filter((item) => !map[item.id]);
		});
		const importedMatchedCount = Vue.computed(() => matchedItems.value.length - pendingItems.value.length);
		function persistConfig() {
			saveConfigToStorage(config);
		}
		async function loadState() {
			const api = getApi();
			if (!api?.loadModuleData) {
				ui.stateLoaded = true;
				return;
			}
			importState.value = await loadImportState(api);
			ui.stateLoaded = true;
		}
		async function saveState(state) {
			const api = getApi();
			if (!api?.saveModuleData) return;
			await saveImportState(api, state);
		}
		async function scanLibrary$1(options = {}) {
			if (ui.scanning) return scan.value;
			const api = getApi();
			if (!api?.readDirectory || !api?.readFile) {
				ui.libraryError = "插件运行环境不可用，请重启应用后重试";
				return null;
			}
			const rawPath = String(config.libraryPath || "").trim();
			if (!rawPath) {
				ui.libraryError = "请先选择 Eagle 资源库目录";
				return null;
			}
			const normalizedPath = normalizeLibraryPath(rawPath);
			if (!normalizedPath) {
				ui.libraryError = "请先选择 Eagle 资源库目录";
				return null;
			}
			config.libraryPath = normalizedPath;
			persistConfig();
			ui.scanning = true;
			ui.libraryError = "";
			ui.scanPhase = "root";
			ui.scanDone = 0;
			ui.scanTotal = 0;
			const overlay = options.overlay === true;
			if (overlay) showProgress(() => cancelImport());
			try {
				const result = await scanLibrary(api, normalizedPath, { onProgress: (progress) => {
					ui.scanPhase = progress.phase;
					ui.scanDone = progress.done;
					ui.scanTotal = progress.total;
					if (overlay) updateProgress({
						title: "正在读取 Eagle 资源库",
						text: progress.phase === "parse" && progress.total ? `已读取 ${progress.done} / ${progress.total} 个条目` : "正在读取资源库目录…",
						percent: progress.total ? progress.done / progress.total * 100 : 0
					});
				} });
				scan.value = result;
				pruneFolderSelection(result.folders);
				return result;
			} catch (error) {
				scan.value = null;
				ui.libraryError = error?.message || String(error);
				return null;
			} finally {
				ui.scanning = false;
				if (overlay) hideProgress();
			}
		}
		async function pickLibrary() {
			const api = getApi();
			if (!api?.selectPhotoPaths) {
				ui.libraryError = "当前环境不支持选择目录，请手动粘贴资源库路径";
				return "";
			}
			let result;
			try {
				result = await api.selectPhotoPaths();
			} catch (error) {
				ui.libraryError = error?.message || "选择目录失败";
				return "";
			}
			if (!result?.success || result.canceled) return "";
			const items = Array.isArray(result.items) ? result.items : [];
			const first = items.find((item) => item?.isDirectory) || items[0];
			if (!first?.path) return "";
			const path = normalizeLibraryPath(first.path);
			if (!path) return "";
			config.libraryPath = path;
			persistConfig();
			await scanLibrary$1();
			return path;
		}
		function pruneFolderSelection(folders) {
			const available = new Set((folders || []).map((folder) => String(folder.id)));
			const next = config.filters.folderIds.filter((id) => available.has(String(id)));
			if (next.length !== config.filters.folderIds.length) {
				config.filters.folderIds = next;
				persistConfig();
			}
		}
		async function startImport(options = {}) {
			if (ui.importing) return null;
			if (ui.scanning) {
				if (!options.silent) notify("正在读取 Eagle 资源库，请稍后再试");
				return null;
			}
			const api = getApi();
			const target = config.target === "warehouse" ? "warehouse" : "library";
			if (target === "library" && !api?.importFileToMediaLibrary) {
				const message = "当前应用版本不支持导入素材库，请重启应用后重试";
				if (!options.silent) notify(message);
				else ui.libraryError = message;
				return null;
			}
			if (target === "warehouse" && !api?.dropFileToWarehouse) {
				if (!options.silent) notify("插件运行环境不可用，请重启应用后重试");
				return null;
			}
			persistConfig();
			const token = {};
			runToken = token;
			const workspaceAtStart = ui.workspaceName;
			let result = scan.value;
			const scanStale = !result || Date.now() - (Number(result.scannedAt) || 0) > 3e5;
			if (options.rescan === true || scanStale) result = await scanLibrary$1({ overlay: options.auto === true });
			if (token !== runToken) return null;
			if (!result) {
				runToken = null;
				if (!options.silent) notify(ui.libraryError || "读取 Eagle 资源库失败");
				return null;
			}
			const list = pendingItems.value.slice();
			if (!list.length) {
				runToken = null;
				if (!options.silent) notify("没有符合筛选条件且尚未导入的素材");
				return null;
			}
			const state = importState.value;
			const total = list.length;
			ui.importing = true;
			ui.summary = "";
			ui.errors = [];
			ui.progress = {
				...emptyProgress(),
				total
			};
			const isStale = () => token !== runToken || ui.workspaceName !== workspaceAtStart;
			showProgress(() => cancelImport());
			updateProgress({
				title: "正在导入 Eagle 素材",
				text: `0 / ${total}`,
				percent: 0
			});
			try {
				const imported = await runImport({
					api,
					items: list,
					state,
					options: config.options,
					target,
					folderPaths: folderPaths.value,
					shouldCancel: isStale,
					saveState: async (nextState) => {
						if (ui.workspaceName !== workspaceAtStart) return;
						await saveState(nextState);
					},
					onProgress: (progress) => {
						if (isStale()) return;
						ui.progress = progress;
						updateProgress({
							title: "正在导入 Eagle 素材",
							text: `${progress.done} / ${progress.total}（成功 ${progress.imported} · 失败 ${progress.failed}）`,
							percent: progress.total ? progress.done / progress.total * 100 : 0
						});
					}
				});
				if (!isStale()) {
					state.lastRunAt = Date.now();
					state.lastImported = imported.imported;
					state.lastFailed = imported.failed;
					Vue.triggerRef(importState);
					await saveState(state);
					const parts = [`成功 ${imported.imported} 条`];
					if (imported.failed) parts.push(`失败 ${imported.failed} 条`);
					if (imported.skipped) parts.push(`跳过 ${imported.skipped} 条`);
					if (imported.cancelled) parts.push("已取消");
					const targetLabel = target === "warehouse" ? "仓库" : "素材库";
					ui.summary = `${targetLabel}：${parts.join(" · ")}`;
					ui.errors = imported.errors;
					notify(`Eagle 素材导入到${targetLabel}：${parts.join(" · ")}`);
				}
				return imported;
			} catch (error) {
				if (!isStale()) {
					ui.summary = `导入中断：${error?.message || error}`;
					notify(ui.summary);
				}
				return null;
			} finally {
				if (token === runToken) {
					ui.importing = false;
					hideProgress();
				}
			}
		}
		function cancelImport() {
			if (!ui.importing && !ui.scanning) return;
			const wasScanning = !ui.importing && ui.scanning;
			runToken = null;
			ui.importing = false;
			hideProgress();
			notify(wasScanning ? "已取消读取资源库" : "已停止导入（已导入的素材保留在仓库里）");
		}
		async function resetImportState() {
			if (ui.importing) return;
			importState.value = normalizeImportState(null);
			Vue.triggerRef(importState);
			await saveState(importState.value);
			ui.summary = "已清空导入记录，下次会重新导入全部符合条件的素材";
			ui.errors = [];
		}
		function scheduleAuto() {
			clearTimeout(autoTimer);
			autoTimer = null;
			if (!config.autoImport || !config.libraryPath || !ui.stateLoaded) return;
			autoTimer = setTimeout(() => {
				autoTimer = null;
				startImport({
					silent: true,
					auto: true
				});
			}, 8e3);
		}
		async function init() {
			const api = getApi();
			try {
				const current = await api?.getCurrentWorkspace?.();
				if (current?.success) ui.workspaceName = current.workspaceName || "";
			} catch {}
			await loadState();
			scheduleAuto();
		}
		function handleWorkspaceChanged(event) {
			runToken = null;
			clearTimeout(autoTimer);
			autoTimer = null;
			ui.importing = false;
			ui.progress = emptyProgress();
			ui.summary = "";
			ui.errors = [];
			ui.libraryError = "";
			scan.value = null;
			importState.value = normalizeImportState(null);
			const detail = event?.detail || {};
			ui.workspaceName = detail.name || detail.id || ui.workspaceName || "";
			hideProgress();
			(async () => {
				await loadState();
				scheduleAuto();
			})();
		}
		function cleanup() {
			runToken = null;
			clearTimeout(autoTimer);
			autoTimer = null;
			ui.importing = false;
			hideProgress();
			removeToast();
		}
		return {
			config,
			scan,
			importState,
			ui,
			folders,
			folderPaths,
			allowedFolderIds,
			matchedItems,
			pendingItems,
			importedMatchedCount,
			persistConfig,
			loadState,
			scanLibrary: scanLibrary$1,
			pickLibrary,
			startImport,
			cancelImport,
			resetImportState,
			scheduleAuto,
			handleWorkspaceChanged,
			init,
			cleanup
		};
	}
	var store$1 = null;
	function useEagleStore() {
		if (!store$1) store$1 = createStore();
		return store$1;
	}
	// src/EagleSettings.vue
	var _hoisted_1 = { class: "eagle-importer-settings" };
	var _hoisted_2 = { class: "eagle-importer-section" };
	var _hoisted_3 = { class: "eagle-importer-row" };
	var _hoisted_4 = ["disabled"];
	var _hoisted_5 = ["disabled"];
	var _hoisted_6 = {
		key: 0,
		class: "eagle-importer-hint"
	};
	var _hoisted_7 = {
		key: 1,
		class: "eagle-importer-hint is-error"
	};
	var _hoisted_8 = {
		key: 2,
		class: "eagle-importer-hint"
	};
	var _hoisted_9 = {
		key: 0,
		class: "eagle-importer-section"
	};
	var _hoisted_10 = {
		key: 0,
		class: "eagle-importer-field"
	};
	var _hoisted_11 = { class: "eagle-importer-folder-list" };
	var _hoisted_12 = ["checked", "onChange"];
	var _hoisted_13 = { class: "name" };
	var _hoisted_14 = { class: "count" };
	var _hoisted_15 = {
		key: 1,
		class: "eagle-importer-field"
	};
	var _hoisted_16 = { class: "eagle-importer-tag-list" };
	var _hoisted_17 = ["checked", "onChange"];
	var _hoisted_18 = { class: "name" };
	var _hoisted_19 = { class: "count" };
	var _hoisted_20 = {
		key: 0,
		class: "eagle-importer-hint"
	};
	var _hoisted_21 = {
		key: 0,
		class: "eagle-importer-chips"
	};
	var _hoisted_22 = ["onClick"];
	var _hoisted_23 = { class: "eagle-importer-field" };
	var _hoisted_24 = {
		key: 2,
		class: "eagle-importer-field"
	};
	var _hoisted_25 = { class: "eagle-importer-tag-list" };
	var _hoisted_26 = ["checked", "onChange"];
	var _hoisted_27 = { class: "name" };
	var _hoisted_28 = { class: "count" };
	var _hoisted_29 = { class: "eagle-importer-field" };
	var _hoisted_30 = { class: "eagle-importer-inline" };
	var _hoisted_31 = ["value"];
	var _hoisted_32 = ["value"];
	var _hoisted_33 = {
		key: 1,
		class: "eagle-importer-section"
	};
	var _hoisted_34 = { class: "eagle-importer-field" };
	var _hoisted_35 = { class: "eagle-importer-option" };
	var _hoisted_36 = { class: "eagle-importer-option" };
	var _hoisted_37 = { class: "eagle-importer-option" };
	var _hoisted_38 = {
		key: 0,
		class: "eagle-importer-field"
	};
	var _hoisted_39 = {
		key: 1,
		class: "eagle-importer-field"
	};
	var _hoisted_40 = { class: "eagle-importer-field" };
	var _hoisted_41 = { class: "eagle-importer-section" };
	var _hoisted_42 = { class: "eagle-importer-field" };
	var _hoisted_43 = { class: "eagle-importer-inline" };
	var _hoisted_44 = {
		key: 0,
		class: "eagle-importer-hint"
	};
	var _hoisted_45 = { class: "eagle-importer-option" };
	var _hoisted_46 = { class: "eagle-importer-actions" };
	var _hoisted_47 = ["disabled"];
	var _hoisted_48 = {
		key: 1,
		class: "eagle-importer-hint"
	};
	var _hoisted_49 = {
		key: 1,
		class: "eagle-importer-progress-bar"
	};
	var _hoisted_50 = {
		key: 2,
		class: "eagle-importer-hint"
	};
	var _hoisted_51 = {
		key: 3,
		class: "eagle-importer-errors"
	};
	var _hoisted_52 = { class: "eagle-importer-actions" };
	var _hoisted_53 = ["disabled"];
	var _sfc_main = {
		__name: "EagleSettings",
		setup(__props) {
			const store = useEagleStore();
			const { config, scan, ui, matchedItems, pendingItems, importedMatchedCount, persistConfig, scanLibrary, startImport: runImportNow, cancelImport, resetImportState, scheduleAuto } = store;
			const tagSearch = Vue.ref("");
			const excludeText = Vue.ref((config.filters.excludeTags || []).join("，"));
			const resetConfirm = Vue.ref(false);
			let resetTimer = null;
			let persistTimer = null;
			const starOptions = [
				{
					value: 0,
					label: "不限"
				},
				{
					value: 1,
					label: "≥ 1 星"
				},
				{
					value: 2,
					label: "≥ 2 星"
				},
				{
					value: 3,
					label: "≥ 3 星"
				},
				{
					value: 4,
					label: "≥ 4 星"
				},
				{
					value: 5,
					label: "5 星"
				}
			];
			const dayOptions = [
				{
					value: 0,
					label: "不限"
				},
				{
					value: 7,
					label: "7 天内"
				},
				{
					value: 30,
					label: "30 天内"
				},
				{
					value: 90,
					label: "90 天内"
				},
				{
					value: 365,
					label: "365 天内"
				}
			];
			const selectedFolderSet = Vue.computed(() => new Set(config.filters.folderIds));
			const selectedIncludeSet = Vue.computed(() => new Set(config.filters.includeTags.map((tag) => tag.toLowerCase())));
			const selectedExtSet = Vue.computed(() => new Set(config.filters.extensions));
			const childIdsMap = Vue.computed(() => {
				const map = /* @__PURE__ */ new Map();
				for (const folder of scan.value?.folders || []) {
					const parentId = folder.parentId ? String(folder.parentId) : "";
					if (!parentId) continue;
					if (!map.has(parentId)) map.set(parentId, []);
					map.get(parentId).push(folder.id);
				}
				return map;
			});
			const visibleTags = Vue.computed(() => {
				const keyword = tagSearch.value.trim().toLowerCase();
				const list = scan.value?.tagStats || [];
				return (keyword ? list.filter((tag) => tag.name.toLowerCase().includes(keyword)) : list).slice(0, 200);
			});
			const matchedCount = Vue.computed(() => matchedItems.value.length);
			const pendingCount = Vue.computed(() => pendingItems.value.length);
			const scanText = Vue.computed(() => {
				if (ui.scanPhase === "parse") return `已读取 ${ui.scanDone} / ${ui.scanTotal}`;
				return "正在读取目录…";
			});
			const progressPercent = Vue.computed(() => {
				const { done, total } = ui.progress;
				if (!total) return 0;
				return Math.min(100, done / total * 100);
			});
			const progressText = Vue.computed(() => {
				const { done, total, imported, failed } = ui.progress;
				return `${done} / ${total} · 成功 ${imported} · 失败 ${failed}`;
			});
			function collectSubtree(id) {
				const out = [];
				const stack = [String(id)];
				while (stack.length) {
					const current = stack.pop();
					out.push(current);
					for (const child of childIdsMap.value.get(current) || []) stack.push(String(child));
				}
				return out;
			}
			function toggleFolder(folder) {
				const id = String(folder.id);
				const ids = collectSubtree(id);
				const set = new Set(config.filters.folderIds);
				const selected = set.has(id);
				for (const item of ids) if (selected) set.delete(item);
				else set.add(item);
				config.filters.folderIds = [...set];
				persist();
			}
			function selectAllFolders() {
				config.filters.folderIds = (scan.value?.folders || []).map((folder) => folder.id);
				persist();
			}
			function clearFolders() {
				config.filters.folderIds = [];
				persist();
			}
			function toggleIncludeTag(name) {
				const key = name.toLowerCase();
				const set = new Set(config.filters.includeTags);
				const existing = [...set].find((tag) => tag.toLowerCase() === key);
				if (existing) set.delete(existing);
				else set.add(name);
				config.filters.includeTags = [...set];
				persist();
			}
			function removeIncludeTag(name) {
				config.filters.includeTags = config.filters.includeTags.filter((tag) => tag !== name);
				persist();
			}
			function toggleExt(ext) {
				const set = new Set(config.filters.extensions);
				if (set.has(ext)) set.delete(ext);
				else set.add(ext);
				config.filters.extensions = [...set];
				persist();
			}
			function applyExcludeTags() {
				config.filters.excludeTags = splitTagText(excludeText.value);
				persist();
			}
			function persist() {
				clearTimeout(persistTimer);
				persistTimer = setTimeout(() => persistConfig(), 300);
			}
			function onLibraryPathChange() {
				persist();
				if (config.libraryPath) scanLibrary();
			}
			function scanNow() {
				applyExcludeTags();
				scanLibrary();
			}
			async function pickLibrary() {
				await store.pickLibrary();
			}
			async function startImport() {
				applyExcludeTags();
				persistConfig();
				await runImportNow();
			}
			function onResetState() {
				if (!resetConfirm.value) {
					resetConfirm.value = true;
					clearTimeout(resetTimer);
					resetTimer = setTimeout(() => {
						resetConfirm.value = false;
					}, 4e3);
					return;
				}
				clearTimeout(resetTimer);
				resetConfirm.value = false;
				resetImportState();
			}
			Vue.watch(() => config.autoImport, () => {
				persistConfig();
				scheduleAuto();
			});
			Vue.watch(() => config.libraryPath, () => {
				persistConfig();
				scheduleAuto();
			});
			Vue.watch(config, () => persist(), { deep: true });
			Vue.onBeforeUnmount(() => {
				clearTimeout(resetTimer);
				clearTimeout(persistTimer);
				config.filters.excludeTags = splitTagText(excludeText.value);
				persistConfig();
			});
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1, [
					Vue.createElementVNode("section", _hoisted_2, [
						_cache[15] || (_cache[15] = Vue.createElementVNode("h4", null, "Eagle 资源库", -1)),
						Vue.createElementVNode("div", _hoisted_3, [
							Vue.withDirectives(Vue.createElementVNode("input", {
								"onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => Vue.unref(config).libraryPath = $event),
								type: "text",
								placeholder: ".library 资源库路径",
								spellcheck: "false",
								onChange: onLibraryPathChange
							}, null, 544), [[Vue.vModelText, Vue.unref(config).libraryPath]]),
							Vue.createElementVNode("button", {
								type: "button",
								class: "eagle-importer-btn",
								disabled: Vue.unref(ui).scanning,
								onClick: pickLibrary
							}, " 选择目录 ", 8, _hoisted_4),
							Vue.createElementVNode("button", {
								type: "button",
								class: "eagle-importer-btn",
								disabled: Vue.unref(ui).scanning || !Vue.unref(config).libraryPath,
								onClick: scanNow
							}, Vue.toDisplayString(Vue.unref(ui).scanning ? "扫描中…" : "扫描"), 9, _hoisted_5)
						]),
						Vue.unref(ui).scanning ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_6, Vue.toDisplayString(scanText.value), 1)) : Vue.unref(ui).libraryError ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_7, Vue.toDisplayString(Vue.unref(ui).libraryError), 1)) : Vue.unref(scan) ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_8, [
							Vue.createTextVNode(Vue.toDisplayString(Vue.unref(scan).total) + " 个条目 · 有文件 " + Vue.toDisplayString(Vue.unref(scan).hasFileCount), 1),
							Vue.unref(scan).deletedCount ? (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 0 }, [Vue.createTextVNode(" · 回收站 " + Vue.toDisplayString(Vue.unref(scan).deletedCount), 1)], 64)) : Vue.createCommentVNode("", true),
							Vue.unref(scan).bookmarkCount ? (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 1 }, [Vue.createTextVNode(" · 书签 " + Vue.toDisplayString(Vue.unref(scan).bookmarkCount), 1)], 64)) : Vue.createCommentVNode("", true)
						])) : Vue.createCommentVNode("", true)
					]),
					Vue.unref(scan) ? (Vue.openBlock(), Vue.createElementBlock("section", _hoisted_9, [
						_cache[23] || (_cache[23] = Vue.createElementVNode("h4", null, [Vue.createTextVNode("筛选 "), Vue.createElementVNode("span", { class: "eagle-importer-sub" }, "不选 = 全部")], -1)),
						Vue.unref(scan).folders.length ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_10, [
							_cache[16] || (_cache[16] = Vue.createElementVNode("label", null, "文件夹", -1)),
							Vue.createElementVNode("div", { class: "eagle-importer-tools" }, [Vue.createElementVNode("button", {
								type: "button",
								class: "eagle-importer-link",
								onClick: selectAllFolders
							}, " 全选 "), Vue.createElementVNode("button", {
								type: "button",
								class: "eagle-importer-link",
								onClick: clearFolders
							}, " 清空 ")]),
							Vue.createElementVNode("div", _hoisted_11, [(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(scan).folders, (folder) => {
								return Vue.openBlock(), Vue.createElementBlock("label", {
									key: folder.id,
									class: "eagle-importer-option",
									style: Vue.normalizeStyle({ paddingLeft: 8 + folder.depth * 14 + "px" })
								}, [
									Vue.createElementVNode("input", {
										type: "checkbox",
										checked: selectedFolderSet.value.has(folder.id),
										onChange: ($event) => toggleFolder(folder)
									}, null, 40, _hoisted_12),
									Vue.createElementVNode("span", _hoisted_13, Vue.toDisplayString(folder.name), 1),
									Vue.createElementVNode("span", _hoisted_14, Vue.toDisplayString(Vue.unref(scan).folderCounts[folder.id] || 0), 1)
								], 4);
							}), 128))])
						])) : Vue.createCommentVNode("", true),
						Vue.unref(scan).tagStats.length ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_15, [
							_cache[17] || (_cache[17] = Vue.createElementVNode("label", null, "包含标签", -1)),
							Vue.withDirectives(Vue.createElementVNode("input", {
								"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => tagSearch.value = $event),
								class: "eagle-importer-tag-search",
								type: "text",
								placeholder: "搜索标签",
								spellcheck: "false"
							}, null, 512), [[Vue.vModelText, tagSearch.value]]),
							Vue.createElementVNode("div", _hoisted_16, [(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(visibleTags.value, (tag) => {
								return Vue.openBlock(), Vue.createElementBlock("label", {
									key: tag.name,
									class: "eagle-importer-option"
								}, [
									Vue.createElementVNode("input", {
										type: "checkbox",
										checked: selectedIncludeSet.value.has(tag.name.toLowerCase()),
										onChange: ($event) => toggleIncludeTag(tag.name)
									}, null, 40, _hoisted_17),
									Vue.createElementVNode("span", _hoisted_18, Vue.toDisplayString(tag.name), 1),
									Vue.createElementVNode("span", _hoisted_19, Vue.toDisplayString(tag.count), 1)
								]);
							}), 128)), !visibleTags.value.length ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_20, "无匹配标签")) : Vue.createCommentVNode("", true)]),
							Vue.unref(config).filters.includeTags.length ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_21, [(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(config).filters.includeTags, (tag) => {
								return Vue.openBlock(), Vue.createElementBlock("span", {
									key: tag,
									class: "eagle-importer-chip"
								}, [Vue.createTextVNode(Vue.toDisplayString(tag) + " ", 1), Vue.createElementVNode("button", {
									type: "button",
									title: "移除",
									onClick: ($event) => removeIncludeTag(tag)
								}, "×", 8, _hoisted_22)]);
							}), 128))])) : Vue.createCommentVNode("", true)
						])) : Vue.createCommentVNode("", true),
						Vue.createElementVNode("div", _hoisted_23, [_cache[18] || (_cache[18] = Vue.createElementVNode("label", null, "排除标签", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => excludeText.value = $event),
							type: "text",
							placeholder: "多个用逗号分隔",
							spellcheck: "false",
							onChange: applyExcludeTags
						}, null, 544), [[Vue.vModelText, excludeText.value]])]),
						Vue.unref(scan).extStats.length ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_24, [_cache[19] || (_cache[19] = Vue.createElementVNode("label", null, "文件类型", -1)), Vue.createElementVNode("div", _hoisted_25, [(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(scan).extStats, (item) => {
							return Vue.openBlock(), Vue.createElementBlock("label", {
								key: item.ext,
								class: "eagle-importer-option"
							}, [
								Vue.createElementVNode("input", {
									type: "checkbox",
									checked: selectedExtSet.value.has(item.ext),
									onChange: ($event) => toggleExt(item.ext)
								}, null, 40, _hoisted_26),
								Vue.createElementVNode("span", _hoisted_27, Vue.toDisplayString(item.ext.toUpperCase()), 1),
								Vue.createElementVNode("span", _hoisted_28, Vue.toDisplayString(item.count), 1)
							]);
						}), 128))])])) : Vue.createCommentVNode("", true),
						Vue.createElementVNode("div", _hoisted_29, [Vue.createElementVNode("div", _hoisted_30, [
							Vue.createElementVNode("label", null, [_cache[20] || (_cache[20] = Vue.createTextVNode(" 评分 ", -1)), Vue.withDirectives(Vue.createElementVNode("select", { "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => Vue.unref(config).filters.minStar = $event) }, [(Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(starOptions, (option) => {
								return Vue.createElementVNode("option", {
									key: option.value,
									value: option.value
								}, Vue.toDisplayString(option.label), 9, _hoisted_31);
							}), 64))], 512), [[
								Vue.vModelSelect,
								Vue.unref(config).filters.minStar,
								void 0,
								{ number: true }
							]])]),
							Vue.createElementVNode("label", null, [_cache[21] || (_cache[21] = Vue.createTextVNode(" 最近修改 ", -1)), Vue.withDirectives(Vue.createElementVNode("select", { "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => Vue.unref(config).filters.modifiedDays = $event) }, [(Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(dayOptions, (option) => {
								return Vue.createElementVNode("option", {
									key: option.value,
									value: option.value
								}, Vue.toDisplayString(option.label), 9, _hoisted_32);
							}), 64))], 512), [[
								Vue.vModelSelect,
								Vue.unref(config).filters.modifiedDays,
								void 0,
								{ number: true }
							]])]),
							Vue.createElementVNode("label", null, [Vue.withDirectives(Vue.createElementVNode("input", {
								"onUpdate:modelValue": _cache[5] || (_cache[5] = ($event) => Vue.unref(config).filters.includeDeleted = $event),
								type: "checkbox"
							}, null, 512), [[Vue.vModelCheckbox, Vue.unref(config).filters.includeDeleted]]), _cache[22] || (_cache[22] = Vue.createTextVNode(" 包含回收站 ", -1))])
						])])
					])) : Vue.createCommentVNode("", true),
					Vue.unref(config).target === "warehouse" ? (Vue.openBlock(), Vue.createElementBlock("section", _hoisted_33, [
						_cache[30] || (_cache[30] = Vue.createElementVNode("h4", null, "导入选项", -1)),
						Vue.createElementVNode("div", _hoisted_34, [
							Vue.createElementVNode("label", _hoisted_35, [Vue.withDirectives(Vue.createElementVNode("input", {
								"onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => Vue.unref(config).options.useItemName = $event),
								type: "checkbox"
							}, null, 512), [[Vue.vModelCheckbox, Vue.unref(config).options.useItemName]]), _cache[24] || (_cache[24] = Vue.createElementVNode("span", { class: "name" }, "使用 Eagle 标题", -1))]),
							Vue.createElementVNode("label", _hoisted_36, [Vue.withDirectives(Vue.createElementVNode("input", {
								"onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => Vue.unref(config).options.importTags = $event),
								type: "checkbox"
							}, null, 512), [[Vue.vModelCheckbox, Vue.unref(config).options.importTags]]), _cache[25] || (_cache[25] = Vue.createElementVNode("span", { class: "name" }, "导入 Eagle 标签", -1))]),
							Vue.createElementVNode("label", _hoisted_37, [Vue.withDirectives(Vue.createElementVNode("input", {
								"onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => Vue.unref(config).options.folderTags = $event),
								type: "checkbox"
							}, null, 512), [[Vue.vModelCheckbox, Vue.unref(config).options.folderTags]]), _cache[26] || (_cache[26] = Vue.createElementVNode("span", { class: "name" }, "导入文件夹标签", -1))])
						]),
						Vue.unref(config).options.importTags ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_38, [_cache[27] || (_cache[27] = Vue.createElementVNode("label", null, "标签前缀", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => Vue.unref(config).options.tagPrefix = $event),
							type: "text",
							placeholder: "如 Eagle/",
							spellcheck: "false"
						}, null, 512), [[Vue.vModelText, Vue.unref(config).options.tagPrefix]])])) : Vue.createCommentVNode("", true),
						Vue.unref(config).options.folderTags ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_39, [_cache[28] || (_cache[28] = Vue.createElementVNode("label", null, "文件夹前缀", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => Vue.unref(config).options.folderTagPrefix = $event),
							type: "text",
							placeholder: "如 Eagle/",
							spellcheck: "false"
						}, null, 512), [[Vue.vModelText, Vue.unref(config).options.folderTagPrefix]])])) : Vue.createCommentVNode("", true),
						Vue.createElementVNode("div", _hoisted_40, [_cache[29] || (_cache[29] = Vue.createElementVNode("label", null, "附加标签", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => Vue.unref(config).options.extraTags = $event),
							type: "text",
							placeholder: "如 Eagle",
							spellcheck: "false"
						}, null, 512), [[Vue.vModelText, Vue.unref(config).options.extraTags]])])
					])) : Vue.createCommentVNode("", true),
					Vue.createElementVNode("section", _hoisted_41, [
						_cache[34] || (_cache[34] = Vue.createElementVNode("h4", null, "导入", -1)),
						Vue.createElementVNode("div", _hoisted_42, [Vue.createElementVNode("div", _hoisted_43, [Vue.createElementVNode("label", null, [_cache[32] || (_cache[32] = Vue.createTextVNode(" 导入到 ", -1)), Vue.withDirectives(Vue.createElementVNode("select", { "onUpdate:modelValue": _cache[12] || (_cache[12] = ($event) => Vue.unref(config).target = $event) }, [..._cache[31] || (_cache[31] = [Vue.createElementVNode("option", { value: "library" }, "素材库", -1), Vue.createElementVNode("option", { value: "warehouse" }, "仓库", -1)])], 512), [[Vue.vModelSelect, Vue.unref(config).target]])])])]),
						Vue.unref(scan) ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_44, " 命中 " + Vue.toDisplayString(matchedCount.value) + " · 未导入 " + Vue.toDisplayString(pendingCount.value) + " · 已导入 " + Vue.toDisplayString(Vue.unref(importedMatchedCount)), 1)) : Vue.createCommentVNode("", true),
						Vue.createElementVNode("label", _hoisted_45, [Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[13] || (_cache[13] = ($event) => Vue.unref(config).autoImport = $event),
							type: "checkbox"
						}, null, 512), [[Vue.vModelCheckbox, Vue.unref(config).autoImport]]), _cache[33] || (_cache[33] = Vue.createElementVNode("span", { class: "name" }, "启动时自动导入新增素材", -1))]),
						Vue.createElementVNode("div", _hoisted_46, [
							Vue.createElementVNode("button", {
								type: "button",
								class: "eagle-importer-btn is-primary",
								disabled: !Vue.unref(scan) || !pendingCount.value || Vue.unref(ui).importing || Vue.unref(ui).scanning,
								onClick: startImport
							}, Vue.toDisplayString(Vue.unref(ui).importing ? "导入中…" : `导入 ${pendingCount.value} 条`), 9, _hoisted_47),
							Vue.unref(ui).importing ? (Vue.openBlock(), Vue.createElementBlock("button", {
								key: 0,
								type: "button",
								class: "eagle-importer-btn",
								onClick: _cache[14] || (_cache[14] = (...args) => Vue.unref(cancelImport) && Vue.unref(cancelImport)(...args))
							}, " 停止 ")) : Vue.createCommentVNode("", true),
							Vue.unref(ui).importing ? (Vue.openBlock(), Vue.createElementBlock("span", _hoisted_48, Vue.toDisplayString(progressText.value), 1)) : Vue.createCommentVNode("", true)
						]),
						Vue.unref(ui).importing ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_49, [Vue.createElementVNode("i", { style: Vue.normalizeStyle({ width: progressPercent.value + "%" }) }, null, 4)])) : Vue.createCommentVNode("", true),
						Vue.unref(ui).summary ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_50, Vue.toDisplayString(Vue.unref(ui).summary), 1)) : Vue.createCommentVNode("", true),
						Vue.unref(ui).errors.length ? (Vue.openBlock(), Vue.createElementBlock("details", _hoisted_51, [Vue.createElementVNode("summary", null, "失败 " + Vue.toDisplayString(Vue.unref(ui).errors.length) + " 条", 1), Vue.createElementVNode("ul", null, [(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(ui).errors, (error) => {
							return Vue.openBlock(), Vue.createElementBlock("li", { key: error.key }, Vue.toDisplayString(error.name) + "：" + Vue.toDisplayString(error.error), 1);
						}), 128))])])) : Vue.createCommentVNode("", true),
						Vue.createElementVNode("div", _hoisted_52, [Vue.createElementVNode("button", {
							type: "button",
							class: Vue.normalizeClass(["eagle-importer-btn is-danger", { "is-confirming": resetConfirm.value }]),
							disabled: Vue.unref(ui).importing,
							onClick: onResetState
						}, Vue.toDisplayString(resetConfirm.value ? "确认清空？" : "清空导入记录"), 11, _hoisted_53)])
					])
				]);
			};
		}
	};
	// src/main.js
	var ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 48 48\" style=\"display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden\"><image width=\"48\" height=\"48\" href=\"data:image/png;base64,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\"/></svg>";
	var PLUGIN_ID = "eagle-importer";
	var PLUGIN_NAME = "Eagle 素材导入";
	var store = useEagleStore();
	window.registerPluginModule({
		key: PLUGIN_ID,
		label: PLUGIN_NAME,
		icon: ICON,
		location: "background",
		component: {
			name: "EagleImporterStub",
			render: () => null
		},
		settingsComponent: _sfc_main
	});
	function openSettings() {
		window.dispatchEvent(new CustomEvent("open-plugin-settings", { detail: {
			pluginId: PLUGIN_ID,
			pluginName: PLUGIN_NAME
		} }));
	}
	if (window.registerPluginCommand) {
		window.registerPluginCommand({
			key: "import",
			label: `${PLUGIN_NAME}：导入新增素材`,
			keywords: "eagle 素材 导入 图片 仓库",
			group: PLUGIN_NAME,
			run: () => {
				if (!store.config.libraryPath) {
					openSettings();
					return;
				}
				store.startImport({ rescan: true });
			}
		});
		window.registerPluginCommand({
			key: "scan",
			label: `${PLUGIN_NAME}：扫描资源库`,
			keywords: "eagle 扫描 资源库",
			group: PLUGIN_NAME,
			run: () => {
				if (!store.config.libraryPath) {
					openSettings();
					return;
				}
				store.scanLibrary();
			}
		});
		window.registerPluginCommand({
			key: "open-settings",
			label: `${PLUGIN_NAME}：打开设置`,
			keywords: "eagle 设置 筛选",
			group: PLUGIN_NAME,
			run: openSettings
		});
	}
	function handleWorkspaceChanged(event) {
		store.handleWorkspaceChanged(event);
	}
	window.addEventListener("workspace-changed", handleWorkspaceChanged);
	store.init();
	if (window.registerPluginCleanup) window.registerPluginCleanup(() => {
		window.removeEventListener("workspace-changed", handleWorkspaceChanged);
		store.cleanup();
	});
	console.log("[EagleImporter] 后台插件已注册（Ctrl+K：导入新增素材 / 扫描资源库 / 打开设置）");
})();
