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
	var TONGYI_MODEL = "qwen-audio-3.1-tts-flash";
	var TONGYI_MODELS = [TONGYI_MODEL];
	var TONGYI_CONSOLE_URL = "https://bailian.console.aliyun.com/";
	var VOICES = [
		[
			"yuxiaoyun_v3.1",
			"yuxiaoyun",
			"精品中文"
		],
		[
			"qiaoxiaojiao_v3.1",
			"qiaoxiaojiao",
			"精品中文"
		],
		[
			"anmingyuan_v3.1",
			"anmingyuan",
			"精品中文"
		],
		[
			"wenhuaiqing_v3.1",
			"wenhuaiqing",
			"精品中文"
		],
		[
			"anxiaolan_v3.1",
			"anxiaolan",
			"精品中文"
		],
		[
			"xieshurou_v3.1",
			"xieshurou",
			"精品中文"
		],
		[
			"xuyuyuan_v3.1",
			"xuyuyuan",
			"精品中文"
		],
		[
			"baianran_v3.1",
			"baianran",
			"精品中文"
		],
		[
			"xuxiaoqiao_v3.1",
			"xuxiaoqiao",
			"精品中文"
		],
		[
			"longanhuan_v3.1",
			"longanhuan",
			"多语种/方言"
		],
		[
			"longanlingxin_v3.1",
			"longanlingxin",
			"多语种/方言"
		],
		[
			"longanfengyue_v3.1",
			"longanfengyue",
			"多语种/方言"
		],
		[
			"xunanchuan_v3.1",
			"xunanchuan",
			"多语种/方言"
		],
		[
			"libai_v3.1",
			"libai",
			"特色"
		],
		[
			"longhuohuo_v3.1",
			"longhuohuo",
			"特色"
		],
		[
			"longpaopao_v3.1",
			"longpaopao",
			"特色"
		],
		[
			"longsanshu_v3.1",
			"longsanshu",
			"特色"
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
	function base64ToBytes(base64) {
		const binary = atob(base64 || "");
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
		return bytes;
	}
	function normalizeQwenConfig(raw) {
		const value = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
		const read = (key) => typeof value[key] === "string" ? value[key].trim() : "";
		const baseUrl = (read("baseUrl") || "https://dashscope.aliyuncs.com").replace(/\/+$/, "");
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
			model: TONGYI_MODELS.includes(value.model) ? value.model : TONGYI_MODEL,
			voiceId: read("voiceId"),
			customVoiceId: read("customVoiceId"),
			customVoiceName: read("customVoiceName")
		};
	}
	function buildQwenRequest(config, options) {
		const text = String(options.text || "").trim();
		const voiceId = String(options.voiceId || "").trim();
		if (!config.apiKey) throw new Error("请先在设置里填写百炼 API Key");
		if (!text) throw new Error("请输入要朗读的文字");
		if (!voiceId) throw new Error("请选择音色");
		if (text.length > MAX_TEXT$1) throw new Error(`文字超过 ${MAX_TEXT$1} 字，请分段朗读`);
		const input = {
			text,
			voice: voiceId,
			format: "mp3"
		};
		const speed = bounded(options.speed, 1, .5, 2);
		const volume = bounded(options.volume, 1, .5, 2);
		const pitch = bounded(options.pitch, 1, .5, 2);
		if (speed !== 1) input.rate = speed;
		if (volume !== 1) input.volume = Math.round(volume * 50);
		if (pitch !== 1) input.pitch = pitch;
		const body = {
			model: config.model || "qwen-audio-3.1-tts-flash",
			input
		};
		return {
			url: `${config.baseUrl}/api/v1/services/audio/tts/SpeechSynthesizer`,
			headers: {
				Authorization: `Bearer ${config.apiKey}`,
				"Content-Type": "application/json"
			},
			body,
			bodyBase64: encodeBase64Utf8(JSON.stringify(body)),
			text,
			voiceId,
			speed,
			volume,
			pitch
		};
	}
	function parseQwenResponse(text) {
		let data;
		try {
			data = JSON.parse(String(text || ""));
		} catch {
			throw new Error("百炼返回了无效的 JSON 数据");
		}
		if (data && typeof data === "object" && data.code) throw new Error(`语音合成失败（${data.code}）：${data.message || "请检查账号与参数"}`);
		const audioUrl = data?.output?.audio?.url;
		if (!audioUrl) throw new Error("百炼未返回音频地址（output.audio.url 缺失）");
		return {
			audioUrl,
			requestId: data?.request_id || ""
		};
	}
	function statusError(status) {
		if (status === 401 || status === 403) return /* @__PURE__ */ new Error("请检查百炼 API Key、模型开通状态与权限");
		if (status === 429) return /* @__PURE__ */ new Error("请求过于频繁或额度不足，请稍后重试");
		return /* @__PURE__ */ new Error(`百炼请求失败（HTTP ${status}）`);
	}
	var SYNTHESIZE_TIMEOUT_MS = 12e4;
	var AUDIO_TIMEOUT_MS = 12e4;
	async function synthesizeSpeech(config, options) {
		const request = buildQwenRequest(config, options);
		const response = await window.electronAPI.s3HttpRequest({
			method: "POST",
			url: request.url,
			headers: request.headers,
			bodyBase64: request.bodyBase64,
			timeoutMs: SYNTHESIZE_TIMEOUT_MS
		});
		if (!response || response.error) throw new Error(`连接百炼服务失败：${response?.error || "未知错误"}`);
		if (!response.ok) throw statusError(response.status);
		const { audioUrl } = parseQwenResponse(decodeBase64Utf8(response.bodyBase64 || ""));
		const audioResponse = await window.electronAPI.s3HttpRequest({
			method: "GET",
			url: audioUrl,
			timeoutMs: AUDIO_TIMEOUT_MS
		});
		if (!audioResponse || audioResponse.error) throw new Error(`下载合成音频失败：${audioResponse?.error || "未知错误"}`);
		if (!audioResponse.ok) throw new Error(`下载合成音频失败（HTTP ${audioResponse.status}）`);
		const audio = base64ToBytes(audioResponse.bodyBase64 || "");
		if (!audio.length) throw new Error("百炼返回了空音频");
		if (audio.length > MAX_AUDIO_BYTES) throw new Error("合成音频过大，请分段朗读");
		return {
			audio,
			mime: "audio/mpeg"
		};
	}
	var MAX_SAMPLE_BYTES = 0xa00000;
	var SAMPLE_TYPES = [
		"audio/wav",
		"audio/mpeg",
		"audio/mp3",
		"audio/mp4",
		"audio/x-m4a"
	];
	/** 参考音频 MIME：优先浏览器给的 type，缺失时按扩展名兜底 */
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
		if (!type) throw new Error("参考音频仅支持 WAV、MP3 或 M4A");
		if (!Number.isFinite(size) || size <= 0) throw new Error("参考音频为空");
		if (size > MAX_SAMPLE_BYTES) throw new Error("参考音频不能超过 10MB");
		return {
			type,
			size
		};
	}
	/** 百炼音色前缀：字母/数字，1~10 个字符 */
	function makeVoicePrefix() {
		return `moozi${Math.random().toString(36).slice(2, 6)}`;
	}
	function buildQwenCloneRequest(config, { url, prefix } = {}) {
		const audioUrl = String(url || "").trim();
		if (!/^https?:\/\//.test(audioUrl)) throw new Error("参考音频 URL 不合法");
		const idPrefix = String(prefix || "").trim();
		if (!/^[a-zA-Z0-9]{1,10}$/.test(idPrefix)) throw new Error("音色前缀仅限字母/数字且不超过 10 个字符");
		const body = {
			model: "voice-enrollment",
			input: {
				action: "create_voice",
				target_model: config.model || "qwen-audio-3.1-tts-flash",
				url: audioUrl,
				prefix: idPrefix
			}
		};
		return {
			url: `${config.baseUrl}/api/v1/services/audio/tts/customization`,
			headers: {
				Authorization: `Bearer ${config.apiKey}`,
				"Content-Type": "application/json"
			},
			body,
			bodyBase64: encodeBase64Utf8(JSON.stringify(body)),
			prefix: idPrefix
		};
	}
	function parseQwenCloneResponse(text) {
		let data;
		try {
			data = JSON.parse(String(text || ""));
		} catch {
			throw new Error("百炼返回了无效的 JSON 数据");
		}
		if (data && typeof data === "object" && data.code) throw new Error(`语音复刻失败（${data.code}）：${data.message || "请检查账号与参数"}`);
		const voiceId = data?.output?.voice_id;
		if (!voiceId) throw new Error("百炼未返回复刻音色 ID（output.voice_id 缺失）");
		return String(voiceId);
	}
	async function cloneVoiceFromUrl(config, { url, prefix }) {
		const request = buildQwenCloneRequest(config, {
			url,
			prefix
		});
		const response = await window.electronAPI.s3HttpRequest({
			method: "POST",
			url: request.url,
			headers: request.headers,
			bodyBase64: request.bodyBase64,
			timeoutMs: 12e4
		});
		if (!response || response.error) throw new Error(`提交声音复刻失败：${response?.error || "未知错误"}`);
		if (!response.ok) throw statusError(response.status);
		return parseQwenCloneResponse(decodeBase64Utf8(response.bodyBase64 || ""));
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
		toastEl.className = "tongyi-tts-toast";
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
		el.className = `tongyi-tts-toast is-${tone}`;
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
	var STORAGE_KEY = "moozi:tongyi-tts:config";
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
			return normalizeQwenConfig(raw || defaultConfig());
		} catch {
			return normalizeQwenConfig(defaultConfig());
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
		const config = ensureVoice(normalizeQwenConfig({
			...defaultConfig(),
			...raw
		}));
		if (!config.apiKey) throw new Error("请填写百炼 API Key");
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
		if (!state.config.apiKey) return fail("请先在设置里填写百炼 API Key");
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
				pitch: speech.pitch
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
		const config = ensureVoice(normalizeQwenConfig({
			...defaultConfig(),
			...rawConfig
		}));
		if (!config.apiKey) throw new Error("请先在设置里填写百炼 API Key");
		const speech = speechOptions();
		play(await synthesizeSpeech(config, {
			text: TEST_TEXT,
			voiceId: config.voiceId,
			speed: speech.speed,
			volume: speech.volume,
			pitch: speech.pitch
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
	/** 本地录音 → 先传到云存储拿公网 URL → 百炼 create_voice，成功后写进配置并选中 */
	async function cloneVoiceFromFile(file, { onProgress } = {}) {
		if (!state.config.apiKey) throw new Error("请先在设置里填写百炼 API Key");
		if (!file) throw new Error("请选择参考录音文件");
		if (typeof window.uploadPublicFile !== "function") throw new Error("当前宿主不支持公网文件上传，请升级应用后重试");
		const bytes = new Uint8Array(await file.arrayBuffer());
		validateVoiceSample({
			name: file.name,
			mime: file.type,
			size: bytes.length
		});
		onProgress?.("上传录音到云存储…");
		const uploaded = await window.uploadPublicFile({
			name: file.name,
			mime: file.type,
			bytes
		});
		if (!uploaded?.url) throw new Error("云存储没有返回公网链接");
		onProgress?.("提交复刻…");
		const voiceId = await cloneVoiceFromUrl(state.config, {
			url: uploaded.url,
			prefix: makeVoicePrefix()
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
			name: "我的声音",
			uploadedKey: uploaded.key
		};
	}
	function cleanup() {
		stopPlayback();
		destroyUi();
	}
	function useTongyiTtsStore() {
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
	// src/TongyiTtsSettings.vue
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
	var TongyiTtsSettings_default = /*#__PURE__*/ _plugin_vue_export_helper_default({
		__name: "TongyiTtsSettings",
		setup(__props) {
			const store = useTongyiTtsStore();
			const { state, voices } = store;
			const models = TONGYI_MODELS;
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
					cloneMessage.value = "已提交复刻并选中「我的声音」；音色部署可能还需一点时间";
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
				window.electronAPI?.openExternal?.(TONGYI_CONSOLE_URL);
			}
			Vue.onMounted(load);
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1, [
					Vue.createElementVNode("div", _hoisted_2, [Vue.createElementVNode("div", null, [_cache[9] || (_cache[9] = Vue.createElementVNode("p", { class: "tts-settings-title" }, "账号与连接", -1)), Vue.createElementVNode("p", _hoisted_3, [_cache[8] || (_cache[8] = Vue.createTextVNode(" 阿里云百炼 · Qwen TTS ", -1)), Vue.createVNode(InfoTip_default, null, {
						default: Vue.withCtx(() => [..._cache[7] || (_cache[7] = [
							Vue.createTextVNode(" 后台插件：在笔记里选中文字后按 Ctrl+K 输入「朗读」；也可朗读剪贴板文字、停止朗读。", -1),
							Vue.createElementVNode("br", null, null, -1),
							Vue.createTextVNode(" 需在阿里云百炼开通 Qwen 语音合成并创建 API Key；朗读文字会发送到百炼，费用计入你的账号。", -1),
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
							placeholder: "粘贴百炼 API Key",
							disabled: saving.value
						}, null, 8, _hoisted_5), [[Vue.vModelText, draft.apiKey]])]),
						Vue.createElementVNode("label", _hoisted_6, [_cache[11] || (_cache[11] = Vue.createElementVNode("span", null, "服务地址（可选）", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => draft.baseUrl = $event),
							type: "url",
							placeholder: "https://dashscope.aliyuncs.com",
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
							default: Vue.withCtx(() => [..._cache[13] || (_cache[13] = [Vue.createTextVNode(" 系统音色已内置在下方「音色」里。声音复刻/自定义音色在百炼控制台创建后，把音色 ID 填到这里；名称只用于本机下拉显示，可留空。 ", -1)])]),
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
								default: Vue.withCtx(() => [..._cache[17] || (_cache[17] = [Vue.createTextVNode(" 参考音频会先上传到你在「设置 → 云同步」配置的 S3 存储，生成 1 小时有效的公网链接，再由百炼拉取创建音色。支持 WAV/MP3/M4A、≤10MB；复刻可能计费。 ", -1)])]),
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
	}, [["__scopeId", "data-v-92d08945"]]);
	// src/main.js
	var ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 48 48\" style=\"display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden\"><image width=\"48\" height=\"48\" href=\"data:image/png;base64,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\"/></svg>";
	var store = useTongyiTtsStore();
	window.registerPluginModule({
		key: "tongyi-tts",
		label: "通义语音朗读",
		icon: ICON,
		location: "background",
		component: {
			name: "TongyiTtsStub",
			render: () => null
		},
		settingsComponent: TongyiTtsSettings_default
	});
	function readEditorSelection() {
		const detail = { text: "" };
		window.dispatchEvent(new CustomEvent("plugin-editor-selection-text", { detail }));
		return detail.text;
	}
	if (window.registerPluginCommand) {
		window.registerPluginCommand({
			key: "read-selection",
			label: "通义语音：朗读选中文字",
			keywords: "tongyi qwen bailian tts langdu yuyin xuandu 朗读 语音 选中",
			group: "通义语音朗读",
			run: () => {
				store.speak(readEditorSelection(), "selection");
			}
		});
		window.registerPluginCommand({
			key: "read-clipboard",
			label: "通义语音：朗读剪贴板文字",
			keywords: "tongyi qwen tts langdu jiantieban 朗读 剪贴板",
			group: "通义语音朗读",
			run: () => {
				store.speakClipboard();
			}
		});
		window.registerPluginCommand({
			key: "stop",
			label: "通义语音：停止朗读",
			keywords: "tongyi qwen tts tingzhi 停止 朗读",
			group: "通义语音朗读",
			run: () => store.stop()
		});
	}
	if (window.registerTtsProvider) window.registerTtsProvider({
		id: "tongyi-tts",
		label: "通义语音朗读",
		isConfigured: () => !!store.state.config.apiKey,
		speak: ({ text, anchor, options }) => store.speakForProvider(text, anchor, options),
		stop: () => store.stop()
	});
	if (window.registerPluginCleanup) window.registerPluginCleanup(() => store.cleanup());
	console.log("[TongyiTTS] 后台插件已注册（Ctrl+K 命令：朗读选中文字 / 朗读剪贴板 / 停止朗读）");
})();
