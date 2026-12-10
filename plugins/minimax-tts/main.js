(function() {
	// \0plugin-vue:export-helper
	var _plugin_vue_export_helper_default = (sfc, props) => {
		const target = sfc.__vccOpts || sfc;
		for (const [key, val] of props) target[key] = val;
		return target;
	};
	// src/InfoTip.vue
	var _hoisted_1$1 = { class: "info-tip" };
	var _hoisted_2$1 = { class: "info-tip-card" };
	var InfoTip_default = /*#__PURE__*/ _plugin_vue_export_helper_default({
		__name: "InfoTip",
		setup(__props) {
			const dotRef = Vue.ref(null);
			const target = Vue.ref(null);
			const visible = Vue.ref(false);
			const popoverStyle = Vue.ref({});
			let closeTimer = null;
			function cancelClose() {
				clearTimeout(closeTimer);
				closeTimer = null;
			}
			function scheduleClose() {
				cancelClose();
				closeTimer = setTimeout(() => {
					visible.value = false;
				}, 140);
			}
			function open() {
				cancelClose();
				const dot = dotRef.value;
				if (!dot) return;
				const overlay = dot.closest(".plugin-settings-overlay");
				if (!overlay) return;
				const margin = 12;
				const dialog = dot.closest(".plugin-settings-dialog")?.getBoundingClientRect();
				const rect = dot.getBoundingClientRect();
				const available = (dialog ? dialog.width : window.innerWidth) - 24;
				const width = Math.max(180, Math.min(320, available));
				const minLeft = dialog ? dialog.left + margin : margin;
				const maxLeft = (dialog ? dialog.right : window.innerWidth) - width - margin;
				popoverStyle.value = {
					top: `${Math.round(rect.bottom + 6)}px`,
					left: `${Math.round(Math.max(minLeft, Math.min(rect.left, maxLeft)))}px`,
					width: `${Math.round(width)}px`
				};
				target.value = overlay;
				visible.value = true;
			}
			Vue.onUnmounted(cancelClose);
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, null, [Vue.createElementVNode("span", _hoisted_1$1, [Vue.createElementVNode("span", {
					ref_key: "dotRef",
					ref: dotRef,
					class: "info-dot",
					tabindex: "0",
					"aria-label": "说明",
					onMouseenter: open,
					onMouseleave: scheduleClose,
					onFocus: open,
					onBlur: scheduleClose
				}, " ! ", 544)]), visible.value ? (Vue.openBlock(), Vue.createBlock(Vue.Teleport, {
					key: 0,
					to: target.value
				}, [Vue.createElementVNode("div", {
					class: "info-tip-popover",
					style: Vue.normalizeStyle(popoverStyle.value),
					onMouseenter: cancelClose,
					onMouseleave: scheduleClose
				}, [Vue.createElementVNode("div", _hoisted_2$1, [Vue.renderSlot(_ctx.$slots, "default", {}, void 0, true)])], 36)], 8, ["to"])) : Vue.createCommentVNode("", true)], 64);
			};
		}
	}, [["__scopeId", "data-v-adf75aee"]]);
	var MINIMAX_MODELS = [
		"speech-2.8-hd",
		"speech-2.8-turbo",
		"speech-2.6-hd",
		"speech-2.6-turbo"
	];
	var MINIMAX_MODEL = MINIMAX_MODELS[0];
	var MINIMAX_CONSOLE_URL = "https://platform.minimaxi.com/";
	var VOICES = [
		[
			"female-shaonv",
			"少女",
			"系统音色"
		],
		[
			"female-yujie",
			"御姐",
			"系统音色"
		],
		[
			"female-chengshu",
			"成熟女性",
			"系统音色"
		],
		[
			"female-tianmei",
			"甜美女性",
			"系统音色"
		],
		[
			"male-qn-qingse",
			"青涩青年",
			"系统音色"
		],
		[
			"male-qn-jingying",
			"精英青年",
			"系统音色"
		],
		[
			"male-qn-badao",
			"霸道青年",
			"系统音色"
		],
		[
			"male-qn-daxuesheng",
			"青年大学生",
			"系统音色"
		],
		[
			"presenter_male",
			"男主持人",
			"系统音色"
		],
		[
			"presenter_female",
			"女主持人",
			"系统音色"
		],
		[
			"audiobook_male_1",
			"有声书男声",
			"系统音色"
		],
		[
			"audiobook_female_1",
			"有声书女声",
			"系统音色"
		]
	];
	function voiceOptions(customId = "", customName = "") {
		const list = VOICES.map(([id, name, description]) => ({
			id,
			name,
			description
		}));
		if (customId && !list.some((voice) => voice.id === customId)) list.push({
			id: customId,
			name: customName || customId,
			description: "自定义 / 复刻音色"
		});
		return list;
	}
	// src/api.js
	var MAX_TEXT$1 = 5e3;
	var MAX_AUDIO_BYTES = 67108864;
	var MAX_SAMPLE_BYTES = 20971520;
	var SAMPLE_TYPES = [
		"audio/mpeg",
		"audio/mp3",
		"audio/mp4",
		"audio/x-m4a",
		"audio/wav"
	];
	function bounded(value, fallback, min, max) {
		if (value === void 0 || value === null || value === "") return fallback;
		const n = Number(value);
		if (!Number.isFinite(n)) return fallback;
		return Math.min(max, Math.max(min, n));
	}
	function encodeBase64Utf8(text) {
		const bytes = new TextEncoder().encode(text);
		let binary = "";
		for (const byte of bytes) binary += String.fromCharCode(byte);
		return btoa(binary);
	}
	function decodeBase64Utf8(base64) {
		const binary = atob(base64 || "");
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
		return new TextDecoder("utf-8").decode(bytes);
	}
	function bytesToBase64(bytes) {
		let binary = "";
		for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
		return btoa(binary);
	}
	function concatBytes(parts) {
		const total = parts.reduce((sum, part) => sum + part.length, 0);
		const out = new Uint8Array(total);
		let offset = 0;
		for (const part of parts) {
			out.set(part, offset);
			offset += part.length;
		}
		return out;
	}
	function parseJsonResponse(text, source = "MiniMax") {
		try {
			return JSON.parse(String(text || ""));
		} catch {
			throw new Error(`${source} 返回了无效的 JSON 数据`);
		}
	}
	/** 参考音频 MIME：优先用浏览器给的 type，缺失时按扩展名兜底 */
	function sampleTypeOf(name, mime) {
		const type = String(mime || "").toLowerCase();
		if (SAMPLE_TYPES.includes(type)) return type === "audio/mp3" ? "audio/mpeg" : type;
		const ext = String(name || "").toLowerCase().split(".").pop();
		if (ext === "mp3") return "audio/mpeg";
		if (ext === "m4a") return "audio/x-m4a";
		if (ext === "wav") return "audio/wav";
		return "";
	}
	function validateVoiceSample({ name, mime, size } = {}) {
		const type = sampleTypeOf(name, mime);
		if (!type) throw new Error("参考音频仅支持 MP3、M4A 或 WAV");
		if (!Number.isFinite(size) || size <= 0) throw new Error("参考音频为空");
		if (size > MAX_SAMPLE_BYTES) throw new Error("参考音频不能超过 20MB");
		return {
			type,
			size
		};
	}
	function randomBoundary() {
		return `----moozi${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
	}
	/**
	* 构造 POST /v1/files/upload 的 multipart 请求（purpose=voice_clone）。
	* 返回 body 供测试核对，实际发送用 bodyBase64。
	*/
	function buildVoiceCloneUpload(config, sample) {
		const { type } = validateVoiceSample({
			name: sample?.name,
			mime: sample?.mime,
			size: sample?.bytes?.length
		});
		const boundary = randomBoundary();
		const ext = type === "audio/mpeg" ? "mp3" : type === "audio/wav" ? "wav" : "m4a";
		const encoder = new TextEncoder();
		const body = concatBytes([
			encoder.encode(`--${boundary}\r\nContent-Disposition: form-data; name="purpose"\r\n\r\nvoice_clone\r\n`),
			encoder.encode(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="voice.${ext}"\r\nContent-Type: ${type}\r\n\r\n`),
			sample.bytes,
			encoder.encode(`\r\n--${boundary}--\r\n`)
		]);
		return {
			url: `${config.baseUrl}/v1/files/upload`,
			headers: {
				Authorization: `Bearer ${config.apiKey}`,
				"Content-Type": `multipart/form-data; boundary=${boundary}`
			},
			body,
			bodyBase64: bytesToBase64(body),
			boundary
		};
	}
	function parseVoiceCloneUploadResponse(text) {
		const data = parseJsonResponse(text);
		const base = data?.base_resp;
		if (base && Number(base.status_code) !== 0) throw new Error(minimaxErrorMessage(Number(base.status_code), base.status_msg));
		const fileId = data?.file?.file_id;
		if (fileId === void 0 || fileId === null || fileId === "") throw new Error("MiniMax 未返回参考文件 ID");
		return String(fileId);
	}
	function buildVoiceCloneRequest(config, { fileId, voiceId } = {}) {
		if (!fileId) throw new Error("缺少参考文件 ID");
		if (!voiceId || String(voiceId).length > 100) throw new Error("音色 ID 为空或超过 100 个字符");
		const body = {
			file_id: fileId,
			voice_id: String(voiceId)
		};
		return {
			url: `${config.baseUrl}/v1/voice_clone`,
			headers: {
				Authorization: `Bearer ${config.apiKey}`,
				"Content-Type": "application/json"
			},
			body,
			bodyBase64: encodeBase64Utf8(JSON.stringify(body)),
			voiceId: String(voiceId)
		};
	}
	function parseVoiceCloneResponse(text) {
		const base = parseJsonResponse(text)?.base_resp;
		if (base && Number(base.status_code) !== 0) throw new Error(minimaxErrorMessage(Number(base.status_code), base.status_msg));
		return true;
	}
	/** 生成本机音色 ID：字母/数字/下划线，长度远小于 100 */
	function makeCloneVoiceId() {
		return `moozi_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
	}
	async function uploadVoiceSample(config, sample) {
		const request = buildVoiceCloneUpload(config, sample);
		const response = await window.electronAPI.s3HttpRequest({
			method: "POST",
			url: request.url,
			headers: request.headers,
			bodyBase64: request.bodyBase64,
			timeoutMs: 18e4
		});
		if (!response || response.error) throw new Error(`上传参考音频失败：${response?.error || "未知错误"}`);
		if (!response.ok) throw statusError(response.status);
		return parseVoiceCloneUploadResponse(decodeBase64Utf8(response.bodyBase64 || ""));
	}
	async function cloneVoice(config, { fileId, voiceId }) {
		const request = buildVoiceCloneRequest(config, {
			fileId,
			voiceId
		});
		const response = await window.electronAPI.s3HttpRequest({
			method: "POST",
			url: request.url,
			headers: request.headers,
			bodyBase64: request.bodyBase64,
			timeoutMs: 12e4
		});
		if (!response || response.error) throw new Error(`复刻声音失败：${response?.error || "未知错误"}`);
		if (!response.ok) throw statusError(response.status);
		parseVoiceCloneResponse(decodeBase64Utf8(response.bodyBase64 || ""));
		return request.voiceId;
	}
	function normalizeMinimaxConfig(raw) {
		const value = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
		const read = (key) => typeof value[key] === "string" ? value[key].trim() : "";
		const baseUrl = (read("baseUrl") || "https://api.minimaxi.com").replace(/\/+$/, "");
		let url;
		try {
			url = new URL(baseUrl);
		} catch {
			throw new Error("服务地址不是合法 URL");
		}
		if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) throw new Error("服务地址必须是 HTTPS，且不含账号、查询参数或锚点");
		return {
			apiKey: read("apiKey"),
			baseUrl,
			model: MINIMAX_MODELS.includes(value.model) ? value.model : MINIMAX_MODEL,
			voiceId: read("voiceId"),
			customVoiceId: read("customVoiceId"),
			customVoiceName: read("customVoiceName")
		};
	}
	/** 音调倍率（0.5~2，1 = 原调）→ 半音（-12~12）：MiniMax voice_setting.pitch 以半音计 */
	function pitchMultiplierToSemitones(multiplier) {
		return Math.round(12 * Math.log2(bounded(multiplier, 1, .5, 2)));
	}
	function buildMinimaxRequest(config, options) {
		const text = String(options.text || "").trim();
		const voiceId = String(options.voiceId || "").trim();
		if (!config.apiKey) throw new Error("请先在设置里填写 MiniMax API Key");
		if (!text) throw new Error("请输入要朗读的文字");
		if (!voiceId) throw new Error("请选择音色");
		if (text.length > MAX_TEXT$1) throw new Error(`文字超过 ${MAX_TEXT$1} 字，请分段朗读`);
		const body = {
			model: config.model || MINIMAX_MODEL,
			text,
			stream: false,
			voice_setting: {
				voice_id: voiceId,
				speed: bounded(options.speed, 1, .5, 2),
				vol: bounded(options.volume, 1, .5, 2),
				pitch: Math.round(bounded(options.pitch, 0, -12, 12))
			},
			audio_setting: {
				sample_rate: 32e3,
				bitrate: 128e3,
				format: "mp3",
				channel: 1
			},
			subtitle_enable: false
		};
		return {
			url: `${config.baseUrl}/v1/t2a_v2`,
			headers: {
				Authorization: `Bearer ${config.apiKey}`,
				"Content-Type": "application/json"
			},
			body,
			bodyBase64: encodeBase64Utf8(JSON.stringify(body)),
			text,
			voiceId
		};
	}
	var ERROR_MESSAGES = {
		1e3: "系统错误，请稍后再试",
		1001: "请求超时，请稍后再试",
		1002: "请求频率超限，请稍后再试",
		1004: "API Key 无效或未授权，请检查 MiniMax API Key",
		1008: "账户余额不足，请充值后重试",
		1024: "内部错误，请稍后再试",
		1026: "输入内容涉敏，请调整输入内容",
		1027: "输出内容涉敏，请调整输入内容",
		1033: "下游服务错误，请稍后再试",
		1041: "连接数限制，请稍后再试",
		1042: "输入包含非法字符，请检查文本",
		2013: "参数错误，请检查模型与音色",
		20132: "voice_id 参数错误，请检查音色 ID",
		2038: "语音克隆功能被禁用，请先完成账号身份认证",
		2039: "voice_id 重复，请稍后重试",
		2042: "无权访问该音色，请确认是否为创建者",
		2048: "参考音频不符合要求，请调整后重试",
		2049: "无效的 API Key，请检查 API Key"
	};
	function minimaxErrorMessage(code, message = "") {
		return ERROR_MESSAGES[code] || `语音合成失败（错误码 ${code}）：${message || "请检查账号与参数"}`;
	}
	function decodeHexAudio(hex) {
		if (typeof hex !== "string" || hex.length === 0 || hex.length % 2 !== 0 || /[^0-9a-f]/i.test(hex)) throw new Error("MiniMax 返回了无效的音频数据");
		const bytes = new Uint8Array(hex.length / 2);
		for (let i = 0; i < hex.length; i += 2) bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
		if (bytes.length > MAX_AUDIO_BYTES) throw new Error("合成音频过大，请分段朗读");
		return bytes;
	}
	function parseMinimaxResponse(text) {
		let data;
		try {
			data = JSON.parse(String(text || ""));
		} catch {
			throw new Error("MiniMax 返回了无效的 JSON 数据");
		}
		const base = data?.base_resp;
		if (base && Number(base.status_code) !== 0) throw new Error(minimaxErrorMessage(Number(base.status_code), base.status_msg));
		return {
			audio: decodeHexAudio(data?.data?.audio),
			mime: "audio/mpeg"
		};
	}
	function statusError(status) {
		if (status === 401 || status === 403) return /* @__PURE__ */ new Error("请检查 MiniMax API Key 与权限");
		if (status === 429) return /* @__PURE__ */ new Error("请求过于频繁或额度不足，请稍后重试");
		if (status >= 500) return /* @__PURE__ */ new Error("MiniMax 服务暂时不可用，请稍后重试");
		return /* @__PURE__ */ new Error(`MiniMax 请求失败（HTTP ${status}）`);
	}
	async function synthesizeSpeech(config, options) {
		const request = buildMinimaxRequest(config, options);
		const response = await window.electronAPI.s3HttpRequest({
			method: "POST",
			url: request.url,
			headers: request.headers,
			bodyBase64: request.bodyBase64,
			timeoutMs: 12e4
		});
		if (!response || response.error) throw new Error(`连接 MiniMax 服务失败：${response?.error || "未知错误"}`);
		if (!response.ok) throw statusError(response.status);
		return parseMinimaxResponse(decodeBase64Utf8(response.bodyBase64 || ""));
	}
	// src/ui.js
	/**
	* 插件轻提示（只用于报错；播放过程不显示状态条）。
	* z-index 90 = 轻提示与小弹层（见宿主 DragHandle.js 层级表）。
	*/
	var toastEl = null;
	var toastTimer = null;
	function ensureToast() {
		if (toastEl && toastEl.isConnected) return toastEl;
		toastEl = document.createElement("div");
		toastEl.className = "minimax-tts-toast";
		document.body.appendChild(toastEl);
		return toastEl;
	}
	/** 有锚点（朗读按钮）时贴在按钮下方；没有锚点（Ctrl+K 命令）仍用底部居中 */
	function applyAnchor(el, anchor) {
		el.classList.remove("is-anchored");
		el.style.left = "";
		el.style.right = "";
		el.style.top = "";
		el.style.bottom = "";
		el.style.transform = "";
		if (!anchor) return;
		const right = Math.max(8, window.innerWidth - (Number(anchor.right) || 0));
		const top = Math.max(8, Number(anchor.bottom) || 0) + 8;
		el.classList.add("is-anchored");
		el.style.left = "auto";
		el.style.right = Math.round(right) + "px";
		el.style.top = Math.round(top) + "px";
		el.style.bottom = "auto";
		el.style.transform = "none";
	}
	function toast(message, tone = "info", options = {}) {
		const text = String(message || "").trim();
		if (!text) return;
		const el = ensureToast();
		el.textContent = text;
		el.className = `minimax-tts-toast is-${tone}`;
		applyAnchor(el, options.anchor);
		clearTimeout(toastTimer);
		requestAnimationFrame(() => el.classList.add("is-visible"));
		toastTimer = setTimeout(() => {
			el.classList.remove("is-visible");
		}, 3600);
	}
	function destroyUi() {
		clearTimeout(toastTimer);
		toastTimer = null;
		if (toastEl) toastEl.remove();
		toastEl = null;
	}
	// src/store.js
	var STORAGE_KEY = "moozi:minimax-tts:config";
	var MAX_TEXT = 5e3;
	var audio = null;
	var objectUrl = null;
	var playbackResolve = null;
	function defaultConfig() {
		return {
			apiKey: "",
			baseUrl: "",
			model: "",
			voiceId: "",
			customVoiceId: "",
			customVoiceName: ""
		};
	}
	function speechOptions(override) {
		let host = null;
		try {
			host = window.getTtsSpeechOptions?.();
		} catch {
			host = null;
		}
		return {
			...host || {},
			...override || {}
		};
	}
	function readConfig() {
		let raw = null;
		try {
			raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
		} catch {
			raw = null;
		}
		try {
			return normalizeMinimaxConfig(raw || defaultConfig());
		} catch {
			return normalizeMinimaxConfig(defaultConfig());
		}
	}
	var state = Vue.reactive({
		config: readConfig(),
		busy: false,
		playing: false
	});
	var voices = Vue.computed(() => voiceOptions(state.config.customVoiceId, state.config.customVoiceName));
	function ensureVoice(config = state.config) {
		const list = voiceOptions(config.customVoiceId, config.customVoiceName);
		if (!list.some((voice) => voice.id === config.voiceId)) config.voiceId = list[0]?.id || "";
		return config;
	}
	ensureVoice();
	function persist(config) {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
		} catch {}
	}
	async function saveConfig(raw) {
		const config = ensureVoice(normalizeMinimaxConfig({
			...defaultConfig(),
			...raw
		}));
		if (!config.apiKey) throw new Error("请填写 MiniMax API Key");
		persist(config);
		state.config = config;
		return config;
	}
	function stopPlayback() {
		const resolve = playbackResolve;
		playbackResolve = null;
		if (audio) {
			audio.onended = null;
			audio.onerror = null;
			try {
				audio.pause();
			} catch {}
			audio = null;
		}
		if (objectUrl) {
			URL.revokeObjectURL(objectUrl);
			objectUrl = null;
		}
		state.playing = false;
		resolve?.();
	}
	function play(result, anchor = null) {
		stopPlayback();
		objectUrl = URL.createObjectURL(new Blob([result.audio], { type: result.mime }));
		audio = new Audio(objectUrl);
		audio.onended = () => stopPlayback();
		audio.onerror = () => {
			stopPlayback();
			toast("音频播放失败", "error", { anchor });
		};
		state.playing = true;
		const playback = new Promise((resolve) => {
			playbackResolve = resolve;
		});
		audio.play()?.catch?.((error) => {
			if (error?.name === "AbortError") return;
			stopPlayback();
			toast(error?.message || "无法自动播放音频", "error", { anchor });
		});
		return playback;
	}
	async function performSpeak(text, source = "text", { silent = false, anchor = null, options = null } = {}) {
		const fail = (message) => {
			if (silent) throw new Error(message);
			toast(message, "error");
			return false;
		};
		if (state.busy) return fail("上一段语音还在合成，请稍候");
		const content = String(text || "").trim();
		if (!content) return fail(source === "selection" ? "请先在笔记里选中要朗读的文字" : "剪贴板里没有文字");
		if (!state.config.apiKey) return fail("请先在设置里填写 MiniMax API Key");
		if (content.length > MAX_TEXT) return fail(`文字超过 ${MAX_TEXT} 字，请分段朗读`);
		state.busy = true;
		stopPlayback();
		try {
			const speech = speechOptions(options);
			const playback = play(await synthesizeSpeech(state.config, {
				text: content,
				voiceId: state.config.voiceId,
				speed: speech.speed,
				volume: speech.volume,
				pitch: pitchMultiplierToSemitones(speech.pitch)
			}), anchor);
			if (silent) return playback.then(() => true);
			return true;
		} catch (error) {
			if (silent) throw error;
			toast(error?.message || "语音合成失败", "error");
			return false;
		} finally {
			state.busy = false;
		}
	}
	async function speak(text, source = "text") {
		return performSpeak(text, source);
	}
	/** 提供给宿主朗读器：失败时抛错（由文萃弹窗展示），不自己 toast */
	async function speakForProvider(text, anchor = null, options = null) {
		return performSpeak(text, "text", {
			silent: true,
			anchor,
			options
		});
	}
	var TEST_TEXT = "你好，你正在使用莫知笔记。";
	/** 设置里的「连通测试」：用当前草稿配置朗读测试文本，不写回配置 */
	async function testVoice(rawConfig) {
		const config = ensureVoice(normalizeMinimaxConfig({
			...defaultConfig(),
			...rawConfig
		}));
		if (!config.apiKey) throw new Error("请先在设置里填写 MiniMax API Key");
		const speech = speechOptions();
		play(await synthesizeSpeech(config, {
			text: TEST_TEXT,
			voiceId: config.voiceId,
			speed: speech.speed,
			volume: speech.volume,
			pitch: pitchMultiplierToSemitones(speech.pitch)
		}), null);
		return true;
	}
	async function speakClipboard() {
		let text = "";
		try {
			text = await navigator.clipboard.readText();
		} catch {
			toast("无法读取剪贴板", "error");
			return false;
		}
		return speak(text, "clipboard");
	}
	/** 本地录音 → MiniMax 复刻音色，成功后写进配置并选中 */
	async function cloneVoiceFromFile(file, { onProgress } = {}) {
		if (!state.config.apiKey) throw new Error("请先在设置里填写 MiniMax API Key");
		if (!file) throw new Error("请选择参考录音文件");
		const bytes = new Uint8Array(await file.arrayBuffer());
		validateVoiceSample({
			name: file.name,
			mime: file.type,
			size: bytes.length
		});
		onProgress?.("上传录音…");
		const fileId = await uploadVoiceSample(state.config, {
			name: file.name,
			mime: file.type,
			bytes
		});
		onProgress?.("复刻声音…");
		const voiceId = makeCloneVoiceId();
		await cloneVoice(state.config, {
			fileId,
			voiceId
		});
		const config = ensureVoice({
			...state.config,
			customVoiceId: voiceId,
			customVoiceName: "我的声音",
			voiceId
		});
		persist(config);
		state.config = config;
		return {
			voiceId,
			name: "我的声音"
		};
	}
	function cleanup() {
		stopPlayback();
		destroyUi();
	}
	function useMinimaxTtsStore() {
		return {
			state,
			voices,
			ensureVoice,
			saveConfig,
			speak,
			speakForProvider,
			testVoice,
			speakClipboard,
			cloneVoiceFromFile,
			stop: stopPlayback,
			cleanup
		};
	}
	// src/MinimaxTtsSettings.vue
	var _hoisted_1 = { class: "tts-settings" };
	var _hoisted_2 = { class: "tts-settings-head" };
	var _hoisted_3 = { class: "tts-settings-sub" };
	var _hoisted_4 = { class: "tts-field" };
	var _hoisted_5 = ["disabled"];
	var _hoisted_6 = { class: "tts-field" };
	var _hoisted_7 = ["disabled"];
	var _hoisted_8 = { class: "tts-field" };
	var _hoisted_9 = ["disabled"];
	var _hoisted_10 = ["value"];
	var _hoisted_11 = { class: "tts-two" };
	var _hoisted_12 = { class: "tts-field" };
	var _hoisted_13 = ["disabled"];
	var _hoisted_14 = { class: "tts-field" };
	var _hoisted_15 = ["disabled"];
	var _hoisted_16 = { class: "tts-controls" };
	var _hoisted_17 = { class: "tts-field" };
	var _hoisted_18 = ["disabled"];
	var _hoisted_19 = ["value"];
	var _hoisted_20 = { class: "tts-clone" };
	var _hoisted_21 = { class: "tts-clone-head" };
	var _hoisted_22 = { class: "tts-clone-row" };
	var _hoisted_23 = ["disabled"];
	var _hoisted_24 = ["title"];
	var _hoisted_25 = ["disabled"];
	var _hoisted_26 = { class: "tts-actions" };
	var _hoisted_27 = ["disabled"];
	var _hoisted_28 = ["disabled"];
	var MinimaxTtsSettings_default = /*#__PURE__*/ _plugin_vue_export_helper_default({
		__name: "MinimaxTtsSettings",
		setup(__props) {
			const store = useMinimaxTtsStore();
			const { state, voices } = store;
			const models = MINIMAX_MODELS;
			const saving = Vue.ref(false);
			const testing = Vue.ref(false);
			const message = Vue.ref("");
			const tone = Vue.ref("info");
			const draft = Vue.reactive({
				apiKey: "",
				baseUrl: "",
				model: models[0],
				voiceId: "",
				customVoiceId: "",
				customVoiceName: ""
			});
			const fileInputRef = Vue.ref(null);
			const sampleFile = Vue.ref(null);
			const cloning = Vue.ref(false);
			const cloneStage = Vue.ref("开始复刻");
			const cloneMessage = Vue.ref("");
			const cloneTone = Vue.ref("info");
			function load() {
				Object.assign(draft, state.config);
				store.ensureVoice(draft);
			}
			async function save() {
				if (saving.value) return;
				saving.value = true;
				message.value = "";
				try {
					await store.saveConfig({ ...draft });
					Object.assign(draft, state.config);
					message.value = "设置已保存";
					tone.value = "success";
				} catch (error) {
					message.value = error?.message || "保存失败";
					tone.value = "error";
				} finally {
					saving.value = false;
				}
			}
			function onFileSelected(event) {
				const file = event.target.files?.[0] || null;
				sampleFile.value = null;
				cloneMessage.value = "";
				if (!file) return;
				try {
					validateVoiceSample({
						name: file.name,
						mime: file.type,
						size: file.size
					});
					sampleFile.value = file;
				} catch (error) {
					cloneMessage.value = error?.message || "参考音频不可用";
					cloneTone.value = "error";
					event.target.value = "";
				}
			}
			async function startClone() {
				if (!sampleFile.value || cloning.value) return;
				cloning.value = true;
				cloneStage.value = "上传录音…";
				cloneMessage.value = "";
				try {
					await store.cloneVoiceFromFile(sampleFile.value, { onProgress: (stage) => {
						cloneStage.value = stage;
					} });
					Object.assign(draft, state.config);
					cloneMessage.value = "已复刻并选中「我的声音」";
					cloneTone.value = "success";
					sampleFile.value = null;
					if (fileInputRef.value) fileInputRef.value.value = "";
				} catch (error) {
					cloneMessage.value = error?.message || "复刻失败";
					cloneTone.value = "error";
				} finally {
					cloning.value = false;
					cloneStage.value = "开始复刻";
				}
			}
			async function testConnection() {
				if (testing.value) return;
				testing.value = true;
				message.value = "";
				try {
					await store.testVoice({ ...draft });
					message.value = "连通测试成功，正在播放测试语音";
					tone.value = "success";
				} catch (error) {
					message.value = error?.message || "连通测试失败";
					tone.value = "error";
				} finally {
					testing.value = false;
				}
			}
			function openConsole() {
				window.electronAPI?.openExternal?.(MINIMAX_CONSOLE_URL);
			}
			Vue.onMounted(load);
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1, [
					Vue.createElementVNode("div", _hoisted_2, [Vue.createElementVNode("div", null, [_cache[9] || (_cache[9] = Vue.createElementVNode("p", { class: "tts-settings-title" }, "账号与连接", -1)), Vue.createElementVNode("p", _hoisted_3, [_cache[8] || (_cache[8] = Vue.createTextVNode(" MiniMax · Speech ", -1)), Vue.createVNode(InfoTip_default, null, {
						default: Vue.withCtx(() => [..._cache[7] || (_cache[7] = [
							Vue.createTextVNode(" 后台插件：在笔记里选中文字后按 Ctrl+K 输入「朗读」；也可朗读剪贴板文字、停止朗读。", -1),
							Vue.createElementVNode("br", null, null, -1),
							Vue.createTextVNode(" 需在 MiniMax 开放平台创建 API Key；朗读文字会发送到 MiniMax，费用计入你的账号。", -1),
							Vue.createElementVNode("br", null, null, -1),
							Vue.createTextVNode(" API Key 只保存在本机，不随工作空间同步。 ", -1)
						])]),
						_: 1
					})])]), Vue.createElementVNode("button", {
						type: "button",
						class: "tts-link",
						onClick: openConsole
					}, "打开控制台")]),
					Vue.createElementVNode("form", {
						class: "tts-form",
						onSubmit: Vue.withModifiers(save, ["prevent"])
					}, [
						Vue.createElementVNode("label", _hoisted_4, [_cache[10] || (_cache[10] = Vue.createElementVNode("span", null, "API Key *", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => draft.apiKey = $event),
							type: "password",
							autocomplete: "off",
							placeholder: "粘贴 MiniMax API Key",
							disabled: saving.value
						}, null, 8, _hoisted_5), [[Vue.vModelText, draft.apiKey]])]),
						Vue.createElementVNode("label", _hoisted_6, [_cache[11] || (_cache[11] = Vue.createElementVNode("span", null, "服务地址（可选）", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => draft.baseUrl = $event),
							type: "url",
							placeholder: "https://api.minimaxi.com",
							disabled: saving.value
						}, null, 8, _hoisted_7), [[Vue.vModelText, draft.baseUrl]])]),
						Vue.createElementVNode("label", _hoisted_8, [_cache[12] || (_cache[12] = Vue.createElementVNode("span", null, "模型", -1)), Vue.withDirectives(Vue.createElementVNode("select", {
							"onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => draft.model = $event),
							disabled: saving.value
						}, [(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(models), (model) => {
							return Vue.openBlock(), Vue.createElementBlock("option", {
								key: model,
								value: model
							}, Vue.toDisplayString(model), 9, _hoisted_10);
						}), 128))], 8, _hoisted_9), [[Vue.vModelSelect, draft.model]])]),
						Vue.createElementVNode("div", _hoisted_11, [Vue.createElementVNode("label", _hoisted_12, [Vue.createElementVNode("span", null, [_cache[14] || (_cache[14] = Vue.createTextVNode(" 补充音色 ID（可选） ", -1)), Vue.createVNode(InfoTip_default, null, {
							default: Vue.withCtx(() => [..._cache[13] || (_cache[13] = [Vue.createTextVNode(" 系统音色已内置在下方「音色」里。复刻/自定义音色在 MiniMax 控制台创建后，把音色 ID 填到这里；名称只用于本机下拉显示，可留空。 ", -1)])]),
							_: 1
						})]), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => draft.customVoiceId = $event),
							type: "text",
							placeholder: "例如复刻音色 ID",
							disabled: saving.value
						}, null, 8, _hoisted_13), [[Vue.vModelText, draft.customVoiceId]])]), Vue.createElementVNode("label", _hoisted_14, [_cache[15] || (_cache[15] = Vue.createElementVNode("span", null, "补充音色名称（可选）", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => draft.customVoiceName = $event),
							type: "text",
							placeholder: "留空使用音色 ID",
							disabled: saving.value
						}, null, 8, _hoisted_15), [[Vue.vModelText, draft.customVoiceName]])])]),
						Vue.createElementVNode("div", _hoisted_16, [Vue.createElementVNode("label", _hoisted_17, [_cache[16] || (_cache[16] = Vue.createElementVNode("span", null, "音色", -1)), Vue.withDirectives(Vue.createElementVNode("select", {
							"onUpdate:modelValue": _cache[5] || (_cache[5] = ($event) => draft.voiceId = $event),
							disabled: saving.value
						}, [(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(voices), (voice) => {
							return Vue.openBlock(), Vue.createElementBlock("option", {
								key: voice.id,
								value: voice.id
							}, Vue.toDisplayString(voice.name) + " · " + Vue.toDisplayString(voice.description), 9, _hoisted_19);
						}), 128))], 8, _hoisted_18), [[Vue.vModelSelect, draft.voiceId]])])]),
						Vue.createElementVNode("div", _hoisted_20, [
							Vue.createElementVNode("div", _hoisted_21, [_cache[18] || (_cache[18] = Vue.createElementVNode("span", { class: "tts-clone-title" }, "复刻我的声音", -1)), Vue.createVNode(InfoTip_default, null, {
								default: Vue.withCtx(() => [..._cache[17] || (_cache[17] = [Vue.createTextVNode(" 上传一段清晰录音（MP3/M4A/WAV，≤20MB，建议 10 秒~5 分钟），MiniMax 会用它生成专属音色；成功后自动填入上方「音色」并选中。录音只用于本次复刻上传，插件不保存音频；复刻可能计费。 ", -1)])]),
								_: 1
							})]),
							Vue.createElementVNode("input", {
								ref_key: "fileInputRef",
								ref: fileInputRef,
								class: "tts-file-input",
								type: "file",
								accept: ".mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav",
								onChange: onFileSelected
							}, null, 544),
							Vue.createElementVNode("div", _hoisted_22, [Vue.createElementVNode("button", {
								type: "button",
								class: "tts-btn",
								disabled: saving.value || cloning.value,
								onClick: _cache[6] || (_cache[6] = ($event) => fileInputRef.value?.click())
							}, " 选择录音文件 ", 8, _hoisted_23), Vue.createElementVNode("span", {
								class: "tts-clone-file",
								title: sampleFile.value?.name || ""
							}, Vue.toDisplayString(sampleFile.value?.name || "未选择文件"), 9, _hoisted_24)]),
							Vue.createElementVNode("button", {
								type: "button",
								class: "tts-btn tts-btn-primary",
								disabled: !sampleFile.value || cloning.value || !draft.apiKey.trim(),
								onClick: startClone
							}, Vue.toDisplayString(cloning.value ? cloneStage.value : "开始复刻"), 9, _hoisted_25),
							cloneMessage.value ? (Vue.openBlock(), Vue.createElementBlock("p", {
								key: 0,
								class: Vue.normalizeClass(["tts-message", "is-" + cloneTone.value])
							}, Vue.toDisplayString(cloneMessage.value), 3)) : Vue.createCommentVNode("", true)
						]),
						Vue.createElementVNode("div", _hoisted_26, [Vue.createElementVNode("button", {
							type: "button",
							class: "tts-btn",
							disabled: testing.value || saving.value || !draft.apiKey.trim(),
							onClick: testConnection
						}, Vue.toDisplayString(testing.value ? "测试中…" : "连通测试"), 9, _hoisted_27), Vue.createElementVNode("button", {
							type: "submit",
							class: "tts-btn tts-btn-primary",
							disabled: saving.value || !draft.apiKey.trim()
						}, Vue.toDisplayString(saving.value ? "保存中…" : "保存设置"), 9, _hoisted_28)])
					], 32),
					message.value ? (Vue.openBlock(), Vue.createElementBlock("p", {
						key: 0,
						class: Vue.normalizeClass(["tts-message", "is-" + tone.value])
					}, Vue.toDisplayString(message.value), 3)) : Vue.createCommentVNode("", true)
				]);
			};
		}
	}, [["__scopeId", "data-v-a93e847b"]]);
	// src/main.js
	var ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 48 48\" style=\"display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden\"><image width=\"48\" height=\"48\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAADAFBMVEX7WEPoKG/2S07/YTn8W0D/YTriGH37WkHhFn/kHnf1SVDqLWrsMWX9YDv2TU3rMGfrL2n5VEb3UEruN2DvOV7nJHH1SFH0SFbqLmnwN1r0TFn8Wz/xcpjoJm/3V1nuUH7tL1zzfJnwN1f5iobtVoznE1vzbYntOmf4qbn3p7vqMXDnEFnkHHnmI3P6VkT/YDzlIHbmIXTnJXH9Xj39XT/oJnD4UUj3TkzlHnfjG3r5U0f6VUXjGXziGH3iFn/8W0DqK2z5U0f4UEr0RlP0RFT8WkH6V0PxPlrkG3rtM2TwO13wPFz9XT/jGnz5VUXzQ1b5UknpKm3pKW39Xz3uNmHpKmvmIXX1SlDsMWbsMGfiGXzqLWrtNWPrL2n+9ffvOGD+8/X2S0/+7fDyQFn3TU31SFLlIHX+YTroKG/nJnDyQlf2TEz4TEbvOV/yQFnnJHH+8PL0P0zxUHLzRlvyT2r2c4LxVHf1R1H2S1L9397uN2LoImz6mJnzRVf7WEPzYHfsKVvzQVftNmX4UUz//v7tNGLsM2jxYojqLmv5h43uPmrqJmHvMlr2R0z0PEn5fn/rK2b1PkL+8vP93+L/9/n+8PTxXHzvSnT+Yjrzg6b96fD1epDsK2D3SUbpKnD3XV31Qkb91Nf7xcjyOU70ND7+6OrzRFnoImbwPGD+7OzvaJbyeqPxQVzydpvySWT0ZHz++fr4scP5VEnsO2/4Rj73SEL3S0rnHGj3U1P7trb93Nz1QETvVIL6pqr6q6/rQH/oJWvyNkv4gIf7uLzzQVPxTnDqJ2X1RE73gY/2dYLvX5DwNVT6xdbpImP72ub++/z1VmP4tcv2eon5vMnxO1b2jJ7yaYzvL1b1k638zNPwXYX1g57zSV/6vsvzUGTsLmH85u7yV3b7sa74bm7zYHn2Zmz5kJT1a3n5zNz4v9T4mqP4u8/3m6v1gJb0Z4DqNnb3obb84ejtRnr5v9DuKlT2cYDzWnP+9Pb/Yjr5zt70cIfuRG/92NrxSWzzVW3yTW3g16TOAAAALHRSTlP+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/hHRhz0AAAAJcEhZcwAACxMAAAsTAQCanBgAAAVSSURBVHjadZb3V5RHFIZZJdSlBwEBUdMTMYamBilHZQE5Arv0KiW0oIcFjdQlG0DEUAVCl947RBCQJk26FEFAAhixxI6xpPySmfnm20L0D3jOve+977x3BESEHE32HNj3jbqGNoVuI64oZW/qHCb34TEzY8/vLY4e2Sa2RXL/YZ1vZfYKCBtoWX39gYC+3nGTPaIAkFf1Zdg4uUhRTZ2t5U6RgBcCLGV090YKCwJgq4CI3vGDqIK8KoVh6KS4CdhmBwBZS1jByEBLEwD6QgAQ3WerHuDnSzcU31whGANEBU3QEq5gqy6vDQAnRQeq6TlrrgYvO3d/qEEXaMCAvuNBQoMfEA0Ae6ozP4BEmyMAaRDiiKYwOFPi18ABNCVwS6KoJQqDTogOC6uEQDkLaoAVgAYaF3DEFbR9GXRQgQpaevUKAteuwbECQJZ3D9yxgsWhKUWdC9t1u9LMeHlueAC05I6nJCCsrGUl4UO2BDbtB1pCY93Z5OY2u7t2kenanRQi5k7uAYkGFYRQS7bqGqoUoqXVf90y7qTXv0lfmalSCOa0RIMAIZpjDTpdXDo2djXzl6BBtzPrzPLXVduDQ9y/I1sSRJsW0TtEAAFwD3FD8QBwOxvkeubH1NM/eGwPFitsjT5siUXjTRMtyUMNQy87qXkYcIPAdbG7BZdkLTlTyoIVgGhvW7i4/AoV15gmPsCrOIaZ3AJbohlB4C/ulORV8xk2kwud6Z0/u5IAMzDZtaC9qCUabRq25IMrIKC398u16niP87zAhbLS+6EnkTWMeAFvCPQ8j1urc2DyAx5XIwDQbM51K2k+jfC/ayrWVFI2AxcjiAqRsCWJLPhEifcQED5Z89V7AEuOBmRvwq0aVx4/zG7sjCWAt5sr0NBYCS+RLfWM52TH/+rxLqBZlzslIfziAii9FYYTKQQArIH2EHih6mJEx0nOE0UaDhH2BuYD1kDA24yE9d0NqadfM0v7yhIL7raCmKFx3gPUcABsGtrbEAA5S1HMjFO5Zg2py1Op/aHFhf6X8AMS5IpGgDYEXGJzdqk1DgIN68yVkpGi/h2JktE4NQx4YwZGJUw+6fiFxsamWxnM+jfMlYHApKTELf7oTYP3YLBpcSgEXKTyluatE4Jcn+UylwcUFEKIqOQD8JRgBRSVbHbYiYTPGxuflLDIbOULAQjg9CaAqCiQ3krPGm5yw5h8oihb9TkV8sFYXWLtQWqcqDw2NuZZbnFUwcsuRHJ/NNkSfNMojImYudIbN5ESv8qO2pmQoDRW61liYZF03e6qf2sLYT5BvGlsPg3t0ecVoy+XMs+zM842DP5jXDvCUuibSkxua0vWQRUEec0HKoRPTo/G1P1ZF5P54slsbvrco3TWg5hHpf1d3b9fbuZJbz3SS9p/5ORs1ACg6YuF2dyNsqo0VldxcWJbWmi0TjM8KLwPyBsBNdXT2dPZv724cXv26eLM8OJU0f2Oe4VpHejF0UgNhPlgej/8+JPx7MfZ45/dmJt9mnazvmi4rHsjoqu9HbREeimLR4NqdY9Ntdq8mgp7PuPTO7m1yzMPRkrvJfftKPgIT0kZtqQvhIMsAIzVcGIoPo8dxU64pTRm7FlSkqQQWAjGehneBxonZtCdhmEMFycNFucMF1drXFvOYh0JCSEWJ8MF0GH3Ju4DPlnWmw67rI6MLvbSVt4go7zvsGNAmfASmd7w6wAeEATkCOAndEXJwx7JPewmKIxh3BuClqTeedhlaNzkcySeKDwoAHCg8mkIxneax0v6jth84OsADju602H/A8yRNax8eKwBDwoCqPyHnayA7/R/N+fXIZyCgOMAAAAASUVORK5CYII=\"/></svg>";
	var store = useMinimaxTtsStore();
	window.registerPluginModule({
		key: "minimax-tts",
		label: "MiniMax语音朗读",
		icon: ICON,
		location: "background",
		component: {
			name: "MinimaxTtsStub",
			render: () => null
		},
		settingsComponent: MinimaxTtsSettings_default
	});
	function readEditorSelection() {
		const detail = { text: "" };
		window.dispatchEvent(new CustomEvent("plugin-editor-selection-text", { detail }));
		return detail.text;
	}
	if (window.registerPluginCommand) {
		window.registerPluginCommand({
			key: "read-selection",
			label: "MiniMax语音：朗读选中文字",
			keywords: "minimax tts langdu yuyin xuandu 朗读 语音 选中",
			group: "MiniMax语音朗读",
			run: () => {
				store.speak(readEditorSelection(), "selection");
			}
		});
		window.registerPluginCommand({
			key: "read-clipboard",
			label: "MiniMax语音：朗读剪贴板文字",
			keywords: "minimax tts langdu jiantieban 朗读 剪贴板",
			group: "MiniMax语音朗读",
			run: () => {
				store.speakClipboard();
			}
		});
		window.registerPluginCommand({
			key: "stop",
			label: "MiniMax语音：停止朗读",
			keywords: "minimax tts tingzhi 停止 朗读",
			group: "MiniMax语音朗读",
			run: () => store.stop()
		});
	}
	if (window.registerTtsProvider) window.registerTtsProvider({
		id: "minimax-tts",
		label: "MiniMax语音朗读",
		isConfigured: () => !!store.state.config.apiKey,
		speak: ({ text, anchor, options }) => store.speakForProvider(text, anchor, options),
		stop: () => store.stop()
	});
	if (window.registerPluginCleanup) window.registerPluginCleanup(() => store.cleanup());
	console.log("[MinimaxTTS] 后台插件已注册（Ctrl+K 命令：朗读选中文字 / 朗读剪贴板 / 停止朗读）");
})();
