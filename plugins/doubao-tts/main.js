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
	// src/voices.js
	var TTS_MODEL = "seed-tts-2.0";
	var TTS_VOICE_CLONE_MODEL = "seed-icl-2.0";
	var TTS_CONSOLE_URL = "https://console.volcengine.com/speech/new/";
	var TTS_VOICE_LIST_URL = "https://www.volcengine.com/docs/6561/1257544";
	var VOICES = [
		[
			"zh_female_vv_uranus_bigtts",
			"Vivi 2.0",
			"通用场景"
		],
		[
			"zh_female_xiaohe_uranus_bigtts",
			"小何 2.0",
			"通用场景"
		],
		[
			"zh_male_m191_uranus_bigtts",
			"云舟 2.0",
			"通用场景"
		],
		[
			"zh_male_taocheng_uranus_bigtts",
			"小天 2.0",
			"通用场景"
		],
		[
			"zh_male_liufei_uranus_bigtts",
			"刘飞 2.0",
			"通用场景"
		],
		[
			"zh_female_sophie_uranus_bigtts",
			"魅力苏菲 2.0",
			"通用场景"
		],
		[
			"zh_female_qingxinnvsheng_uranus_bigtts",
			"清新女声 2.0",
			"通用场景"
		],
		[
			"zh_female_cancan_uranus_bigtts",
			"知性灿灿 2.0",
			"角色扮演"
		],
		[
			"zh_female_tianmeixiaoyuan_uranus_bigtts",
			"甜美小源 2.0",
			"通用场景"
		],
		[
			"zh_female_tianmeitaozi_uranus_bigtts",
			"甜美桃子 2.0",
			"通用场景"
		],
		[
			"zh_female_shuangkuaisisi_uranus_bigtts",
			"爽快思思 2.0",
			"通用场景"
		],
		[
			"zh_female_linjianvhai_uranus_bigtts",
			"邻家女孩 2.0",
			"通用场景"
		],
		[
			"zh_male_shaonianzixin_uranus_bigtts",
			"少年梓辛 2.0",
			"通用场景"
		],
		[
			"zh_female_yingyujiaoxue_uranus_bigtts",
			"Tina老师 2.0",
			"教育场景"
		],
		[
			"zh_female_kefunvsheng_uranus_bigtts",
			"暖阳女声 2.0",
			"客服场景"
		],
		[
			"zh_female_xiaoxue_uranus_bigtts",
			"儿童绘本 2.0",
			"有声阅读"
		],
		[
			"zh_male_ruyayichen_uranus_bigtts",
			"儒雅逸辰 2.0",
			"视频配音"
		],
		[
			"zh_male_wennuanahu_uranus_bigtts",
			"温暖阿虎 2.0",
			"通用场景"
		],
		[
			"zh_male_shenyeboke_uranus_bigtts",
			"深夜播客 2.0",
			"通用场景"
		],
		[
			"zh_male_baqiqingshu_uranus_bigtts",
			"霸气青叔 2.0",
			"有声阅读"
		],
		[
			"zh_male_xuanyijieshuo_uranus_bigtts",
			"悬疑解说 2.0",
			"有声阅读"
		],
		[
			"zh_female_shaoergushi_uranus_bigtts",
			"少儿故事 2.0",
			"有声阅读"
		],
		[
			"en_male_tim_uranus_bigtts",
			"Tim",
			"美式英语"
		],
		[
			"en_female_dacey_uranus_bigtts",
			"Dacey",
			"美式英语"
		],
		[
			"en_female_stokie_uranus_bigtts",
			"Stokie",
			"美式英语"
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
			description: "自定义 Seed TTS 2.0 音色"
		});
		return list;
	}
	// src/api.js
	var MAX_AUDIO_BYTES = 67108864;
	var MAX_EVENT_CHARS = 8388608;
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
	function bounded(value, fallback, min, max) {
		if (value === void 0 || value === null || value === "") return fallback;
		const n = Number(value);
		if (!Number.isFinite(n)) return fallback;
		return Math.min(max, Math.max(min, n));
	}
	function normalizeTtsConfig(raw) {
		const value = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
		const read = (key) => typeof value[key] === "string" ? value[key].trim() : "";
		const baseUrl = (read("baseUrl") || "https://openspeech.bytedance.com").replace(/\/+$/, "");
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
			contextText: read("contextText"),
			customVoiceId: read("customVoiceId"),
			customVoiceName: read("customVoiceName"),
			voiceId: read("voiceId")
		};
	}
	/** 音调倍率（0.5~2，1 = 原调）→ 半音（-12~12）：豆包 post_process.pitch 以半音计 */
	function pitchMultiplierToSemitones(multiplier) {
		return Math.round(12 * Math.log2(bounded(multiplier, 1, .5, 2)));
	}
	/** 复刻音色统一以 S_ 开头（火山引擎约定），据此切换计费/服务资源 */
	function resolveResourceId(voiceId) {
		return /^S_/.test(String(voiceId || "").trim()) ? TTS_VOICE_CLONE_MODEL : TTS_MODEL;
	}
	function buildTtsRequest(config, options) {
		const text = String(options.text || "").trim();
		const voiceId = String(options.voiceId || "").trim();
		if (!config.apiKey) throw new Error("请先在设置中填写豆包语音 API Key");
		if (!text) throw new Error("请输入要朗读的文字");
		if (!voiceId) throw new Error("请选择音色");
		if (text.length > 5e3) throw new Error("文字超过 5000 字，请分段生成");
		const speed = bounded(options.speed, 1, .5, 2);
		const volume = bounded(options.volume, 1, .5, 2);
		const pitch = Math.round(bounded(options.pitch, 0, -12, 12));
		const additions = {
			...config.contextText ? { context_texts: [config.contextText] } : {},
			...pitch ? { post_process: { pitch } } : {}
		};
		const body = { req_params: {
			text,
			speaker: voiceId,
			audio_params: {
				format: "mp3",
				sample_rate: 24e3,
				speech_rate: Math.round((speed - 1) * 100),
				loudness_rate: Math.round((volume - 1) * 100)
			},
			...Object.keys(additions).length ? { additions: JSON.stringify(additions) } : {}
		} };
		const requestId = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `tts-${Date.now()}-${Math.random().toString(36).slice(2)}`;
		return {
			url: `${config.baseUrl}/api/v3/tts/unidirectional`,
			headers: {
				"Content-Type": "application/json",
				"X-Api-Key": config.apiKey,
				"X-Api-Resource-Id": resolveResourceId(voiceId),
				"X-Api-Request-Id": requestId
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
	function serviceError(code) {
		return /* @__PURE__ */ new Error(`豆包语音合成失败（${code}），${code === 40402003 ? "文本超过服务限制，请缩短后重试" : code === 45e6 ? "请检查音色、资源开通状态、额度与并发限制" : code === 55e6 ? "服务暂时不可用，请稍后重试" : "请在豆包语音控制台核对账号、额度和请求参数"}`);
	}
	/** 把 unidirectional 接口返回的逐行 JSON 拼成 MP3 字节 */
	function parseTtsResponse(text) {
		const chunks = [];
		let audioBytes = 0;
		let finished = false;
		let lastCode = null;
		for (const line of String(text || "").split(/\r?\n/)) {
			if (!line.trim()) continue;
			if (line.length > MAX_EVENT_CHARS) throw new Error("豆包语音响应数据过大");
			let event;
			try {
				event = JSON.parse(line);
			} catch {
				throw new Error("豆包语音返回了无效的 JSON 数据");
			}
			if (!event || typeof event.code !== "number") throw new Error("豆包语音响应缺少有效状态码");
			lastCode = event.code;
			if (event.code !== 0 && event.code !== 2e7) throw serviceError(event.code);
			if (event.data !== null && event.data !== void 0 && event.data !== "") {
				if (typeof event.data !== "string") throw new Error("豆包语音返回了无效的音频数据");
				let binary;
				try {
					binary = atob(event.data);
				} catch {
					throw new Error("豆包语音返回了无效的音频编码");
				}
				audioBytes += binary.length;
				if (audioBytes > MAX_AUDIO_BYTES) throw new Error("合成音频过大，请分段生成");
				chunks.push(Uint8Array.from(binary, (character) => character.charCodeAt(0)));
			}
			if (event.code === 2e7) finished = true;
		}
		if (!finished) throw new Error(lastCode === null ? "豆包语音没有返回数据" : `豆包语音合成未正常结束（状态码 ${lastCode}），请重试`);
		if (!audioBytes) throw new Error("豆包语音未返回音频，请检查文本与音色");
		const audio = new Uint8Array(audioBytes);
		let offset = 0;
		for (const chunk of chunks) {
			audio.set(chunk, offset);
			offset += chunk.length;
		}
		return audio;
	}
	function statusError(status, bodyText = "") {
		const detail = String(bodyText || "").replace(/\s+/g, " ").trim().slice(0, 200);
		const suffix = detail ? `；服务返回：${detail}` : "";
		if (status === 401) return /* @__PURE__ */ new Error(`豆包语音请求失败（HTTP 401）：API Key 无效或未授权${suffix}`);
		if (status === 403) return /* @__PURE__ */ new Error(`豆包语音请求失败（HTTP 403）：账号没有该服务或音色权限（未开通语音合成 2.0 / 音色未授权）${suffix}`);
		if (status === 429) return /* @__PURE__ */ new Error(`豆包语音请求失败（HTTP 429）：请求过于频繁或额度不足${suffix}`);
		return /* @__PURE__ */ new Error(`豆包语音请求失败（HTTP ${status}）${suffix}`);
	}
	async function synthesizeSpeech(config, options) {
		const request = buildTtsRequest(config, options);
		const response = await window.electronAPI.s3HttpRequest({
			method: "POST",
			url: request.url,
			headers: request.headers,
			bodyBase64: request.bodyBase64,
			timeoutMs: 12e4
		});
		if (!response || response.error) throw new Error(`连接豆包语音服务失败：${response?.error || "未知错误"}`);
		if (!response.ok) {
			const body = decodeBase64Utf8(response.bodyBase64 || "");
			throw statusError(response.status, body);
		}
		return {
			audio: parseTtsResponse(decodeBase64Utf8(response.bodyBase64 || "")),
			mime: "audio/mpeg"
		};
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
		toastEl.className = "doubao-tts-toast";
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
		el.className = `doubao-tts-toast is-${tone}`;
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
	var STORAGE_KEY = "moozi:doubao-tts:config";
	var MAX_TEXT = 5e3;
	var audio = null;
	var objectUrl = null;
	var playbackResolve = null;
	function defaultConfig() {
		return {
			apiKey: "",
			baseUrl: "",
			contextText: "",
			customVoiceId: "",
			customVoiceName: "",
			voiceId: ""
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
			return normalizeTtsConfig(raw || defaultConfig());
		} catch {
			return normalizeTtsConfig(defaultConfig());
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
		const config = ensureVoice(normalizeTtsConfig({
			...defaultConfig(),
			...raw
		}));
		if (!config.apiKey) throw new Error("请填写豆包语音 API Key");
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
		if (!state.config.apiKey) return fail("请先在设置里填写豆包语音 API Key");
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
		const config = ensureVoice(normalizeTtsConfig({
			...defaultConfig(),
			...rawConfig
		}));
		if (!config.apiKey) throw new Error("请先在设置里填写豆包语音 API Key");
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
	function cleanup() {
		stopPlayback();
		destroyUi();
	}
	function useDoubaoTtsStore() {
		return {
			state,
			voices,
			ensureVoice,
			saveConfig,
			speak,
			speakForProvider,
			testVoice,
			speakClipboard,
			stop: stopPlayback,
			cleanup
		};
	}
	// src/DoubaoTtsSettings.vue
	var _hoisted_1 = { class: "tts-settings" };
	var _hoisted_2 = { class: "tts-settings-head" };
	var _hoisted_3 = { class: "tts-settings-sub" };
	var _hoisted_4 = { class: "tts-field" };
	var _hoisted_5 = ["disabled"];
	var _hoisted_6 = { class: "tts-field" };
	var _hoisted_7 = ["disabled"];
	var _hoisted_8 = { class: "tts-field" };
	var _hoisted_9 = ["disabled"];
	var _hoisted_10 = { class: "tts-two" };
	var _hoisted_11 = { class: "tts-field" };
	var _hoisted_12 = ["disabled"];
	var _hoisted_13 = { class: "tts-field" };
	var _hoisted_14 = ["disabled"];
	var _hoisted_15 = { class: "tts-controls" };
	var _hoisted_16 = { class: "tts-field" };
	var _hoisted_17 = ["disabled"];
	var _hoisted_18 = ["value"];
	var _hoisted_19 = { class: "tts-actions" };
	var _hoisted_20 = ["disabled"];
	var _hoisted_21 = ["disabled"];
	var DoubaoTtsSettings_default = /*#__PURE__*/ _plugin_vue_export_helper_default({
		__name: "DoubaoTtsSettings",
		setup(__props) {
			const store = useDoubaoTtsStore();
			const { state, voices } = store;
			const saving = Vue.ref(false);
			const testing = Vue.ref(false);
			const message = Vue.ref("");
			const tone = Vue.ref("info");
			const draft = Vue.reactive({
				apiKey: "",
				baseUrl: "",
				contextText: "",
				customVoiceId: "",
				customVoiceName: "",
				voiceId: ""
			});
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
				window.electronAPI?.openExternal?.(TTS_CONSOLE_URL);
			}
			function openVoiceList() {
				window.electronAPI?.openExternal?.(TTS_VOICE_LIST_URL);
			}
			Vue.onMounted(load);
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1, [
					Vue.createElementVNode("div", _hoisted_2, [Vue.createElementVNode("div", null, [_cache[9] || (_cache[9] = Vue.createElementVNode("p", { class: "tts-settings-title" }, "账号与连接", -1)), Vue.createElementVNode("p", _hoisted_3, [_cache[8] || (_cache[8] = Vue.createTextVNode(" 豆包语音合成 2.0 · Seed TTS ", -1)), Vue.createVNode(InfoTip_default, null, {
						default: Vue.withCtx(() => [..._cache[7] || (_cache[7] = [
							Vue.createTextVNode(" 后台插件：在笔记里选中文字后按 Ctrl+K 输入「朗读」；也可朗读剪贴板文字、停止朗读。", -1),
							Vue.createElementVNode("br", null, null, -1),
							Vue.createTextVNode(" 需在火山引擎控制台开通「语音合成 2.0 字符版」并创建 API Key；朗读文字会发送到豆包语音服务，费用计入你的账号。", -1),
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
							placeholder: "粘贴豆包语音 API Key",
							disabled: saving.value
						}, null, 8, _hoisted_5), [[Vue.vModelText, draft.apiKey]])]),
						Vue.createElementVNode("label", _hoisted_6, [_cache[11] || (_cache[11] = Vue.createElementVNode("span", null, "服务地址（可选）", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => draft.baseUrl = $event),
							type: "url",
							placeholder: "https://openspeech.bytedance.com",
							disabled: saving.value
						}, null, 8, _hoisted_7), [[Vue.vModelText, draft.baseUrl]])]),
						Vue.createElementVNode("label", _hoisted_8, [_cache[12] || (_cache[12] = Vue.createElementVNode("span", null, "语音指令（可选）", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => draft.contextText = $event),
							type: "text",
							placeholder: "请用温暖、自然的语气朗读",
							disabled: saving.value
						}, null, 8, _hoisted_9), [[Vue.vModelText, draft.contextText]])]),
						Vue.createElementVNode("div", _hoisted_10, [Vue.createElementVNode("label", _hoisted_11, [Vue.createElementVNode("span", null, [_cache[15] || (_cache[15] = Vue.createTextVNode(" 补充音色 ID（可选） ", -1)), Vue.createVNode(InfoTip_default, null, {
							default: Vue.withCtx(() => [
								_cache[13] || (_cache[13] = Vue.createTextVNode(" 仅新增或复刻音色时需要填写。官方音色在 ", -1)),
								Vue.createElementVNode("button", {
									type: "button",
									class: "info-tip-link",
									onMousedown: _cache[3] || (_cache[3] = Vue.withModifiers(() => {}, ["stop", "prevent"])),
									onClick: Vue.withModifiers(openVoiceList, ["stop", "prevent"])
								}, " 音色列表 ", 32),
								_cache[14] || (_cache[14] = Vue.createTextVNode(" 的 voice_type 列（如 zh_female_vv_uranus_bigtts）；声音复刻填控制台返回的音色 ID。复刻音色（S_ 开头）会自动使用 seed-icl-2.0 资源，预置音色用 seed-tts-2.0。 名称只用于本机显示，可留空。 ", -1))
							]),
							_: 1
						})]), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => draft.customVoiceId = $event),
							type: "text",
							placeholder: "例如 zh_female_xxx_bigtts 或 S_xxx",
							disabled: saving.value
						}, null, 8, _hoisted_12), [[Vue.vModelText, draft.customVoiceId]])]), Vue.createElementVNode("label", _hoisted_13, [_cache[16] || (_cache[16] = Vue.createElementVNode("span", null, "补充音色名称（可选）", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[5] || (_cache[5] = ($event) => draft.customVoiceName = $event),
							type: "text",
							placeholder: "留空使用音色 ID",
							disabled: saving.value
						}, null, 8, _hoisted_14), [[Vue.vModelText, draft.customVoiceName]])])]),
						Vue.createElementVNode("div", _hoisted_15, [Vue.createElementVNode("label", _hoisted_16, [_cache[17] || (_cache[17] = Vue.createElementVNode("span", null, "音色", -1)), Vue.withDirectives(Vue.createElementVNode("select", {
							"onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => draft.voiceId = $event),
							disabled: saving.value
						}, [(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(voices), (voice) => {
							return Vue.openBlock(), Vue.createElementBlock("option", {
								key: voice.id,
								value: voice.id
							}, Vue.toDisplayString(voice.name) + " · " + Vue.toDisplayString(voice.description), 9, _hoisted_18);
						}), 128))], 8, _hoisted_17), [[Vue.vModelSelect, draft.voiceId]])])]),
						Vue.createElementVNode("div", _hoisted_19, [Vue.createElementVNode("button", {
							type: "button",
							class: "tts-btn",
							disabled: testing.value || saving.value || !draft.apiKey.trim(),
							onClick: testConnection
						}, Vue.toDisplayString(testing.value ? "测试中…" : "连通测试"), 9, _hoisted_20), Vue.createElementVNode("button", {
							type: "submit",
							class: "tts-btn tts-btn-primary",
							disabled: saving.value || !draft.apiKey.trim()
						}, Vue.toDisplayString(saving.value ? "保存中…" : "保存设置"), 9, _hoisted_21)])
					], 32),
					message.value ? (Vue.openBlock(), Vue.createElementBlock("p", {
						key: 0,
						class: Vue.normalizeClass(["tts-message", "is-" + tone.value])
					}, Vue.toDisplayString(message.value), 3)) : Vue.createCommentVNode("", true)
				]);
			};
		}
	}, [["__scopeId", "data-v-fab3b6e9"]]);
	// src/main.js
	var ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 48 48\" style=\"display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden\"><image width=\"48\" height=\"48\" href=\"data:image/png;base64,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\"/></svg>";
	var store = useDoubaoTtsStore();
	window.registerPluginModule({
		key: "doubao-tts",
		label: "豆包语音朗读",
		icon: ICON,
		location: "background",
		component: {
			name: "DoubaoTtsStub",
			render: () => null
		},
		settingsComponent: DoubaoTtsSettings_default
	});
	function readEditorSelection() {
		const detail = { text: "" };
		window.dispatchEvent(new CustomEvent("plugin-editor-selection-text", { detail }));
		return detail.text;
	}
	if (window.registerPluginCommand) {
		window.registerPluginCommand({
			key: "read-selection",
			label: "豆包语音：朗读选中文字",
			keywords: "doubao tts langdu yuyin xuandu 朗读 语音 选中",
			group: "豆包语音朗读",
			run: () => {
				store.speak(readEditorSelection(), "selection");
			}
		});
		window.registerPluginCommand({
			key: "read-clipboard",
			label: "豆包语音：朗读剪贴板文字",
			keywords: "doubao tts langdu jiantieban 朗读 剪贴板",
			group: "豆包语音朗读",
			run: () => {
				store.speakClipboard();
			}
		});
		window.registerPluginCommand({
			key: "stop",
			label: "豆包语音：停止朗读",
			keywords: "doubao tts tingzhi 停止 朗读",
			group: "豆包语音朗读",
			run: () => store.stop()
		});
	}
	if (window.registerPluginCleanup) window.registerPluginCleanup(() => store.cleanup());
	if (window.registerTtsProvider) window.registerTtsProvider({
		id: "doubao-tts",
		label: "豆包语音朗读",
		isConfigured: () => !!store.state.config.apiKey,
		speak: ({ text, anchor, options }) => store.speakForProvider(text, anchor, options),
		stop: () => store.stop()
	});
	console.log("[DoubaoTTS] 后台插件已注册（Ctrl+K 命令：朗读选中文字 / 朗读剪贴板 / 停止朗读）");
})();
