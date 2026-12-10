(function() {
	// src/config.js
	var CONFIG_KEY = "moozi:wucai:config";
	var STATE_TYPE = "sync-state";
	var SYNC_INTERVALS = [
		0,
		1,
		3,
		8,
		12,
		24
	];
	var DEFAULT_CONFIG = {
		token: "",
		interval: 0,
		tag: "五彩",
		clientId: "",
		baseUrl: ""
	};
	function createClientId() {
		return Math.random().toString(36).slice(2, 15) + Math.random().toString(36).slice(2, 15);
	}
	function normalizeConfig(raw) {
		const src = raw && typeof raw === "object" ? raw : {};
		const interval = Number(src.interval);
		return {
			token: typeof src.token === "string" ? src.token.trim() : "",
			interval: SYNC_INTERVALS.includes(interval) ? interval : 0,
			tag: typeof src.tag === "string" ? src.tag.trim().slice(0, 40) : DEFAULT_CONFIG.tag,
			clientId: typeof src.clientId === "string" && src.clientId.trim() ? src.clientId.trim() : createClientId(),
			baseUrl: typeof src.baseUrl === "string" ? src.baseUrl.trim() : ""
		};
	}
	function normalizeSyncState(raw) {
		const src = raw && typeof raw === "object" ? raw : {};
		const map = {};
		if (src.map && typeof src.map === "object") {
			for (const [key, value] of Object.entries(src.map)) if (typeof key === "string" && key && typeof value === "string" && value) map[key] = value;
		}
		return {
			cursor: typeof src.cursor === "string" ? src.cursor : "",
			map,
			lastSyncAt: Number(src.lastSyncAt) || 0,
			syncedTotal: Number(src.syncedTotal) || 0,
			lastError: typeof src.lastError === "string" ? src.lastError : ""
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
	// src/api.js
	/**
	* 五彩官方同步协议的 HTTP 封装。
	* 协议取自五彩官方思源/Obsidian 插件（/apix/openapi/wucai/sync/*），
	* 这里只负责签名头、请求体编码与错误归一化，业务编排在 sync-engine.js。
	*/
	var WUCAI_CONST = {
		APPID: "20",
		SERVICE_ID: 34,
		ENDPOINT: "siyuanwucaiplugin",
		VERSION: "24.1.14",
		VERSION_NUM: 240114,
		BASE_URL: "https://marker.dotalk.cn"
	};
	var WucaiApiError = class extends Error {
		constructor(message, { code = 0, status = 0 } = {}) {
			super(message);
			this.name = "WucaiApiError";
			this.code = code;
			this.status = status;
		}
	};
	function utf8ToBase64(value) {
		const bytes = new TextEncoder().encode(String(value ?? ""));
		let binary = "";
		const chunk = 32768;
		for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
		return btoa(binary);
	}
	function base64ToUtf8(value) {
		const binary = atob(String(value || ""));
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
		return new TextDecoder().decode(bytes);
	}
	function buildApiUrl(path, nowSeconds = Math.floor(Date.now() / 1e3), baseUrl = "") {
		return `${String(baseUrl || WUCAI_CONST.BASE_URL).replace(/\/+$/, "")}${path}?${`appid=${WUCAI_CONST.APPID}&ep=${WUCAI_CONST.ENDPOINT}&version=${WUCAI_CONST.VERSION}&reqtime=${nowSeconds}`}`;
	}
	function buildAuthHeaders(token, clientId) {
		return {
			AUTHORIZATION: `Token ${token}`,
			"Siyuan-Client": clientId || "moozi",
			"Content-Type": "application/json"
		};
	}
	function buildRequestBody(body) {
		return {
			...body || {},
			v: WUCAI_CONST.VERSION_NUM,
			serviceId: WUCAI_CONST.SERVICE_ID
		};
	}
	function parseApiResponse(response) {
		if (!response) throw new WucaiApiError("五彩同步服务没有响应");
		if (response.error) throw new WucaiApiError(`连接五彩同步服务失败：${response.error}`);
		if (!response.ok) {
			if (response.status === 409) throw new WucaiApiError("另一个客户端正在进行五彩同步，请稍后再试", { status: 409 });
			if (response.status === 417) throw new WucaiApiError("五彩导出被锁定，请等待一小时后再试", { status: 417 });
			throw new WucaiApiError(`五彩同步服务返回 HTTP ${response.status}`, { status: response.status });
		}
		let data;
		try {
			data = JSON.parse(base64ToUtf8(response.bodyBase64));
		} catch {
			throw new WucaiApiError("五彩同步服务返回了无法解析的内容");
		}
		if (data && data.code && data.code !== 1) throw new WucaiApiError(`${data.message || "五彩同步失败"}（错误码 ${data.code}）`, { code: data.code });
		return data?.data ?? {};
	}
	/**
	* @param {object} deps
	* @param {string} deps.token
	* @param {string} deps.clientId
	* @param {(req: object) => Promise<object>} deps.relay 主进程网络桥（electronAPI.s3HttpRequest）
	* @param {string} [deps.baseUrl]
	* @param {() => number} [deps.now]
	*/
	function createWucaiApi({ token, clientId, relay, baseUrl = "", now = Date.now }) {
		if (typeof relay !== "function") throw new WucaiApiError("当前宿主不支持网络请求（缺少 s3HttpRequest）");
		async function call(path, body) {
			return parseApiResponse(await relay({
				method: "POST",
				url: buildApiUrl(path, Math.floor(now() / 1e3), baseUrl),
				headers: buildAuthHeaders(token, clientId),
				bodyBase64: utf8ToBase64(JSON.stringify(buildRequestBody(body))),
				timeoutMs: 6e4
			}));
		}
		return {
			init: (lastCursor2) => call("/apix/openapi/wucai/sync/init", { lastCursor2 }),
			download: (lastCursor2, q = "") => call("/apix/openapi/wucai/sync/download", {
				lastCursor2,
				flagx: "moozi",
				q: q || ""
			}),
			ack: (lastCursor2) => call("/apix/openapi/wucai/sync/ack", { lastCursor2 })
		};
	}
	// src/card-doc.js
	/**
	* 五彩条目 → 本应用笔记卡片（ProseMirror JSON）的纯函数。
	* 一个五彩页面（NoteEntry）生成一张笔记卡片：
	*   原文/五彩链接 + 页面元信息 + 标签 + 页面笔记 + 划线（含想法批注）。
	*/
	var IMAGE_HOST_REPLACEMENTS = [["g1proxy.nostrabc.com", "g1proxy.wimg.site"]];
	function linkMark(href) {
		return {
			type: "link",
			attrs: {
				href,
				target: "_blank",
				rel: "noopener noreferrer"
			}
		};
	}
	function textNode(text, marks) {
		return marks && marks.length ? {
			type: "text",
			text,
			marks
		} : {
			type: "text",
			text
		};
	}
	function paragraph(text, marks) {
		return {
			type: "paragraph",
			content: [textNode(text, marks)]
		};
	}
	function heading(text, level = 2) {
		return {
			type: "heading",
			attrs: { level },
			content: [textNode(text)]
		};
	}
	function linkParagraph(label, url) {
		return {
			type: "paragraph",
			content: [textNode(`${label}：`), textNode(url, [linkMark(url)])]
		};
	}
	function formatDate(tsSeconds) {
		const n = Number(tsSeconds);
		if (!Number.isFinite(n) || n <= 0) return "";
		const date = /* @__PURE__ */ new Date(n * 1e3);
		const pad = (v) => String(v).padStart(2, "0");
		return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
	}
	function domainOf(url) {
		if (!url) return "";
		try {
			return new URL(url).hostname.toLowerCase();
		} catch {
			return "";
		}
	}
	function normalizeImageUrl(url) {
		let out = typeof url === "string" ? url.trim() : "";
		for (const [from, to] of IMAGE_HOST_REPLACEMENTS) out = out.replaceAll(from, to);
		if (out.startsWith("//")) out = `https:${out}`;
		return out;
	}
	function highlightUrl(entryUrl, refurl) {
		if (!entryUrl || !refurl) return "";
		const base = String(entryUrl).replace(/#+$/, "");
		if (base.includes("#")) return base;
		return base + refurl;
	}
	/** 拆分多行文本为去空行的行数组 */
	function splitLines(value) {
		return String(value || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
	}
	function normalizeTitle(raw) {
		return String(raw || "").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200) || "五彩笔记";
	}
	function normalizeTagName(raw) {
		let value = String(raw || "").trim();
		value = value.replace(/^[#\[\]]+|[#\[\]]+$/g, "").trim();
		value = value.replace(/\s+/g, "-");
		return value.slice(0, 60);
	}
	/**
	* 合并五彩页面标签、笔记标签与固定同步标签，去重。
	* @param {{ tags?: string[], notetags?: string }} entry
	* @param {string} [extraTag]
	* @returns {string[]}
	*/
	function collectTags(entry, extraTag = "") {
		const tags = [];
		const push = (raw) => {
			const name = normalizeTagName(raw);
			if (name && !tags.includes(name)) tags.push(name);
		};
		for (const tag of entry?.tags || []) push(tag);
		for (const tag of String(entry?.notetags || "").split(",")) push(tag);
		push(extraTag);
		return tags;
	}
	function buildHighlightNodes(item, entryUrl) {
		const type = Number(item?.highlighttype) || 1;
		const note = String(item?.note || "").trim();
		const annotation = String(item?.annotation || item?.annonation || "").trim();
		const imageUrl = normalizeImageUrl(item?.imageUrl || item?.imageurl);
		const url = highlightUrl(entryUrl, item?.refurl);
		const nodes = [];
		if (type === 2 && imageUrl) nodes.push({
			type: "image",
			attrs: {
				src: imageUrl,
				alt: note || "五彩图片划线",
				title: "",
				align: "left",
				width: "100%"
			}
		});
		else if (type === 3 && note) nodes.push({
			type: "paragraph",
			content: [{
				type: "inlineMath",
				attrs: {
					latex: note.replace(/\s*\n\s*/g, " "),
					display: "no",
					evaluate: "no"
				}
			}]
		});
		else if (note) {
			const lines = splitLines(note);
			const content = (lines.length ? lines : [note]).map((line) => {
				return {
					type: "paragraph",
					content: [textNode(line, url ? [linkMark(url)] : void 0)]
				};
			});
			nodes.push({
				type: "blockquote",
				content
			});
		}
		if (annotation) {
			const lines = splitLines(annotation);
			(lines.length ? lines : [annotation]).forEach((line, index) => {
				nodes.push({
					type: "paragraph",
					content: [...index === 0 ? [textNode("想法：", [{ type: "bold" }])] : [], textNode(line)]
				});
			});
		}
		return nodes;
	}
	/**
	* 生成卡片的纯文本信息段落。
	* @param {object} entry
	* @param {string[]} tags
	* @returns {object[]}
	*/
	function buildMetaNodes(entry, tags) {
		const nodes = [];
		const url = String(entry?.url || "").trim();
		const wucaiUrl = String(entry?.wucaiurl || "").trim();
		if (url) nodes.push(linkParagraph("原文链接", url));
		if (wucaiUrl) nodes.push(linkParagraph("五彩链接", wucaiUrl));
		const meta = [];
		const domain = domainOf(url);
		if (domain) meta.push(`来源：${domain}`);
		if (entry?.author) meta.push(`作者：${entry.author}`);
		if (formatDate(entry?.publishat)) meta.push(`发布：${formatDate(entry.publishat)}`);
		if (meta.length) nodes.push(paragraph(meta.join(" · ")));
		const stats = [];
		const count = Array.isArray(entry?.highlights) ? entry.highlights.length : 0;
		if (count) stats.push(`划线 ${count} 条`);
		if (formatDate(entry?.createAt)) stats.push(`创建：${formatDate(entry.createAt)}`);
		if (formatDate(entry?.updateAt)) stats.push(`更新：${formatDate(entry.updateAt)}`);
		if (stats.length) nodes.push(paragraph(stats.join(" · ")));
		if (tags.length) nodes.push(paragraph(`标签：${tags.map((tag) => `#${tag}`).join(" ")}`));
		return nodes;
	}
	/**
	* 生成 ProseMirror 文档。
	* @param {object} entry - 五彩 NoteEntry
	* @param {{ tags?: string[] }} [options]
	* @returns {{ type: 'doc', content: object[] }}
	*/
	function buildCardContent(entry, { tags = [] } = {}) {
		const content = [...buildMetaNodes(entry, tags)];
		const pageNote = splitLines(entry?.pageNote);
		if (pageNote.length) {
			content.push(heading("页面笔记"));
			for (const line of pageNote) content.push(paragraph(line));
		}
		const visible = (Array.isArray(entry?.highlights) ? entry.highlights : []).filter((item) => item);
		if (visible.length) {
			content.push(heading("划线"));
			for (const item of visible) content.push(...buildHighlightNodes(item, entry?.url));
		}
		if (!content.length) content.push(paragraph("（这条五彩记录没有可同步的内容）"));
		return {
			type: "doc",
			content
		};
	}
	function toMs(tsSeconds) {
		const n = Number(tsSeconds);
		return Number.isFinite(n) && n > 0 ? Math.round(n * 1e3) : 0;
	}
	/**
	* 生成卡片字段（不含 id）。
	* @param {object} entry
	* @param {{ tag?: string, now?: number }} [options]
	*/
	function buildCardPayload(entry, { tag = "", now = Date.now } = {}) {
		const tags = collectTags(entry, tag);
		const createdAt = toMs(entry?.createAt) || now();
		const updatedAt = Math.max(toMs(entry?.updateAt), createdAt);
		return {
			title: normalizeTitle(entry?.title),
			content: buildCardContent(entry, { tags }),
			tags,
			createdAt,
			updatedAt
		};
	}
	/** 内容签名：标题 / 正文 / 标签任一变化都算更新 */
	function cardSignature(card) {
		return JSON.stringify([
			card?.title ?? "",
			card?.content ?? null,
			card?.tags ?? []
		]);
	}
	// src/sync-engine.js
	var MAX_BATCHES = 300;
	var BATCH_DELAY_MS = 5e3;
	function isLiveCard(card) {
		return !!card && !card.inTrash;
	}
	function mergeTags(existing, incoming) {
		const out = [];
		for (const tag of [...existing || [], ...incoming || []]) {
			const name = String(tag || "").trim();
			if (name && !out.includes(name)) out.push(name);
		}
		return out;
	}
	/** 比较内容时忽略编辑器自动补的块 id / 空属性，避免每次同步都判定为“有变化” */
	function normalizeForCompare(value) {
		if (Array.isArray(value)) return value.map(normalizeForCompare);
		if (!value || typeof value !== "object") return value;
		const out = {};
		for (const [key, raw] of Object.entries(value)) {
			if (key === "attrs" && raw && typeof raw === "object") {
				const attrs = {};
				for (const [attrKey, attrValue] of Object.entries(raw)) {
					if (attrKey === "id" || attrValue == null || attrValue === "") continue;
					attrs[attrKey] = normalizeForCompare(attrValue);
				}
				if (Object.keys(attrs).length) out.attrs = attrs;
				continue;
			}
			out[key] = normalizeForCompare(raw);
		}
		return out;
	}
	function sameCard(existing, next) {
		return cardSignature({
			title: existing?.title,
			content: normalizeForCompare(existing?.content),
			tags: [...existing?.tags || []].sort()
		}) === cardSignature({
			title: next?.title,
			content: normalizeForCompare(next?.content),
			tags: [...next?.tags || []].sort()
		});
	}
	/**
	* 执行一次完整同步（init → download 循环 → ack）。
	* @param {object} deps
	* @param {{ init: Function, download: Function, ack: Function }} deps.api
	* @param {{ loadCard: Function, saveCard: Function, generateCardId: Function }} deps.cards
	* @param {object} deps.state - 可变同步状态（cursor / map / lastSyncAt / syncedTotal）
	* @param {(state: object) => Promise<void>} deps.saveState
	* @param {string} [deps.tag]
	* @param {() => number} [deps.now]
	* @param {(ms: number) => Promise<void>} [deps.sleep]
	* @param {(info: object) => void} [deps.onProgress]
	* @param {number} [deps.maxBatches]
	* @param {number} [deps.batchDelay]
	* @param {(() => boolean)} [deps.shouldAbort]
	*/
	async function runSync({ api, cards, state, saveState, tag = "", now = Date.now, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), onProgress = () => {}, maxBatches = MAX_BATCHES, batchDelay = BATCH_DELAY_MS, shouldAbort = () => false }) {
		const assertActive = () => {
			if (shouldAbort()) throw new Error("工作空间已切换，同步已停止");
		};
		const stats = {
			created: 0,
			updated: 0,
			unchanged: 0,
			skipped: 0,
			errors: [],
			batches: 0,
			alreadySynced: false
		};
		async function processEntry(entry) {
			const noteId = String(entry?.noteIdX || "").trim();
			if (!noteId) {
				stats.skipped++;
				return;
			}
			const payload = buildCardPayload(entry, {
				tag,
				now
			});
			let existing = null;
			let cardId = state.map[noteId] || "";
			if (cardId) {
				const result = await cards.loadCard(cardId);
				if (result?.success && isLiveCard(result.card)) existing = result.card;
				else {
					delete state.map[noteId];
					cardId = "";
				}
			}
			if (existing) {
				const next = {
					...existing,
					title: payload.title,
					content: payload.content,
					tags: mergeTags(existing.tags, payload.tags),
					updatedAt: Math.max(Number(existing.updatedAt) || 0, Number(payload.updatedAt) || 0, now())
				};
				if (sameCard(existing, next)) {
					stats.unchanged++;
					return;
				}
				const saved = await cards.saveCard(next);
				if (!saved?.success) throw new Error(saved?.error || "保存卡片失败");
				stats.updated++;
				return;
			}
			const id = await cards.generateCardId();
			if (!id) throw new Error("生成卡片 ID 失败");
			const card = {
				id,
				type: "note",
				fileName: id,
				title: payload.title,
				content: payload.content,
				footnotes: [],
				tags: payload.tags,
				createdAt: payload.createdAt || now(),
				updatedAt: payload.updatedAt || now()
			};
			const saved = await cards.saveCard(card);
			if (!saved?.success) throw new Error(saved?.error || "创建卡片失败");
			state.map[noteId] = id;
			stats.created++;
		}
		try {
			assertActive();
			state.lastError = "";
			onProgress({
				phase: "正在连接五彩…",
				batches: 0,
				synced: 0
			});
			const init = await api.init(state.cursor);
			assertActive();
			state.cursor = init.lastCursor2 || state.cursor;
			await saveState();
			const taskStatus = init.taskStatus;
			if (taskStatus === "SYNCED") {
				stats.alreadySynced = true;
				state.lastSyncAt = now();
				await saveState();
				return stats;
			}
			if (taskStatus === "EXPIRED") throw new Error("五彩同步服务已到期，请检查 PRO 会员或重新生成 Token");
			if (taskStatus !== "SYNCING") throw new Error(`五彩同步未开始（状态：${taskStatus || "未知"}）`);
			const query = init.exportConfig?.syquery || "";
			let batch = 0;
			while (batch < maxBatches) {
				assertActive();
				batch++;
				stats.batches = batch;
				onProgress({
					phase: `正在下载第 ${batch} 批…`,
					batches: batch,
					synced: stats.created + stats.updated + stats.unchanged
				});
				const page = await api.download(state.cursor, query);
				const notes = Array.isArray(page?.notes) ? page.notes : [];
				let current = 0;
				for (const entry of notes) {
					assertActive();
					current++;
					onProgress({
						phase: `正在同步 ${current}/${notes.length}…`,
						batches: batch,
						synced: stats.created + stats.updated + stats.unchanged,
						current,
						total: notes.length,
						title: entry?.title || ""
					});
					try {
						await processEntry(entry);
					} catch (error) {
						stats.errors.push({
							noteId: entry?.noteIdX || "",
							title: entry?.title || "",
							message: error?.message || String(error)
						});
					}
				}
				state.cursor = page?.lastCursor2 || state.cursor;
				await saveState();
				assertActive();
				if (notes.length === 0) {
					try {
						await api.ack(state.cursor);
					} catch (error) {
						stats.ackError = error?.message || String(error);
					}
					break;
				}
				if (batch < maxBatches) await sleep(batchDelay);
			}
			if (batch >= maxBatches) throw new Error(`同步批次数超过上限（${maxBatches}），已停止`);
			state.lastSyncAt = now();
			state.syncedTotal = (Number(state.syncedTotal) || 0) + stats.created + stats.updated;
			state.lastError = stats.errors.length ? `${stats.errors.length} 条记录同步失败：${stats.errors[0].message}` : "";
			await saveState();
			return stats;
		} catch (error) {
			state.lastError = error?.message || String(error);
			await saveState();
			throw error;
		}
	}
	// src/ui.js
	var toastTimer = null;
	var toastEl = null;
	function removeToast() {
		clearTimeout(toastTimer);
		toastTimer = null;
		toastEl?.remove();
		toastEl = null;
	}
	function notify(message) {
		if (!message || typeof document === "undefined") return;
		removeToast();
		toastEl = document.createElement("div");
		toastEl.className = "wucai-toast";
		toastEl.textContent = message;
		document.body.appendChild(toastEl);
		requestAnimationFrame(() => toastEl?.classList.add("is-visible"));
		toastTimer = setTimeout(() => {
			toastEl?.classList.remove("is-visible");
			toastTimer = setTimeout(removeToast, 200);
		}, 2600);
	}
	// src/store.js
	var config = Vue.reactive(loadConfigFromStorage());
	var syncState = Vue.reactive(normalizeSyncState(null));
	var status = Vue.reactive({
		syncing: false,
		phase: "",
		error: "",
		lastRun: null
	});
	var timer = null;
	var running = false;
	var abortRequested = false;
	var pendingReload = false;
	function describe(stats) {
		if (!stats) return "同步完成";
		if (stats.alreadySynced) return "五彩数据已是最新";
		const parts = [];
		if (stats.created) parts.push(`新建 ${stats.created} 篇`);
		if (stats.updated) parts.push(`更新 ${stats.updated} 篇`);
		if (stats.unchanged) parts.push(`无变化 ${stats.unchanged} 篇`);
		if (stats.errors?.length) parts.push(`${stats.errors.length} 篇失败`);
		return `五彩同步：${parts.join(" · ") || "没有新内容"}`;
	}
	function saveConfig(patch) {
		Object.assign(config, normalizeConfig({
			...config,
			...patch
		}));
		saveConfigToStorage(config);
		applySchedule();
	}
	async function loadSyncState() {
		if (running) {
			pendingReload = true;
			return;
		}
		try {
			const result = await window.electronAPI?.loadModuleData?.(STATE_TYPE);
			if (result?.success) Object.assign(syncState, normalizeSyncState(result.data));
		} catch (error) {
			console.warn("[WuCai] 读取同步进度失败:", error);
		}
	}
	async function saveSyncState() {
		try {
			const payload = JSON.parse(JSON.stringify({ ...syncState }));
			const result = window.electronAPI?.saveModuleData?.(STATE_TYPE, payload);
			if (result && typeof result.catch === "function") result.catch((error) => console.warn("[WuCai] 保存同步进度失败:", error));
		} catch (error) {
			console.warn("[WuCai] 保存同步进度失败:", error);
		}
	}
	function applySchedule() {
		if (timer) {
			clearInterval(timer);
			timer = null;
		}
		if (!config.token || !config.interval) return;
		timer = setInterval(() => {
			syncNow({ silent: true });
		}, config.interval * 60 * 60 * 1e3);
	}
	function handleWorkspaceChanged$1() {
		abortRequested = true;
		status.error = "";
		status.phase = "";
		if (running) {
			pendingReload = true;
			return;
		}
		loadSyncState().then(() => {
			abortRequested = false;
			applySchedule();
		});
	}
	async function syncNow({ silent = false } = {}) {
		if (running) return null;
		if (!config.token) {
			status.error = "请先填写五彩同步 Token";
			if (!silent) notify(status.error);
			return null;
		}
		running = true;
		abortRequested = false;
		status.syncing = true;
		status.error = "";
		status.phase = "正在连接五彩…";
		try {
			const stats = await runSync({
				api: createWucaiApi({
					token: config.token,
					clientId: config.clientId,
					baseUrl: config.baseUrl,
					relay: (req) => window.electronAPI.s3HttpRequest(req)
				}),
				cards: {
					loadCard: (id) => window.electronAPI.loadCard(id),
					saveCard: (card) => window.electronAPI.saveCard(card),
					generateCardId: async () => {
						const result = await window.electronAPI.generateCardId();
						return result?.success ? result.id : "";
					}
				},
				state: syncState,
				saveState: async () => {
					if (!abortRequested) await saveSyncState();
				},
				tag: config.tag,
				onProgress: (info) => {
					status.phase = info.phase || "";
				},
				shouldAbort: () => abortRequested
			});
			status.lastRun = stats;
			if (stats.errors?.length) {
				status.error = `有 ${stats.errors.length} 条记录同步失败：${stats.errors[0].message}`;
				if (!silent) notify(status.error);
			} else if (!silent) notify(describe(stats));
			return stats;
		} catch (error) {
			status.error = error?.message || String(error);
			if (!silent) notify(`五彩同步失败：${status.error}`);
			return null;
		} finally {
			running = false;
			status.syncing = false;
			status.phase = "";
			if (pendingReload) {
				pendingReload = false;
				await loadSyncState();
			}
			abortRequested = false;
			applySchedule();
		}
	}
	function cleanup() {
		if (timer) {
			clearInterval(timer);
			timer = null;
		}
		running = false;
		abortRequested = true;
	}
	function useWucaiStore() {
		return {
			config,
			syncState,
			status,
			saveConfig,
			loadSyncState,
			saveSyncState,
			applySchedule,
			handleWorkspaceChanged: handleWorkspaceChanged$1,
			syncNow,
			cleanup
		};
	}
	// src/WucaiSettings.vue
	var _hoisted_1 = { class: "wucai-settings" };
	var _hoisted_2 = { class: "wucai-field" };
	var _hoisted_3 = { class: "wucai-row" };
	var _hoisted_4 = { class: "wucai-field" };
	var _hoisted_5 = ["value"];
	var _hoisted_6 = { class: "wucai-field" };
	var _hoisted_7 = { class: "wucai-actions" };
	var _hoisted_8 = ["disabled"];
	var _sfc_main = {
		__name: "WucaiSettings",
		setup(__props) {
			const { config, syncState, status, saveConfig, loadSyncState, syncNow } = useWucaiStore();
			const INTERVAL_OPTIONS = [
				{
					value: 0,
					label: "手动同步"
				},
				{
					value: 1,
					label: "每 1 小时"
				},
				{
					value: 3,
					label: "每 3 小时"
				},
				{
					value: 8,
					label: "每 8 小时"
				},
				{
					value: 12,
					label: "每 12 小时"
				},
				{
					value: 24,
					label: "每 24 小时"
				}
			];
			const statusText = Vue.computed(() => {
				if (status.syncing) return status.phase || "正在同步…";
				if (status.error) return status.error;
				if (syncState.lastSyncAt) {
					const time = new Date(syncState.lastSyncAt);
					const pad = (v) => String(v).padStart(2, "0");
					return `上次同步：${`${pad(time.getMonth() + 1)}-${pad(time.getDate())} ${pad(time.getHours())}:${pad(time.getMinutes())}`} · 累计 ${syncState.syncedTotal} 篇`;
				}
				return "尚未同步";
			});
			function openTokenPage() {
				window.electronAPI?.openExternal?.("https://wucainote.com/login/");
			}
			Vue.onMounted(() => {
				loadSyncState();
			});
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1, [
					Vue.createElementVNode("label", _hoisted_2, [_cache[7] || (_cache[7] = Vue.createElementVNode("span", null, "同步 Token", -1)), Vue.createElementVNode("div", _hoisted_3, [Vue.withDirectives(Vue.createElementVNode("input", {
						"onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => Vue.unref(config).token = $event),
						type: "password",
						autocomplete: "off",
						placeholder: "粘贴五彩后台的同步 Token",
						onChange: _cache[1] || (_cache[1] = ($event) => Vue.unref(saveConfig)({ token: Vue.unref(config).token }))
					}, null, 544), [[Vue.vModelText, Vue.unref(config).token]]), Vue.createElementVNode("button", {
						type: "button",
						class: "wucai-btn",
						onClick: openTokenPage
					}, "获取 Token")])]),
					Vue.createElementVNode("label", _hoisted_4, [_cache[8] || (_cache[8] = Vue.createElementVNode("span", null, "同步间隔", -1)), Vue.withDirectives(Vue.createElementVNode("select", {
						"onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => Vue.unref(config).interval = $event),
						onChange: _cache[3] || (_cache[3] = ($event) => Vue.unref(saveConfig)({ interval: Vue.unref(config).interval }))
					}, [(Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(INTERVAL_OPTIONS, (option) => {
						return Vue.createElementVNode("option", {
							key: option.value,
							value: option.value
						}, Vue.toDisplayString(option.label), 9, _hoisted_5);
					}), 64))], 544), [[
						Vue.vModelSelect,
						Vue.unref(config).interval,
						void 0,
						{ number: true }
					]])]),
					Vue.createElementVNode("label", _hoisted_6, [_cache[9] || (_cache[9] = Vue.createElementVNode("span", null, "同步标签", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
						"onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => Vue.unref(config).tag = $event),
						type: "text",
						placeholder: "给同步卡片额外加一个标签，可留空",
						onChange: _cache[5] || (_cache[5] = ($event) => Vue.unref(saveConfig)({ tag: Vue.unref(config).tag }))
					}, null, 544), [[Vue.vModelText, Vue.unref(config).tag]])]),
					Vue.createElementVNode("div", _hoisted_7, [Vue.createElementVNode("span", { class: Vue.normalizeClass(["wucai-status", { "is-error": Vue.unref(status).error }]) }, Vue.toDisplayString(statusText.value), 3), Vue.createElementVNode("button", {
						type: "button",
						class: "wucai-btn wucai-btn-primary",
						disabled: Vue.unref(status).syncing,
						onClick: _cache[6] || (_cache[6] = (...args) => Vue.unref(syncNow) && Vue.unref(syncNow)(...args))
					}, Vue.toDisplayString(Vue.unref(status).syncing ? "同步中…" : "立即同步"), 9, _hoisted_8)])
				]);
			};
		}
	};
	// src/main.js
	var ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 48 48\" style=\"display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden\"><image width=\"48\" height=\"48\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAADAFBMVEX+/v762QH62AD+//////+E0OiF0OeE0Of62QD+/vyFzeL62QP62QL61wD52QL8/f6F0OaD0Of+/fj/2QD+/v2F0OX+//qF0ef+/vZ/0PGGzOH9/vl+zub9/vj9/fP+/vv9/v5/zub42QOG0OX92gD9/fT+/O/+//uGzOKI0ejb8fj+/vf+/vr9///+/feE0eaBz+b72QD52QD9/fX//vSD0el+0PP+/PD/2gCEzeSl3O2GzeKI0ujd8vmG0ef///7+//iF0OX62gT+2QD+/fb+/Ov9/fL51wD//vX9/fh+zuZ9zeb//v/+/O7+/fGd2uyC0OeF0Oj64juC0Oz9/v7///3+/Ov82QGD0Or+/fL+/O6G0OOFz+KFzuSg2uz+/O33/P38///9//n88aP+/PL65lzZ1kKc0riA0O9+0PH9/PH65E271X37/f762xLl1yl80PX75FD22QqJ0d2B0O389bz99LfS10742QKG0Oej0qz8+uHi8vmi0q6Q0dH41wCI0eH/+/H74kKGyd2E0ejT1k6F0eaFzOCh2+2X1+r77Ij62AP9//r88qT9/vz87pL52gz9/vX87YX62wz88Jr76nOj3Oz8/f377H3863vH6fP+/fz76GfZ7/e55PH75Ffu2Br02Q3740j62gXN6/OL0Nic2ev+/fmO0NXr2Bz53B/89sTJ6fT16YT72xXb7/jr1yD53yv/2ACW0cX64DX9+NnU10qF0OPd1jz88Jz63Sa504HA5/X52QT56G362gzB1HGA0O6t1JiK0Nvj1y2v05TQ7fb88qyZ2ez9++r998+K0+ik0qnB1XDH1GWZ0bX76GTv2BbY1kKM0+j/++n64kez04v+/e/53yb73B387o79/ff9/PP+++b9++363ieB0OuQ1Oj9+tv99b/9+NL64DH+++mx04/99sr63SP9/O3b10F5zu/m9Pn11wL9+uTl9v/D25f84DX/+dh8z/fo2Cb9/fyV1uii0rH52QeFzuCAzOyG0OKk0aiGyN6EzeL5CiEmAAAACXBIWXMAAAsTAAALEwEAmpwYAAAD5ElEQVR42pWWd3DaVhzHn/SEHookTMBngzng7BrsGpuCKYHGrV1ig1snd3FcfB40dZo0g+y9dy5Jp7ubdO893J3uvfd2Z+KudO896ZMM6AnEhX7/hO9Hv6X3ewL//vnXP9UGfdECqfLezV+Zq4oHxugSP3/W00j9D8CoW7bIrJmUMIGfQGkAicXzqzUiUHqxvV2kKSoHMEZQ8OrL/HmEQPOvrFzx7tt0LjAFIeOc+XllU/TDMyBoKP1gCS2ogCYdQpHlG29tVVfB0wufZuyBvphp7zyRJ4FaDKDE4vvVZfP0LSugZ7rda5nbtn+rKOQCxt7HF5HTE8QbboT1zjKb6T3XlrZ1XQQBKiQA7Rn3WHUj8fz7noP1HFdj83hcfV+2ffQpzStFo7RmZZPi6dvugh6O45xldm/A0TfQ9sm+bB0gbY88OnupvzHdzzvXQScny3atJRALRQ/9/ItMVhkARZIvyiEoXux6FjoBkIGyoz0W15ZQ9KiP30kTCjCy7AncWkoQr4hCDgBQKgP1Jovr/ZA76lq5cHSCWQDtsW6o8ut5cYmDkfzpENNNXosj5na/4bo3JyUcw/pI+EF6ZmDSqH+UqLGbPK7YsHtgf7RLDkEAxuDme25/yAsyfjmpGpvJgxsV6o+6d8udIgCUSL58c/fghQCQBB6exTEXA6GzcgEW+R44HpQCoCJqbLhRjmF3f988+S1UANbXeVM3B9TCRJkdNyo2MHgary6a7VxzVQso0QBONZnOHJ4042y9uq2s7wImHgd5kobnDTSccwatHhxbedK0Fg0/kDobYE7nMwcvA5RPHM+UAC1xziMbTj6FEnJePrajIMDB84lNcMAIXCk8lxaURaAA52kCHKy/iOaJxaEAJzK7NP0zRdKvAB3HaURwwhMubRfUe4kA4vnP739zE09pAmzHZAbm+Afhd1vb+dzdSgJq4lfmpx83CfqCwDUtDMMQ/nj39z98GzYUBCqfWQAhQcSZb377eu0vYYOhAND5/HpmQTweL0mLWf9h5UHJjatae9RrGkxNE80d46cxOMSoIDP0um8NSowc89arZkMjCezUZZOa/NQRWHV1dUNDF1/S7GOlc86Ou+PunmoCUQBMVB6OdbAkNHEsm94+c3RPXm/uqaLyAdRcPjYj1MxmVwOyXvfS5WHDauJCUc51VsSPxkhvcvaqK1spA5W5sg6ohHVk7Sy/2Y8Tky/FIghkDb7w2tKwsBpfu4cUAeC8kHX5hu1/mDGAilQkkgz+vl0GjMaiguz4G1kPA6mgToe/HiQV9kr/TsEmtCMFtqXGSGraWVsxtZD/2Ira2ibZltr2H63k+47RzdIgAAAAAElFTkSuQmCC\"/></svg>";
	var store = useWucaiStore();
	window.registerPluginModule({
		key: "wucai",
		label: "五彩",
		icon: ICON,
		location: "background",
		component: {
			name: "WucaiStub",
			render: () => null
		},
		settingsComponent: _sfc_main
	});
	if (window.registerPluginCommand) {
		window.registerPluginCommand({
			key: "sync",
			label: "五彩：开始同步",
			keywords: "wucai 五彩 同步 划线 高亮 批注 剪藏",
			group: "五彩",
			run: () => {
				store.syncNow();
			}
		});
		window.registerPluginCommand({
			key: "open-settings",
			label: "五彩：打开设置",
			keywords: "wucai 五彩 设置 token 同步",
			group: "五彩",
			run: () => {
				window.dispatchEvent(new CustomEvent("open-plugin-settings", { detail: {
					pluginId: "wucai",
					pluginName: "五彩"
				} }));
			}
		});
	}
	function handleWorkspaceChanged() {
		store.handleWorkspaceChanged();
	}
	window.addEventListener("workspace-changed", handleWorkspaceChanged);
	store.loadSyncState().then(() => store.applySchedule());
	if (window.registerPluginCleanup) window.registerPluginCleanup(() => {
		window.removeEventListener("workspace-changed", handleWorkspaceChanged);
		store.cleanup();
		removeToast();
	});
	console.log("[WuCai] 后台插件已注册（Ctrl+K 命令：开始同步 / 打开设置）");
})();
