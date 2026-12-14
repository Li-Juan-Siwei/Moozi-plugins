(function() {
	//#region src/md5.js
	/**
	* Minimal MD5（基于 blueimp-md5，MIT License）
	* https://github.com/blueimp/JavaScript-MD5
	*
	* 只用于把微信读书 bookId 转成 /web/reader/<hash> 阅读地址，
	* 算法与 tau-plugin-weread 的 getBookWebUrl 保持一致。
	*/
	function safeAdd(x, y) {
		const lsw = (x & 65535) + (y & 65535);
		return (x >>> 16) + (y >>> 16) + (lsw >>> 16) << 16 | lsw & 65535;
	}
	function bitRotateLeft(num, cnt) {
		return num << cnt | num >>> 32 - cnt;
	}
	function md5cmn(q, a, b, x, s, t) {
		return safeAdd(bitRotateLeft(safeAdd(safeAdd(a, q), safeAdd(x, t)), s), b);
	}
	function md5ff(a, b, c, d, x, s, t) {
		return md5cmn(b & c | ~b & d, a, b, x, s, t);
	}
	function md5gg(a, b, c, d, x, s, t) {
		return md5cmn(b & d | c & ~d, a, b, x, s, t);
	}
	function md5hh(a, b, c, d, x, s, t) {
		return md5cmn(b ^ c ^ d, a, b, x, s, t);
	}
	function md5ii(a, b, c, d, x, s, t) {
		return md5cmn(c ^ (b | ~d), a, b, x, s, t);
	}
	function binlMD5(x, len) {
		x[len >> 5] |= 128 << len % 32;
		x[(len + 64 >>> 9 << 4) + 14] = len;
		let i;
		let olda;
		let oldb;
		let oldc;
		let oldd;
		let a = 1732584193;
		let b = -271733879;
		let c = -1732584194;
		let d = 271733878;
		for (i = 0; i < x.length; i += 16) {
			olda = a;
			oldb = b;
			oldc = c;
			oldd = d;
			a = md5ff(a, b, c, d, x[i], 7, -680876936);
			d = md5ff(d, a, b, c, x[i + 1], 12, -389564586);
			c = md5ff(c, d, a, b, x[i + 2], 17, 606105819);
			b = md5ff(b, c, d, a, x[i + 3], 22, -1044525330);
			a = md5ff(a, b, c, d, x[i + 4], 7, -176418897);
			d = md5ff(d, a, b, c, x[i + 5], 12, 1200080426);
			c = md5ff(c, d, a, b, x[i + 6], 17, -1473231341);
			b = md5ff(b, c, d, a, x[i + 7], 22, -45705983);
			a = md5ff(a, b, c, d, x[i + 8], 7, 1770035416);
			d = md5ff(d, a, b, c, x[i + 9], 12, -1958414417);
			c = md5ff(c, d, a, b, x[i + 10], 17, -42063);
			b = md5ff(b, c, d, a, x[i + 11], 22, -1990404162);
			a = md5ff(a, b, c, d, x[i + 12], 7, 1804603682);
			d = md5ff(d, a, b, c, x[i + 13], 12, -40341101);
			c = md5ff(c, d, a, b, x[i + 14], 17, -1502002290);
			b = md5ff(b, c, d, a, x[i + 15], 22, 1236535329);
			a = md5gg(a, b, c, d, x[i + 1], 5, -165796510);
			d = md5gg(d, a, b, c, x[i + 6], 9, -1069501632);
			c = md5gg(c, d, a, b, x[i + 11], 14, 643717713);
			b = md5gg(b, c, d, a, x[i], 20, -373897302);
			a = md5gg(a, b, c, d, x[i + 5], 5, -701558691);
			d = md5gg(d, a, b, c, x[i + 10], 9, 38016083);
			c = md5gg(c, d, a, b, x[i + 15], 14, -660478335);
			b = md5gg(b, c, d, a, x[i + 4], 20, -405537848);
			a = md5gg(a, b, c, d, x[i + 9], 5, 568446438);
			d = md5gg(d, a, b, c, x[i + 14], 9, -1019803690);
			c = md5gg(c, d, a, b, x[i + 3], 14, -187363961);
			b = md5gg(b, c, d, a, x[i + 8], 20, 1163531501);
			a = md5gg(a, b, c, d, x[i + 13], 5, -1444681467);
			d = md5gg(d, a, b, c, x[i + 2], 9, -51403784);
			c = md5gg(c, d, a, b, x[i + 7], 14, 1735328473);
			b = md5gg(b, c, d, a, x[i + 12], 20, -1926607734);
			a = md5hh(a, b, c, d, x[i + 5], 4, -378558);
			d = md5hh(d, a, b, c, x[i + 8], 11, -2022574463);
			c = md5hh(c, d, a, b, x[i + 11], 16, 1839030562);
			b = md5hh(b, c, d, a, x[i + 14], 23, -35309556);
			a = md5hh(a, b, c, d, x[i + 1], 4, -1530992060);
			d = md5hh(d, a, b, c, x[i + 4], 11, 1272893353);
			c = md5hh(c, d, a, b, x[i + 7], 16, -155497632);
			b = md5hh(b, c, d, a, x[i + 10], 23, -1094730640);
			a = md5hh(a, b, c, d, x[i + 13], 4, 681279174);
			d = md5hh(d, a, b, c, x[i], 11, -358537222);
			c = md5hh(c, d, a, b, x[i + 3], 16, -722521979);
			b = md5hh(b, c, d, a, x[i + 6], 23, 76029189);
			a = md5hh(a, b, c, d, x[i + 9], 4, -640364487);
			d = md5hh(d, a, b, c, x[i + 12], 11, -421815835);
			c = md5hh(c, d, a, b, x[i + 15], 16, 530742520);
			b = md5hh(b, c, d, a, x[i + 2], 23, -995338651);
			a = md5ii(a, b, c, d, x[i], 6, -198630844);
			d = md5ii(d, a, b, c, x[i + 7], 10, 1126891415);
			c = md5ii(c, d, a, b, x[i + 14], 15, -1416354905);
			b = md5ii(b, c, d, a, x[i + 5], 21, -57434055);
			a = md5ii(a, b, c, d, x[i + 12], 6, 1700485571);
			d = md5ii(d, a, b, c, x[i + 3], 10, -1894986606);
			c = md5ii(c, d, a, b, x[i + 10], 15, -1051523);
			b = md5ii(b, c, d, a, x[i + 1], 21, -2054922799);
			a = md5ii(a, b, c, d, x[i + 8], 6, 1873313359);
			d = md5ii(d, a, b, c, x[i + 15], 10, -30611744);
			c = md5ii(c, d, a, b, x[i + 6], 15, -1560198380);
			b = md5ii(b, c, d, a, x[i + 13], 21, 1309151649);
			a = md5ii(a, b, c, d, x[i + 4], 6, -145523070);
			d = md5ii(d, a, b, c, x[i + 11], 10, -1120210379);
			c = md5ii(c, d, a, b, x[i + 2], 15, 718787259);
			b = md5ii(b, c, d, a, x[i + 9], 21, -343485551);
			a = safeAdd(a, olda);
			b = safeAdd(b, oldb);
			c = safeAdd(c, oldc);
			d = safeAdd(d, oldd);
		}
		return [
			a,
			b,
			c,
			d
		];
	}
	function binl2rstr(input) {
		let i;
		let output = "";
		const length32 = input.length * 32;
		for (i = 0; i < length32; i += 8) output += String.fromCharCode(input[i >> 5] >>> i % 32 & 255);
		return output;
	}
	function rstr2binl(input) {
		const output = [];
		output[(input.length >> 2) - 1] = 0;
		for (let i = 0; i < output.length; i += 1) output[i] = 0;
		for (let i = 0; i < input.length * 8; i += 8) output[i >> 5] |= (input.charCodeAt(i / 8) & 255) << i % 32;
		return output;
	}
	function rstr2hex(input) {
		const hexTab = "0123456789abcdef";
		let output = "";
		for (let i = 0; i < input.length; i += 1) {
			const x = input.charCodeAt(i);
			output += hexTab.charAt(x >>> 4 & 15) + hexTab.charAt(x & 15);
		}
		return output;
	}
	function str2rstrUTF8(input) {
		return unescape(encodeURIComponent(input));
	}
	function md5(str) {
		return rstr2hex(binl2rstr(binlMD5(rstr2binl(str2rstrUTF8(str)), str.length * 8)));
	}
	//#endregion
	//#region src/api.js
	var API_KEY_URL = "https://weread.qq.com/r/weread-skills";
	var GATEWAY_URL = "https://i.weread.qq.com/api/agent/gateway";
	var SKILL_VERSION = "1.0.6";
	var WeReadError = class extends Error {
		constructor(message, kind = "api") {
			super(message);
			this.name = "WeReadError";
			this.kind = kind;
		}
	};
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
		return new TextDecoder().decode(bytes);
	}
	function normalizeText(text) {
		return String(text ?? "").split("\n").map((line) => line.trim()).filter(Boolean).join("\n");
	}
	function formatUnixDate(timestamp) {
		if (!timestamp || timestamp <= 0) return "";
		const date = /* @__PURE__ */ new Date(timestamp * 1e3);
		const pad = (n) => String(n).padStart(2, "0");
		return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
	}
	function normalizeCover(url) {
		return String(url || "").replace("/s_", "/t7_");
	}
	function normalizeAuthor(author) {
		return String(author || "").replace(/\[(.*?)\]/g, "($1)");
	}
	function rangeStart(range) {
		const n = Number.parseInt(String(range || "").split("-")[0], 10);
		return Number.isNaN(n) ? Number.MAX_SAFE_INTEGER : n;
	}
	function resolveStatus(progress, markedStatus) {
		if (markedStatus === 1 || progress >= 100) return "finished";
		if (progress > 0) return "reading";
		return "unread";
	}
	function getBookWebUrl(bookId) {
		const id = String(bookId);
		const hash = md5(id);
		const [prefixFlag, segments] = getFa(id);
		let strSub = hash.substring(0, 3);
		strSub += prefixFlag;
		strSub += `2${hash.substring(hash.length - 2)}`;
		segments.forEach((segment, index) => {
			const len = segment.length.toString(16);
			strSub += len.length === 1 ? `0${len}` : len;
			strSub += segment;
			if (index < segments.length - 1) strSub += "g";
		});
		if (strSub.length < 20) strSub += hash.substring(0, 20 - strSub.length);
		strSub += md5(strSub).substring(0, 3);
		return `https://weread.qq.com/web/reader/${strSub}`;
	}
	function getFa(id) {
		if (/^\d+$/.test(id)) {
			const segments = [];
			for (let i = 0; i < id.length; i += 9) {
				const block = id.slice(i, Math.min(i + 9, id.length));
				segments.push(parseInt(block, 10).toString(16));
			}
			return ["3", segments];
		}
		let data = "";
		for (let i = 0; i < id.length; i += 1) data += id.charCodeAt(i).toString(16);
		return ["4", [data]];
	}
	async function callGateway(apiKey, apiName, params = {}) {
		const key = String(apiKey || "").trim();
		if (!key) throw new WeReadError("请先配置微信读书 API Key", "auth");
		if (/[\r\n]/.test(key)) throw new WeReadError("API Key 格式无效，请检查后重试", "auth");
		const body = JSON.stringify({
			api_name: apiName,
			skill_version: SKILL_VERSION,
			...params
		});
		const res = await window.electronAPI.s3HttpRequest({
			method: "POST",
			url: GATEWAY_URL,
			headers: {
				Authorization: `Bearer ${key}`,
				"Content-Type": "application/json"
			},
			bodyBase64: encodeBase64Utf8(body),
			timeoutMs: 6e4
		});
		if (!res || res.error) throw new WeReadError(`网络请求失败：${res?.error || "未知错误"}`, "network");
		let data = null;
		let parseError = null;
		try {
			data = JSON.parse(decodeBase64Utf8(res.bodyBase64));
		} catch (e) {
			parseError = e;
		}
		if (res.status === 401 || res.status === 403) throw new WeReadError("微信读书连接已失效，请重新填写 API Key", "auth");
		if (res.status === 429 || res.status === 499) throw new WeReadError("微信读书请求过于频繁，请稍后再试", "rate");
		if (!res.ok) throw new WeReadError(data?.errmsg || `微信读书请求失败（HTTP ${res.status}）`, "api");
		if (parseError || !data) throw new WeReadError("微信读书返回了无法解析的数据", "api");
		if (data.upgrade_info?.message) console.warn(`[WeRead] Skill 版本待升级：当前 ${data.upgrade_info.current_version || SKILL_VERSION}，最新 ${data.upgrade_info.latest_version || "未知"}（${data.upgrade_info.message}）`);
		if (data.errcode === -10102) throw new WeReadError(data.errmsg || "微信读书请求过于频繁，请稍后再试", "rate");
		if (data.errcode === -2011 || data.errcode === -2012) throw new WeReadError(data.errmsg || "微信读书连接已失效，请重新填写 API Key", "auth");
		if (data.errcode && data.errcode !== 0) throw new WeReadError(data.errmsg || `微信读书请求失败（${data.errcode}）`, "api");
		return data;
	}
	async function validateApiKey(apiKey) {
		await callGateway(apiKey, "/_list");
		return true;
	}
	async function collectNotebooks(apiKey) {
		const books = [];
		let lastSort;
		for (let page = 0; page < 50; page += 1) {
			const res = await callGateway(apiKey, "/user/notebooks", {
				count: 100,
				...typeof lastSort === "number" ? { lastSort } : {}
			});
			const pageBooks = Array.isArray(res.books) ? res.books : [];
			books.push(...pageBooks);
			if (res.hasMore !== 1) break;
			const next = pageBooks[pageBooks.length - 1]?.sort;
			if (typeof next !== "number" || typeof lastSort === "number" && next >= lastSort) break;
			lastSort = next;
		}
		return books;
	}
	async function fetchShelf(apiKey) {
		const [shelf, notebooks] = await Promise.all([callGateway(apiKey, "/shelf/sync"), collectNotebooks(apiKey)]);
		const archiveNames = /* @__PURE__ */ new Map();
		const archives = Array.isArray(shelf.archive) ? shelf.archive : [];
		for (const archive of archives) for (const id of [...archive.bookIds || [], ...archive.albumIds || []]) if (archive.name) archiveNames.set(String(id), archive.name);
		const map = /* @__PURE__ */ new Map();
		for (const book of shelf.books || []) map.set(String(book.bookId), {
			id: String(book.bookId),
			title: book.title || "",
			author: normalizeAuthor(book.author),
			cover: normalizeCover(book.cover),
			archive: archiveNames.get(String(book.bookId)) || "",
			progress: book.finishReading === 1 ? 100 : 0,
			markedStatus: book.finishReading === 1 ? 1 : 0,
			notes: 0,
			reviews: 0,
			lastRead: formatUnixDate(book.readUpdateTime),
			bookType: 1,
			webUrl: getBookWebUrl(book.bookId)
		});
		for (const album of shelf.albums || []) {
			const info = album.albumInfo || {};
			const id = String(info.albumId || "");
			if (!id) continue;
			map.set(id, {
				id,
				title: info.name || "",
				author: normalizeAuthor(info.authorName),
				cover: normalizeCover(info.cover),
				archive: archiveNames.get(id) || "",
				progress: info.finish === 1 ? 100 : 0,
				markedStatus: info.finish === 1 ? 1 : 0,
				notes: 0,
				reviews: 0,
				lastRead: formatUnixDate(album.albumInfoExtra?.lectureReadUpdateTime || info.updateTime),
				bookType: 2,
				webUrl: getBookWebUrl(id)
			});
		}
		for (const notebook of notebooks) {
			const id = String(notebook.bookId || "");
			if (!id) continue;
			const base = map.get(id) || {
				id,
				title: "",
				author: "",
				cover: "",
				archive: archiveNames.get(id) || "",
				progress: 0,
				markedStatus: 0,
				notes: 0,
				reviews: 0,
				lastRead: "",
				bookType: 1,
				webUrl: getBookWebUrl(id)
			};
			const progress = Math.max(Number(base.progress || 0), Number(notebook.readingProgress ?? 0));
			const markedStatus = Math.max(Number(base.markedStatus || 0), Number(notebook.markedStatus ?? 0));
			map.set(id, {
				...base,
				title: notebook.book?.title || base.title,
				author: normalizeAuthor(notebook.book?.author || base.author),
				cover: normalizeCover(notebook.book?.cover || base.cover),
				archive: base.archive || archiveNames.get(id) || "",
				progress: Math.min(100, Math.max(0, progress)),
				markedStatus,
				notes: Number(notebook.noteCount ?? 0),
				reviews: Number(notebook.reviewCount ?? 0),
				lastRead: formatUnixDate(notebook.sort) || base.lastRead
			});
		}
		return {
			books: [...map.values()].filter((book) => book.title).map((book) => ({
				...book,
				status: resolveStatus(book.progress, book.markedStatus)
			})).sort((a, b) => (b.lastRead || "").localeCompare(a.lastRead || "") || a.title.localeCompare(b.title, "zh-CN")),
			lastSyncedAt: Date.now()
		};
	}
	async function collectReviews(apiKey, bookId) {
		const reviews = [];
		let synckey = 0;
		for (let page = 0; page < 50; page += 1) {
			const res = await callGateway(apiKey, "/review/list/mine", {
				bookid: bookId,
				synckey,
				count: 100
			});
			for (const item of res.reviews || []) if (item?.review) reviews.push(item.review);
			if (res.hasMore !== 1) break;
			const next = Number(res.synckey ?? synckey);
			if (!Number.isFinite(next) || next <= synckey) break;
			synckey = next;
		}
		return reviews;
	}
	function buildNotes(bookId, book, chapters, highlights, reviews) {
		const chapterMap = /* @__PURE__ */ new Map();
		const ensureChapter = (uid, title, idx) => {
			const key = String(uid ?? "0");
			let chapter = chapterMap.get(key);
			if (!chapter) {
				chapter = {
					key,
					title: title || "未命名章节",
					idx: Number.isFinite(idx) ? idx : chapterMap.size,
					notes: [],
					thoughts: []
				};
				chapterMap.set(key, chapter);
			}
			return chapter;
		};
		for (const chapter of chapters || []) {
			if (chapter?.chapterUid === void 0) continue;
			ensureChapter(chapter.chapterUid, chapter.title, chapter.chapterIdx);
		}
		const rangeMap = /* @__PURE__ */ new Map();
		for (const highlight of highlights || []) {
			const chapter = ensureChapter(highlight.chapterUid, chapters?.find((c) => c.chapterUid === highlight.chapterUid)?.title, chapters?.find((c) => c.chapterUid === highlight.chapterUid)?.chapterIdx);
			const note = {
				id: highlight.bookmarkId || `h-${chapter.notes.length}`,
				quote: normalizeText(highlight.markText),
				note: normalizeText(highlight.reviewContent),
				range: String(highlight.range || ""),
				style: Number(highlight.style || 0),
				color: Number(highlight.colorStyle || 5),
				created: Number(highlight.createTime || 0)
			};
			if (!note.quote && !note.note) continue;
			chapter.notes.push(note);
			if (note.range) rangeMap.set(`${chapter.key}:${note.range}`, note);
		}
		const bookReviews = [];
		for (const review of reviews || []) {
			const text = normalizeText(review.content);
			if (review.type === 4) {
				if (text) bookReviews.push({
					id: review.reviewId || `r-${bookReviews.length}`,
					text,
					created: Number(review.createTime || 0)
				});
				continue;
			}
			if (review.type !== 1) continue;
			const chapter = ensureChapter(review.chapterUid, review.chapterTitle, void 0);
			if (!review.range) {
				if (text) chapter.thoughts.push(text);
				continue;
			}
			const hit = rangeMap.get(`${chapter.key}:${review.range}`);
			if (hit) {
				if (!hit.note) hit.note = text;
				continue;
			}
			const quote = normalizeText(review.abstract);
			if (!quote && !text) continue;
			const note = {
				id: review.reviewId || `r-${chapter.notes.length}`,
				quote,
				note: text,
				range: String(review.range),
				style: 0,
				color: 5,
				created: Number(review.createTime || 0)
			};
			chapter.notes.push(note);
			rangeMap.set(`${chapter.key}:${note.range}`, note);
		}
		const chapterList = [...chapterMap.values()].map((chapter) => ({
			...chapter,
			notes: chapter.notes.filter((note) => note.quote || note.note).sort((a, b) => rangeStart(a.range) - rangeStart(b.range))
		})).filter((chapter) => chapter.notes.length || chapter.thoughts.length).sort((a, b) => a.idx - b.idx);
		return {
			book: {
				id: String(bookId),
				title: book?.title || "",
				author: normalizeAuthor(book?.author),
				cover: normalizeCover(book?.cover),
				webUrl: getBookWebUrl(bookId)
			},
			chapters: chapterList,
			bookReviews,
			updatedAt: Date.now()
		};
	}
	async function fetchBookNotes(apiKey, bookId) {
		const [bookmark, reviews, chapterInfo] = await Promise.all([
			callGateway(apiKey, "/book/bookmarklist", { bookId }),
			collectReviews(apiKey, bookId),
			callGateway(apiKey, "/book/chapterinfo", { bookId }).catch(() => null)
		]);
		const chapters = (Array.isArray(chapterInfo?.chapters) && chapterInfo.chapters.length ? chapterInfo.chapters : bookmark.chapters) || [];
		return buildNotes(bookId, bookmark.book, chapters, bookmark.updated || [], reviews);
	}
	//#endregion
	//#region src/model.js
	/** 微信读书笔记 → Markdown / ProseMirror JSON 的纯函数，便于单测。 */
	var textNode = (text) => ({
		type: "text",
		text: String(text)
	});
	var paragraph = (text) => String(text || "").trim() ? {
		type: "paragraph",
		content: [textNode(String(text).trim())]
	} : { type: "paragraph" };
	var paragraphs = (text) => {
		const lines = String(text || "").split("\n").map((line) => line.trim()).filter(Boolean);
		return lines.length ? lines.map(paragraph) : [];
	};
	var blockquote = (text) => {
		const content = paragraphs(text);
		return {
			type: "blockquote",
			content: content.length ? content : [paragraph("")]
		};
	};
	var heading = (text, level = 2) => ({
		type: "heading",
		attrs: { level },
		content: [textNode(text)]
	});
	function countNotes(notes) {
		let highlights = 0;
		let thoughts = 0;
		for (const chapter of notes?.chapters || []) {
			highlights += chapter.notes.length;
			thoughts += chapter.notes.filter((note) => note.note).length + chapter.thoughts.length;
		}
		return {
			highlights,
			thoughts,
			bookReviews: notes?.bookReviews?.length || 0
		};
	}
	function notesToMarkdown(book, notes) {
		const lines = [`# ${book.title || "微信读书笔记"}`, ""];
		if (book.author) lines.push(`- 作者：${book.author}`, "");
		if (book.lastRead) lines.push(`- 最近阅读：${book.lastRead}`, "");
		for (const review of notes.bookReviews || []) lines.push(review.text, "");
		for (const chapter of notes.chapters || []) {
			lines.push(`## ${chapter.title}`, "");
			for (const note of chapter.notes) {
				if (note.quote) lines.push(...note.quote.split("\n").map((line) => `> ${line}`), "");
				if (note.note) lines.push(...note.note.split("\n"), "");
			}
			for (const thought of chapter.thoughts) lines.push(...thought.split("\n"), "");
		}
		if (lines.length <= 4) lines.push("还没有划线或想法。", "");
		return lines.join("\n").trim() + "\n";
	}
	/** 导入笔记卡片用的 ProseMirror doc。章节标题用 heading 2，划线用 blockquote，想法用段落。 */
	function notesToProseMirror(book, notes, title = "") {
		const content = [];
		if (title) content.push(heading(title, 1));
		if (book.author) content.push(paragraph(`作者：${book.author}`));
		if (book.lastRead) content.push(paragraph(`最近阅读：${book.lastRead}`));
		if (notes.bookReviews?.length) {
			content.push(heading("书评", 2));
			for (const review of notes.bookReviews) content.push(...paragraphs(review.text));
		}
		for (const chapter of notes.chapters || []) {
			content.push(heading(chapter.title || "未命名章节", 2));
			for (const note of chapter.notes) {
				if (note.quote) content.push(blockquote(note.quote));
				if (note.note) content.push(...paragraphs(note.note));
			}
			for (const thought of chapter.thoughts) content.push(...paragraphs(thought));
		}
		if (content.length === 0) content.push(paragraph("还没有划线或想法。"));
		return {
			type: "doc",
			content
		};
	}
	function statusLabel(status) {
		return {
			reading: "在读",
			finished: "读完",
			unread: "未开始"
		}[status] || "未开始";
	}
	function filterBooks(books, query, status) {
		const q = String(query || "").trim().toLowerCase();
		return (books || []).filter((book) => {
			if (status === "notes" && (book.notes || 0) + (book.reviews || 0) <= 0) return false;
			if (status === "reading" && book.status !== "reading") return false;
			if (status === "finished" && book.status !== "finished") return false;
			if (status === "unread" && book.status !== "unread") return false;
			if (!q) return true;
			return String(book.title || "").toLowerCase().includes(q) || String(book.author || "").toLowerCase().includes(q);
		});
	}
	function formatSyncedAt(timestamp) {
		if (!timestamp) return "还未同步";
		const diff = Date.now() - Number(timestamp);
		if (diff < 6e4) return "刚刚同步";
		if (diff < 36e5) return `${Math.floor(diff / 6e4)} 分钟前同步`;
		if (diff < 864e5) return `${Math.floor(diff / 36e5)} 小时前同步`;
		const date = new Date(timestamp);
		return `${date.getMonth() + 1} 月 ${date.getDate()} 日同步`;
	}
	//#endregion
	//#region src/store.js
	var API_KEY_STORAGE = "moozi:weread:apiKey";
	var SHELF_TYPE = "shelf";
	var NOTES_TYPE = "notes";
	var STATE_TYPE = "state";
	var api = () => window.electronAPI || {};
	var state = Vue.reactive({
		loaded: false,
		apiKey: "",
		connection: "none",
		connectionError: "",
		books: [],
		lastSyncedAt: null,
		syncing: false,
		notes: {},
		notesLoading: {},
		notesError: {},
		imported: {},
		importing: {},
		view: "shelf",
		activeBookId: "",
		query: "",
		status: "all",
		message: "",
		messageTone: "info",
		syncMessage: "",
		syncMessageTone: ""
	});
	var loadPromise = null;
	var connectionPromise = null;
	var workspaceEpoch = 0;
	var messageTimer = null;
	var syncMessageTimer = null;
	var listenerBound = false;
	function setMessage(text, tone = "info") {
		state.message = text;
		state.messageTone = tone;
		clearTimeout(messageTimer);
		messageTimer = setTimeout(() => {
			state.message = "";
		}, 4e3);
	}
	function setSyncMessage(text, tone = "success") {
		state.syncMessage = text || "";
		state.syncMessageTone = text ? tone : "";
		clearTimeout(syncMessageTimer);
		if (text) syncMessageTimer = setTimeout(() => {
			state.syncMessage = "";
			state.syncMessageTone = "";
		}, 3e3);
	}
	async function loadModule(type, fallback) {
		try {
			const res = await api().loadModuleData?.(type);
			return res?.success && res.data != null ? res.data : fallback;
		} catch {
			return fallback;
		}
	}
	async function saveModule(type, data) {
		try {
			await api().saveModuleData?.(type, data);
		} catch {}
	}
	function readStoredKey() {
		try {
			return localStorage.getItem(API_KEY_STORAGE) || "";
		} catch {
			return "";
		}
	}
	function writeStoredKey(key) {
		try {
			if (key) localStorage.setItem(API_KEY_STORAGE, key);
			else localStorage.removeItem(API_KEY_STORAGE);
		} catch {}
	}
	function normalizeError(error) {
		if (error instanceof WeReadError) return error.message;
		return error?.message || "操作失败";
	}
	function applyConnectionError(error) {
		state.connectionError = normalizeError(error);
		if (error instanceof WeReadError && error.kind === "auth") state.connection = "invalid";
	}
	function bookById(id) {
		return state.books.find((book) => String(book.id) === String(id)) || null;
	}
	var activeBook = Vue.computed(() => bookById(state.activeBookId));
	var activeNotes = Vue.computed(() => state.notes[state.activeBookId] || null);
	var filteredBooks = Vue.computed(() => filterBooks(state.books, state.query, state.status));
	var notesStats = Vue.computed(() => activeNotes.value ? countNotes(activeNotes.value) : {
		highlights: 0,
		thoughts: 0,
		bookReviews: 0
	});
	async function load() {
		if (loadPromise) return loadPromise;
		loadPromise = (async () => {
			const [shelf, notes, saved] = await Promise.all([
				loadModule(SHELF_TYPE, null),
				loadModule(NOTES_TYPE, null),
				loadModule(STATE_TYPE, null)
			]);
			const key = readStoredKey();
			state.apiKey = key;
			state.connection = key ? "checking" : "none";
			state.connectionError = "";
			state.syncMessage = "";
			state.syncMessageTone = "";
			state.books = Array.isArray(shelf?.books) ? shelf.books : [];
			state.lastSyncedAt = typeof shelf?.lastSyncedAt === "number" ? shelf.lastSyncedAt : null;
			state.notes = notes && typeof notes === "object" ? notes : {};
			state.imported = saved?.imported && typeof saved.imported === "object" ? saved.imported : {};
			state.loaded = true;
			if (!listenerBound) {
				listenerBound = true;
				window.addEventListener("workspace-changed", onWorkspaceChanged);
			}
		})();
		return loadPromise;
	}
	async function ensureConnection() {
		if (!state.apiKey) {
			state.connection = "none";
			return false;
		}
		if (state.connection === "valid") return true;
		if (connectionPromise) return connectionPromise;
		connectionPromise = (async () => {
			state.connection = "checking";
			state.connectionError = "";
			try {
				await validateApiKey(state.apiKey);
				state.connection = "valid";
				return true;
			} catch (error) {
				state.connection = "none";
				applyConnectionError(error);
				return false;
			}
		})();
		try {
			return await connectionPromise;
		} finally {
			connectionPromise = null;
		}
	}
	async function saveApiKey(key) {
		const value = String(key || "").trim();
		if (!value) return false;
		state.connection = "checking";
		state.connectionError = "";
		try {
			await validateApiKey(value);
			state.apiKey = value;
			writeStoredKey(value);
			state.connection = "valid";
			await sync();
			return true;
		} catch (error) {
			state.connection = "invalid";
			applyConnectionError(error);
			setMessage(normalizeError(error), "error");
			return false;
		}
	}
	async function revalidate() {
		if (!state.apiKey) return false;
		state.connection = "checking";
		state.connectionError = "";
		try {
			await validateApiKey(state.apiKey);
			state.connection = "valid";
			setSyncMessage("连接正常");
			return true;
		} catch (error) {
			applyConnectionError(error);
			setMessage(normalizeError(error), "error");
			return false;
		}
	}
	function disconnect() {
		state.apiKey = "";
		state.connection = "none";
		state.connectionError = "";
		writeStoredKey("");
		setMessage("已断开连接，本地缓存仍保留", "info");
	}
	async function sync() {
		if (!state.apiKey) {
			setMessage("请先填写微信读书 API Key", "error");
			return false;
		}
		if (state.syncing) return false;
		const epoch = workspaceEpoch;
		setSyncMessage("");
		clearTimeout(messageTimer);
		state.message = "";
		state.syncing = true;
		try {
			const shelf = await fetchShelf(state.apiKey);
			if (epoch !== workspaceEpoch) return false;
			state.books = shelf.books;
			state.lastSyncedAt = shelf.lastSyncedAt;
			state.connection = "valid";
			state.connectionError = "";
			await saveModule(SHELF_TYPE, shelf);
			try {
				window.dispatchEvent(new CustomEvent("plugin-book-sources-changed", { detail: { id: "weread" } }));
			} catch {}
			setSyncMessage(`已同步 ${shelf.books.length} 本书`);
			return true;
		} catch (error) {
			applyConnectionError(error);
			setSyncMessage("同步失败", "error");
			setMessage(normalizeError(error), "error");
			return false;
		} finally {
			state.syncing = false;
		}
	}
	async function fetchNotes(bookId, { force = false } = {}) {
		const id = String(bookId);
		if (state.notesLoading[id]) return state.notes[id] || null;
		if (!force && state.notes[id]) return state.notes[id];
		const epoch = workspaceEpoch;
		if (!state.apiKey) {
			setMessage("请先连接微信读书", "error");
			return null;
		}
		state.notesLoading[id] = true;
		state.notesError[id] = "";
		try {
			const notes = await fetchBookNotes(state.apiKey, id);
			if (epoch !== workspaceEpoch) return null;
			const book = bookById(id);
			if (book) notes.book = {
				...notes.book,
				title: notes.book.title || book.title,
				author: notes.book.author || book.author,
				cover: notes.book.cover || book.cover,
				lastRead: book.lastRead,
				webUrl: notes.book.webUrl || book.webUrl
			};
			state.notes[id] = notes;
			await saveModule(NOTES_TYPE, state.notes);
			setMessage("笔记已更新", "success");
			return notes;
		} catch (error) {
			applyConnectionError(error);
			state.notesError[id] = normalizeError(error);
			setMessage(normalizeError(error), "error");
			return null;
		} finally {
			state.notesLoading[id] = false;
		}
	}
	async function openBook(bookId) {
		const id = String(bookId);
		state.view = "book";
		state.activeBookId = id;
		state.message = "";
		if (!state.notes[id]) await fetchNotes(id);
	}
	function backToShelf() {
		state.view = "shelf";
		state.activeBookId = "";
		state.message = "";
	}
	function tagName(tag) {
		return typeof tag === "string" ? tag : tag?.name;
	}
	async function generateId() {
		try {
			const res = await api().generateCardId?.();
			if (res?.success && res.id) return res.id;
		} catch {}
		return `${Date.now()}_${Math.random().toString(36).slice(2, 6)}_000001`;
	}
	async function importBook(bookId) {
		const id = String(bookId);
		if (state.importing[id]) return;
		let notes = state.notes[id];
		if (!notes) notes = await fetchNotes(id);
		const book = bookById(id);
		if (!book || !notes) return;
		const stats = countNotes(notes);
		if (!stats.highlights && !stats.thoughts && !stats.bookReviews) {
			setMessage("这本书还没有划线或想法", "error");
			return;
		}
		state.importing[id] = true;
		try {
			const existingId = state.imported[id];
			let existing = null;
			if (existingId) try {
				const res = await api().loadCard?.(existingId);
				if (res?.success && res.card) existing = res.card;
			} catch {}
			const now = Date.now();
			const title = `${book.title || "微信读书"} - 微信读书笔记`;
			const tags = Array.from(new Set([
				...(existing?.tags || []).map(tagName).filter(Boolean),
				"微信读书",
				"读书笔记"
			]));
			const content = notesToProseMirror(book, notes, title);
			const card = existing ? {
				...existing,
				title,
				content,
				tags,
				updatedAt: now,
				wereadBookId: id,
				wereadImportedAt: now
			} : {
				id: await generateId(),
				type: "note",
				title,
				content,
				tags,
				footnotes: [],
				media: [],
				createdAt: now,
				updatedAt: now,
				wereadBookId: id,
				wereadImportedAt: now
			};
			const result = await api().saveCard?.(card);
			if (!result?.success) throw new Error(result?.error || "保存卡片失败");
			state.imported[id] = card.id;
			await saveModule(STATE_TYPE, { imported: state.imported });
			window.dispatchEvent(new CustomEvent("warehouse-cards-updated", { detail: { structural: true } }));
			setMessage(existing ? "笔记卡片已更新" : "已导入为笔记卡片", "success");
		} catch (error) {
			setMessage(normalizeError(error), "error");
		} finally {
			state.importing[id] = false;
		}
	}
	async function copyBook(bookId) {
		const id = String(bookId);
		const notes = state.notes[id] || await fetchNotes(id);
		const book = bookById(id) || notes?.book;
		if (!book || !notes) return;
		try {
			await navigator.clipboard.writeText(notesToMarkdown(book, notes));
			setMessage("整本笔记已复制为 Markdown", "success");
		} catch {
			setMessage("复制失败，请检查剪贴板权限", "error");
		}
	}
	async function copyText(text) {
		try {
			await navigator.clipboard.writeText(text);
			setMessage("已复制", "success");
		} catch {
			setMessage("复制失败，请检查剪贴板权限", "error");
		}
	}
	async function clearCache() {
		state.books = [];
		state.notes = {};
		state.lastSyncedAt = null;
		state.view = "shelf";
		state.activeBookId = "";
		await Promise.all([saveModule(SHELF_TYPE, {
			books: [],
			lastSyncedAt: null
		}), saveModule(NOTES_TYPE, {})]);
		setMessage("本地缓存已清空", "success");
	}
	async function openExternal(url) {
		if (!url) return;
		try {
			await api().openExternal?.(url);
		} catch {
			window.open(url, "_blank", "noopener,noreferrer");
		}
	}
	function onWorkspaceChanged() {
		workspaceEpoch += 1;
		loadPromise = null;
		state.loaded = false;
		state.view = "shelf";
		state.activeBookId = "";
		state.message = "";
		state.notesError = {};
		state.notesLoading = {};
		state.importing = {};
		load().then(() => {
			if (state.apiKey) ensureConnection();
		});
	}
	function cleanup() {
		clearTimeout(messageTimer);
		clearTimeout(syncMessageTimer);
		if (listenerBound) {
			window.removeEventListener("workspace-changed", onWorkspaceChanged);
			listenerBound = false;
		}
	}
	function useWeReadStore() {
		return {
			state,
			activeBook,
			activeNotes,
			filteredBooks,
			notesStats,
			lastSyncLabel: Vue.computed(() => formatSyncedAt(state.lastSyncedAt)),
			load,
			ensureConnection,
			saveApiKey,
			revalidate,
			disconnect,
			sync,
			fetchNotes,
			openBook,
			backToShelf,
			importBook,
			copyBook,
			copyText,
			clearCache,
			openExternal,
			cleanup,
			API_KEY_URL
		};
	}
	//#endregion
	//#region \0plugin-vue:export-helper
	var _plugin_vue_export_helper_default = (sfc, props) => {
		const target = sfc.__vccOpts || sfc;
		for (const [key, val] of props) target[key] = val;
		return target;
	};
	//#endregion
	//#region src/WeReadBookDetail.vue
	var _hoisted_1$3 = { class: "wr-detail" };
	var _hoisted_2$3 = {
		key: 0,
		class: "wr-empty wr-detail-empty"
	};
	var _hoisted_3$3 = { class: "wr-book-head" };
	var _hoisted_4$3 = { class: "wr-book-top" };
	var _hoisted_5$3 = { class: "wr-detail-cover" };
	var _hoisted_6$3 = { class: "wr-detail-cover-letter" };
	var _hoisted_7$3 = ["src"];
	var _hoisted_8$3 = { class: "wr-book-info" };
	var _hoisted_9$3 = {
		key: 0,
		class: "wr-book-author"
	};
	var _hoisted_10$3 = {
		key: 1,
		class: "wr-book-meta"
	};
	var _hoisted_11$3 = {
		key: 2,
		class: "wr-note-stats"
	};
	var _hoisted_12$3 = { class: "wr-actions" };
	var _hoisted_13$3 = ["disabled"];
	var _hoisted_14$3 = ["disabled"];
	var _hoisted_15$3 = ["disabled"];
	var _hoisted_16$2 = {
		key: 0,
		class: "wr-error"
	};
	var _hoisted_17$2 = {
		key: 1,
		class: "wr-center"
	};
	var _hoisted_18$1 = {
		key: 0,
		class: "wr-book-reviews"
	};
	var _hoisted_19 = { key: 0 };
	var _hoisted_20 = {
		key: 1,
		class: "wr-thought"
	};
	var _hoisted_21 = ["onClick"];
	var _hoisted_22 = {
		key: 1,
		class: "wr-empty"
	};
	var _hoisted_23 = ["disabled"];
	var _hoisted_24 = {
		key: 3,
		class: "wr-empty"
	};
	var _hoisted_25 = ["disabled"];
	var WeReadBookDetail_default = /* @__PURE__ */ _plugin_vue_export_helper_default({
		__name: "WeReadBookDetail",
		props: {
			showBack: {
				type: Boolean,
				default: false
			},
			shelfCollapsed: {
				type: Boolean,
				default: false
			}
		},
		setup(__props) {
			const store = useWeReadStore();
			const { state, activeBook, activeNotes, notesStats } = store;
			const bookTitle = Vue.computed(() => activeBook.value?.title || activeNotes.value?.book?.title || "微信读书");
			const bookAuthor = Vue.computed(() => activeBook.value?.author || activeNotes.value?.book?.author || "");
			const bookLastRead = Vue.computed(() => activeBook.value?.lastRead || activeNotes.value?.book?.lastRead || "");
			const bookWebUrl = Vue.computed(() => activeBook.value?.webUrl || activeNotes.value?.book?.webUrl || "");
			const bookCover = Vue.computed(() => activeBook.value?.cover || activeNotes.value?.book?.cover || "");
			const notesLoadingActive = Vue.computed(() => !!state.notesLoading[String(state.activeBookId)]);
			const importingActive = Vue.computed(() => !!state.importing[String(state.activeBookId)]);
			const importedCardId = Vue.computed(() => state.imported[String(state.activeBookId)] || "");
			const hasNotes = Vue.computed(() => {
				const notes = activeNotes.value;
				return !!(notes && (notes.bookReviews.length || notes.chapters.some((chapter) => chapter.notes.length || chapter.thoughts.length)));
			});
			function hideImage(event) {
				if (event?.target) event.target.style.display = "none";
			}
			function copyNote(note) {
				const text = [note.quote, note.note].filter(Boolean).join("\n\n");
				store.copyText(text);
			}
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1$3, [!Vue.unref(state).activeBookId ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_2$3, [Vue.createElementVNode("p", null, Vue.toDisplayString(__props.shelfCollapsed ? "左侧书架已折叠，点击标题栏左上角按钮展开" : "从左侧选择一本书，查看划线与想法"), 1)])) : (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 1 }, [
					Vue.createElementVNode("div", _hoisted_3$3, [
						__props.showBack ? (Vue.openBlock(), Vue.createElementBlock("button", {
							key: 0,
							type: "button",
							class: "wr-back",
							onClick: _cache[0] || (_cache[0] = ($event) => Vue.unref(store).backToShelf())
						}, " ← 书架 ")) : Vue.createCommentVNode("", true),
						Vue.createElementVNode("div", _hoisted_4$3, [Vue.createElementVNode("span", _hoisted_5$3, [Vue.createElementVNode("span", _hoisted_6$3, Vue.toDisplayString((bookTitle.value || "?").slice(0, 1)), 1), bookCover.value ? (Vue.openBlock(), Vue.createElementBlock("img", {
							key: 0,
							src: bookCover.value,
							alt: "",
							referrerpolicy: "no-referrer",
							onError: hideImage
						}, null, 40, _hoisted_7$3)) : Vue.createCommentVNode("", true)]), Vue.createElementVNode("div", _hoisted_8$3, [
							Vue.createElementVNode("h3", null, Vue.toDisplayString(bookTitle.value), 1),
							bookAuthor.value ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_9$3, Vue.toDisplayString(bookAuthor.value), 1)) : Vue.createCommentVNode("", true),
							bookLastRead.value ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_10$3, "最近阅读：" + Vue.toDisplayString(bookLastRead.value), 1)) : Vue.createCommentVNode("", true),
							Vue.unref(activeNotes) ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_11$3, [Vue.createTextVNode(Vue.toDisplayString(Vue.unref(notesStats).highlights) + " 条划线 · " + Vue.toDisplayString(Vue.unref(notesStats).thoughts) + " 条想法 ", 1), Vue.unref(notesStats).bookReviews ? (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 0 }, [Vue.createTextVNode(" · " + Vue.toDisplayString(Vue.unref(notesStats).bookReviews) + " 条书评 ", 1)], 64)) : Vue.createCommentVNode("", true)])) : Vue.createCommentVNode("", true)
						])]),
						Vue.createElementVNode("div", _hoisted_12$3, [
							Vue.createElementVNode("button", {
								type: "button",
								class: "wr-primary",
								disabled: importingActive.value || !Vue.unref(activeNotes),
								onClick: _cache[1] || (_cache[1] = ($event) => Vue.unref(store).importBook(Vue.unref(state).activeBookId))
							}, Vue.toDisplayString(importedCardId.value ? "更新笔记卡片" : "导入为笔记卡片"), 9, _hoisted_13$3),
							Vue.createElementVNode("button", {
								type: "button",
								class: "wr-secondary",
								disabled: !Vue.unref(activeNotes),
								onClick: _cache[2] || (_cache[2] = ($event) => Vue.unref(store).copyBook(Vue.unref(state).activeBookId))
							}, " 复制全部 ", 8, _hoisted_14$3),
							bookWebUrl.value ? (Vue.openBlock(), Vue.createElementBlock("button", {
								key: 0,
								type: "button",
								class: "wr-secondary",
								onClick: _cache[3] || (_cache[3] = ($event) => Vue.unref(store).openExternal(bookWebUrl.value))
							}, " 在微信读书打开 ")) : Vue.createCommentVNode("", true),
							Vue.createElementVNode("button", {
								type: "button",
								class: "wr-secondary",
								disabled: notesLoadingActive.value,
								onClick: _cache[4] || (_cache[4] = ($event) => Vue.unref(store).fetchNotes(Vue.unref(state).activeBookId, { force: true }))
							}, Vue.toDisplayString(notesLoadingActive.value ? "刷新中…" : "刷新笔记"), 9, _hoisted_15$3)
						])
					]),
					Vue.unref(state).notesError[Vue.unref(state).activeBookId] ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_16$2, Vue.toDisplayString(Vue.unref(state).notesError[Vue.unref(state).activeBookId]), 1)) : Vue.createCommentVNode("", true),
					notesLoadingActive.value && !Vue.unref(activeNotes) ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_17$2, "正在拉取笔记…")) : Vue.unref(activeNotes) ? (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 2 }, [
						Vue.unref(activeNotes).bookReviews.length ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_18$1, [_cache[7] || (_cache[7] = Vue.createElementVNode("h4", null, "书评", -1)), (Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(activeNotes).bookReviews, (review) => {
							return Vue.openBlock(), Vue.createElementBlock("p", { key: review.id }, Vue.toDisplayString(review.text), 1);
						}), 128))])) : Vue.createCommentVNode("", true),
						(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(activeNotes).chapters, (chapter) => {
							return Vue.openBlock(), Vue.createElementBlock("div", {
								key: chapter.key,
								class: "wr-chapter"
							}, [
								Vue.createElementVNode("h4", null, Vue.toDisplayString(chapter.title), 1),
								(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(chapter.notes, (note) => {
									return Vue.openBlock(), Vue.createElementBlock("div", {
										key: note.id,
										class: "wr-note"
									}, [
										note.quote ? (Vue.openBlock(), Vue.createElementBlock("blockquote", _hoisted_19, Vue.toDisplayString(note.quote), 1)) : Vue.createCommentVNode("", true),
										note.note ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_20, Vue.toDisplayString(note.note), 1)) : Vue.createCommentVNode("", true),
										Vue.createElementVNode("button", {
											type: "button",
											class: "wr-copy",
											onClick: ($event) => copyNote(note)
										}, "复制", 8, _hoisted_21)
									]);
								}), 128)),
								(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(chapter.thoughts, (thought, index) => {
									return Vue.openBlock(), Vue.createElementBlock("p", {
										key: "thought-" + index,
										class: "wr-thought wr-thought-loose"
									}, Vue.toDisplayString(thought), 1);
								}), 128))
							]);
						}), 128)),
						!hasNotes.value ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_22, [_cache[8] || (_cache[8] = Vue.createElementVNode("p", null, "这本书还没有划线或想法。", -1)), Vue.createElementVNode("button", {
							type: "button",
							class: "wr-secondary",
							disabled: notesLoadingActive.value,
							onClick: _cache[5] || (_cache[5] = ($event) => Vue.unref(store).fetchNotes(Vue.unref(state).activeBookId, { force: true }))
						}, " 重新拉取 ", 8, _hoisted_23)])) : Vue.createCommentVNode("", true)
					], 64)) : !notesLoadingActive.value ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_24, [_cache[9] || (_cache[9] = Vue.createElementVNode("p", null, "还没有读取到这本书的笔记。", -1)), Vue.createElementVNode("button", {
						type: "button",
						class: "wr-secondary",
						disabled: !Vue.unref(state).apiKey,
						onClick: _cache[6] || (_cache[6] = ($event) => Vue.unref(store).fetchNotes(Vue.unref(state).activeBookId, { force: true }))
					}, " 拉取笔记 ", 8, _hoisted_25)])) : Vue.createCommentVNode("", true)
				], 64))]);
			};
		}
	}, [["__scopeId", "data-v-544f4f5d"]]);
	//#endregion
	//#region src/WeReadShelf.vue
	var _hoisted_1$2 = { class: "wr-shelf" };
	var _hoisted_2$2 = { class: "wr-tools" };
	var _hoisted_3$2 = {
		key: 0,
		class: "wr-count"
	};
	var _hoisted_4$2 = {
		key: 1,
		class: "wr-empty"
	};
	var _hoisted_5$2 = ["disabled"];
	var _hoisted_6$2 = {
		key: 2,
		class: "wr-books"
	};
	var _hoisted_7$2 = ["onClick"];
	var _hoisted_8$2 = { class: "wr-cover" };
	var _hoisted_9$2 = { class: "wr-cover-letter" };
	var _hoisted_10$2 = ["src"];
	var _hoisted_11$2 = { class: "wr-book-main" };
	var _hoisted_12$2 = { class: "wr-book-title" };
	var _hoisted_13$2 = { class: "wr-book-author" };
	var _hoisted_14$2 = { class: "wr-book-meta" };
	var _hoisted_15$2 = { key: 0 };
	var _hoisted_16$1 = { key: 1 };
	var _hoisted_17$1 = { class: "wr-progress" };
	var WeReadShelf_default = /* @__PURE__ */ _plugin_vue_export_helper_default({
		__name: "WeReadShelf",
		setup(__props) {
			const store = useWeReadStore();
			const { state, filteredBooks } = store;
			function statusText(status) {
				return statusLabel(status);
			}
			function hideImage(event) {
				if (event?.target) event.target.style.display = "none";
			}
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1$2, [
					Vue.createElementVNode("div", _hoisted_2$2, [Vue.withDirectives(Vue.createElementVNode("input", {
						"onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => Vue.unref(state).query = $event),
						type: "search",
						placeholder: "搜索书名 / 作者"
					}, null, 512), [[Vue.vModelText, Vue.unref(state).query]]), Vue.withDirectives(Vue.createElementVNode("select", {
						"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => Vue.unref(state).status = $event),
						"aria-label": "筛选"
					}, [..._cache[3] || (_cache[3] = [Vue.createStaticVNode("<option value=\"all\" data-v-b3c0e6bd>全部</option><option value=\"reading\" data-v-b3c0e6bd>在读</option><option value=\"finished\" data-v-b3c0e6bd>读完</option><option value=\"unread\" data-v-b3c0e6bd>未开始</option><option value=\"notes\" data-v-b3c0e6bd>有笔记</option>", 5)])], 512), [[Vue.vModelSelect, Vue.unref(state).status]])]),
					Vue.unref(state).books.length ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_3$2, "显示 " + Vue.toDisplayString(Vue.unref(filteredBooks).length) + " 本", 1)) : Vue.createCommentVNode("", true),
					Vue.unref(filteredBooks).length === 0 ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_4$2, [Vue.createElementVNode("p", null, Vue.toDisplayString(Vue.unref(state).books.length ? "没有符合条件的书" : "书架还是空的"), 1), Vue.unref(state).apiKey ? (Vue.openBlock(), Vue.createElementBlock("button", {
						key: 0,
						type: "button",
						class: "wr-secondary",
						disabled: Vue.unref(state).syncing,
						onClick: _cache[2] || (_cache[2] = ($event) => Vue.unref(store).sync())
					}, " 立即同步 ", 8, _hoisted_5$2)) : Vue.createCommentVNode("", true)])) : (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_6$2, [(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(filteredBooks), (book) => {
						return Vue.openBlock(), Vue.createElementBlock("button", {
							key: book.id,
							type: "button",
							class: Vue.normalizeClass(["wr-book", { active: String(book.id) === String(Vue.unref(state).activeBookId) }]),
							onClick: ($event) => Vue.unref(store).openBook(book.id)
						}, [Vue.createElementVNode("span", _hoisted_8$2, [Vue.createElementVNode("span", _hoisted_9$2, Vue.toDisplayString((book.title || "?").slice(0, 1)), 1), book.cover ? (Vue.openBlock(), Vue.createElementBlock("img", {
							key: 0,
							src: book.cover,
							alt: "",
							referrerpolicy: "no-referrer",
							loading: "lazy",
							onError: hideImage
						}, null, 40, _hoisted_10$2)) : Vue.createCommentVNode("", true)]), Vue.createElementVNode("span", _hoisted_11$2, [
							Vue.createElementVNode("span", _hoisted_12$2, Vue.toDisplayString(book.title), 1),
							Vue.createElementVNode("span", _hoisted_13$2, Vue.toDisplayString(book.author || "未知作者"), 1),
							Vue.createElementVNode("span", _hoisted_14$2, [
								Vue.createElementVNode("span", null, Vue.toDisplayString(statusText(book.status)), 1),
								Vue.createElementVNode("span", null, Vue.toDisplayString(book.notes) + " 划线", 1),
								book.reviews ? (Vue.openBlock(), Vue.createElementBlock("span", _hoisted_15$2, Vue.toDisplayString(book.reviews) + " 想法", 1)) : Vue.createCommentVNode("", true),
								book.archive ? (Vue.openBlock(), Vue.createElementBlock("span", _hoisted_16$1, Vue.toDisplayString(book.archive), 1)) : Vue.createCommentVNode("", true)
							]),
							Vue.createElementVNode("span", _hoisted_17$1, [Vue.createElementVNode("span", { style: Vue.normalizeStyle({ width: Math.max(0, Math.min(100, book.progress)) + "%" }) }, null, 4)])
						])], 10, _hoisted_7$2);
					}), 128))]))
				]);
			};
		}
	}, [["__scopeId", "data-v-b3c0e6bd"]]);
	//#endregion
	//#region src/WeReadPanel.vue
	var _hoisted_1$1 = {
		key: 0,
		class: "wr-center"
	};
	var _hoisted_2$1 = {
		key: 0,
		class: "wr-body wr-connect"
	};
	var _hoisted_3$1 = { class: "wr-steps" };
	var _hoisted_4$1 = ["disabled"];
	var _hoisted_5$1 = ["disabled"];
	var _hoisted_6$1 = {
		key: 0,
		class: "wr-error"
	};
	var _hoisted_7$1 = { class: "wr-header" };
	var _hoisted_8$1 = { class: "wr-header-left" };
	var _hoisted_9$1 = ["title", "aria-label"];
	var _hoisted_10$1 = {
		key: 0,
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": "2",
		"stroke-linecap": "round",
		"stroke-linejoin": "round",
		"aria-hidden": "true"
	};
	var _hoisted_11$1 = {
		key: 1,
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": "2",
		"stroke-linecap": "round",
		"stroke-linejoin": "round",
		"aria-hidden": "true"
	};
	var _hoisted_12$1 = { class: "wr-header-center" };
	var _hoisted_13$1 = { class: "wr-header-stats" };
	var _hoisted_14$1 = { class: "wr-header-right" };
	var _hoisted_15$1 = ["disabled"];
	var _hoisted_16 = {
		key: 0,
		class: "wr-split"
	};
	var _hoisted_17 = { class: "wr-left" };
	var _hoisted_18 = {
		key: 1,
		class: "wr-body wr-single"
	};
	var WeReadPanel_default = /* @__PURE__ */ _plugin_vue_export_helper_default({
		__name: "WeReadPanel",
		props: { mode: {
			type: String,
			default: "split"
		} },
		setup(__props) {
			const props = __props;
			const store = useWeReadStore();
			const { state, lastSyncLabel } = store;
			const keyInput = Vue.ref("");
			const saving = Vue.ref(false);
			const rootRef = Vue.ref(null);
			const leftCollapsed = Vue.ref(false);
			const splitLayout = Vue.computed(() => props.mode !== "compact");
			const syncLabel = Vue.computed(() => {
				if (state.syncing) return "同步中…";
				return state.syncMessage || "同步";
			});
			let activated = false;
			let observer = null;
			async function activate() {
				if (activated) return;
				activated = true;
				await store.load();
				const ok = await store.ensureConnection();
				const stale = !state.lastSyncedAt || Date.now() - Number(state.lastSyncedAt) > 1800 * 1e3;
				if (ok && stale && !state.syncing) store.sync();
			}
			async function connect() {
				if (saving.value) return;
				saving.value = true;
				try {
					if (await store.saveApiKey(keyInput.value)) keyInput.value = "";
				} finally {
					saving.value = false;
				}
			}
			Vue.onMounted(() => {
				if (!rootRef.value || typeof IntersectionObserver === "undefined") {
					activate();
					return;
				}
				observer = new IntersectionObserver((entries) => {
					if (!entries.some((entry) => entry.isIntersecting)) return;
					observer?.disconnect();
					observer = null;
					activate();
				}, { threshold: .01 });
				observer.observe(rootRef.value);
			});
			Vue.onBeforeUnmount(() => {
				observer?.disconnect();
				observer = null;
			});
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", {
					ref_key: "rootRef",
					ref: rootRef,
					class: "wr-root"
				}, [!Vue.unref(state).loaded ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1$1, "加载中…")) : (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 1 }, [!Vue.unref(state).apiKey || Vue.unref(state).connection === "invalid" ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_2$1, [
					_cache[6] || (_cache[6] = Vue.createElementVNode("div", { class: "wr-connect-icon" }, "书", -1)),
					_cache[7] || (_cache[7] = Vue.createElementVNode("h2", { class: "wr-connect-title" }, "连接微信读书", -1)),
					_cache[8] || (_cache[8] = Vue.createElementVNode("p", { class: "wr-connect-desc" }, " 在微信读书「AI 技能」页复制 API Key，粘贴到这里。校验通过后会自动同步一次书架。 ", -1)),
					Vue.createElementVNode("ol", _hoisted_3$1, [Vue.createElementVNode("li", null, [_cache[4] || (_cache[4] = Vue.createElementVNode("span", null, "1", -1)), Vue.createElementVNode("button", {
						type: "button",
						class: "wr-link",
						onClick: _cache[0] || (_cache[0] = ($event) => Vue.unref(store).openExternal(Vue.unref(store).API_KEY_URL))
					}, " 打开微信读书获取页 ")]), _cache[5] || (_cache[5] = Vue.createElementVNode("li", null, [Vue.createElementVNode("span", null, "2"), Vue.createTextVNode("复制 API Key，粘贴到下方")], -1))]),
					Vue.createElementVNode("form", {
						class: "wr-connect-form",
						onSubmit: Vue.withModifiers(connect, ["prevent"])
					}, [Vue.withDirectives(Vue.createElementVNode("input", {
						"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => keyInput.value = $event),
						type: "password",
						autocomplete: "off",
						placeholder: "粘贴微信读书 API Key",
						disabled: saving.value
					}, null, 8, _hoisted_4$1), [[Vue.vModelText, keyInput.value]]), Vue.createElementVNode("button", {
						type: "submit",
						class: "wr-primary",
						disabled: saving.value || !keyInput.value.trim()
					}, Vue.toDisplayString(saving.value ? "校验中…" : "连接并同步"), 9, _hoisted_5$1)], 32),
					Vue.unref(state).connectionError ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_6$1, Vue.toDisplayString(Vue.unref(state).connectionError), 1)) : Vue.createCommentVNode("", true),
					_cache[9] || (_cache[9] = Vue.createElementVNode("p", { class: "wr-hint" }, "API Key 等同于账号凭证，只保存在本机，不会随工作空间同步。", -1))
				])) : (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 1 }, [Vue.createElementVNode("div", _hoisted_7$1, [
					Vue.createElementVNode("div", _hoisted_8$1, [splitLayout.value ? (Vue.openBlock(), Vue.createElementBlock("button", {
						key: 0,
						type: "button",
						class: "wr-icon-btn",
						title: leftCollapsed.value ? "展开书架" : "折叠书架",
						"aria-label": leftCollapsed.value ? "展开书架" : "折叠书架",
						onClick: _cache[2] || (_cache[2] = ($event) => leftCollapsed.value = !leftCollapsed.value)
					}, [!leftCollapsed.value ? (Vue.openBlock(), Vue.createElementBlock("svg", _hoisted_10$1, [..._cache[10] || (_cache[10] = [Vue.createElementVNode("path", { d: "M11 17l-5-5 5-5M18 17l-5-5 5-5" }, null, -1)])])) : (Vue.openBlock(), Vue.createElementBlock("svg", _hoisted_11$1, [..._cache[11] || (_cache[11] = [Vue.createElementVNode("path", { d: "M13 17l5-5-5-5M6 17l5-5-5-5" }, null, -1)])]))], 8, _hoisted_9$1)) : Vue.createCommentVNode("", true)]),
					Vue.createElementVNode("div", _hoisted_12$1, [_cache[12] || (_cache[12] = Vue.createElementVNode("h2", null, "微信读书", -1)), Vue.createElementVNode("span", _hoisted_13$1, Vue.toDisplayString(Vue.unref(state).books.length) + " 本 · " + Vue.toDisplayString(Vue.unref(lastSyncLabel)), 1)]),
					Vue.createElementVNode("div", _hoisted_14$1, [Vue.createElementVNode("button", {
						type: "button",
						class: Vue.normalizeClass(["wr-secondary", Vue.unref(state).syncMessage ? "is-" + Vue.unref(state).syncMessageTone : ""]),
						disabled: Vue.unref(state).syncing || !Vue.unref(state).apiKey,
						onClick: _cache[3] || (_cache[3] = ($event) => Vue.unref(store).sync())
					}, Vue.toDisplayString(syncLabel.value), 11, _hoisted_15$1), Vue.unref(state).message ? (Vue.openBlock(), Vue.createElementBlock("div", {
						key: 0,
						class: Vue.normalizeClass(["wr-sync-tip", "is-" + Vue.unref(state).messageTone])
					}, Vue.toDisplayString(Vue.unref(state).message), 3)) : Vue.createCommentVNode("", true)])
				]), splitLayout.value ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_16, [Vue.withDirectives(Vue.createElementVNode("div", _hoisted_17, [Vue.createVNode(WeReadShelf_default)], 512), [[Vue.vShow, !leftCollapsed.value]]), Vue.createVNode(WeReadBookDetail_default, {
					class: "wr-right",
					"shelf-collapsed": leftCollapsed.value
				}, null, 8, ["shelf-collapsed"])])) : (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_18, [Vue.unref(state).view === "shelf" ? (Vue.openBlock(), Vue.createBlock(WeReadShelf_default, { key: 0 })) : (Vue.openBlock(), Vue.createBlock(WeReadBookDetail_default, {
					key: 1,
					"show-back": true
				}))]))], 64))], 64))], 512);
			};
		}
	}, [["__scopeId", "data-v-a3346abe"]]);
	//#endregion
	//#region src/location.js
	var STORAGE_KEY = "moozi:weread:location";
	var LOCATION_OPTIONS = [
		{
			value: "titleBar",
			label: "标题栏（主面板）"
		},
		{
			value: "rightPanel",
			label: "右侧栏"
		},
		{
			value: "both",
			label: "标题栏 + 右侧栏"
		}
	];
	function normalizeLocation(value) {
		if (value === "rightPanel" || value === "both") return value;
		return "titleBar";
	}
	/** 把位置偏好拆成两个入口是否显示 */
	function locationFlags(value) {
		const location = normalizeLocation(value);
		return {
			titleBar: location !== "rightPanel",
			rightPanel: location !== "titleBar"
		};
	}
	function getPreferredLocation() {
		try {
			return normalizeLocation(localStorage.getItem(STORAGE_KEY));
		} catch {
			return "titleBar";
		}
	}
	function setPreferredLocation(value) {
		const location = normalizeLocation(value);
		try {
			localStorage.setItem(STORAGE_KEY, location);
		} catch {}
		window.dispatchEvent(new CustomEvent("weread:location-changed", { detail: { location } }));
		return location;
	}
	//#endregion
	//#region src/WeReadSettings.vue
	var _hoisted_1 = { class: "wr-settings" };
	var _hoisted_2 = { class: "wr-settings-head" };
	var _hoisted_3 = { class: "wr-settings-sub" };
	var _hoisted_4 = ["disabled"];
	var _hoisted_5 = {
		key: 0,
		class: "wr-error"
	};
	var _hoisted_6 = {
		key: 2,
		class: "wr-steps"
	};
	var _hoisted_7 = ["disabled"];
	var _hoisted_8 = ["disabled"];
	var _hoisted_9 = ["disabled"];
	var _hoisted_10 = {
		key: 4,
		class: "wr-key-row"
	};
	var _hoisted_11 = { class: "wr-key" };
	var _hoisted_12 = { class: "wr-location" };
	var _hoisted_13 = { class: "wr-location-options" };
	var _hoisted_14 = [
		"value",
		"checked",
		"onChange"
	];
	var _hoisted_15 = { class: "wr-settings-foot" };
	var WeReadSettings_default = /* @__PURE__ */ _plugin_vue_export_helper_default({
		__name: "WeReadSettings",
		setup(__props) {
			const store = useWeReadStore();
			const { state, lastSyncLabel } = store;
			const editing = Vue.ref(false);
			const draft = Vue.ref("");
			const saving = Vue.ref(false);
			const confirmClear = Vue.ref(false);
			const location = Vue.ref(getPreferredLocation());
			const statusText = Vue.computed(() => {
				if (!state.apiKey) return "未连接";
				if (state.connection === "valid") return "已连接";
				if (state.connection === "checking") return "验证中…";
				if (state.connection === "invalid") return "连接已失效";
				return "待验证";
			});
			const maskedKey = Vue.computed(() => {
				const key = state.apiKey || "";
				if (!key) return "";
				if (key.length <= 8) return "•".repeat(Math.max(key.length, 8));
				return `${"•".repeat(8)}${key.slice(-4)}`;
			});
			function startEdit() {
				editing.value = true;
				draft.value = "";
				confirmClear.value = false;
			}
			function cancelEdit() {
				editing.value = false;
				draft.value = "";
			}
			async function save() {
				if (saving.value) return;
				saving.value = true;
				try {
					if (await store.saveApiKey(draft.value)) {
						editing.value = false;
						draft.value = "";
					}
				} finally {
					saving.value = false;
				}
			}
			function onLocationChange(value) {
				location.value = setPreferredLocation(value);
			}
			function onClear() {
				if (!confirmClear.value) {
					confirmClear.value = true;
					return;
				}
				confirmClear.value = false;
				store.clearCache();
			}
			Vue.onMounted(async () => {
				await store.load();
				store.ensureConnection();
			});
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1, [
					Vue.createElementVNode("div", _hoisted_2, [Vue.createElementVNode("div", null, [_cache[4] || (_cache[4] = Vue.createElementVNode("p", { class: "wr-settings-title" }, "账号与连接", -1)), Vue.createElementVNode("p", _hoisted_3, [
						Vue.createTextVNode(Vue.toDisplayString(statusText.value) + " ", 1),
						Vue.unref(state).books.length ? (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 0 }, [Vue.createTextVNode(" · 已缓存 " + Vue.toDisplayString(Vue.unref(state).books.length) + " 本", 1)], 64)) : Vue.createCommentVNode("", true),
						Vue.unref(state).lastSyncedAt ? (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 1 }, [Vue.createTextVNode(" · " + Vue.toDisplayString(Vue.unref(lastSyncLabel)), 1)], 64)) : Vue.createCommentVNode("", true)
					])]), Vue.unref(state).apiKey && !editing.value ? (Vue.openBlock(), Vue.createElementBlock("button", {
						key: 0,
						type: "button",
						class: "wr-btn",
						disabled: Vue.unref(state).connection === "checking",
						onClick: _cache[0] || (_cache[0] = ($event) => Vue.unref(store).revalidate())
					}, Vue.toDisplayString(Vue.unref(state).connection === "checking" ? "验证中…" : "重新验证"), 9, _hoisted_4)) : Vue.createCommentVNode("", true)]),
					Vue.unref(state).connectionError ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_5, Vue.toDisplayString(Vue.unref(state).connectionError), 1)) : Vue.createCommentVNode("", true),
					Vue.unref(state).message ? (Vue.openBlock(), Vue.createElementBlock("p", {
						key: 1,
						class: Vue.normalizeClass(["wr-message", "is-" + Vue.unref(state).messageTone])
					}, Vue.toDisplayString(Vue.unref(state).message), 3)) : Vue.createCommentVNode("", true),
					!Vue.unref(state).apiKey || editing.value ? (Vue.openBlock(), Vue.createElementBlock("ol", _hoisted_6, [Vue.createElementVNode("li", null, [Vue.createElementVNode("button", {
						type: "button",
						class: "wr-link",
						onClick: _cache[1] || (_cache[1] = ($event) => Vue.unref(store).openExternal(Vue.unref(store).API_KEY_URL))
					}, " 打开微信读书 AI 技能页 ")]), _cache[5] || (_cache[5] = Vue.createElementVNode("li", null, "复制 API Key，粘贴到下方并保存。", -1))])) : Vue.createCommentVNode("", true),
					!Vue.unref(state).apiKey || editing.value ? (Vue.openBlock(), Vue.createElementBlock("form", {
						key: 3,
						class: "wr-form",
						onSubmit: Vue.withModifiers(save, ["prevent"])
					}, [
						Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => draft.value = $event),
							type: "password",
							autocomplete: "off",
							placeholder: "粘贴微信读书 API Key",
							disabled: saving.value
						}, null, 8, _hoisted_7), [[Vue.vModelText, draft.value]]),
						Vue.createElementVNode("button", {
							type: "submit",
							class: "wr-btn wr-btn-primary",
							disabled: saving.value || !draft.value.trim()
						}, Vue.toDisplayString(saving.value ? "校验中…" : "保存并同步"), 9, _hoisted_8),
						editing.value ? (Vue.openBlock(), Vue.createElementBlock("button", {
							key: 0,
							type: "button",
							class: "wr-btn",
							disabled: saving.value,
							onClick: cancelEdit
						}, " 取消 ", 8, _hoisted_9)) : Vue.createCommentVNode("", true)
					], 32)) : (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_10, [
						Vue.createElementVNode("code", _hoisted_11, Vue.toDisplayString(maskedKey.value), 1),
						Vue.createElementVNode("button", {
							type: "button",
							class: "wr-btn",
							onClick: startEdit
						}, "更换"),
						Vue.createElementVNode("button", {
							type: "button",
							class: "wr-btn wr-btn-danger",
							onClick: _cache[3] || (_cache[3] = ($event) => Vue.unref(store).disconnect())
						}, " 断开 ")
					])),
					Vue.createElementVNode("div", _hoisted_12, [_cache[6] || (_cache[6] = Vue.createElementVNode("p", { class: "wr-location-title" }, "显示位置", -1)), Vue.createElementVNode("div", _hoisted_13, [(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(LOCATION_OPTIONS), (option) => {
						return Vue.openBlock(), Vue.createElementBlock("label", {
							key: option.value,
							class: "wr-location-option"
						}, [Vue.createElementVNode("input", {
							type: "radio",
							name: "weread-location",
							value: option.value,
							checked: location.value === option.value,
							onChange: ($event) => onLocationChange(option.value)
						}, null, 40, _hoisted_14), Vue.createElementVNode("span", null, Vue.toDisplayString(option.label), 1)]);
					}), 128))])]),
					Vue.createElementVNode("div", _hoisted_15, [Vue.createElementVNode("button", {
						type: "button",
						class: Vue.normalizeClass(["wr-btn", { "wr-btn-danger": confirmClear.value }]),
						onClick: onClear
					}, Vue.toDisplayString(confirmClear.value ? "确认清空书架与笔记缓存" : "清空本地缓存"), 3), _cache[7] || (_cache[7] = Vue.createElementVNode("span", { class: "wr-hint" }, "不会删除已导入的笔记卡片", -1))]),
					_cache[8] || (_cache[8] = Vue.createElementVNode("p", { class: "wr-hint wr-hint-block" }, " API Key 等同于账号凭证，只保存在本机；书架与笔记缓存在当前工作空间，离线可看。 ", -1))
				]);
			};
		}
	}, [["__scopeId", "data-v-edae6070"]]);
	//#endregion
	//#region src/main.js
	var ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 48 48\" style=\"display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden\"><image width=\"48\" height=\"48\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAACzVBMVEU2qP/p8PYypf48qv8zpv80qP8nov85qf8vpf8so/8oov/o7/Uwpv7n7vQ1p/87qf8pov/q8fctpP/r8vgqo/4qo/8upP4vpv/D4vs4qP/t9Pzq8fglof/x9fswpv8mof84qf82p/8loP8uo/8ro/8tpP7x9fo7qf48qv7q8fkupP/r8/win//y9vzs9Pzq8fonof8fnv8po//w9fw2qf/D4vwdnv8to/8vpP8wpf8xpv/s8/wcnf9KsP7u9Pz09/z3+Pzq8/zQ6Pz7+vw7qv44qP44p/85qP8oof/p8flpvf319/nq8vgioP/n8Pfm8Pjz9Pfw9Pdku/3x9vzu9fz2+Pwxpf/p8/zc7fwxpv5guf4ypv7v9fzz9/zp8v3C4vw7qv86qv86qf8rpP8qov7x9fnA4Pvy9fm33vzy9fvp8fi43fsqov++4f2/4Psro/6W0P1Qsv/z9fojoP+o1/uh1PyPzPzu8/wjn/6p1vzz9fnr8vyOzP3I5Pz7+fw1p/31+Pwlov/o8fm+4P2f0/35+PlLsP42p/4wpP9Frf76+fyUz/3j7/0hn/+X0P0gnv/4+Pobnf4Ym/9ywP9lvP3t9P38+vya0f7t8vgcnP/o8fhuv/0enf8koP5Erv3f7vm03f329/zg7vrr9PzJ5P1Erv7s8vmY0f3o7/Ymov/r8fWi1vz49/goof7r8fai1Pze7Pkcnv/59/je7fpGrv13wv5Grv4koP/m8Pmy2/rl8Pkenv6z2/pJr//19/xQsv3Y6/wvpP7a7Pwwpf43qP/D4v0yp/7l8Pwmof5euf+43fzz9vzP5/3u9Pvx9/wso/5iuf75+fzc7Pyh1P1Drf9ct/7w9vug1f1Wtf+c0v5pvf/k8Pyt2v09qv6b0f5StP+FyP1duP77+fsspP/w9f1Lsf7i8P2Hyf7v9fvO6P0upf8ypv/4+PzQ6P3E4/x7ADLJAAAACXBIWXMAAAsTAAALEwEAmpwYAAAC4UlEQVR42r2P9V/icBzGvyfekOmd3M6hwHAgioKAAieg2N3ded3d3d3d3d3d3d3dXX/DfTdA8QR0v/je9tnzfZ7P8xoAFkMAKyiIxQqEFwXUgdSJlciq59O0T6QLnnbpYMfrSE/AZkgzFFL4fHESn0IsTqFnMj8ZTjaUfLOfxBZDQ0yHYtAO1NEU3QxIbJREYqPNEfWSmI8W3ZohoCVDmBdcGcK84FKLq4sd3cC0KTQN4MEQ4OvtTd/UqNPmM609KiqulpVZd7yBm3PCf30iCYLEIyIsRiMFX0zp+a78/vPHJLe4KYUIlP2tpvpjwtPbL6LI4sYL4dovf38nVJbECR4kPHyJ0r8K8NzceBT0tNVG44V7b37Emv58/SyIi38VU33jejgMQAAvQCrFsAA4pVBDhWGYlMeTGgyXlG+Lvsf/fH839jX2SBVzxRjAU0gB5hAF53J81Z3SD89UVTVPbt6KvlZ+LBzDAMchCr9zFwtMukpdtFpXqFMHq46sns7hOCuEnjmvMqkFFNFqgbpwkcbotMAxoGFngwUWTLrSqaSCKnTicPz9qZweFk0rLGuVaom1UDJzshLu+4POXk5Ysy0mblMwRD1s7KRpaD9oAZyL41z44Dg9LNp6nrdsacGGovGxqlFDxhH+lAm4zjCsmDt71vrNY/r0HzCc7E1bAHUGgi/esnBBqJc+chDCNVsAcU7kHBxHEK0WtRqNFbRahP5ULYAg/CAEdRMQkghFUhGERHbAJxVFJpAkFdAxteD3/38IJZR6DYKSEBTR6JWwX38B+NgQFta114jR6WuVGi7c12TNSB86uHvfMNsVHyASiWQykZkuMlm3kRnz1+2LityDHojatXFKxsAeMpE1pjeBUCgMkQvNyIXykJC0lVsP7s8/pc8/tHv5xLSeQrk8RGgFboK2DcnMyTt++OjJvJxMOyFoY4/s3NMncrPtRqCFffbudBA4Kmx3d1RwZwhoxZB/z1rday+Tj7EAAAAASUVORK5CYII=\"/></svg>";
	var store = useWeReadStore();
	if (typeof window.registerBookSource === "function") window.registerBookSource({
		id: "weread",
		label: "微信读书",
		listBooks: async () => {
			await store.load();
			if (!store.state.apiKey) return [];
			return store.state.books.map((book) => ({
				id: book.id,
				title: book.title,
				author: book.author,
				cover: book.cover,
				webUrl: book.webUrl,
				progress: book.progress,
				status: book.status
			}));
		}
	});
	var MODULES = {
		titleBar: {
			key: "weread",
			location: "titleBar",
			component: {
				name: "WeReadTitleBarView",
				render: () => Vue.h(WeReadPanel_default, { mode: "split" })
			}
		},
		rightPanel: {
			key: "weread-side",
			location: "rightPanel",
			component: {
				name: "WeReadRightPanelView",
				render: () => Vue.h(WeReadPanel_default, { mode: "compact" })
			}
		}
	};
	var registered = {
		titleBar: false,
		rightPanel: false
	};
	function registerModule(side) {
		const module = MODULES[side];
		window.registerPluginModule({
			key: module.key,
			label: "微信读书",
			icon: ICON,
			location: module.location,
			component: module.component,
			settingsComponent: WeReadSettings_default
		});
		registered[side] = true;
	}
	function unregisterModule(side) {
		window.unregisterPluginModule?.(MODULES[side].key);
		registered[side] = false;
	}
	function applyLocation(value) {
		const flags = locationFlags(value);
		for (const side of ["titleBar", "rightPanel"]) if (flags[side] && !registered[side]) registerModule(side);
		else if (!flags[side] && registered[side]) unregisterModule(side);
	}
	var currentLocation = getPreferredLocation();
	applyLocation(currentLocation);
	function onLocationChanged(event) {
		const next = normalizeLocation(event.detail?.location);
		if (next === currentLocation) return;
		currentLocation = next;
		applyLocation(next);
	}
	window.addEventListener("weread:location-changed", onLocationChanged);
	if (window.registerPluginCleanup) window.registerPluginCleanup(() => {
		window.removeEventListener("weread:location-changed", onLocationChanged);
		unregisterModule("titleBar");
		unregisterModule("rightPanel");
		store.cleanup();
	});
	console.log(`[WeRead] 插件已注册（${currentLocation}）`);
	//#endregion
})();
