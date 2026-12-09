(function() {
	// src/settings.js
	var SETTINGS_KEY = "settings";
	var DEFAULT_SETTINGS = {
		autoHighlight: false,
		autoUnderline: false,
		autoBold: false,
		hoverReveal: true,
		fixedWidth: false,
		fixedWidthPx: 64,
		defaultHint: "none",
		hintPercent: 30
	};
	var HINT_MODES = [
		"none",
		"first",
		"percent"
	];
	function toBool(value, fallback) {
		return typeof value === "boolean" ? value : fallback;
	}
	function toRoundedNumber(value, fallback, min, max) {
		const n = Number(value);
		if (!Number.isFinite(n)) return fallback;
		return Math.min(max, Math.max(min, Math.round(n)));
	}
	function normalizeSettings(raw) {
		const src = raw && typeof raw === "object" ? raw : {};
		return {
			autoHighlight: toBool(src.autoHighlight, DEFAULT_SETTINGS.autoHighlight),
			autoUnderline: toBool(src.autoUnderline, DEFAULT_SETTINGS.autoUnderline),
			autoBold: toBool(src.autoBold, DEFAULT_SETTINGS.autoBold),
			hoverReveal: toBool(src.hoverReveal, DEFAULT_SETTINGS.hoverReveal),
			fixedWidth: toBool(src.fixedWidth, DEFAULT_SETTINGS.fixedWidth),
			fixedWidthPx: toRoundedNumber(src.fixedWidthPx, DEFAULT_SETTINGS.fixedWidthPx, 16, 400),
			defaultHint: HINT_MODES.includes(src.defaultHint) ? src.defaultHint : DEFAULT_SETTINGS.defaultHint,
			hintPercent: toRoundedNumber(src.hintPercent, DEFAULT_SETTINGS.hintPercent, 5, 100)
		};
	}
	/**
	* 按设置的「默认提示」从选区文字生成提示。
	* @param {string} text
	* @param {object} settings
	* @returns {string}
	*/
	function hintFromText(text, settings) {
		const value = typeof text === "string" ? text.trim() : "";
		if (!value) return "";
		const normalized = normalizeSettings(settings);
		if (normalized.defaultHint === "first") return Array.from(value)[0] || "";
		if (normalized.defaultHint === "percent") {
			const chars = Array.from(value);
			const count = Math.max(1, Math.floor(chars.length * normalized.hintPercent / 100));
			return chars.slice(0, Math.min(chars.length, count)).join("");
		}
		return "";
	}
	// src/store.js
	var state = Vue.reactive({
		settings: { ...DEFAULT_SETTINGS },
		showAll: false
	});
	var loadToken = 0;
	function persist() {
		try {
			const result = window.electronAPI?.saveModuleData?.(SETTINGS_KEY, { ...state.settings });
			if (result && typeof result.catch === "function") result.catch((error) => console.warn("[Cloze] 保存设置失败:", error));
		} catch (error) {
			console.warn("[Cloze] 保存设置失败:", error);
		}
	}
	function applyDocumentState() {
		if (typeof document === "undefined") return;
		const root = document.documentElement;
		root.toggleAttribute("data-cloze-auto-highlight", state.settings.autoHighlight);
		root.toggleAttribute("data-cloze-auto-underline", state.settings.autoUnderline);
		root.toggleAttribute("data-cloze-auto-bold", state.settings.autoBold);
		root.toggleAttribute("data-cloze-static-hover", state.settings.hoverReveal);
		root.toggleAttribute("data-cloze-fixed-width", state.settings.fixedWidth);
		root.toggleAttribute("data-cloze-show-all", state.showAll);
		root.style.setProperty("--cloze-fixed-width", `${state.settings.fixedWidthPx}px`);
	}
	async function loadSettings() {
		const token = ++loadToken;
		try {
			const result = window.electronAPI?.loadModuleData?.(SETTINGS_KEY);
			const res = result && typeof result.then === "function" ? await result : result;
			if (token !== loadToken) return;
			if (res?.success) state.settings = normalizeSettings(res.data);
		} catch (error) {
			console.warn("[Cloze] 读取设置失败:", error);
		}
		applyDocumentState();
	}
	function saveSettings(patch) {
		state.settings = normalizeSettings({
			...state.settings,
			...patch
		});
		applyDocumentState();
		persist();
	}
	function setShowAll(value) {
		state.showAll = !!value;
		applyDocumentState();
	}
	function toggleShowAll() {
		setShowAll(!state.showAll);
		return state.showAll;
	}
	function resetDocumentState() {
		if (typeof document === "undefined") return;
		const root = document.documentElement;
		for (const attr of [
			"data-cloze-auto-highlight",
			"data-cloze-auto-underline",
			"data-cloze-auto-bold",
			"data-cloze-static-hover",
			"data-cloze-fixed-width",
			"data-cloze-show-all"
		]) root.removeAttribute(attr);
		root.style.removeProperty("--cloze-fixed-width");
	}
	function useClozeStore() {
		return {
			state,
			loadSettings,
			saveSettings,
			setShowAll,
			toggleShowAll,
			resetDocumentState
		};
	}
	// src/ClozeSettings.vue
	var _hoisted_1$1 = { class: "cloze-settings" };
	var _hoisted_2$1 = { class: "cloze-settings-section" };
	var _hoisted_3$1 = { class: "cloze-check" };
	var _hoisted_4$1 = ["checked"];
	var _hoisted_5 = { class: "cloze-check" };
	var _hoisted_6 = ["checked"];
	var _hoisted_7 = { class: "cloze-check" };
	var _hoisted_8 = ["checked"];
	var _hoisted_9 = { class: "cloze-settings-section" };
	var _hoisted_10 = { class: "cloze-check" };
	var _hoisted_11 = ["checked"];
	var _hoisted_12 = { class: "cloze-check" };
	var _hoisted_13 = ["checked"];
	var _hoisted_14 = { class: "cloze-inline-field" };
	var _hoisted_15 = ["value", "disabled"];
	var _hoisted_16 = { class: "cloze-settings-section" };
	var _hoisted_17 = { class: "cloze-inline-field" };
	var _hoisted_18 = ["value"];
	var _hoisted_19 = {
		key: 0,
		class: "cloze-inline-field"
	};
	var _hoisted_20 = ["value"];
	var _sfc_main$1 = {
		__name: "ClozeSettings",
		setup(__props) {
			const store = useClozeStore();
			const settings = Vue.computed(() => store.state.settings);
			function set(key, value) {
				store.saveSettings({ [key]: value });
			}
			Vue.onMounted(() => {
				store.loadSettings();
			});
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1$1, [
					Vue.createElementVNode("section", _hoisted_2$1, [
						_cache[11] || (_cache[11] = Vue.createElementVNode("h4", null, "阅读态自动转换", -1)),
						Vue.createElementVNode("label", _hoisted_3$1, [Vue.createElementVNode("input", {
							type: "checkbox",
							checked: settings.value.autoHighlight,
							onChange: _cache[0] || (_cache[0] = ($event) => set("autoHighlight", $event.target.checked))
						}, null, 40, _hoisted_4$1), _cache[8] || (_cache[8] = Vue.createElementVNode("span", null, "高亮文字", -1))]),
						Vue.createElementVNode("label", _hoisted_5, [Vue.createElementVNode("input", {
							type: "checkbox",
							checked: settings.value.autoUnderline,
							onChange: _cache[1] || (_cache[1] = ($event) => set("autoUnderline", $event.target.checked))
						}, null, 40, _hoisted_6), _cache[9] || (_cache[9] = Vue.createElementVNode("span", null, "下划线文字", -1))]),
						Vue.createElementVNode("label", _hoisted_7, [Vue.createElementVNode("input", {
							type: "checkbox",
							checked: settings.value.autoBold,
							onChange: _cache[2] || (_cache[2] = ($event) => set("autoBold", $event.target.checked))
						}, null, 40, _hoisted_8), _cache[10] || (_cache[10] = Vue.createElementVNode("span", null, "加粗文字", -1))])
					]),
					Vue.createElementVNode("section", _hoisted_9, [
						_cache[16] || (_cache[16] = Vue.createElementVNode("h4", null, "显示", -1)),
						Vue.createElementVNode("label", _hoisted_10, [Vue.createElementVNode("input", {
							type: "checkbox",
							checked: settings.value.hoverReveal,
							onChange: _cache[3] || (_cache[3] = ($event) => set("hoverReveal", $event.target.checked))
						}, null, 40, _hoisted_11), _cache[12] || (_cache[12] = Vue.createElementVNode("span", null, "悬停时临时显示原文（静态预览）", -1))]),
						Vue.createElementVNode("label", _hoisted_12, [Vue.createElementVNode("input", {
							type: "checkbox",
							checked: settings.value.fixedWidth,
							onChange: _cache[4] || (_cache[4] = ($event) => set("fixedWidth", $event.target.checked))
						}, null, 40, _hoisted_13), _cache[13] || (_cache[13] = Vue.createElementVNode("span", null, "固定宽度：所有挖空显示成同一宽度，不暴露原文长度", -1))]),
						Vue.createElementVNode("label", _hoisted_14, [
							_cache[14] || (_cache[14] = Vue.createElementVNode("span", null, "挖空宽度", -1)),
							Vue.createElementVNode("input", {
								type: "number",
								min: "16",
								max: "400",
								step: "1",
								value: settings.value.fixedWidthPx,
								disabled: !settings.value.fixedWidth,
								onChange: _cache[5] || (_cache[5] = ($event) => set("fixedWidthPx", $event.target.value))
							}, null, 40, _hoisted_15),
							_cache[15] || (_cache[15] = Vue.createElementVNode("span", { class: "cloze-unit" }, "px", -1))
						])
					]),
					Vue.createElementVNode("section", _hoisted_16, [
						_cache[21] || (_cache[21] = Vue.createElementVNode("h4", null, "默认提示", -1)),
						Vue.createElementVNode("label", _hoisted_17, [_cache[18] || (_cache[18] = Vue.createElementVNode("span", null, "提示方式", -1)), Vue.createElementVNode("select", {
							value: settings.value.defaultHint,
							onChange: _cache[6] || (_cache[6] = ($event) => set("defaultHint", $event.target.value))
						}, [..._cache[17] || (_cache[17] = [
							Vue.createElementVNode("option", { value: "none" }, "不提示", -1),
							Vue.createElementVNode("option", { value: "first" }, "显示首字", -1),
							Vue.createElementVNode("option", { value: "percent" }, "按比例显示前几个字", -1)
						])], 40, _hoisted_18)]),
						settings.value.defaultHint === "percent" ? (Vue.openBlock(), Vue.createElementBlock("label", _hoisted_19, [
							_cache[19] || (_cache[19] = Vue.createElementVNode("span", null, "显示比例", -1)),
							Vue.createElementVNode("input", {
								type: "number",
								min: "5",
								max: "100",
								step: "5",
								value: settings.value.hintPercent,
								onChange: _cache[7] || (_cache[7] = ($event) => set("hintPercent", $event.target.value))
							}, null, 40, _hoisted_20),
							_cache[20] || (_cache[20] = Vue.createElementVNode("span", { class: "cloze-unit" }, "%", -1))
						])) : Vue.createCommentVNode("", true)
					])
				]);
			};
		}
	};
	// src/staticReveal.js
	var AUTO_TARGETS = {
		highlight: "mark.highlight",
		underline: "u",
		bold: "strong, b"
	};
	function autoKindOf(element) {
		if (!element || !element.closest(".rich-content")) return null;
		if (element.matches(AUTO_TARGETS.highlight)) return document.documentElement.hasAttribute("data-cloze-auto-highlight") ? "highlight" : null;
		if (element.matches(AUTO_TARGETS.underline)) return document.documentElement.hasAttribute("data-cloze-auto-underline") ? "underline" : null;
		if (element.matches(AUTO_TARGETS.bold)) return document.documentElement.hasAttribute("data-cloze-auto-bold") ? "bold" : null;
		return null;
	}
	/**
	* 静态预览（非 ProseMirror）里的点击显示：
	* - 点挖空：切换单条原文的显示
	* - 点被自动转换的高亮/下划线/加粗：临时恢复原样
	* 编辑器里的挖空由 BlankNode 的节点视图处理，这里不碰 .ProseMirror 内的 DOM。
	*/
	function installStaticReveal() {
		const onClick = (event) => {
			const target = event.target;
			if (!(target instanceof Element)) return;
			if (target.closest(".ProseMirror")) return;
			const blank = target.closest(".blank-content.blank-hidden");
			if (blank) {
				blank.classList.toggle("cloze-revealed");
				return;
			}
			const autoTarget = target.closest(".rich-content mark.highlight, .rich-content u, .rich-content strong, .rich-content b");
			if (autoTarget && autoKindOf(autoTarget)) autoTarget.classList.toggle("cloze-auto-revealed");
		};
		document.addEventListener("click", onClick);
		return () => document.removeEventListener("click", onClick);
	}
	// src/ClozeHintDialog.vue
	var _hoisted_1 = ["onKeydown"];
	var _hoisted_2 = {
		class: "cloze-dialog",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "cloze-dialog-title"
	};
	var _hoisted_3 = { class: "cloze-dialog-actions" };
	var _hoisted_4 = ["disabled"];
	var _sfc_main = {
		__name: "ClozeHintDialog",
		emits: ["confirm", "cancel"],
		setup(__props, { emit: __emit }) {
			const emit = __emit;
			const value = Vue.ref("");
			const inputRef = Vue.ref(null);
			function confirm() {
				const hint = value.value.trim();
				if (!hint) return;
				emit("confirm", hint);
			}
			function cancel() {
				emit("cancel");
			}
			Vue.onMounted(() => {
				Vue.nextTick(() => inputRef.value?.focus());
			});
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", {
					class: "cloze-dialog-overlay",
					onMousedown: Vue.withModifiers(cancel, ["self"]),
					onKeydown: Vue.withKeys(Vue.withModifiers(cancel, ["stop", "prevent"]), ["esc"])
				}, [Vue.createElementVNode("div", _hoisted_2, [
					_cache[1] || (_cache[1] = Vue.createElementVNode("h3", { id: "cloze-dialog-title" }, "创建带提示的挖空", -1)),
					_cache[2] || (_cache[2] = Vue.createElementVNode("p", { class: "cloze-dialog-desc" }, "提示文字会在挖空隐藏时显示，帮助回忆原文。", -1)),
					Vue.createElementVNode("form", { onSubmit: Vue.withModifiers(confirm, ["prevent"]) }, [Vue.withDirectives(Vue.createElementVNode("input", {
						ref_key: "inputRef",
						ref: inputRef,
						"onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => value.value = $event),
						class: "cloze-dialog-input",
						type: "text",
						maxlength: "40",
						placeholder: "例如：作者、首字、关键词"
					}, null, 512), [[Vue.vModelText, value.value]]), Vue.createElementVNode("div", _hoisted_3, [Vue.createElementVNode("button", {
						type: "button",
						class: "cloze-btn",
						onClick: cancel
					}, "取消"), Vue.createElementVNode("button", {
						type: "submit",
						class: "cloze-btn cloze-btn-primary",
						disabled: !value.value.trim()
					}, " 创建挖空 ", 8, _hoisted_4)])], 32)
				])], 40, _hoisted_1);
			};
		}
	};
	// src/hintDialog.js
	/** 打开「创建带提示的挖空」弹窗；确认返回提示文字，取消返回 null。 */
	function openHintDialog() {
		return new Promise((resolve) => {
			const host = document.createElement("div");
			document.body.appendChild(host);
			let settled = false;
			const finish = (value) => {
				if (settled) return;
				settled = true;
				app.unmount();
				host.remove();
				resolve(value);
			};
			const app = Vue.createApp({ render: () => Vue.h(_sfc_main, {
				onConfirm: (value) => finish(value),
				onCancel: () => finish(null)
			}) });
			app.mount(host);
		});
	}
	// src/main.js
	var ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" fill=\"currentColor\" viewBox=\"0 0 24 24\"><path d=\"M3 4h18v2H3V4zm0 5h4v2H3V9zm6 0h12v2H9V9zM3 14h18v2H3v-2zm0 5h4v2H3v-2zm6 0h12v2H9v-2z\"/></svg>";
	var store = useClozeStore();
	window.registerPluginModule({
		key: "cloze",
		label: "挖空",
		icon: ICON,
		location: "background",
		component: {
			name: "ClozeStub",
			render: () => null
		},
		settingsComponent: _sfc_main$1
	});
	var REASON_TEXT = {
		"no-editor": "没有可编辑的笔记",
		"empty-selection": "请先选中要挖空的文字",
		"cross-block": "一次只能挖空同一段文字",
		"unsupported-content": "选区里包含公式、提及等行内元素，暂不支持挖空",
		"unsupported": "当前编辑器不支持挖空",
		none: "选区里没有挖空"
	};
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
		toastEl.className = "cloze-toast";
		toastEl.textContent = message;
		document.body.appendChild(toastEl);
		requestAnimationFrame(() => toastEl?.classList.add("is-visible"));
		toastTimer = setTimeout(() => {
			toastEl?.classList.remove("is-visible");
			toastTimer = setTimeout(removeToast, 200);
		}, 1600);
	}
	function readSelectionText() {
		const detail = { text: "" };
		window.dispatchEvent(new CustomEvent("plugin-editor-selection-text", { detail }));
		return detail.text;
	}
	function createBlank(hint) {
		const detail = {
			hint: hint || "",
			revealed: false,
			created: false,
			count: 0,
			reason: ""
		};
		window.dispatchEvent(new CustomEvent("plugin-editor-create-blank", { detail }));
		if (detail.created) {
			notify(detail.count > 1 ? `已创建 ${detail.count} 个挖空` : "已创建挖空");
			return;
		}
		notify(REASON_TEXT[detail.reason] || REASON_TEXT["no-editor"]);
	}
	function removeBlanks(all) {
		const detail = {
			all: !!all,
			removed: 0,
			reason: ""
		};
		window.dispatchEvent(new CustomEvent("plugin-editor-remove-blank", { detail }));
		if (detail.removed > 0) {
			notify(all ? `已移除全部 ${detail.removed} 个挖空` : `已移除 ${detail.removed} 个挖空`);
			return;
		}
		notify(REASON_TEXT[detail.reason] || (all ? "当前笔记没有挖空" : REASON_TEXT.none));
	}
	function createWithDefaultHint() {
		createBlank(hintFromText(readSelectionText(), store.state.settings));
	}
	async function createWithCustomHint() {
		const hint = await openHintDialog();
		if (hint === null) return;
		createBlank(hint);
	}
	if (window.registerPluginCommand) {
		window.registerPluginCommand({
			key: "create",
			label: "挖空：把选中文字转为挖空",
			keywords: "cloze wakong blank wa kong 挖空 遮挡 隐藏 背诵 记忆",
			group: "挖空",
			run: createWithDefaultHint
		});
		window.registerPluginCommand({
			key: "create-hint",
			label: "挖空：创建带提示的挖空",
			keywords: "cloze wakong tishi hint 挖空 提示 首字",
			group: "挖空",
			run: () => {
				createWithCustomHint();
			}
		});
		window.registerPluginCommand({
			key: "remove",
			label: "挖空：移除选中文字的挖空",
			keywords: "cloze wakong yichu remove 挖空 取消 还原",
			group: "挖空",
			run: () => removeBlanks(false)
		});
		window.registerPluginCommand({
			key: "remove-all",
			label: "挖空：移除当前笔记的全部挖空",
			keywords: "cloze wakong yichu quanbu remove all 挖空 全部 还原",
			group: "挖空",
			run: () => removeBlanks(true)
		});
		window.registerPluginCommand({
			key: "toggle-all",
			label: "挖空：显示/隐藏全部挖空",
			keywords: "cloze wakong xianshi yincang toggle 挖空 全部 显示 隐藏",
			group: "挖空",
			run: () => {
				notify(store.toggleShowAll() ? "已显示全部挖空" : "已隐藏全部挖空");
			}
		});
	}
	var removeStaticReveal = installStaticReveal();
	function handleWorkspaceChanged() {
		store.loadSettings();
	}
	window.addEventListener("workspace-changed", handleWorkspaceChanged);
	store.loadSettings();
	if (window.registerPluginCleanup) window.registerPluginCleanup(() => {
		window.removeEventListener("workspace-changed", handleWorkspaceChanged);
		removeStaticReveal();
		removeToast();
		store.resetDocumentState();
	});
	console.log("[Cloze] 后台插件已注册（Ctrl+K 命令：创建/移除挖空、显示全部）");
})();
