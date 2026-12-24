(function(vue) {
	//#region src/core.js
	var PLUGIN_ID = "table-ocr";
	var PLUGIN_NAME = "表格识别";
	var SKIP_SESSION_KEY = "moozi:table-ocr:auto-download-skipped";
	function isModelReady(status) {
		return !!status?.ready;
	}
	/** 单模型包：直接调 tableOcrDownload；失败时返回主进程给的结果 */
	async function downloadModel(api) {
		return await api.tableOcrDownload?.() || {
			success: false,
			error: "下载失败"
		};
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
	//#endregion
	//#region src/TablePopup.vue
	var _hoisted_1$2 = {
		class: "table-ocr-dialog",
		role: "dialog",
		"aria-label": "表格识别"
	};
	var _hoisted_2$2 = { class: "table-ocr-body" };
	var _hoisted_3$2 = {
		key: 0,
		class: "table-ocr-model"
	};
	var _hoisted_4$2 = {
		key: 0,
		class: "table-ocr-progress"
	};
	var _hoisted_5$2 = { class: "table-ocr-progress-bar" };
	var _hoisted_6$1 = { class: "table-ocr-progress-text" };
	var _hoisted_7$1 = { key: 0 };
	var _hoisted_8$1 = { class: "table-ocr-model-actions" };
	var _hoisted_9$1 = ["disabled"];
	var _hoisted_10 = {
		key: 1,
		class: "table-ocr-error"
	};
	var _hoisted_11 = {
		key: 1,
		class: "table-ocr-image-box"
	};
	var _hoisted_12 = ["src"];
	var _hoisted_13 = { class: "table-ocr-actions" };
	var _hoisted_14 = ["disabled"];
	var _hoisted_15 = {
		key: 2,
		class: "table-ocr-error"
	};
	var _hoisted_16 = {
		key: 3,
		class: "table-ocr-notice"
	};
	var _hoisted_17 = {
		key: 4,
		class: "table-ocr-results"
	};
	var _hoisted_18 = { class: "table-ocr-results-head" };
	var _hoisted_19 = { class: "table-ocr-tabs" };
	var _hoisted_20 = ["value"];
	var _sfc_main$2 = {
		__name: "TablePopup",
		props: { onClose: {
			type: Function,
			default: null
		} },
		setup(__props) {
			const props = __props;
			const api = () => window.electronAPI || {};
			const image = (0, vue.ref)("");
			const dragOver = (0, vue.ref)(false);
			const fileInput = (0, vue.ref)(null);
			const status = (0, vue.ref)(null);
			const progress = (0, vue.ref)(null);
			const recognizing = (0, vue.ref)(false);
			const progressText = (0, vue.ref)("");
			const rows = (0, vue.ref)([]);
			const markdown = (0, vue.ref)("");
			const csv = (0, vue.ref)("");
			const previewTab = (0, vue.ref)("markdown");
			const error = (0, vue.ref)("");
			const notice = (0, vue.ref)("");
			let unsubscribeProgress = null;
			let noticeTimer = null;
			const ready = (0, vue.computed)(() => isModelReady(status.value));
			const downloading = (0, vue.computed)(() => !error.value && (!!status.value?.downloading || progress.value?.phase === "download"));
			const percent = (0, vue.computed)(() => progress.value?.percent ?? status.value?.percent ?? 0);
			const file = (0, vue.computed)(() => progress.value?.file || "");
			const rowCount = (0, vue.computed)(() => rows.value.length);
			const colCount = (0, vue.computed)(() => rows.value[0]?.length || 0);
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
					status.value = await api().tableOcrStatus?.();
					if (status.value?.downloading) api().tableOcrDownload?.().catch(() => {});
				} catch (e) {
					error.value = e?.message || String(e);
				}
			}
			async function startDownload() {
				error.value = "";
				try {
					const result = await downloadModel(api());
					if (result && !result.success && !result.cancelled) {
						error.value = result.error || "下载失败";
						progress.value = null;
					}
				} catch (e) {
					error.value = e?.message || String(e);
					progress.value = null;
				}
				await refreshStatus();
			}
			async function cancelDownload() {
				try {
					await api().tableOcrCancel?.();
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
					rows.value = [];
					markdown.value = "";
					csv.value = "";
					error.value = "";
				} catch (e) {
					error.value = e?.message || "读取图片失败";
				}
			}
			function onFileInput(event) {
				const selected = event.target.files?.[0];
				event.target.value = "";
				useFile(selected);
			}
			function onDrop(event) {
				dragOver.value = false;
				const selected = imageFromDataTransfer(event.dataTransfer);
				if (selected) useFile(selected);
			}
			async function recognize() {
				if (!image.value || recognizing.value) return;
				recognizing.value = true;
				error.value = "";
				notice.value = "";
				rows.value = [];
				markdown.value = "";
				csv.value = "";
				progressText.value = "";
				try {
					const result = await api().tableOcrRecognize?.({ image: image.value });
					if (!result?.success) {
						error.value = result?.error || "识别失败";
						if (result?.code === "model-missing") await refreshStatus();
						return;
					}
					rows.value = result.rows || [];
					markdown.value = result.markdown || "";
					csv.value = result.csv || "";
					if (rows.value.length === 0) error.value = "没有识别到表格内容";
				} catch (e) {
					error.value = e?.message || String(e);
				} finally {
					recognizing.value = false;
					progressText.value = "";
				}
			}
			async function copyText(text) {
				const value = String(text ?? "");
				if (!value.trim()) return false;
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
			async function insertTable() {
				if (rows.value.length === 0) return;
				const detail = { rows: rows.value.map((row) => row.slice()) };
				window.dispatchEvent(new CustomEvent("plugin-editor-insert-table", { detail }));
				if (detail.inserted) {
					showNotice("已插入表格");
					return;
				}
				showNotice(await copyText(markdown.value) ? "没有可插入的编辑器，已复制 Markdown" : "没有可插入的编辑器");
			}
			function onKeyDown(event) {
				if (event.key === "Escape") {
					event.preventDefault();
					close();
				}
			}
			function onPasteGlobal(event) {
				if (event.target?.closest?.("textarea, input, [contenteditable='true']")) return;
				const selected = imageFromClipboardData(event.clipboardData);
				if (selected) {
					event.preventDefault();
					useFile(selected);
				}
			}
			(0, vue.onMounted)(() => {
				refreshStatus();
				unsubscribeProgress = api().onTableOcrProgress?.((payload) => {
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
					} else if (payload?.phase === "recognize") progressText.value = payload.stage === "structure" ? "识别表格结构…" : payload.total ? `识别文字 ${payload.index}/${payload.total}` : "识别文字…";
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
					class: "table-ocr-overlay",
					onMousedown: (0, vue.withModifiers)(close, ["self"])
				}, [(0, vue.createElementVNode)("div", _hoisted_1$2, [(0, vue.createElementVNode)("header", { class: "table-ocr-header" }, [_cache[6] || (_cache[6] = (0, vue.createElementVNode)("div", { class: "table-ocr-title" }, "表格识别", -1)), (0, vue.createElementVNode)("button", {
					type: "button",
					class: "table-ocr-icon-btn",
					title: "关闭",
					onClick: close
				}, "×")]), (0, vue.createElementVNode)("div", _hoisted_2$2, [!ready.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_3$2, [
					_cache[7] || (_cache[7] = (0, vue.createElementVNode)("div", { class: "table-ocr-model-title" }, "表格模型尚未下载", -1)),
					_cache[8] || (_cache[8] = (0, vue.createElementVNode)("div", { class: "table-ocr-model-sub" }, " 约 76MB：表格结构 + 文字识别，只在本机推理，不会上传图片。 ", -1)),
					downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_4$2, [(0, vue.createElementVNode)("div", _hoisted_5$2, [(0, vue.createElementVNode)("span", { style: (0, vue.normalizeStyle)({ width: percent.value + "%" }) }, null, 4)]), (0, vue.createElementVNode)("div", _hoisted_6$1, [(0, vue.createTextVNode)((0, vue.toDisplayString)(percent.value) + "%", 1), file.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("span", _hoisted_7$1, " · " + (0, vue.toDisplayString)(file.value), 1)) : (0, vue.createCommentVNode)("", true)])])) : (0, vue.createCommentVNode)("", true),
					(0, vue.createElementVNode)("div", _hoisted_8$1, [
						(0, vue.createElementVNode)("button", {
							type: "button",
							class: "table-ocr-btn primary",
							disabled: downloading.value,
							onClick: startDownload
						}, (0, vue.toDisplayString)(downloading.value ? `下载中 ${percent.value}%` : "下载模型"), 9, _hoisted_9$1),
						downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("button", {
							key: 0,
							type: "button",
							class: "table-ocr-btn",
							onClick: cancelDownload
						}, " 取消 ")) : (0, vue.createCommentVNode)("", true),
						(0, vue.createElementVNode)("button", {
							type: "button",
							class: "table-ocr-btn",
							onClick: refreshStatus
						}, "刷新状态")
					]),
					status.value?.error ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("p", _hoisted_10, (0, vue.toDisplayString)(status.value.error), 1)) : (0, vue.createCommentVNode)("", true)
				])) : ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 1 }, [
					!image.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", {
						key: 0,
						class: (0, vue.normalizeClass)(["table-ocr-drop", { over: dragOver.value }]),
						tabindex: "0",
						onDragover: _cache[0] || (_cache[0] = (0, vue.withModifiers)(($event) => dragOver.value = true, ["prevent"])),
						onDragleave: _cache[1] || (_cache[1] = (0, vue.withModifiers)(($event) => dragOver.value = false, ["prevent"])),
						onDrop: (0, vue.withModifiers)(onDrop, ["prevent"])
					}, [..._cache[9] || (_cache[9] = [(0, vue.createElementVNode)("div", { class: "table-ocr-drop-main" }, "粘贴表格截图（Ctrl+V）或拖入图片", -1), (0, vue.createElementVNode)("div", { class: "table-ocr-drop-sub" }, "请先裁成单个表格；整页多表格后续支持", -1)])], 34)) : ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_11, [(0, vue.createElementVNode)("img", {
						src: image.value,
						alt: "待识别表格"
					}, null, 8, _hoisted_12), (0, vue.createElementVNode)("button", {
						type: "button",
						class: "table-ocr-image-clear",
						title: "移除图片",
						onClick: _cache[2] || (_cache[2] = ($event) => image.value = "")
					}, " × ")])),
					(0, vue.createElementVNode)("div", _hoisted_13, [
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
							class: "table-ocr-btn",
							onClick: pickFile
						}, "选择图片"),
						(0, vue.createElementVNode)("button", {
							type: "button",
							class: "table-ocr-btn primary",
							disabled: !image.value || recognizing.value,
							onClick: recognize
						}, (0, vue.toDisplayString)(recognizing.value ? progressText.value || "识别中…" : "识别"), 9, _hoisted_14)
					]),
					error.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("p", _hoisted_15, (0, vue.toDisplayString)(error.value), 1)) : notice.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("p", _hoisted_16, (0, vue.toDisplayString)(notice.value), 1)) : (0, vue.createCommentVNode)("", true),
					rows.value.length > 0 ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_17, [
						(0, vue.createElementVNode)("div", _hoisted_18, [(0, vue.createElementVNode)("span", null, (0, vue.toDisplayString)(rowCount.value) + " 行 × " + (0, vue.toDisplayString)(colCount.value) + " 列", 1), (0, vue.createElementVNode)("button", {
							type: "button",
							class: "table-ocr-btn small primary",
							onClick: insertTable
						}, " 插入表格 ")]),
						(0, vue.createElementVNode)("div", _hoisted_19, [
							(0, vue.createElementVNode)("button", {
								type: "button",
								class: (0, vue.normalizeClass)(["table-ocr-tab", { active: previewTab.value === "markdown" }]),
								onClick: _cache[3] || (_cache[3] = ($event) => previewTab.value = "markdown")
							}, " Markdown ", 2),
							(0, vue.createElementVNode)("button", {
								type: "button",
								class: (0, vue.normalizeClass)(["table-ocr-tab", { active: previewTab.value === "csv" }]),
								onClick: _cache[4] || (_cache[4] = ($event) => previewTab.value = "csv")
							}, " CSV ", 2),
							(0, vue.createElementVNode)("button", {
								type: "button",
								class: "table-ocr-btn small",
								onClick: _cache[5] || (_cache[5] = ($event) => copy(previewTab.value === "markdown" ? markdown.value : csv.value))
							}, " 复制 ")
						]),
						(0, vue.createElementVNode)("textarea", {
							class: "table-ocr-preview",
							value: previewTab.value === "markdown" ? markdown.value : csv.value,
							readonly: "",
							spellcheck: "false"
						}, null, 8, _hoisted_20)
					])) : (0, vue.createCommentVNode)("", true)
				], 64))])])], 32);
			};
		}
	};
	//#endregion
	//#region src/TableSettings.vue
	var _hoisted_1$1 = { class: "table-ocr-settings" };
	var _hoisted_2$1 = { class: "table-ocr-setting-row" };
	var _hoisted_3$1 = { class: "table-ocr-setting-main" };
	var _hoisted_4$1 = { class: "table-ocr-setting-desc" };
	var _hoisted_5$1 = { key: 0 };
	var _hoisted_6 = {
		key: 0,
		class: "table-ocr-progress-bar"
	};
	var _hoisted_7 = {
		key: 1,
		class: "table-ocr-error"
	};
	var _hoisted_8 = { class: "table-ocr-setting-actions" };
	var _hoisted_9 = {
		key: 0,
		class: "table-ocr-confirm"
	};
	var _sfc_main$1 = {
		__name: "TableSettings",
		setup(__props) {
			const api = () => window.electronAPI || {};
			const status = (0, vue.ref)(null);
			const progress = (0, vue.ref)(null);
			const error = (0, vue.ref)("");
			const confirming = (0, vue.ref)(false);
			let unsubscribe = null;
			const ready = (0, vue.computed)(() => isModelReady(status.value));
			const downloading = (0, vue.computed)(() => !error.value && (!!status.value?.downloading || progress.value?.phase === "download"));
			const percent = (0, vue.computed)(() => progress.value?.percent ?? status.value?.percent ?? 0);
			const file = (0, vue.computed)(() => progress.value?.file || "");
			async function refresh() {
				try {
					status.value = await api().tableOcrStatus?.();
					if (status.value?.downloading) api().tableOcrDownload?.().catch(() => {});
				} catch (e) {
					error.value = e?.message || String(e);
				}
			}
			async function startDownload() {
				error.value = "";
				try {
					const result = await downloadModel(api());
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
					await api().tableOcrCancel?.();
				} catch {}
				progress.value = null;
				await refresh();
			}
			function askDelete() {
				confirming.value = true;
			}
			async function doDelete() {
				confirming.value = false;
				try {
					const result = await api().tableOcrClear?.();
					if (result && !result.success) error.value = result.error || "删除失败";
				} catch (e) {
					error.value = e?.message || String(e);
				}
				await refresh();
			}
			(0, vue.onMounted)(() => {
				refresh();
				unsubscribe = api().onTableOcrProgress?.((payload) => {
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
					_cache[1] || (_cache[1] = (0, vue.createElementVNode)("div", { class: "table-ocr-setting-label" }, [(0, vue.createTextVNode)(" 模型 "), (0, vue.createElementVNode)("span", {
						class: "table-ocr-info",
						title: "Table Transformer（MIT）+ PP-OCRv5（Apache-2.0）。下载后只在本机 ONNX CPU 上推理，图片不会上传。"
					}, "!")], -1)),
					(0, vue.createElementVNode)("div", _hoisted_4$1, [downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 0 }, [(0, vue.createTextVNode)(" 下载中 " + (0, vue.toDisplayString)(percent.value) + "%", 1), file.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("span", _hoisted_5$1, " · " + (0, vue.toDisplayString)(file.value), 1)) : (0, vue.createCommentVNode)("", true)], 64)) : ready.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 1 }, [(0, vue.createTextVNode)("已下载（表格结构 + 文字识别，约 76MB）")], 64)) : ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 2 }, [(0, vue.createTextVNode)("未下载（表格结构 + 文字识别，约 76MB）")], 64))]),
					downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_6, [(0, vue.createElementVNode)("span", { style: (0, vue.normalizeStyle)({ width: percent.value + "%" }) }, null, 4)])) : (0, vue.createCommentVNode)("", true),
					error.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("p", _hoisted_7, (0, vue.toDisplayString)(error.value), 1)) : (0, vue.createCommentVNode)("", true)
				]), (0, vue.createElementVNode)("div", _hoisted_8, [
					!ready.value && !downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("button", {
						key: 0,
						type: "button",
						class: "table-ocr-btn small primary",
						onClick: startDownload
					}, " 下载 ")) : (0, vue.createCommentVNode)("", true),
					downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("button", {
						key: 1,
						type: "button",
						class: "table-ocr-btn small",
						onClick: cancelDownload
					}, " 取消 ")) : (0, vue.createCommentVNode)("", true),
					ready.value && !downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("button", {
						key: 2,
						type: "button",
						class: "table-ocr-btn small",
						onClick: askDelete
					}, " 删除 ")) : (0, vue.createCommentVNode)("", true)
				])]), confirming.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_9, [
					_cache[2] || (_cache[2] = (0, vue.createTextVNode)(" 删除已下载的表格模型？ ", -1)),
					(0, vue.createElementVNode)("button", {
						type: "button",
						class: "table-ocr-btn small danger",
						onClick: doDelete
					}, " 确认删除 "),
					(0, vue.createElementVNode)("button", {
						type: "button",
						class: "table-ocr-btn small",
						onClick: _cache[0] || (_cache[0] = ($event) => confirming.value = false)
					}, "取消")
				])) : (0, vue.createCommentVNode)("", true)]);
			};
		}
	};
	//#endregion
	//#region src/AutoDownloadChip.vue
	var _hoisted_1 = {
		class: "table-ocr-chip",
		role: "status"
	};
	var _hoisted_2 = { class: "table-ocr-chip-text" };
	var _hoisted_3 = { key: 0 };
	var _hoisted_4 = { class: "table-ocr-progress-bar" };
	var _hoisted_5 = {
		key: 3,
		class: "table-ocr-error"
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
			const ready = (0, vue.computed)(() => isModelReady(status.value) && !downloading.value);
			const percent = (0, vue.computed)(() => progress.value?.percent ?? status.value?.percent ?? 0);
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
					status.value = await api().tableOcrStatus?.();
					if (status.value?.downloading) api().tableOcrDownload?.().catch(() => {});
					if (isModelReady(status.value)) closeTimer = setTimeout(close, 2600);
				} catch (e) {
					error.value = e?.message || String(e);
				}
			}
			async function start() {
				error.value = "";
				try {
					const result = await downloadModel(api());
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
					await api().tableOcrCancel?.();
				} catch {}
				progress.value = null;
				props.onSkipSession?.();
				close();
			}
			(0, vue.onMounted)(() => {
				refresh();
				unsubscribe = api().onTableOcrProgress?.((payload) => {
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
					(0, vue.createElementVNode)("div", { class: "table-ocr-chip-head" }, [_cache[0] || (_cache[0] = (0, vue.createElementVNode)("span", null, "表格识别", -1)), (0, vue.createElementVNode)("button", {
						type: "button",
						class: "table-ocr-chip-close",
						title: "关闭",
						onClick: close
					}, "×")]),
					ready.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 0 }, [_cache[1] || (_cache[1] = (0, vue.createElementVNode)("div", { class: "table-ocr-chip-text" }, "模型已就绪，可以识别表格了", -1)), (0, vue.createElementVNode)("div", { class: "table-ocr-chip-actions" }, [(0, vue.createElementVNode)("button", {
						type: "button",
						class: "table-ocr-btn small primary",
						onClick: openPanel
					}, "打开面板")])], 64)) : downloading.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 1 }, [
						(0, vue.createElementVNode)("div", _hoisted_2, [(0, vue.createTextVNode)(" 正在下载表格模型 " + (0, vue.toDisplayString)(percent.value) + "%", 1), file.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("span", _hoisted_3, " · " + (0, vue.toDisplayString)(file.value), 1)) : (0, vue.createCommentVNode)("", true)]),
						(0, vue.createElementVNode)("div", _hoisted_4, [(0, vue.createElementVNode)("span", { style: (0, vue.normalizeStyle)({ width: percent.value + "%" }) }, null, 4)]),
						(0, vue.createElementVNode)("div", { class: "table-ocr-chip-actions" }, [(0, vue.createElementVNode)("button", {
							type: "button",
							class: "table-ocr-btn small",
							onClick: openPanel
						}, "查看"), (0, vue.createElementVNode)("button", {
							type: "button",
							class: "table-ocr-btn small",
							onClick: cancel
						}, "取消")])
					], 64)) : ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 2 }, [_cache[2] || (_cache[2] = (0, vue.createElementVNode)("div", { class: "table-ocr-chip-text" }, "表格模型未下载（约 76MB）", -1)), (0, vue.createElementVNode)("div", { class: "table-ocr-chip-actions" }, [(0, vue.createElementVNode)("button", {
						type: "button",
						class: "table-ocr-btn small primary",
						onClick: start
					}, "下载"), (0, vue.createElementVNode)("button", {
						type: "button",
						class: "table-ocr-btn small",
						onClick: skip
					}, "稍后")])], 64)),
					error.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("p", _hoisted_5, (0, vue.toDisplayString)(error.value), 1)) : (0, vue.createCommentVNode)("", true)
				]);
			};
		}
	};
	//#endregion
	//#region src/main.js
	var ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 16 16\" style=\"display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden\"><path d=\"M0 2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2zm15 2h-4v3h4V4zm0 4h-4v3h4V8zm0 4h-4v3h3a1 1 0 0 0 1-1v-2zm-5 3v-3H6v3h4zm-5 0v-3H1v2a1 1 0 0 0 1 1h3zm-4-4h4V8H1v3zm0-4h4V4H1v3zm5-3v3h4V4H6zm4 4H6v3h4V8z\" fill=\"currentColor\"/></svg>";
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
	function openPopup() {
		if (popupApp) closePopup();
		popupEl = document.createElement("div");
		popupEl.className = "table-ocr-mount";
		document.body.appendChild(popupEl);
		popupApp = (0, vue.createApp)(_sfc_main$2, { onClose: closePopup });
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
		chipEl.className = "table-ocr-chip-mount";
		document.body.appendChild(chipEl);
		chipApp = (0, vue.createApp)(_sfc_main, {
			onClose: closeChip,
			onSkipSession: () => {
				try {
					sessionStorage.setItem(SKIP_SESSION_KEY, "1");
				} catch {}
			},
			onOpenPanel: openPopup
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
			if (sessionStorage.getItem("moozi:table-ocr:auto-download-skipped") === "1") return;
		} catch {}
		const api = window.electronAPI;
		if (!api?.tableOcrStatus || !api?.tableOcrDownload) return;
		try {
			if (isModelReady(await api.tableOcrStatus())) return;
			mountChip();
			await downloadModel(api);
		} catch (error) {
			console.warn("[TableOCR] 自动下载模型失败:", error);
		}
	}
	window.registerPluginModule({
		key: PLUGIN_ID,
		label: PLUGIN_NAME,
		icon: ICON,
		location: "background",
		component: {
			name: "TableOcrStub",
			render: () => null
		},
		settingsComponent: _sfc_main$1
	});
	if (window.registerPluginCommand) {
		window.registerPluginCommand({
			key: "panel",
			label: `${PLUGIN_NAME}：打开识别面板`,
			keywords: "biaoge table ocr shibie 表格 识别 截图 单元格",
			group: PLUGIN_NAME,
			run: openPopup
		});
		window.registerPluginCommand({
			key: "settings",
			label: `${PLUGIN_NAME}：模型与设置`,
			keywords: "biaoge table model xiazai 模型 下载 设置",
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
	console.log("[TableOCR] 后台插件已注册（Ctrl+K：打开识别面板）");
	//#endregion
})(Vue);
