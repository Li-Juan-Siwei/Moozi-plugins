(function(vue) {
	//#region src/core.js
	var PLUGIN_ID = "formula-ocr";
	var PLUGIN_NAME = "公式识别";
	var SKIP_SESSION_KEY = "moozi:formula-ocr:auto-download-skipped";
	/**
	* 界面把两个模型包当成一份「公式模型」：识别包 mfr + 整页检测包 mfd 都就绪才算完整。
	* 后端仍按包下载，前端只呈现一个下载入口。
	*/
	function modelPackReady(status, packId) {
		if (!status) return false;
		const packs = status.packs || {};
		if (packs[packId]) return !!packs[packId].ready;
		if (packId === "mfr") return !!status.ready;
		if (packId === "mfd") return !!status.mfdReady;
		return false;
	}
	function isFullModelReady(status) {
		return modelPackReady(status, "mfr") && modelPackReady(status, "mfd");
	}
	/**
	* 按顺序下载缺失的模型包（识别 → 检测）。识别包失败就停下，不继续下检测包。
	* @param {{ formulaOcrDownload: Function }} api
	* @param {object} status formulaOcrStatus() 的返回值
	*/
	async function downloadAllModels(api, status) {
		const mfrReady = modelPackReady(status, "mfr");
		const mfdReady = modelPackReady(status, "mfd");
		if (!mfrReady) {
			const result = await api.formulaOcrDownload?.("mfr");
			if (!result?.success) return result || {
				success: false,
				error: "下载失败"
			};
		}
		if (!mfdReady) return await api.formulaOcrDownload?.("mfd");
		return { success: true };
	}
	function isImageFile(file) {
		return !!file && typeof file.type === "string" && /^image\//.test(file.type);
	}
	/** 从 paste 事件的 clipboardData 里取第一张图片 */
	function imageFromClipboardData(data) {
		if (!data) return null;
		const items = Array.from(data.items || []);
		for (const item of items) if (item.kind === "file" && /^image\//.test(item.type || "")) {
			const file = item.getAsFile();
			if (file) return file;
		}
		return Array.from(data.files || []).find(isImageFile) || null;
	}
	/** 从拖拽事件的 dataTransfer 里取第一张图片 */
	function imageFromDataTransfer(dataTransfer) {
		if (!dataTransfer) return null;
		return Array.from(dataTransfer.files || []).find(isImageFile) || null;
	}
	function fileToDataUrl(file) {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(String(reader.result || ""));
			reader.onerror = () => reject(reader.error || /* @__PURE__ */ new Error("读取图片失败"));
			reader.readAsDataURL(file);
		});
	}
	/**
	* 模型有时会把结果包在代码块或 $$...$$ 里；插入公式节点前剥掉这些外壳。
	* 公式内部的 $ 不动，只处理首尾成对的情况。
	*/
	function normalizeLatex(text) {
		let out = String(text ?? "").trim();
		const fence = out.match(/^```[a-zA-Z]*\s*\n?([\s\S]*?)\n?```$/);
		if (fence) out = fence[1].trim();
		if (out.startsWith("$$") && out.endsWith("$$") && out.length > 4) out = out.slice(2, -2).trim();
		else if (out.startsWith("$") && out.endsWith("$") && out.length > 2) out = out.slice(1, -1).trim();
		return out;
	}
	/** 结果列表 → 宿主 plugin-editor-insert-math 的 items（过滤空内容） */
	function buildInsertItems(results, display = true) {
		return (results || []).map((item) => normalizeLatex(item?.edited ?? item?.latex ?? "")).filter(Boolean).map((latex) => ({
			latex,
			display
		}));
	}
	//#endregion
	//#region src/FormulaPopup.vue
	var _hoisted_1$2 = {
		class: "formula-ocr-dialog",
		role: "dialog",
		"aria-label": "公式识别"
	};
	var _hoisted_2$2 = { class: "formula-ocr-header" };
	var _hoisted_3$2 = { class: "formula-ocr-title" };
	var _hoisted_4$2 = { class: "formula-ocr-mode-badge" };
	var _hoisted_5$2 = { class: "formula-ocr-body" };
	var _hoisted_6$1 = {
		key: 0,
		class: "formula-ocr-model"
	};
	var _hoisted_7$1 = {
		key: 0,
		class: "formula-ocr-progress"
	};
	var _hoisted_8$1 = { class: "formula-ocr-progress-bar" };
	var _hoisted_9$1 = { class: "formula-ocr-progress-text" };
	var _hoisted_10 = { key: 0 };
	var _hoisted_11 = { class: "formula-ocr-model-actions" };
	var _hoisted_12 = ["disabled"];
	var _hoisted_13 = {
		key: 1,
		class: "formula-ocr-error"
	};
	var _hoisted_14 = { class: "formula-ocr-mode-row" };
	var _hoisted_15 = { class: "formula-ocr-mode-hint" };
	var _hoisted_16 = {
		key: 1,
		class: "formula-ocr-image-box"
	};
	var _hoisted_17 = ["src"];
	var _hoisted_18 = { class: "formula-ocr-actions" };
	var _hoisted_19 = ["disabled"];
	var _hoisted_20 = {
		key: 2,
		class: "formula-ocr-error"
	};
	var _hoisted_21 = {
		key: 3,
		class: "formula-ocr-notice"
	};
	var _hoisted_22 = {
		key: 4,
		class: "formula-ocr-results"
	};
	var _hoisted_23 = { class: "formula-ocr-results-head" };
	var _hoisted_24 = ["onUpdate:modelValue"];
	var _hoisted_25 = { class: "formula-ocr-result-actions" };
	var _hoisted_26 = ["onClick"];
	var _hoisted_27 = ["onClick"];
	var _hoisted_28 = ["onClick"];
	var _sfc_main$2 = {
		__name: "FormulaPopup",
		props: {
			initialMode: {
				type: String,
				default: "formula"
			},
			onClose: {
				type: Function,
				default: null
			}
		},
		setup(__props) {
			const props = __props;
			const api = () => window.electronAPI || {};
			const mode = (0, vue.ref)(props.initialMode === "page" ? "page" : "formula");
			const image = (0, vue.ref)("");
			const dragOver = (0, vue.ref)(false);
			const fileInput = (0, vue.ref)(null);
			const status = (0, vue.ref)(null);
			const progress = (0, vue.ref)(null);
			const recognizing = (0, vue.ref)(false);
			const progressText = (0, vue.ref)("");
			const results = (0, vue.ref)([]);
			const error = (0, vue.ref)("");
			const notice = (0, vue.ref)("");
			let unsubscribeProgress = null;
			let noticeTimer = null;
			const modelReady = (0, vue.computed)(() => isFullModelReady(status.value));
			const downloading = (0, vue.computed)(() => !error.value && (!!status.value?.downloading || progress.value?.phase === "download"));
			const percent = (0, vue.computed)(() => progress.value?.overallPercent ?? status.value?.percent ?? 0);
			const file = (0, vue.computed)(() => progress.value?.file || "");
			function showNotice(text) {
				notice.value = text;
				clearTimeout(noticeTimer);
				noticeTimer = setTimeout(() => {
					notice.value = "";
				}, 2600);
			}
			function close() {
				props.onClose?.();
			}
			async function refreshStatus() {
				try {
					status.value = await api().formulaOcrStatus?.();
					if (status.value?.downloading && status.value.activePack) api().formulaOcrDownload?.(status.value.activePack).catch(() => {});
				} catch (e) {
					error.value = e?.message || String(e);
				}
			}
			async function startDownload() {
				error.value = "";
				try {
					const result = await downloadAllModels(api(), status.value);
					if (result && !result.success && !result.cancelled) {
						error.value = result.error || "下载失败";
						progress.value = null;
					}
				} catch (e) {
					error.value = e?.message || String(e);
				}
				await refreshStatus();
			}
			async function cancelDownload() {
				try {
					await api().formulaOcrCancel?.();
				} catch {}
				progress.value = null;
				await refreshStatus();
			}
			function pickFile() {
				fileInput.value?.click();
			}
			async function useFile(file) {
				if (!file) return;
				try {
					image.value = await fileToDataUrl(file);
					results.value = [];
					error.value = "";
				} catch (e) {
					error.value = e?.message || "读取图片失败";
				}
			}
			function onFileInput(event) {
				const file = event.target.files?.[0];
				event.target.value = "";
				useFile(file);
			}
			function onDrop(event) {
				dragOver.value = false;
				const file = imageFromDataTransfer(event.dataTransfer);
				if (file) useFile(file);
			}
			async function recognize() {
				if (!image.value || recognizing.value) return;
				recognizing.value = true;
				error.value = "";
				notice.value = "";
				results.value = [];
				progressText.value = "";
				try {
					const result = await api().formulaOcrRecognize?.({
						image: image.value,
						mode: mode.value,
						maxNewTokens: 512
					});
					if (!result?.success) {
						error.value = result?.error || "识别失败";
						if (result?.code === "model-missing" || result?.code === "mfd-missing") await refreshStatus();
						return;
					}
					results.value = (result.formulas || []).map((item) => ({
						latex: item.latex,
						edited: item.latex,
						box: item.box
					}));
					if (results.value.length === 0) error.value = "未识别到公式";
					else if (mode.value === "page" && result.fallback) showNotice("没有检测到多个公式，已按单张公式识别");
					else if (mode.value === "page" && result.inlineSkipped > 0) showNotice(`已识别 ${results.value.length} 个独立公式，忽略 ${result.inlineSkipped} 个行内公式片段`);
				} catch (e) {
					error.value = e?.message || String(e);
				} finally {
					recognizing.value = false;
					progressText.value = "";
				}
			}
			async function copyText(text) {
				const value = String(text ?? "").trim();
				if (!value) return false;
				try {
					await navigator.clipboard.writeText(value);
					return true;
				} catch {}
				try {
					const ta = document.createElement("textarea");
					ta.value = value;
					ta.style.position = "fixed";
					ta.style.opacity = "0";
					document.body.appendChild(ta);
					ta.select();
					const ok = document.execCommand("copy");
					ta.remove();
					return ok;
				} catch {
					return false;
				}
			}
			async function copy(text) {
				showNotice(await copyText(text) ? "已复制" : "复制失败");
			}
			function insertMath(items) {
				if (!items.length) return false;
				const detail = { items };
				window.dispatchEvent(new CustomEvent("plugin-editor-insert-math", { detail }));
				return !!detail.inserted;
			}
			async function insertOne(item, display) {
				const latex = normalizeLatex(item?.edited ?? "");
				if (!latex) return;
				if (insertMath([{
					latex,
					display
				}])) {
					showNotice(display ? "已插入块级公式" : "已插入行内公式");
					return;
				}
				showNotice(await copyText(latex) ? "没有可插入的编辑器，已复制到剪贴板" : "没有可插入的编辑器");
			}
			async function insertAll() {
				const items = buildInsertItems(results.value, true);
				if (items.length === 0) return;
				if (insertMath(items)) {
					showNotice(`已插入 ${items.length} 个块级公式`);
					return;
				}
				showNotice(await copyText(items.map((item) => item.latex).join("\n\n")) ? "没有可插入的编辑器，已复制到剪贴板" : "没有可插入的编辑器");
			}
			function onKeyDown(event) {
				if (event.key === "Escape") {
					event.preventDefault();
					close();
				}
			}
			function onPasteGlobal(event) {
				if (event.target?.closest?.("textarea, input, [contenteditable='true']")) return;
				const file = imageFromClipboardData(event.clipboardData);
				if (file) {
					event.preventDefault();
					useFile(file);
				}
			}
			(0, vue.onMounted)(() => {
				refreshStatus();
				unsubscribeProgress = api().onFormulaOcrProgress?.((payload) => {
					if (payload?.phase === "download") {
						if (payload.failed) {
							error.value = payload.error || "下载失败";
							progress.value = null;
							refreshStatus();
							return;
						}
						progress.value = payload;
						if (payload.done) {
							progress.value = null;
							refreshStatus();
						}
					} else if (payload?.phase === "recognize") progressText.value = payload.total ? `识别中 ${payload.index}/${payload.total}` : "识别中…";
				});
				document.addEventListener("keydown", onKeyDown, true);
				document.addEventListener("paste", onPasteGlobal, true);
			});
			(0, vue.onBeforeUnmount)(() => {
				unsubscribeProgress?.();
				unsubscribeProgress = null;
				document.removeEventListener("keydown", onKeyDown, true);
				document.removeEventListener("paste", onPasteGlobal, true);
				clearTimeout(noticeTimer);
			});
			return (_ctx, _cache) => {
				return (0, vue.openBlock)(), (0, vue.createElementBlock)("div", {
					class: "formula-ocr-overlay",
					onMousedown: (0, vue.withModifiers)(close, ["self"])
				}, [(0, vue.createElementVNode)("div", _hoisted_1$2, [(0, vue.createElementVNode)("header", _hoisted_2$2, [(0, vue.createElementVNode)("div", _hoisted_3$2, [_cache[5] || (_cache[5] = (0, vue.createTextVNode)(" 公式识别 ", -1)), (0, vue.createElementVNode)("span", _hoisted_4$2, (0, vue.toDisplayString)(mode.value === "page" ? "整页" : "单公式"), 1)]), (0, vue.createElementVNode)("button", {
					type: "button",
					class: "formula-ocr-icon-btn",
					title: "关闭",
					onClick: close
				}, "×")]), (0, vue.createElementVNode)("div", _hoisted_5$2, [!modelReady.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_6$1, [
					_cache[6] || (_cache[6] = (0, vue.createElementVNode)("div", { class: "formula-ocr-model-title" }, "公式模型尚未下载", -1)),
					_cache[7] || (_cache[7] = (0, vue.createElementVNode)("div", { class: "formula-ocr-model-sub" }, " 约 200MB：公式识别 120MB + 整页检测 80MB，只在本机推理，不会上传图片。 ", -1)),
					downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_7$1, [(0, vue.createElementVNode)("div", _hoisted_8$1, [(0, vue.createElementVNode)("span", { style: (0, vue.normalizeStyle)({ width: percent.value + "%" }) }, null, 4)]), (0, vue.createElementVNode)("div", _hoisted_9$1, [(0, vue.createTextVNode)((0, vue.toDisplayString)(percent.value) + "%", 1), file.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("span", _hoisted_10, " · " + (0, vue.toDisplayString)(file.value), 1)) : (0, vue.createCommentVNode)("", true)])])) : (0, vue.createCommentVNode)("", true),
					(0, vue.createElementVNode)("div", _hoisted_11, [
						(0, vue.createElementVNode)("button", {
							type: "button",
							class: "formula-ocr-btn primary",
							disabled: downloading.value,
							onClick: startDownload
						}, (0, vue.toDisplayString)(downloading.value ? `下载中 ${percent.value}%` : "下载模型"), 9, _hoisted_12),
						downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("button", {
							key: 0,
							type: "button",
							class: "formula-ocr-btn",
							onClick: cancelDownload
						}, " 取消 ")) : (0, vue.createCommentVNode)("", true),
						(0, vue.createElementVNode)("button", {
							type: "button",
							class: "formula-ocr-btn",
							onClick: refreshStatus
						}, "刷新状态")
					]),
					status.value?.error ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("p", _hoisted_13, (0, vue.toDisplayString)(status.value.error), 1)) : (0, vue.createCommentVNode)("", true)
				])) : ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 1 }, [
					(0, vue.createElementVNode)("div", _hoisted_14, [
						(0, vue.createElementVNode)("button", {
							type: "button",
							class: (0, vue.normalizeClass)(["formula-ocr-seg", { active: mode.value === "formula" }]),
							onClick: _cache[0] || (_cache[0] = ($event) => mode.value = "formula")
						}, " 单公式 ", 2),
						(0, vue.createElementVNode)("button", {
							type: "button",
							class: (0, vue.normalizeClass)(["formula-ocr-seg", { active: mode.value === "page" }]),
							onClick: _cache[1] || (_cache[1] = ($event) => mode.value = "page")
						}, " 整页 ", 2),
						(0, vue.createElementVNode)("span", _hoisted_15, (0, vue.toDisplayString)(mode.value === "page" ? "检测页面里的多个公式，逐个识别" : "识别截图里的一个公式"), 1)
					]),
					!image.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", {
						key: 0,
						class: (0, vue.normalizeClass)(["formula-ocr-drop", { over: dragOver.value }]),
						tabindex: "0",
						onDragover: _cache[2] || (_cache[2] = (0, vue.withModifiers)(($event) => dragOver.value = true, ["prevent"])),
						onDragleave: _cache[3] || (_cache[3] = (0, vue.withModifiers)(($event) => dragOver.value = false, ["prevent"])),
						onDrop: (0, vue.withModifiers)(onDrop, ["prevent"])
					}, [..._cache[8] || (_cache[8] = [(0, vue.createElementVNode)("div", { class: "formula-ocr-drop-main" }, "粘贴截图（Ctrl+V）或拖入图片", -1), (0, vue.createElementVNode)("div", { class: "formula-ocr-drop-sub" }, "也可以点下面的「选择图片」", -1)])], 34)) : ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_16, [(0, vue.createElementVNode)("img", {
						src: image.value,
						alt: "待识别图片"
					}, null, 8, _hoisted_17), (0, vue.createElementVNode)("button", {
						type: "button",
						class: "formula-ocr-image-clear",
						title: "移除图片",
						onClick: _cache[4] || (_cache[4] = ($event) => image.value = "")
					}, " × ")])),
					(0, vue.createElementVNode)("div", _hoisted_18, [
						(0, vue.createElementVNode)("input", {
							ref_key: "fileInput",
							ref: fileInput,
							type: "file",
							accept: "image/*",
							hidden: "",
							onChange: onFileInput
						}, null, 544),
						(0, vue.createElementVNode)("button", {
							type: "button",
							class: "formula-ocr-btn",
							onClick: pickFile
						}, "选择图片"),
						(0, vue.createElementVNode)("button", {
							type: "button",
							class: "formula-ocr-btn primary",
							disabled: !image.value || recognizing.value,
							onClick: recognize
						}, (0, vue.toDisplayString)(recognizing.value ? progressText.value || "识别中…" : "识别"), 9, _hoisted_19)
					]),
					error.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("p", _hoisted_20, (0, vue.toDisplayString)(error.value), 1)) : notice.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("p", _hoisted_21, (0, vue.toDisplayString)(notice.value), 1)) : (0, vue.createCommentVNode)("", true),
					results.value.length > 0 ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_22, [(0, vue.createElementVNode)("div", _hoisted_23, [(0, vue.createElementVNode)("span", null, (0, vue.toDisplayString)(results.value.length) + " 个公式", 1), (0, vue.createElementVNode)("button", {
						type: "button",
						class: "formula-ocr-btn small",
						onClick: insertAll
					}, " 全部插入（块级） ")]), ((0, vue.openBlock)(true), (0, vue.createElementBlock)(vue.Fragment, null, (0, vue.renderList)(results.value, (item, index) => {
						return (0, vue.openBlock)(), (0, vue.createElementBlock)("div", {
							key: index,
							class: "formula-ocr-result"
						}, [(0, vue.withDirectives)((0, vue.createElementVNode)("textarea", {
							"onUpdate:modelValue": ($event) => item.edited = $event,
							spellcheck: "false",
							rows: "2",
							"data-smart-typography": "off"
						}, null, 8, _hoisted_24), [[vue.vModelText, item.edited]]), (0, vue.createElementVNode)("div", _hoisted_25, [
							(0, vue.createElementVNode)("button", {
								type: "button",
								class: "formula-ocr-btn small",
								onClick: ($event) => insertOne(item, false)
							}, " 行内 ", 8, _hoisted_26),
							(0, vue.createElementVNode)("button", {
								type: "button",
								class: "formula-ocr-btn small",
								onClick: ($event) => insertOne(item, true)
							}, " 块级 ", 8, _hoisted_27),
							(0, vue.createElementVNode)("button", {
								type: "button",
								class: "formula-ocr-btn small",
								onClick: ($event) => copy(item.edited)
							}, " 复制 ", 8, _hoisted_28)
						])]);
					}), 128))])) : (0, vue.createCommentVNode)("", true)
				], 64))])])], 32);
			};
		}
	};
	//#endregion
	//#region src/FormulaSettings.vue
	var _hoisted_1$1 = { class: "formula-ocr-settings" };
	var _hoisted_2$1 = { class: "formula-ocr-setting-row" };
	var _hoisted_3$1 = { class: "formula-ocr-setting-main" };
	var _hoisted_4$1 = { class: "formula-ocr-setting-desc" };
	var _hoisted_5$1 = { key: 0 };
	var _hoisted_6 = {
		key: 0,
		class: "formula-ocr-progress-bar"
	};
	var _hoisted_7 = {
		key: 1,
		class: "formula-ocr-error"
	};
	var _hoisted_8 = { class: "formula-ocr-setting-actions" };
	var _hoisted_9 = {
		key: 0,
		class: "formula-ocr-confirm"
	};
	var _sfc_main$1 = {
		__name: "FormulaSettings",
		setup(__props) {
			const api = () => window.electronAPI || {};
			const status = (0, vue.ref)(null);
			const progress = (0, vue.ref)(null);
			const error = (0, vue.ref)("");
			const confirming = (0, vue.ref)(false);
			let unsubscribe = null;
			const ready = (0, vue.computed)(() => isFullModelReady(status.value));
			const downloading = (0, vue.computed)(() => !error.value && (!!status.value?.downloading || progress.value?.phase === "download"));
			const percent = (0, vue.computed)(() => progress.value?.overallPercent ?? status.value?.percent ?? 0);
			const file = (0, vue.computed)(() => progress.value?.file || "");
			const hasAnyModel = (0, vue.computed)(() => Object.values(status.value?.packs || {}).some((pack) => pack.ready || pack.downloadedBytes > 0));
			async function refresh() {
				try {
					status.value = await api().formulaOcrStatus?.();
					if (status.value?.downloading && status.value.activePack) api().formulaOcrDownload?.(status.value.activePack).catch(() => {});
				} catch (e) {
					error.value = e?.message || String(e);
				}
			}
			async function startDownload() {
				error.value = "";
				try {
					const result = await downloadAllModels(api(), status.value);
					if (result && !result.success && !result.cancelled) {
						error.value = result.error || "下载失败";
						progress.value = null;
					}
				} catch (e) {
					error.value = e?.message || String(e);
					progress.value = null;
				}
				await refresh();
			}
			async function cancelDownload() {
				try {
					await api().formulaOcrCancel?.();
				} catch {}
				progress.value = null;
				await refresh();
			}
			async function askDelete() {
				confirming.value = true;
			}
			async function doDelete() {
				confirming.value = false;
				try {
					await api().formulaOcrClear?.("mfr");
					await api().formulaOcrClear?.("mfd");
				} catch (e) {
					error.value = e?.message || String(e);
				}
				await refresh();
			}
			(0, vue.onMounted)(() => {
				refresh();
				unsubscribe = api().onFormulaOcrProgress?.((payload) => {
					if (payload?.phase !== "download") return;
					if (payload.failed) {
						error.value = payload.error || "下载失败";
						progress.value = null;
						refresh();
						return;
					}
					progress.value = payload;
					if (payload.done) {
						progress.value = null;
						refresh();
					}
				});
			});
			(0, vue.onBeforeUnmount)(() => {
				unsubscribe?.();
				unsubscribe = null;
			});
			return (_ctx, _cache) => {
				return (0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_1$1, [(0, vue.createElementVNode)("div", _hoisted_2$1, [(0, vue.createElementVNode)("div", _hoisted_3$1, [
					_cache[1] || (_cache[1] = (0, vue.createElementVNode)("div", { class: "formula-ocr-setting-label" }, [(0, vue.createTextVNode)(" 模型 "), (0, vue.createElementVNode)("span", {
						class: "formula-ocr-info",
						title: "Pix2Text MFR/MFD（MIT）。下载后只在本机 ONNX CPU 上推理，图片不会上传。"
					}, "!")], -1)),
					(0, vue.createElementVNode)("div", _hoisted_4$1, [downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 0 }, [(0, vue.createTextVNode)(" 下载中 " + (0, vue.toDisplayString)(percent.value) + "%", 1), file.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("span", _hoisted_5$1, " · " + (0, vue.toDisplayString)(file.value), 1)) : (0, vue.createCommentVNode)("", true)], 64)) : ready.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 1 }, [(0, vue.createTextVNode)("已下载（公式识别 120MB + 整页检测 80MB）")], 64)) : ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 2 }, [(0, vue.createTextVNode)("未下载完整（公式识别 120MB + 整页检测 80MB）")], 64))]),
					downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_6, [(0, vue.createElementVNode)("span", { style: (0, vue.normalizeStyle)({ width: percent.value + "%" }) }, null, 4)])) : (0, vue.createCommentVNode)("", true),
					error.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("p", _hoisted_7, (0, vue.toDisplayString)(error.value), 1)) : (0, vue.createCommentVNode)("", true)
				]), (0, vue.createElementVNode)("div", _hoisted_8, [
					!ready.value && !downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("button", {
						key: 0,
						type: "button",
						class: "formula-ocr-btn small primary",
						onClick: startDownload
					}, " 下载 ")) : (0, vue.createCommentVNode)("", true),
					downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("button", {
						key: 1,
						type: "button",
						class: "formula-ocr-btn small",
						onClick: cancelDownload
					}, " 取消 ")) : (0, vue.createCommentVNode)("", true),
					hasAnyModel.value && !downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("button", {
						key: 2,
						type: "button",
						class: "formula-ocr-btn small",
						onClick: askDelete
					}, " 删除 ")) : (0, vue.createCommentVNode)("", true)
				])]), confirming.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_9, [
					_cache[2] || (_cache[2] = (0, vue.createTextVNode)(" 删除已下载的公式模型？ ", -1)),
					(0, vue.createElementVNode)("button", {
						type: "button",
						class: "formula-ocr-btn small danger",
						onClick: doDelete
					}, "确认删除"),
					(0, vue.createElementVNode)("button", {
						type: "button",
						class: "formula-ocr-btn small",
						onClick: _cache[0] || (_cache[0] = ($event) => confirming.value = false)
					}, "取消")
				])) : (0, vue.createCommentVNode)("", true)]);
			};
		}
	};
	//#endregion
	//#region src/AutoDownloadChip.vue
	var _hoisted_1 = {
		class: "formula-ocr-chip",
		role: "status"
	};
	var _hoisted_2 = { class: "formula-ocr-chip-text" };
	var _hoisted_3 = { key: 0 };
	var _hoisted_4 = { class: "formula-ocr-progress-bar" };
	var _hoisted_5 = {
		key: 3,
		class: "formula-ocr-error"
	};
	var _sfc_main = {
		__name: "AutoDownloadChip",
		props: {
			onClose: {
				type: Function,
				default: null
			},
			onSkipSession: {
				type: Function,
				default: null
			},
			onOpenPanel: {
				type: Function,
				default: null
			}
		},
		setup(__props) {
			const props = __props;
			const api = () => window.electronAPI || {};
			const status = (0, vue.ref)(null);
			const progress = (0, vue.ref)(null);
			const error = (0, vue.ref)("");
			let unsubscribe = null;
			let closeTimer = null;
			const downloading = (0, vue.computed)(() => !!status.value?.downloading || progress.value?.phase === "download");
			const ready = (0, vue.computed)(() => isFullModelReady(status.value) && !downloading.value);
			const percent = (0, vue.computed)(() => progress.value?.overallPercent ?? status.value?.percent ?? 0);
			const file = (0, vue.computed)(() => progress.value?.file || "");
			function close() {
				clearTimeout(closeTimer);
				props.onClose?.();
			}
			function skip() {
				props.onSkipSession?.();
				close();
			}
			function openPanel() {
				close();
				props.onOpenPanel?.();
			}
			async function refresh() {
				try {
					status.value = await api().formulaOcrStatus?.();
					if (status.value?.downloading && status.value.activePack) api().formulaOcrDownload?.(status.value.activePack).catch(() => {});
					if (isFullModelReady(status.value)) closeTimer = setTimeout(close, 2600);
				} catch (e) {
					error.value = e?.message || String(e);
				}
			}
			async function start() {
				error.value = "";
				try {
					const result = await downloadAllModels(api(), status.value);
					if (result && !result.success && !result.cancelled) {
						error.value = result.error || "下载失败";
						progress.value = null;
					}
					await refresh();
				} catch (e) {
					error.value = e?.message || String(e);
				}
			}
			async function cancel() {
				try {
					await api().formulaOcrCancel?.();
				} catch {}
				progress.value = null;
				props.onSkipSession?.();
				close();
			}
			(0, vue.onMounted)(() => {
				refresh();
				unsubscribe = api().onFormulaOcrProgress?.((payload) => {
					if (payload?.phase !== "download") return;
					if (payload.failed) {
						error.value = payload.error || "下载失败";
						progress.value = null;
						refresh();
						return;
					}
					progress.value = payload;
					if (payload.done) {
						progress.value = null;
						refresh();
					}
				});
			});
			(0, vue.onBeforeUnmount)(() => {
				unsubscribe?.();
				unsubscribe = null;
				clearTimeout(closeTimer);
			});
			return (_ctx, _cache) => {
				return (0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_1, [
					(0, vue.createElementVNode)("div", { class: "formula-ocr-chip-head" }, [_cache[0] || (_cache[0] = (0, vue.createElementVNode)("span", null, "公式识别", -1)), (0, vue.createElementVNode)("button", {
						type: "button",
						class: "formula-ocr-chip-close",
						title: "关闭",
						onClick: close
					}, "×")]),
					ready.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 0 }, [_cache[1] || (_cache[1] = (0, vue.createElementVNode)("div", { class: "formula-ocr-chip-text" }, "模型已就绪，可以识别公式了", -1)), (0, vue.createElementVNode)("div", { class: "formula-ocr-chip-actions" }, [(0, vue.createElementVNode)("button", {
						type: "button",
						class: "formula-ocr-btn small primary",
						onClick: openPanel
					}, "打开面板")])], 64)) : downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 1 }, [
						(0, vue.createElementVNode)("div", _hoisted_2, [(0, vue.createTextVNode)(" 正在下载公式模型 " + (0, vue.toDisplayString)(percent.value) + "%", 1), file.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("span", _hoisted_3, " · " + (0, vue.toDisplayString)(file.value), 1)) : (0, vue.createCommentVNode)("", true)]),
						(0, vue.createElementVNode)("div", _hoisted_4, [(0, vue.createElementVNode)("span", { style: (0, vue.normalizeStyle)({ width: percent.value + "%" }) }, null, 4)]),
						(0, vue.createElementVNode)("div", { class: "formula-ocr-chip-actions" }, [(0, vue.createElementVNode)("button", {
							type: "button",
							class: "formula-ocr-btn small",
							onClick: openPanel
						}, "查看"), (0, vue.createElementVNode)("button", {
							type: "button",
							class: "formula-ocr-btn small",
							onClick: cancel
						}, "取消")])
					], 64)) : ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 2 }, [_cache[2] || (_cache[2] = (0, vue.createElementVNode)("div", { class: "formula-ocr-chip-text" }, " 公式模型未下载（约 200MB：识别 120MB + 检测 80MB） ", -1)), (0, vue.createElementVNode)("div", { class: "formula-ocr-chip-actions" }, [(0, vue.createElementVNode)("button", {
						type: "button",
						class: "formula-ocr-btn small primary",
						onClick: start
					}, "下载"), (0, vue.createElementVNode)("button", {
						type: "button",
						class: "formula-ocr-btn small",
						onClick: skip
					}, "稍后")])], 64)),
					error.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("p", _hoisted_5, (0, vue.toDisplayString)(error.value), 1)) : (0, vue.createCommentVNode)("", true)
				]);
			};
		}
	};
	//#endregion
	//#region src/main.js
	var ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 16 16\" style=\"display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden\"><path d=\"M7.842 2.896a.4.4 0 0 1 .386-.296H15a.6.6 0 1 0 0-1.2H8.228a1.6 1.6 0 0 0-1.545 1.184l-2.48 9.21-1.012-3.419a.6.6 0 0 0-.576-.43H1a.6.6 0 0 0 0 1.2h1.167l1.488 5.025a.6.6 0 0 0 1.155-.014z\" fill=\"currentColor\" fill-rule=\"nonzero\"/><path d=\"M9.424 6.576a.6.6 0 0 0-.848.848L10.652 9.5l-2.076 2.076a.6.6 0 1 0 .848.848L11.5 10.35l2.076 2.075a.6.6 0 0 0 .848-.848L12.35 9.5l2.075-2.076a.6.6 0 0 0-.848-.848L11.5 8.652z\" fill=\"currentColor\" fill-rule=\"nonzero\"/></svg>";
	var popupApp = null;
	var popupEl = null;
	var chipApp = null;
	var chipEl = null;
	var autoTimer = null;
	function closePopup() {
		popupApp?.unmount();
		popupApp = null;
		popupEl?.remove();
		popupEl = null;
	}
	function openPopup(mode = "formula") {
		if (popupApp) closePopup();
		popupEl = document.createElement("div");
		popupEl.className = "formula-ocr-mount";
		document.body.appendChild(popupEl);
		popupApp = (0, vue.createApp)(_sfc_main$2, {
			initialMode: mode,
			onClose: closePopup
		});
		popupApp.mount(popupEl);
	}
	function closeChip() {
		chipApp?.unmount();
		chipApp = null;
		chipEl?.remove();
		chipEl = null;
	}
	function mountChip() {
		if (chipApp) return;
		chipEl = document.createElement("div");
		chipEl.className = "formula-ocr-chip-mount";
		document.body.appendChild(chipEl);
		chipApp = (0, vue.createApp)(_sfc_main, {
			onClose: closeChip,
			onSkipSession: () => {
				try {
					sessionStorage.setItem(SKIP_SESSION_KEY, "1");
				} catch {}
			},
			onOpenPanel: () => openPopup("formula")
		});
		chipApp.mount(chipEl);
	}
	function openSettings() {
		window.dispatchEvent(new CustomEvent("open-plugin-settings", { detail: {
			pluginId: PLUGIN_ID,
			pluginName: PLUGIN_NAME
		} }));
	}
	async function maybeAutoDownload() {
		try {
			if (sessionStorage.getItem("moozi:formula-ocr:auto-download-skipped") === "1") return;
		} catch {}
		const api = window.electronAPI;
		if (!api?.formulaOcrStatus || !api?.formulaOcrDownload) return;
		try {
			const status = await api.formulaOcrStatus();
			if (isFullModelReady(status)) return;
			mountChip();
			await downloadAllModels(api, status);
		} catch (error) {
			console.warn("[FormulaOCR] 自动下载模型失败:", error);
		}
	}
	window.registerPluginModule({
		key: PLUGIN_ID,
		label: PLUGIN_NAME,
		icon: ICON,
		location: "background",
		component: {
			name: "FormulaOcrStub",
			render: () => null
		},
		settingsComponent: _sfc_main$1
	});
	if (window.registerPluginCommand) {
		window.registerPluginCommand({
			key: "panel",
			label: `${PLUGIN_NAME}：打开识别面板`,
			keywords: "gongshi formula latex ocr shibie 公式 识别 截图 数学",
			group: PLUGIN_NAME,
			run: () => openPopup("formula")
		});
		window.registerPluginCommand({
			key: "page",
			label: `${PLUGIN_NAME}：识别整页公式`,
			keywords: "gongshi zhengye page formula latex 整页 页面 多公式",
			group: PLUGIN_NAME,
			run: () => openPopup("page")
		});
		window.registerPluginCommand({
			key: "settings",
			label: `${PLUGIN_NAME}：模型与设置`,
			keywords: "gongshi formula model xiazai 模型 下载 设置",
			group: PLUGIN_NAME,
			run: openSettings
		});
	}
	if (window.registerPluginCleanup) window.registerPluginCleanup(() => {
		clearTimeout(autoTimer);
		closePopup();
		closeChip();
	});
	autoTimer = setTimeout(() => {
		maybeAutoDownload();
	}, 1500);
	console.log("[FormulaOCR] 后台插件已注册（Ctrl+K：打开识别面板 / 识别整页公式）");
	//#endregion
})(Vue);
