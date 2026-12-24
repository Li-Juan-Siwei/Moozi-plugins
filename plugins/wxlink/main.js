(function() {
	// \0rolldown/runtime.js
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod, mod.exports), cb = null), mod.exports);
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
				desc = __getOwnPropDesc(from, key);
				__defProp(to, key, {
					get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
					enumerable: !desc || desc.enumerable
				});
			}
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));
	// src/transport.js
	/** Host-backed HTTP transport: every request goes through the main process
	*  (`s3HttpRequest`) so the plugin is not blocked by CORS and can set the
	*  iLink auth headers. Requested bodies/responses cross IPC as base64. */
	var HttpError = class extends Error {
		constructor(message, status = 0, timeout = false) {
			super(message);
			this.name = "HttpError";
			this.status = status;
			this.timeout = timeout;
		}
	};
	function bytesToBase64(bytes) {
		const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
		let binary = "";
		const CHUNK = 32768;
		for (let i = 0; i < view.length; i += CHUNK) binary += String.fromCharCode.apply(null, view.subarray(i, i + CHUNK));
		return btoa(binary);
	}
	function base64ToBytes(base64) {
		const binary = atob(String(base64 || ""));
		const out = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
		return out;
	}
	function utf8ToBase64(text) {
		return bytesToBase64(new TextEncoder().encode(String(text)));
	}
	function bodyText(res) {
		return new TextDecoder().decode(res.body);
	}
	function bodyJson(res) {
		return JSON.parse(bodyText(res));
	}
	function normalizeHeaders(headers) {
		const out = {};
		if (!headers || typeof headers !== "object") return out;
		for (const [key, value] of Object.entries(headers)) out[String(key).toLowerCase()] = value;
		return out;
	}
	function timeoutLike(message) {
		return /timeout|timed out|abort|UND_ERR|ETIMEDOUT/i.test(message);
	}
	/** `api` is the permission-filtered window.electronAPI. Injectable for tests. */
	function createHostTransport(api) {
		if (!api || typeof api.s3HttpRequest !== "function") throw new Error("当前宿主不支持网络请求");
		async function request(method, url, headers, body, timeoutMs = 6e4) {
			const payload = {
				method,
				url,
				headers: headers || {},
				timeoutMs
			};
			if (body !== void 0) payload.bodyBase64 = typeof body === "string" ? utf8ToBase64(body) : bytesToBase64(new Uint8Array(body));
			const res = await api.s3HttpRequest(payload);
			if (!res || res.error) {
				const message = String(res?.error || "request failed");
				throw new HttpError(message, 0, timeoutLike(message));
			}
			return {
				status: Number(res.status) || 0,
				headers: normalizeHeaders(res.headers),
				body: base64ToBytes(res.bodyBase64 || "")
			};
		}
		return {
			get: (url, headers, timeoutMs) => request("GET", url, headers, void 0, timeoutMs),
			post: (url, headers, body, timeoutMs) => request("POST", url, headers, body, timeoutMs)
		};
	}
	// src/constants.js
	var ILINK_DEFAULT_BASE = "https://ilinkai.weixin.qq.com";
	var CDN_BASE = "https://novac2c.cdn.weixin.qq.com/c2c";
	var CHANNEL_VERSION = "moozi-wxlink/0.1";
	var AUTH_STORAGE_KEY = "moozi:wxlink:auth";
	var OUTBOX_STORAGE_KEY = "moozi:wxlink:outbox";
	var SETTINGS_DATA_TYPE = "settings";
	var DEFAULT_TAG = "微信";
	var MAX_TEXT_CHARS = 3800;
	var DEDUP_LIMIT = 1e3;
	/*! MIT License. Copyright 2015-2018 Richard Moore <me@ricmoo.com>. See LICENSE.txt. */
	// src/vendor/silk.js
	var import_aes_js = /* @__PURE__ */ __toESM((/* @__PURE__ */ __commonJSMin(((exports, module, this$1) => {
		var define;
		(function(root) {
			"use strict";
			function checkInt(value) {
				return parseInt(value) === value;
			}
			function checkInts(arrayish) {
				if (!checkInt(arrayish.length)) return false;
				for (var i = 0; i < arrayish.length; i++) if (!checkInt(arrayish[i]) || arrayish[i] < 0 || arrayish[i] > 255) return false;
				return true;
			}
			function coerceArray(arg, copy) {
				if (arg.buffer && arg.name === "Uint8Array") {
					if (copy) {
						if (arg.slice) arg = arg.slice();
						else arg = Array.prototype.slice.call(arg);
					}
					return arg;
				}
				if (Array.isArray(arg)) {
					if (!checkInts(arg)) throw new Error("Array contains invalid value: " + arg);
					return new Uint8Array(arg);
				}
				if (checkInt(arg.length) && checkInts(arg)) return new Uint8Array(arg);
				throw new Error("unsupported array-like object");
			}
			function createArray(length) {
				return new Uint8Array(length);
			}
			function copyArray(sourceArray, targetArray, targetStart, sourceStart, sourceEnd) {
				if (sourceStart != null || sourceEnd != null) {
					if (sourceArray.slice) sourceArray = sourceArray.slice(sourceStart, sourceEnd);
					else sourceArray = Array.prototype.slice.call(sourceArray, sourceStart, sourceEnd);
				}
				targetArray.set(sourceArray, targetStart);
			}
			var convertUtf8 = (function() {
				function toBytes(text) {
					var result = [], i = 0;
					text = encodeURI(text);
					while (i < text.length) {
						var c = text.charCodeAt(i++);
						if (c === 37) {
							result.push(parseInt(text.substr(i, 2), 16));
							i += 2;
						} else result.push(c);
					}
					return coerceArray(result);
				}
				function fromBytes(bytes) {
					var result = [], i = 0;
					while (i < bytes.length) {
						var c = bytes[i];
						if (c < 128) {
							result.push(String.fromCharCode(c));
							i++;
						} else if (c > 191 && c < 224) {
							result.push(String.fromCharCode((c & 31) << 6 | bytes[i + 1] & 63));
							i += 2;
						} else {
							result.push(String.fromCharCode((c & 15) << 12 | (bytes[i + 1] & 63) << 6 | bytes[i + 2] & 63));
							i += 3;
						}
					}
					return result.join("");
				}
				return {
					toBytes,
					fromBytes
				};
			})();
			var convertHex = (function() {
				function toBytes(text) {
					var result = [];
					for (var i = 0; i < text.length; i += 2) result.push(parseInt(text.substr(i, 2), 16));
					return result;
				}
				var Hex = "0123456789abcdef";
				function fromBytes(bytes) {
					var result = [];
					for (var i = 0; i < bytes.length; i++) {
						var v = bytes[i];
						result.push(Hex[(v & 240) >> 4] + Hex[v & 15]);
					}
					return result.join("");
				}
				return {
					toBytes,
					fromBytes
				};
			})();
			var numberOfRounds = {
				16: 10,
				24: 12,
				32: 14
			};
			var rcon = [
				1,
				2,
				4,
				8,
				16,
				32,
				64,
				128,
				27,
				54,
				108,
				216,
				171,
				77,
				154,
				47,
				94,
				188,
				99,
				198,
				151,
				53,
				106,
				212,
				179,
				125,
				250,
				239,
				197,
				145
			];
			var S = [
				99,
				124,
				119,
				123,
				242,
				107,
				111,
				197,
				48,
				1,
				103,
				43,
				254,
				215,
				171,
				118,
				202,
				130,
				201,
				125,
				250,
				89,
				71,
				240,
				173,
				212,
				162,
				175,
				156,
				164,
				114,
				192,
				183,
				253,
				147,
				38,
				54,
				63,
				247,
				204,
				52,
				165,
				229,
				241,
				113,
				216,
				49,
				21,
				4,
				199,
				35,
				195,
				24,
				150,
				5,
				154,
				7,
				18,
				128,
				226,
				235,
				39,
				178,
				117,
				9,
				131,
				44,
				26,
				27,
				110,
				90,
				160,
				82,
				59,
				214,
				179,
				41,
				227,
				47,
				132,
				83,
				209,
				0,
				237,
				32,
				252,
				177,
				91,
				106,
				203,
				190,
				57,
				74,
				76,
				88,
				207,
				208,
				239,
				170,
				251,
				67,
				77,
				51,
				133,
				69,
				249,
				2,
				127,
				80,
				60,
				159,
				168,
				81,
				163,
				64,
				143,
				146,
				157,
				56,
				245,
				188,
				182,
				218,
				33,
				16,
				255,
				243,
				210,
				205,
				12,
				19,
				236,
				95,
				151,
				68,
				23,
				196,
				167,
				126,
				61,
				100,
				93,
				25,
				115,
				96,
				129,
				79,
				220,
				34,
				42,
				144,
				136,
				70,
				238,
				184,
				20,
				222,
				94,
				11,
				219,
				224,
				50,
				58,
				10,
				73,
				6,
				36,
				92,
				194,
				211,
				172,
				98,
				145,
				149,
				228,
				121,
				231,
				200,
				55,
				109,
				141,
				213,
				78,
				169,
				108,
				86,
				244,
				234,
				101,
				122,
				174,
				8,
				186,
				120,
				37,
				46,
				28,
				166,
				180,
				198,
				232,
				221,
				116,
				31,
				75,
				189,
				139,
				138,
				112,
				62,
				181,
				102,
				72,
				3,
				246,
				14,
				97,
				53,
				87,
				185,
				134,
				193,
				29,
				158,
				225,
				248,
				152,
				17,
				105,
				217,
				142,
				148,
				155,
				30,
				135,
				233,
				206,
				85,
				40,
				223,
				140,
				161,
				137,
				13,
				191,
				230,
				66,
				104,
				65,
				153,
				45,
				15,
				176,
				84,
				187,
				22
			];
			var Si = [
				82,
				9,
				106,
				213,
				48,
				54,
				165,
				56,
				191,
				64,
				163,
				158,
				129,
				243,
				215,
				251,
				124,
				227,
				57,
				130,
				155,
				47,
				255,
				135,
				52,
				142,
				67,
				68,
				196,
				222,
				233,
				203,
				84,
				123,
				148,
				50,
				166,
				194,
				35,
				61,
				238,
				76,
				149,
				11,
				66,
				250,
				195,
				78,
				8,
				46,
				161,
				102,
				40,
				217,
				36,
				178,
				118,
				91,
				162,
				73,
				109,
				139,
				209,
				37,
				114,
				248,
				246,
				100,
				134,
				104,
				152,
				22,
				212,
				164,
				92,
				204,
				93,
				101,
				182,
				146,
				108,
				112,
				72,
				80,
				253,
				237,
				185,
				218,
				94,
				21,
				70,
				87,
				167,
				141,
				157,
				132,
				144,
				216,
				171,
				0,
				140,
				188,
				211,
				10,
				247,
				228,
				88,
				5,
				184,
				179,
				69,
				6,
				208,
				44,
				30,
				143,
				202,
				63,
				15,
				2,
				193,
				175,
				189,
				3,
				1,
				19,
				138,
				107,
				58,
				145,
				17,
				65,
				79,
				103,
				220,
				234,
				151,
				242,
				207,
				206,
				240,
				180,
				230,
				115,
				150,
				172,
				116,
				34,
				231,
				173,
				53,
				133,
				226,
				249,
				55,
				232,
				28,
				117,
				223,
				110,
				71,
				241,
				26,
				113,
				29,
				41,
				197,
				137,
				111,
				183,
				98,
				14,
				170,
				24,
				190,
				27,
				252,
				86,
				62,
				75,
				198,
				210,
				121,
				32,
				154,
				219,
				192,
				254,
				120,
				205,
				90,
				244,
				31,
				221,
				168,
				51,
				136,
				7,
				199,
				49,
				177,
				18,
				16,
				89,
				39,
				128,
				236,
				95,
				96,
				81,
				127,
				169,
				25,
				181,
				74,
				13,
				45,
				229,
				122,
				159,
				147,
				201,
				156,
				239,
				160,
				224,
				59,
				77,
				174,
				42,
				245,
				176,
				200,
				235,
				187,
				60,
				131,
				83,
				153,
				97,
				23,
				43,
				4,
				126,
				186,
				119,
				214,
				38,
				225,
				105,
				20,
				99,
				85,
				33,
				12,
				125
			];
			var T1 = [
				0xc66363a5,
				0xf87c7c84,
				0xee777799,
				0xf67b7b8d,
				0xfff2f20d,
				0xd66b6bbd,
				0xde6f6fb1,
				0x91c5c554,
				0x60303050,
				33620227,
				0xce6767a9,
				0x562b2b7d,
				0xe7fefe19,
				0xb5d7d762,
				0x4dababe6,
				0xec76769a,
				0x8fcaca45,
				528646813,
				0x89c9c940,
				0xfa7d7d87,
				0xeffafa15,
				0xb25959eb,
				0x8e4747c9,
				0xfbf0f00b,
				0x41adadec,
				0xb3d4d467,
				0x5fa2a2fd,
				0x45afafea,
				597466303,
				0x53a4a4f7,
				0xe4727296,
				0x9bc0c05b,
				0x75b7b7c2,
				0xe1fdfd1c,
				0x3d9393ae,
				0x4c26266a,
				0x6c36365a,
				0x7e3f3f41,
				0xf5f7f702,
				0x83cccc4f,
				0x6834345c,
				0x51a5a5f4,
				0xd1e5e534,
				0xf9f1f108,
				0xe2717193,
				0xabd8d873,
				0x62313153,
				706024767,
				0x804040c,
				0x95c7c752,
				0x46232365,
				0x9dc3c35e,
				806885416,
				932615841,
				0xa05050f,
				798661301,
				0xe070709,
				605164086,
				461406363,
				0xdfe2e23d,
				0xcdebeb26,
				0x4e272769,
				0x7fb2b2cd,
				0xea75759f,
				302582043,
				495158174,
				0x582c2c74,
				874125870,
				907746093,
				0xdc6e6eb2,
				0xb45a5aee,
				0x5ba0a0fb,
				0xa45252f6,
				0x763b3b4d,
				0xb7d6d661,
				0x7db3b3ce,
				0x5229297b,
				0xdde3e33e,
				0x5e2f2f71,
				327451799,
				0xa65353f5,
				0xb9d1d168,
				0,
				0xc1eded2c,
				0x40202060,
				0xe3fcfc1f,
				0x79b1b1c8,
				0xb65b5bed,
				0xd46a6abe,
				0x8dcbcb46,
				0x67bebed9,
				0x7239394b,
				0x944a4ade,
				0x984c4cd4,
				0xb05858e8,
				0x85cfcf4a,
				0xbbd0d06b,
				0xc5efef2a,
				0x4faaaae5,
				0xedfbfb16,
				0x864343c5,
				0x9a4d4dd7,
				0x66333355,
				293963156,
				0x8a4545cf,
				0xe9f9f910,
				67240454,
				0xfe7f7f81,
				0xa05050f0,
				0x783c3c44,
				631218106,
				0x4ba8a8e3,
				0xa25151f3,
				0x5da3a3fe,
				0x804040c0,
				93294474,
				0x3f9292ad,
				563977660,
				0x70383848,
				0xf1f5f504,
				0x63bcbcdf,
				0x77b6b6c1,
				0xafdada75,
				0x42212163,
				537923632,
				0xe5ffff1a,
				0xfdf3f30e,
				0xbfd2d26d,
				0x81cdcd4c,
				403442708,
				638784309,
				0xc3ecec2f,
				0xbe5f5fe1,
				899127202,
				0x884444cc,
				773265209,
				0x93c4c457,
				0x55a7a7f2,
				0xfc7e7e82,
				0x7a3d3d47,
				0xc86464ac,
				0xba5d5de7,
				840505643,
				0xe6737395,
				0xc06060a0,
				427917720,
				0x9e4f4fd1,
				0xa3dcdc7f,
				0x44222266,
				0x542a2a7e,
				999329963,
				0xb888883,
				0x8c4646ca,
				0xc7eeee29,
				0x6bb8b8d3,
				672404540,
				0xa7dede79,
				0xbc5e5ee2,
				369822493,
				0xaddbdb76,
				0xdbe0e03b,
				0x64323256,
				0x743a3a4e,
				336202270,
				0x924949db,
				0xc06060a,
				0x4824246c,
				0xb85c5ce4,
				0x9fc2c25d,
				0xbdd3d36e,
				0x43acacef,
				0xc46262a6,
				965841320,
				831886756,
				0xd3e4e437,
				0xf279798b,
				0xd5e7e732,
				0x8bc8c843,
				0x6e373759,
				0xda6d6db7,
				26054028,
				0xb1d5d564,
				0x9c4e4ed2,
				0x49a9a9e0,
				0xd86c6cb4,
				0xac5656fa,
				0xf3f4f407,
				0xcfeaea25,
				0xca6565af,
				0xf47a7a8e,
				0x47aeaee9,
				268961816,
				0x6fbabad5,
				0xf0787888,
				0x4a25256f,
				0x5c2e2e72,
				941366308,
				0x57a6a6f1,
				0x73b4b4c7,
				0x97c6c651,
				0xcbe8e823,
				0xa1dddd7c,
				0xe874749c,
				0x3e1f1f21,
				0x964b4bdd,
				0x61bdbddc,
				0xd8b8b86,
				0xf8a8a85,
				0xe0707090,
				0x7c3e3e42,
				0x71b5b5c4,
				0xcc6666aa,
				0x904848d8,
				0x6030305,
				0xf7f6f601,
				470683154,
				0xc26161a3,
				0x6a35355f,
				0xae5757f9,
				0x69b9b9d0,
				394692241,
				0x99c1c158,
				974986535,
				664706745,
				0xd9e1e138,
				0xebf8f813,
				731420851,
				571543859,
				0xd26969bb,
				0xa9d9d970,
				0x78e8e89,
				865375399,
				765172662,
				0x3c1e1e22,
				361203602,
				0xc9e9e920,
				0x87cece49,
				0xaa5555ff,
				0x50282878,
				0xa5dfdf7a,
				59542671,
				0x59a1a1f8,
				0x9898980,
				437062935,
				0x65bfbfda,
				0xd7e6e631,
				0x844242c6,
				0xd06868b8,
				0x824141c3,
				697932208,
				0x5a2d2d77,
				504303377,
				0x7bb0b0cb,
				0xa85454fc,
				0x6dbbbbd6,
				739644986
			];
			var T2 = [
				0xa5c66363,
				0x84f87c7c,
				0x99ee7777,
				0x8df67b7b,
				0xdfff2f2,
				0xbdd66b6b,
				0xb1de6f6f,
				0x5491c5c5,
				0x50603030,
				50462977,
				0xa9ce6767,
				0x7d562b2b,
				434634494,
				0x62b5d7d7,
				0xe64dabab,
				0x9aec7676,
				0x458fcaca,
				0x9d1f8282,
				0x4089c9c9,
				0x87fa7d7d,
				368048890,
				0xebb25959,
				0xc98e4747,
				0xbfbf0f0,
				0xec41adad,
				0x67b3d4d4,
				0xfd5fa2a2,
				0xea45afaf,
				0xbf239c9c,
				0xf753a4a4,
				0x96e47272,
				0x5b9bc0c0,
				0xc275b7b7,
				484572669,
				0xae3d9393,
				0x6a4c2626,
				0x5a6c3636,
				0x417e3f3f,
				49674231,
				0x4f83cccc,
				0x5c683434,
				0xf451a5a5,
				886171109,
				0x8f9f1f1,
				0x93e27171,
				0x73abd8d8,
				0x53623131,
				0x3f2a1515,
				0xc080404,
				0x5295c7c7,
				0x65462323,
				0x5e9dc3c3,
				674240536,
				0xa1379696,
				0xf0a0505,
				0xb52f9a9a,
				0x90e0707,
				908333586,
				0x9b1b8080,
				0x3ddfe2e2,
				651029483,
				0x694e2727,
				0xcd7fb2b2,
				0x9fea7575,
				454166793,
				0x9e1d8383,
				0x74582c2c,
				775166490,
				758520603,
				0xb2dc6e6e,
				0xeeb45a5a,
				0xfb5ba0a0,
				0xf6a45252,
				0x4d763b3b,
				0x61b7d6d6,
				0xce7db3b3,
				0x7b522929,
				0x3edde3e3,
				0x715e2f2f,
				0x97138484,
				0xf5a65353,
				0x68b9d1d1,
				0,
				750906861,
				0x60402020,
				535035132,
				0xc879b1b1,
				0xedb65b5b,
				0xbed46a6a,
				0x468dcbcb,
				0xd967bebe,
				0x4b723939,
				0xde944a4a,
				0xd4984c4c,
				0xe8b05858,
				0x4a85cfcf,
				0x6bbbd0d0,
				717615087,
				0xe54faaaa,
				384695291,
				0xc5864343,
				0xd79a4d4d,
				0x55663333,
				0x94118585,
				0xcf8a4545,
				283769337,
				0x6040202,
				0x81fe7f7f,
				0xf0a05050,
				0x44783c3c,
				0xba259f9f,
				0xe34ba8a8,
				0xf3a25151,
				0xfe5da3a3,
				0xc0804040,
				0x8a058f8f,
				0xad3f9292,
				0xbc219d9d,
				0x48703838,
				82966005,
				0xdf63bcbc,
				0xc177b6b6,
				0x75afdada,
				0x63422121,
				807407632,
				451280895,
				0xefdf3f3,
				0x6dbfd2d2,
				0x4c81cdcd,
				337120268,
				891687699,
				801369324,
				0xe1be5f5f,
				0xa2359797,
				0xcc884444,
				959321879,
				0x5793c4c4,
				0xf255a7a7,
				0x82fc7e7e,
				0x477a3d3d,
				0xacc86464,
				0xe7ba5d5d,
				724703513,
				0x95e67373,
				0xa0c06060,
				0x98198181,
				0xd19e4f4f,
				0x7fa3dcdc,
				0x66442222,
				0x7e542a2a,
				0xab3b9090,
				0x830b8888,
				0xca8c4646,
				700968686,
				0xd36bb8b8,
				0x3c281414,
				0x79a7dede,
				0xe2bc5e5e,
				487983883,
				0x76addbdb,
				0x3bdbe0e0,
				0x56643232,
				0x4e743a3a,
				504629770,
				0xdb924949,
				0xa0c0606,
				0x6c482424,
				0xe4b85c5c,
				0x5d9fc2c2,
				0x6ebdd3d3,
				0xef43acac,
				0xa6c46262,
				0xa8399191,
				0xa4319595,
				936633572,
				0x8bf27979,
				852879335,
				0x438bc8c8,
				0x596e3737,
				0xb7da6d6d,
				0x8c018d8d,
				0x64b1d5d5,
				0xd29c4e4e,
				0xe049a9a9,
				0xb4d86c6c,
				0xfaac5656,
				0x7f3f4f4,
				634383082,
				0xafca6565,
				0x8ef47a7a,
				0xe947aeae,
				403703816,
				0xd56fbaba,
				0x88f07878,
				0x6f4a2525,
				0x725c2e2e,
				607656988,
				0xf157a6a6,
				0xc773b4b4,
				0x5197c6c6,
				600565992,
				0x7ca1dddd,
				0x9ce87474,
				557719327,
				0xdd964b4b,
				0xdc61bdbd,
				0x860d8b8b,
				0x850f8a8a,
				0x90e07070,
				0x427c3e3e,
				0xc471b5b5,
				0xaacc6666,
				0xd8904848,
				84280067,
				33027830,
				303828494,
				0xa3c26161,
				0x5f6a3535,
				0xf9ae5757,
				0xd069b9b9,
				0x91178686,
				0x5899c1c1,
				658119965,
				0xb9279e9e,
				953803233,
				334231800,
				0xb32b9898,
				857870609,
				0xbbd26969,
				0x70a9d9d9,
				0x89078e8e,
				0xa7339494,
				0xb62d9b9b,
				574365214,
				0x92158787,
				550103529,
				0x4987cece,
				0xffaa5555,
				0x78502828,
				0x7aa5dfdf,
				0x8f038c8c,
				0xf859a1a1,
				0x80098989,
				387583245,
				0xda65bfbf,
				836232934,
				0xc6844242,
				0xb8d06868,
				0xc3824141,
				0xb0299999,
				0x775a2d2d,
				287182607,
				0xcb7bb0b0,
				0xfca85454,
				0xd66dbbbb,
				975967766
			];
			var T3 = [
				0x63a5c663,
				0x7c84f87c,
				0x7799ee77,
				0x7b8df67b,
				0xf20dfff2,
				0x6bbdd66b,
				0x6fb1de6f,
				0xc55491c5,
				810573872,
				16974337,
				0x67a9ce67,
				729634347,
				0xfe19e7fe,
				0xd762b5d7,
				0xabe64dab,
				0x769aec76,
				0xca458fca,
				0x829d1f82,
				0xc94089c9,
				0x7d87fa7d,
				0xfa15effa,
				0x59ebb259,
				0x47c98e47,
				0xf00bfbf0,
				0xadec41ad,
				0xd467b3d4,
				0xa2fd5fa2,
				0xafea45af,
				0x9cbf239c,
				0xa4f753a4,
				0x7296e472,
				0xc05b9bc0,
				0xb7c275b7,
				0xfd1ce1fd,
				0x93ae3d93,
				644500518,
				911895606,
				0x3f417e3f,
				0xf702f5f7,
				0xcc4f83cc,
				878471220,
				0xa5f451a5,
				0xe534d1e5,
				0xf108f9f1,
				0x7193e271,
				0xd873abd8,
				827548209,
				356461077,
				67897348,
				0xc75295c7,
				593839651,
				0xc35e9dc3,
				405286936,
				0x96a13796,
				84871685,
				0x9ab52f9a,
				0x7090e07,
				305538066,
				0x809b1b80,
				0xe23ddfe2,
				0xeb26cdeb,
				661212711,
				0xb2cd7fb2,
				0x759fea75,
				0x91b1209,
				0x839e1d83,
				745822252,
				439235610,
				455947803,
				0x6eb2dc6e,
				0x5aeeb45a,
				0xa0fb5ba0,
				0x52f6a452,
				994932283,
				0xd661b7d6,
				0xb3ce7db3,
				695947817,
				0xe33edde3,
				795958831,
				0x84971384,
				0x53f5a653,
				0xd168b9d1,
				0,
				0xed2cc1ed,
				543178784,
				0xfc1fe3fc,
				0xb1c879b1,
				0x5bedb65b,
				0x6abed46a,
				0xcb468dcb,
				0xbed967be,
				961245753,
				0x4ade944a,
				0x4cd4984c,
				0x58e8b058,
				0xcf4a85cf,
				0xd06bbbd0,
				0xef2ac5ef,
				0xaae54faa,
				0xfb16edfb,
				0x43c58643,
				0x4dd79a4d,
				861234739,
				0x85941185,
				0x45cf8a45,
				0xf910e9f9,
				33948674,
				0x7f81fe7f,
				0x50f0a050,
				0x3c44783c,
				0x9fba259f,
				0xa8e34ba8,
				0x51f3a251,
				0xa3fe5da3,
				0x40c08040,
				0x8f8a058f,
				0x92ad3f92,
				0x9dbc219d,
				944271416,
				0xf504f1f5,
				0xbcdf63bc,
				0xb6c177b6,
				0xda75afda,
				560153121,
				271589392,
				0xff1ae5ff,
				0xf30efdf3,
				0xd26dbfd2,
				0xcd4c81cd,
				0xc14180c,
				322250259,
				0xec2fc3ec,
				0x5fe1be5f,
				0x97a23597,
				0x44cc8844,
				389623319,
				0xc45793c4,
				0xa7f255a7,
				0x7e82fc7e,
				0x3d477a3d,
				0x64acc864,
				0x5de7ba5d,
				422261273,
				0x7395e673,
				0x60a0c060,
				0x81981981,
				0x4fd19e4f,
				0xdc7fa3dc,
				577127458,
				712922154,
				0x90ab3b90,
				0x88830b88,
				0x46ca8c46,
				0xee29c7ee,
				0xb8d36bb8,
				339486740,
				0xde79a7de,
				0x5ee2bc5e,
				0xb1d160b,
				0xdb76addb,
				0xe03bdbe0,
				844522546,
				978220090,
				0xa1e140a,
				0x49db9249,
				0x60a0c06,
				611076132,
				0x5ce4b85c,
				0xc25d9fc2,
				0xd36ebdd3,
				0xacef43ac,
				0x62a6c462,
				0x91a83991,
				0x95a43195,
				0xe437d3e4,
				0x798bf279,
				0xe732d5e7,
				0xc8438bc8,
				928607799,
				0x6db7da6d,
				0x8d8c018d,
				0xd564b1d5,
				0x4ed29c4e,
				0xa9e049a9,
				0x6cb4d86c,
				0x56faac56,
				0xf407f3f4,
				0xea25cfea,
				0x65afca65,
				0x7a8ef47a,
				0xaee947ae,
				0x8181008,
				0xbad56fba,
				0x7888f078,
				628050469,
				779246638,
				472135708,
				0xa6f157a6,
				0xb4c773b4,
				0xc65197c6,
				0xe823cbe8,
				0xdd7ca1dd,
				0x749ce874,
				522272287,
				0x4bdd964b,
				0xbddc61bd,
				0x8b860d8b,
				0x8a850f8a,
				0x7090e070,
				0x3e427c3e,
				0xb5c471b5,
				0x66aacc66,
				0x48d89048,
				50660867,
				0xf601f7f6,
				0xe121c0e,
				0x61a3c261,
				895445557,
				0x57f9ae57,
				0xb9d069b9,
				0x86911786,
				0xc15899c1,
				489110045,
				0x9eb9279e,
				0xe138d9e1,
				0xf813ebf8,
				0x98b32b98,
				288563729,
				0x69bbd269,
				0xd970a9d9,
				0x8e89078e,
				0x94a73394,
				0x9bb62d9b,
				505560094,
				0x87921587,
				0xe920c9e9,
				0xce4987ce,
				0x55ffaa55,
				678973480,
				0xdf7aa5df,
				0x8c8f038c,
				0xa1f859a1,
				0x89800989,
				0xd171a0d,
				0xbfda65bf,
				0xe631d7e6,
				0x42c68442,
				0x68b8d068,
				0x41c38241,
				0x99b02999,
				762796589,
				0xf111e0f,
				0xb0cb7bb0,
				0x54fca854,
				0xbbd66dbb,
				372911126
			];
			var T4 = [
				0x6363a5c6,
				0x7c7c84f8,
				0x777799ee,
				0x7b7b8df6,
				0xf2f20dff,
				0x6b6bbdd6,
				0x6f6fb1de,
				0xc5c55491,
				808472672,
				16843522,
				0x6767a9ce,
				724270422,
				0xfefe19e7,
				0xd7d762b5,
				0xababe64d,
				0x76769aec,
				0xcaca458f,
				0x82829d1f,
				0xc9c94089,
				0x7d7d87fa,
				0xfafa15ef,
				0x5959ebb2,
				0x4747c98e,
				0xf0f00bfb,
				0xadadec41,
				0xd4d467b3,
				0xa2a2fd5f,
				0xafafea45,
				0x9c9cbf23,
				0xa4a4f753,
				0x727296e4,
				0xc0c05b9b,
				0xb7b7c275,
				0xfdfd1ce1,
				0x9393ae3d,
				640051788,
				909531756,
				0x3f3f417e,
				0xf7f702f5,
				0xcccc4f83,
				875846760,
				0xa5a5f451,
				0xe5e534d1,
				0xf1f108f9,
				0x717193e2,
				0xd8d873ab,
				825316194,
				353713962,
				67374088,
				0xc7c75295,
				589522246,
				0xc3c35e9d,
				404236336,
				0x9696a137,
				84217610,
				0x9a9ab52f,
				0x707090e,
				303183396,
				0x80809b1b,
				0xe2e23ddf,
				0xebeb26cd,
				656894286,
				0xb2b2cd7f,
				0x75759fea,
				0x9091b12,
				0x83839e1d,
				741110872,
				437923380,
				454765878,
				0x6e6eb2dc,
				0x5a5aeeb4,
				0xa0a0fb5b,
				0x5252f6a4,
				993742198,
				0xd6d661b7,
				0xb3b3ce7d,
				690584402,
				0xe3e33edd,
				791638366,
				0x84849713,
				0x5353f5a6,
				0xd1d168b9,
				0,
				0xeded2cc1,
				538992704,
				0xfcfc1fe3,
				0xb1b1c879,
				0x5b5bedb6,
				0x6a6abed4,
				0xcbcb468d,
				0xbebed967,
				960056178,
				0x4a4ade94,
				0x4c4cd498,
				0x5858e8b0,
				0xcfcf4a85,
				0xd0d06bbb,
				0xefef2ac5,
				0xaaaae54f,
				0xfbfb16ed,
				0x4343c586,
				0x4d4dd79a,
				859002214,
				0x85859411,
				0x4545cf8a,
				0xf9f910e9,
				33687044,
				0x7f7f81fe,
				0x5050f0a0,
				0x3c3c4478,
				0x9f9fba25,
				0xa8a8e34b,
				0x5151f3a2,
				0xa3a3fe5d,
				0x4040c080,
				0x8f8f8a05,
				0x9292ad3f,
				0x9d9dbc21,
				943212656,
				0xf5f504f1,
				0xbcbcdf63,
				0xb6b6c177,
				0xdada75af,
				555836226,
				269496352,
				0xffff1ae5,
				0xf3f30efd,
				0xd2d26dbf,
				0xcdcd4c81,
				0xc0c1418,
				320025894,
				0xecec2fc3,
				0x5f5fe1be,
				0x9797a235,
				0x4444cc88,
				387397934,
				0xc4c45793,
				0xa7a7f255,
				0x7e7e82fc,
				0x3d3d477a,
				0x6464acc8,
				0x5d5de7ba,
				421079858,
				0x737395e6,
				0x6060a0c0,
				0x81819819,
				0x4f4fd19e,
				0xdcdc7fa3,
				572679748,
				707427924,
				0x9090ab3b,
				0x8888830b,
				0x4646ca8c,
				0xeeee29c7,
				0xb8b8d36b,
				336870440,
				0xdede79a7,
				0x5e5ee2bc,
				0xb0b1d16,
				0xdbdb76ad,
				0xe0e03bdb,
				842159716,
				976899700,
				0xa0a1e14,
				0x4949db92,
				0x6060a0c,
				606366792,
				0x5c5ce4b8,
				0xc2c25d9f,
				0xd3d36ebd,
				0xacacef43,
				0x6262a6c4,
				0x9191a839,
				0x9595a431,
				0xe4e437d3,
				0x79798bf2,
				0xe7e732d5,
				0xc8c8438b,
				926374254,
				0x6d6db7da,
				0x8d8d8c01,
				0xd5d564b1,
				0x4e4ed29c,
				0xa9a9e049,
				0x6c6cb4d8,
				0x5656faac,
				0xf4f407f3,
				0xeaea25cf,
				0x6565afca,
				0x7a7a8ef4,
				0xaeaee947,
				0x8081810,
				0xbabad56f,
				0x787888f0,
				623210314,
				774795868,
				471606328,
				0xa6a6f157,
				0xb4b4c773,
				0xc6c65197,
				0xe8e823cb,
				0xdddd7ca1,
				0x74749ce8,
				522133822,
				0x4b4bdd96,
				0xbdbddc61,
				0x8b8b860d,
				0x8a8a850f,
				0x707090e0,
				0x3e3e427c,
				0xb5b5c471,
				0x6666aacc,
				0x4848d890,
				50529542,
				0xf6f601f7,
				0xe0e121c,
				0x6161a3c2,
				892690282,
				0x5757f9ae,
				0xb9b9d069,
				0x86869117,
				0xc1c15899,
				488449850,
				0x9e9eb927,
				0xe1e138d9,
				0xf8f813eb,
				0x9898b32b,
				286339874,
				0x6969bbd2,
				0xd9d970a9,
				0x8e8e8907,
				0x9494a733,
				0x9b9bb62d,
				505291324,
				0x87879215,
				0xe9e920c9,
				0xcece4987,
				0x5555ffaa,
				673740880,
				0xdfdf7aa5,
				0x8c8c8f03,
				0xa1a1f859,
				0x89898009,
				0xd0d171a,
				0xbfbfda65,
				0xe6e631d7,
				0x4242c684,
				0x6868b8d0,
				0x4141c382,
				0x9999b029,
				757954394,
				0xf0f111e,
				0xb0b0cb7b,
				0x5454fca8,
				0xbbbbd66d,
				370555436
			];
			var T5 = [
				0x51f4a750,
				0x7e416553,
				437757123,
				975658646,
				0x3bab6bcb,
				530400753,
				0xacfa58ab,
				0x4be30393,
				540080725,
				0xad766df6,
				0x88cc7691,
				0xf5024c25,
				0x4fe5d7fc,
				0xc52acbd7,
				641025152,
				0xb562a38f,
				0xdeb15a49,
				632953703,
				0x45ea0e98,
				0x5dfec0e1,
				0xc32f7502,
				0x814cf012,
				0x8d4697a3,
				0x6bd3f9c6,
				59727847,
				361929877,
				0xbf6d7aeb,
				0x955259da,
				0xd4be832d,
				0x587421d3,
				0x49e06929,
				0x8ec9c844,
				0x75c2896a,
				0xf48e7978,
				0x99583e6b,
				666464733,
				0xbee14fb6,
				0xf088ad17,
				0xc920ac66,
				0x7dce3ab4,
				0x63df4a18,
				0xe51a3182,
				0x97513360,
				0x62537f45,
				0xb16477e0,
				0xbb6bae84,
				0xfe81a01c,
				0xf9082b94,
				0x70486858,
				0x8f45fd19,
				0x94de6c87,
				0x527bf8b7,
				0xab73d323,
				0x724b02e2,
				0xe31f8f57,
				0x6655ab2a,
				0xb2eb2807,
				800440835,
				0x86c57b9a,
				0xd33708a5,
				807962610,
				599762354,
				33778362,
				0xed16825c,
				0x8acf1c2b,
				0xa779b492,
				0xf307f2f0,
				0x4e69e2a1,
				0x65daf4cd,
				0x605bed5,
				0xd134621f,
				0xc4a6fe8a,
				875451293,
				0xa2f355a0,
				92987698,
				0xa4f6eb75,
				0xb83ec39,
				0x4060efaa,
				0x5e719f06,
				0xbd6e1051,
				0x3e218af9,
				0x96dd063d,
				0xdd3e05ae,
				0x4de6bd46,
				0x91548db5,
				0x71c45d05,
				67556463,
				0x605015ff,
				429456164,
				0xd6bde997,
				0x894043cc,
				0x67d99e77,
				0xb0e842bd,
				0x7898b88,
				0xe7195b38,
				0x79c8eedb,
				0xa17c0a47,
				0x7c420fe9,
				0xf8841ec9,
				0,
				0x9808683,
				841739592,
				504459436,
				0x6c5a724e,
				0xfd0efffb,
				0xf853856,
				0x3daed51e,
				908933415,
				0xa0fd964,
				0x685ca621,
				0x9b5b54d1,
				607530554,
				0xc0a67b1,
				0x9357e70f,
				0xb4ee96d2,
				463180190,
				0x80c0c54f,
				0x61dc20a2,
				0x5a774b69,
				470948374,
				0xe293ba0a,
				0xc0a02ae5,
				0x3c22e043,
				303765277,
				0xe090d0b,
				0xf28bc7ad,
				766945465,
				337553864,
				0x57f11985,
				0xaf75074c,
				0xee99ddbb,
				0xa37f60fd,
				0xf701269f,
				0x5c72f5bc,
				0x44663bc5,
				0x5bfb7e34,
				0x8b432976,
				0xcb23c6dc,
				0xb6edfc68,
				0xb8e4f163,
				0xd731dcca,
				0x42638510,
				328671808,
				0x84c61120,
				0x854a247d,
				0xd2bb3df8,
				0xaef93211,
				0xc729a16d,
				496906059,
				0xdcb230f3,
				0xd8652ec,
				0x77c1e3d0,
				733156972,
				0xa970b999,
				294930682,
				0x47e96422,
				0xa8fc8cc4,
				0xa0f03f1a,
				0x567d2cd8,
				573804783,
				0x87494ec7,
				0xd938d1c1,
				0x8ccaa2fe,
				0x98d40b36,
				0xa6f581cf,
				0xa57ade28,
				0xdab78e26,
				0x3fadbfa4,
				742039012,
				0x5078920d,
				0x6a5fcc9b,
				0x547e4662,
				0xf68d13c2,
				0x90d8b8e8,
				775550814,
				0x82c3aff5,
				0x9f5d80be,
				0x69d0937c,
				0x6fd52da9,
				0xcf2512b3,
				0xc8ac993b,
				270040487,
				0xe89c636e,
				0xdb3bbb7b,
				0xcd267809,
				0x6e5918f4,
				0xec9ab701,
				0x834f9aa8,
				0xe6956e65,
				0xaaffe67e,
				566021896,
				0xef15e8e6,
				0xbae79bd9,
				0x4a6f36ce,
				0xea9f09d4,
				699432150,
				832877231,
				708780849,
				0xc6a59430,
				899835584,
				0x744ebc37,
				0xfc82caa6,
				0xe090d0b0,
				866637845,
				0xf104984a,
				0x41ecdaf7,
				0x7fcd500e,
				395441711,
				0x764dd68d,
				0x43efb04d,
				0xccaa4d54,
				0xe49604df,
				0x9ed1b5e3,
				0x4c6a881b,
				0xc12c1fb8,
				0x4665517f,
				0x9d5eea04,
				25965917,
				0xfa877473,
				0xfb0b412e,
				0xb3671d5a,
				0x92dbd252,
				0xe9105633,
				0x6dd64713,
				0x9ad7618c,
				933301370,
				0x59f8148e,
				0xeb133c89,
				0xcea927ee,
				0xb761c935,
				0xe11ce5ed,
				0x7a47b13c,
				0x9cd2df59,
				0x55f2733f,
				404016761,
				0x73c737bf,
				0x53f7cdea,
				0x5ffdaa5b,
				0xdf3d6f14,
				0x7844db86,
				0xcaaff381,
				0xb968c43e,
				941896748,
				0xc2a3405f,
				371049330,
				0xbce2250c,
				675039627,
				0xff0d9541,
				967311729,
				0x80cb3de,
				0xd8b4e49c,
				0x6456c190,
				0x7bcb8461,
				0xd532b670,
				0x486c5c74,
				0xd0b85742
			];
			var T6 = [
				0x5051f4a7,
				0x537e4165,
				0xc31a17a4,
				0x963a275e,
				0xcb3bab6b,
				0xf11f9d45,
				0xabacfa58,
				0x934be303,
				0x552030fa,
				0xf6ad766d,
				0x9188cc76,
				636813900,
				0xfc4fe5d7,
				0xd7c52acb,
				0x80263544,
				0x8fb562a3,
				0x49deb15a,
				0x6725ba1b,
				0x9845ea0e,
				0xe15dfec0,
				46346101,
				310463728,
				0xa38d4697,
				0xc66bd3f9,
				0xe7038f5f,
				0x9515929c,
				0xebbf6d7a,
				0xda955259,
				768917123,
				0xd3587421,
				692707433,
				0x448ec9c8,
				0x6a75c289,
				0x78f48e79,
				0x6b99583e,
				0xdd27b971,
				0xb6bee14f,
				401639597,
				0x66c920ac,
				0xb47dce3a,
				409198410,
				0x82e51a31,
				0x60975133,
				0x4562537f,
				0xe0b16477,
				0x84bb6bae,
				486441376,
				0x94f9082b,
				0x58704868,
				428819965,
				0x8794de6c,
				0xb7527bf8,
				598438867,
				0xe2724b02,
				0x57e31f8f,
				711349675,
				0x7b2eb28,
				53458370,
				0x9a86c57b,
				0xa5d33708,
				0xf2302887,
				0xb223bfa5,
				0xba02036a,
				0x5ced1682,
				730517276,
				0x92a779b4,
				0xf0f307f2,
				0xa14e69e2,
				0xcd65daf4,
				0xd50605be,
				533804130,
				0x8ac4a6fe,
				0x9d342e53,
				0xa0a2f355,
				839224033,
				0x75a4f6eb,
				957055980,
				0xaa4060ef,
				0x65e719f,
				0x51bd6e10,
				0xf93e218a,
				0x3d96dd06,
				0xaedd3e05,
				0x464de6bd,
				0xb591548d,
				91341917,
				0x6f0406d4,
				0xff605015,
				605657339,
				0x97d6bde9,
				0xcc894043,
				0x7767d99e,
				0xbdb0e842,
				0x8807898b,
				954669403,
				0xdb79c8ee,
				0x47a17c0a,
				0xe97c420f,
				0xc9f8841e,
				0,
				0x83098086,
				0x48322bed,
				0xac1e1170,
				0x4e6c5a72,
				0xfbfd0eff,
				0x560f8538,
				507358933,
				657861945,
				0x640a0fd9,
				560487590,
				0xd19b5b54,
				975451694,
				0xb10c0a67,
				0xf9357e7,
				0xd2b4ee96,
				0x9e1b9b91,
				0x4f80c0c5,
				0xa261dc20,
				0x695a774b,
				370938394,
				0xae293ba,
				0xe5c0a02a,
				0x433c22e0,
				487725847,
				0xb0e090d,
				0xadf28bc7,
				0xb92db6a8,
				0xc8141ea9,
				0x8557f119,
				0x4caf7507,
				0xbbee99dd,
				0xfda37f60,
				0x9ff70126,
				0xbc5c72f5,
				0xc544663b,
				878443390,
				0x768b4329,
				0xdccb23c6,
				0x68b6edfc,
				0x63b8e4f1,
				0xcad731dc,
				272786309,
				0x40139722,
				545572369,
				0x7d854a24,
				0xf8d2bb3d,
				296679730,
				0x6dc729a1,
				0x4b1d9e2f,
				0xf3dcb230,
				0xec0d8652,
				0xd077c1e3,
				0x6c2bb316,
				0x99a970b9,
				0xfa119448,
				575138148,
				0xc4a8fc8c,
				446754879,
				0xd8567d2c,
				0xef223390,
				0xc787494e,
				0xc1d938d1,
				0xfe8ccaa2,
				915985419,
				0xcfa6f581,
				681933534,
				651868046,
				0xa43fadbf,
				0xe42c3a9d,
				0xd507892,
				0x9b6a5fcc,
				0x62547e46,
				0xc2f68d13,
				0xe890d8b8,
				0x5e2e39f7,
				0xf582c3af,
				0xbe9f5d80,
				0x7c69d093,
				0xa96fd52d,
				0xb3cf2512,
				0x3bc8ac99,
				0xa710187d,
				0x6ee89c63,
				0x7bdb3bbb,
				0x9cd2678,
				0xf46e5918,
				32283319,
				0xa8834f9a,
				0x65e6956e,
				0x7eaaffe6,
				0x821bccf,
				0xe6ef15e8,
				0xd9bae79b,
				0xce4a6f36,
				0xd4ea9f09,
				0xd629b07c,
				0xaf31a4b2,
				824852259,
				818324884,
				0xc035a266,
				930369212,
				0xa6fc82ca,
				0xb0e090d0,
				355706840,
				0x4af10498,
				0xf741ecda,
				0xe7fcd50,
				790073846,
				0x8d764dd6,
				0x4d43efb0,
				0x54ccaa4d,
				0xdfe49604,
				0xe39ed1b5,
				457992840,
				0xb8c12c1f,
				0x7f466551,
				77422314,
				0x5d018c35,
				0x73fa8774,
				788204353,
				0x5ab3671d,
				0x5292dbd2,
				870912086,
				325965383,
				0x8c9ad761,
				0x7a37a10c,
				0x8e59f814,
				0x89eb133c,
				0xeecea927,
				901210569,
				0xede11ce5,
				0x3c7a47b1,
				0x599cd2df,
				0x3f55f273,
				0x791814ce,
				0xbf73c737,
				0xea53f7cd,
				0x5b5ffdaa,
				350174575,
				0x867844db,
				0x81caaff3,
				0x3eb968c4,
				741876788,
				0x5fc2a340,
				0x72161dc3,
				0xcbce225,
				0x8b283c49,
				0x41ff0d95,
				0x7139a801,
				0xde080cb3,
				0x9cd8b4e4,
				0x906456c1,
				0x617bcb84,
				0x70d532b6,
				0x74486c5c,
				0x42d0b857
			];
			var T7 = [
				0xa75051f4,
				0x65537e41,
				0xa4c31a17,
				0x5e963a27,
				0x6bcb3bab,
				0x45f11f9d,
				0x58abacfa,
				59984867,
				0xfa552030,
				0x6df6ad76,
				0x769188cc,
				0x4c25f502,
				0xd7fc4fe5,
				0xcbd7c52a,
				0x44802635,
				0xa38fb562,
				0x5a49deb1,
				459744698,
				0xe9845ea,
				0xc0e15dfe,
				0x7502c32f,
				0xf012814c,
				0x97a38d46,
				0xf9c66bd3,
				0x5fe7038f,
				0x9c951592,
				0x7aebbf6d,
				0x59da9552,
				0x832dd4be,
				567498868,
				0x692949e0,
				0xc8448ec9,
				0x896a75c2,
				0x7978f48e,
				1047239e3,
				0x71dd27b9,
				0x4fb6bee1,
				0xad17f088,
				0xac66c920,
				984907214,
				0x4a1863df,
				830661914,
				861968209,
				0x7f456253,
				0x77e0b164,
				0xae84bb6b,
				0xa01cfe81,
				731183368,
				0x68587048,
				0xfd198f45,
				0x6c8794de,
				0xf8b7527b,
				0xd323ab73,
				48394827,
				0x8f57e31f,
				0xab2a6655,
				671593195,
				0xc2032fb5,
				0x7b9a86c5,
				0x8a5d337,
				0x87f23028,
				0xa5b223bf,
				0x6aba0203,
				0x825ced16,
				472615631,
				0xb492a779,
				0xf2f0f307,
				0xe2a14e69,
				0xf4cd65da,
				0xbed50605,
				0x621fd134,
				0xfe8ac4a6,
				0x539d342e,
				0x55a0a2f3,
				0xe132058a,
				0xeb75a4f6,
				0xec390b83,
				0xefaa4060,
				0x9f065e71,
				273792366,
				0x8af93e21,
				0x63d96dd,
				95345982,
				0xbd464de6,
				0x8db59154,
				0x5d0571c4,
				0xd46f0406,
				369057872,
				0xfb241998,
				0xe997d6bd,
				0x43cc8940,
				0x9e7767d9,
				0x42bdb0e8,
				0x8b880789,
				0x5b38e719,
				0xeedb79c8,
				0xa47a17c,
				0xfe97c42,
				516552836,
				0,
				0x86830980,
				0xed48322b,
				0x70ac1e11,
				0x724e6c5a,
				0xfffbfd0e,
				945164165,
				0xd51e3dae,
				958871085,
				0xd9640a0f,
				0xa621685c,
				0x54d19b5b,
				775562294,
				0x67b10c0a,
				0xe70f9357,
				0x96d2b4ee,
				0x919e1b9b,
				0xc54f80c0,
				547512796,
				0x4b695a77,
				437656594,
				0xba0ae293,
				719700128,
				0xe0433c22,
				387781147,
				0xd0b0e09,
				0xc7adf28b,
				0xa8b92db6,
				0xa9c8141e,
				428169201,
				0x74caf75,
				0xddbbee99,
				0x60fda37f,
				648017665,
				0xf5bc5c72,
				0x3bc54466,
				0x7e345bfb,
				695634755,
				0xc6dccb23,
				0xfc68b6ed,
				0xf163b8e4,
				0xdccad731,
				0x85104263,
				574624663,
				287343814,
				612205898,
				0x3df8d2bb,
				840019705,
				0xa16dc729,
				793451934,
				821288114,
				0x52ec0d86,
				0xe3d077c1,
				376187827,
				0xb999a970,
				0x48fa1194,
				0x642247e9,
				0x8cc4a8fc,
				0x3f1aa0f0,
				752375421,
				0x90ef2233,
				0x4ec78749,
				0xd1c1d938,
				0xa2fe8cca,
				0xb3698d4,
				0x81cfa6f5,
				0xde28a57a,
				0x8e26dab7,
				0xbfa43fad,
				0x9de42c3a,
				0x920d5078,
				0xcc9b6a5f,
				0x4662547e,
				331544205,
				0xb8e890d8,
				0xf75e2e39,
				0xaff582c3,
				0x80be9f5d,
				0x937c69d0,
				766078933,
				313773861,
				0x993bc8ac,
				0x7da71018,
				0x636ee89c,
				0xbb7bdb3b,
				0x7809cd26,
				418672217,
				0xb701ec9a,
				0x9aa8834f,
				0x6e65e695,
				0xe67eaaff,
				0xcf0821bc,
				0xe8e6ef15,
				0x9bd9bae7,
				919489135,
				0x9d4ea9f,
				0x7cd629b0,
				0xb2af31a4,
				590424639,
				0x9430c6a5,
				0x66c035a2,
				0xbc37744e,
				0xcaa6fc82,
				0xd0b0e090,
				0xd81533a7,
				0x984af104,
				0xdaf741ec,
				0x500e7fcd,
				0xf62f1791,
				0xd68d764d,
				0xb04d43ef,
				0x4d54ccaa,
				81781910,
				0xb5e39ed1,
				0x881b4c6a,
				532201772,
				0x517f4665,
				0xea049d5e,
				895287692,
				0x7473fa87,
				0x412efb0b,
				492483431,
				0xd25292db,
				0x5633e910,
				0x47136dd6,
				0x618c9ad7,
				0xc7a37a1,
				344873464,
				0x3c89eb13,
				669961897,
				0xc935b761,
				0xe5ede11c,
				0xb13c7a47,
				0xdf599cd2,
				0x733f55f2,
				0xce791814,
				935293895,
				0xcdea53f7,
				0xaa5b5ffd,
				0x6f14df3d,
				0xdb867844,
				0xf381caaf,
				0xc43eb968,
				875313188,
				0x405fc2a3,
				0xc372161d,
				621591778,
				0x498b283c,
				0x9541ff0d,
				24197544,
				0xb3de080c,
				0xe49cd8b4,
				0xc1906456,
				0x84617bcb,
				0xb670d532,
				0x5c74486c,
				0x5742d0b8
			];
			var T8 = [
				0xf4a75051,
				0x4165537e,
				396673818,
				660510266,
				0xab6bcb3b,
				0x9d45f11f,
				0xfa58abac,
				0xe303934b,
				821712160,
				0x766df6ad,
				0xcc769188,
				38544885,
				0xe5d7fc4f,
				718002117,
				893681702,
				0x62a38fb5,
				0xb15a49de,
				0xba1b6725,
				0xea0e9845,
				0xfec0e15d,
				796197571,
				0x4cf01281,
				0x4697a38d,
				0xd3f9c66b,
				0x8f5fe703,
				0x929c9515,
				0x6d7aebbf,
				0x5259da95,
				0xbe832dd4,
				0x7421d358,
				0xe0692949,
				0xc9c8448e,
				0xc2896a75,
				0x8e7978f4,
				0x583e6b99,
				0xb971dd27,
				0xe14fb6be,
				0x88ad17f0,
				548169417,
				0xce3ab47d,
				0xdf4a1863,
				439452389,
				0x51336097,
				0x537f4562,
				0x6477e0b1,
				0x6bae84bb,
				0x81a01cfe,
				0x82b94f9,
				0x48685870,
				0x45fd198f,
				0xde6c8794,
				0x7bf8b752,
				0x73d323ab,
				0x4b02e272,
				529487843,
				0x55ab2a66,
				0xeb2807b2,
				0xb5c2032f,
				0xc57b9a86,
				923313619,
				679998e3,
				0xbfa5b223,
				57326082,
				377642221,
				0xcf1c2b8a,
				0x79b492a7,
				0x7f2f0f3,
				0x69e2a14e,
				0xdaf4cd65,
				96392454,
				878845905,
				0xa6fe8ac4,
				777231668,
				0xf355a0a2,
				0x8ae13205,
				0xf6eb75a4,
				0x83ec390b,
				0x60efaa40,
				0x719f065e,
				0x6e1051bd,
				562755902,
				0xdd063d96,
				0x3e05aedd,
				0xe6bd464d,
				0x548db591,
				0xc45d0571,
				0x6d46f04,
				0x5015ff60,
				0x98fb2419,
				0xbde997d6,
				0x4043cc89,
				0xd99e7767,
				0xe842bdb0,
				0x898b8807,
				425408743,
				0xc8eedb79,
				0x7c0a47a1,
				0x420fe97c,
				0x841ec9f8,
				0,
				0x80868309,
				736970802,
				292596766,
				0x5a724e6c,
				0xefffbfd,
				0x8538560f,
				0xaed51e3d,
				758720310,
				0xfd9640a,
				0x5ca62168,
				0x5b54d19b,
				908999204,
				0xa67b10c,
				0x57e70f93,
				0xee96d2b4,
				0x9b919e1b,
				0xc0c54f80,
				0xdc20a261,
				0x774b695a,
				303699484,
				0x93ba0ae2,
				0xa02ae5c0,
				585122620,
				454499602,
				0x90d0b0e,
				0x8bc7adf2,
				0xb6a8b92d,
				514443284,
				0xf1198557,
				0x75074caf,
				0x99ddbbee,
				0x7f60fda3,
				19308535,
				0x72f5bc5c,
				0x663bc544,
				0xfb7e345b,
				0x4329768b,
				600235211,
				0xedfc68b6,
				0xe4f163b8,
				836553431,
				0x63851042,
				0x97224013,
				0xc6112084,
				0x4a247d85,
				0xbb3df8d2,
				0xf93211ae,
				698445255,
				0x9e2f4b1d,
				0xb230f3dc,
				0x8652ec0d,
				0xc1e3d077,
				0xb3166c2b,
				0x70b999a9,
				0x9448fa11,
				0xe9642247,
				0xfc8cc4a8,
				0xf03f1aa0,
				0x7d2cd856,
				865136418,
				0x494ec787,
				953270745,
				0xcaa2fe8c,
				0xd40b3698,
				0xf581cfa6,
				0x7ade28a5,
				0xb78e26da,
				0xadbfa43f,
				983426092,
				0x78920d50,
				0x5fcc9b6a,
				0x7e466254,
				0x8d13c2f6,
				0xd8b8e890,
				972512814,
				0xc3aff582,
				0x5d80be9f,
				0xd0937c69,
				0xd52da96f,
				621982671,
				0xac993bc8,
				410887952,
				0x9c636ee8,
				0x3bbb7bdb,
				645401037,
				0x5918f46e,
				0x9ab701ec,
				0x4f9aa883,
				0x956e65e6,
				0xffe67eaa,
				0xbccf0821,
				367585007,
				0xe79bd9ba,
				0x6f36ce4a,
				0x9f09d4ea,
				0xb07cd629,
				0xa4b2af31,
				0x3f23312a,
				0xa59430c6,
				0xa266c035,
				0x4ebc3774,
				0x82caa6fc,
				0x90d0b0e0,
				0xa7d81533,
				77089521,
				0xecdaf741,
				0xcd500e7f,
				0x91f62f17,
				0x4dd68d76,
				0xefb04d43,
				0xaa4d54cc,
				0x9604dfe4,
				0xd1b5e39e,
				0x6a881b4c,
				740276417,
				0x65517f46,
				0x5eea049d,
				0x8c355d01,
				0x877473fa,
				0xb412efb,
				0x671d5ab3,
				0xdbd25292,
				274084841,
				0xd647136d,
				0xd7618c9a,
				0xa10c7a37,
				0xf8148e59,
				322734571,
				0xa927eece,
				0x61c935b7,
				484830689,
				0x47b13c7a,
				0xd2df599c,
				0xf2733f55,
				349075736,
				0xc737bf73,
				0xf7cdea53,
				0xfdaa5b5f,
				0x3d6f14df,
				0x44db8678,
				0xaff381ca,
				0x68c43eb9,
				607398968,
				0xa3405fc2,
				499347990,
				0xe2250cbc,
				0x3c498b28,
				0xd9541ff,
				0xa8017139,
				0xcb3de08,
				0xb4e49cd8,
				0x56c19064,
				0xcb84617b,
				850817237,
				0x6c5c7448,
				0xb85742d0
			];
			var U1 = [
				0,
				0xe090d0b,
				470948374,
				303765277,
				941896748,
				908933415,
				607530554,
				708780849,
				0x70486858,
				0x7e416553,
				0x6c5a724e,
				0x62537f45,
				0x486c5c74,
				0x4665517f,
				0x547e4662,
				0x5a774b69,
				0xe090d0b0,
				0xee99ddbb,
				0xfc82caa6,
				0xf28bc7ad,
				0xd8b4e49c,
				0xd6bde997,
				0xc4a6fe8a,
				0xcaaff381,
				0x90d8b8e8,
				0x9ed1b5e3,
				0x8ccaa2fe,
				0x82c3aff5,
				0xa8fc8cc4,
				0xa6f581cf,
				0xb4ee96d2,
				0xbae79bd9,
				0xdb3bbb7b,
				0xd532b670,
				0xc729a16d,
				0xc920ac66,
				0xe31f8f57,
				0xed16825c,
				0xff0d9541,
				0xf104984a,
				0xab73d323,
				0xa57ade28,
				0xb761c935,
				0xb968c43e,
				0x9357e70f,
				0x9d5eea04,
				0x8f45fd19,
				0x814cf012,
				0x3bab6bcb,
				899835584,
				666464733,
				699432150,
				59727847,
				0xd8652ec,
				530400753,
				294930682,
				0x4be30393,
				0x45ea0e98,
				0x57f11985,
				0x59f8148e,
				0x73c737bf,
				0x7dce3ab4,
				0x6fd52da9,
				0x61dc20a2,
				0xad766df6,
				0xa37f60fd,
				0xb16477e0,
				0xbf6d7aeb,
				0x955259da,
				0x9b5b54d1,
				0x894043cc,
				0x87494ec7,
				0xdd3e05ae,
				0xd33708a5,
				0xc12c1fb8,
				0xcf2512b3,
				0xe51a3182,
				0xeb133c89,
				0xf9082b94,
				0xf701269f,
				0x4de6bd46,
				0x43efb04d,
				0x51f4a750,
				0x5ffdaa5b,
				0x75c2896a,
				0x7bcb8461,
				0x69d0937c,
				0x67d99e77,
				0x3daed51e,
				866637845,
				566021896,
				800440835,
				92987698,
				0xb83ec39,
				429456164,
				395441711,
				0x764dd68d,
				0x7844db86,
				0x6a5fcc9b,
				0x6456c190,
				0x4e69e2a1,
				0x4060efaa,
				0x527bf8b7,
				0x5c72f5bc,
				0x605bed5,
				0x80cb3de,
				437757123,
				337553864,
				0x3e218af9,
				807962610,
				573804783,
				742039012,
				0x96dd063d,
				0x98d40b36,
				0x8acf1c2b,
				0x84c61120,
				0xaef93211,
				0xa0f03f1a,
				0xb2eb2807,
				0xbce2250c,
				0xe6956e65,
				0xe89c636e,
				0xfa877473,
				0xf48e7978,
				0xdeb15a49,
				0xd0b85742,
				0xc2a3405f,
				0xccaa4d54,
				0x41ecdaf7,
				0x4fe5d7fc,
				0x5dfec0e1,
				0x53f7cdea,
				0x79c8eedb,
				0x77c1e3d0,
				0x65daf4cd,
				0x6bd3f9c6,
				832877231,
				0x3fadbfa4,
				766945465,
				599762354,
				0x9808683,
				0x7898b88,
				361929877,
				463180190,
				0xa17c0a47,
				0xaf75074c,
				0xbd6e1051,
				0xb3671d5a,
				0x99583e6b,
				0x97513360,
				0x854a247d,
				0x8b432976,
				0xd134621f,
				0xdf3d6f14,
				0xcd267809,
				0xc32f7502,
				0xe9105633,
				0xe7195b38,
				0xf5024c25,
				0xfb0b412e,
				0x9ad7618c,
				0x94de6c87,
				0x86c57b9a,
				0x88cc7691,
				0xa2f355a0,
				0xacfa58ab,
				0xbee14fb6,
				0xb0e842bd,
				0xea9f09d4,
				0xe49604df,
				0xf68d13c2,
				0xf8841ec9,
				0xd2bb3df8,
				0xdcb230f3,
				0xcea927ee,
				0xc0a02ae5,
				0x7a47b13c,
				0x744ebc37,
				0x6655ab2a,
				0x685ca621,
				0x42638510,
				0x4c6a881b,
				0x5e719f06,
				0x5078920d,
				0xa0fd964,
				67556463,
				371049330,
				404016761,
				841739592,
				0x3c22e043,
				775550814,
				540080725,
				0xec9ab701,
				0xe293ba0a,
				0xf088ad17,
				0xfe81a01c,
				0xd4be832d,
				0xdab78e26,
				0xc8ac993b,
				0xc6a59430,
				0x9cd2df59,
				0x92dbd252,
				0x80c0c54f,
				0x8ec9c844,
				0xa4f6eb75,
				0xaaffe67e,
				0xb8e4f163,
				0xb6edfc68,
				0xc0a67b1,
				33778362,
				270040487,
				504459436,
				875451293,
				975658646,
				675039627,
				641025152,
				0x7c420fe9,
				0x724b02e2,
				0x605015ff,
				0x6e5918f4,
				0x44663bc5,
				0x4a6f36ce,
				0x587421d3,
				0x567d2cd8,
				933301370,
				967311729,
				733156972,
				632953703,
				0xf853856,
				25965917,
				328671808,
				496906059,
				0x47e96422,
				0x49e06929,
				0x5bfb7e34,
				0x55f2733f,
				0x7fcd500e,
				0x71c45d05,
				0x63df4a18,
				0x6dd64713,
				0xd731dcca,
				0xd938d1c1,
				0xcb23c6dc,
				0xc52acbd7,
				0xef15e8e6,
				0xe11ce5ed,
				0xf307f2f0,
				0xfd0efffb,
				0xa779b492,
				0xa970b999,
				0xbb6bae84,
				0xb562a38f,
				0x9f5d80be,
				0x91548db5,
				0x834f9aa8,
				0x8d4697a3
			];
			var U2 = [
				0,
				0xb0e090d,
				370938394,
				487725847,
				741876788,
				657861945,
				975451694,
				824852259,
				0x58704868,
				0x537e4165,
				0x4e6c5a72,
				0x4562537f,
				0x74486c5c,
				0x7f466551,
				0x62547e46,
				0x695a774b,
				0xb0e090d0,
				0xbbee99dd,
				0xa6fc82ca,
				0xadf28bc7,
				0x9cd8b4e4,
				0x97d6bde9,
				0x8ac4a6fe,
				0x81caaff3,
				0xe890d8b8,
				0xe39ed1b5,
				0xfe8ccaa2,
				0xf582c3af,
				0xc4a8fc8c,
				0xcfa6f581,
				0xd2b4ee96,
				0xd9bae79b,
				0x7bdb3bbb,
				0x70d532b6,
				0x6dc729a1,
				0x66c920ac,
				0x57e31f8f,
				0x5ced1682,
				0x41ff0d95,
				0x4af10498,
				598438867,
				681933534,
				901210569,
				0x3eb968c4,
				0xf9357e7,
				77422314,
				428819965,
				310463728,
				0xcb3bab6b,
				0xc035a266,
				0xdd27b971,
				0xd629b07c,
				0xe7038f5f,
				0xec0d8652,
				0xf11f9d45,
				0xfa119448,
				0x934be303,
				0x9845ea0e,
				0x8557f119,
				0x8e59f814,
				0xbf73c737,
				0xb47dce3a,
				0xa96fd52d,
				0xa261dc20,
				0xf6ad766d,
				0xfda37f60,
				0xe0b16477,
				0xebbf6d7a,
				0xda955259,
				0xd19b5b54,
				0xcc894043,
				0xc787494e,
				0xaedd3e05,
				0xa5d33708,
				0xb8c12c1f,
				0xb3cf2512,
				0x82e51a31,
				0x89eb133c,
				0x94f9082b,
				0x9ff70126,
				0x464de6bd,
				0x4d43efb0,
				0x5051f4a7,
				0x5b5ffdaa,
				0x6a75c289,
				0x617bcb84,
				0x7c69d093,
				0x7767d99e,
				507358933,
				355706840,
				0x821bccf,
				53458370,
				839224033,
				957055980,
				605657339,
				790073846,
				0x8d764dd6,
				0x867844db,
				0x9b6a5fcc,
				0x906456c1,
				0xa14e69e2,
				0xaa4060ef,
				0xb7527bf8,
				0xbc5c72f5,
				0xd50605be,
				0xde080cb3,
				0xc31a17a4,
				0xc8141ea9,
				0xf93e218a,
				0xf2302887,
				0xef223390,
				0xe42c3a9d,
				0x3d96dd06,
				915985419,
				730517276,
				545572369,
				296679730,
				446754879,
				0x7b2eb28,
				0xcbce225,
				0x65e6956e,
				0x6ee89c63,
				0x73fa8774,
				0x78f48e79,
				0x49deb15a,
				0x42d0b857,
				0x5fc2a340,
				0x54ccaa4d,
				0xf741ecda,
				0xfc4fe5d7,
				0xe15dfec0,
				0xea53f7cd,
				0xdb79c8ee,
				0xd077c1e3,
				0xcd65daf4,
				0xc66bd3f9,
				0xaf31a4b2,
				0xa43fadbf,
				0xb92db6a8,
				0xb223bfa5,
				0x83098086,
				0x8807898b,
				0x9515929c,
				0x9e1b9b91,
				0x47a17c0a,
				0x4caf7507,
				0x51bd6e10,
				0x5ab3671d,
				0x6b99583e,
				0x60975133,
				0x7d854a24,
				0x768b4329,
				533804130,
				350174575,
				0x9cd2678,
				46346101,
				870912086,
				954669403,
				636813900,
				788204353,
				0x8c9ad761,
				0x8794de6c,
				0x9a86c57b,
				0x9188cc76,
				0xa0a2f355,
				0xabacfa58,
				0xb6bee14f,
				0xbdb0e842,
				0xd4ea9f09,
				0xdfe49604,
				0xc2f68d13,
				0xc9f8841e,
				0xf8d2bb3d,
				0xf3dcb230,
				0xeecea927,
				0xe5c0a02a,
				0x3c7a47b1,
				930369212,
				711349675,
				560487590,
				272786309,
				457992840,
				0x65e719f,
				0xd507892,
				0x640a0fd9,
				0x6f0406d4,
				0x72161dc3,
				0x791814ce,
				0x48322bed,
				0x433c22e0,
				0x5e2e39f7,
				0x552030fa,
				32283319,
				0xae293ba,
				401639597,
				486441376,
				768917123,
				651868046,
				0x3bc8ac99,
				818324884,
				0x599cd2df,
				0x5292dbd2,
				0x4f80c0c5,
				0x448ec9c8,
				0x75a4f6eb,
				0x7eaaffe6,
				0x63b8e4f1,
				0x68b6edfc,
				0xb10c0a67,
				0xba02036a,
				0xa710187d,
				0xac1e1170,
				0x9d342e53,
				0x963a275e,
				0x8b283c49,
				0x80263544,
				0xe97c420f,
				0xe2724b02,
				0xff605015,
				0xf46e5918,
				0xc544663b,
				0xce4a6f36,
				0xd3587421,
				0xd8567d2c,
				0x7a37a10c,
				0x7139a801,
				0x6c2bb316,
				0x6725ba1b,
				0x560f8538,
				0x5d018c35,
				0x40139722,
				0x4b1d9e2f,
				575138148,
				692707433,
				878443390,
				0x3f55f273,
				0xe7fcd50,
				91341917,
				409198410,
				325965383,
				0xcad731dc,
				0xc1d938d1,
				0xdccb23c6,
				0xd7c52acb,
				0xe6ef15e8,
				0xede11ce5,
				0xf0f307f2,
				0xfbfd0eff,
				0x92a779b4,
				0x99a970b9,
				0x84bb6bae,
				0x8fb562a3,
				0xbe9f5d80,
				0xb591548d,
				0xa8834f9a,
				0xa38d4697
			];
			var U3 = [
				0,
				0xd0b0e09,
				437656594,
				387781147,
				875313188,
				958871085,
				775562294,
				590424639,
				0x68587048,
				0x65537e41,
				0x724e6c5a,
				0x7f456253,
				0x5c74486c,
				0x517f4665,
				0x4662547e,
				0x4b695a77,
				0xd0b0e090,
				0xddbbee99,
				0xcaa6fc82,
				0xc7adf28b,
				0xe49cd8b4,
				0xe997d6bd,
				0xfe8ac4a6,
				0xf381caaf,
				0xb8e890d8,
				0xb5e39ed1,
				0xa2fe8cca,
				0xaff582c3,
				0x8cc4a8fc,
				0x81cfa6f5,
				0x96d2b4ee,
				0x9bd9bae7,
				0xbb7bdb3b,
				0xb670d532,
				0xa16dc729,
				0xac66c920,
				0x8f57e31f,
				0x825ced16,
				0x9541ff0d,
				0x984af104,
				0xd323ab73,
				0xde28a57a,
				0xc935b761,
				0xc43eb968,
				0xe70f9357,
				0xea049d5e,
				0xfd198f45,
				0xf012814c,
				0x6bcb3bab,
				0x66c035a2,
				0x71dd27b9,
				0x7cd629b0,
				0x5fe7038f,
				0x52ec0d86,
				0x45f11f9d,
				0x48fa1194,
				59984867,
				0xe9845ea,
				428169201,
				344873464,
				935293895,
				984907214,
				766078933,
				547512796,
				0x6df6ad76,
				0x60fda37f,
				0x77e0b164,
				0x7aebbf6d,
				0x59da9552,
				0x54d19b5b,
				0x43cc8940,
				0x4ec78749,
				95345982,
				0x8a5d337,
				532201772,
				313773861,
				830661914,
				0x3c89eb13,
				731183368,
				648017665,
				0xbd464de6,
				0xb04d43ef,
				0xa75051f4,
				0xaa5b5ffd,
				0x896a75c2,
				0x84617bcb,
				0x937c69d0,
				0x9e7767d9,
				0xd51e3dae,
				0xd81533a7,
				0xcf0821bc,
				0xc2032fb5,
				0xe132058a,
				0xec390b83,
				0xfb241998,
				0xf62f1791,
				0xd68d764d,
				0xdb867844,
				0xcc9b6a5f,
				0xc1906456,
				0xe2a14e69,
				0xefaa4060,
				0xf8b7527b,
				0xf5bc5c72,
				0xbed50605,
				0xb3de080c,
				0xa4c31a17,
				0xa9c8141e,
				0x8af93e21,
				0x87f23028,
				0x90ef2233,
				0x9de42c3a,
				0x63d96dd,
				0xb3698d4,
				472615631,
				287343814,
				840019705,
				0x3f1aa0f0,
				671593195,
				621591778,
				0x6e65e695,
				0x636ee89c,
				0x7473fa87,
				0x7978f48e,
				0x5a49deb1,
				0x5742d0b8,
				0x405fc2a3,
				0x4d54ccaa,
				0xdaf741ec,
				0xd7fc4fe5,
				0xc0e15dfe,
				0xcdea53f7,
				0xeedb79c8,
				0xe3d077c1,
				0xf4cd65da,
				0xf9c66bd3,
				0xb2af31a4,
				0xbfa43fad,
				0xa8b92db6,
				0xa5b223bf,
				0x86830980,
				0x8b880789,
				0x9c951592,
				0x919e1b9b,
				0xa47a17c,
				0x74caf75,
				273792366,
				492483431,
				1047239e3,
				861968209,
				612205898,
				695634755,
				0x621fd134,
				0x6f14df3d,
				0x7809cd26,
				0x7502c32f,
				0x5633e910,
				0x5b38e719,
				0x4c25f502,
				0x412efb0b,
				0x618c9ad7,
				0x6c8794de,
				0x7b9a86c5,
				0x769188cc,
				0x55a0a2f3,
				0x58abacfa,
				0x4fb6bee1,
				0x42bdb0e8,
				0x9d4ea9f,
				81781910,
				331544205,
				516552836,
				0x3df8d2bb,
				821288114,
				669961897,
				719700128,
				0xb13c7a47,
				0xbc37744e,
				0xab2a6655,
				0xa621685c,
				0x85104263,
				0x881b4c6a,
				0x9f065e71,
				0x920d5078,
				0xd9640a0f,
				0xd46f0406,
				0xc372161d,
				0xce791814,
				0xed48322b,
				0xe0433c22,
				0xf75e2e39,
				0xfa552030,
				0xb701ec9a,
				0xba0ae293,
				0xad17f088,
				0xa01cfe81,
				0x832dd4be,
				0x8e26dab7,
				0x993bc8ac,
				0x9430c6a5,
				0xdf599cd2,
				0xd25292db,
				0xc54f80c0,
				0xc8448ec9,
				0xeb75a4f6,
				0xe67eaaff,
				0xf163b8e4,
				0xfc68b6ed,
				0x67b10c0a,
				0x6aba0203,
				0x7da71018,
				0x70ac1e11,
				0x539d342e,
				0x5e963a27,
				0x498b283c,
				0x44802635,
				0xfe97c42,
				48394827,
				369057872,
				418672217,
				0x3bc54466,
				919489135,
				567498868,
				752375421,
				0xc7a37a1,
				24197544,
				376187827,
				459744698,
				945164165,
				895287692,
				574624663,
				793451934,
				0x642247e9,
				0x692949e0,
				0x7e345bfb,
				0x733f55f2,
				0x500e7fcd,
				0x5d0571c4,
				0x4a1863df,
				0x47136dd6,
				0xdccad731,
				0xd1c1d938,
				0xc6dccb23,
				0xcbd7c52a,
				0xe8e6ef15,
				0xe5ede11c,
				0xf2f0f307,
				0xfffbfd0e,
				0xb492a779,
				0xb999a970,
				0xae84bb6b,
				0xa38fb562,
				0x80be9f5d,
				0x8db59154,
				0x9aa8834f,
				0x97a38d46
			];
			var U4 = [
				0,
				0x90d0b0e,
				303699484,
				454499602,
				607398968,
				758720310,
				908999204,
				0x3f23312a,
				0x48685870,
				0x4165537e,
				0x5a724e6c,
				0x537f4562,
				0x6c5c7448,
				0x65517f46,
				0x7e466254,
				0x774b695a,
				0x90d0b0e0,
				0x99ddbbee,
				0x82caa6fc,
				0x8bc7adf2,
				0xb4e49cd8,
				0xbde997d6,
				0xa6fe8ac4,
				0xaff381ca,
				0xd8b8e890,
				0xd1b5e39e,
				0xcaa2fe8c,
				0xc3aff582,
				0xfc8cc4a8,
				0xf581cfa6,
				0xee96d2b4,
				0xe79bd9ba,
				0x3bbb7bdb,
				850817237,
				698445255,
				548169417,
				529487843,
				377642221,
				0xd9541ff,
				77089521,
				0x73d323ab,
				0x7ade28a5,
				0x61c935b7,
				0x68c43eb9,
				0x57e70f93,
				0x5eea049d,
				0x45fd198f,
				0x4cf01281,
				0xab6bcb3b,
				0xa266c035,
				0xb971dd27,
				0xb07cd629,
				0x8f5fe703,
				0x8652ec0d,
				0x9d45f11f,
				0x9448fa11,
				0xe303934b,
				0xea0e9845,
				0xf1198557,
				0xf8148e59,
				0xc737bf73,
				0xce3ab47d,
				0xd52da96f,
				0xdc20a261,
				0x766df6ad,
				0x7f60fda3,
				0x6477e0b1,
				0x6d7aebbf,
				0x5259da95,
				0x5b54d19b,
				0x4043cc89,
				0x494ec787,
				0x3e05aedd,
				923313619,
				740276417,
				621982671,
				439452389,
				322734571,
				0x82b94f9,
				19308535,
				0xe6bd464d,
				0xefb04d43,
				0xf4a75051,
				0xfdaa5b5f,
				0xc2896a75,
				0xcb84617b,
				0xd0937c69,
				0xd99e7767,
				0xaed51e3d,
				0xa7d81533,
				0xbccf0821,
				0xb5c2032f,
				0x8ae13205,
				0x83ec390b,
				0x98fb2419,
				0x91f62f17,
				0x4dd68d76,
				0x44db8678,
				0x5fcc9b6a,
				0x56c19064,
				0x69e2a14e,
				0x60efaa40,
				0x7bf8b752,
				0x72f5bc5c,
				96392454,
				0xcb3de08,
				396673818,
				514443284,
				562755902,
				679998e3,
				865136418,
				983426092,
				0xdd063d96,
				0xd40b3698,
				0xcf1c2b8a,
				0xc6112084,
				0xf93211ae,
				0xf03f1aa0,
				0xeb2807b2,
				0xe2250cbc,
				0x956e65e6,
				0x9c636ee8,
				0x877473fa,
				0x8e7978f4,
				0xb15a49de,
				0xb85742d0,
				0xa3405fc2,
				0xaa4d54cc,
				0xecdaf741,
				0xe5d7fc4f,
				0xfec0e15d,
				0xf7cdea53,
				0xc8eedb79,
				0xc1e3d077,
				0xdaf4cd65,
				0xd3f9c66b,
				0xa4b2af31,
				0xadbfa43f,
				0xb6a8b92d,
				0xbfa5b223,
				0x80868309,
				0x898b8807,
				0x929c9515,
				0x9b919e1b,
				0x7c0a47a1,
				0x75074caf,
				0x6e1051bd,
				0x671d5ab3,
				0x583e6b99,
				0x51336097,
				0x4a247d85,
				0x4329768b,
				878845905,
				0x3d6f14df,
				645401037,
				796197571,
				274084841,
				425408743,
				38544885,
				0xb412efb,
				0xd7618c9a,
				0xde6c8794,
				0xc57b9a86,
				0xcc769188,
				0xf355a0a2,
				0xfa58abac,
				0xe14fb6be,
				0xe842bdb0,
				0x9f09d4ea,
				0x9604dfe4,
				0x8d13c2f6,
				0x841ec9f8,
				0xbb3df8d2,
				0xb230f3dc,
				0xa927eece,
				0xa02ae5c0,
				0x47b13c7a,
				0x4ebc3774,
				0x55ab2a66,
				0x5ca62168,
				0x63851042,
				0x6a881b4c,
				0x719f065e,
				0x78920d50,
				0xfd9640a,
				0x6d46f04,
				499347990,
				349075736,
				736970802,
				585122620,
				972512814,
				821712160,
				0x9ab701ec,
				0x93ba0ae2,
				0x88ad17f0,
				0x81a01cfe,
				0xbe832dd4,
				0xb78e26da,
				0xac993bc8,
				0xa59430c6,
				0xd2df599c,
				0xdbd25292,
				0xc0c54f80,
				0xc9c8448e,
				0xf6eb75a4,
				0xffe67eaa,
				0xe4f163b8,
				0xedfc68b6,
				0xa67b10c,
				57326082,
				410887952,
				292596766,
				777231668,
				660510266,
				0x3c498b28,
				893681702,
				0x420fe97c,
				0x4b02e272,
				0x5015ff60,
				0x5918f46e,
				0x663bc544,
				0x6f36ce4a,
				0x7421d358,
				0x7d2cd856,
				0xa10c7a37,
				0xa8017139,
				0xb3166c2b,
				0xba1b6725,
				0x8538560f,
				0x8c355d01,
				0x97224013,
				0x9e2f4b1d,
				0xe9642247,
				0xe0692949,
				0xfb7e345b,
				0xf2733f55,
				0xcd500e7f,
				0xc45d0571,
				0xdf4a1863,
				0xd647136d,
				836553431,
				953270745,
				600235211,
				718002117,
				367585007,
				484830689,
				0x7f2f0f3,
				0xefffbfd,
				0x79b492a7,
				0x70b999a9,
				0x6bae84bb,
				0x62a38fb5,
				0x5d80be9f,
				0x548db591,
				0x4f9aa883,
				0x4697a38d
			];
			function convertToInt32(bytes) {
				var result = [];
				for (var i = 0; i < bytes.length; i += 4) result.push(bytes[i] << 24 | bytes[i + 1] << 16 | bytes[i + 2] << 8 | bytes[i + 3]);
				return result;
			}
			var AES = function(key) {
				if (!(this instanceof AES)) throw Error("AES must be instanitated with `new`");
				Object.defineProperty(this, "key", { value: coerceArray(key, true) });
				this._prepare();
			};
			AES.prototype._prepare = function() {
				var rounds = numberOfRounds[this.key.length];
				if (rounds == null) throw new Error("invalid key size (must be 16, 24 or 32 bytes)");
				this._Ke = [];
				this._Kd = [];
				for (var i = 0; i <= rounds; i++) {
					this._Ke.push([
						0,
						0,
						0,
						0
					]);
					this._Kd.push([
						0,
						0,
						0,
						0
					]);
				}
				var roundKeyCount = (rounds + 1) * 4;
				var KC = this.key.length / 4;
				var tk = convertToInt32(this.key);
				var index;
				for (var i = 0; i < KC; i++) {
					index = i >> 2;
					this._Ke[index][i % 4] = tk[i];
					this._Kd[rounds - index][i % 4] = tk[i];
				}
				var rconpointer = 0;
				var t = KC, tt;
				while (t < roundKeyCount) {
					tt = tk[KC - 1];
					tk[0] ^= S[tt >> 16 & 255] << 24 ^ S[tt >> 8 & 255] << 16 ^ S[tt & 255] << 8 ^ S[tt >> 24 & 255] ^ rcon[rconpointer] << 24;
					rconpointer += 1;
					if (KC != 8) for (var i = 1; i < KC; i++) tk[i] ^= tk[i - 1];
					else {
						for (var i = 1; i < KC / 2; i++) tk[i] ^= tk[i - 1];
						tt = tk[KC / 2 - 1];
						tk[KC / 2] ^= S[tt & 255] ^ S[tt >> 8 & 255] << 8 ^ S[tt >> 16 & 255] << 16 ^ S[tt >> 24 & 255] << 24;
						for (var i = KC / 2 + 1; i < KC; i++) tk[i] ^= tk[i - 1];
					}
					var i = 0, r, c;
					while (i < KC && t < roundKeyCount) {
						r = t >> 2;
						c = t % 4;
						this._Ke[r][c] = tk[i];
						this._Kd[rounds - r][c] = tk[i++];
						t++;
					}
				}
				for (var r = 1; r < rounds; r++) for (var c = 0; c < 4; c++) {
					tt = this._Kd[r][c];
					this._Kd[r][c] = U1[tt >> 24 & 255] ^ U2[tt >> 16 & 255] ^ U3[tt >> 8 & 255] ^ U4[tt & 255];
				}
			};
			AES.prototype.encrypt = function(plaintext) {
				if (plaintext.length != 16) throw new Error("invalid plaintext size (must be 16 bytes)");
				var rounds = this._Ke.length - 1;
				var a = [
					0,
					0,
					0,
					0
				];
				var t = convertToInt32(plaintext);
				for (var i = 0; i < 4; i++) t[i] ^= this._Ke[0][i];
				for (var r = 1; r < rounds; r++) {
					for (var i = 0; i < 4; i++) a[i] = T1[t[i] >> 24 & 255] ^ T2[t[(i + 1) % 4] >> 16 & 255] ^ T3[t[(i + 2) % 4] >> 8 & 255] ^ T4[t[(i + 3) % 4] & 255] ^ this._Ke[r][i];
					t = a.slice();
				}
				var result = createArray(16), tt;
				for (var i = 0; i < 4; i++) {
					tt = this._Ke[rounds][i];
					result[4 * i] = (S[t[i] >> 24 & 255] ^ tt >> 24) & 255;
					result[4 * i + 1] = (S[t[(i + 1) % 4] >> 16 & 255] ^ tt >> 16) & 255;
					result[4 * i + 2] = (S[t[(i + 2) % 4] >> 8 & 255] ^ tt >> 8) & 255;
					result[4 * i + 3] = (S[t[(i + 3) % 4] & 255] ^ tt) & 255;
				}
				return result;
			};
			AES.prototype.decrypt = function(ciphertext) {
				if (ciphertext.length != 16) throw new Error("invalid ciphertext size (must be 16 bytes)");
				var rounds = this._Kd.length - 1;
				var a = [
					0,
					0,
					0,
					0
				];
				var t = convertToInt32(ciphertext);
				for (var i = 0; i < 4; i++) t[i] ^= this._Kd[0][i];
				for (var r = 1; r < rounds; r++) {
					for (var i = 0; i < 4; i++) a[i] = T5[t[i] >> 24 & 255] ^ T6[t[(i + 3) % 4] >> 16 & 255] ^ T7[t[(i + 2) % 4] >> 8 & 255] ^ T8[t[(i + 1) % 4] & 255] ^ this._Kd[r][i];
					t = a.slice();
				}
				var result = createArray(16), tt;
				for (var i = 0; i < 4; i++) {
					tt = this._Kd[rounds][i];
					result[4 * i] = (Si[t[i] >> 24 & 255] ^ tt >> 24) & 255;
					result[4 * i + 1] = (Si[t[(i + 3) % 4] >> 16 & 255] ^ tt >> 16) & 255;
					result[4 * i + 2] = (Si[t[(i + 2) % 4] >> 8 & 255] ^ tt >> 8) & 255;
					result[4 * i + 3] = (Si[t[(i + 1) % 4] & 255] ^ tt) & 255;
				}
				return result;
			};
			/**
			*  Mode Of Operation - Electonic Codebook (ECB)
			*/
			var ModeOfOperationECB = function(key) {
				if (!(this instanceof ModeOfOperationECB)) throw Error("AES must be instanitated with `new`");
				this.description = "Electronic Code Block";
				this.name = "ecb";
				this._aes = new AES(key);
			};
			ModeOfOperationECB.prototype.encrypt = function(plaintext) {
				plaintext = coerceArray(plaintext);
				if (plaintext.length % 16 !== 0) throw new Error("invalid plaintext size (must be multiple of 16 bytes)");
				var ciphertext = createArray(plaintext.length);
				var block = createArray(16);
				for (var i = 0; i < plaintext.length; i += 16) {
					copyArray(plaintext, block, 0, i, i + 16);
					block = this._aes.encrypt(block);
					copyArray(block, ciphertext, i);
				}
				return ciphertext;
			};
			ModeOfOperationECB.prototype.decrypt = function(ciphertext) {
				ciphertext = coerceArray(ciphertext);
				if (ciphertext.length % 16 !== 0) throw new Error("invalid ciphertext size (must be multiple of 16 bytes)");
				var plaintext = createArray(ciphertext.length);
				var block = createArray(16);
				for (var i = 0; i < ciphertext.length; i += 16) {
					copyArray(ciphertext, block, 0, i, i + 16);
					block = this._aes.decrypt(block);
					copyArray(block, plaintext, i);
				}
				return plaintext;
			};
			/**
			*  Mode Of Operation - Cipher Block Chaining (CBC)
			*/
			var ModeOfOperationCBC = function(key, iv) {
				if (!(this instanceof ModeOfOperationCBC)) throw Error("AES must be instanitated with `new`");
				this.description = "Cipher Block Chaining";
				this.name = "cbc";
				if (!iv) iv = createArray(16);
				else if (iv.length != 16) throw new Error("invalid initialation vector size (must be 16 bytes)");
				this._lastCipherblock = coerceArray(iv, true);
				this._aes = new AES(key);
			};
			ModeOfOperationCBC.prototype.encrypt = function(plaintext) {
				plaintext = coerceArray(plaintext);
				if (plaintext.length % 16 !== 0) throw new Error("invalid plaintext size (must be multiple of 16 bytes)");
				var ciphertext = createArray(plaintext.length);
				var block = createArray(16);
				for (var i = 0; i < plaintext.length; i += 16) {
					copyArray(plaintext, block, 0, i, i + 16);
					for (var j = 0; j < 16; j++) block[j] ^= this._lastCipherblock[j];
					this._lastCipherblock = this._aes.encrypt(block);
					copyArray(this._lastCipherblock, ciphertext, i);
				}
				return ciphertext;
			};
			ModeOfOperationCBC.prototype.decrypt = function(ciphertext) {
				ciphertext = coerceArray(ciphertext);
				if (ciphertext.length % 16 !== 0) throw new Error("invalid ciphertext size (must be multiple of 16 bytes)");
				var plaintext = createArray(ciphertext.length);
				var block = createArray(16);
				for (var i = 0; i < ciphertext.length; i += 16) {
					copyArray(ciphertext, block, 0, i, i + 16);
					block = this._aes.decrypt(block);
					for (var j = 0; j < 16; j++) plaintext[i + j] = block[j] ^ this._lastCipherblock[j];
					copyArray(ciphertext, this._lastCipherblock, 0, i, i + 16);
				}
				return plaintext;
			};
			/**
			*  Mode Of Operation - Cipher Feedback (CFB)
			*/
			var ModeOfOperationCFB = function(key, iv, segmentSize) {
				if (!(this instanceof ModeOfOperationCFB)) throw Error("AES must be instanitated with `new`");
				this.description = "Cipher Feedback";
				this.name = "cfb";
				if (!iv) iv = createArray(16);
				else if (iv.length != 16) throw new Error("invalid initialation vector size (must be 16 size)");
				if (!segmentSize) segmentSize = 1;
				this.segmentSize = segmentSize;
				this._shiftRegister = coerceArray(iv, true);
				this._aes = new AES(key);
			};
			ModeOfOperationCFB.prototype.encrypt = function(plaintext) {
				if (plaintext.length % this.segmentSize != 0) throw new Error("invalid plaintext size (must be segmentSize bytes)");
				var encrypted = coerceArray(plaintext, true);
				var xorSegment;
				for (var i = 0; i < encrypted.length; i += this.segmentSize) {
					xorSegment = this._aes.encrypt(this._shiftRegister);
					for (var j = 0; j < this.segmentSize; j++) encrypted[i + j] ^= xorSegment[j];
					copyArray(this._shiftRegister, this._shiftRegister, 0, this.segmentSize);
					copyArray(encrypted, this._shiftRegister, 16 - this.segmentSize, i, i + this.segmentSize);
				}
				return encrypted;
			};
			ModeOfOperationCFB.prototype.decrypt = function(ciphertext) {
				if (ciphertext.length % this.segmentSize != 0) throw new Error("invalid ciphertext size (must be segmentSize bytes)");
				var plaintext = coerceArray(ciphertext, true);
				var xorSegment;
				for (var i = 0; i < plaintext.length; i += this.segmentSize) {
					xorSegment = this._aes.encrypt(this._shiftRegister);
					for (var j = 0; j < this.segmentSize; j++) plaintext[i + j] ^= xorSegment[j];
					copyArray(this._shiftRegister, this._shiftRegister, 0, this.segmentSize);
					copyArray(ciphertext, this._shiftRegister, 16 - this.segmentSize, i, i + this.segmentSize);
				}
				return plaintext;
			};
			/**
			*  Mode Of Operation - Output Feedback (OFB)
			*/
			var ModeOfOperationOFB = function(key, iv) {
				if (!(this instanceof ModeOfOperationOFB)) throw Error("AES must be instanitated with `new`");
				this.description = "Output Feedback";
				this.name = "ofb";
				if (!iv) iv = createArray(16);
				else if (iv.length != 16) throw new Error("invalid initialation vector size (must be 16 bytes)");
				this._lastPrecipher = coerceArray(iv, true);
				this._lastPrecipherIndex = 16;
				this._aes = new AES(key);
			};
			ModeOfOperationOFB.prototype.encrypt = function(plaintext) {
				var encrypted = coerceArray(plaintext, true);
				for (var i = 0; i < encrypted.length; i++) {
					if (this._lastPrecipherIndex === 16) {
						this._lastPrecipher = this._aes.encrypt(this._lastPrecipher);
						this._lastPrecipherIndex = 0;
					}
					encrypted[i] ^= this._lastPrecipher[this._lastPrecipherIndex++];
				}
				return encrypted;
			};
			ModeOfOperationOFB.prototype.decrypt = ModeOfOperationOFB.prototype.encrypt;
			/**
			*  Counter object for CTR common mode of operation
			*/
			var Counter = function(initialValue) {
				if (!(this instanceof Counter)) throw Error("Counter must be instanitated with `new`");
				if (initialValue !== 0 && !initialValue) initialValue = 1;
				if (typeof initialValue === "number") {
					this._counter = createArray(16);
					this.setValue(initialValue);
				} else this.setBytes(initialValue);
			};
			Counter.prototype.setValue = function(value) {
				if (typeof value !== "number" || parseInt(value) != value) throw new Error("invalid counter value (must be an integer)");
				if (value > Number.MAX_SAFE_INTEGER) throw new Error("integer value out of safe range");
				for (var index = 15; index >= 0; --index) {
					this._counter[index] = value % 256;
					value = parseInt(value / 256);
				}
			};
			Counter.prototype.setBytes = function(bytes) {
				bytes = coerceArray(bytes, true);
				if (bytes.length != 16) throw new Error("invalid counter bytes size (must be 16 bytes)");
				this._counter = bytes;
			};
			Counter.prototype.increment = function() {
				for (var i = 15; i >= 0; i--) if (this._counter[i] === 255) this._counter[i] = 0;
				else {
					this._counter[i]++;
					break;
				}
			};
			/**
			*  Mode Of Operation - Counter (CTR)
			*/
			var ModeOfOperationCTR = function(key, counter) {
				if (!(this instanceof ModeOfOperationCTR)) throw Error("AES must be instanitated with `new`");
				this.description = "Counter";
				this.name = "ctr";
				if (!(counter instanceof Counter)) counter = new Counter(counter);
				this._counter = counter;
				this._remainingCounter = null;
				this._remainingCounterIndex = 16;
				this._aes = new AES(key);
			};
			ModeOfOperationCTR.prototype.encrypt = function(plaintext) {
				var encrypted = coerceArray(plaintext, true);
				for (var i = 0; i < encrypted.length; i++) {
					if (this._remainingCounterIndex === 16) {
						this._remainingCounter = this._aes.encrypt(this._counter._counter);
						this._remainingCounterIndex = 0;
						this._counter.increment();
					}
					encrypted[i] ^= this._remainingCounter[this._remainingCounterIndex++];
				}
				return encrypted;
			};
			ModeOfOperationCTR.prototype.decrypt = ModeOfOperationCTR.prototype.encrypt;
			function pkcs7pad(data) {
				data = coerceArray(data, true);
				var padder = 16 - data.length % 16;
				var result = createArray(data.length + padder);
				copyArray(data, result);
				for (var i = data.length; i < result.length; i++) result[i] = padder;
				return result;
			}
			function pkcs7strip(data) {
				data = coerceArray(data, true);
				if (data.length < 16) throw new Error("PKCS#7 invalid length");
				var padder = data[data.length - 1];
				if (padder > 16) throw new Error("PKCS#7 padding byte out of range");
				var length = data.length - padder;
				for (var i = 0; i < padder; i++) if (data[length + i] !== padder) throw new Error("PKCS#7 invalid padding byte");
				var result = createArray(length);
				copyArray(data, result, 0, 0, length);
				return result;
			}
			var aesjs = {
				AES,
				Counter,
				ModeOfOperation: {
					ecb: ModeOfOperationECB,
					cbc: ModeOfOperationCBC,
					cfb: ModeOfOperationCFB,
					ofb: ModeOfOperationOFB,
					ctr: ModeOfOperationCTR
				},
				utils: {
					hex: convertHex,
					utf8: convertUtf8
				},
				padding: { pkcs7: {
					pad: pkcs7pad,
					strip: pkcs7strip
				} },
				_arrayTest: {
					coerceArray,
					createArray,
					copyArray
				}
			};
			if (typeof exports !== "undefined") module.exports = aesjs;
			else if (typeof define === "function" && define.amd) define([], function() {
				return aesjs;
			});
			else {
				if (root.aesjs) aesjs._aesjs = root.aesjs;
				root.aesjs = aesjs;
			}
		})(this$1);
	})))(), 1);
	/**
	* Vendored SILK decoder bundle — silk-wasm v3.7.1 (MIT license) plus the
	* silk.wasm binary, base64-encoded below and handed to the module via
	* wasmBinary. Everything in this file after the payload constant is verbatim
	* minified vendor output; it is shipped as plain JavaScript and excluded
	* from lint/typecheck. The typed WeChat-specific wrapper is src/core/silk.ts.
	*/
	var SILK_WASM_B64 = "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BQYHCAkKCwwNDg8eHyA5IDv9DQ4PDA0KCwgJBgcEBQIDAAEiOyA7/Q0ODwwNCgsICQYHBAUCAwAB/Y8B/QsEACAFQQhqIgVBmAFHDQALIApBgIB+Qf//ASAKLgGqogEiAyAKLgGoogEiBGoiACAAQf//AU4bIgAgAEGAgH5MGzsBqqIBIApBgIB+Qf//ASADIAouAayiASIFaiIAIABB//8BThsiACAAQYCAfkwbOwGsogEgCkGAgH5B//8BIAQgCi4BpqIBIgNqIgAgAEH//wFOGyIAIABBgIB+TBs7AaiiASAKQYCAfkH//wEgAyAKLgGkogEiBGoiACAAQf//AU4bIgAgAEGAgH5MGzsBpqIBIApBgIB+Qf//ASAEIAouAaKiASIDaiIAIABB//8BThsiACAAQYCAfkwbOwGkogEgCkGAgH5B//8BIAMgCi4BoKIBaiIAIABB//8BThsiACAAQYCAfkwbOwGiogEgCkGAgH5B//8BIAUgOf0YAGoiACAAQf//AU4bIgAgAEGAgH5MGzsBrqIBIApBoKIBakGgAUHQABAsIgAEQCAKIAr9AASgogEiOf2nASAA/awB/Qz//wAA//8AAP//AAD//wAA/U4gOf2oASAA/awB/Qz//wAA//8AAP//AAD//wAA/U79hgH9CwSgogEgCiAK/QAEsKIBIjn9pwEgAP2sAf0M//8AAP//AAD//wAA//8AAP1OIDn9qAEgAP2sAf0M//8AAP//AAD//wAA//8AAP1O/YYB/QsEsKIBIAogCv0ABMCiASI5/acBIAD9rAH9DP//AAD//wAA//8AAP//AAD9TiA5/agBIAD9rAH9DP//AAD//wAA//8AAP//AAD9Tv2GAf0LBMCiASAKIAr9AATQogEiOf2nASAA/awB/Qz//wAA//8AAP//AAD//wAA/U4gOf2oASAA/awB/Qz//wAA//8AAP//AAD//wAA/U79hgH9CwTQogEgCiAK/QAE4KIBIjn9pwEgAP2sAf0M//8AAP//AAD//wAA//8AAP1OIDn9qAEgAP2sAf0M//8AAP//AAD//wAA//8AAP1O/YYB/QsE4KIBIAogCv0ABPCiASI5/acBIAD9rAH9DP//AAD//wAA//8AAP//AAD9TiA5/agBIAD9rAH9DP//AAD//wAA//8AAP//AAD9Tv2GAf0LBPCiASAKIAr9AASAowEiOf2nASAA/awB/Qz//wAA//8AAP//AAD//wAA/U4gOf2oASAA/awB/Qz//wAA//8AAP//AAD//wAA/U79hgH9CwSAowEgCiAK/QAEkKMBIjn9pwEgAP2sAf0M//8AAP//AAD//wAA//8AAP1OIDn9qAEgAP2sAf0M//8AAP//AAD//wAA//8AAP1O/YYB/QsEkKMBIAogCv0ABKCjASI5/acBIAD9rAH9DP//AAD//wAA//8AAP//AAD9TiA5/agBIAD9rAH9DP//AAD//wAA//8AAP//AAD9Tv2GAf0LBKCjASAKIAr9AASwowEiOf2nASAA/awB/Qz//wAA//8AAP//AAD//wAA/U4gOf2oASAA/awB/Qz//wAA//8AAP//AAD//wAA/U79hgH9CwSwowEgCiAK/QAEwKMBIjn9pwEgAP2sAf0M//8AAP//AAD//wAA//8AAP1OIDn9qAEgAP2sAf0M//8AAP//AAD//wAA//8AAP1O/YYB/QsEwKMBIAogCv0ABNCjASI5/acBIAD9rAH9DP//AAD//wAA//8AAP//AAD9TiA5/agBIAD9rAH9DP//AAD//wAA//8AAP//AAD9Tv2GAf0LBNCjASAKIAr9AATgowEiOf2nASAA/awB/Qz//wAA//8AAP//AAD//wAA/U4gOf2oASAA/awB/Qz//wAA//8AAP//AAD//wAA/U79hgH9CwTgowEgCiAK/QAE8KMBIjn9pwEgAP2sAf0M//8AAP//AAD//wAA//8AAP1OIDn9qAEgAP2sAf0M//8AAP//AAD//wAA//8AAP1O/YYB/QsE8KMBIAogCv0ABICkASI5/acBIAD9rAH9DP//AAD//wAA//8AAP//AAD9TiA5/agBIAD9rAH9DP//AAD//wAA//8AAP//AAD9Tv2GAf0LBICkASAKIAr9AASQpAEiOf2nASAA/awB/Qz//wAA//8AAP//AAD//wAA/U4gOf2oASAA/awB/Qz//wAA//8AAP//AAD//wAA/U79hgH9CwSQpAEgCiAK/QAEoKQBIjn9pwEgAP2sAf0M//8AAP//AAD//wAA//8AAP1OIDn9qAEgAP2sAf0M//8AAP//AAD//wAA//8AAP1O/YYB/QsEoKQBIAogCv0ABLCkASI5/acBIAD9rAH9DP//AAD//wAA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IAVBgAEgBWtsQdJ+bEEQdSAFaiAAdEEHdQUgBUGAASAFa2xB0n5sQRB1IAVqIANBB3ZsCyADagsiAMEiByAUKAKEASIDQRB1bCADIABBD3VBAWpBAXUiBWxqIANB//8DcSAHbEEQdWoiACAAQf////8HTxs2AoQBIBRB/////wcgFCgCiAEiAEEQdSAHbCAAIAVsaiAAQf//A3EgB2xBEHVqIgAgAEH/////B08bNgKIASAUQf////8HIBQoAowBIgBBEHUgB2wgACAFbGogAEH//wNxIAdsQRB1aiIAIABB/////wdPGzYCjAEgFEH/////ByAEQQh2Qf8BcSAEQQh1IgRBgH5xciIDQYCYBmoiAEH/////ByAAIARBAE4bIANB/+d5ShsiBkH/////ByAUKAKAASIAQRB1IAdsIAAgBWxqIABB//8DcSAHbEEQdWoiACAAQf////8HTxtqIgAgAEEASBsiADYCgAEgDgJ/IA4oApSzAUEQdEECdUGAgAJqQRB1IgMgACAOKAKIswEiBGsiAEH//wNxbEEQdSADIABBEHVsaiIDIARqIgBBAE4EQEGAgICAeCAAIAMgBHFBAEgbDAELQf////8HIAAgAyAEckEAThsLNgKIswEgFEH/////ByAUKAKEASAGaiIAIABBAEgbIgA2AoQBIA4CfyAOKAKUswFBEHRBAnVBgIACakEQdSIDIAAgDigCiLMBIgRrIgBB//8DcWxBEHUgAyAAQRB1bGoiAyAEaiIAQQBIBEBB/////wcgACADIARyQQBOGwwBC0GAgICAeCAAIAMgBHFBAEgbCzYCiLMBIBRB/////wcgFCgCiAEgBmoiACAAQQBIGyIANgKIASAOAn8gDigClLMBQRB0QQJ1QYCAAmpBEHUiAyAAIA4oAoizASIEayIAQf//A3FsQRB1IAMgAEEQdWxqIgMgBGoiAEEASARAQf////8HIAAgAyAEckEAThsMAQtBgICAgHggACADIARxQQBIGws2AoizASAUQf////8HIBQoAowBIAZqIgAgAEEASBsiADYCjAEgDgJ/IA4oApSzAUEQdCIEQQJ1QYCAAmpBEHUiAyAAIA4oAoizASIGayIAQf//A3FsQRB1IAMgAEEQdWxqIgMgBmoiAEEASARAQf////8HIAAgAyAGckEAThsMAQtBgICAgHggACADIAZxQQBIGws2AoizASAUKALUBCIIQZoDbEGz5swBakEJdUEBakEBdSIJQYCABGohACAUKAJoIQMCQCAUKAL8BCIFQQBKDQAgA0EBRw0AQa9/IQxB0QAhB0EBIQMCQAJAIA4oAsh2QRBrDgkAAgICAgICAgECC0FYIQxBKCEHCwJ/QQBBgICACCAUKALgBEEQdGtBEHUgBEEQdWwiBsEiBEEAIAVrIgVB//8DcWxBEHUgBCAFQRB2bGogBkEPdUEBakEBdSAFbGoiBEEQdSAMbCAEQf//A3EgB2xBEHZrQYAQaiIFQQBIDQAaQf////8HIAVB/x5LDQAaIAVB/wBxIQdBASAFQQd2IgR0IQYgBUH/D00EfyAHQYABIAdrbEHSfmxBEHUgB2ogBHRBB3UFIAdBgAEgB2tsQdJ+bEEQdSAHaiAGQQd2bAsgBmoLIgbBIgQgCUH//wNxbEEQdSAEIABBEHVsaiAGQQ91QQFqQQF1IABsaiEACyAUIBT9AAKMBEEQ/asBQRD9rAEiOSAAQf//A3H9Ef21AUEQ/awBIDkgAEEQdf0R/bUB/a4B/QsCjAQgFC4B7ARBgIB+c0EDbCIGQYCADGohBCAOKALIdiEAIA4CfyADBEAgFEGzpgEgAG0iA0GAgANqQf//A3EgA0GaswJsQRB1IgAgBkH//wNxbCAAIARBEHZsIANqQRB0akGAgHxxa0GAgICABGoiADYCiAQgFCAANgKEBCAUIAA2AoAEIBQgADYC/AMgFCgC0AQhFSAOKAL8sgEhBUGz5n4hA0EADAELIBRBgIADIBT9AAJsIjn9GwBt/RFBgIADIDn9GwFt/RwBQYCAAyA5/RsCbf0cAkGAgAMgOf0bA239HANBzRkgAG39Ef2uASI5/QwAwAAAAMAAAADAAAAAwAAA/a4B/Qz//wAA//8AAP//AAD//wAA/U4gOUEQ/asBQRD9rAEgBkH//wNx/RH9tQEgOSAEQRB2QQFq/RH9tQFBEP2rAf2uAf0MAAD//wAA//8AAP//AAD///1O/bEB/QwAAABAAAAAQAAAAEAAAABA/a4B/QsC/ANBgIAEIBQoAtAEIhXBIgNBgIAQIAhBBHRrIgBBEHVsIAMgAEHw/wNxbEEQdWprIgBB//8DcUGz5gBsQRB2IABBEHVBs+YAbGpBAXRBmrMCaiEGIA4oApSzASIAwUGaswJsIABBgIDkAmxqQRB1QbPmAmxBEHUhBAJ/IA4oAvyyASIFQQ90IgdBAEwEQEEAIQpBAAwBC0EQIQNBECEKIAdBgIAETwRAIAdBEHYhAAJ/IAdBgICACE8EQCAHQYCAgIABTwRAIABBDHYhCkEADAILIABBCHYhCkEEDAELIAAgAEEEdiAHQYCAwABJIgAbIQpBDEEIIAAbCyEAIApBDHEEfyAKQQhxRQVBAkEDIApBAnEbCyAAciEKCyAGQRB1IAdBGCAKa3ZB/wBxQdUBbEGAgARyQYCAAkGG6QIgCkEBcRsgCkEBdnZsQRB1bCEKIAdBgIAETwRAIAdBEHYhAAJ/IAdBgICACE8EQCAHQYCAgIABTwRAIABBDHYhA0EADAILIABBCHYhA0EEDAELIAAgAEEEdiAHQYCAwABJIgAbIQNBDEEIIAAbCyEAIANBDHEEfyADQQhxRQVBAkEDIANBAnEbCyAAciEDCyAHQRggA2t2Qf8AcUHVAWxBgIAEckGAgAJBhukCIANBAXEbIANBAXZ2bEEQdQtBs+Z+IARrIQMgBkH+/wNxbEEQdSAKagsiByAOKALcmAEiBGsiAEEQdUHmzAFsIARqIABB//8DcUHmzAFsQRB2ajYC3JgBIA4gAyAOKALgmAEiBGsiAEEQdUHmzAFsIARqIABB//8DcUHmzAFsQRB2ajYC4JgBIA4gBcEiBEGAgAggCEEDdGsiAEH4/wNxbEEQdSAAQRB1IARsaiIEQf//A3FBmjNsQRB2QYCABCAVQQJ0ayIAQfz/A3FBmjNsQRB2aiAEQRB1IABBEHVqQZozbGoiBSAOKALYmAEiBGsiAEEQdUHmzAFsIARqIABB//8DcUHmzAFsQRB2aiIANgLYmAEgFCAAQQF1QQFqQQF1NgKcBCAUIA4oAtyYAUEBdUEBakEBdTYCvAQgFCAOKALgmAFBAXVBAWpBAXU2AqwEIA4gBSAOKALYmAEiBGsiAEEQdUHmzAFsIARqIABB//8DcUHmzAFsQRB2aiIGNgLYmAEgDiAHIA4oAtyYASIEayIAQRB1QebMAWwgBGogAEH//wNxQebMAWxBEHZqNgLcmAEgDiADIA4oAuCYASIEayIAQRB1QebMAWwgBGogAEH//wNxQebMAWxBEHZqNgLgmAEgFCAGQQF1QQFqQQF1NgKgBCAUIA4oAtyYAUEBdUEBakEBdTYCwAQgFCAOKALgmAFBAXVBAWpBAXU2ArAEIA4gBSAOKALYmAEiBGsiAEEQdUHmzAFsIARqIABB//8DcUHmzAFsQRB2aiIGNgLYmAEgDiAHIA4oAtyYASIEayIAQRB1QebMAWwgBGogAEH//wNxQebMAWxBEHZqNgLcmAEgDiADIA4oAuCYASIEayIAQRB1QebMAWwgBGogAEH//wNxQebMAWxBEHZqNgLgmAEgFCAGQQF1QQFqQQF1NgKkBCAUIA4oAtyYAUEBdUEBakEBdTYCxAQgFCAOKALgmAFBAXVBAWpBAXU2ArQEIA4gBSAOKALYmAEiBGsiAEEQdUHmzAFsIARqIABB//8DcUHmzAFsQRB2aiIGNgLYmAEgDiAHIA4oAtyYASIEayIAQRB1QebMAWwgBGogAEH//wNxQebMAWxBEHZqNgLcmAEgDiADIA4oAuCYASIDayIAQRB1QebMAWwgA2ogAEH//wNxQebMAWxBEHZqNgLgmAEgFCAGQQF1QQFqQQF1NgKoBCAUIA4oAtyYAUEBdUEBakEBdTYCyAQgFCAOKALgmAFBAXVBAWpBAXU2ArgEIBFBwAlqJAAgDkHkoAFqISEgDkHkmAFqIS0gEi4BtCNBmgNsQbPmzAFqIR8gEkHsImohFyASQcwfaiEiIBJB3CBqIRkgEkHcImohNSASQYwjaiE2IBJB/CJqIRMgEkGcI2ohNyAOKAK8oQEhJiASQaAXaiEVIBIoAsgfIRsDQCAbRQRAICIgM0ECdGooAgAhJgtBgICAgAQgEyAzQQJ0IilqKAIAQRB0IhRrQRB1IgMgKSA3aigCACIAQf//A3FsQRB1IAMgAEEQdWxqIScgDigC1HYiLkEASgRAICEgDigCgHciKEECdGohDCAZIDNBBXRqIi8gKEEBdGpBAmsuAQAhKyAvLgEAISMgDi4BpHchJEEAIRAgKEEDSCENA0AgDigC5KABIQAgDiAlIBBBAXQiD2ouAQAiCEEOdDYC5KABIA4gACAOKALooAEiA0EQdSAkbGogA0H//wNxICRsQRB1aiIANgLooAEgAEEQdSAjbCAAQf//A3EgI2xBEHVqISAgAyAOKALsoAEiFiAAayIAQRB1ICRsaiAAQf//A3EgJGxBEHVqIQdBAiEGIA1FBEADQCAhIAZBAnRqIhogBzYCACAaKAIEIgkgB2siBUEQdSAkbCAWaiEEICEgBkECaiIAQQJ0aigCACEWIC8gBkEBdGoiA0ECay4BACEGIBogBCAFQf//A3EgJGxBEHVqIgQ2AgQgBiAHQRB1bCAgaiAGIAdB//8DcWxBEHVqIAMuAQAiAyAEQRB1bGogBEH//wNxIANsQRB1aiEgIAkgFiAEayIDQRB1ICRsaiADQf//A3EgJGxBEHVqIQcgACIGIChIDQALCyAMIAc2AgAgEkGAM2ogD2pB//8BQYCAfiAIIAdBEHUgK2wgIGogB0H//wNxICtsQRB1akEKdUEBakEBdWsiACAAQYCAfkwbIgAgAEH//wFOGzsBACAQQQFqIhAgLkcNAAsgDigC1HYhLiASLwGAMyEQCyApIDVqKAIAIQkgKSA2aigCACEFIBJB//8BQYCAfkEAIBcgKWooAgAiBEEQdGtBEHUiAyAnwSAUQRB1bCAfaiIAQf//A3FsQRB1IABBEHUgA2xqQQt1QQFqQQF1IgAgAEGAgH5MGyIAIABB//8BThtBEHQgBEEBdUEBakEBdSIAckEQdSIGIA4uAbShAWwgAMEiAyAQwWxqNgKAJCAuQQFrIQ8CQCAuQQJIDQBBASEHIBAhBCAuQQVPBEAgD0F8cSEIIAT9ECE8IAb9ESE6IAP9ESE5QQAhBwNAIBJBgCRqIAdBAXIiAEECdGogOiA8IBJBgDNqIABBAXRq/V0BACI8/Q0GBxAREhMUFQABAAEAAQAB/acB/bUBIDkgPP2nAf21Af2uAf0LAgAgB0EEaiIHIAhHDQALIAggD0YNASAIQQFyIQcgPP0ZAyEECwNAIBJBgCRqIAdBAnRqIAYgBMFsIAMgEkGAM2ogB0EBdGouAQAiBGxqNgIAIAdBAWoiByAuRw0ACwsgDiASQYAzaiAPQQF0ai4BADYCtKEBIA4oArChASEHIA4oAqyhASEEIA4oAqihASEGAkAgLkEATA0AIAlBEHUhGiAJwSEUIAXBIQwgJkEATARAQQAhFgNAIC0gBkEBa0H/A3EiBkEBdGpB//8BQYCAfiASQYAkaiAWQQJ0aigCACAEQRB1IgMgDGwgBEH//wNxIgAgDGxBEHVqQQJ0ayIEIAdBEHUgFGwgAyAabGogACAabEEQdWogB0H//wNxIBRsQRB1akECdGsiB0ELdUEBakEBdSIAIABBgIB+TBsiACAAQf//AU4bIgA7AQAgFSAWQQF0aiAAOwEAIBZBAWoiFiAuRw0ACwwBCyAnQQJ1IgAgJ0EPdHJBEHUhDSAAwSEPQQAhFgNAIC0gBiAmaiIAQQFrQf8DcUEBdGouAQAhCCAtIABB/wNxQQF0ai4BACEJIC0gAEH+A2pB/wNxQQF0ai4BACEFIC0gBkEBa0H/A3EiBkEBdGpB//8BQYCAfiASQYAkaiAWQQJ0aigCACAEQRB1IgMgDGwgBEH//wNxIgAgDGxBEHVqQQJ0ayIEIAdBEHUgFGwgAyAabGogACAabEEQdWogB0H//wNxIBRsQRB1akECdGsiB0ELdUEBakEBdSIAIABBgIB+TBsiACAAQf//AU4bOwEAIBUgFkEBdGpB//8BQYCAfiAHIA8gBSAJamwgCCANbGprQQt1QQFqQQF1IgAgAEGAgH5MGyIAIABB//8BThs7AQAgFkEBaiIWIC5HDQALCyAOIAc2ArChASAOIAQ2AqyhASAOIAY2AqihASAVIC5BAXQiAGohFSAAICVqISUgM0EBaiIzQQRHDQALIA4gEigC2B82AryhAUEAIRgjAEHQMWsiCyQAIAtB////DyASQeAeaiIcKAKAASIDIBwoAoQBIgAgACADShsiAyAcKAKIASIAIAAgA0obIgMgHCgCjAEiACAAIANKGyIFIAVB////D04bIgdBDEEIIAcgB0EfdSIAcyAAayIJQRBJIgYbQQRBACAJQYAgSSIEGyAJQYACSSIDG/0RIAkgCUH//wNxIgBBBHYgBhsgAEEIdiAJwUEMdSAEGyADGyIAQQhxRf0R/QwCAAAAAgAAAAIAAAACAAAA/QwDAAAAAwAAAAMAAAADAAAAIABBAnEbIABBDHEb/VD9DBAAAAAQAAAAEAAAABAAAAD9UP0MIAAAACAAAAAgAAAAIAAAACAFG0EMQQggCUGAgMAASSIGG0EEQQAgCUGAgICAAUkiBBsgCUGAgIAISSIDG/0RIAlBEHYiACAJQRR2IAYbIABBCEEMIAQbdiADGyIAQQhxRf0R/QwCAAAAAgAAAAIAAAACAAAA/QwDAAAAAwAAAAMAAAADAAAAIABBAnEbIABBDHEb/VAgCUGAgARJ/RFBH/2rAUEf/awB/VIiPf0M//////////////////////2uASI5/RsAdP0RIAcgOf0bAXT9HAEgByA5/RsCdP0cAiAHIDn9GwN0/RwDIkRB/////wEgHP0AAoABIkf9GwD9DAwAAAAMAAAADAAAAAwAAAD9DAgAAAAIAAAACAAAAAgAAAAgR/2gASJF/QwAABAAAAAQAAAAEAAAABAA/ToiOf1S/QwEAAAABAAAAAQAAAAEAAAA/QwAAAAAAAAAAAAAAAAAAAAAIEX9DAAAAAEAAAABAAAAAQAAAAH9QCBF/QwAAAAQAAAAEAAAABAAAAAQ/Tr9TiI7QR/9qwFBH/2sAf1SIEX9DAAAAQAAAAEAAAABAAAAAQD9QCBF/QwAAAABAAAAAQAAAAEAAAAB/Tr9TiI/QR/9qwFBH/2sAf1SIjogRUEQ/a0BIjwgRf0NAAEEBQgJDA0AAQABAAEAASBFQRT9rQEgRf0NAAEEBQgJDA0AAQABAAEAASA5IEX9DQABBAUICQwNAAEAAQABAAH9Uv0MAAAAAAAAAAAAAAAAAAAAACA8/RsA/QwIAAgACAAIAAgACAAIAAgA/QwMAAwADAAMAAwADAAMAAwAIDsgRf0NAAEEBQgJDA0AAQABAAEAAUEP/YsBQQ/9jAH9UiI5/RkAdv0aACA8/RsBIDn9GQF2/RoBIDz9GwIgOf0ZAnb9GgIgPP0bAyA5/RkDdv0aAyA/IEX9DQABBAUICQwNAAEAAQABAAFBD/2LAUEP/YwB/VIiQ/0MCAAIAAgACAAIAAgACAAIAP1O/QwAAAAAAAAAAAAAAAAAAAAA/S0gRf0NAAEAAQIDAAEEBQABBgcAAf0MAQAAAAEAAAABAAAAAQAAAP1O/VAgOv0MAwAAAAMAAAADAAAAAwAAAP1QIDr9DAIAAAACAAAAAgAAAAIAAAD9UP0MDAAAAAwAAAAMAAAADAAAAP0MCAAAAAgAAAAIAAAACAAAACBF/QwQAAAAEAAAABAAAAAQAAAA/ToiQP1S/QwEAAAABAAAAAQAAAAEAAAA/QwAAAAAAAAAAAAAAAAAAAAAIEf9DAAAAAAAAAAAAAAAAAAAAAD9OCI+IEX9DAAAAQAAAAEAAAABAAAAAQD9OiJC/U4iQSBF/QwAAQAAAAEAAAABAAAAAQAA/UD9TiBF/QwAEAAAABAAAAAQAAAAEAAA/Tr9TiI8QR/9qwFBH/2sAf1SIEEgRf0MAAEAAAABAAAAAQAAAAEAAP06/U4iOkEf/asBQR/9rAH9UiI5IEUgRf0NAAEEBQgJDA0AAQABAAEAASJGIEZBBP2NASBAIEX9DQABBAUICQwNAAEAAQABAAH9UiBGQQj9jQEgRkEM/YwBIDwgRf0NAAEEBQgJDA0AAQABAAEAAUEP/YsBQQ/9jAH9UiA6IEX9DQABBAUICQwNAAEAAQABAAFBD/2LAUEP/YwB/VIiOv0MCAAIAAgACAAIAAgACAAIAP1O/QwAAAAAAAAAAAAAAAAAAAAA/S0gRf0NAAEAAQIDAAEEBQABBgcAAf0MAQAAAAEAAAABAAAAAQAAAP1O/VAgOf0MAwAAAAMAAAADAAAAAwAAAP0MAgAAAAIAAAACAAAAAgAAACBBIDr9DA4ADgAOAA4ADgAOAA4ADgD9Tv0MAAAAAAAAAAAAAAAAAAAAAP0tIEX9DQABAAECAwABBAUAAQYHAAH9TkEf/asBQR/9rAH9Uv1Q/QwQAAAAEAAAABAAAAAQAAAAID79UiBBIDr9DAwADAAMAAwADAAMAAwADAD9Tv0MAAAAAAAAAAAAAAAAAAAAAP0u/acB/U79Uv0MEAAAABAAAAAQAAAAEAAAAP2uASA7IEX9DAAAABAAAAAQAAAAEAAAABD9QP1QID/9UCI/IEP9DAwADAAMAAwADAAMAAwADAD9Tv0MAAAAAAAAAAAAAAAAAAAAAP0t/acBIjz9TiI6IEP9DAIAAgACAAIAAgACAAIAAgD9Tv0MAAAAAAAAAAAAAAAAAAAAAP0t/acBIjn9TyJAQR/9qwFBH/2sAf1SIDogOf1OIj5BH/2rAUEf/awB/VIgPyA8/U8iPEEf/asBQR/9rAH9UiI6/Qz//////////////////////a4BIjn9GwB0/REgR/0bASA5/RsBdP0cASBH/RsCIDn9GwJ0/RwCIEf9GwMgOf0bA3T9HAMiOUEQ/awBIj/9GwBt/RFB/////wEgP/0bAW39HAFB/////wEgP/0bAm39HAJB/////wEgP/0bA239HANBEP2rAUEQ/awBIkMgRP0M//8AAP//AAD//wAA//8AAP1O/bUBQRD9rAEgQyBEQRD9rAH9tQH9rgEiPyA5/dwBQR39zQEgPyA5/d0BQR39zQH9DQABAgMICQoLEBESExgZGhv9DPj////4////+P////j////9Tv2xASI5QRD9rAEgQ/21ASA//a4BIDn9DP//AAD//wAA//8AAP//AAD9TiBD/bUBQRD9rAH9rgEiP/0bACA9IDr9sQEiOv0MDwAAAA8AAAAPAAAADwAAAP2uASI5/RsAdf0RID/9GwEgOf0bAXX9HAEgP/0bAiA5/RsCdf0cAiA//RsDIDn9GwN1/RwD/QwAAAAAAAAAAAAAAAAAAAAAIDr9DB0AAAAdAAAAHQAAAB0AAAD9rgH9DC4AAAAuAAAALgAAAC4AAAD9Ov1SQf////8H/Qzx////8f////H////x////IDr9sQEiOf0bACIGdv0RQf////8HIDn9GwEiBHb9HAFB/////wcgOf0bAiIDdv0cAkH/////ByA5/RsDIgB2/RwDIjkgP0GAgICAeCAGdf0RQYCAgIB4IAR1/RwBQYCAgIB4IAN1/RwCQYCAgIB4IAB1/RwD/bgBID8gOf07/VIiOf0bACAGdP0RIDn9GwEgBHT9HAEgOf0bAiADdP0cAiA5/RsDIAB0/RwDIEIgPv1QIED9UCA8/VAgOv0M8f////H////x////8f////07/U5BH/2rAUEf/awB/VIiRf0MawEAAGsBAABrAQAAawEAAP24ASJIQRD9qwFBEP2sASI5IEj9DP//AAD//wAA//8AAP//AAD9Tv21AUEQ/awBIDkgSEEQ/a0B/bUB/a4BQQH9rAH9CwSQCSAOIgwoAtB2IQACQCAcKAJoRQRAIBIgAEEBdGoiBiAAQX5xaiErIAwoAtR2Ih1B//8DcUGPBWxBEHYgHUEQdUGPBWxqISMgHEHsAGohGiAdQfz///8HcSEFIB1BA2ohMiAdQQFrITMgC0GgCWohESAdQQRJISogHEHQAWoiMCExA0BBfiAaIBhBAnQiNGooAgBrQQF0QQAhAEEAIQMgKyAGIBhBAkYbIixBAnEEQCAsLgEAIgAgAGwhA0EBIQALAn8DQEEAIAAgM04NARogAEEBdCEEIABBAmohACADIAQgLGooAgAiBkEQdSIEIARsaiAGwSIDIANsaiIDQQBODQALIANBAnYhA0ECCyEGIAAgM0gEQANAIAMgLCAAQQF0aigCACIHwSIEIARsIAdBEHUiBCAEbGogBnZqIgNBAnYgAyADQQBIIgQbIQMgBkECaiAGIAQbIQYgAEECaiIAIDNIDQALCyAsaiETIAAgM0YEQCAsIDNBAXRqLgEAIgAgAGwgBnYgA2ohAwsgC0GwKGogNGoiGyADIANBAnYgA0GAgICABEkiABsiBDYCACAGIAZBAmogABshDwJAIARBgIAESQ0AIARBEHYhAAJ/IARBgICACE8EQCAEQYCAgIABTwRAIADBQQx1IQBBAAwCCyAAQQh2IQBBBAwBCyAAIABBBHYgBEGAgMAASSIDGyEAQQxBCCADGwshAyAAQQxxRQ0AIAMNACAbIAMgAEEIcUVyIgBBAUYEfyAEQQFxIARBAXVqBSAEQQEgAGt1QQFqQQF1CyIENgIAIA8gAGtBAmohDwsgCyA0aiIUIA82AgBBACEAQQAhAyATQQJxBEAgEy4BACIAIABsIQNBASEACwJ/A0BBACAAIDJODQEaIABBAXQhBiAAQQJqIQAgAyAGIBNqKAIAIgdBEHUiBiAGbGogB8EiAyADbGoiA0EATg0ACyADQQJ2IQNBAgshBiAAIDJIBEADQCADIBMgAEEBdGooAgAiCcEiByAHbCAJQRB1IgcgB2xqIAZ2aiIDQQJ2IAMgA0EASCIHGyEDIAZBAmogBiAHGyEGIABBAmoiACAySA0ACwsgACAyRgRAIBMgMkEBdGouAQAiACAAbCAGdiADaiEDCyAGIAZBAmogA0GAgICABEkiABshB0EAIQYCQCADIANBAnYgABsiCUGAgARJDQAgCUEQdiEIAn8gCUGAgIAISSIDRQRAIAlBgICAgAFPBEAgCMFBDHUhEEEADAILIAhBCHYhEEEEDAELIAggCEEEdiAJQYCAwABJIgAbIRBBDEEIIAAbCyEAIBBBDHEEfyAQQQhxRQVBAkEDIBBBAnEbCyAAckEBSw0AAn8gA0UEQCAJQYCAgIABTwRAIAjBQQx1IQNBAAwCCyAIQQh2IQNBfAwBCyAIIAhBBHYgCUGAgMAASSIAGyEDQXRBeCAAGwshACADQQxxBH8gA0EDdkEBcUEBawVBfkF9IANBAnEbCyAAakECaiEGCyAR/QwAAAAAAAAAAAAAAAAAAAAAIAkgBnX9HAAgE/0DAQAiOSA5/bUBIAYgB2oiB/2tAf2xASI5IDn9DP//AAD//wAA//8AAP//AAD9DQgJCgsMDQ4PAAECAwABAgP9rgEiOSA5/Qz//wAA//8AAP//AAD//wAA/Q0EBQYHAAECAwABAgMAAQID/a4B/RsAIA8gB2tBACAHIA9IG3UiAzYCAEEBIQkgESATQQZqIgYuAQAiACAAbCAHIA8gByAPSiIOGyIediADIBNBCGoiACAdQQF0IghqIg1BAmsuAQAiAyADbCAedmtqIgM2AhhBBCEHIBEgAyANQQRrLgEAIgMgA2wgHnZrIBMuAQQiAyADbCAedmoiAzYCMCARIAMgDUEGay4BACIDIANsIB52ayATLgECIgMgA2wgHnZqIgM2AkggESADIAggE2ouAQAiAyADbCAedmsgEy4BACIDIANsIB52ajYCYAJAIB5BAEoEQANAAkAgHUEATARAQQAhCAwBC0EAIQMCQCAqBEBBACEIDAEL/QwAAAAAAAAAAAAAAAAAAAAAIT0DQCAGIANBAXQiCGr9AwEAIAAgCGr9AwEA/bUBIB79rAEgPf2uASE9IANBBGoiAyAFRw0ACyA9ID39DP//AAD//wAA//8AAP//AAD9DQgJCgsMDQ4PAAECAwABAgP9rgEiOSA5/Qz//wAA//8AAP//AAD//wAA/Q0EBQYHAAECAwABAgMAAQID/a4B/RsAIQggBSIDIB1GDQELA0AgCCAGIANBAXQiDWouAQAgACANai4BAGwgHnVqIQggA0EBaiIDIB1HDQALCyARIAlBFGxqIAg2AgAgESAJQQJ0aiAINgIAQQEhAyAJQQNNBEADQCARIAMgCWoiDUEUbGogA0ECdGogCCAGIB0gA2tBAXQiCGouAQAgACAIai4BAGwgHnVrIAYgA0EBdCIIay4BACAAIAhrLgEAbCAedWoiCDYCACARIANBFGxqIA1BAnRqIAg2AgAgA0EBaiIDIAdHDQALCyAHQQFrIQcgBkECayEGIAlBAWoiCUEFRw0ACwwBCwNAQQAhCAJAIB1BAEwNAP0MAAAAAAAAAAAAAAAAAAAAACE9QQAhAyAqRQRAA0AgBiAIQQF0IgNq/QMBACAAIANq/QMBAP21ASA9/a4BIT0gCEEEaiIIIAVHDQALID0gPf0M//8AAP//AAD//wAA//8AAP0NCAkKCwwNDg8AAQIDAAECA/2uASI5IDn9DP//AAD//wAA//8AAP//AAD9DQQFBgcAAQIDAAECAwABAgP9rgH9GwAhCCAFIgMgHUYNAQsDQCAIIAYgA0EBdCINai4BACAAIA1qLgEAbGohCCADQQFqIgMgHUcNAAsLIBEgCUEUbGogCDYCACARIAlBAnRqIAg2AgBBASEDIAlBA00EQANAIBEgAyAJaiINQRRsaiADQQJ0aiAIIAYgHSADa0EBdCIIai4BACAAIAhqLgEAbGsgBiADQQF0IghrLgEAIAAgCGsuAQBsaiIINgIAIBEgA0EUbGogDUECdGogCDYCACADQQFqIgMgB0cNAAsLIAdBAWshByAGQQJrIQYgCUEBaiIJQQVHDQALCyAUIB42AgBBACEKAkACQCAeQQBKBEAgHUEATA0BA0BBACEGQQAhAwJAICpFBED9DAAAAAAAAAAAAAAAAAAAAAAhPQNAICwgA0EBdCIGav0DAQAgACAGav0DAQD9tQEgHv2sASA9/a4BIT0gA0EEaiIDIAVHDQALID0gPf0M//8AAP//AAD//wAA//8AAP0NCAkKCwwNDg8AAQIDAAECA/2uASI5IDn9DP//AAD//wAA//8AAP//AAD9DQQFBgcAAQIDAAECAwABAgP9rgH9GwAhBiAFIgMgHUYNAQsDQCAGICwgA0EBdCIGai4BACAAIAZqLgEAbCAedWohBiADQQFqIgMgHUcNAAsLIAtB8CJqIApBAnRqIAY2AgAgAEECayEAIApBAWoiCkEFRw0ACwwCCwNAQQAhAwJAIB1BAEwNAAJAICoEQEEAIQYMAQv9DAAAAAAAAAAAAAAAAAAAAAAhPQNAICwgA0EBdCIGav0DAQAgACAGav0DAQD9tQEgPf2uASE9IANBBGoiAyAFRw0ACyA9ID39DP//AAD//wAA//8AAP//AAD9DQgJCgsMDQ4PAAECAwABAgP9rgEiOSA5/Qz//wAA//8AAP//AAD//wAA/Q0EBQYHAAECAwABAgMAAQID/a4B/RsAIQMgBSIGIB1GDQELA0AgAyAsIAZBAXQiA2ouAQAgACADai4BAGxqIQMgBkEBaiIGIB1HDQALCyALQfAiaiAKQQJ0aiADNgIAIABBAmshACAKQQFqIgpBBUcNAAsMAQsgC0GAI2pBADYCACAL/QwAAAAAAAAAAAAAAAAAAAAA/QsE8CILIBEgESgCACIGIAQgHiAPa0EAIA4bdSIDQf//A3FB2gFsQRB2IAZB//8DcUHaAWxBEHZqIBEoAmAiAEH//wNxQdoBbEEQdmogBkEQdSADQRB1aiAAQRB1akHaAWxqQQFqIgZqIgQ2AgAgESARKAIYIAZqIhY2AhggESARKAIwIAZqIiA2AjAgESARKAJIIAZqIi42AkggESAAIAZqIg82AmAgGyADIAZqIh82AgBBgAQCfyAEIA9qIgBBAE4EQEGAgICAeCAAIAQgD3FBAEgbDAELQf////8HIAAgBCAPckEAThsLrELjpwF+QiCIpyIAIABBgARMGyEVQQAhJANAQQAhBwNAIAciCUEUbCENAkAgB0UEQEEAIQoMAQsgC0EQaiANaiEHQQAhBkEAIQogCUEDSwRAIAlB/P///wdxIQb9DAAAAAAAAAAAAAAAAAAAAAAhPUEAIQADQCAAQQJ0IgMgC0HwFWpqIAMgB2r9AAIAIjlBEP2rAUEQ/awBIjwgC0HwDWogA2r9AAQAIjr9DP//AAD//wAA//8AAP//AAD9Tv21AUEQ/awBIDwgOkEQ/awB/bUB/a4BIDlBD/2sASI5/QwBAAAAAQAAAAEAAAABAAAA/U4gOf0MAQAAAAEAAAABAAAAAQAAAP1RQQH9rAH9rgEiOSA6/bUB/a4BIjr9CwQAIDogOf21ASA9/a4BIDpBEP2sASA8/bUB/a4BIDr9DP//AAD//wAA//8AAP//AAD9TiA8/bUBQRD9rAH9rgEhPSAAQQRqIgAgBkcNAAsgPSA9/Qz//wAA//8AAP//AAD//wAA/Q0ICQoLDA0ODwABAgMAAQID/a4BIjkgOf0M//8AAP//AAD//wAA//8AAP0NBAUGBwABAgMAAQIDAAECA/2uAf0bACEKIAYgCUYNAQsDQCAGQQJ0IgMgC0HwFWpqIAMgB2ooAgAiAMEiCCALQfANaiADaigCACIDQf//A3FsQRB1IAggA0EQdWxqIABBD3VBAWpBAXUiACADbGoiAzYCACAAIANsIApqIANBEHUgCGxqIANB//8DcSAIbEEQdWohCiAGQQFqIgYgCUcNAAsLAkACQAJAIBEgCUEYbCIAaigCACAKayIQIBVIIhdFBEAgCUECdCIIIAtB8A1qaiAQNgIAIAtBEGogAGpBgIAENgIAIAtBsClqIAlBA3RqIgZBACAQAn8gECAQQR91IgBzIABrIgdBgIAETwRAIAdBEHYhAAJ/IAdBgICACE8EQCAHQYCAgIABTwRAIABBDHYhA0EADAILIABBCHYhA0EEDAELIAAgAEEEdiAHQYCAwABJIgAbIQNBDEEIIAAbCyEAIAAgA0EIcUVyIANBDHENARogAEECciADQQJxDQEaIABBA3IMAQtBFEEQIAdBgCBJIgMbIQACfyAHQYD+A3FBCHYgB8FBDHUgAxsiA0EMcQRAIANBCHFFDAELQQJBAyADQQJxGwsgAHILIgNBAWt0IgBB//8DcUH/////ASAAQRB1IgBtIgfBIg5sQRB1IAAgDmxqQQN0ayIAIAdBD3VBAWpBAXVsIAdBEHRqIABBEHUgDmxqIABB+P8DcSAObEEQdWpBGiADa3UiDjYCACAGQYCAgAggDkEUdEEQdSIGIBBB//8DcWxBEHUgDkEEdEEPdUEBakEBdSIAIBBsIAYgEEEQdmxqamsiA0EQdSAGbCAAIANsaiADQf//A3EgBmxBEHVqIgA2AgQgCUEBaiEHIAlBBEkNAQwCCyARICRBEHRBgIAEakEQdSAVbCAQayIAIA9qIg82AmAgESAAIC5qIi42AkggESAAICBqIiA2AjAgESAAIBZqIhY2AhggESAAIARqIgQ2AgAMAgsgDSARaiEpIAtBEGogCGohCiAOQQ91QQFqQQF1ISEgDsEhLSAArCFOIAlFBEAgCkHQAGogKf0AAgQiOkEQ/awBIC39ESI5/bUBIDogIf0R/bUB/a4BIDr9DP//AAD//wAA//8AAP//AAD9TiA5/bUBQRD9rAH9rgFBBP2sASBO/RIiOSA6/ccB/dUBQSD9zQEgOSA6/cgB/dUBQSD9zQH9DQABAgMICQoLEBESExgZGhv9rgEiOf1aAgADIApBPGogOf1aAgACIApBKGogOf1aAgABIApBFGogOf1aAgAADAELIAsoAvwVIiZB//8DcSEiICZBEHUhGSALKAL4FSInQf//A3EhJSAnQRB1IRMgCygC9BUiKEH//wNxIRsgKEEQdSEUIAsoAvAVIi9B//8DcSEQIC9BEHUhDiALQRBqIAdBFGxqIQYgByEAA0AgCiAAQRRsaiApIABBAnRqKAIAAn8gBigCACIIwSIDIA5sIAMgEGxBEHVqIAhBD3VBAWpBAXUgL2xqIg0gCUEBRg0AGiANIAYoAgQiCMEiAyAUbGogAyAbbEEQdWogCEEPdUEBakEBdSAobGoiDSAJQQJGDQAaIA0gBigCCCIIwSIDIBNsaiADICVsQRB1aiAIQQ91QQFqQQF1ICdsaiINIAlBA0YNABogDSAGKAIMIgjBIgMgGWxqIAMgImxBEHVqIAhBD3VBAWpBAXUgJmxqC2siA0EQdSAtbCADICFsaiADQf//A3EgLWxBEHVqQQR1IAOsIE5+QiCIp2o2AgAgBkEUaiEGIABBAWoiAEEFRw0ACwsgB0EFRw0BCwsgJEEDTQRAICRBAWohJCAXDQELC0EAIQkDQEEAIQYCQCAJRQ0AIAtBEGogCUEUbGohDUEAIQAgCUEETwRAIAlB/P///wdxIQD9DAAAAAAAAAAAAAAAAAAAAAAhPUEAIQMDQCADQQJ0IgYgC0HwFWpq/QAEACI6QRD9qwFBEP2sASI5IAYgDWr9AAIAIjxBEP2sAf21ASA9/a4BIDkgPP0M//8AAP//AAD//wAA//8AAP1O/bUBQRD9rAH9rgEgOkEP/awBIjn9DAEAAAABAAAAAQAAAAEAAAD9TiA5/QwBAAAAAQAAAAEAAAABAAAA/VFBAf2sAf2uASA8/bUB/a4BIT0gA0EEaiIDIABHDQALID0gPf0M//8AAP//AAD//wAA//8AAP0NCAkKCwwNDg8AAQIDAAECA/2uASI5IDn9DP//AAD//wAA//8AAP//AAD9DQQFBgcAAQIDAAECAwABAgP9rgH9GwAhBiAAIAlGDQELA0AgBiAAQQJ0IgggC0HwFWpqKAIAIgfBIgMgCCANaigCACIIQRB1bGogAyAIQf//A3FsQRB1aiAHQQ91QQFqQQF1IAhsaiEGIABBAWoiACAJRw0ACwsgCUECdCIAIAtB8BVqaiALQfAiaiAAaigCACAGazYCACAJQQFqIglBBUcNAAtBECEJIAsgC/0ABLApIj4gC/0ABMApIjz9DQABAgMICQoLEBESExgZGhsiOkEP/awBIjn9DAEAAAABAAAAAQAAAAEAAAD9TiA5/QwBAAAAAQAAAAEAAAABAAAA/VFBAf2sAf2uASAL/QAE8BUiQP21ASBAQRD9rAEgOkEQ/asBQRD9rAEiOf21Af2uASBA/Qz//wAA//8AAP//AAD//wAA/U4gOf21AUEQ/awB/a4BQQT9rAEgQCA+/Qz//wAA//8AAP//AAD//wAA/Q0EBQYHDA0ODwABAgMAAQID/dwBQSD9zQEgQP3IASA8/Qz//wAA//8AAP//AAD//wAA/Q0EBQYHDA0ODwABAgMAAQID/ccB/dUBQSD9zQH9DQABAgMICQoLEBESExgZGhv9rgH9CwTwFSALKALwFSEIIAsoAiQhJyALKAI4ISggCygCTCEvIAsoAmAhFyALKAL0FSEHIAsoAjwhIiALKAJQIRkgCygCZCElIAsoAvgVIQYgCygCVCETIAsoAmghGyALKAL8FSEDIAsoAmwhFCAxQf//AUGAgH4gCygCgBYiDSALKALQKSIAQQ91QQFqQQF1bCAAwSIAIA1BEHVsaiANQf//A3EgAGxBEHVqQQR1IAs0AtQpIA2sfkIgiKdqIg1BAXVBAWpBAXUiACAAQYCAfkwbIgAgAEH//wFOGyIQOwEIIDFB//8BQYCAfiADIA3BIiYgFEEQdWwgJiAUQf//A3FsQRB1aiAUIA1BD3VBAWpBAXUiDmxqayIDQQF1QQFqQQF1IgAgAEGAgH5MGyIAIABB//8BThs7AQYgMUH//wFBgIB+IAYgJiAbQRB1bCAmIBtB//8DcWxBEHVqIA4gG2xqIAPBIhQgE0EQdWxqIBQgE0H//wNxbEEQdWogEyADQQ91QQFqQQF1Ig1samsiA0EBdUEBakEBdSIAIABBgIB+TBsiACAAQf//AU4bOwEEIDFB//8BQYCAfiAHICYgJUEQdWwgJiAlQf//A3FsQRB1aiAOICVsaiAUIBlBEHVsaiAUIBlB//8DcWxBEHVqIA0gGWxqIAPBIgcgIkEQdWxqIAcgIkH//wNxbEEQdWogIiADQQ91QQFqQQF1IgNsamsiBkEBdUEBakEBdSIAIABBgIB+TBsiACAAQf//AU4bOwECIDFB//8BQYCAfiAIICYgF0EQdWwgJiAXQf//A3FsQRB1aiAOIBdsaiAUIC9BEHVsaiAUIC9B//8DcWxBEHVqIA0gL2xqIAcgKEEQdWxqIAcgKEH//wNxbEEQdWogAyAobGogBsEiACAnQRB1bGogACAnQf//A3FsQRB1aiAnIAZBD3VBAWpBAXVsamtBAXVBAWpBAXUiACAAQYCAfkwbIgAgAEH//wFOGzsBAAJAIDH9XQEAIjr9gAH9qQEiOSA5/Qz//wAA//8AAP//AAD//wAA/Q0ICQoLDA0ODwABAgMAAQID/bgBIjkgOf0M//8AAP//AAD//wAA//8AAP0NBAUGBwABAgMAAQIDAAECA/24Af0bACIDIBAgEEEfdSIAcyAAayIAIAAgA0gbIgBFBEBBACEADAELAn8gAEGAAk8EQCAAQYAgTwRAIADBQQx1IQNBAAwCCyAAQYD+A3FBCHYhA0EEDAELIAAgAEHw/wNxQQR2IABBEEkiBhshA0EMQQggBhsLIQYgA0EMcQRAIAYgA0EIcUVyIQkMAQsgA0ECcQRAIAZBAnIhCQwBCyAGQQNyIQkLQQMgCSAJQQNOG0EBayEGQQAhCSALIDr9pwEgBgJ/IADBIgMgBCAPIAQgD0obIgBB//8DcWxBEHUgAEEQdSADbGoiAEEEdUEFbCIDQYCABE8EQCADQRB2IQACfyADQYCAgAhPBEAgA0GAgICAAU8EQCAAwUEMdSEAQQAMAgsgAEEIdiEAQQQMAQsgACAAQQR2IANBgIDAAEkiAxshAEEMQQggAxsLIQMgAyAAQQhxRXIgAEEMcQ0BGiADQQJyIABBAnENARogA0EDcgwBCwJ/QRAgAEEQSQ0AGgJ/IANBgAJPBEAgA0GAIE8EQCADwUEMdSEAQQAMAgsgA0GA/gNxQQh2IQBBBAwBCyADIANB8P8DcUEEdiADQRBJIgMbIQBBDEEIIAMbCyEDIAMgAEEIcUVyIABBDHENABogA0ECciAAQQJxDQAaIANBA3ILQRBqC0EFayIAIAAgBkobIgBBACAAQQBKGyIl/asBIjn9CwQQIDlBEP2rAUEQ/awBIjogC/0ABPAiIjlBEP2sAf21ASA6IDn9DP//AAD//wAA//8AAP//AAD9Tv21AUEQ/awB/a4BITwgH0EDICVrIht1IAsgECAldCIANgIgIADBIgMgCygCgCMiAEEQdWwgAyAAQf//A3FsQRB1IQ4gC/0AAhRBEP2rAUEQ/awBITpBACEHA0AgCSIGQQFqIQkgESAGQRRsaiETQQAhAwJAIAZBA0sNACAJIQAgBkUEQCA6IBP9AAIEIjlBEP2sAf21ASA6IDn9DP//AAD//wAA//8AAP//AAD9Tv21AUEQ/awB/a4BIjkgOf0M//8AAP//AAD//wAA//8AAP0NCAkKCwwNDg8AAQIDAAECA/2uASI5IDn9DP//AAD//wAA//8AAP//AAD9DQQFBgcAAQIDAAECAwABAgP9rgH9GwAhAwwBCwNAIAMgAEECdCIIIAtBEGpqLgEAIg0gCCATaigCACIIQRB1bGogDSAIQf//A3FsQRB1aiEDIABBAWoiAEEFRw0ACwsgByADIAZBAnQiACALQRBqai4BACIDIAAgE2ooAgAiAEERdWxqIAMgAEEBdkH//wNxbEEQdWoiAEEQdSADbGogAEH//wNxIANsQRB1aiEHIAlBBUcNAAtBASEDIDwgPP0M//8AAP//AAD//wAA//8AAP0NCAkKCwwNDg8AAQIDAAECA/2uASI5IDn9DP//AAD//wAA//8AAP//AAD9DQQFBgcAAQIDAAECAwABAgP9rgH9GwBqIA5qayAHQQIgJWt0aiIAQQBKBEBB/////wMgACAbdCAAQf////8HQQQgJWt2SxshAwsgC0HwHWogNGogAzYCACAEIBEoAgQiACAAIARIGyIEIBEoAggiACAAIARIGyIEIBEoAgwiACAAIARIGyIEIBEoAhAiACAAIARIGyIEIBEoAhQiACAAIARIGyIAIBYgACAWShsiBCARKAIcIgAgACAESBsiBCARKAIgIgAgACAESBsiBCARKAIkIgAgACAESBsiBCARKAIoIgAgACAESBsiBCARKAIsIgAgACAESBsiACAgIAAgIEobIgQgESgCNCIAIAAgBEgbIgQgESgCOCIAIAAgBEgbIgQgESgCPCIAIAAgBEgbIgQgESgCQCIAIAAgBEgbIgQgESgCRCIAIAAgBEgbIgAgLiAAIC5KGyIEIBEoAkwiACAAIARIGyIEIBEoAlAiACAAIARIGyIEIBEoAlQiACAAIARIGyIEIBEoAlgiACAAIARIGyIEIBEoAlwiACAAIARIGyIAIA8gACAPShsiCEEAIAhBAEobIQkCQCALQZAJaiA0aigCACIAQRB0QQFB/////wdBAiAeIB5BAk4bIgZBAWoiB3YiBCAAwSIAIANB//8DcWxBEHUgACADQRB1bGoiA0GAgICAeCAHdSIAIAAgA0gbIAMgBEobIAd0ICMgHiAGayIDdWoiACAAQQFMG20gA0EFanUiA0EQAn8gCEGAgAROBEAgCUEQdiEAAn8gCEGAgIAITwRAIAhBgICAgAFPBEAgAEEMdiEAQQAMAgsgAEEIdiEAQQQMAQsgACAAQQR2IAhBgIDAAEkiBBshAEEMQQggBBsLIQQgBCAAQQhxRXIgAEEMcQ0BGiAEQQJyIABBAnENARogBEEDcgwBCyAIQQBMDQECfyAIQYACTwRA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GwL9GgMgPv0bAv0aBCA6/Q0AARITBAUGBwgJCgsUFQ4P/QsB4AEgHCA5IED9DQABEBEAAQABAAEEBRQVAAEgPv0bAP0aAiA8/RsA/RoDID79GwH9GgcgOv0NAAECAwQFBgcQEQoLDA0OD/0LAdABIAwoAoCzASEXAkAgDCgClHcEQCAcQe4BaiEUIBxB5AFqIRAgHEHaAWohDiALQRBqIgNBDHIhDSALQcwLaiEIIANBCHIhCSALQegKaiEHIANBBHIhBSALQYQKaiEGQf////8HIQ8DQCALQRBqIAtBsClqIiIgMCALQaAJaiAAQQJ0IgNBsNYBaigCACIZIANBgKwBaigCACIlIBcgA0HgsQFqKAIAIhMQGiALKAKwKSEbIAUgIiAOIAYgGSAlIBcgExAaIAsoArApIQMgCSAiIBAgByAZICUgFyATEBogCygCsCkhBCANICIgFCAIIBkgJSAXIBMQGiAPQf7///8HQf7///8HIAsoArApQf////8HIARB/////wcgA0H/////ByAbIBtBAEgbaiIDIANBAEgbaiIDIANBAEgbaiIDIANB/v///wdOGyADQQBIGyIDSgRAIBwgC/0ABBD9CwIMIBwgADYCCCADIQ8LIANBgtYATgRAIABBAkkgAEEBaiEADQELCyAcKAIIIQAMAQsgC0EQaiIEIAtBsClqIhkgMCALQaAJaiIDQZCsAUHgqgEgF0EKEBogCygCsCkhByAEQQRyIiUgGSAcQdoBaiITIAtBhApqIhtBkKwBQeCqASAXQQoQGiALKAKwKSEAIARBCHIiFCAZIBxB5AFqIhAgC0HoCmoiDkGQrAFB4KoBIBdBChAaIAsoArApIQUgBEEMciINIBkgHEHuAWoiDyALQcwLaiIIQZCsAUHgqgEgF0EKEBogCygCsCkhBiAcIAv9AAQQ/QsCDCAcQQA2AgggBCAZIDAgA0GArQFBgKsBIBdBFBAaIAsoArApIQkgJSAZIBMgG0GArQFBgKsBIBdBFBAaIAsoArApIQQgFCAZIBAgDkGArQFBgKsBIBdBFBAaIAsoArApIQMgDSAZIA8gCEGArQFBgKsBIBdBFBAaQf7///8HQf7///8HIAZB/////wcgBUH/////ByAAQf////8HIAcgB0EASBtqIgAgAEEASBtqIgAgAEEASBtqIgAgAEH+////B04bIABBAEgbIQcCf0EAIAsoArApQf////8HIANB/////wcgBEH/////ByAJIAlBAEgbaiIAIABBAEgbaiIAIABBAEgbaiIAQQBIDQAaQQAgACAHTg0AGiAcIAv9AAQQ/QsCDCAcQQE2AgggACEHQQELIQAgC0EQaiALQbApaiIFIDAgC0GgCWpB0K4BQbCrASAXQSgQGiALKAKwKSEGICUgBSATIBtB0K4BQbCrASAXQSgQGiALKAKwKSEDIBQgBSAQIA5B0K4BQbCrASAXQSgQGiALKAKwKSEEIA0gBSAPIAhB0K4BQbCrASAXQSgQGiALKAKwKUH/////ByAEQf////8HIANB/////wcgBiAGQQBIG2oiAyADQQBIG2oiAyADQQBIG2oiA0EASA0AIAMgB04NACAcIAv9AAQQ/QsCDEECIQAgHEECNgIICyAcIABBAnRBsNYBaigCACIAIBwoAgxBCmxqIgMvAQA7AdABIBwgAy8BAjsB0gEgHCADLwEEOwHUASAcIAMuAQYiLTsB1gEgHCADLgEIIhU7AdgBIBwgACAcKAIQQQpsaiIDLgEAIik7AdoBIBwgAy4BAiIhOwHcASAcIAMuAQQiJjsB3gEgHCADLgEGIic7AeABIBwgAy4BCCIoOwHiASAcIAAgHCgCFEEKbGoiAy4BACIvOwHkASAcIAMuAQIiKzsB5gEgHCADLgEEIiM7AegBIBwgAy4BBiIaOwHqASAcIAMuAQgiHzsB7AEgHCAAIBwoAhhBCmxqIgAuAQAiFzsB7gEgHCAALgECIiI7AfABIBwgAC4BBCIZOwHyASAcIAAuAQYiJTsB9AEgHCAALgEIIhM7AfYBIAwoApizASEEIAwgHCgC6AQiBjYCmLMBQQAhAyAMIAwoApyzASIAQQF1IABBAXFqIAYgBGsiAEEAIABBAEobaiIANgKcswEgAEEBdSAGQQF1akECdUEBakEBdSIEQeAAayEAAkAgBEHfAEwEQCAAQcF+SQ0BQeAAIARrIgNBA3ZB/P///wFxIgBBkBZqKAIAIABBsBZqLgEAIANBH3FsayEDDAELQf//ASEDIABBvwFLDQAgAEEDdkH8////AXEiAEGwFmouAQAgBEEfcWwgAEHQFmooAgBqIQMLQQAhACAcQQA2AlwCQCAMKALsfg0AQQIhBkEKIAwoAux2IAwoAuh2QRRtaiIFQQFrIgQgBEEKThtBAXRB8LEBai4BACADTgRAQQEhBiADQQogBSAFQQpOG0EBdEHwsQFqLgEATA0BCyAcIAY2AlwgBiEACyAcIABBAXRB3NYBai4BADYC+AEgDCgChHciByAMKALUdiIPaiIKQQBMDQEgSP0bACIAQf//A3EhGyAAQRB2IRQgDCAMKALQdkEBdGogB0EBdGtBjKIBaiIkIBwoAmwiBEEBdGshACAcLgHUASEQIBwuAdIBIQ4gHC4B0AEhDUEAIQMCQAJAIApBCEkNACALQRBqIgkgCkEBdCIFIARBAXQiBmsgJGpBBGpJIAUgCWoiBCAkIAZrQQRrS3ENACAFICRqIAlLIAQgJEtxDQAgCkH4////B3EiA0EBdCEEIBX9ESFHIC39ESFBIBD9ESFGIA79ESFEIBv9ESE7IBT9ESFDIA39ESE9QQAhCANAIAhBAXQiBiALQRBqaiAGICRq/QABACJC/acBIEcgACAGaiIGQQRr/QABACI//acB/bUBIEEgBkECa/0AAQAiQP2nAf21ASBGIAb9AAEAIj79pwH9tQEgRCAG/QABAiI8/acB/bUBID0gBv0AAQQiOv2nAf21Af2uAf2uAf2uAf2uAUEN/awBIjn9DAEAAAABAAAAAQAAAAEAAAD9TiA5/QwBAAAAAQAAAAEAAAABAAAA/VFBAf2sAf2uAf2xAf0MAID//wCA//8AgP//AID///24Af0M/38AAP9/AAD/fwAA/38AAP22ASI5IDv9tQFBEP2tASA5IEP9tQH9rgH9DP//AAD//wAA//8AAP//AAD9TiBC/agBIEcgP/2oAf21ASBBIED9qAH9tQEgRiA+/agB/bUBIEQgPP2oAf21ASA9IDr9qAH9tQH9rgH9rgH9rgH9rgFBDf2sASI5/QwBAAAAAQAAAAEAAAABAAAA/U4gOf0MAQAAAAEAAAABAAAAAQAAAP1RQQH9rAH9rgH9sQH9DACA//8AgP//AID//wCA///9uAH9DP9/AAD/fwAA/38AAP9/AAD9tgEiOSA7/bUBQRD9rQEgOSBD/bUB/a4B/Qz//wAA//8AAP//AAD//wAA/U79hgH9CwQAIAhBCGoiCCADRw0ACyADIApGDQEgACAEaiEACyAALwEAIQYDQCADQQF0IgQgC0EQampB//8BQYCAfiAEICRqLgEAIA4gAC4BAiIEbCANIAAuAQRsaiAQIAbBbGogLSAAQQJrLgEAbGogFSAAQQRrLgEAbGpBDXVBAWpBAXVrIgYgBkGAgH5MGyIGIAZB//8BThsiBiAbbEEQdiAGIBRsajsBACAAQQJqIQAgBCEGIANBAWoiAyAKRw0ACwsgJCAPQQF0IgVqIg4gHCgCcEEBdCIIayEAIEj9GwEiA0H//wNxIQ0gA0EQdiEJIAtBEGoiBCAKQQF0aiEQQQAhAwJAAkAgCkEISQ0AIBAgD0ECdCAHQQF0aiIGIAhrICRqQQRqSSAKQQJ0IARqIgQgBSAIayAkakEEa0txDQAgECAGICRqSSAEIA5LcQ0AIApB+P///wdxIgNBAXQhBCAo/REhRyAn/REhQSAm/REhRiAh/REhRCAN/REhOyAJ/REhQyAp/REhPUEAIQgDQCAQIAhBAXQiBmogBiAOav0AAQAiQv2nASBHIAAgBmoiBkEEa/0AAQAiP/2nAf21ASBBIAZBAmv9AAEAIkD9pwH9tQEgRiAG/QABACI+/acB/bUBIEQgBv0AAQIiPP2nAf21ASA9IAb9AAEEIjr9pwH9tQH9rgH9rgH9rgH9rgFBDf2sASI5/QwBAAAAAQAAAAEAAAABAAAA/U4gOf0MAQAAAAEAAAABAAAAAQAAAP1RQQH9rAH9rgH9sQH9DACA//8AgP//AID//wCA///9uAH9DP9/AAD/fwAA/38AAP9/AAD9tgEiOSA7/bUBQRD9rQEgOSBD/bUB/a4B/Qz//wAA//8AAP//AAD//wAA/U4gQv2oASBHID/9qAH9tQEgQSBA/agB/bUBIEYgPv2oAf21ASBEIDz9qAH9tQEgPSA6/agB/bUB/a4B/a4B/a4B/a4BQQ39rAEiOf0MAQAAAAEAAAABAAAAAQAAAP1OIDn9DAEAAAABAAAAAQAAAAEAAAD9UUEB/awB/a4B/bEB/QwAgP//AID//wCA//8AgP///bgB/Qz/fwAA/38AAP9/AAD/fwAA/bYBIjkgO/21AUEQ/a0BIDkgQ/21Af2uAf0M//8AAP//AAD//wAA//8AAP1O/YYB/QsBACAIQQhqIgggA0cNAAsgAyAKRg0BIAAgBGohAAsgAC8BACEGA0AgECADQQF0IgRqQf//AUGAgH4gBCAOai4BACAhIAAuAQIiBGwgKSAALgEEbGogJiAGwWxqICcgAEECay4BAGxqICggAEEEay4BAGxqQQ11QQFqQQF1ayIGIAZBgIB+TBsiBiAGQf//AU4bIgYgDWxBEHYgBiAJbGo7AQAgAEECaiEAIAQhBiADQQFqIgMgCkcNAAsLIA4gD0EBdGoiDSAcKAJ0QQF0IghrIQAgSP0bAiIDQf//A3EhCSADQRB2IQUgECAKQQF0aiEOQQAhAwJAAkAgCkEISQ0AIA4gD0EGbCAHQQF0aiIGIAhrICRqQQRqSSALQRBqIApBBmxqIgQgD0ECdCAIayAkakEEa0txDQAgDiAGICRqSSAEIA1LcQ0AIApB+P///wdxIgNBAXQhBCAf/REhRyAa/REhQSAj/REhRiAr/REhRCAJ/REhOyAF/REhQyAv/REhPUEAIQgDQCAOIAhBAXQiBmogBiANav0AAQAiQv2nASBHIAAgBmoiBkEEa/0AAQAiP/2nAf21ASBBIAZBAmv9AAEAIkD9pwH9tQEgRiAG/QABACI+/acB/bUBIEQgBv0AAQIiPP2nAf21ASA9IAb9AAEEIjr9pwH9tQH9rgH9rgH9rgH9rgFBDf2sASI5/QwBAAAAAQAAAAEAAAABAAAA/U4gOf0MAQAAAAEAAAABAAAAAQAAAP1RQQH9rAH9rgH9sQH9DACA//8AgP//AID//wCA///9uAH9DP9/AAD/fwAA/38AAP9/AAD9tgEiOSA7/bUBQRD9rQEgOSBD/bUB/a4B/Qz//wAA//8AAP//AAD//wAA/U4gQv2oASBHID/9qAH9tQEgQSBA/agB/bUBIEYgPv2oAf21ASBEIDz9qAH9tQEgPSA6/agB/bUB/a4B/a4B/a4B/a4BQQ39rAEiOf0MAQAAAAEAAAABAAAAAQAAAP1OIDn9DAEAAAABAAAAAQAAAAEAAAD9UUEB/awB/a4B/bEB/QwAgP//AID//wCA//8AgP///bgB/Qz/fwAA/38AAP9/AAD/fwAA/bYBIjkgO/21AUEQ/a0BIDkgQ/21Af2uAf0M//8AAP//AAD//wAA//8AAP1O/YYB/QsBACAIQQhqIgggA0cNAAsgAyAKRg0BIAAgBGohAAsDQCAOIANBAXQiBGoiBiAEIA1qLgEAIgQ7AQAgBkH//wFBgIB+IAQgKyAALgECbCAvIAAuAQRsaiAjIAAuAQBsaiAaIABBAmsuAQBsaiAfIABBBGsuAQBsakENdUEBakEBdWsiBCAEQYCAfkwbIgQgBEH//wFOGyIEIAlsQRB2IAQgBWxqOwEAIABBAmohACADQQFqIgMgCkcNAAsLIA0gD0EBdGoiDSAcKAJ4QQF0IghrIQAgSP0bAyIDQf//A3EhCSADQRB2IQUgDiAKQQF0aiEOQQAhAwJAIApBCEkNACAOIA9BA3QgB0EBdGoiBiAIayAkakEEakkgC0EQaiAKQQN0aiIEIA9BBmwgCGsgJGpBBGtLcQ0AIA4gBiAkakkgBCANS3ENACAKQfj///8HcSIDQQF0IQQgE/0RIUcgJf0RIUEgGf0RIUYgIv0RIUQgCf0RITsgBf0RIUMgF/0RIT1BACEIA0AgDiAIQQF0IgZqIAYgDWr9AAEAIkL9pwEgRyAAIAZqIgZBBGv9AAEAIj/9pwH9tQEgQSAGQQJr/QABACJA/acB/bUBIEYgBv0AAQAiPv2nAf21ASBEIAb9AAECIjz9pwH9tQEgPSAG/QABBCI6/acB/bUB/a4B/a4B/a4B/a4BQQ39rAEiOf0MAQAAAAEAAAABAAAAAQAAAP1OIDn9DAEAAAABAAAAAQAAAAEAAAD9UUEB/awB/a4B/bEB/QwAgP//AID//wCA//8AgP///bgB/Qz/fwAA/38AAP9/AAD/fwAA/bYBIjkgO/21AUEQ/a0BIDkgQ/21Af2uAf0M//8AAP//AAD//wAA//8AAP1OIEL9qAEgRyA//agB/bUBIEEgQP2oAf21ASBGID79qAH9tQEgRCA8/agB/bUBID0gOv2oAf21Af2uAf2uAf2uAf2uAUEN/awBIjn9DAEAAAABAAAAAQAAAAEAAAD9TiA5/QwBAAAAAQAAAAEAAAABAAAA/VFBAf2sAf2uAf2xAf0MAID//wCA//8AgP//AID///24Af0M/38AAP9/AAD/fwAA/38AAP22ASI5IDv9tQFBEP2tASA5IEP9tQH9rgH9DP//AAD//wAA//8AAP//AAD9Tv2GAf0LAQAgCEEIaiIIIANHDQALIAMgCkYNAiAAIARqIQALA0AgDiADQQF0IgRqIgYgBCANai4BACIEOwEAIAZB//8BQYCAfiAEICIgAC4BAmwgFyAALgEEbGogGSAALgEAbGogJSAAQQJrLgEAbGogEyAAQQRrLgEAbGpBDXVBAWpBAXVrIgQgBEGAgH5MGyIEIARB//8BThsiBCAJbEEQdiAEIAVsajsBACAAQQJqIQAgA0EBaiIDIApHDQALDAELAkAgDCgChHciCCAMKALUdiIFaiIOQQBMDQAgDCAAQQF0aiAIQQF0a0GMogFqIQ8gSP0bACIAQf//A3EhCSAAQRB2IQdBACEDAkACQCAOQQhJDQAgC0EQaiAPa0EQSQ0AIA5B+P///wdxIQMgCf0RIT4gB/0RITxBACEGA0AgBkEBdCIAIAtBEGpqID4gACAPav0AAQAiOv2nASI5/bUBQRD9rQEgPCA5/bUB/a4B/Qz//wAA//8AAP//AAD//wAA/U4gPiA6/agBIjn9tQFBEP2tASA8IDn9tQH9rgH9DP//AAD//wAA//8AAP//AAD9Tv2GAf0LBAAgBkEIaiIGIANHDQALIAMgDkYNAQsgA0EBciEAIA5BAXEEQCADQQF0IgMgC0EQamogCSADIA9qLgEAIgNsQRB2IAMgB2xqOwEAIAAhAwsgACAORg0AA0AgA0EBdCIGIAtBEGoiBGogCSAGIA9qLgEAIgBsQRB2IAAgB2xqOwEAIAQgBkECaiIAaiAJIAAgD2ouAQAiAGxBEHYgACAHbGo7AQAgA0ECaiIDIA5HDQALCyAFQQF0IgAgC0EQamogCEEBdGohDSAAIA9qIQ8gSP0bASIAQf//A3EhCSAAQRB2IQdBACEDAkACQCAOQQhJDQAgDSAPa0EQSQ0AIA5B+P///wdxIQMgCf0RIT4gB/0RITxBACEGA0AgDSAGQQF0IgBqID4gACAPav0AAQAiOv2nASI5/bUBQRD9rQEgPCA5/bUB/a4B/Qz//wAA//8AAP//AAD//wAA/U4gPiA6/agBIjn9tQFBEP2tASA8IDn9tQH9rgH9DP//AAD//wAA//8AAP//AAD9Tv2GAf0LAQAgBkEIaiIGIANHDQALIAMgDkYNAQsgA0EBciEAIA5BAXEEQCANIANBAXQiA2ogCSADIA9qLgEAIgNsQRB2IAMgB2xqOwEAIAAhAwsgACAORg0AA0AgDSADQQF0IgRqIAkgBCAPai4BACIAbEEQdiAAIAdsajsBACANIARBAmoiAGogCSAAIA9qLgEAIgBsQRB2IAAgB2xqOwEAIANBAmoiAyAORw0ACwsgDSAFQQF0IgBqIAhBAXRqIQ0gACAPaiEPIEj9GwIiAEH//wNxIQkgAEEQdiEHQQAhAwJAAkAgDkEISQ0AIA0gD2tBEEkNACAOQfj///8HcSEDIAn9ESE+IAf9ESE8QQAhBgNAIA0gBkEBdCIAaiA+IAAgD2r9AAEAIjr9pwEiOf21AUEQ/a0BIDwgOf21Af2uAf0M//8AAP//AAD//wAA//8AAP1OID4gOv2oASI5/bUBQRD9rQEgPCA5/bUB/a4B/Qz//wAA//8AAP//AAD//wAA/U79hgH9CwEAIAZBCGoiBiADRw0ACyADIA5GDQELIANBAXIhACAOQQFxBEAgDSADQQF0IgNqIAkgAyAPai4BACIDbEEQdiADIAdsajsBACAAIQMLIAAgDkYNAANAIA0gA0EBdCIEaiAJIAQgD2ouAQAiAGxBEHYgACAHbGo7AQAgDSAEQQJqIgBqIAkgACAPai4BACIAbEEQdiAAIAdsajsBACADQQJqIgMgDkcNAAsLIA0gBUEBdCIAaiAIQQF0aiEIIAAgD2ohCSBI/RsDIgBB//8DcSEHIABBEHYhBUEAIQMCQCAOQQhJDQAgCCAJa0EQSQ0AIA5B+P///wdxIQMgB/0RIT4gBf0RITxBACEGA0AgCCAGQQF0IgBqID4gACAJav0AAQAiOv2nASI5/bUBQRD9rQEgPCA5/bUB/a4B/Qz//wAA//8AAP//AAD//wAA/U4gPiA6/agBIjn9tQFBEP2tASA8IDn9tQH9rgH9DP//AAD//wAA//8AAP//AAD9Tv2GAf0LAQAgBkEIaiIGIANHDQALIAMgDkYNAQsgA0EBciEAIA5BAXEEQCAIIANBAXQiA2ogByADIAlqLgEAIgNsQRB2IAMgBWxqOwEAIAAhAwsgACAORg0AA0AgCCADQQF0IgRqIAcgBCAJai4BACIAbEEQdiAAIAVsajsBACAIIARBAmoiAGogByAAIAlqLgEAIgBsQRB2IAAgBWxqOwEAIANBAmoiAyAORw0ACwsgHP0MAAAAAAAAAAAAAAAAAAAAAP0LAtABIBxBADYC6AQgHEIANwLwASAc/QwAAAAAAAAAAAAAAAAAAAAA/QsC4AEgDCgC1HYiDyAMKAKEdyIHaiEKCyAMKAL8diEFIAwoApx3IQYgHEEENgJEIAtBsChqIAtBsA1qIAtB8BVqIAtBEGogCkEEIAcQOCAHQQFrIQhB/f8DIQAgB0ECTgRAQQAhAwNAIAtB8BVqIANBAnRqIgQgAMEiCSAEKAIAIgRBEHVsIAQgAEEPdUEBakEBdSIAbGogBEH//wNxIAlsQRB1ajYCACAAQf3/A2wgCUH9/wNsQRB1aiEAIANBAWoiAyAIRw0ACwsgDEHMoQFqIR4gC0HwFWogCEECdGoiBCAAwSIDIAQoAgAiBEEQdWwgBCAAQQ91QQFqQQF1bGogBEH//wNxIANsQRB1ajYCAAJAIAVBASAGa2xBAUYEQCALQfAnaiALQfAMaiALQfANaiALQRBqIApBAnRqIApBAiAHEDhB/f8DIQAgB0ECTgRAQQAhAwNAIAtB8A1qIANBAnRqIgQgAMEiBiAEKAIAIgRBEHVsIAQgAEEPdUEBakEBdSIAbGogBEH//wNxIAZsQRB1ajYCACAAQf3/A2wgBkH9/wNsQRB1aiEAIANBAWoiAyAIRw0ACwsgC0HwDWogCEECdGoiBCAAwSIDIAQoAgAiBEEQdWwgBCAAQQ91QQFqQQF1bGogBEH//wNxIANsQRB1ajYCAAJAIAsCfyALKALwDCIAIAsoArANIgRrIgNBAE4EQCADQR9LDQIgCygCsCggCygC8CcgA3VrDAELIAAhBCALKAKwKEEAIANrdSALKALwJ2sLNgKwKAsgC0HQCGogC0HwDWogBxA3IAdBAXQhGwJAIAdBAEwNAEEAIQACQCAHQQhJDQAgC0HwImogHmtBEEkNACAHQfz///8HcSEAQQAhAwNAIANBAnQiBiALQfAiamogC0HQCGogBmr9AAQAIAYgHmr9AAIAIjn9sQH9DAMAAAADAAAAAwAAAAMAAAD9tQFBAv2sASA5/a4B/QsEACADQQRqIgMgAEcNAAsgACAHRg0BCyAAQQFyIQMgB0EBcQRAIABBAnQiACALQfAiamogC0HQCGogAGooAgAgACAeaigCACIAa0EDbEECdSAAajYCACADIQALIAMgB0YNAANAIABBAnQiBSALQfAiaiIGaiALQdAIaiIIIAVqKAIAIAUgHmooAgAiA2tBA2xBAnUgA2o2AgAgBiAFQQRqIgNqIAMgCGooAgAgAyAeaigCACIDa0EDbEECdSADajYCACAAQQJqIgAgB0cNAAsLIAtB8ChqIAtB8CJqIAcQH0EAIQggG0UiDkUEQCALQfAdakEAIBv8CwALIApBAXQiFCALQRBqIAtB8ChqIAtB8B1qIAtBsClqIgAgFCAHECJBACEKIAAgG2oiJUECcSINBEAgJS4BACIAIABsIQpBASEICyAPQQFrIRkCfwNAQQAgCCAZTg0BGiAIQQF0IAhBAmohCCAlaigCACIDQRB1IgAgAGwgCmogA8EiACAAbGoiCkEATg0ACyAKQQJ2IQpBAgshCSAIIBlIBEADQCAlIAhBAXRqKAIAIgPBIgAgAGwgA0EQdSIAIABsaiAJdiAKaiIAQQJ2IAAgAEEASCIAGyEKIAlBAmogCSAAGyEJIAhBAmoiCCAZSA0ACwsgCCAZRgRAICUgGUEBdGouAQAiACAAbCAJdiAKaiEKC0EAIQhBACEQICVqIhNBAnEiDwRAIBMuAQAiACAAbCEQQQEhCAsgCiAKQQJ2IApBgICAgARJIgUbIQYCfwNAQQAgCCAZTg0BGiAIQQF0IQAgCEECaiEIIBAgACATaigCACIDQRB1IgAgAGxqIAPBIgAgAGxqIhBBAE4NAAsgEEECdiEQQQILIQogCCAZSARAA0AgECATIAhBAXRqKAIAIgPBIgAgAGwgA0EQdSIAIABsaiAKdmoiAEECdiAAIABBAEgiABshECAKQQJqIAogABshCiAIQQJqIgggGUgNAAsLIAggGUYEQCATIBlBAXRqLgEAIgAgAGwgCnYgEGohEAsgECAQQQJ2IBBBgICAgARJIgAbIAkgCUECaiAFGyIDIAogCkECaiAAGyIAayIJQQAgCUEATiIFG3UgBkEAQQAgCWsgBRt1aiEGAkACQEEAIAMgACAFG2siACAEayIDQQBOBEBBBCERIAsoArAoIAYgA3VKDQEMAgtBBCERIANBYUkNASAGIAsoArAoQQAgA2t1Tg0BCyALIAA2ArANIAsgBjYCsChBAyERIBxBAzYCRCAAIQQLAkAgB0EATA0AQQAhCAJAIAdBCEkNACALQfAiaiAea0EQSQ0AIAdB/P///wdxIQhBACEKA0AgCkECdCIAIAtB8CJqaiALQdAIaiAAav0ABAAgACAeav0AAgAiOf2xAUEB/awBIDn9rgH9CwQAIApBBGoiCiAIRw0ACyAHIAhGDQELIAhBAXIhACAHQQFxBEAgCEECdCIDIAtB8CJqaiALQdAIaiADaigCACADIB5qKAIAIgNrQQF1IANqNgIAIAAhCAsgACAHRg0AA0AgCEECdCIGIAtB8CJqIgNqIAtB0AhqIgUgBmooAgAgBiAeaigCACIAa0EBdSAAajYCACADIAZBBGoiAGogACAFaigCACAAIB5qKAIAIgBrQQF1IABqNgIAIAhBAmoiCCAHRw0ACwsgC0HwKGogC0HwImogBxAfQQAhCCAORQRAIAtB8B1qQQAgG/wLAAsgC0EQaiALQfAoaiALQfAdaiALQbApaiAUIAcQIkEAIQogDQRAICUuAQAiACAAbCEKQQEhCAsCfwNAQQAgCCAZTg0BGiAIQQF0IAhBAmohCCAlaigCACIDQRB1IgAgAGwgCmogA8EiACAAbGoiCkEATg0ACyAKQQJ2IQpBAgshCSAIIBlIBEADQCAlIAhBAXRqKAIAIgPBIgAgAGwgA0EQdSIAIABsaiAJdiAKaiIAQQJ2IAAgAEEASCIAGyEKIAlBAmogCSAAGyEJIAhBAmoiCCAZSA0ACwsgCCAZRgRAICUgGUEBdGouAQAiACAAbCAJdiAKaiEKC0EAIQhBACEQIA8EQCATLgEAIgAgAGwhEEEBIQgLIAogCkECdiAKQYCAgIAESSIFGyEGAn8DQEEAIAggGU4NARogCEEBdCEAIAhBAmohCCAQIAAgE2ooAgAiA0EQdSIAIABsaiADwSIAIABsaiIQQQBODQALIBBBAnYhEEECCyEKIAggGUgEQANAIBAgEyAIQQF0aigCACIDwSIAIABsIANBEHUiACAAbGogCnZqIgBBAnYgACAAQQBIIgAbIRAgCkECaiAKIAAbIQogCEECaiIIIBlIDQALCyAIIBlGBEAgEyAZQQF0ai4BACIAIABsIAp2IBBqIRALIBAgEEECdiAQQYCAgIAESSIAGyAJIAlBAmogBRsiAyAKIApBAmogABsiAGsiCUEAIAlBAE4iBRt1IAZBAEEAIAlrIAUbdWohBgJAAkBBACADIAAgBRtrIgAgBGsiA0EASARAIANBYUkNAiAGIAsoArAoQQAgA2t1SA0BDAILIAsoArAoIAYgA3VMDQELIAsgBjYCsChBAiERIBxBAjYCRCAAIQQLAkAgB0EATA0AQQAhCAJAIAdBCEkNACALQfAiaiAea0EQSQ0AIAdB/P///wdxIQhBACEKA0AgCkECdCIAIAtB8CJqaiALQdAIaiAAav0ABAAgACAeav0AAgAiOf2xAUEC/awBIDn9rgH9CwQAIApBBGoiCiAIRw0ACyAHIAhGDQELIAhBAXIhACAHQQFxBEAgCEECdCIDIAtB8CJqaiALQdAIaiADaigCACADIB5qKAIAIgNrQQJ1IANqNgIAIAAhCAsgACAHRg0AA0AgCEECdCIGIAtB8CJqIgNqIAtB0AhqIgUgBmooAgAgBiAeaigCACIAa0ECdSAAajYCACADIAZBBGoiAGogACAFaigCACAAIB5qKAIAIgBrQQJ1IABqNgIAIAhBAmoiCCAHRw0ACwsgC0HwKGogC0HwImogBxAfQQAhCCAORQRAIAtB8B1qQQAgG/wLAAsgC0EQaiALQfAoaiALQfAdaiALQbApaiAUIAcQIkEAIQogDQRAICUuAQAiACAAbCEKQQEhCAsCfwNAQQAgCCAZTg0BGiAIQQF0IAhBAmohCCAlaigCACIDQRB1IgAgAGwgCmogA8EiACAAbGoiCkEATg0ACyAKQQJ2IQpBAgshCSAIIBlIBEADQCAlIAhBAXRqKAIAIgPBIgAgAGwgA0EQdSIAIABsaiAJdiAKaiIAQQJ2IAAgAEEASCIAGyEKIAlBAmogCSAAGyEJIAhBAmoiCCAZSA0ACwsgCCAZRgRAICUgGUEBdGouAQAiACAAbCAJdiAKaiEKC0EAIQhBACEQIA8EQCATLgEAIgAgAGwhEEEBIQgLIAogCkECdiAKQYCAgIAESSIFGyEGAn8DQEEAIAggGU4NARogCEEBdCEAIAhBAmohCCAQIAAgE2ooAgAiA0EQdSIAIABsaiADwSIAIABsaiIQQQBODQALIBBBAnYhEEECCyEKIAggGUgEQANAIBAgEyAIQQF0aigCACIDwSIAIABsIANBEHUiACAAbGogCnZqIgBBAnYgACAAQQBIIgAbIRAgCkECaiAKIAAbIQogCEECaiIIIBlIDQALCyAIIBlGBEAgEyAZQQF0ai4BACIAIABsIAp2IBBqIRALIBAgEEECdiAQQYCAgIAESSIAGyAJIAlBAmogBRsiAyAKIApBAmogABsiAGsiCUEAIAlBAE4iBRt1IAZBAEEAIAlrIAUbdWohBgJAAkBBACADIAAgBRtrIgAgBGsiA0EASARAIANBYUkNAiAGIAsoArAoQQAgA2t1SA0BDAILIAsoArAoIAYgA3VMDQELIAsgADYCsA0gCyAGNgKwKEEBIREgHEEBNgJEIAAhBAsCQCAHQQBMDQBBACEIAkAgB0EISQ0AIAtB8CJqIB5rQRBJDQAgB0H8////B3EhCEEAIQoDQCAKQQJ0IgAgC0HwImpqIAAgHmr9AAIA/QsEACAKQQRqIgogCEcNAAsgByAIRg0BCyAIQQFyIQAgB0EBcQRAIAhBAnQiAyALQfAiamogAyAeaigCADYCACAAIQgLIAAgB0YNAANAIAhBAnQiACALQfAiaiIDaiAAIB5qKAIANgIAIAMgAEEEaiIAaiAAIB5qKAIANgIAIAhBAmoiCCAHRw0ACwsgC0HwKGogC0HwImogBxAfQQAhCCAORQRAIAtB8B1qQQAgG/wLAAsgC0EQaiALQfAoaiALQfAdaiALQbApaiAUIAcQIkEAIQogDQRAICUuAQAiACAAbCEKQQEhCAsCfwNAQQAgCCAZTg0BGiAIQQF0IAhBAmohCCAlaigCACIDQRB1IgAgAGwgCmogA8EiACAAbGoiCkEATg0ACyAKQQJ2IQpBAgshECAIIBlIBEADQCAlIAhBAXRqKAIAIgPBIgAgAGwgA0EQdSIAIABsaiAQdiAKaiIAQQJ2IAAgAEEASCIAGyEKIBBBAmogECAAGyEQIAhBAmoiCCAZSA0ACwsgCCAZRgRAICUgGUEBdGouAQAiACAAbCAQdiAKaiEKC0EAIQNBACEIIA8EQCATLgEAIgAgAGwhCEEBIQMLIAogCkECdiAKQYCAgIAESSIJGyEFAn8DQEEAIAMgGU4NARogA0EBdCEAIANBAmohAyAIIAAgE2ooAgAiBkEQdSIAIABsaiAGwSIAIABsaiIIQQBODQALIAhBAnYhCEECCyEKIAMgGUgEQANAIAggEyADQQF0aigCACIGwSIAIABsIAZBEHUiACAAbGogCnZqIgBBAnYgACAAQQBIIgAbIQggCkECaiAKIAAbIQogA0ECaiIDIBlIDQALCyADIBlGBEAgEyAZQQF0ai4BACIAIABsIAp2IAhqIQgLIAggCEECdiAIQYCAgIAESSIAGyAQIBBBAmogCRsiAyAKIApBAmogABsiAGsiBkEAIAZBAE4iCRt1IAVBAEEAIAZrIAkbdWohBgJAAkBBACADIAAgCRsgBGoiAGsiA0EASARAIANBYUkNAiAGIAsoArAoIAB1SA0BDAILIAsoArAoIAYgA3VMDQELIBxBADYCRAwCCyARQQRHDQELIAtB0AhqIAtB8BVqIAcQNwsgDCgClLMBIgDBIQMCfyAcKAJoIg9FBEAgA0FzbCADQcDmAGxBEHVqQZozaiEuIANBvL4DbEEQdSADa0HCAGoMAQsgHCgC4AQgAGrBIgBBZmwgAEGAzQFsQRB1akGz5gBqIS4gA0Hu+QFsQRB1IANrQaQBagshECAMKAKEdyEdIAtB//8BQYCAgAFBAyALKALUCCIGIAsoAtAIIgRrIgAgAEEDTBtuIgNBgICAAUEDIAQgBEEDTBtuaiIAIABB//8BTxs2ArANIB1BAWshFCAdQQNOBEBBASEAA0AgAEECdCIEIAtBsA1qIghqQf//ASADQYCAgAFBAyAEQQRqIgkgC0HQCGoiB2ooAgAiBSAGayIEIARBA0wbbiIEaiIDIANB//8BTxs2AgAgCCAJakH//wEgBEGAgIABQQMgAEECaiIAQQJ0IAdqKAIAIgYgBWsiAyADQQNMG24iA2oiBCAEQf//AU8bNgIAIAAgFEgNAAsLIBRBAnQiACALQbANampB//8BQYCAgAFBA0GAgAIgC0HQCGogAGooAgBrIgAgAEEDTBtuIANqIgAgAEH//wFPGzYCAEEAISQCQCAMKAL8dkEBRw0AIBwoAkQiDUEDSg0AQQEhAAJAIB1BAEwNAEEAIQMCQCAdQQhJDQAgC0HwDGogHmtBEEkNACAdQfz///8HcSEDIA39ESE6QQAhBgNAIAZBAnQiBCALQfAMamogC0HQCGogBGr9AAQAIAQgHmr9AAIAIjn9sQEgOv21AUEC/awBIDn9rgH9CwQAIAZBBGoiBiADRw0ACyADIB1GDQELIANBAXIhBCAdQQFxBEAgA0ECdCIDIAtB8AxqaiALQdAIaiADaigCACADIB5qKAIAIgNrIA1sQQJ1IANqNgIAIAQhAwsgBCAdRg0AA0AgA0ECdCIFIAtB8AxqIgZqIAtB0AhqIgggBWooAgAgBSAeaigCACIEayANbEECdSAEajYCACAGIAVBBGoiBGogBCAIaigCACAEIB5qKAIAIgRrIA1sQQJ1IARqNgIAIANBAmoiAyAdRw0ACwsgC0H//wFBgICAAUEDIAsoAvQMIgYgCygC8AwiBGsiAyADQQNMG24iA0GAgIABQQMgBCAEQQNMG25qIgQgBEH//wFPGzYCsAwgHUEDTgRAA0AgAEECdCIEIAtBsAxqIghqQf//ASADQYCAgAFBAyAEQQRqIgkgC0HwDGoiB2ooAgAiBSAGayIEIARBA0wbbiIEaiIDIANB//8BTxs2AgAgCCAJakH//wEgBEGAgIABQQMgAEECaiIAQQJ0IAdqKAIAIgYgBWsiAyADQQNMG24iA2oiBCAEQf//AU8bNgIAIAAgFEgNAAsLIBRBAnQiACALQbAMampB//8BQYCAgAFBA0GAgAIgC0HwDGogAGooAgBrIgAgAEEDTBtuIANqIgAgAEH//wFPGzYCAEEBISQgHUEATA0AIA0gDWxBC3TBIQVBACEAIB1BBE8EQCAdQfz///8HcSEAIAX9ESE6QQAhBgNAIAZBAnQiBCALQbANamoiAyALQbAMaiAEav0ABAAiOUEQ/awBIDr9tQEgA/0ABABBAf2sAf2uASA5/Qz//wAA//8AAP//AAD//wAA/U4gOv21AUEQ/awB/a4B/QsEACAGQQRqIgYgAEcNAAsgACAdRg0BCwNAIABBAnQiAyALQbANamoiBCALQbAMaiADaigCACIDQRB1IAVsIAQoAgBBAXVqIANB//8DcSAFbEEQdWo2AgAgAEEBaiIAIB1HDQALCyAMIA9BAnRqQfj+AGooAgAhMyAMKAKcdyEhIAwoAph3IhhBAnQiAARAIAtB8ChqQQAgAPwLAAsCQCAdQQBMDQAgHUECdCIARQ0AIAtB8BVqIAtB0AhqIAD8CgAACyAYQQJtISYCQCAzKAIAIjJBAEwEQEEAIQcMAQsgMkEBayEnIB1B/P///wdxIQ4gMkEQdEEOdSEoIB1BAXUiKkH8////B3EhDSAdQRB0QQ51IS8gFEEBdkEBaiItQfz///8HcSI0QQF0IQUgNEECdCErIDLBIQogC0GsKWohFSAzKAIEISMgHcEhMEEBIBAgEEEBTBvBIhr9ESFCICpBA0shHyAdQQdJIRdBACExQQEhDwNAIBggIyAxQQxsaiIgKAIAIizBIiIgD8FsIgZIIQQCQCAqQQBMDQBBACEAIB8EQANAIAtBsDFqIABBAnRqIAtBsA1qIABBA3RqIgP9AAQAIjogA/0ABBAiOf0NBAUGBwwNDg8UFRYXHB0eH0EQ/asBIDogOf0NAAECAwgJCgsQERITGBkaG/1Q/QsEACAAQQRqIgAgDUcNAAsgDSIAICpGDQELA0AgC0GwMWogAEECdGogC0GwDWogAEEDdGoiAygCBEEQdCADKAIAcjYCACAAQQFqIgAgKkcNAAsLIBggBiAEGyEEICAoAgQhCAJAAkACQAJAIA9BAEwiGQ0AICxBAEwNAEEAISkgHUEATA0BIAtB8BVqIQcgC0GwKWohCQNAIAghA0EAIRADQEEAIQACQAJAIBcEQEEAIQYMAQv9DAAAAAAAAAAAAAAAAAAAAAAhPQNAIAcgAEEDdGoiBv0AAgAiPyAG/QACECJA/Q0AAQgJEBEYGQABAAEAAQABIAMgAEECdCIGav0AAQAiPv0M//8AAP//AAD//wAA//8AAP0NAAEEBQgJDA0AAQABAAEAAf2RASI5IDn9vAEiOkEQ/a0BIAtBsDFqIAZq/QAEACI8QRD9qwFBEP2sASI5/bUBID39rgEgOv0M//8AAP//AAD//wAA//8AAP1OIDn9tQFBEP2sAf2uASA/IED9DQQFDA0UFRwdAAEAAQABAAEgPv0M//8AAP//AAD//wAA//8AAP0NAgMGBwoLDg8AAQABAAEAAf2RASI5IDn9vAEiOkEQ/a0BIDxBEP2sASI5/bUB/a4BIDr9DP//AAD//wAA//8AAP//AAD9TiA5/bUBQRD9rAH9rgEhPSAAQQRqIgAgNEcNAAsgPSA9/Qz//wAA//8AAP//AAD//wAA/Q0ICQoLDA0ODwABAgMAAQID/a4BIjkgOf0M//8AAP//AAD//wAA//8AAP0NBAUGBwABAgMAAQIDAAECA/2uAf0bACEAIAMgK2ohAyAFIQYgLSA0Rg0BCwNAIAAgC0GwMWogBkEBdGooAgAiJcEiEyAHIAZBAnRqIhsvAQAgAy8BAGvBIhQgFGwiFEEQdmxqIBRB//8DcSATbEEQdWogJUEQdSIUIBsvAQQgAy8BAmvBIgAgAGwiAEEQdmxqIABB//8DcSAUbEEQdWohACADQQRqIQMgBkECaiIGIB1IDQALCyAJIBBBAnRqIAA2AgAgEEEBaiIQICxHDQALIAcgHUECdGohByAJICxBAnRqIQkgKUEBaiIpIA9HDQALCyAZDQIgLEEATA0CDAELIA8gLGxBAnQiAEUNACALQbApakEAIAD8CwALICxB/P///wdxIQMgICgCCCEUQQAhCSALQbApaiEGA0AgC0HwKGogCUECdGooAgAhEEEAIQACQCAsQQRPBEAgEP0QITkDQCAGIABBAnRqIgcgQiAUIABBAXRq/V0BACA5/Y4B/acB/bUBIAf9AAIA/a4B/QsCACAAQQRqIgAgA0cNAAsgAyIAICxGDQELA0AgBiAAQQJ0aiIHIAcoAgAgGiAUIABBAXRqLwEAIBBqwWxqNgIAIABBAWoiACAsRw0ACwsgBiAsQQJ0aiEGIAlBAWoiCSAPRw0ACwsgDyAsbCETAkACQCAEQQBKBEBBACEAAkACQCAEQQNLBEAgBEH8////B3EhAP0MAAAAAAEAAAACAAAAAwAAACE9QQAhAwNAIAtB8CdqIANBAnRqID39CwQAID39DAQAAAAEAAAABAAAAAQAAAD9rgEhPSADQQRqIgMgAEcNAAsgACAERg0BCwNAIAtB8CdqIABBAnRqIAA2AgAgAEEBaiIAIARHDQALIARBAUYNAQtBASEJA0AgC0GwKWogCUECdGooAgAhFCAJIQACQANAIBQgAEEBayIDQQJ0IhAgC0GwKWoiD2ooAgAiB04NASAPIABBAnQiBmogBzYCACAGIAtB8CdqIgZqIAYgEGooAgA2AgAgAEEBSiADIQANAAtBACEACyAAQQJ0IgAgC0HwJ2pqIAk2AgAgC0GwKWogAGogFDYCACAJQQFqIgkgBEcNAAsgBCATTg0DIARBAmshAyAVIARBAnRqIQ8gBCEQA0AgAyEAIAtBsClqIBBBAnRqKAIAIhsgDygCAEgEQANAAkAgAEECdCIUIAtBsClqaigCACIJIBtMBEAgACEGDAELIBRBBGoiByALQfAnaiIGaiAGIBRqKAIANgIAIAtBsClqIAdqIAk2AgBBfyEGIABBAEogAEEBayEADQELCyAGQQJ0QQRqIgAgC0HwJ2pqIBA2AgAgC0GwKWogAGogGzYCAAsgEEEBaiIQIBNHDQALDAMLIAtBsClqIQYgE0EBTA0CDAELIAQgE04NASAVIARBAnRqIQYLIARBAWohAyAEQQJ0IglBBGsiACALQfAnamohECALQbApaiIHIABqIQ8CQCATIAQiAGtBAXFFDQAgAyEAIAcgCWooAgAiByAGKAIATg0AIA8gBzYCACAQIAQ2AgALIAMgE0YNAANAIAtBsClqIABBAnRqKAIAIgcgBigCACIDSARAIA8gBzYCACAQIAA2AgAgBigCACEDCyADIAtBsClqIABBAWoiCUECdGooAgAiB0oEQCAPIAc2AgAgECAJNgIACyAAQQJqIgAgE0cNAAsLAkAgCygCsCkiA0H+//8/SgRAIAQhDwwBCyADIAMgGGwiAEEQdUGaM2xqIABB//8DcUGaM2xBEHZqIQADQCAEIg8gJkwNASALQbApaiAEQQFrIgRBAnRqKAIAIABKDQALCyAPQQBKBEAgMUECdCIpIAtB8B1qaiEUICAoAgghCUEAIRAgLEEIRyEGA0AgEEECdCIEIAtB8CdqaigCACEAAn8gMUUEQEEAIQcgAAwBCyAGRQRAIABBA3UhByAAQQdxDAELIAAgACAsbSIHwSAibGsLIRYgEMEhICAHwSEZAkAgHUEATA0AIAggFsEgMGxBAXRqISUgC0HwDWogICAwbEECdGohEyALQfAVaiAZIDBsQQJ0aiEbQQAhACAdQQRPBEADQCATIABBAnQiA2ogAyAbav0AAgAgJSAAQQF0av0DAQD9sQH9CwIAIABBBGoiACAORw0ACyAOIgAgHUYNAQsDQCATIABBAnQiA2ogAyAbaigCACAlIABBAXRqLgEAazYCACAAQQFqIgAgHUcNAAsLIAtBsChqIARqIAtB8ChqIAdBAnRqKAIAIAkgFkEBdGouAQBqNgIAIAogIGwhAAJAIDFFDQAgKUUNACALQfAdaiAgIChsaiALQfAiaiAKIBlsQQJ0aiAp/AoAAAsgFCAAQQJ0aiAWNgIAIBBBAWoiECAPRw0ACwsCQCAnIDFMDQAgLyAPwWwiAARAIAtB8BVqIAtB8A1qIAD8CgAACyAPQQJ0IgAEQCALQfAoaiALQbAoaiAA/AoAAAsgD0EQdEEOdSAKbCIARQ0AIAtB8CJqIAtB8B1qIAD8CgAACyAxQQFqIjEgMkcNAAtBACEHICFBAUYNACAPQQBMDQBB/////wchCUEAIRAgHUEASgRAIC7BIQ4gHUEHSSENA0AgC0HQCGogMyALQfAdaiAKIBDBbEECdGogHRAnQQAhAP0MAAAAAAAAAAAAAAAAAAAAACE9QQAhBgJAIA1FBEADQCAAQQN0IgYgC0HQCGpqIgT9AAQAIAYgHmoiA/0AAgD9sQEiPyAE/QAEECAD/QACEP2xASJA/Q0AAQIDCAkKCxAREhMYGRobQRD9qwFBEP2sASI5IDn9tQEiOkEQ/a0BIAtBsA1qIAZqIgP9AAQAIj4gA/0ABBAiPP0NAAECAwgJCgsQERITGBkaG0EQ/asBQRD9rAEiOf21ASA9/a4BIDr9DP//AAD//wAA//8AAP//AAD9TiA5/bUBQRD9rAH9rgEgPyBA/Q0EBQYHDA0ODxQVFhccHR4fQRD9qwFBEP2sASI5IDn9tQEiOkEQ/a0BID4gPP0NBAUGBwwNDg8UFRYXHB0eH0EQ/asBQRD9rAEiOf21Af2uASA6/Qz//wAA//8AAP//AAD//wAA/U4gOf21AUEQ/awB/a4BIT0gAEEEaiIAIDRHDQALID0gPf0M//8AAP//AAD//wAA//8AAP0NCAkKCwwNDg8AAQIDAAECA/2uASI5IDn9DP//AAD//wAA//8AAP//AAD9DQQFBgcAAQIDAAECAwABAgP9rgH9GwAhBiAFIQAgLSA0Rg0BCwNAIAYgAEECdCIUIAtB0AhqIghqKAIAIBQgHmooAgBrwSIDIANsIgRBEHYgC0GwDWoiKiAUai4BACIDbGogBEH//wNxIANsQRB1aiAIIBRBBHIiBmooAgAgBiAeaigCAGvBIgMgA2wiBEEQdiAGICpqLgEAIgNsaiAEQf//A3EgA2xBEHVqIQYgAEECaiIAIB1IDQALC0H/////ByALQbApaiAQQQJ0aigCACAGQRB1IA5sIAZB//8DcSAObEEQdWpqIgAgAEEASBsiACAJIAAgCUgiABshCSAQIAcgABshByAQQQFqIhAgD0cNAAsMAQsDQCALQdAIaiAzIAtB8B1qIAogEMFsQQJ0aiAdECdB/////wcgC0GwKWogEEECdGooAgAiACAAQQBIGyIAIAkgACAJSCIAGyEJIBAgByAAGyEHIBBBAWoiECAPRw0ACwsgHEEcaiEDIDJBAnQiAARAIAMgC0HwHWogMsEgB8FsQQJ0aiAA/AoAAAsgC0HQCGoiACAzIAMgHRAnIBxBsAFqIg0gACAMKAKEdxAfIBxBkAFqIQUCQCAkBEACQCAMKAKEdyIJQQBMDQAgHCgCRCEHQQAhAAJAIAlBCEkNACALQfAMaiAea0EQSQ0AIAlB/P///wdxIQAgB/0RITpBACEDA0AgA0ECdCIEIAtB8AxqaiALQdAIaiAEav0ABAAgBCAeav0AAgAiOf2xASA6/bUBQQL9rAEgOf2uAf0LBAAgA0EEaiIDIABHDQALIAAgCUYNAQsgAEEBciEDIAlBAXEEQCAAQQJ0IgAgC0HwDGpqIAtB0AhqIABqKAIAIAAgHmooAgAiAGsgB2xBAnUgAGo2AgAgAyEACyADIAlGDQADQCAAQQJ0IgYgC0HwDGoiBGogC0HQCGoiCCAGaigCACAGIB5qKAIAIgNrIAdsQQJ1IANqNgIAIAQgBkEEaiIDaiADIAhqKAIAIAMgHmooAgAiA2sgB2xBAnUgA2o2AgAgAEECaiIAIAlHDQALCyAFIAtB8AxqIAkQHwwBCyAMKAKEd0EBdCIARQ0AIAUgDSAA/AoAAAsgDCgC1HYhBEEAIQMgDCgChHciEEEBdCIORSIJRQRAIAtB8BVqQQAgDvwLAAsgC0EQaiAFIAtB8BVqIAtBsClqIgAgBCAQaiIFQQF0Ig8gEBAiQQAhBiAAIA5qIhtBAnEiBwRAIBsuAQAiACAAbCEGQQEhAwsgBEEBayETAn8DQEEAIAMgE04NARogA0EBdCEAIANBAmohAyAGIAAgG2ooAgAiBEEQdSIAIABsaiAEwSIAIABsaiIGQQBODQALIAZBAnYhBkECCyEIIAMgE0gEQANAIAYgGyADQQF0aigCACIEwSIAIABsIARBEHUiACAAbGogCHZqIgBBAnYgACAAQQBIIgAbIQYgCEECaiAIIAAbIQggA0ECaiIDIBNIDQALCyADIBNGBEAgGyATQQF0ai4BACIAIABsIAh2IAZqIQYLIBwgBiAGQQJ2IAZBgICAgARJIgAbNgKABUEAIQMgHEEAIAggCEECaiAAG2s2ApAFQQAhBiAbIAVBAXRqIhRBAnEiBQRAIBQuAQAiACAAbCEGQQEhAwsCfwNAQQAgAyATTg0BGiADQQF0IQAgA0ECaiEDIAYgACAUaigCACIEQRB1IgAgAGxqIATBIgAgAGxqIgZBAE4NAAsgBkECdiEGQQILIQggAyATSARAA0AgBiAUIANBAXRqKAIAIgTBIgAgAGwgBEEQdSIAIABsaiAIdmoiAEECdiAAIABBAEgiABshBiAIQQJqIAggABshCCADQQJqIgMgE0gNAAsLIAMgE0YEQCAUIBNBAXRqLgEAIgAgAGwgCHYgBmohBgsgHCAGIAZBAnYgBkGAgICABEkiABs2AoQFQQAhAyAcQQAgCCAIQQJqIAAbazYClAUgCUUEQCALQfAVakEAIA78CwALIAtBEGogD0EBdGogDSALQfAVaiALQbApaiAPIBAQIkEAIQYgBwRAIBsuAQAiACAAbCEGQQEhAwsCfwNAQQAgAyATTg0BGiADQQF0IQAgA0ECaiEDIAYgACAbaigCACIEQRB1IgAgAGxqIATBIgAgAGxqIgZBAE4NAAsgBkECdiEGQQILIQggAyATSARAA0AgBiAbIANBAXRqKAIAIgTBIgAgAGwgBEEQdSIAIABsaiAIdmoiAEECdiAAIABBAEgiABshBiAIQQJqIAggABshCCADQQJqIgMgE0gNAAsLIAMgE0YEQCAbIBNBAXRqLgEAIgAgAGwgCHYgBmohBgsgHCAGIAZBAnYgBkGAgICABEkiABs2AogFQQAhAyAcQQAgCCAIQQJqIAAbazYCmAVBACEGIAUEQCAULgEAIgAgAGwhBkEBIQMLAn8DQEEAIAMgE04NARogA0EBdCEAIANBAmohAyAGIAAgFGooAgAiBEEQdSIAIABsaiAEwSIAIABsaiIGQQBODQALIAZBAnYhBkECCyEIIAMgE0gEQANAIAYgFCADQQF0aigCACIEwSIAIABsIARBEHUiACAAbGogCHZqIgBBAnYgACAAQQBIIgAbIQYgCEECaiAIIAAbIQggA0ECaiIDIBNIDQALCyADIBNGBEAgFCATQQF0ai4BACIAIABsIAh2IAZqIQYLIBwgBiAGQQJ2IAZBgICAgARJIgAbNgKMBSAcQQAgCCAIQQJqIAAbazYCnAUgHP0MDAAAAAwAAAAMAAAADAAAAP0MCAAAAAgAAAAIAAAACAAAACAc/QACgAUiQf0MAAAQAAAAEAAAABAAAAAQAP06Ij/9Uv0MBAAAAAQAAAAEAAAABAAAAP0MAAAAAAAAAAAAAAAAAAAAACBB/QwAAAABAAAAAQAAAAEAAAAB/ToiOSBB/QwAAAAQAAAAEAAAABAAAAAQ/Tr9USJA/VIgQf0MAAABAAAAAQAAAAEAAAABAP06IkQgOf1RIj79UiI7/QwDAAAAAwAAAAMAAAADAAAA/VAgO/0MAgAAAAIAAAACAAAAAgAAAP1Q/QwMAAAADAAAAAwAAAAMAAAA/QwIAAAACAAAAAgAAAAIAAAAIEH9DBAAAAAQAAAAEAAAABAAAAD9OiI8/VL9DAQAAAAEAAAABAAAAAQAAAD9DAAAAAAAAAAAAAAAAAAAAAAgQf0MAAEAAAABAAAAAQAAAAEAAP06IjkgQf0MABAAAAAQAAAAEAAAABAAAP06Ijr9USJD/VIgQf0MAAAAAAAAAAAAAAAAAAAAAP03Ij0gOf1RIkL9UiI5IEEgQf0NAAEEBQgJDA0AAQABAAEAASJGIEZBBP2NASA8IEH9DQABBAUICQwNAAEAAQABAAH9UiBGQQj9jQEgRkEM/YwBIEMgQf0NAAEEBQgJDA0AAQABAAEAAf1SIEIgQf0NAAEEBQgJDA0AAQABAAEAAf1SIjz9DAgACAAIAAgACAAIAAgACAD9Tv0MAAAAAAAAAAAAAAAAAAAAAP0tIEH9DQABAAECAwABBAUAAQYHAAH9DAEAAAABAAAAAQAAAAEAAAD9Tv1Q/QwQAAAAEAAAABAAAAAQAAAAIDn9DAMAAAADAAAAAwAAAAMAAAD9DAIAAAACAAAAAgAAAAIAAAAgQyA6IET9Uf1QIEL9UCJCIDz9DA4ADgAOAA4ADgAOAA4ADgD9Tv0MAAAAAAAAAAAAAAAAAAAAAP0tIEH9DQABAAECAwABBAUAAQYHAAH9TkEf/asBQR/9rAH9Uv1QID39UiBCIDz9DAwADAAMAAwADAAMAAwADAD9Tv0MAAAAAAAAAAAAAAAAAAAAAP0u/acB/U79Uv0MEAAAABAAAAAQAAAAEAAAAP2uASBB/QwAAAEAAAABAAAAAQAAAAEA/UAgQUEQ/a0BIEH9DQABBAUICQwNAAEAAQABAAEiOSBBQRT9rQEgQf0NAAEEBQgJDA0AAQABAAEAASA/IEH9DQABBAUICQwNAAEAAQABAAH9UiBBQRj9rQEgQf0NAAEEBQgJDA0AAQABAAEAASA5QQz9jAEgQCBB/Q0AAQQFCAkMDQABAAEAAQAB/VIgPiBB/Q0AAQQFCAkMDQABAAEAAQAB/VIiQP0MDAAMAAwADAAMAAwADAAMAP1O/QwAAAAAAAAAAAAAAAAAAAAA/S39pwEiPv1OIjogQP0MAgACAAIAAgACAAIAAgACAP1O/QwAAAAAAAAAAAAAAAAAAAAA/S39pwEiOf1PIjxBH/2rAUEf/awB/VIgOiA5/U4iOkEf/asBQR/9rAH9UiA7IED9DAgACAAIAAgACAAIAAgACAD9Tv0MAAAAAAAAAAAAAAAAAAAAAP0tIEH9DQABAAECAwABBAUAAQYHAAH9DAEAAAABAAAAAQAAAAEAAAD9Tv1QIEQgPv1QIjlBH/2rAUEf/awB/VIiQP0MDAAAAAwAAAAMAAAADAAAAP0MCAAAAAgAAAAIAAAACAAAACBF/QwAEAAAABAAAAAQAAAAEAAA/TsiPv1S/QwAAAAAAAAAAAAAAAAAAAAAID0gOf1N/VAgQv1QIDr9UCA8/VAiPCBF/QwAAAEAAAABAAAAAQAAAAEA/T39TiI/QR/9qwFBH/2sAf1SIjpBgIAEIEj9GwBuIgb9EUGAgAQgSP0bAW4iBP0cAUGAgAQgSP0bAm4iA/0cAkGAgAQgSP0bA24iAP0cAyBB/Q0AAQQFCAkMDQABAAEAAQABIjkgOUEE/Y0BID4gQf0NAAEEBQgJDA0AAQABAAEAAf1S/QwAAAAAAAAAAAAAAAAAAAAAID8gQf0NAAEEBQgJDA0AAQABAAEAAUEP/YsBQQ/9jAH9UiI5/QwIAAgACAAIAAgACAAIAAgA/U79DAAAAAAAAAAAAAAAAAAAAAD9LSBB/Q0AAQABAgMAAQQFAAEGBwAB/QwBAAAAAQAAAAEAAAABAAAA/U79UP0MEAAAABAAAAAQAAAAEAAAACA6/QwDAAAAAwAAAAMAAAADAAAA/QwCAAAAAgAAAAIAAAACAAAAID8gOf0MDgAOAA4ADgAOAA4ADgAOAP1O/QwAAAAAAAAAAAAAAAAAAAAA/S0gQf0NAAEAAQIDAAEEBQABBgcAAf1OQR/9qwFBH/2sAf1S/VAgPCBF/QwAAAEAAAABAAAAAQAAAAEA/Tv9TkEf/asBQR/9rAH9UiA/IDn9DAwADAAMAAwADAAMAAwADAD9Tv0MAAAAAAAAAAAAAAAAAAAAAP0u/acB/U5BH/2rAUEf/awB/VL9DA8AAAAPAAAADwAAAA8AAAD9rgEiOUEB/asB/a4BIBz9AAKQBf2uAf0Mv////7////+/////v/////2uAf0LApAFIBwgBiA5/RsAdP0RIAQgOf0bAXT9HAEgAyA5/RsCdP0cAiAAIDn9GwN0/RwDIjogOv3cAUEg/c0BIEH9GwAgQP0M//////////////////////2uASI5/RsAdP0RIEH9GwEgOf0bAXT9HAEgQf0bAiA5/RsCdP0cAiBB/RsDIDn9GwN0/RwDIjn9xwH91QFBIP3NASA6IDr93QFBIP3NASA5/cgB/dUBQSD9zQH9DQABAgMICQoLEBESExgZGhv9CwKABSAMKAKEd0ECdCIABEAgHiALQdAIaiAA/AoAAAsgC0HQMWokACASKALIH0UEQCASIBL9AALgHyI6QRD9rAFBAAJ/IBIoAsgjQYAMa0EDdUEBakEBdSIDQQBIBEBBACADQcF+SQ0BGkEAIANrIgNBA3ZB/P///wFxIgBBkBZqKAIAIABBsBZqLgEAIANBH3FsawwBC0H//wEgA0G/AUsNABogA0EDdkH8////AXEiAEGwFmouAQAgA0EfcWwgAEHQFmooAgBqC0EQdGtBEHX9ESI5/bUBIDr9rgEgOv0M//8AAP//AAD//wAA//8AAP1OIDn9tQFBEP2sAf2uAf0LAuAfCwJ/QQBBgMYAIBIoArwjayIAQf//A3FB+6gBbEEQdiAAQRB1QfuoAWxqIgRBAEgNABpB/////wcgBEH/HksNABogBEH/AHEhBkEBIARBB3YiAHQhAyAEQf8PTQR/IAZBgAEgBmtsQdJ+bEEQdSAGaiAAdEEHdQUgBkGAASAGa2xB0n5sQRB1IAZqIANBB3ZsCyADagsgDCgC1HZtIgDBIgUgEigC4CMiA0EQdWwgAyAAQQ91QQFqQQF1IgZsaiADQf//A3EgBWxBEHVqIQNBACEgAkACfyASKALwIyIAQQBKBEBBACAAQR9LDQEaIANBAXEgA0EBdWogAEEBRg0BGiADIABBAWt1QQFqQQF1DAELIAMgAEUNABpB/////wcgA0EAIABrIgB0IANB/////wcgAHZKGwsiAyASKALgHyIErCJOIE5+QiCIp2oiAEH/////ByAAIABB/////wdPGyADQQBIGyIHQf7/AUwEQCAEwSIAIARBEHVsIANBEHRqIAAgBEH//wNxbEEQdWogBEEPdUEBakEBdSAEbGoiA0EATA0BAn8gAwJ/AkAgA0GAgARPBEAgA0EQdiEAAn8gA0GAgIAITwRAIANBgICAgAFPBEAgAEEMdiEWQQAMAgsgAEEIdiEWQQQMAQsgACAAQQR2IANBgIDAAEkiABshFkEMQQggABsLIQAgFkEMcUUNASAWQQhxRSAAcgwCCwJ/IANBgAJPBEAgA0GAIE8EQCADwUEMdSEWQRAMAgsgA0GA/gNxQQh2IRZBFAwBCyADIANB8P8DcUEEdiADQRBJIgAbIRZBHEEYIAAbCyIAIBZBDHEEfyAWQQhxRQVBAkEDIBZBAnEbC3IiFiAAQRhJDQEaIAMgFkEYa3QMAgtBAkEDIBZBAnEbIAByCyIWQQhqdwshA0GAgAJBhukCIBZBAXEbIBZBAXZ2IgAgA0H/AHFsQdUBbEEQdiAAakEIdCEgDAELQf//AUGAgAJBhukCAn8gB0GAgARPBEAgB0EQdiEAAn8gB0GAgIAITwRAIAdBgICAgAFPBEAgAEEMdiEEQQAMAgsgAEEIdiEEQQQMAQsgACAAQQR2IAdBgIDAAEkiABshBEEMQQggABsLIgAgBEEIcUVyIARBDHENARpBAkEDIARBAnEbIAByDAELAn8gB8FBDHUiAEEMcQRAIABBCHFFDAELQQJBAyAHQYDAAHEbC0EQcgsiA0EBcRsgA0EBdnYiACAHIANBCGp3Qf8AcWxB1QFsQRB2IABqIgAgAEH//wFPG0EQdCEgCyASKALkIyIAQRB1IAVsIAAgBmxqIABB//8DcSAFbEEQdWohAEEAIQQCQCASKAL0IyIDQQBMBEAgA0UEQCAAIQQMAgtB/////wcgAEEAIANrIgN0IABB/////wcgA3ZKGyEEDAELIANBH0sNACADQQFHBEAgACADQQFrdUEBakEBdSEEDAELIABBAXEgAEEBdWohBAtBACEWAkAgBCASKALkHyIDrCJOIE5+QiCIp2oiAEH/////ByAAIABB/////wdPGyAEQQBIGyIHQf//AU4EQEH//wFBgIACQYbpAgJ/IAdBgIAETwRAIAdBEHYhAAJ/IAdBgICACE8EQCAHQYCAgIABTwRAIABBDHYhBEEADAILIABBCHYhBEEEDAELIAAgAEEEdiAHQYCAwABJIgAbIQRBDEEIIAAbCyIAIARBCHFFciAEQQxxDQEaQQJBAyAEQQJxGyAAcgwBCwJ/IAfBQQx1IgBBDHEEQCAAQQhxRQwBC0ECQQMgB0GAwABxGwtBEHILIgNBAXEbIANBAXZ2IgAgByADQQhqd0H/AHFsQdUBbEEQdiAAaiIAIABB//8BTxtBEHQhFgwBCyADwSIAIANBEHVsIARBEHRqIAAgA0H//wNxbEEQdWogA0EPdUEBakEBdSADbGoiA0EATA0AAn8CQAJAIANBgIAETwRAIANBEHYhAAJ/IANBgICACE8EQCADQYCAgIABTwRAIABBDHYhFkEADAILIABBCHYhFkEEDAELIAAgAEEEdiADQYCAwABJIgAbIRZBDEEIIAAbCyEAIBZBDHEEQCAWQQhxRSAAciEWDAILQQJBAyAWQQJxGyAAciEWDAELAn8gA0GAAk8EQCADQYAgTwRAIAPBQQx1IRZBEAwCCyADQYD+A3FBCHYhFkEUDAELIAMgA0Hw/wNxQQR2IANBEEkiABshFkEcQRggABsLIgAgFkEMcQR/IBZBCHFFBUECQQMgFkECcRsLciEWIABBF0sNAQsgAyAWQQhqdwwBCyADIBZBGGt0CyEDQYCAAkGG6QIgFkEBcRsgFkEBdnYiACADQf8AcWxB1QFsQRB2IABqQQh0IRYLIBIgFjYC5B8gEigC6CMiAEEQdSAFbCAAIAZsaiAAQf//A3EgBWxBEHVqIQBBACEEAkAgEigC+CMiA0EATARAIANFBEAgACEEDAILQf////8HIABBACADayIDdCAAQf////8HIAN2ShshBAwBCyADQR9LDQAgA0EBRwRAIAAgA0EBa3VBAWpBAXUhBAwBCyAAQQFxIABBAXVqIQQLQQAhEAJAIAQgEigC6B8iA6wiTiBOfkIgiKdqIgBB/////wcgACAAQf////8HTxsgBEEASBsiB0H//wFOBEBB//8BQYCAAkGG6QICfyAHQYCABE8EQCAHQRB2IQACfyAHQYCAgAhPBEAgB0GAgICAAU8EQCAAQQx2IQRBAAwCCyAAQQh2IQRBBAwBCyAAIABBBHYgB0GAgMAASSIAGyEEQQxBCCAAGwsiACAEQQhxRXIgBEEMcQ0BGkECQQMgBEECcRsgAHIMAQsCfyAHwUEMdSIAQQxxBEAgAEEIcUUMAQtBAkEDIAdBgMAAcRsLQRByCyIDQQFxGyADQQF2diIAIAcgA0EIandB/wBxbEHVAWxBEHYgAGoiACAAQf//AU8bQRB0IRAMAQsgA8EiACADQRB1bCAEQRB0aiAAIANB//8DcWxBEHVqIANBD3VBAWpBAXUgA2xqIgNBAEwNAAJ/AkACQCADQYCABE8EQCADQRB2IQACfyADQYCAgAhPBEAgA0GAgICAAU8EQCAAQQx2IRBBAAwCCyAAQQh2IRBBBAwBCyAAIABBBHYgA0GAgMAASSIAGyEQQQxBCCAAGwshACAQQQxxBEAgEEEIcUUgAHIhEAwCC0ECQQMgEEECcRsgAHIhEAwBCwJ/IANBgAJPBEAgA0GAIE8EQCADwUEMdSEQQRAMAgsgA0GA/gNxQQh2IRBBFAwBCyADIANB8P8DcUEEdiADQRBJIgAbIRBBHEEYIAAbCyEAIBBBDHEEfyAQQQhxRQVBAkEDIBBBAnEbCyAAciEQIABBF0sNAQsgAyAQQQhqdwwBCyADIBBBGGt0CyEDQYCAAkGG6QIgEEEBcRsgEEEBdnYiACADQf8AcWxB1QFsQRB2IABqQQh0IRALIBIgEDYC6B8gEigC7CMiAEEQdSAFbCAAIAZsaiAAQf//A3EgBWxBEHVqIQBBACEHAkAgEigC/CMiA0EATARAIANFBEAgACEHDAILQf////8HIABBACADayIDdCAAQf////8HIAN2ShshBwwBCyADQR9LDQAgA0EBRwRAIAAgA0EBa3VBAWpBAXUhBwwBCyAAQQFxIABBAXVqIQcLQQAhBAJAIAcgEigC7B8iA6wiTiBOfkIgiKdqIgBB/////wcgACAAQf////8HTxsgB0EASBsiBkH//wFOBEBB//8BQYCAAkGG6QICfyAGQYCABE8EQCAGQRB2IQACfyAGQYCAgAhPBEAgBkGAgICAAU8EQCAAQQx2IQdBAAwCCyAAQQh2IQdBBAwBCyAAIABBBHYgBkGAgMAASSIAGyEHQQxBCCAAGwsiACAHQQhxRXIgB0EMcQ0BGkECQQMgB0ECcRsgAHIMAQsCfyAGwUEMdSIAQQxxBEAgAEEIcUUMAQtBAkEDIAZBgMAAcRsLQRByCyIDQQFxGyADQQF2diIAIAYgA0EIandB/wBxbEHVAWxBEHYgAGoiACAAQf//AU8bQRB0IQQMAQsgA8EiACADQRB1bCAHQRB0aiAAIANB//8DcWxBEHVqIANBD3VBAWpBAXUgA2xqIgNBAEwNAAJ/AkACQCADQYCABE8EQCADQRB2IQACfyADQYCAgAhPBEAgA0GAgICAAU8EQCAAQQx2IQRBAAwCCyAAQQh2IQRBBAwBCyAAIABBBHYgA0GAgMAASSIAGyEEQQxBCCAAGwshACAEQQxxBEAgBEEIcUUgAHIhBAwCC0ECQQMgBEECcRsgAHIhBAwBCwJ/IANBgAJPBEAgA0GAIE8EQCADwUEMdSEEQRAMAgsgA0GA/gNxQQh2IQRBFAwBCyADIANB8P8DcUEEdiADQRBJIgAbIQRBHEEYIAAbCyEAIARBDHEEfyAEQQhxRQVBAkEDIARBAnEbCyAAciEEIABBF0sNAQsgAyAEQQhqdwwBCyADIARBGGt0CyEDQYCAAkGG6QIgBEEBcRsgBEEBdnYiACADQf8AcWxB1QFsQRB2IABqQQh0IQQLIBIgBDYC7B8gIBAZQRB0QYCAgMQAa0EQdUH0EmxBEHUiACAAIAwoAtSYASIGSGohAAJ/IAwoAux+Ig9FBEBBPyAAQQAgAEEAShsiACAAQT9OGyIDIAZBBGsiACAAIANIGyIFDAELQShBfCAAIAZrIgAgAEF8TBsiACAAQShOGyIAQQRqIQUgACAGagshByASIAU2AqgfIAwgBzYC1JgBIBIgB8EiAEHRKGxBEHUgAEEbbGoiAEGAb04Ef0H/DSAAIABB/w1OGyIAQf8AcSEJQQEgAEGAEWoiA0EHdiIAdCEGIANB/w9NBH8gCUGAASAJa2xB0n5sQRB1IAlqIAB0QQd1BSAJQYABIAlrbEHSfmxBEHUgCWogBkEHdmwLIAZqBUEACzYC4B8gEkEoQXwgFhAZQRB0QYCAgMQAa0EQdUH0EmxBEHUiACAAIAdIaiAHayIAIABBfEwbIgAgAEEoThsiAEEEajYCrB8gEiAAIAdqIgfBIgBB0ShsQRB1IABBG2xqIgBBgG9OBH9B/w0gACAAQf8NThsiAEH/AHEhCUEBIABBgBFqIgNBB3YiAHQhBiADQf8PTQR/IAlBgAEgCWtsQdJ+bEEQdSAJaiAAdEEHdQUgCUGAASAJa2xB0n5sQRB1IAlqIAZBB3ZsCyAGagVBAAs2AuQfIBJBKEF8IBAQGUEQdEGAgIDEAGtBEHVB9BJsQRB1IgAgACAHSGogB2siACAAQXxMGyIAIABBKE4bIgBBBGo2ArAfIBIgACAHaiIHwSIAQdEobEEQdSAAQRtsaiIAQYBvTgR/Qf8NIAAgAEH/DU4bIgBB/wBxIQlBASAAQYARaiIDQQd2IgB0IQYgA0H/D00EfyAJQYABIAlrbEHSfmxBEHUgCWogAHRBB3UFIAlBgAEgCWtsQdJ+bEEQdSAJaiAGQQd2bAsgBmoFQQALNgLoHyAMQShBfCAEEBlBEHRBgICAxABrQRB1QfQSbEEQdSIAIAAgB0hqIAdrIgAgAEF8TBsiACAAQShOGyIAIAdqIgg2AtSYASASIABBBGo2ArQfIBIgCMEiAEHRKGxBEHUgAEEbbGoiAEGAb04Ef0H/DSAAIABB/w1OGyIAQf8AcSEGQQEgAEGAEWoiA0EHdiIAdCEEIANB/w9NBH8gBkGAASAGa2xB0n5sQRB1IAZqIAB0QQd1BSAGQYABIAZrbEHSfmxBEHUgBmogBEEHdmwLIARqBUEACzYC7B8CQCASKALIHyIABEAgEigCxB8hBwwBCyASIBIoAsgjIBIoAtwjQQh1akGBAUgiBzYCxB8LIBJB4B9qIQ0gEiAAQQJ0IAdBAXRqQcrdAWouAQAiACAAQQF1aiAMKAL4diIHwUFObGogDCgClLMBIgTBQc6ZA2xBEHVqIBIuAbQjIgMgEi4BsCMiACAEQRB0QQ91amprIABBzvkDbEEQdWogA0Hn/ANsQRB1akHNCWo2AqwjAkACQAJAIAwoApiPASIARQ0AIARBgQFIDQAgEiAMKALsdkEBSjYC3B8MAQsgEkEANgLcHyAADQBBgAghEAwBCyASIBJBqB9qIgn9AAIA/QsEgDMgEiAN/QACAP0LBJA1QQAhByAMKALIdkEIa0EedyIAQQRNBEAgAEECdEGgpwFqKAIAIQcLIAwoArB2IQYgEigCvB8hAwJAAkAgDCgC9HZBAEwNACAMKALkdiAHTA0AIA9FBEAgDEHkwgBqIAxBqBBqQbwy/AoAACAMIAg2Aqh2IBJBPyAMKAKcjwEgBWoiAEEAIABBAEobIgAgAEE/Ths2AqgfCyANIAkgDEGo9gBqIA8QPwJAIAwoAvh2QQFMBEAgDCgCpHdBAEwNAQsgDCASQeAeaiAMQeTCAGogEkGgF2ogDEHslAFqIBIoAqQfIBJB8B9qIBJBsCBqIBJB3CFqIDcgNiA1IA0gEigCrCMgEigC2CAQPgwCCyAMIBJB4B5qIAxB5MIAaiASQaAXaiAMQeyUAWogEigCpB8gEkHwH2ogEkGwIGogEkHcIWogNyA2IDUgDSASKAKsIyASKALYIBA9DAELIAwoAtB2IgAEQCAMQeyUAWpBACAA/AsACyASQQA2ArwfCyAMKALsfkUEQCAMQQA2AvB+IAxBADYCpAggDP0MAAQAAAAAAAAAAAAA//8AAP0LApQICyAMIBJB4B5qIAxBlAhqIgUgDEHslAFqEDwCfwJAAkACQAJAAkAgDCgCpAhFBEAgDEGoCGohFiAMQZgIaigCACEQIAwoAuh2IAwoAux+QRB0QYCABGpBEHVBFGxMDQEgDEGgCGooAgAiAEGowwFsIQggAEGgnAFsIgAgDCgCnAhqIgcgAEkEQCAQIQQDQCAWIARBAWsiBGoiACAALQAAQQFqIgA6AAAgAEH/AXEgAEcNAAsLIAhBgICACEkNAyAIQRB2IQgMBAtBACAMKALodkEASg0FGiAMQagIaiEWIAxBmAhqKAIAIRAgDEGgCGooAgAhBwwBCyAMKAKcCCEIAn8gDEGgCGooAgAiB0GgnAFsIgRBgICACE8EQCAEQRB2DAELAkAgBEGAgARPBEAgBEEIdiEEDAELIAUoAgAgEEwEQCAMQX82AqQIDAMLIBAgFmogCEEYdjoAACAIQQh0IQggEEEBaiEQCyAFKAIAIBBMBEAgDEF/NgKkCCAMQaAIaigCACEHIAxBmAhqKAIAIRAMAgsgECAWaiAIQRh2OgAAIAhBCHQhCCAQQQFqIRAgBAshByAMIAg2ApwIIAxBoAhqIAc2AgAgDEGYCGogEDYCAAsgECAHIBJBrDVqECMaQQAgEigCrDUiAEGACEoNAxogBRA6IAAEQCASQYAkaiAWIAD8CgAACyAAwQwDCwJAIAhBgIAETwRAIAhBCHYhCAwBCyAFKAIAIBBMBEAgDEF/NgKkCAwDCyAQIBZqIAdBGHY6AAAgB0EIdCEHIBBBAWohEAsgBSgCACAQTARAIAxBfzYCpAgMAgsgECAWaiAHQRh2OgAAIAdBCHQhByAQQQFqIRALIAwgBzYCnAggDEGgCGogCDYCACAMQZgIaiAQNgIAC0EACyEQIAkgEv0ABIAz/QsCACANIBL9AASQNf0LAgAgEiADNgK8HyAMIAY2ArB2IAwoAvh2IQcLAkACQAJAIAdBAk4EQCASKAKsIyEHDAELIBIoAqwjIQcgDCgCpHdBAEwNAQsgDCASQeAeaiAMQagQaiASQaAXaiAMQYyRAWogEigCpB8gEkHwH2ogEkGwIGogEkHcIWogNyA2IDUgDSAHIBIoAtggED4MAQsgDCASQeAeaiAMQagQaiASQaAXaiAMQYyRAWogEigCpB8gEkHwH2ogEkGwIGogEkHcIWogNyA2IDUgDSAHIBIoAtggED0LAkAgDCgClLMBQRlMBEAgDEEANgLgkAEgDCAMKALUkAEiA0EBaiIANgLUkAEgA0EFSA0BIAxBATYC3JABIABBGkkNASAMQQA2AtyQASAMQQU2AtSQAQwBCyAMQoCAgIAQNwLckAEgDEEANgLUkAELIAwoAux+RQRAIAxBADYC8H4gDEEANgIQIAz9DAAEAAAAAAAAAAAAAP//AAD9CwIACyAMIBJB4B5qIAwgDEGMkQFqEDwgDCgC0HYiAyAMKALIdkEFbGpBAXQiAARAIDggOCADQQF0aiAA/AoAAAsgDCASKALIHzYCrHYgEigC2B8hACAMQQA2Apx3IAwgADYCtHYCQAJAAkACQCAMKAIQIgNFBEAgDCAMKALsfkEBaiIANgLsfiAMKALodiAAQRRsSg0BDAMLIAxBADYC7H4gDCgC6HZBAEwNAiACQQA7AQAgDEEEaiEWIAxBDGohEAwBCyACQQA7AQAgDEEUaiEBIAxBDGoiECgCACIAQajDAWwhGiAMQQRqIhYoAgAhBSAAQaCcAWwiACAMKAIIaiIgIABJBEAgBSEEA0AgASAEQQFrIgRqIgAgAC0AAEEBaiIAOgAAIABB/wFxIABHDQALCwJAIBpBgICACE8EQCAaQRB2IRoMAQsCQCAaQYCABE8EQCAaQQh2IRoMAQsgDCgCACAFTARAIAxBfzYCEAwDCyABIAVqICBBGHY6AAAgIEEIdCEgIAVBAWohBQsgDCgCACAFTARAIAxBfzYCEAwCCyABIAVqICBBGHY6AAAgIEEIdCEgIAVBAWohBQsgDCAgNgIIIAwgGjYCDCAMIAU2AgQLIBYoAgAgECgCACASQYAzahAjGiASKAKAMyEHDAELIAxBgP8AaiIOIAwoApCPASIPQYgIbGpBhAhqKAIAIgVBAkYhCCAOIA9Bf3NBAXEiBkGICGxqKAKECCEJIAxBFGohDQJAIAMNACAMKAIEIQMgDCgCDCIEQQNBAkEAIAlBAUYbIAgbQQF0IgBB9NYBai8BACAAQfLWAWovAQAiAGtsISAgACAEbCIAIAwoAghqIgcgAEkEQCADIQQDQCANIARBAWsiBGoiACAALQAAQQFqIgA6AAAgAEH/AXEgAEcNAAsLAkAgIEGAgIAITwRAICBBEHYhIAwBCwJAICBBgIAETwRAICBBCHYhIAwBCyAMKAIAIANMBEAgDEF/NgIQDAMLIAMgDWogB0EYdjoAACAHQQh0IQcgA0EBaiEDCyAMKAIAIANMBEAgDEF/NgIQDAILIAMgDWogB0EYdjoAACAHQQh0IQcgA0EBaiEDCyAMIAc2AgggDCAgNgIMIAwgAzYCBAsgDCgCBCAMKAIMIBJBgDNqECMaAkAgEigCgDMiByACLgEATARAIAwQOiAHBEAgASANIAf8CgAACwJAIAVBAkcgCUEBR3ENACACLgEAIA4gDyAGIAgbQYgIbGoiAygCgAgiACAHakgNACAABEAgASAHaiADIAD8CgAACyADKAKACCAHaiEHCyACIAc7AQAgEARAIA4gDCgCkI8BQYgIbGogEkGAJGogEPwKAAALIA4gDCgCkI8BIgFBiAhsaiIAQYAIaiAQNgIAIABBhAhqIBIoAtwfNgIAIAwgAUF/c0EBcTYCkI8BDAELQQAhByACQQA7AQALIAxBADYC7H4LIAwoAvB+IQAgDCAHNgLwfiAMQeQAQRQgDCgCkLMBIAcgAGtBwD5sIAwoAuR2bWoiACAAQRRMG0EUayAAQfgAShs2ApCzASAMKAIQGiAMKAKUswFBtAFOBEAgDEH/////ByAMKAKAkQEiAEEUaiAAQWtMGzYCgJEBCyASQbA1aiQAC7sCAQd/IwBB0OYAayIDJAACQCABIAAoAsh2IgRGBEAgACgCwHYgACgCvHZGDQELIARFBEAgAEGsjwFqIAAoArx2IAFB6AdsECohAgwBCyAEQQVsIAAoAtB2QQF0aiEFAkAgAcFB6AdsIgIgACgCvHYiBkgEQCADQQhqIgcgBMFB6AdsIAYQKiEEIAcgA0GwAWogAEGMogFqIAUQJSEGIAAuAch2IQcgAEGsjwFqIAAoArx2IgggAhAqIAQgBmpqIQIgBSAIbCAHQegHbG0hBSAAKAK8diEGDAELIAVBAXQiAgRAIANBsAFqIABBjKIBaiAC/AoAAAtBACECCyABQegHbCAGRg0AIABBrI8BaiAAQYyiAWogA0GwAWogBRAlIAJqIQILIAAgACgCvHY2AsB2IANB0OYAaiQAIAILfQEDfwJAAkAgACIBQQNxRQ0AIAEtAABFBEBBAA8LA0AgAUEBaiIBQQNxRQ0BIAEtAAANAAsMAQsDQCABIgJBBGohAUGAgoQIIAIoAgAiA2sgA3JBgIGChHhxQYCBgoR4Rg0ACwNAIAIiAUEBaiECIAEtAAANAAsLIAEgAGsLNABBrQlBBEHwDkGcD0ECQQNBAEEAEAJBuQlBBEHwDkGcD0ECQQRBAEEAEAJBgA9BxQkQBQsNABASIABBgAFqEBEACwUAEDIAC2wBAX8gAEQAAAAAAAAAABATGgJAQbzqASgCAEEbQRpBDiAAQQFGGyAAQQJGGyIAQQFrdkEBcQRAQbzrAUG86wEoAgBBASAAQQFrdHI2AgAMAQsgAEECdEHg4gFqKAIAIgIEQCAAIAIRAQALCwsHACAAKAIECwUAQcAICxoAIAAgASgCCCAFEBwEQCABIAIgAyAEEDALC6cBACAAIAEoAgggBBAcBEACQCACIAEoAgRHDQAgASgCHEEBRg0AIAEgAzYCHAsPCwJAIAAgASgCACAEEBxFDQACQCABKAIQIAJHBEAgAiABKAIURw0BCyADQQFHDQEgAUEBNgIgDwsgASACNgIUIAEgAzYCICABIAEoAihBAWo2AigCQCABKAIkQQFHDQAgASgCGEECRw0AIAFBAToANgsgAUEENgIsCwsYACAAIAEoAghBABAcBEAgASACIAMQLwsLMQAgACABKAIIQQAQHARAIAEgAiADEC8PCyAAKAIIIgAgASACIAMgACgCACgCHBEAAAuLAgAgACABKAIIIAQQHARAAkAgAiABKAIERw0AIAEoAhxBAUYNACABIAM2AhwLDwsCQCAAIAEoAgAgBBAcBEACQCABKAIQIAJHBEAgAiABKAIURw0BCyADQQFHDQIgAUEBNgIgDwsgASADNgIgAkAgASgCLEEERg0AIAFBADsBNCAAKAIIIgAgASACIAJBASAEIAAoAgAoAhQRBgAgAS0ANUEBRgRAIAFBAzYCLCABLQA0RQ0BDAMLIAFBBDYCLAsgASACNgIUIAEgASgCKEEBajYCKCABKAIkQQFHDQEgASgCGEECRw0BIAFBAToANg8LIAAoAggiACABIAIgAyAEIAAoAgAoAhgRBwALCzcAIAAgASgCCCAFEBwEQCABIAIgAyAEEDAPCyAAKAIIIgAgASACIAMgBCAFIAAoAgAoAhQRBgAL2QQBBn8jAEFAaiIEJAACQAJ/QQEgACABQQAQHA0AGkEAIAFFDQAaIwBBEGsiBSQAIAUgASgCACIDQQhrKAIAIgY2AgwgBSABIAZqNgIEIAUgA0EEaygCADYCCCAFKAIEIQcCQCAFKAIIIgNBhN4BQQAQHARAQQAgByAFKAIMGyEDDAELIAMhBiMAQUBqIgMkACABIAdOBEAgA0GE3gE2AgwgAyAGNgIEIAMgATYCCCADQRBqQQBBJPwLACADQQA2AjwgA0KBgICAgICAgAE3AjQgBiADQQRqIAcgB0EBQQAgBigCACgCFBEGACABQQAgAygCHBshCAsgA0FAayQAIAgiAw0AIwBBQGoiAyQAIANB1N0BNgIMIAMgATYCCCADQYTeATYCBEEAIQEgA0EQakEAQSv8CwAgA0EANgI8IANBAToAOyAGIANBBGogB0EBQQAgBigCACgCGBEHAAJAAkACQCADKAIoDgIAAQILIAMoAhhBACADKAIkQQFGG0EAIAMoAiBBAUYbQQAgAygCLEEBRhshAQwBCyADKAIcQQFHBEAgAygCLA0BIAMoAiBBAUcNASADKAIkQQFHDQELIAMoAhQhAQsgA0FAayQAIAEhAwsgBUEQaiQAQQAgA0UNABogAigCACIBRQ0BIARBCGpBAEE4/AsAIARBAToAOyAEQX82AhAgBCAANgIMIAQgAzYCBCAEQQE2AjQgAyAEQQRqIAFBASADKAIAKAIcEQAAIAQoAhwiAEEBRgRAIAIgBCgCFDYCAAsgAEEBRgsgBEFAayQADwsQMwALCgAgACABQQAQHAsWACADQQF0IgAEQCABIAIgAPwKAAALC+MVAhV/CnsjAEGQE2siCSQAIAkgAP0AAjj9CwQgIAkgAP0AAij9CwQQIAkgAP0AAhj9CwQAIAAoAngiDEEQaiEVIAxBBGohDyAAKAJsIg79Ef0MAAAAAAEAAAACAAAAAwAAAP21ASEhIA5BAnT9ESEiIAlBMGohESAAKAJoIRIgACgCcCITwSEWIAAoAnQiFEEBRyEXA0AgAyASIAMgEkgbIQ0CQAJAIBdFBEAgDUEBdSINQQBMDQIgACgCXCEEIAAoAlghBkEAIQUDQCAJQbAPaiAFQQF0akH//wFBgIB+IAIgBUECdGoiBy4BAEEKdCIIIAZrIgZB//8DcUGBt35sQRB1IAZBEHVBgbd+bGogCGoiCCAEaiAHLgECQQp0IgcgBGsiBEH//wNxQZDNAGxBEHYgBEEQdUGQzQBsaiIEakEKdUEBakEBdSIKIApBgIB+TBsiCiAKQf//AU4bOwEAIAQgB2ohBCAGIAhqIQYgBUEBaiIFIA1HDQALIAAgBDYCXCAAIAY2AlggACgCBCEGIAAoAgAhBSAAKAJ4IgQuAQIhByAELgEAIQhBACEEA0AgESAEQQJ0aiAJQbAPaiAEQQF0ai4BAEEIdCAFaiIFNgIAIAYgBUECdCIGQRB1IgogCGxqIAZB/P8DcSIGIAhsQRB1aiEFIAcgCmwgBiAHbEEQdWohBiAEQQFqIgQgDUcNAAsMAQsgDUEATA0BIAAoAgQhBiAAKAIAIQUgACgCeCIELgECIQcgBC4BACEIQQAhBANAIBEgBEECdGogAiAEQQF0ai4BAEEIdCAFaiIFNgIAIAYgBUECdCIGQRB1IgogCGxqIAZB/P8DcSIGIAhsQRB1aiEFIAcgCmwgBiAHbEEQdWohBiAEQQFqIgQgDUcNAAsLIAAgBTYCACAAIAY2AgQLIA1BEHQhCgJAIBNBAUYEQCAKQQBMDQFBACEEAkAgDiAKIAogDkgbQQFrIA5uIgZBA0kNACABIBVJBEAgDyABIAZBAXRqQQJqSQ0BCyABIAZBAWoiGEF8cSILQQF0aiEGIA/9CAEA/acBIRsgDP0IAQ79pwEhHCAM/QgBDP2nASEdIAz9CAEK/acBIR4gDP0IAQj9pwEhHyAM/QgBBv2nASEgQQAhECAhIRoDQCABIBBBAXRqIAkgGkEQ/awBIhn9GwNBAnRqIgRBLGogCSAZ/RsCQQJ0aiIFQSxqIAkgGf0bAUECdGoiB0EsaiAJIBn9GwBBAnRqIgj9XAIs/VYCAAH9VgIAAv1WAgADIAQgBSAHIAj9XAIA/VYCAAH9VgIAAv1WAgAD/a4BIhn9DP//AAD//wAA//8AAP//AAD9TiAb/bUBQRD9rAEgGUEQ/awBIBv9tQH9rgEgBEEoaiAFQShqIAdBKGogCP1cAij9VgIAAf1WAgAC/VYCAAMgBEEEaiAFQQRqIAdBBGogCP1cAgT9VgIAAf1WAgAC/VYCAAP9rgEiGUEQ/awBICD9tQH9rgEgGf0M//8AAP//AAD//wAA//8AAP1OICD9tQFBEP2sAf2uASAEQSRqIAVBJGogB0EkaiAI/VwCJP1WAgAB/VYCAAL9VgIAAyAEQQhqIAVBCGogB0EIaiAI/VwCCP1WAgAB/VYCAAL9VgIAA/2uASIZQRD9rAEgH/21Af2uASAZ/Qz//wAA//8AAP//AAD//wAA/U4gH/21AUEQ/awB/a4BIARBIGogBUEgaiAHQSBqIAj9XAIg/VYCAAH9VgIAAv1WAgADIARBDGogBUEMaiAHQQxqIAj9XAIM/VYCAAH9VgIAAv1WAgAD/a4BIhlBEP2sASAe/bUB/a4BIBn9DP//AAD//wAA//8AAP//AAD9TiAe/bUBQRD9rAH9rgEgBEEcaiAFQRxqIAdBHGogCP1cAhz9VgIAAf1WAgAC/VYCAAMgBEEQaiAFQRBqIAdBEGogCP1cAhD9VgIAAf1WAgAC/VYCAAP9rgEiGUEQ/awBIB39tQH9rgEgGf0M//8AAP//AAD//wAA//8AAP1OIB39tQFBEP2sAf2uASAEQRhqIAVBGGogB0EYaiAI/VwCGP1WAgAB/VYCAAL9VgIAAyAEQRRqIAVBFGogB0EUaiAI/VwCFP1WAgAB/VYCAAL9VgIAA/2uASIZQRD9rAEgHP21Af2uASAZ/Qz//wAA//8AAP//AAD//wAA/U4gHP21AUEQ/awB/a4BQQX9rAEiGf0MAQAAAAEAAAABAAAAAQAAAP1OIBn9DAEAAAABAAAAAQAAAAEAAAD9UUEB/awB/a4B/QwAgP//AID//wCA//8AgP///bgB/Qz/fwAA/38AAP9/AAD/fwAA/bYBIBn9DQABBAUICQwNAAEAAQABAAH9WwEAACAaICL9rgEhGiAQQQRqIhAgC0cNAAsgCyAYRgRAIAYhAQwDCyALIA5sIQQgBiEBCwNAIAFB//8BQYCAfiAPLgEAIgUgCSAEQRB1QQJ0aiIGKAIsIAYoAgBqIgdB//8DcWxBEHUgB0EQdSAFbGogDC4BBiIFIAYoAiggBigCBGoiB0EQdWxqIAdB//8DcSAFbEEQdWogDC4BCCIFIAYoAiQgBigCCGoiB0EQdWxqIAdB//8DcSAFbEEQdWogDC4BCiIFIAYoAiAgBigCDGoiB0EQdWxqIAdB//8DcSAFbEEQdWogDC4BDCIFIAYoAhwgBigCEGoiB0EQdWxqIAdB//8DcSAFbEEQdWogDC4BDiIFIAYoAhggBigCFGoiBkEQdWxqIAZB//8DcSAFbEEQdWpBBXVBAWpBAXUiBiAGQYCAfkwbIgYgBkH//wFOGzsBACABQQJqIQEgBCAOaiIEIApIDQALDAELQQAhBiAKQQBMDQADQCABQf//AUGAgH4gDyAGQf//A3EgFmxBEHUiB0EMbGoiBS4BACIIIAkgBkEQdUECdGoiBCgCACILQf//A3FsQRB1IAtBEHUgCGxqIAUuAQIiCCAEKAIEIgtBEHVsaiALQf//A3EgCGxBEHVqIAUuAQQiCCAEKAIIIgtBEHVsaiALQf//A3EgCGxBEHVqIAUuAQYiCCAEKAIMIgtBEHVsaiALQf//A3EgCGxBEHVqIAUuAQgiCCAEKAIQIgtBEHVsaiALQf//A3EgCGxBEHVqIAUuAQoiBSAEKAIUIghBEHVsaiAIQf//A3EgBWxBEHVqIA8gEyAHQX9zakEMbGoiBS4BACIHIAQoAiwiCEEQdWxqIAhB//8DcSAHbEEQdWogBS4BAiIHIAQoAigiCEEQdWxqIAhB//8DcSAHbEEQdWogBS4BBCIHIAQoAiQiCEEQdWxqIAhB//8DcSAHbEEQdWogBS4BBiIHIAQoAiAiCEEQdWxqIAhB//8DcSAHbEEQdWogBS4BCCIHIAQoAhwiCEEQdWxqIAhB//8DcSAHbEEQdWogBS4BCiIFIAQoAhgiBEEQdWxqIARB//8DcSAFbEEQdWpBBXVBAWpBAXUiBCAEQYCAfkwbIgQgBEH//wFOGzsBACABQQJqIQEgBiAOaiIGIApIDQALCyAUIAMgDSAUdCIEayIDSARAIAkgCSANQQJ0aiIG/QACIP0LBCAgCSAG/QACEP0LBBAgCSAG/QACAP0LBAAgAiAEQQF0aiECDAELCyAAIAkgDUECdGoiAf0AAgD9CwIYIAAgAf0AAiD9CwI4IAAgAf0AAhD9CwIoIAlBkBNqJAALpAYBFX8jAEGQD2siByQAIAcgACkCKDcDECAHIAD9AAIY/QsEACAHQQxyIREgACgCdCEKIAAoAmwhGANAIAMgACgCaCIGIAMgBkgbIQgCQCAKQQFGBEAgACARIAIgCCAAKAJkEQAAIAAoAnQhCgwBCyAIQQBMDQAgACgCeCEEIAAoAgwhCyAAKAIEIQkgACgCCCEFIAAoAgAhBkEAIQwDQCAELgEIIRIgBC4BAiETIAQuAQAhDSAELgEEIRQgBC4BBiEVIAQuAQohFiARIAxBAXQiD2pB//8BQYCAfiACIA9qLgEAIg9BCHQiDiAFIAZqQQJ0aiIFQRB1IhcgBC4BDCIQbCAQIAVB/P8DcSIQbEEQdWpBgAFqQQh1IgUgBUGAgH5MGyIFIAVB//8BThs7AQAgDSAPQQh1bCAJaiANIA5BgP4DcWxBEHVqIBQgDiAGQQJ0aiIJQRB1Ig1saiAUIAlB/P8DcSIObEEQdWohBiANIBNsIAtqIA4gE2xBEHVqIBIgF2xqIBAgEmxBEHVqIQUgFiAXbCAJQQJ1aiAQIBZsQRB1aiELIA0gFWwgD0EGdGogDiAVbEEQdWohCSAMQQFqIgwgCEcNAAsgACAFNgIIIAAgBjYCACAAIAs2AgwgACAJNgIEC0EAIQYgCCAKQRBqdCIMQQBKBEADQCABQf//AUGAgH4gBkH//wNxQZABbEEQdiILQQZsIgVB4hhqLgEAIAcgBkEQdUEBdGoiBC4BAmwgBUHgGGouAQAgBC4BAGxqIAVB5BhqLgEAIAQuAQRsakGPASALa0EGbCIFQeQYai4BACAELgEGbGogBUHiGGouAQAgBC4BCGxqIAVB4BhqLgEAIAQuAQpsakEOdUEBakEBdSIEIARBgIB+TBsiBCAEQf//AU4bOwEAIAFBAmohASAGIBhqIgYgDEgNAAsLIAMgCGsiA0EASgRAIAcgByAIIAp0QQF0aiIGKQEQNwMQIAcgBv0AAQD9CwQAIAIgCEEBdGohAgwBCwsgACAHIAggCnRBAXRqIgH9AAEA/QsBGCAAIAEpARA3ASggB0GQD2okAAsMACAAIAEgAiADEEIL9QEBB38gA0EASgRAIAAoAgQhBSAAKAIAIQQDQCABIAdBAnRqIgZB//8BQYCAfiACIAdBAXRqLgEAQQp0IgggBWsiBUH//wNxQa+ffmxBEHUgBUEQdUGvn35saiAIaiIKQQl1QQFqQQF1IgkgCUGAgH5MGyIJIAlB//8BThs7AQIgBkH//wFBgIB+IAQgCCAEayIEQf//A3FBpj9sQRB2IARBEHVBpj9saiIEakEJdUEBakEBdSIGIAZBgIB+TBsiBiAGQf//AU4bOwEAIAQgCGohBCAFIApqIQUgB0EBaiIHIANHDQALIAAgBTYCBCAAIAQ2AgALC4cCAQd/IANBAEoEQCAAKAIEIQYgACgCACEFA0AgASAHQQN0aiIIQf//AUGAgH4gAiAHQQF0ai4BAEEKdCIJIAZrIgZB//8DcUGvn35sQRB1IAZBEHVBr59+bGogCWoiCkEJdUEBakEBdSIEIARBgIB+TBsiBCAEQf//AU4bIgQ7AQYgCCAEOwEEIAhB//8BQYCAfiAFIAkgBWsiBUH//wNxQaY/bEEQdiAFQRB1QaY/bGoiBWpBCXVBAWpBAXUiBCAEQYCAfkwbIgQgBEH//wFOGyIEOwECIAggBDsBACAFIAlqIQUgBiAKaiEGIAdBAWoiByADRw0ACyAAIAY2AgQgACAFNgIACwvfAQEGfyADQQF1IglBAEoEQCAAKAIEIQQgACgCACEFQQAhAwNAIAEgA0EBdGpB//8BQYCAfiACIANBAnRqIgYuAQBBCnQiByAFayIFQf//A3FBgbd+bEEQdSAFQRB1QYG3fmxqIAdqIgcgBGogBi4BAkEKdCIGIARrIgRB//8DcUGQzQBsQRB2IARBEHVBkM0AbGoiBGpBCnVBAWpBAXUiCCAIQYCAfkwbIgggCEH//wFOGzsBACAEIAZqIQQgBSAHaiEFIANBAWoiAyAJRw0ACyAAIAQ2AgQgACAFNgIACwvrAQEGfyADQQJ1IglBAEoEQCAAKAIEIQQgACgCACEFQQAhAwNAIAEgA0EBdGpB//8BQYCAfiACIANBA3RqIgYuAQIgBi4BAGpBCXQiByAFayIFQf//A3FBgbd+bEEQdSAFQRB1QYG3fmxqIAdqIgcgBGogBi4BBiAGLgEEakEJdCIGIARrIgRB//8DcUGQzQBsQRB2IARBEHVBkM0AbGoiBGpBCnVBAWpBAXUiCCAIQYCAfkwbIgggCEH//wFOGzsBACAEIAZqIQQgBSAHaiEFIANBAWoiAyAJRw0ACyAAIAQ2AgQgACAFNgIACwulBAEFfyAAKAIEIgIQSUEBaiIBECQiAAR/An8gAUGABE8EQCABBEAgACACIAH8CgAACyAADAELIAAgAWohAwJAIAAgAnNBA3FFBEACQCAAQQNxRQRAIAAhAQwBCyABRQRAIAAhAQwBCyAAIQEDQCABIAItAAA6AAAgAkEBaiECIAFBAWoiAUEDcUUNASABIANJDQALCyADQXxxIQQCQCADQcAASQ0AIAEgBEFAaiIFSw0AA0AgASACKAIANgIAIAEgAigCBDYCBCABIAIoAgg2AgggASACKAIMNgIMIAEgAigCEDYCECABIAIoAhQ2AhQgASACKAIYNgIYIAEgAigCHDYCHCABIAIoAiA2AiAgASACKAIkNgIkIAEgAigCKDYCKCABIAIoAiw2AiwgASACKAIwNgIwIAEgAigCNDYCNCABIAIoAjg2AjggASACKAI8NgI8IAJBQGshAiABQUBrIgEgBU0NAAsLIAEgBE8NAQNAIAEgAigCADYCACACQQRqIQIgAUEEaiIBIARJDQALDAELIANBBEkEQCAAIQEMAQsgA0EEayIFIABJBEAgACEBDAELIAAhAQNAIAEgAi0AADoAACABIAItAAE6AAEgASACLQACOgACIAEgAi0AAzoAAyACQQRqIQIgAUEEaiIBIAVNDQALCyABIANJBEADQCABIAItAAA6AAAgAkEBaiECIAFBAWoiASADRw0ACwsgAAsFQQALC4qGAQI7fwV7IwBB4NEBayIOJAAgDkEANgIIIA5CADcCACAAKAIEIQkCf0HkDiEDAkAgACgCACAAIAAsAAsiCkEASCIMGyIwIgQtAAAiAEUEQEEAIQAMAQtBCiEGAkADQCAAIAMtAAAiC0cNASALRQ0BIAZBAWsiBkUNASADQQFqIQMgBC0AASEAIARBAWohBCAADQALQQAhAAsLQQAgACADLQAAaw0AGkHw6gAQOyIFQbDBATYC8FkgBUGYwQE2AuxZIAVBEDYC6FcgBULgg4CAgA83AuBXIAVBGDYC2FcgBf0MAAAAAAAAAAAAAAAAAAAAAP0LApgmIAVBqCZq/QwAAAAAAAAAAAAAAAAAAAAA/QsCACAFQbgmav0MAAAAAAAAAAAAAAAAAAAAAP0LAgAgBUHIJmr9DAAAAAAAAAAAAAAAAAAAAAD9CwIAIAVBuMgAakEAQcAH/AsAIAVBnNgAav0MAAAAAAAAAAAAAAAAAAAAAP0LAgAgBUGM2ABq/QwAAAAAAAAAAAAAAAAAAAAA/QsCACAFQfzXAGr9DAAAAAAAAAAAAAAAAAAAAAD9CwIAIAX9DAAAAAAAAAAAAAAAAAAAAAD9CwLsVyAFQuSAgIAQNwK4VyAFQQE2AqxYIAVBzMEBNgLUVyAFQcjBATYC0FcgBUKAgICAgB43ApBqIAVCgICAgICQnhg3AoBqIAX9DNthAABiaQAA6XAAAHB4AAD9CwKwaSAF/Qy/QwAARksAAM1SAABUWgAA/QsCoGkgBf0MoyUAACotAACxNAAAODwAAP0LApBpIAX9DIcHAAAODwAAlRYAABweAAD9CwKAaSAFQYCABDYClAggMEEMaiEAIDAuAQoiHQRAIA5BoJYBaiAAIB38CgAACyAOIB07AZiWAUECITEgACAdaiIEQQJqIQAgDkGglgFqIB1qIQMgBC4BACIaBEAgAyAAIBr8CgAACyAJIAogDBshNyAOQQA7AZyWASAOIBo7AZqWASAAIBpqIQAgAUHoB20hOCAFQcTYAGohNiADIBpqITIgAUGB9wJrQb/HfUkhOQJAA0BBASEzAkACQCAeDgIAAwELQQIhMyAAQQJqIQMgAC4BACIaQQBIBEAgAyEADAELIDcgAyAwa0wEQCADIQAMAQsgGgRAIDIgAyAa/AoAAAsgAyAaaiEAQQAhMwsgDkGglgFqIDQgHUH//wNxIgMbITRBACE1IA5BEGohHiAdIBogAxvBIhpBgAhKITpBACEpQQAhHQNAIA5B0MIBaiAeIAUoAthXIjtB6AdsIjwgAUobIRcgBSgCvFgiA0UEQCAFQQA2ArRYC0EAIQZBACEK/QwAAAAAAAAAAAAAAAAAAAAAIT4jAEHwHWsiByQAIAUoAuBXIRQgB0EANgKUECAOQdzRAWoiE0EANgIAAkACQCA6IANFcUUEQCAFKALYVyEMAkAgB0HMEWogBQJ/AkAgBSgCtFgNAAJAIBpBgAhNBEAgGgRAIAVBFGogNCAa/AoAAAsgBUEANgIEIAUgGjYCACA0KAAAIQMgBUL//wM3AgwgBSADQRh0IANBgP4DcUEIdHIgA0EIdkGA/gNxIANBGHZycjYCCCAFKAK0WEUNAQwCCyAFQXg2AhALIAdBzBFqIAVBpMIBQQIQFyAHKALMESIDQQRPBEAgBUF5NgIQDAMLAkAgA0ECdEGwwgFqKAIAIgQgBSgC2FdGDQAgBSAENgLYVyAF/QwAAAAAAAAAAAAAAAAAAAAA/QsCmCYgBUGwwQFBgMEBIAMbNgLwWSAFQZjBAUHowAEgAxs2AuxZIAVBEEEKIAMbNgLoVyAFQagmav0MAAAAAAAAAAAAAAAAAAAAAP0LAgAgBUG4Jmr9DAAAAAAAAAAAAAAAAAAAAAD9CwIAIAVByCZq/QwAAAAAAAAAAAAAAAAAAAAA/QsCACAFIATBIgNBBWw2AuRXIAUgA0EUbDYC4FcgBUG4yABqQQBBwAf8CwAgBUGc2ABq/QwAAAAAAAAAAAAAAAAAAAAA/QsCACAFQYzYAGr9DAAAAAAAAAAAAAAAAAAAAAD9CwIAIAVB/NcAav0MAAAAAAAAAAAAAAAAAAAAAP0LAgAgBf0MAAAAAAAAAAAAAAAAAAAAAP0LAuxXIAVBADYCkGogBULkgICAEDcCuFcgBUEBNgKsWCAEQQhrQR53IgNBBEsNAEEXIAN2QQFxRQ0AIAUgA0ECdCIDQYTCAWooAgA2AtRXIAUgA0HwwQFqKAIANgLQVwsgBSgCtFgNAEHAwgEMAQsgBSgCxFdBCmxB0MIBagtBAhAXIAcgBygCzBEiA0EBdSIENgKkECAHIANBAXE2AqAQIAUgAzYCxFcCQCAFKAK0WEUEQCAHQaARaiAFIARBggFsQYDDAWpBIBAXDAELIAdBoBFqIAVBkMUBQQUQFwsgB0GgEWoiA0EEciAFQZDFAUEFEBcgA0EIciAFQZDFAUEFEBcgA0EMciAFQZDFAUEFEBcgB0GYD2ogAyAFQbzXAGogBSgCtFgQPyAFIAcoAqQQQQJ0akHs2QBqKAIAIgQoAgAiCUEASgRAIAQoAhQhCiAEKAIQIQtBACEDA0AgA0ECdCIGIAdB8BBqaiAFIAYgC2ooAgAgBiAKaigCABAXIANBAWoiAyAJRw0ACwsgB0GQEmogBCAHQfAQaiAFKALoVxAnIAdBqBBqIAVB7MUBQQQQFyAFKAKsWEEBRgRAIAdBBDYCqBALIAdBzA9qIgkgB0GQEmogBSgC6FciBBAfIAdBrA9qIQYCQCAHKAKoECIKQQNMBEACQCAEQQBMDQAgBUHs1wBqIQtBACEDIARBBE8EQCAEQfz///8HcSEDIAr9ESE/QQAhCANAIAhBAnQiDyAHQbAQamogB0GQEmogD2r9AAQAIAsgD2r9AAIAIj79sQEgP/21AUEC/awBID79rgH9CwQAIAhBBGoiCCADRw0ACyADIARGDQELA0AgA0ECdCIPIAdBsBBqaiAHQZASaiAPaigCACALIA9qKAIAIg9rIApsQQJ1IA9qNgIAIANBAWoiAyAERw0ACwsgBiAHQbAQaiAEEB8MAQsgBEEBdCIDRQ0AIAYgCSAD/AoAAAsgBEECdCIDBEAgBUHs1wBqIAdBkBJqIAP8CgAACyAFKAKMagRAIAYgBEHS8AMQGCAJIARB0vADEBgLAkAgBygCpBAiA0UEQEGAxgEhA0GEyAEhCAJAAkACQAJAIAUoAthXQQhrDgkDAgICAAICAgECC0GQyAEhA0GUywEhCAwCC0GgywEhA0GkzwEhCAwBC0GwzwEhA0G01QEhCAsgB0GwEWoiBCAFIAMgCCgCABAXIARBBHIgBUHA1QFB4NUBIAUoAthXQQhGIgMbQQVBESADGxAXIAcoArARIAUoAthXIgZBEHRBD3VqIQMgBygCtBEhBAJ/IAZBCEcEQCAEQQF0IglBrNkBaiEEIAlB6NgBaiEKIAlBpNgBaiEGIAlB4NcBagwBCyAEQQF0IglBwtcBaiEEIAlBrNcBaiEKIAlBltcBaiEGIAlBgNcBagshCSAHIAMgBC4BAGo2ApQPIAcgAyAKLgEAajYCkA8gByADIAYuAQBqNgKMDyAHIAMgCS4BAGo2AogPIAdBmBBqIAVBptYBQQEQFyAHQcwRaiIDIAUgBygCmBBBAnQiBEG81gFqKAIAIgYgBEHI1gFqKAIAIgkQFyAHIARBsNYBaigCACIKIAcoAswRQQpsaiIELwEAOwHsDyAHIAQvAQI7Ae4PIAcgBC8BBDsB8A8gByAELwEGOwHyDyAHIAQvAQg7AfQPIAMgBSAGIAkQFyAHIAogBygCzBFBCmxqIgQvAQA7AfYPIAcgBC8BAjsB+A8gByAELwEEOwH6DyAHIAQvAQY7AfwPIAcgBC8BCDsB/g8gAyAFIAYgCRAXIAcgCiAHKALMEUEKbGoiBC8BADsBgBAgByAELwECOwGCECAHIAQvAQQ7AYQQIAcgBC8BBjsBhhAgByAELwEIOwGIECADIAUgBiAJEBcgByAKIAcoAswRQQpsaiIELwEAOwGKECAHIAQvAQI7AYwQIAcgBC8BBDsBjhAgByAELwEGOwGQECAHIAQvAQg7AZIQIAMgBUHU1gFBAhAXIAcgBygCzBFBAXRB3NYBai4BADYClBAgBygCpBAhAwwBCyAHQfwPav0MAAAAAAAAAAAAAAAAAAAAACI+/QsCACAHQYwQav0MAAAAAAAAAAAAAAAAAAAAAP0LAgAgB/0MAAAAAAAAAAAAAAAAAAAAAP0LA4gPIAf9DAAAAAAAAAAAAAAAAAAAAAD9CwLsDwsgB0HMEWogBUHi1gFBAhAXIAcgBygCzBE2AqgPIAUoAuBXIQsgB0GcEGogBSADQRRsQfDZAWpBBBAXIAcoApwQIQggC0EQTgRAIAtBEG0hDyAIQSpsQaDaAWohBkEAIQQDQEEAIQggBEECdCIDIAdB0BJqaiIJQQA2AgAgB0GwFmogA2oiAyAFIAZBBhAXIAMoAgBBE0YEQANAIAMgBUGa3QFBBhAXIAhBAWohCCADKAIAQRNGDQALIAkgCDYCAAsgBEEBaiIEIA9HDQALIAdB6BFqIQkgB0HgEWohESAHQfARakEIciENIAdB0BFqQQhyIRBBACEIA0ACQCAHIAhBEHRBCnVqIgMCfwJAIAdBsBZqIAhBAnRqKAIAIgRBAEoEQCAHQYgSaiAFIARBAXRB8L8Bai8BAEEBdEHQvAFqIARBAXYQFyAHIAQgBygCiBIiBGs2AowSAkACQCAEQQBMBEAgB0IANwPwEQwBCyAHQfARaiAFIARBAXRB8L8Bai8BAEEBdEGAuwFqIARBAXYQFyAHIAQgBygC8BEiBGs2AvQRIARBAEoNAQsgB0IANwPQEQwCCyAHQdARaiAFIARBAXRB8L8Bai8BAEEBdEGQugFqIARBAXYQFyAHIAQgBygC0BEiBGs2AtQRIARBAEwNASADIAUgBEEBdEHwvwFqLwEAQQF0QcC5AWogBEEBdhAXIAQgAygCAGsMAgsgA/0MAAAAAAAAAAAAAAAAAAAAACI+/QsEACAD/QwAAAAAAAAAAAAAAAAAAAAA/QsEMCAD/QwAAAAAAAAAAAAAAAAAAAAA/QsEICAD/QwAAAAAAAAAAAAAAAAAAAAA/QsEEAwCCyADQQA2AgBBAAs2AgQgA0EIaiEEIAMCfyAHKALUESIGQQBKBEAgBCAFIAZBAXRB8L8Bai8BAEEBdEHAuQFqIAZBAXYQFyAGIAQoAgBrDAELIARBADYCAEEACzYCDCADAn8CQCAHKAL0ESIEQQBMBEAgB0IANwPYESADQRBqIQQMAQsgECAFIARBAXRB8L8Bai8BAEEBdEGQugFqIARBAXYQFyAHIAQgBygC2BEiBms2AtwRIANBEGohBCAGQQBMDQAgBCAFIAZBAXRB8L8Bai8BAEEBdEHAuQFqIAZBAXYQFyAGIAQoAgBrDAELIARBADYCAEEACzYCFCADQRhqIQQgAwJ/IAcoAtwRIgZBAEoEQCAEIAUgBkEBdEHwvwFqLwEAQQF0QcC5AWogBkEBdhAXIAYgBCgCAGsMAQsgBEEANgIAQQALNgIcIAMCfwJAAkACQCAHKAKMEiIEQQBMBEAgB0IANwP4EQwBCyANIAUgBEEBdEHwvwFqLwEAQQF0QYC7AWogBEEBdhAXIAcgBCAHKAL4ESIEazYC/BEgBEEASg0BCyAHQgA3A+ARIANBIGohCkEAIQQMAQsgESAFIARBAXRB8L8Bai8BAEEBdEGQugFqIARBAXYQFyAHIAQgBygC4BEiBmsiBDYC5BEgA0EgaiEKIAZBAEwNACAKIAUgBkEBdEHwvwFqLwEAQQF0QcC5AWogBkEBdhAXIAYgCigCAGsMAQsgCkEANgIAQQALNgIkIANBKGohBiADAn8gBEEASgRAIAYgBSAEQQF0QfC/AWovAQBBAXRBwLkBaiAEQQF2EBcgBCAGKAIAawwBCyAGQQA2AgBBAAs2AiwgAwJ/AkAgBygC/BEiBEEATARAIAdCADcD6BEgA0EwaiEEDAELIAkgBSAEQQF0QfC/AWovAQBBAXRBkLoBaiAEQQF2EBcgByAEIAcoAugRIgZrNgLsESADQTBqIQQgBkEATA0AIAQgBSAGQQF0QfC/AWovAQBBAXRBwLkBaiAGQQF2EBcgBiAEKAIAawwBCyAEQQA2AgBBAAs2AjQgA0E4aiEEIAcoAuwRIgZBAEoEQCAEIAUgBkEBdEHwvwFqLwEAQQF0QcC5AWogBkEBdhAXIAMgBiAEKAIAazYCPAwBCyAEQQA2AgAgA0EANgI8CyAIQQFqIgggD0cNAAtBACEGA0AgB0HQEmogBkECdGooAgAiCUEASgRAIAcgBkEQdEEKdWoiAygCACEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AgAgAygCBCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AgQgAygCCCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AgggAygCDCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AgwgAygCECEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AhAgAygCFCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AhQgAygCGCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AhggAygCHCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AhwgAygCICEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AiAgAygCJCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AiQgAygCKCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AiggAygCLCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AiwgAygCMCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AjAgAygCNCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AjQgAygCOCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AjggAygCPCEIQQAhBANAIAdBiBJqIAVBxN0BQQEQFyAHKAKIEiAIQQF0aiEIIARBAWoiBCAJRw0ACyADIAg2AjwLIAZBAWoiBiAPRw0ACyAHKAKcECEICyAHKAKgECEKIAcoAqQQIQYgB0H//wM7AdQRQQAhAyAHQQA7AdARIAcgCkEQdCAGQRF0akEQdUEJbCAIakEBdEGgwAFqLwEAOwHSESALQQBKBEADQCAHIANBAnRqIgQoAgAiCUEASgRAIAdB8BFqIAUgB0HQEWpBARAXIAQgBygC8BFBAXRBAWsgCWw2AgALIANBAWoiAyALRw0ACwsgBUH02QBqIAVB7NYBQQEQFyAFQcDYAGogBUHy1gFBAhAXIAUoAgQiBCAFKAIMIgkgB0HIEWoQIxogBSAFKAIAIgMgBygCyBEiC2siDzYCsFggD0EASARAIAVBejYCEAwBCyADIAtHDQAgBCAJIAdBsBZqECMhBCADIAcoArAWIglOBEAgBEEHcSIDRQ0BQf8BIAN2IgMgBSAJai0AE3EgA0YNAQsgBUF7NgIQCyAFKAIQRQ0BIAVBADYCsFgCQCAFKALYVyAMRg0AIAUgDDYC2FcgBf0MAAAAAAAAAAAAAAAAAAAAAP0LApgmIAVBqCZq/QwAAAAAAAAAAAAAAAAAAAAA/QsCACAFQbgmav0MAAAAAAAAAAAAAAAAAAAAAP0LAgAgBUHIJmr9DAAAAAAAAAAAAAAAAAAAAAD9CwIAIAVBgMEBQbDBASAMQQhGIgMbNgLwWSAFQejAAUGYwQEgAxs2AuxZIAVBCkEQIAMbNgLoVyAFIAzBIgNBBWw2AuRXIAUgA0EUbDYC4FcgBUG4yABqQQBBwAf8CwAgBUGc2ABq/QwAAAAAAAAAAAAAAAAAAAAA/QsCACAFQYzYAGr9DAAAAAAAAAAAAAAAAAAAAAD9CwIAIAVB/NcAav0MAAAAAAAAAAAAAAAAAAAAAP0LAgAgBf0MAAAAAAAAAAAAAAAAAAAAAP0LAuxXIAVBADYCkGogBULkgICAEDcCuFcgBUEBNgKsWCAMQQhrQR53IgNBBEsNAEEXIAN2QQFxRQ0AIAUgA0ECdCIDQYTCAWooAgA2AtRXIAUgA0HwwQFqKAIANgLQVwsgEyAFKAIANgIAIAUoAhAaCyAFIAdBiA9qIBdBARA1DAELIBMgBSgCACAFKAKwWGs2AgAgBSAFKAK0WEEBajYCtFggBygCqBBBA0ohCSAFKALgVyIUIQQgFEEASgRAIAZBAnQgCkEBdGpByt0Bai4BACEGIAVBuCpqIQpBACEDIAcoAqgPIQgDQCAKIANBAnQiBGogCEG1iM7dAGxB68blsANqIgxBH3UiCyAEIAdqKAIAIgRBCnQgBmpzIAtrNgIAIAQgDGohCCADQQFqIgMgBSgC4FciBEgNAAsLQQNBASAJGyErIAVBuMgAaiIoIARBAXRqIQ8gBUGMCGohLCAFQZgmaiEZIAVBmAhqIRsgBUG4OWohCiAFQbgqaiETIAdBmA9qIS0gB0HsD2ohLiAHQawPaiEvIAVB1CZqISpBACELQQAhDANAIC8gC0EEdEFgcWohGCAFKALoVyIWQQF0IgMEQCAHQbAQaiAYIAP8CgAACyAHKAKkECEfQQBBASAtIAtBAnQiHGooAgAiESARQQFMGyIDAn8gEUGAgAROBEAgA0EQdiEDAn8gEUGAgIAITwRAIBFBgICAgAFPBEAgA0EMdiEDQQAMAgsgA0EIdiEDQQQMAQsgAyADQQR2IBFBgIDAAEkiBhshA0EMQQggBhsLIQYgBiADQQhxRXIgA0EMcQ0BGiAGQQJyIANBAnENARogBkEDcgwBCwJ/IBFBgAJOBEAgEUGAIE8EQCADwUEMdSEDQQAMAgsgA0GA/gNxQQh2IQNBBAwBCyADIANB8P8DcUEEdiARQRBIIgYbIQNBDEEIIAYbCyEGIANBDHEEfyADQQhxRQVBAkEDIANBAnEbCyAGckEQcgsiBkEBa3QiA0H//wNxQf////8BIANBEHUiDW0iCcEiA2xBEHUgAyANbGpBA3RrIg0gCUEPdUEBakEBdWwgCUEQdGogDUEQdSADbGogDUH4/wNxIANsQRB1aiEDAn9BgIAEQf//AQJ/IAZBHk8EQEH/////ByAGQR5rIgZ2IgkgA0GAgICAeCAGdSINIAMgDUobIAMgCUobIAZ0DAELIANBHiAGa3ULIgkgCUH//wFOGyIVIAUoApQIIgZGDQAaIBUCfyAVIBVBH3UiA3MgA2siA0GAgARPBEAgA0EQdiEJAn8gA0GAgIAITwRAIANBgICAgAFPBEAgCUEMdiEDQQAMAgsgCUEIdiEDQQQMAQsgCSAJQQR2IANBgIDAAEkiCRshA0EMQQggCRsLIQkgCSADQQhxRXIgA0EMcQ0BGiAJQQJyIANBAnENARogCUEDcgwBCwJ/QRAgCUUNABoCfyADQYACTwRAIANBgCBPBEAgA8FBDHUhA0EADAILIANBgP4DcUEIdiEDQQQMAQsgAyADQfD/A3FBBHYgA0EQSSIJGyEDQQxBCCAJGwshCSAJIANBCHFFciADQQxxDQAaIAlBAnIgA0ECcQ0AGiAJQQNyC0EQagsiDUEBa3QiCUH/////ASAGAn8gBiAGQR91IgNzIANrIgNBgIAETwRAIANBEHYhBgJ/IANBgICACE8EQCADQYCAgIABTwRAIAZBDHYhCEEADAILIAZBCHYhCEEEDAELIAYgBkEEdiADQYCAwABJIgMbIQhBDEEIIAMbCyEDIAMgCEEIcUVyIAhBDHENARogA0ECciAIQQJxDQEaIANBA3IMAQsCf0EQIAZFDQAaAn8gA0GAAk8EQCADQYAgTwRAIAPBQQx1IQhBAAwCCyADQYD+A3FBCHYhCEEEDAELIAMgA0Hw/wNxQQR2IANBEEkiAxshCEEMQQggAxsLIQMgAyAIQQhxRXIgCEEMcQ0AGiADQQJyIAhBAnENABogA0EDcgtBEGoLIgZBAWt0IhBBEHVtwSIDIAlB//8DcWxBEHUgAyAJQRB1bGoiCawgEKx+Qh2Ip0F4cWsiEEEQdSADbCAJaiAQQf//A3EgA2xBEHVqIQMgDSAGayIGQXNMBEBB/////wdBcyAGayIGdiIJIANBgICAgHggBnUiDSADIA1KGyADIAlKGyAGdAwBCyADIAZBDWp1QQAgBkEdakEwSRsLIQ0gLiALQQpsaiEQAkACQAJAIAUoAoxqRQ0AIAUoApBqDQAgH0EBRw0AIAtBAUsNACAQQgA3AQAgEEEAOwEIIBBBgCA7AQQgB0GID2ogHGogBSgCuFciDDYCAAwBC0EAIRIgHw0BIAdBiA9qIBxqKAIAIQwLIAsgK3FFBEAgBSgC4FchAyAWQQJ0IgYEQCAHQZASakEAIAb8CwALICggAyAMIBZqa0ECayIGIANBAnUgC2xqQQF0aiAYIAdBkBJqIAdBsBZqIAZBAXRqIAMgBmsgFhAoIBVBEHQhCSALRQRAIAcuAZQQIAlBDnVsIQkLQQEhEiAMQX9IDQEgCUH8/wNxIQYgCUEQdSEWQX8hCSAMQX9HBEAgDEEBcSAMQX5xIRhBACEJA0AgGyAEIAkiA0F/cyIJakECdGogBiAHQbAWaiAFKALgVyAJakEBdGouAQAiCWxBEHUgCSAWbGo2AgAgGyAEIANBfnMiCWpBAnRqIAYgB0GwFmogBSgC4FcgCWpBAXRqLgEAIglsQRB1IAkgFmxqNgIAIANBAmohCSADIBhHDQALRQ0CQX0gA2shCSAFKALgVyEDCyAbIAQgCWpBAnRqIAYgB0GwFmogAyAJakEBdGouAQAiA2xBEHUgAyAWbGo2AgAMAQtBASESIA1BgIAERg0AIAxBf0gNACANQf//A3EhCSANQRB1IRZBACEDIAxBAmoiCEEETwRAIAhBfHEhAyAN/REhPyAJ/REhQCAW/REhQUEAIQYDQCAsIAQgBkF/c2pBAnRqIhggGP0AAgAgPv0NDA0ODwgJCgsEBQYHAAECAyI+QRD9qwFBEP2sASJCIED9tQFBEP2sASBCIEH9tQH9rgEgPkEP/awBIj79DAEAAAABAAAAAQAAAAEAAAD9TiA+/QwBAAAAAQAAAAEAAAABAAAA/VFBAf2sAf2uASA//bUB/a4BID79DQwNDg8ICQoLBAUGBwABAgP9CwIAIAZBBGoiBiADRw0ACyADIAhGDQELIAxBAWohBgNAIBsgBCADQX9zakECdGoiCCAIKAIAIgjBIhggCWxBEHUgFiAYbGogCEEPdUEBakEBdSANbGo2AgAgAyAGRiADQQFqIQNFDQALCyAFIBU2ApQIIAUgBf0AApgmIkBBEP2rAUEQ/awBIj8gDUH//wNx/REiPv21AUEQ/awBID8gDUEQdf0RIj/9tQH9rgEgQEEP/awBIkD9DAEAAAABAAAAAQAAAAEAAAD9TiBA/QwBAAAAAQAAAAEAAAABAAAA/VFBAf2sAf2uASAN/REiQP21Af2uAf0LApgmIAUgBf0AAqgmIkFBEP2rAUEQ/awBIkIgPv21AUEQ/awBIEIgP/21Af2uASBBQQ/9rAEiQf0MAQAAAAEAAAABAAAAAQAAAP1OIEH9DAEAAAABAAAAAQAAAAEAAAD9UUEB/awB/a4BIED9tQH9rgH9CwKoJiAFIAX9AAK4JiJBQRD9qwFBEP2sASJCID79tQFBEP2sASBCID/9tQH9rgEgQUEP/awBIkH9DAEAAAABAAAAAQAAAAEAAAD9TiBB/QwBAAAAAQAAAAEAAAABAAAA/VFBAf2sAf2uASBA/bUB/a4B/QsCuCYgBSAF/QACyCYiQUEQ/asBQRD9rAEiQiA+/bUBQRD9rAEgQiA//bUB/a4BIEFBD/2sASI+/QwBAAAAAQAAAAEAAAABAAAA/U4gPv0MAQAAAAEAAAABAAAAAQAAAP1RQQH9rAH9rgEgQP21Af2uAf0LAsgmIAUoAuRXIQgCQCASBEAgCEEATA0BIAQgDGtBAnQgG2pBCGohAyAQLgEIIQkgEC4BBiENIBAuAQQhFSAQLgECIRYgEC4BACEQQQAhBgNAIAogBkECdCISaiASIBNqKAIAIAMoAgAiEkH//wNxIBBsQRB1IBJBEHUgEGxqIANBBGsoAgAiEkEQdSAWbGogEkH//wNxIBZsQRB1aiADQQhrKAIAIhJBEHUgFWxqIBJB//8DcSAVbEEQdWogA0EMaygCACISQRB1IA1saiASQf//A3EgDWxBEHVqIANBEGsoAgAiEkEQdSAJbGogEkH//wNxIAlsQRB1akEDdUEBakEBdWoiEjYCACAbIARBAnRqIBJBBnQ2AgAgBEEBaiEEIANBBGohAyAGQQFqIgYgBSgC5FciCEgNAAsMAQsgCEECdCIDBEAgCiATIAP8CgAACyAFKALkVyEICwJAIAUoAuhXQRBHBEAgCEEATA0BIAcoAsAQIgNBEHUhDSAHKAK8ECIJQRB1IRAgBygCuBAiHEEQdSEVIAcoArQQIiBBEHUhFiAHKAKwECIhQRB1IRIgKigCACEGIAPBIRggCcEhHyAcwSEcICDBISAgIcEhIUEAIQkDQCAJQQJ0IgMgB0HQEmpqIAMgCmooAgAgBkEQdSAhbCAGQf//A3EgIWxBEHVqIAMgGWoiAygCOCIGQRB1IBJsaiAGQf//A3EgEmxBEHVqIAMoAjQiBkEQdSAgbGogBkH//wNxICBsQRB1aiADKAIwIgZBEHUgFmxqIAZB//8DcSAWbEEQdWogAygCLCIGQRB1IBxsaiAGQf//A3EgHGxBEHVqIAMoAigiBkEQdSAVbGogBkH//wNxIBVsQRB1aiADKAIkIgZBEHUgH2xqIAZB//8DcSAfbEEQdWogAygCICIGQRB1IBBsaiAGQf//A3EgEGxBEHVqIAMoAhwiBkEQdSAYbGpqIAZB//8DcSAYbEEQdWogAygCGCIGQRB1IA1saiAGQf//A3EgDWxBEHVqIgY2AgAgAyAGQQR0IgY2AkAgCUEBaiIJIAhHDQALDAELIAhBAEwNACAHKALMECIDQRB1IQ0gBygCyBAiCUEQdSEQIAcoAsQQIiJBEHUhFSAHKALAECIjQRB1IRYgBygCvBAiJEEQdSESIAcoArgQIiVBEHUhGCAHKAK0ECImQRB1IR8gBygCsBAiJ0EQdSEcICooAgAhBiADwSEgIAnBISEgIsEhIiAjwSEjICTBISQgJcEhJSAmwSEmICfBISdBACEJA0AgCUECdCIDIAdB0BJqaiADIApqKAIAIAZBEHUgJ2wgBkH//wNxICdsQRB1aiADIBlqIgMoAjgiBkEQdSAcbGogBkH//wNxIBxsQRB1aiADKAI0IgZBEHUgJmxqIAZB//8DcSAmbEEQdWogAygCMCIGQRB1IB9saiAGQf//A3EgH2xBEHVqIAMoAiwiBkEQdSAlbGogBkH//wNxICVsQRB1aiADKAIoIgZBEHUgGGxqIAZB//8DcSAYbEEQdWogAygCJCIGQRB1ICRsaiAGQf//A3EgJGxBEHVqIAMoAiAiBkEQdSASbGogBkH//wNxIBJsQRB1aiADKAIcIgZBEHUgI2xqIAZB//8DcSAjbEEQdWogAygCGCIGQRB1IBZsaiAGQf//A3EgFmxBEHVqIAMoAhQiBkEQdSAibGogBkH//wNxICJsQRB1aiADKAIQIgZBEHUgFWxqIAZB//8DcSAVbEEQdWogAygCDCIGQRB1ICFsaiAGQf//A3EgIWxBEHVqIAMoAggiBkEQdSAQbGogBkH//wNxIBBsQRB1aiADKAIEIgZBEHUgIGxqaiAGQf//A3EgIGxBEHVqIAMoAgAiBkEQdSANbGogBkH//wNxIA1sQRB1aiIGNgIAIAMgBkEEdCIGNgJAIAlBAWoiCSAIRw0ACwsCQCAFKALkVyIGQQBMDQAgEUEPdUEBakEBdSENIBHBIQlBACEDIAZBBE8EQCAGQfz///8HcSEDIA39ESFAIAn9ESE/QQAhCANAIA8gCEEBdGogB0HQEmogCEECdGr9AAQAIj5BEP2sASA//bUBID4gQP21Af2uASA+/Qz//wAA//8AAP//AAD//wAA/U4gP/21AUEQ/awB/a4BQQn9rAEiPv0MAQAAAAEAAAABAAAAAQAAAP1OID79DAEAAAABAAAAAQAAAAEAAAD9UUEB/awB/a4B/QwAgP//AID//wCA//8AgP///bgB/Qz/fwAA/38AAP9/AAD/fwAA/bYBID79DQABBAUICQwNAAEAAQABAAH9WwEAACAIQQRqIgggA0cNAAsgAyAGRg0BCwNAIA8gA0EBdGpB//8BQYCAfiAHQdASaiADQQJ0aigCACIRQRB1IAlsIA0gEWxqIBFB//8DcSAJbEEQdWpBCXVBAWpBAXUiESARQYCAfkwbIhEgEUH//wFOGzsBACADQQFqIgMgBkcNAAsLIBkgGSAGQQJ0IglqIgP9AAIA/QsCACAZIAP9AAIw/QsCMCAZIAP9AAIg/QsCICAZIAP9AAIQ/QsCECAPIAZBAXRqIQ8gCSAKaiEKIAkgE2ohEyALQQFqIgtBBEcNAAsgBSgC4FdBAXQiAwRAIBcgAyAoaiAD/AoAAAsgBSAHQYgPaiAXQQAQNSAFQQA2AoxqIAcoAqQQIQMgBUEANgKsWCAFIAM2ApBqCyAUQQF0IgMEQCAFQbjIAGogFyAD/AoAAAsCQCAFKAKMagRAIAVB0OoAaiAFQdTqAGpBACEDQQAhBCAXQQJxBEBBASEEIBcuAQAiAyADbCEDCyAUQQFrIQkCfwNAQQAgBCAJTg0BGiAEQQF0IQYgBEECaiEEIAMgBiAXaigCACIGQRB1IgsgC2xqIAbBIgMgA2xqIgNBAE4NAAsgA0ECdiEDQQILIQYgBCAJSARAA0AgAyAXIARBAXRqKAIAIgvBIg8gD2wgC0EQdSILIAtsaiAGdmoiA0ECdiADIANBAEgiCxshAyAGQQJqIAYgCxshBiAEQQJqIgQgCUgNAAsLIAQgCUYEQCADIBcgCUEBdGouAQAiAyADbCAGdmohAwsgBiAGQQJqIANBgICAgARJIgQbNgIAIAMgA0ECdiAEGzYCACAFQQE2AsRqDAELAkAgBSgCxGpFDQBBACEDQQAhCCAXQQJxBEAgFy4BACIDIANsIQhBASEDCyAUQQFrIQYCfwNAQQAgAyAGTg0BGiADQQF0IQQgA0ECaiEDIAggBCAXaigCACIEQRB1IgkgCWxqIATBIgQgBGxqIghBAE4NAAsgCEECdiEIQQILIQQgAyAGSARAA0AgCCAXIANBAXRqKAIAIgnBIgogCmwgCUEQdSIJIAlsaiAEdmoiCUECdiAJIAlBAEgiCRshCCAEQQJqIAQgCRshBCADQQJqIgMgBkgNAAsLIAMgBkYEQCAIIBcgBkEBdGouAQAiAyADbCAEdmohCAsgCCAIQQJ2IAhBgICAgARJIgMbIQgCQCAEIARBAmogAxsiAyAFKALUaiIESgRAIAUgBSgC0GogAyAEa3U2AtBqDAELIAMgBE4NACAIIAQgA2t1IQgLIAggBSgC0GoiA0wNACAFIAMCfyADQYCABE8EQCADQRB2IQQCfyADQYCAgAhPBEAgA0GAgICAAU8EQCAEwUEMdSEEQQAMAgsgBEEIdiEEQQQMAQsgBCAEQQR2IANBgIDAAEkiAxshBEEMQQggAxsLIQMgAyAEQQhxRXIgBEEMcQ0BGiADQQJyIARBAnENARogA0EDcgwBCwJ/QRAgA0UNABoCfyADQYACTwRAIANBgCBPBEAgA8FBDHUhBEEADAILIANBgP4DcUEIdiEEQQQMAQsgAyADQfD/A3FBBHYgA0EQSSIDGyEEQQxBCCADGwshAyADIARBCHFFciAEQQxxDQAaIANBAnIgBEECcQ0AGiADQQNyC0EQagsiBEEBa3QiBjYC0GpBACEDIAZBASAIQRkgBGsiBEEAIARBAEobdSIEIARBAUwbbSIEQQBKBEACfwJAAkAgBEGAgARPBEAgBEEQdiEDAn8gBEGAgIAITwRAIARBgICAgAFPBEAgA0EMdiEDQQAMAgsgA0EIdiEDQQQMAQsgAyADQQR2IARBgIDAAEkiBhshA0EMQQggBhsLIQYgA0EMcUUNASADQQhxRSAGciEDDAILAn8gBEGAAk8EQCAEQYAgTwRAIATBQQx1IQNBAAwCCyAEQYD+A3FBCHYhA0EEDAELIAQgBEHw/wNxQQR2IARBEEkiBhshA0EMQQggBhsLIANBDHEEfyADQQhxRQVBAkEDIANBAnEbC3IiBkEQciIDQRhJDQEgBCAGQQhrdAwCC0ECQQMgA0ECcRsgBnIhAwsgBCADQQhqdwshBEGAgAJBhukCIANBAXEbIANBAXZ2IgMgBEH/AHFsQdUBbEEQdiADaiEDC0GAICADayAUbSEEIBRBAEwNAEEAIQggFEEBRwRAIBRBAXEgF0ECaiEJIBRB/v///wdxIQoDQCAXIAhBAXQiDGoiCyADIAsuAQBsQQx2OwEAIAkgDGoiDEGAICADIARqIgMgA0GAIE4bIgMgDC4BAGxBDHY7AQBBgCAgAyAEaiIDIANBgCBOGyEDIAhBAmoiCCAKRw0AC0UNAQsgFyAIQQF0aiIEIAMgBC4BAGxBDHY7AQALIAVBADYCxGoLIAUoAthXIgogBSgCiGpHBEBB//8BIAUoAuhXIgRBAWptIQYCQCAEQQBMDQAgBUGA6QBqIQlBACEIQQAhAyAEQQRPBEAgBEH8////B3EhAyAG/REiP/0MAAAAAAEAAAACAAAAAwAAAP21ASE+IAZBAnT9ESFAA0AgCSAIQQJ0aiA+ID/9rgH9CwIAID4gQP2uASE+IAhBBGoiCCADRw0ACyADIARGDQEgAyAGbCEICwNAIAkgA0ECdGogBiAIaiIINgIAIANBAWoiAyAERw0ACwsgBSAKNgKIaiAFQoCAgICAkJ4YNwKAagsgBUGA2gBqIQYCQAJAAkACQAJAIAUoAoxqBEAgBSgCgGohBAwBCyAFKAL0WQ0BAkAgBSgC6FciBEEATA0AIAVBgOkAaiEJIAVB7NcAaiEKQQAhAyAEQQRPBEAgBEH8////B3EhA0EAIQgDQCAJIAhBAnQiDGoiCyAKIAxq/QACACAL/QACACI+/bEBIj9BEP2sAf0M3D8AANw/AADcPwAA3D8AAP21ASA+/a4BID/9DP//AAD//wAA//8AAP//AAD9Tv0M3D8AANw/AADcPwAA3D8AAP21AUEQ/a0B/a4B/QsCACAIQQRqIgggA0cNAAsgAyAERg0BCwNAIAkgA0ECdCIMaiILIAogDGooAgAgCygCACIMayILQRB1Qdz/AGwgDGogC0H//wNxQdz/AGxBEHZqNgIAIANBAWoiAyAERw0ACwsgBygCpA8hCiAHKAKgDyEDIAcoApwPIQQgBygCmA8hCSAFKALkVyIMQQxsIgsEQCAGIAxBAnRqIAYgC/wKAAALIAUoAuRXIgxBAnQiCwRAIAYgBSAMQQNBAiAEIAlBACAJQQBKGyIPSiITIAMgBCAPIBMbIg9KIhMbIAogAyAPIBMbShtsQQJ0akG4KmogC/wKAAALIAUgCiADIAQgCSAFKAKAaiIDayIEQRB1QZokbCADaiAEQf//A3FBmiRsQRB2aiIDayIEQRB1QZokbCADaiAEQf//A3FBmiRsQRB2aiIDayIEQRB1QZokbCADaiAEQf//A3FBmiRsQRB2aiIDayIEQRB1QZokbCADaiAEQf//A3FBmiRsQRB2aiIENgKAaiAFKAKMakUNAQtB/wEhCANAIAgiA0EBdiEIIAMgFEoNAAsgBSgChGohCiAUBEAgBEEPdUEBakEBdSEMIATBIQRBACEIA0AgB0GwFmogCEEBdGpB//8BQYCAfiAGIApBtYjO3QBsQevG5bADaiIKQRh2IANxQQJ0aigCACIJQRB1IARsIAkgDGxqIAlB//8DcSAEbEEQdWpBCXVBAWpBAXUiCSAJQYCAfkwbIgkgCUH//wFOGzsBACAIQQFqIgggFEcNAAsLIAUgCjYChGogB0GQEmogBUGA6QBqIAUoAuhXIgkQHwJAIAlBEEYEQCAUQQBMDQQgBSgCwGkhAyAFKALEaSERIAUoAshpIQogBSgCzGkhDSAFKALQaSEQIAUoAtRpIRkgBSgC2GkhFSAFKALcaSEEIAUoAuBpIQkgBSgC5GkhEyAFKALoaSEGIAUoAuxpIQsgBSgC8GkhDyAFKAL0aSEMIAUoAvhpIRsgBSgC/GkhKCAHLgGsEiEqIAcuAagSIRggBy4BpBIhHyAHLgGgEiEcIAcuAZwSISAgBy4BmBIhISAHLgGUEiEiIAcuAZASISMgBy4BkhIhJCAHLgGWEiElIAcuAZoSISYgBy4BnhIhJyAHLgGiEiErIAcuAaYSISwgBy4BqhIhLSAHLgGuEiEuQQAhCANAAn8gB0GwFmogCEEBdGoiPS4BAEEKdCIvIBtBEHUgJGwgKCIWQRB1ICNsaiAWQf//A3EgI2xBEHVqIBtB//8DcSAkbEEQdWogDyISQRB1ICVsaiAMIg9BEHUgImxqIBJB//8DcSAlbEEQdWogDEH//wNxICJsQRB1aiAGIgxBEHUgJmxqIAsiBkEQdSAhbGogDEH//wNxICZsQRB1aiAGQf//A3EgIWxBEHVqIAkiC0EQdSAnbGogEyIJQRB1ICBsaiALQf//A3EgJ2xBEHVqIAlB//8DcSAgbEEQdWogFSITQRB1ICtsaiAEIhVBEHUgHGxqIBNB//8DcSArbEEQdWogBEH//wNxIBxsQRB1aiAQQRB1ICxsaiAZQRB1IB9saiAQQf//A3EgLGxBEHVqIBlB//8DcSAfbEEQdWogCkEQdSAtbGogDUEQdSAYbGogCkH//wNxIC1sQRB1aiANQf//A3EgGGxBEHVqIANBEHUgLmxqIBFBEHUgKmxqIANB//8DcSAubEEQdWogEUH//wNxICpsQRB1aiIDaiIEQQBOBEBBgICAgHggBCADIC9xQQBIGwwBC0H/////ByAEIAMgL3JBAE4bCyEDID1B//8BQYCAfiADQQl1QQFqQQF1IgQgBEGAgH5MGyIEIARB//8BThs7AQBB////P0GAgIBAIAMgA0GAgIBATBsiAyADQf///z9OG0EEdCEoIBEhAyAKIREgDSEKIBAhDSAZIRAgEyEZIAshBCAMIRMgEiELIBshDCAWIRsgCEEBaiIIIBRHDQALIAUgFjYC+GkgBSAoNgL8aSAFIAw2AvRpIAUgDzYC8GkgBSALNgLsaSAFIAY2AuhpIAUgEzYC5GkgBSAJNgLgaSAFIAQ2AtxpIAUgFTYC2GkgBSAZNgLUaSAFIBA2AtBpIAUgDTYCzGkgBSAKNgLIaSAFIBE2AsRpIAUgAzYCwGkMAQsCQCAJQQF1IgZBAEwNAEEAIQMgBkEMa0H0/wFNBEAgBkH8/wNxIQNBACEIA0AgB0HQEmogCEECdGogB0GQEmogCEEQdEEOdWr9AAQAIj4gPv0NAgMAAQYHAAEKCwABDg8AAUEQ/asBID4gPv0NAAEEBQgJDA0AAQABAAEAAf2pAf1Q/QsEACAIQQRqIgggA0cNAAsgAyAGRg0BCyADQQFyIQQgCUECcQRAIAdB0BJqIANBAnRqIAdBkBJqIANBEHRBDnVqKAIANgIAIAQhAwsgBCAGRg0AA0AgB0HQEmoiBCADQQJ0aiAHQZASaiIKIANBEHRBDnVqKAIANgIAIAQgA0EBaiIMQQJ0aiAMQRB0QQ51IApqKAIANgIAIANBAmoiAyAGRw0ACwsgFEEATA0DIAlBAmshDSAHQdASaiAGQQFrIhBBAnRqKAIAIgRBEHUhDyAFQcDpAGoiDCAJQQFrIhlBAnRqIhsoAgAhAyAEwSETQQAhCgNAQQAhCUEAIQggBkECTgRAA0AgB0HQEmogCEECdGooAgAhESAMIBkgCEEQdEEPdUEBciIEa0ECdGoiFSgCACELIBUgAzYCACAMIA0gBGtBAnRqIhUoAgAgFSALNgIAIAkgEcEiFSADQRB1bGogEUEQdSIJIAtBEHVsaiAVIANB//8DcWxBEHVqIAtB//8DcSAJbEEQdWohCSEDIAhBAWoiCCAQRw0ACwsgDCgCACEEIAwgAzYCAAJ/IBMgA0EQdWwgCWogBEEQdSAPbGogEyADQf//A3FsQRB1aiAEQf//A3EgD2xBEHVqIgMgB0GwFmogCkEBdGoiCy4BAEEKdCIEaiIJQQBOBEBBgICAgHggCSADIARxQQBIGwwBC0H/////ByAJIAMgBHJBAE4bCyEDIAtB//8BQYCAfiADQQl1QQFqQQF1IgQgBEGAgH5MGyIEIARB//8BThs7AQAgG0H///8/QYCAgEAgAyADQYCAgEBMGyIDIANB////P04bQQR0IgM2AgAgCkEBaiIKIBRHDQALC0EAIQMgFEEITwRAIBRBeHEhA0EAIQgDQCAXIAhBAXQiBGoiBiAG/QABACAHQbAWaiAEav0ABAD9jwH9CwEAIAhBCGoiCCADRw0ACyADIBRGDQILA0AgFyADQQF0IgRqIgZBgIB+Qf//ASAGLgEAIAdBsBZqIARqLgEAaiIEIARB//8BThsiBCAEQYCAfkwbOwEAIANBAWoiAyAURw0ACwwBCyAFKALoV0ECdCIDRQ0AIAVBwOkAakEAIAP8CwALIAUoAsxXIQYgBSgCyFchCiAUQQBMBEAgBiEEDAILIAUoAtRXIQNBACEIQQAgBSgC0FciBC8BAmvBIQlBACAELwEAa8EhDANAIAMuAQIhCyADLgEEIQ8gFyAIQQF0aiIEQf7/AUH//30gBC4BACIEIAMuAQBsIApqIgpBDHVBAWpBAXUiEyATQf//fUwbIhMgE0H+/wFOG0EBajsBACAEIAtsIAZqIApBEHUiBiAMbCAKQf//A3EiCyAMbEEQdWpBA3RqIQogBCAPbCAGIAlsIAkgC2xBEHVqQQN0aiIEIQYgCEEBaiIIIBRHDQALDAELIAUoAsxXIQQgBSgCyFchCgsgBSAENgLMVyAFIAo2AshXIA4gFDsBDiAFIAcoApQPNgK4VyAHQfAdaiQAAkAgDigC3NEBRQ0AAkAgBSgCsFhBAEwEQCAFKAK0WCEDDAELIAUoArRYIQMgBSgCwFhBAUcNACADQQRKDQAgBUEBNgK8WAwBCyAFIAM2ArhYIAVBADYCvFggBSgC9FlBAUcNAAJAAkACQCAFKALAWA4EAAMBAgMLIAUgBSgC+FkiA0EBajYC+FkgA0EKSA0CIAVBADYC/FkMAgsgBUKAgICAEDcC+FkMAQsgBUKAgICAIDcC+FkLIDlFBEACQCABIAUoAthXIgNB6AdsRwRAIA4uAQ4iBEEBdCIGBEAgDkHQswFqIBcgBvwKAAALAkAgAyA7RgRAIAUoAtxXIAFGDQELIDYgA8FB6AdsIAEQKhoLIDYgHiAOQdCzAWogBBAlGiAOIAEgDi4BDmwgBSgC2FdB6AdsbTsBDgwBCyABIDxODQAgDi4BDkEBdCIDRQ0AIB4gFyAD/AoAAAsgBSABNgLcVyAFKAK8WCE1C0EAIB1BAWogHUEESiIDGyEdQQAgDi4BDiIEIClqIAMbISkgDkEQaiIGIB4gBEEBdGogAxshHiA1DQALIA4gBiApwSIGQQF0ECsgDi8BnJYBIA4vAZqWAWpB//8DcSIDQaYdTQRAIA4uAZiWASEEIAMEQCAOQaCWAWoiCSAEIAlqIAP8CgAACyAOIA4oAZqWASIdNgKYlgEgMiAEayEyIAYgOG0hKSAxQQFqITEgMyEeDAELCyAFEB5BAAwBCyAFEB4gKSAxbAsgDigCBCEBIA4gDigCACIANgIUIA4gASAAazYCECAOQcASIA5BEGoQCTYCECAOQQA2AqCWAQJAQezoAS0AAEEBcQRAQejoASgCACEeDAELQQJBpA9BABAHIR5B7OgBQQE6AABB6OgBIB42AgALIB4gAigCBCAOQaCWAWogDkEQahAI/AMhASAOKAKglgEiAgRAIAIQBgsgAUEJTwRAIAEQAwsgAARAIAAQHgsgDkHg0QFqJAALxyEBK38jAEHA3ABrIggkACAIQQA2AgwgCEIANwIEIAFBgPcCTQRAIAAsAAshBSAAKAIEIAAoAgAhByAIQQRqQeQOQQoQK0GkswEQOyIDQQE2Apx3IANCjKGMgMCRxAE3AsyYASADQgA3Arh1IAP9DABkAAAAZAAAAGQAAABkAAD9CwLgdSAD/QwyAAAAGQAAABAAAAAMAAAA/QsClHYgA0EPNgKkdiAD/Qy4jQYAcRsNAOF6FACBThsA/QsChHYgA/0MiBMAAMQJAABABgAAsAQAAP0LAvR1IANBgIAENgKYdSADQYCABDYC3EIgA0HA9QBq/QwAAAAAAAAAAAAAAAAAAAAA/QsCACADQdD1AGr9DAAAAAAAAAAAAAAAAAAAAAD9CwIAIANB8PUAakEANgIAIAUgBUEASCIFGyIWQQBKBEAgByAAIAUbIhcgFmohHEEYIAFB6AduIgBBwLsBIAEgAUHAuwFOGyIOQQp2QQFqIg8gACAPSBsiGCAYQRhOGyEdIANBqPcAaiENIANBrI8BaiEZIANB2JgBaiEeIANBgP8AaiEfIANBqBBqISAgAUEybSIKQegHbCEUIApB5ABsIRogCkEBdCEhQeADIAogCkHgA04bIhBBCmwhIiAIQYDVAGogEEEBayIRQQF0aiEjIAFBv7sBSiEkIA5B//wASiElIANBjI8BaiEmIANBhIcBaiEnIANBzKEBaiESIAFBwT5IISggAUGA2ABIISkgAUGA+ABIISogAUGAuAFIISsgASAPQegHbCIAIAAgAUsbQcC7AUchLCABQTJIIS0gFyEAA0AgISIMIBwgAGsiBUsEQCAIQRBqQQBBgMsA/AsAIAUhDAsgDARAIAhBEGogACAM/AoAAAsgCEHiCTsB/lQCQAJAICRFBEAgAUHAPkYNASABQeDdAEYNASABQYD9AEYNAQwCCyABQcPYAkwEQCABQcC7AUYNASABQYD6AUYNAQwCCyABQYD3AkYNACABQcTYAkcNAQsCQCAlRQRAIA5BwD5GDQEgDkHg3QBGDQEMAgsgDkHAuwFGDQAgDkGA/QBHDQELIANBADYClI8BIAMgDzYCxHYgAyABNgK8diAaIAFuIhMgAWwgGkcNACAUIAFuIQYCQAJ/IAMoAqB3BEAgASADKALAdkYNAiADKALIdiIFQQBMDQIgAyAFEEgMAQsgHSEFAkAgAygCyHYiBEUNACAYIQUgBMFB6AdsIAFKDQAgBCAPSg0AAkAgKARAIAQhBQwBCyADIAMoAqCPASADKALodkHEjQIgAygCqI8Ba2xqIgVBH3UgBXE2AqCPASADKALgkAEEQCAEIQUMAQsCQCADKAKwdSIJRQRAIAVBgfnYcU4EQEEAIQcgBCIFIAMoAoiRAWxBGEcNAgsgA0IBNwKwdUEBIQcgBCEFDAELQQEhByAJQYABSARAIAQhBQwBCyAEIQUgAygCtHUNAEEAIQcgA0EANgKgjwEgA0EANgKwdUEQQQxBCCAEQRBGGyAEQRhGGyEFCyAEQegHbCABTg0AIAMoAqSPAUHEjQJKDQAgAygCiJEBIARsQQ9KDQACQAJAAkACQCAEQQhrDgkCBAQEAQQEBAAECyAHICtyRQ0CDAMLIAcgKnJFDQEMAgsgByApcg0BCyADQQA2AqCPASADQQE2ArR1QQxBEEEYIARBDEYbIARBCEYbIQULIAMoArR1QQFHDQAgAygCsHVBgAJIDQAgAygC4JABDQAgA0IANwKodSADQQA2ArB1C0F9IQkgAyAFEEghCwJAAkAgBkE7TARAIAZBFEYNASAGQShGDQEMAgsgBkE8Rg0AIAZB5ABGDQAgBkHQAEcNAQtBACEJIAYgAygC6HZGDQAgAyAGNgLodiAmQQA2AgAgJ0EANgIACyAFIAMoAsh2RwRAIB9BAEGQEPwLACADQgA3Aqh1ICBBAEG8wQD8CwAgHkEAQeQI/AsAIANBADYCkI8BIANBADYC8H4gA0IANwLofiADQQA2AuR2IAMgAygCtHVBAUY2ArB1IBL9DAAAAAAAAAAAAAAAAAAAAAD9CwIwIBL9DAAAAAAAAAAAAAAAAAAAAAD9CwIgIBL9DAAAAAAAAAAAAAAAAAAAAAD9CwIQIBL9DAAAAAAAAAAAAAAAAAAAAAD9CwIAIANB5AA2AryhASADQQE2Apx3IANBATYCrHYgA0HkADYCtHYgA0EBNgLUmAEgA0GAwQFBsMEBIAVBCEYiBBs2Avx+IANB6MABQZjBASAEGzYC+H4gA0EKQRAgBBs2AoR3IAMgBTYCyHYgA0GAgAQ2Aph1IANBgIAENgLcQiADQeQANgLMQiADIAXBIgRBEmw2AsihASADIARBA2w2AsShASADIAVBEHRBD3U2Ath2IAMgBEEFbDYC1HYgAyAEQRRsNgLQdiADIARBGGw2AsChAUGowwEhBkH/////ByEHQQQhBAJAAkACQAJAIAVBDGsODQECAgIAAgICAgICAgMCC0Gw7QAhBkGw6gEhB0EFIQQMAgtBkM4AIQZB0IwBIQdBBiEEDAELQQAhBkGw7QAhB0EIIQQLIAMgBjYCqI8BIAMgBzYCpI8BIAMgBDYCgLMBIANBATYCzHYLIAkgC2ohByAD/QwCAAAAEAAAADOzAAAAAAAA/QsCiHcgA/0MAgAAAAQAAAABAAAAEAAAAP0LAvR2IANBEDYCmHcgAyAFQQVsNgLcdiADIAVB1wdsNgKkdyADIAVBD2w2AuB2IANBECADKAKEdyIEIARBEE4bNgKMdwJAIAMoAuR2QcSNAkYNACADQcSNAjYC5HZBgKYBIQYCQAJAAkACQCAFQQhrDgkDAgICAAICAgECC0GgpgEhBgwCC0HApgEhBgwBC0HgpgEhBgsgAwJ/QQEgBigCBCIFQcSNAk4NABpBAiAGKAIIIgVBw40CSg0AGkEDIAYoAgwiBUHDjQJKDQAaQQQgBigCECIFQcONAkoNABpBBSAGKAIUIgVBw40CSg0AGkEGIAYoAhgiBUHDjQJKDQAaIAYoAhwiBUHDjQJMDQFBBwtBAnQiBEGApwFqKAIAIARB/KYBaigCACIJa0GA4oYBIAQgBmpBBGsoAgAiBEEGdGsgBSAEa21sIAlBBnRqNgKEswELIANBADYC7HYgA0KAgICAgAE3ApiPASADQQA2AqCzASADQQA2AtiQASADQQE2AqB3QXlBACADKAKUjwFBAUsbIAdqCw0BCyAUIAMoAuh2IAFsSg0AAkAgLA0AIAMoAoSRAQ0AIAMoAoiRAQ0AIAMoAuiQASEJIAMoAuSQASEGQQAhBQJAIC0EQCADIAk2AuiQASADIAY2AuSQASADKAL4kAEhByADKAL0kAEhBgwBCwNAIAVBAXQiBCAIQYDVAGpqQf7/AUH//30gCEEQaiAEai4BACIHQb8EbCILIAZqIgRBDHVBAWpBAXUiBiAGQf//fUwbIgYgBkH+/wFOG0EBajsBACAHQcx4bCAJaiAEQRB1IgdB643//wFsIARB//8DcSIEQeuNf2xBEHVqQQN0aiEGIAdBrMr//wFsIARBrEpsQRB1akEDdCALaiIEIQkgBUEBaiIFIBBHDQALIAMgBDYC6JABIAMgBjYC5JABIAMoAvCQASEJIAMoAuyQASEGQQAhBQNAIAhBgNUAaiAFQQF0aiIEQf7/AUH//30gBC4BACIHQb8EbCILIAZqIgRBDHVBAWpBAXUiBiAGQf//fUwbIgYgBkH+/wFOG0EBajsBACAHQaN+bCAJaiAEQRB1IgdBrZv//wFsIARB//8DcSIEQa2bf2xBEHVqQQN0aiEGIAdB18b//wFsIARB10ZsQRB1akEDdCALaiIEIQkgBUEBaiIFIBBHDQALIAMgBDYC8JABIAMgBjYC7JABIAMoAviQASEJIAMoAvSQASEGQQAhBQNAIAhBgNUAaiAFQQF0aiIEQf7/AUH//30gBC4BACIHQb8EbCILIAZqIgRBDHVBAWpBAXUiBiAGQf//fUwbIgYgBkH+/wFOG0EBajsBACAHQegAbCAJaiAEQRB1IgdBvqX//wFsIARB//8DcSIEQb6lf2xBEHVqQQN0aiEGIAdBmcL//wFsIARBmUJsQRB1akEDdCALaiIHIQkgBUEBaiIFIBBHDQALCyADIAc2AviQASADIAY2AvSQAUEAIQlBACEFQQAhBgJAA0AgBSARTg0BIAVBAXQgBUECaiEFIAhBgNUAamooAgAiBEEQdSIHIAdsIAZqIATBIgQgBGxqIgZBAE4NAAtBAiEJIAZBAnYhBgsgBSARSARAA0AgCEGA1QBqIAVBAXRqKAIAIgTBIgcgB2wgBEEQdSIEIARsaiAJdiAGaiIEQQJ2IAQgBEEASCIEGyEGIAlBAmogCSAEGyEJIAVBAmoiBSARSA0ACwsgBSARRgRAICMuAQAiBSAFbCAJdiAGaiEGCyADKAL8kAEhBQJAIAYgBkECdiAGQYCAgIAESSIEGyAiIAkgCUECaiAEG3ZKBEAgAyAFIApqIgU2AvyQASAFQaE4SA0BIANBATYChJEBDAILIAMgBSAKayIFQQAgBUEAShs2AvyQAQsgAygCgJEBQZn1AEgNACADQQE2AoiRAQsgCEEAOwGAVSATQQpsIRMgAygC0HYgAygC6H4iBGshBQJAIAMoAsh2IgfBQegHbCABRwRAIBkgDSAEQQF0aiAIQRBqIAUgByATbCIEIAQgBUobIgUgAWwgB0HoB2xtIgQQJRoMAQsgBSAKIAUgCkgbIgVBAXQiBwRAIA0gBEEBdGogCEEQaiAH/AoAAAsgBSEECyADIAMoAuh+IAVqIgU2Auh+IAgCf0EAIAUgAygC0HZIDQAaIAggCC8B/lQ7AYBVIAMgCEGQywBqIAhBgNUAaiANEEcgA0EANgKgdyADQQA2Auh+IAogBGsiBgRAIAhBEGogBEEBdGohCQNAIAMoAtB2IQUCQCADKALIdiIEwUHoB2wgAUYEQCAFIAYgBSAGSBsiB0EBdCIERQRAIAchBAwCCyANIAkgBPwKAAAgByEEDAELIBkgDSAJIAUgBCATbCIHIAUgB0gbIgcgAWwgBEHoB2xtIgQQJRogAygC0HYhBQsgAyADKALofiAHaiIHNgLofiAILwGAVSILIAUgB0oNAhogBiAEayEGIAhB/tQAaiEFIARBAXQgCWohCSADIAhBkMsAaiALBH8gBQUgCCAILwH+VDsBgFUgCEGA1QBqCyANEEcgA0EANgKgdyADQQA2Auh+IAYNAAsLIAgvAYBVCzsB/lQgAygC2JABRQ0AIAMoAtyQAUUNACAIQQA7Af5UCyAAIAxqIQAgFCABbiIFIAogFWoiFUHoB2wgAW1GBEAgCEEEaiIEIAhB/tQAakECECsgBCAIQZDLAGogCC4B/lQQKyAbQQFqIRtBACEVCyAAIBdrIBZIDQALIAUgG2whDAsgAxAeIAgoAgQhBCAIKAIIIQULIAggBDYCFCAIIAUgBGs2AhAgCEHAEiAIQRBqEAk2AhAgCEEANgKQSwJAQezoAS0AAEEBcQRAQejoASgCACEBDAELQQJBpA9BABAHIQFB7OgBQQE6AABB6OgBIAE2AgALIAEgAigCBCAIQZDLAGogCEEQahAI/AMhACAIKAKQSyIBBEAgARAGCyAAQQlPBEAgABADCyAEBEAgBBAeCyAIQcDcAGokACAMC/ABAQR/IwBBIGsiBCQAIAEoAgAiBUH4////B0kEQAJAAkAgBUELTwRAIAVBB3IiB0EBahAtIQYgBCAHQf////8HazYCHCAEIAY2AhQgBCAFNgIYDAELIAQgBToAHyAEQRRqIQYgBUUNAQsgBUUNACAGIAFBBGogBfwKAAALIAUgBmpBADoAACAEQfzoATYCDCAEIAM2AhAgA0EJTwRAIAMQECADEAMLIARBFGogAiAEQQxqIAARAgAgBCgCECIBQQlPBEAgARADIARBADYCEAsgBCwAH0EASARAIAQoAhQQHgsgBEEgaiQADwtB7wgQRgALwQEAQeDoAUEBNgIAQeToAUEANgIAQa0JQQRB8A5BnA9BAkEDQQBBABACQbkJQQRB8A5BnA9BAkEEQQBBABACQYAPQcUJEAVB5OgBQfDoASgCADYCAEHw6AFB4OgBNgIAQfToAUEPNgIAQfjoAUEANgIAEERB+OgBQfDoASgCADYCAEHw6AFB9OgBNgIAQbjpAUGAwAA2AgBBsOkBQcDrBTYCAEGU6QFBKjYCAEHc6QFBoOoBNgIAQbTpAUGAgAQ2AgALC/TZATcAQYAIC/YNdW5zaWduZWQgc2hvcnQAdW5zaWduZWQgaW50AGZsb2F0AHVpbnQ2NF90AHZlY3RvcgB1bnNpZ25lZCBjaGFyAHN0ZDo6ZXhjZXB0aW9uAGJvb2wAdW5zaWduZWQgbG9uZwBzdGQ6OndzdHJpbmcAYmFzaWNfc3RyaW5nAHN0ZDo6c3RyaW5nAHN0ZDo6dTE2c3RyaW5nAHN0ZDo6dTMyc3RyaW5nAGRvdWJsZQBzaWxrX2VuY29kZQBzaWxrX2RlY29kZQAob3V0cHV0OiBVaW50OEFycmF5KSA9PiB2b2lkAGVtc2NyaXB0ZW46Om1lbW9yeV92aWV3PHNob3J0PgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzx1bnNpZ25lZCBzaG9ydD4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8aW50PgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzx1bnNpZ25lZCBpbnQ+AGVtc2NyaXB0ZW46Om1lbW9yeV92aWV3PGZsb2F0PgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzx1aW50OF90PgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzxpbnQ4X3Q+AGVtc2NyaXB0ZW46Om1lbW9yeV92aWV3PHVpbnQxNl90PgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzxpbnQxNl90PgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzx1aW50NjRfdD4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8aW50NjRfdD4AZW1zY3JpcHRlbjo6bWVtb3J5X3ZpZXc8dWludDMyX3Q+AGVtc2NyaXB0ZW46Om1lbW9yeV92aWV3PGludDMyX3Q+AGVtc2NyaXB0ZW46Om1lbW9yeV92aWV3PGNoYXI+AGVtc2NyaXB0ZW46Om1lbW9yeV92aWV3PHVuc2lnbmVkIGNoYXI+AGVtc2NyaXB0ZW46Om1lbW9yeV92aWV3PHNpZ25lZCBjaGFyPgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzxsb25nPgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzx1bnNpZ25lZCBsb25nPgBlbXNjcmlwdGVuOjptZW1vcnlfdmlldzxkb3VibGU+AAIjIVNJTEtfVjMAANhvAACsBwAA2G8AAIAHAAAkcQAAjAcAANQIAAAxM2NhbGxiYWNrX3R5cGUAaXBwaXAAAADUCAAA1AgAAOxwAAC0BwAATlN0M19fMjEyYmFzaWNfc3RyaW5nSWNOU18xMWNoYXJfdHJhaXRzSWNFRU5TXzlhbGxvY2F0b3JJY0VFRUUAAOxwAAD8BwAATlN0M19fMjEyYmFzaWNfc3RyaW5nSXdOU18xMWNoYXJfdHJhaXRzSXdFRU5TXzlhbGxvY2F0b3JJd0VFRUUAAOxwAABECAAATlN0M19fMjEyYmFzaWNfc3RyaW5nSURzTlNfMTFjaGFyX3RyYWl0c0lEc0VFTlNfOWFsbG9jYXRvcklEc0VFRUUAAADscAAAkAgAAE5TdDNfXzIxMmJhc2ljX3N0cmluZ0lEaU5TXzExY2hhcl90cmFpdHNJRGlFRU5TXzlhbGxvY2F0b3JJRGlFRUVFAAAA7HAAANwIAABOMTBlbXNjcmlwdGVuM3ZhbEUAAOxwAAD4CAAATjEwZW1zY3JpcHRlbjExbWVtb3J5X3ZpZXdJY0VFAADscAAAIAkAAE4xMGVtc2NyaXB0ZW4xMW1lbW9yeV92aWV3SWFFRQAA7HAAAEgJAABOMTBlbXNjcmlwdGVuMTFtZW1vcnlfdmlld0loRUUAAOxwAABwCQAATjEwZW1zY3JpcHRlbjExbWVtb3J5X3ZpZXdJc0VFAADscAAAmAkAAE4xMGVtc2NyaXB0ZW4xMW1lbW9yeV92aWV3SXRFRQAA7HAAAMAJAABOMTBlbXNjcmlwdGVuMTFtZW1vcnlfdmlld0lpRUUAAOxwAADoCQAATjEwZW1zY3JpcHRlbjExbWVtb3J5X3ZpZXdJakVFAADscAAAEAoAAE4xMGVtc2NyaXB0ZW4xMW1lbW9yeV92aWV3SWxFRQAA7HAAADgKAABOMTBlbXNjcmlwdGVuMTFtZW1vcnlfdmlld0ltRUUAAOxwAABgCgAATjEwZW1zY3JpcHRlbjExbWVtb3J5X3ZpZXdJeEVFAADscAAAiAoAAE4xMGVtc2NyaXB0ZW4xMW1lbW9yeV92aWV3SXlFRQAA7HAAALAKAABOMTBlbXNjcmlwdGVuMTFtZW1vcnlfdmlld0lmRUUAAOxwAADYCgAATjEwZW1zY3JpcHRlbjExbWVtb3J5X3ZpZXdJZEVFAEGAFgslMHUAAHAXAAAg0f//INH//wBAAABsIgAAQg8AABIGAABNAgAA2wBBsBYLFe0AAACZAAAASQAAAB4AAAAMAAAABwBB0RYLFUAAAJNdAAC9cAAA7XkAALJ9AAAkfwBB8BYL5gG3uAzPn/8cARH+NQEcKF1Pov+cAND/MP1gF2ZH0//8/+0AsfzsCUY5AAAAAAAAAACN0TrPFADTAG/9sALnICc+1P/FAGj/c/0PD9cyAAAAAG8J08yeANn+cP7xBOASIB/WM1bK2v6F/+sC+wcLDZsPaf/J/p4BLwaDCyUP3/97/o8AdQTHCUUOAAAAAAAAAAADQVDJtf4TAEUCjQXyCB0L3nqqYBbaxvIJukXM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AEoJAACKCAAAxgcAAAIHAAA+BgAAeAUAALIEAADqAwAAIgMAAFoCAACSAQAAygAAAAAAAAA2////bv7//6b9///e/P//Fvz//077//+I+v//wvn///74//86+P//dvf//7b2///29f//OPX//3z0///A8///CPP//1Ly//+c8f//6vD//zrw//+M7///4u7//zju//+S7f//8Oz//1Ds//+y6///GOv//4Lq///w6f//YOn//9Lo//9K6P//xOf//0Tn///G5v//TOb//9bl//9k5f//9uT//47k//8o5P//xuP//2rj//8S4///vuL//3Di//8k4v//3uH//57h//9g4f//KOH///bg///G4P//nuD//3jg//9Y4P//PuD//yjg//8W4P//CuD//wLg//8A4P//AEGgtgELlAMeAIwAGgG8ATACcQKOAqUC2wIMAxMDTANbA8ADgAMABMADAATAAzUDVABnAKQA/ABeAboBDgJfApcC2wITA1sDmwObA8ADAATAAwAEAARrA7EAdQB4AKIA5wBAAaoBHQKRAiMDQAPAA4ADAASbAwAEAAQABMADAAQTAbYAkgCQAKYAzwAFAUIBhAHCAQQCRgJ9AsYC+gI1A0ADgAObA94CxAEvAdgAqgCZAJ4AtgDcABIBUQGWAekBQwKpAoADKwOAA8ADmwMABH0AkwCqAMoA6AAJAScBTAFwAZYBuwHjAQgCMwJeAoYCwALjAvUC4wEdAegAyAC+AMEAzgDgAPQACgEhATsBVAFvAYoBqQHOAfABGwIxAl4BYwKsAT8B8gDKALIArAC0AMcA5QAMATkBbAGmAeIBGgJbAqsC4wJKAvUBwgFsATQBCAHnANQAzADMANIA3gDxAAkBJwFGAWoBkQG1AdUBQQEAAAAAAAAAAEIBpwDHAKQA7wCyAJ0A5wAwAbwAiQCZAKsAzAAdASkB7QBmAQBBwrkBC0Dsf///AAAhJabb//8AAP0PzH0Y8f//AADtCE8/br7A9///AACtBuYkGn3I2YT5//8AAFcGShtVVUWxC+e6+v//AEGSugELZrN///8AAO4xEM7//wAA7xKZf+Pt//8AAMQJmUN1u4n3//8AADMHWSijfonYFfv//wAAzQWWG9lTlqnH5m/8//8AAAAA6RLNOTd8A8J97/////8AAAAAAABgH79UdqD92////////wBBgrsBC64BZ3///wAAbzjgxv//AACdGEt/4ef//wAA3gvQSNm2hPX//wAA0gYcKf1+6dcW+///AADSBNgYC1PAqgPpJf3//wAA/ANtEc42Hn4xyNDxTP7//wAAUwNrDRYnyVpdn5TYIfbk/v//AAAAABsI4RvfQgt7hrdj5ej5/////wAAAAAAAOwONC3+WZ2TAcs77////////wAAAAAAAAAA4hq8Qex2LK8V4P//////////AEG6vAELwgJtJ7NZe5ea1P////////////8AAAAAAABEfv//AADgO2HB//8AADIdWH5j4v//AABoD/pLNLGx8f//AAAiCbIts36b0vb4//8AAOIFohsSVdyn7eVO/P//AAADBIoRLzgIfiTHEPET/v//AAD4As4L4CXgWvmhddsV9+P+//8AAEMC0AjZGhVBz3x6vAvoxvpQ////AADQAfcGPRTtL7dexZvy0D7wT/yC////AABuATQFKA85JJlIDn1os1PdmPSD/cv///8AAB4BKQQRDDkbRDcbYYKVG8bG5tj3Q/7J////AAAAAOIB2ge2FKgoLErqd3Kq2dOc7Xf6CP//////AAAAAAAA7gPLDbEe8DnfX7CNu7kz3nfz6vz///////8AAAAAAAAAAEcHVhPqKVRL1XKmoW/Ma+la+f//////////AEGGvwELGtEJehyXONNe8ImgtCHaN/L/////////////AEGsvwELGhYOZSVMSftvHJ1ayBTq////////////////AEHUvwELQQ8TIzNQW92M88Cz5///////////////////AAAAAAAAAwAHAAwAEgAZACEAKgA0AD8ASwBYAGYAdQCFAJYAqAC7AEGgwAEL2ALQk1CQm43oiZuHr4rhhviF4IQrupGvB6YrnamWPp3bk3uR846SqVmsd6gSoL2X8Z1slaOTHY8X507ZXsrJu+yvIL1Rq7amuqAGAAAAgBsAAPARAADADwAAwBAAAOAQAAAGAAAAECMAAEAdAADQGwAAcBwAAJAcAAAKAAAAkEIAAEAnAABgIwAAMCUAAGAlAAAKAAAAgFIAADBFAAAQQwAAAEQAADBEAACkwF4fQB+AwUAfAcEEH0AfgMFAH1XBsx5AH4DBQB/zwR4eQB+AwUAf5mAAANxgAADSYAAAAAAAAMhgAADqYAAA4GAAANZgAAAAAAAAzGAAALh+mnmaeWZmuH4zcwAAgD4AfYC7//8AAAgAAAAMAAAAEAAAABgAAAAAAJKSRqC0rP//AAAAAAAAAABW4S7vlvP//wAAqkeDnIuq//8AAKZY116ziv//AACzFy8c0jL//wBBgsMBC4ICEgAtAF4AtQBAAQcCCQNFBLwFdQdxCbULSQ40EX0UKRg8HMAgwCU9KzQxpDeWPhFGC05pVhlfFmhdcd56h4RWjkaYQqIkrMS1CL/YxxHQkNdI3jbkW+m67WHxaPTq9vr4pfr4+wH90P1t/uH+Mv9q/5D/q/+//8//3f/p//T///8AANYARQLtBEgJUA9uFtAd6SSVK+wxEDgZPhNEBUruT8VVhls5YeZmhGwHcm930HxBgsuHaI0Kk6uYR57KoxupOq49szK4Er3TwXXG98pNz2/TZNdA2w3fyOJj5tPpFO0c8OHyXPWI92X58voz/DL9//2g/hr/b/+n/8r/4f/x////AEGSxQELZjYJEA9vGxA8Qs//5nPwQPUK+M35Cfve+4f8D/1+/dr9HP5Z/pH+vf7k/gT/Iv86/0//Yf9w/3v/h/+Q/5j/oP+o/6//tv++/8X/zP/T/9v/4v/p//H/+P///wAAeg7/IRpLznj//wBBgsYBC4MCwgCLAWACSQNLBG8FvAY5CPAJ5wsoDroQoxPpFo8amR4FI9En9ixuMis4IT5BRHlKuFDsVgZd92KyaC5uZXNTePh8VoFzhVSJAo2FkOWTKpdbmn+dm6Cyo8im3anxrAWwF7Mmti65L7wlvw/C68S2x3DKFs2pzyfSkNTj1iDZSNta3VbfPeEO48rkceYC6H/p5uo47Hbtn+6z77TwoPF78kPz+vOh9Dr1xvVF9rr2JfeI9+P3OPiH+NL4Gflc+Z352/kX+lH6ivrC+vj6Lfti+5b7yfv8+y78YPyR/ML88vwj/VP9g/2y/eL9Ef5A/m/+nf7L/vj+Jf9R/33/qf/U////KwBBksgBC4MDhAAKAZIBHgKuAkYD5QOPBEUFCgbgBskHyAjgCRMLZQzYDW8PLRESEyMVYBfMGWYcMB8pIlAlpSgkLMsvljOBN4c7oT/LQ/5HM0xjUIpUoFigXIZgTWTyZ3Nrzm4EchN1/XfDemh9739agqyE6YYTiS6LPY1Dj0KRPJMzlSmXH5kVmw6dCZ8GoQWjB6UJpw2pEasVrRivGLEVsw+1A7fzuNy6v7ybvnDAPMIBxL3Fccccyb7KWMzqzXLP8tBq0tnTQNWe1vTXQtmI2sXb+9wp3k/fbeCD4ZHil+OU5IrlduZa5zboCOnR6ZLqSev4657sPO3S7WDu5+5o7+LvVvDE8C7xk/H08VHyq/IC81XzpvP080D0ivTS9Bj1XPWf9eH1IfZg9p/23PYY91T3j/fK9wP4Pfh1+K345fgc+VP5ifm/+fT5Kfpe+pP6x/r8+jD7ZPuZ+837Afw1/Gn8nfzR/AX9OP1r/Z39z/0A/jD+Yf6Q/r/+7v4c/0r/d/+l/9L///9AAEGiywELgwRqANUAQQGtARsCiwL+AnQD7QNsBPAEewUNBqkGTgf/B7wIhwliCk0LSwxcDYIOvg8SEYASBxSqFWkXRhlCG1wdlh/vIWgkASe4KY0sfi+KMrA17Dg8PJ4/DkOJRgtKkU0XUZlUE1iDW+VeNWJxZZZoo2uWbm1xKHTGdkh5rnv4fSiAP4I/hCmG/4fEiXiLH425jkqQ0pFTk8+UR5a8lzCZpJoXnIydA598oPehdKP1pHem/aeFqQ+rmqwnrravRbHUsmO08rV/twu5lbocvKG9Ir+gwBrCkMMBxW7G1sc5yZbK7stAzY3O1M8W0VLSiNO51OTVCtcq2EXZWtpq23Tced153nTfaeBZ4UTiKuMK5ObkvOWO5lrnIujk6KLpWuoN67zrZewJ7ajtQe7V7mTv7e9x8O/waPHc8Urys/IX83bz0fMn9Hn0x/QR9Vf1mvXa9Rf2UfaJ9r728fYi91L3f/es99b3APgo+E/4dfia+L744fgE+SX5R/ln+Yf5p/nG+eX5A/oh+j/6XPp5+pb6s/rP+uv6B/sj+z/7W/t2+5H7rPvH++H7/PsW/DD8Sfxi/Hv8lPyt/Mb83vz2/A79J/0//Vf9bv2G/Z79tv3O/eb9/v0V/i3+Rf5c/nP+i/6i/rn+z/7m/vz+E/8p/z//VP9q/4D/lf+q/7//1f/q////VgBBss8BC4MG/QD5AfUC8APqBOMF2wbTB8kIvgmyCqYLmQyNDYEOdQ9qEGERWhJVE1MUVBVYFl8Xaxh6GY4apRvBHOIdBh8uIFshiyK+I/UkLyZsJ6so7SkxK3csvi0HL1IwnTHqMjg0hzXYNik4fDnQOiY8fj3XPjNAkUHxQlREukUkR5FIAkp2S+9Ma07sT3FR+1KIVBlWr1dIWeVahFwnXsxfc2EcY8ZkcWYcaMdpcGsZbcBuZXAHcqZzQnXbdm94/3mLexJ9lH4SgIuB/4JuhNiFPYediPiJT4ugjO2NNo95kLiR85IplFqVh5avl9KY8ZkMmyKcNJ1BnkqfT6BPoUyiRKM5pCqlGKYCp+mnzaiuqYyqaKtBrBit7a3ArpGvYbAvsf2xybKUs1+0KbXytby2hbdOuBe54bmrunW7QLwLvde9pL5xvz/ADsHewa/CgcNTxCbF+sXOxqPHeMhNySPK+crPy6TMec1NziHP9M/G0JfRZ9I10wLUzdSX1V/WJtfq163Ybtkt2urapttf3Bbdy91/3jDf39+M4Dbh3+GF4ijjyuNp5AXln+U35szmXuft53roBOmL6Q/qkOoO64nrAex17OfsVe3B7Snuju7v7k7vqe8C8FfwqfD58EXxj/HW8RvyXfKd8tryFvNP84fzvPPw8yL0U/SC9LD03fQI9TL1W/WE9av10fX39Rz2QPZj9ob2qfbK9uz2DPct90z3bPeL96r3yPfm9wP4Ifg++Fr4d/iT+K/4yvjm+AD5G/k2+VD5avmD+Zz5tfnO+ef5//kX+i76Rfpc+nP6ivqg+rb6zPrh+vf6DPsh+zb7Svtf+3P7h/ub+6/7wvvW++n7/PsP/CH8NPxG/Fj8afx7/Iz8nfyu/L78z/zf/O78/vwO/R39LP07/Ur9Wf1o/Xb9hf2T/aL9sP2//c793P3r/fr9Cf4Y/if+Nv5G/lX+Zf51/oX+lP6k/rT+xP7U/uT+9P4D/xP/Iv8y/0H/UP9f/27/ff+L/5r/qf+3/8X/1P/i//H///+AAEHC1QELFm04m0gcZD11K4iVniq9vNSZ5g72//8AQeLVAQu3AXQBSwMjBSwHVAr4DW8SyBfFHbQk9SylN9JEKVHmXlhtXIGknCmtxrn3xYrPBdmm4I7mfeuh72zzpPYS+UH72fxL/v//AAAAUlSf//8AABBWAACAVgAAUFcAALBUAADQVAAAAFUAAAEAAAADAAAACgAAAAAAAH2Au///zTzNLAAgAAAAQACAAMD//wAA8FX//wAAIE7Ir8Da//8AAAAAAAACAP///////wAAAAABAAEAAAABAAAAAQBBpNcBCwEBAEGw1wELCQEAAAAAAAAAAQBBxNcBC3j//wIAAQAAAAEAAQAAAAAA/////wAAAAAAAAAA9//5//r/+//7//z//P/9//3//v/+//7/////////AAAAAAAAAQABAAAAAQACAAIAAgADAAMABAAEAAUABgAFAAYACAD9//7//v/+//////////////8AAAAA//8AQcjYAQtBAQAAAAAAAAABAAEAAAABAAEAAgABAAIAAgACAAIAAwADAAMAAgACAAIAAgABAAIAAQABAAAAAQABAAAAAAAAAAEAQZbZAQuCAf//AAAAAP/////////////+//7//v8JAAgABgAFAAYABQAEAAQAAwADAAIAAgACAAEAAAABAAEAAAAAAAAA/////////v/+//7//f/9//z//P/7//v/+v/5/wAA1QetMTlPYHqKjfiymeGA9v//AABpIcFbv4zXtA/Rx9wP57n6//8AQaLaAQv7CAm4PfBO/GX+/f5I/3//qv/C/9D/3f/k/+r/7P/w//H/8//0//b///8AAABnkLqz5W32N/xZ/jX/kP/C/9r/5//t//D/8//1//b/+P/5//r///8AAIElbm01s3rfYPRj/Oz+p//c/+f/7//x//X/9v/5//r/+//8//7///8AABcNrjB0ZWab/sUs4VXwIfj6+/H95/5f/6H/v//Q/9n/4f/l/+j///8AAOgBgAtPJABNoH3Iq4HPCOc29NX6+P1C/77/5//r//X/+f/7//7///8AAHVCxXZsnw682tBO38Xp0vCZ9cT43/o//Cv9v/0b/lf+d/6N/p/+//8AALILgyDlPYReLH6smVSwlcLi0B3cluQH69XvafP59bL34/ii+Tj6//8AAFgA0QLrCnYdKDpkXyGHiKscyYLejuwo9SX6zPwt/u7+Tv92/4z///8AAB8BFQMQCC4R7h/eNLdO02rlhk+hirhmy9zZWuTd6+/wRfSF9h/4//8AAAEAAwBbAKkRdDmpbuOjlMsH5CHxLvjL+5z9RP6M/p7+rv6z/rv+//8AAECc//8gAGQAZAAAAQAAJHEAAOBuAADccAAATjEwX19jeHhhYml2MTE2X19zaGltX3R5cGVfaW5mb0UAAAAAJHEAABBvAADUbgAATjEwX19jeHhhYml2MTE3X19jbGFzc190eXBlX2luZm9FAAAAAAAAAFBvAAARAAAAEgAAABMAAAAUAAAAFQAAACRxAABcbwAA1G4AAE4xMF9fY3h4YWJpdjEyM19fZnVuZGFtZW50YWxfdHlwZV9pbmZvRQA8bwAAjG8AAHYAAAA8bwAAmG8AAGIAAAA8bwAApG8AAGMAAAA8bwAAsG8AAGgAAAA8bwAAvG8AAGEAAAA8bwAAyG8AAHMAAAA8bwAA1G8AAHQAAAA8bwAA4G8AAGkAAAA8bwAA7G8AAGoAAAA8bwAA+G8AAGwAAAA8bwAABHAAAG0AAAA8bwAAEHAAAHgAAAA8bwAAHHAAAHkAAAA8bwAAKHAAAGYAAAA8bwAANHAAAGQAAAAkcQAARHAAAARvAABOMTBfX2N4eGFiaXYxMjBfX3NpX2NsYXNzX3R5cGVfaW5mb0UAU3Q5ZXhjZXB0aW9uAAAAAAAAAIxwAAAOAAAAFgAAABcAAAAkcQAAmHAAAERxAABTdDExbG9naWNfZXJyb3IAAAAAALxwAAAOAAAAGAAAABcAAAAkcQAAyHAAAIxwAABTdDEybGVuZ3RoX2Vycm9yAAAAAOxwAAAMcQAAAAAAAARvAAARAAAAGQAAABMAAAAUAAAAGgAAABsAAAAcAAAAHQAAAFN0OXR5cGVfaW5mbwAAAAAAAAAAOHAAABEAAAAeAAAAEwAAABQAAAAaAAAAHwAAACAAAAAhAAAA7HAAAGlwAAAAAAAARHEAACIAAAAjAAAAJAAAAAAAAAAlAAAAJQAAACYAAAAmAAAAJgAAACYAAAAmAAAAJgAAACUAAAAlAAAAJgAAACUAAAAlAAAAJQAAACUAQcDjAQsdJgAAACYAAAAlAAAAJQAAAAAAAAAlAAAAAAAAACYAQeTkAQsFwHUBABA=";
	var Module = async function(moduleArg = {}) {
		var moduleRtn, g = moduleArg, aa, q, ba = new Promise((a, b) => {
			aa = a, q = b;
		}), ca = typeof window == "object", da = typeof WorkerGlobalScope < "u", t = !1;
		if (t) var require2 = () => {
			throw new Error("silk-decoder: Node branch unavailable");
		};
		var u = (a, b) => {
			throw b;
		}, ea = "", fa, w;
		if (t) {
			var fs = require2("fs"), ha = require2("path");
			ea.startsWith("file:") && ha.dirname(require2("url").fileURLToPath(ea)) + "", w = (a) => (a = y(a) ? new URL(a) : a, fs.readFileSync(a)), fa = async (a) => (a = y(a) ? new URL(a) : a, fs.readFileSync(a, void 0)), process.argv.slice(2), u = (a, b) => {
				throw process.exitCode = a, b;
			};
		} else if (ca || da) {
			try {
				new URL(".", ea).href;
			} catch {}
			da && (w = (a) => {
				var b = new XMLHttpRequest();
				return b.open("GET", a, !1), b.responseType = "arraybuffer", b.send(null), new Uint8Array(b.response);
			}), fa = async (a) => {
				if (y(a)) return new Promise((d, c) => {
					var e = new XMLHttpRequest();
					e.open("GET", a, !0), e.responseType = "arraybuffer", e.onload = () => {
						e.status == 200 || e.status == 0 && e.response ? d(e.response) : c(e.status);
					}, e.onerror = c, e.send(null);
				});
				var b = await fetch(a, { credentials: "same-origin" });
				if (b.ok) return b.arrayBuffer();
				throw Error(b.status + " : " + b.url);
			};
		}
		console.log.bind(console);
		var A = console.error.bind(console), C, D, E = !1, ia, ja, F, G, H, I, J, ka, la, ma, na, y = (a) => a.startsWith("file://");
		function pa() {
			var a = D.buffer;
			ja = new Int8Array(a), G = new Int16Array(a), F = new Uint8Array(a), H = new Uint16Array(a), I = new Int32Array(a), J = new Uint32Array(a), ka = new Float32Array(a), na = new Float64Array(a), la = new BigInt64Array(a), ma = new BigUint64Array(a);
		}
		var K = 0, L = null;
		function qa(a) {
			throw g.onAbort?.(a), a = "Aborted(" + a + ")", A(a), E = !0, a = new WebAssembly.RuntimeError(a + ". Build with -sASSERTIONS for more info."), q(a), a;
		}
		var ra;
		async function sa(a) {
			if (!C) try {
				var b = await fa(a);
				return new Uint8Array(b);
			} catch {}
			if (a == ra && C) a = new Uint8Array(C);
			else if (w) a = w(a);
			else throw "both async and sync fetching of the wasm failed";
			return a;
		}
		async function ta(a, b) {
			try {
				var d = await sa(a);
				return await WebAssembly.instantiate(d, b);
			} catch (c) {
				A(`failed to asynchronously prepare wasm: ${c}`), qa(c);
			}
		}
		async function ua(a) {
			var b = ra;
			if (!C && typeof WebAssembly.instantiateStreaming == "function" && !y(b) && !t) try {
				var d = fetch(b, { credentials: "same-origin" });
				return await WebAssembly.instantiateStreaming(d, a);
			} catch (c) {
				A(`wasm streaming compile failed: ${c}`), A("falling back to ArrayBuffer instantiation");
			}
			return ta(b, a);
		}
		class va {
			name = "ExitStatus";
			constructor(a) {
				this.message = `Program terminated with exit(${a})`, this.status = a;
			}
		}
		var wa = (a) => {
			for (; 0 < a.length;) a.shift()(g);
		}, xa = [], ya = [], za = () => {
			var a = g.preRun.shift();
			ya.push(a);
		}, O = !0;
		class Aa {
			constructor(a) {
				this.I = a - 24;
			}
		}
		var Ba = 0, Ca = 0, Da, P = (a) => {
			for (var b = ""; F[a];) b += Da[F[a++]];
			return b;
		}, Q = {}, R = {}, S = {}, T = g.BindingError = class extends Error {
			constructor(a) {
				super(a), this.name = "BindingError";
			}
		}, Ea = (a) => {
			throw new T(a);
		};
		function Fa(a, b, d = {}) {
			var c = b.name;
			if (!a) throw new T(`type "${c}" must have a positive integer typeid pointer`);
			if (R.hasOwnProperty(a)) {
				if (d.K) return;
				throw new T(`Cannot register type '${c}' twice`);
			}
			R[a] = b, delete S[a], Q.hasOwnProperty(a) && (b = Q[a], delete Q[a], b.forEach((e) => e()));
		}
		function U(a, b, d = {}) {
			return Fa(a, b, d);
		}
		var Ga = (a, b, d) => {
			switch (b) {
				case 1: return d ? (c) => ja[c] : (c) => F[c];
				case 2: return d ? (c) => G[c >> 1] : (c) => H[c >> 1];
				case 4: return d ? (c) => I[c >> 2] : (c) => J[c >> 2];
				case 8: return d ? (c) => la[c >> 3] : (c) => ma[c >> 3];
				default: throw new TypeError(`invalid integer width (${b}): ${a}`);
			}
		}, Ha = [], V = [], Ia = (a) => {
			9 < a && --V[a + 1] === 0 && (V[a] = void 0, Ha.push(a));
		}, Ja = (a) => {
			if (!a) throw new T(`Cannot use deleted val. handle = ${a}`);
			return V[a];
		}, Ka = (a) => {
			switch (a) {
				case void 0: return 2;
				case null: return 4;
				case !0: return 6;
				case !1: return 8;
				default:
					let b = Ha.pop() || V.length;
					return V[b] = a, V[b + 1] = 1, b;
			}
		};
		function La(a) {
			return this.fromWireType(J[a >> 2]);
		}
		var Ma = {
			name: "emscripten::val",
			fromWireType: (a) => {
				var b = Ja(a);
				return Ia(a), b;
			},
			toWireType: (a, b) => Ka(b),
			H: 8,
			readValueFromPointer: La,
			G: null
		}, Na = (a, b) => {
			switch (b) {
				case 4: return function(d) {
					return this.fromWireType(ka[d >> 2]);
				};
				case 8: return function(d) {
					return this.fromWireType(na[d >> 3]);
				};
				default: throw new TypeError(`invalid float width (${b}): ${a}`);
			}
		}, Oa = (a) => {
			for (; a.length;) {
				var b = a.pop();
				a.pop()(b);
			}
		};
		function Pa(a) {
			for (var b = 1; b < a.length; ++b) if (a[b] !== null && a[b].G === void 0) return !0;
			return !1;
		}
		var Sa = (a, b) => {
			if (g[a].F === void 0) {
				var d = g[a];
				g[a] = function(...c) {
					if (!g[a].F.hasOwnProperty(c.length)) throw new T(`Function '${b}' called with an invalid number of arguments (${c.length}) - expects one of (${g[a].F})!`);
					return g[a].F[c.length].apply(this, c);
				}, g[a].F = [], g[a].F[d.J] = d;
			}
		}, Ta = (a, b, d) => {
			if (g.hasOwnProperty(a)) {
				if (d === void 0 || g[a].F !== void 0 && g[a].F[d] !== void 0) throw new T(`Cannot register public name '${a}' twice`);
				if (Sa(a, a), g[a].F.hasOwnProperty(d)) throw new T(`Cannot register multiple overloads of a function with the same number of arguments (${d})!`);
				g[a].F[d] = b;
			} else g[a] = b, g[a].J = d;
		}, Ua = (a, b) => {
			for (var d = [], c = 0; c < a; c++) d.push(J[b + 4 * c >> 2]);
			return d;
		}, Va = g.InternalError = class extends Error {
			constructor(a) {
				super(a), this.name = "InternalError";
			}
		}, Wa = [], Xa, Ya = (a, b) => {
			a = P(a);
			var d;
			if ((d = Wa[b]) || (Wa[b] = d = Xa.get(b)), typeof d != "function") throw new T(`unknown function pointer with signature ${a}: ${b}`);
			return d;
		};
		class Za extends Error {}
		for (var ab = (a) => {
			a = $a(a);
			var b = P(a);
			return W(a), b;
		}, bb = (a, b) => {
			function d(f) {
				e[f] || R[f] || (S[f] ? S[f].forEach(d) : (c.push(f), e[f] = !0));
			}
			var c = [], e = {};
			throw b.forEach(d), new Za(`${a}: ` + c.map(ab).join([", "]));
		}, cb = (a, b) => {
			function d(h) {
				if (h = b(h), h.length !== c.length) throw new Va("Mismatched type converter count");
				for (var l = 0; l < c.length; ++l) U(c[l], h[l]);
			}
			var c = [];
			c.forEach((h) => S[h] = a);
			var e = Array(a.length), f = [], m = 0;
			a.forEach((h, l) => {
				R.hasOwnProperty(h) ? e[l] = R[h] : (f.push(h), Q.hasOwnProperty(h) || (Q[h] = []), Q[h].push(() => {
					e[l] = R[h], ++m, m === f.length && d(e);
				}));
			}), f.length === 0 && d(e);
		}, db = (a) => {
			a = a.trim();
			let b = a.indexOf("(");
			return b === -1 ? a : a.slice(0, b);
		}, eb = typeof TextDecoder < "u" ? new TextDecoder() : void 0, fb = (a = 0, b = NaN) => {
			var d = F, c = a + b;
			for (b = a; d[b] && !(b >= c);) ++b;
			if (16 < b - a && d.buffer && eb) return eb.decode(d.subarray(a, b));
			for (c = ""; a < b;) {
				var e = d[a++];
				if (e & 128) {
					var f = d[a++] & 63;
					if ((e & 224) == 192) c += String.fromCharCode((e & 31) << 6 | f);
					else {
						var m = d[a++] & 63;
						e = (e & 240) == 224 ? (e & 15) << 12 | f << 6 | m : (e & 7) << 18 | f << 12 | m << 6 | d[a++] & 63, 65536 > e ? c += String.fromCharCode(e) : (e -= 65536, c += String.fromCharCode(55296 | e >> 10, 56320 | e & 1023));
					}
				} else c += String.fromCharCode(e);
			}
			return c;
		}, gb = typeof TextDecoder < "u" ? new TextDecoder("utf-16le") : void 0, hb = (a, b) => {
			for (var d = a >> 1, c = d + b / 2; !(d >= c) && H[d];) ++d;
			if (d <<= 1, 32 < d - a && gb) return gb.decode(F.subarray(a, d));
			for (d = "", c = 0; !(c >= b / 2); ++c) {
				var e = G[a + 2 * c >> 1];
				if (e == 0) break;
				d += String.fromCharCode(e);
			}
			return d;
		}, ib = (a, b, d) => {
			if (d ??= 0x7fffffff, 2 > d) return 0;
			d -= 2;
			var c = b;
			d = d < 2 * a.length ? d / 2 : a.length;
			for (var e = 0; e < d; ++e) G[b >> 1] = a.charCodeAt(e), b += 2;
			return G[b >> 1] = 0, b - c;
		}, jb = (a) => 2 * a.length, kb = (a, b) => {
			for (var d = 0, c = ""; !(d >= b / 4);) {
				var e = I[a + 4 * d >> 2];
				if (e == 0) break;
				++d, 65536 <= e ? (e -= 65536, c += String.fromCharCode(55296 | e >> 10, 56320 | e & 1023)) : c += String.fromCharCode(e);
			}
			return c;
		}, lb = (a, b, d) => {
			if (d ??= 0x7fffffff, 4 > d) return 0;
			var c = b;
			d = c + d - 4;
			for (var e = 0; e < a.length; ++e) {
				var f = a.charCodeAt(e);
				if (55296 <= f && 57343 >= f) {
					var m = a.charCodeAt(++e);
					f = 65536 + ((f & 1023) << 10) | m & 1023;
				}
				if (I[b >> 2] = f, b += 4, b + 4 > d) break;
			}
			return I[b >> 2] = 0, b - c;
		}, mb = (a) => {
			for (var b = 0, d = 0; d < a.length; ++d) {
				var c = a.charCodeAt(d);
				55296 <= c && 57343 >= c && ++d, b += 4;
			}
			return b;
		}, nb = 0, ob = [], pb = (a) => {
			var b = ob.length;
			return ob.push(a), b;
		}, qb = (a, b) => {
			var d = R[a];
			if (d === void 0) throw a = `${b} has unknown type ${ab(a)}`, new T(a);
			return d;
		}, rb = (a, b) => {
			for (var d = Array(a), c = 0; c < a; ++c) d[c] = qb(J[b + 4 * c >> 2], `parameter ${c}`);
			return d;
		}, sb = (a, b, d) => {
			var c = [];
			return a = a.toWireType(c, d), c.length && (J[b >> 2] = Ka(c)), a;
		}, X = {}, tb = (a) => {
			ia = a, O || 0 < nb || (g.onExit?.(a), E = !0), u(a, new va(a));
		}, ub = (a) => {
			if (!E) try {
				if (a(), !(O || 0 < nb)) try {
					ia = a = ia, tb(a);
				} catch (b) {
					b instanceof va || b == "unwind" || u(1, b);
				}
			} catch (b) {
				b instanceof va || b == "unwind" || u(1, b);
			}
		}, vb = Array(256), Y = 0; 256 > Y; ++Y) vb[Y] = String.fromCharCode(Y);
		Da = vb, V.push(0, 1, void 0, 1, null, 1, !0, 1, !1, 1), g.count_emval_handles = () => V.length / 2 - 5 - Ha.length, g.noExitRuntime && (O = g.noExitRuntime), g.printErr && (A = g.printErr), g.wasmBinary && (C = g.wasmBinary);
		var Ab = {
			u: (a, b, d) => {
				var c = new Aa(a);
				throw J[c.I + 16 >> 2] = 0, J[c.I + 4 >> 2] = b, J[c.I + 8 >> 2] = d, Ba = a, Ca++, Ba;
			},
			v: () => qa(""),
			l: (a, b, d) => {
				b = P(b), U(a, {
					name: b,
					fromWireType: (c) => c,
					toWireType: function(c, e) {
						if (typeof e != "bigint" && typeof e != "number") throw e === null ? e = "null" : (c = typeof e, e = c === "object" || c === "array" || c === "function" ? e.toString() : "" + e), /* @__PURE__ */ new TypeError(`Cannot convert "${e}" to ${this.name}`);
						return typeof e == "number" && (e = BigInt(e)), e;
					},
					H: 8,
					readValueFromPointer: Ga(b, d, b.indexOf("u") == -1),
					G: null
				});
			},
			o: (a, b, d, c) => {
				b = P(b), U(a, {
					name: b,
					fromWireType: function(e) {
						return !!e;
					},
					toWireType: function(e, f) {
						return f ? d : c;
					},
					H: 8,
					readValueFromPointer: function(e) {
						return this.fromWireType(F[e]);
					},
					G: null
				});
			},
			m: (a) => U(a, Ma),
			k: (a, b, d) => {
				b = P(b), U(a, {
					name: b,
					fromWireType: (c) => c,
					toWireType: (c, e) => e,
					H: 8,
					readValueFromPointer: Na(b, d),
					G: null
				});
			},
			c: (a, b, d, c, e, f, m) => {
				var h = Ua(b, d);
				a = P(a), a = db(a), e = Ya(c, e), Ta(a, function() {
					bb(`Cannot call ${a} due to unbound types`, h);
				}, b - 1), cb(h, (l) => {
					var k = [l[0], null].concat(l.slice(1));
					l = a;
					var p = a, z = e, n = k.length;
					if (2 > n) throw new T("argTypes array size mismatch! Must at least get return value and 'this' types!");
					var B = k[1] !== null && !1, M = Pa(k), Qa = k[0].name !== "void";
					z = [
						p,
						Ea,
						z,
						f,
						Oa,
						k[0],
						k[1]
					];
					for (var x = 0; x < n - 2; ++x) z.push(k[x + 2]);
					if (!M) for (x = B ? 1 : 2; x < k.length; ++x) k[x].G !== null && z.push(k[x].G);
					M = Pa(k), x = k.length - 2;
					var r = [], N = ["fn"];
					for (B && N.push("thisWired"), n = 0; n < x; ++n) r.push(`arg${n}`), N.push(`arg${n}Wired`);
					r = r.join(","), N = N.join(","), r = `return function (${r}) {
`, M && (r += `var destructors = [];
`);
					var Ra = M ? "destructors" : "null", oa = "humanName throwBindingError invoker fn runDestructors retType classParam".split(" ");
					for (B && (r += `var thisWired = classParam['toWireType'](${Ra}, this);
`), n = 0; n < x; ++n) r += `var arg${n}Wired = argType${n}['toWireType'](${Ra}, arg${n});
`, oa.push(`argType${n}`);
					if (r += (Qa || m ? "var rv = " : "") + `invoker(${N});
`, M) r += `runDestructors(destructors);
`;
					else for (n = B ? 1 : 2; n < k.length; ++n) B = n === 1 ? "thisWired" : "arg" + (n - 2) + "Wired", k[n].G !== null && (r += `${B}_dtor(${B});
`, oa.push(`${B}_dtor`));
					Qa && (r += `var ret = retType['fromWireType'](rv);
return ret;
`);
					let [yb, zb] = [oa, r + `}
`];
					if (k = new Function(...yb, zb)(...z), p = Object.defineProperty(k, "name", { value: p }), k = b - 1, !g.hasOwnProperty(l)) throw new Va("Replacing nonexistent public symbol");
					return g[l].F !== void 0 && k !== void 0 ? g[l].F[k] = p : (g[l] = p, g[l].J = k), [];
				});
			},
			b: (a, b, d, c, e) => {
				if (b = P(b), e === -1 && (e = 0xffffffff), e = (h) => h, c === 0) {
					var f = 32 - 8 * d;
					e = (h) => h << f >>> f;
				}
				var m = b.includes("unsigned") ? function(h, l) {
					return l >>> 0;
				} : function(h, l) {
					return l;
				};
				U(a, {
					name: b,
					fromWireType: e,
					toWireType: m,
					H: 8,
					readValueFromPointer: Ga(b, d, c !== 0),
					G: null
				});
			},
			a: (a, b, d) => {
				function c(f) {
					return new e(ja.buffer, J[f + 4 >> 2], J[f >> 2]);
				}
				var e = [
					Int8Array,
					Uint8Array,
					Int16Array,
					Uint16Array,
					Int32Array,
					Uint32Array,
					Float32Array,
					Float64Array,
					BigInt64Array,
					BigUint64Array
				][b];
				d = P(d), U(a, {
					name: d,
					fromWireType: c,
					H: 8,
					readValueFromPointer: c
				}, { K: !0 });
			},
			n: (a, b) => {
				b = P(b), U(a, {
					name: b,
					fromWireType: function(d) {
						for (var c = J[d >> 2], e = d + 4, f, m = e, h = 0; h <= c; ++h) {
							var l = e + h;
							(h == c || F[l] == 0) && (m = m ? fb(m, l - m) : "", f === void 0 ? f = m : (f += "\0", f += m), m = l + 1);
						}
						return W(d), f;
					},
					toWireType: function(d, c) {
						c instanceof ArrayBuffer && (c = new Uint8Array(c));
						var e, f = typeof c == "string";
						if (!(f || ArrayBuffer.isView(c) && c.BYTES_PER_ELEMENT == 1)) throw new T("Cannot pass non-string to std::string");
						var m;
						if (f) for (e = m = 0; e < c.length; ++e) {
							var h = c.charCodeAt(e);
							127 >= h ? m++ : 2047 >= h ? m += 2 : 55296 <= h && 57343 >= h ? (m += 4, ++e) : m += 3;
						}
						else m = c.length;
						if (e = m, m = wb(4 + e + 1), h = m + 4, J[m >> 2] = e, f) {
							if (f = h, h = e + 1, e = F, 0 < h) {
								h = f + h - 1;
								for (var l = 0; l < c.length; ++l) {
									var k = c.charCodeAt(l);
									if (55296 <= k && 57343 >= k) {
										var p = c.charCodeAt(++l);
										k = 65536 + ((k & 1023) << 10) | p & 1023;
									}
									if (127 >= k) {
										if (f >= h) break;
										e[f++] = k;
									} else {
										if (2047 >= k) {
											if (f + 1 >= h) break;
											e[f++] = 192 | k >> 6;
										} else {
											if (65535 >= k) {
												if (f + 2 >= h) break;
												e[f++] = 224 | k >> 12;
											} else {
												if (f + 3 >= h) break;
												e[f++] = 240 | k >> 18, e[f++] = 128 | k >> 12 & 63;
											}
											e[f++] = 128 | k >> 6 & 63;
										}
										e[f++] = 128 | k & 63;
									}
								}
								e[f] = 0;
							}
						} else F.set(c, h);
						return d !== null && d.push(W, m), m;
					},
					H: 8,
					readValueFromPointer: La,
					G(d) {
						W(d);
					}
				});
			},
			e: (a, b, d) => {
				if (d = P(d), b === 2) var c = hb, e = ib, f = jb, m = (h) => H[h >> 1];
				else b === 4 && (c = kb, e = lb, f = mb, m = (h) => J[h >> 2]);
				U(a, {
					name: d,
					fromWireType: (h) => {
						for (var l = J[h >> 2], k, p = h + 4, z = 0; z <= l; ++z) {
							var n = h + 4 + z * b;
							(z == l || m(n) == 0) && (p = c(p, n - p), k === void 0 ? k = p : (k += "\0", k += p), p = n + b);
						}
						return W(h), k;
					},
					toWireType: (h, l) => {
						if (typeof l != "string") throw new T(`Cannot pass non-string to C++ string type ${d}`);
						var k = f(l), p = wb(4 + k + b);
						return J[p >> 2] = k / b, e(l, p + 4, k + b), h !== null && h.push(W, p), p;
					},
					H: 8,
					readValueFromPointer: La,
					G(h) {
						W(h);
					}
				});
			},
			f: (a) => {
				U(a, Ma);
			},
			p: (a, b) => {
				b = P(b), U(a, {
					L: !0,
					name: b,
					H: 0,
					fromWireType: () => {},
					toWireType: () => {}
				});
			},
			s: () => {
				O = !1, nb = 0;
			},
			i: (a, b, d, c) => (a = ob[a], b = Ja(b), a(null, b, d, c)),
			d: Ia,
			h: (a, b, d) => {
				b = rb(a, b);
				var c = b.shift();
				a--;
				var e = `return function (obj, func, destructorsRef, args) {
`, f = 0, m = [];
				d === 0 && m.push("obj");
				for (var h = ["retType"], l = [c], k = 0; k < a; ++k) m.push(`arg${k}`), h.push(`argType${k}`), l.push(b[k]), e += `  var arg${k} = argType${k}.readValueFromPointer(args${f ? "+" + f : ""});
`, f += b[k].H;
				return e += `  var rv = ${d === 1 ? "new func" : "func.call"}(${m.join(", ")});
`, c.L || (h.push("emval_returnValue"), l.push(sb), e += `  return emval_returnValue(retType, destructorsRef, rv);
`), a = new Function(...h, e + `};
`)(...l), d = `methodCaller<(${b.map((p) => p.name).join(", ")}) => ${c.name}>`, pb(Object.defineProperty(a, "name", { value: d }));
			},
			q: (a) => {
				9 < a && (V[a + 1] += 1);
			},
			g: (a) => {
				Oa(Ja(a)), Ia(a);
			},
			j: (a, b) => (a = qb(a, "_emval_take_value"), a = a.readValueFromPointer(b), Ka(a)),
			t: (a, b) => {
				if (X[a] && (clearTimeout(X[a].id), delete X[a]), !b) return 0;
				return X[a] = {
					id: setTimeout(() => {
						delete X[a], ub(() => xb(a, performance.now()));
					}, b),
					M: b
				}, 0;
			},
			w: (a) => {
				var b = F.length;
				if (a >>>= 0, 0x80000000 < a) return !1;
				for (var d = 1; 4 >= d; d *= 2) {
					var c = b * (1 + .2 / d);
					c = Math.min(c, a + 0x6000000);
					a: {
						c = (Math.min(0x80000000, 65536 * Math.ceil(Math.max(a, c) / 65536)) - D.buffer.byteLength + 65535) / 65536 | 0;
						try {
							D.grow(c), pa();
							var e = 1;
							break a;
						} catch {}
						e = void 0;
					}
					if (e) return !0;
				}
				return !1;
			},
			r: tb
		}, Z = await async function() {
			function a(c) {
				return Z = c.exports, D = Z.x, pa(), Xa = Z.D, K--, g.monitorRunDependencies?.(K), K == 0 && L && (c = L, L = null, c()), Z;
			}
			K++, g.monitorRunDependencies?.(K);
			var b = { a: Ab };
			if (g.instantiateWasm) return new Promise((c) => {
				g.instantiateWasm(b, (e, f) => {
					c(a(e, f));
				});
			});
			if (!C) {
				var wb64 = SILK_WASM_B64, pad = wb64.charCodeAt(wb64.length - 1) === 61 ? wb64.charCodeAt(wb64.length - 2) === 61 ? 2 : 1 : 0, wbin = new Uint8Array(wb64.length * 3 / 4 - pad), wo = 0, wacc = 0, wbits = 0;
				for (var wi = 0; wi < wb64.length; wi++) {
					var wc = wb64.charCodeAt(wi), wd = wc > 64 && wc < 91 ? wc - 65 : wc > 96 && wc < 123 ? wc - 71 : wc > 47 && wc < 58 ? wc + 4 : wc === 43 ? 62 : wc === 47 ? 63 : -1;
					if (wd < 0) continue;
					wacc = wacc << 6 | wd;
					wbits += 6;
					if (wbits >= 8) {
						wbits -= 8;
						wbin[wo++] = wacc >> wbits & 255;
					}
				}
				C = wbin.buffer;
			}
			try {
				return a((await ua(b)).instance);
			} catch (c) {
				return q(c), Promise.reject(c);
			}
		}(), $a = Z.z, wb = Z.A, W = Z.B, xb = Z.C;
		function Bb() {
			function a() {
				if (g.calledRun = !0, !E) {
					if (Z.y(), aa(g), g.onRuntimeInitialized?.(), g.postRun) for (typeof g.postRun == "function" && (g.postRun = [g.postRun]); g.postRun.length;) {
						var b = g.postRun.shift();
						xa.push(b);
					}
					wa(xa);
				}
			}
			if (0 < K) L = Bb;
			else {
				if (g.preRun) for (typeof g.preRun == "function" && (g.preRun = [g.preRun]); g.preRun.length;) za();
				wa(ya), 0 < K ? L = Bb : g.setStatus ? (g.setStatus("Running..."), setTimeout(() => {
					setTimeout(() => g.setStatus(""), 1), a();
				}, 1)) : a();
			}
		}
		if (g.preInit) for (typeof g.preInit == "function" && (g.preInit = [g.preInit]); 0 < g.preInit.length;) g.preInit.shift()();
		return Bb(), moduleRtn = ba, moduleRtn;
	};
	var silk_default = Module;
	function toUTF8String(input, start = 0, end = input.byteLength) {
		return new TextDecoder().decode(input.slice(start, end));
	}
	function binaryFromSource(source) {
		return ArrayBuffer.isView(source) ? source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength) : source;
	}
	async function decode(input, sampleRate) {
		let instance = await silk_default(), buffer = binaryFromSource(input);
		if (!buffer?.byteLength) throw new Error("input data length is 0");
		let data = /* @__PURE__ */ new Uint8Array(), duration = instance.silk_decode(buffer, sampleRate, (output) => {
			output.length > 0 && (data = output.slice());
		});
		if (duration === 0) throw new Error("silk decoding failure");
		return {
			data,
			duration
		};
	}
	function isSilk$1(data) {
		let buffer = binaryFromSource(data);
		return buffer.byteLength < 7 ? !1 : toUTF8String(buffer, 0, 7).includes("#!SILK");
	}
	// src/media.js
	/** Inbound media helpers: AES-128-ECB decrypt + SILK→WAV. */
	var MAX_MEDIA_BYTES = 31457280;
	/** aes_key can be base64(raw 16 bytes), base64(32 hex chars), or bare hex. */
	function parseAesKey(value) {
		const raw = String(value || "").trim();
		if (!raw) return null;
		if (/^[0-9a-fA-F]{32}$/.test(raw)) {
			const out = /* @__PURE__ */ new Uint8Array(16);
			for (let i = 0; i < 16; i++) out[i] = parseInt(raw.slice(i * 2, i * 2 + 2), 16);
			return out;
		}
		let bytes;
		try {
			bytes = base64ToBytes(raw);
		} catch {
			return null;
		}
		if (bytes.length === 16) return bytes;
		if (bytes.length === 32) {
			const ascii = new TextDecoder().decode(bytes);
			if (/^[0-9a-fA-F]{32}$/.test(ascii)) return parseAesKey(ascii);
		}
		return null;
	}
	function decryptEcb(cipher, key) {
		if (!key || key.length !== 16) throw new Error("无效的媒体密钥");
		const input = cipher instanceof Uint8Array ? cipher : new Uint8Array(cipher);
		if (!input.length || input.length % 16 !== 0) throw new Error("媒体密文长度异常");
		const padded = new import_aes_js.default.ModeOfOperation.ecb(key).decrypt(input);
		const pad = padded[padded.length - 1];
		if (pad < 1 || pad > 16 || pad > padded.length) throw new Error("媒体解密失败");
		return padded.subarray(0, padded.length - pad);
	}
	function detectImageExt(bytes) {
		const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
		if (b.length >= 3 && b[0] === 255 && b[1] === 216 && b[2] === 255) return "jpg";
		if (b.length >= 8 && b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71) return "png";
		if (b.length >= 6 && String.fromCharCode(...b.subarray(0, 6)).match(/^GIF8[79]a$/)) return "gif";
		if (b.length >= 12 && String.fromCharCode(...b.subarray(0, 4)) === "RIFF" && String.fromCharCode(...b.subarray(8, 12)) === "WEBP") return "webp";
		return "jpg";
	}
	function safeFileName(name, fallback = "attachment.bin") {
		return (String(name || "").split(/[\\/]/).pop().replace(/[\\/:*?"<>|]/g, "_").trim() || fallback).slice(0, 120);
	}
	/** Resolve the CDN URL, refusing cross-origin `full_url` values. */
	function buildMediaUrl(cdnBase, media) {
		const base = String(cdnBase || "").replace(/\/$/, "");
		const full = String(media?.full_url || "").trim();
		if (full) {
			const parsed = new URL(full);
			if (parsed.protocol !== "https:" || parsed.origin !== new URL(base).origin) throw new Error("媒体地址来源异常");
			return parsed.toString();
		}
		const enc = String(media?.encrypt_query_param || "").trim();
		if (!enc) throw new Error("缺少媒体下载凭证");
		return `${base}/download?encrypted_query_param=${encodeURIComponent(enc)}`;
	}
	function isSilk(bytes) {
		try {
			return isSilk$1(bytes);
		} catch {
			return false;
		}
	}
	/** SILK → PCM → minimal RIFF/WAVE wrapper. */
	function pcmToWav(pcm, sampleRate) {
		const data = pcm instanceof Uint8Array ? pcm : new Uint8Array(pcm);
		const header = /* @__PURE__ */ new ArrayBuffer(44);
		const view = new DataView(header);
		const writeAscii = (offset, text) => {
			for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
		};
		writeAscii(0, "RIFF");
		view.setUint32(4, 36 + data.length, true);
		writeAscii(8, "WAVE");
		writeAscii(12, "fmt ");
		view.setUint32(16, 16, true);
		view.setUint16(20, 1, true);
		view.setUint16(22, 1, true);
		view.setUint32(24, sampleRate, true);
		view.setUint32(28, sampleRate * 2, true);
		view.setUint16(32, 2, true);
		view.setUint16(34, 16, true);
		writeAscii(36, "data");
		view.setUint32(40, data.length, true);
		const out = new Uint8Array(44 + data.length);
		out.set(new Uint8Array(header), 0);
		out.set(data, 44);
		return out;
	}
	async function silkToWav(bytes) {
		for (const rate of [24e3, 16e3]) try {
			const { data, duration } = await decode(bytes, rate);
			if (duration > 0 && data.length) return pcmToWav(data, rate);
		} catch {}
		return null;
	}
	function sleep(ms) {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}
	function randomHex(length) {
		let out = "";
		for (let i = 0; i < length; i++) out += Math.floor(Math.random() * 16).toString(16);
		return out;
	}
	function randomUin() {
		const n = Math.floor(Math.random() * 0xffffffff) >>> 0;
		return btoa(String(n));
	}
	/** Split by Unicode code points so emoji/CJK are never cut in half. */
	function splitByCodePoints(text, max) {
		const cps = Array.from(String(text));
		if (cps.length <= max) return [String(text)];
		const out = [];
		for (let i = 0; i < cps.length; i += max) out.push(cps.slice(i, i + max).join(""));
		return out;
	}
	/** Flatten a text item, keeping quoted content that WeChat attaches to it. */
	function textItemText(item) {
		const text = String(item?.text_item?.text ?? "").trim();
		const ref = item?.ref_msg;
		if (!ref) return text;
		const refType = ref.message_item?.type ?? 0;
		if ([
			2,
			3,
			4,
			5
		].includes(refType)) return text;
		const parts = [];
		if (ref.title) parts.push(String(ref.title).trim());
		if (ref.message_item) {
			const quoted = textItemText(ref.message_item);
			if (quoted) parts.push(quoted);
		}
		if (!parts.length) return text;
		return `[引用：${parts.join(" | ")}]\n${text}`;
	}
	/** Text items only (voice transcripts travel with their audio media descriptor). */
	function textOnly(items) {
		const texts = [];
		for (const item of items || []) if (item?.type === 1) {
			const text = textItemText(item);
			if (text) texts.push(text);
		}
		return texts.join("\n").trim();
	}
	function mediaPlaceholder(failure) {
		const kind = failure?.kind;
		const name = String(failure?.name || "").trim();
		if (kind === "image") return "[图片加载失败]";
		if (kind === "audio") return "[语音加载失败]";
		if (kind === "video") return "[视频加载失败]";
		if (kind === "file") return name ? `[文件加载失败：${name}]` : "[文件加载失败]";
		return "";
	}
	function messageKey(from, message) {
		return `${from}|${message?.message_id ?? ""}|${message?.create_time_ms ?? ""}`;
	}
	function parseSendAck(status, text) {
		let parsed = {};
		try {
			parsed = JSON.parse(String(text || ""));
		} catch {}
		let ok = false;
		if (typeof parsed.ret === "number") ok = parsed.ret === 0;
		else if (typeof parsed.errcode === "number") ok = parsed.errcode === 0;
		else ok = status === 200 && !parsed.errmsg;
		return {
			ok,
			ret: parsed.ret ?? 0,
			errcode: parsed.errcode ?? 0,
			errmsg: String(parsed.errmsg ?? "").trim(),
			raw: String(text || "").slice(0, 300)
		};
	}
	// src/ilink.js
	/** Minimal iLink bot client: long-poll receive + text send. */
	var IlinkClient = class {
		constructor(transport, { baseUrl, channelVersion = CHANNEL_VERSION, cdnBase = CDN_BASE } = {}, token = "") {
			this.transport = transport;
			this.baseUrl = String(baseUrl || "").replace(/\/$/, "");
			this.cdnBase = String(cdnBase || "https://novac2c.cdn.weixin.qq.com/c2c").replace(/\/$/, "");
			this.channelVersion = channelVersion;
			this.token = String(token || "").trim();
		}
		authHeaders() {
			const headers = {
				"Content-Type": "application/json",
				AuthorizationType: "ilink_bot_token",
				"X-WECHAT-UIN": randomUin()
			};
			if (this.token) headers.Authorization = `Bearer ${this.token}`;
			return headers;
		}
		async post(path, body, timeoutMs) {
			const url = `${this.baseUrl}/ilink/bot/${path}`;
			const res = await this.transport.post(url, this.authHeaders(), JSON.stringify(body), timeoutMs);
			if (res.status !== 200) throw new HttpError(`${path} http ${res.status}`, res.status);
			return bodyJson(res);
		}
		/** One long-poll round; an empty reply is normal. */
		async poll(cursor) {
			try {
				const resp = await this.post("getupdates", {
					get_updates_buf: cursor || "",
					base_info: { channel_version: this.channelVersion }
				}, 45e3);
				if (resp.errcode === -14) return {
					messages: [],
					sessionExpired: true
				};
				if (typeof resp.ret === "number" && resp.ret !== 0 || typeof resp.errcode === "number" && resp.errcode !== 0) return {
					messages: [],
					sessionExpired: false,
					error: `getupdates rejected (ret ${resp.ret ?? "?"}, errcode ${resp.errcode ?? "?"})`
				};
				const messages = [];
				for (const raw of resp.msgs || []) {
					const message = await this.toInbound(raw);
					if (message) messages.push(message);
				}
				return {
					messages,
					cursor: String(resp.get_updates_buf || "") || void 0,
					sessionExpired: false
				};
			} catch (error) {
				if (error instanceof HttpError && error.timeout) return {
					messages: [],
					sessionExpired: false,
					error: "getupdates request timeout"
				};
				if (error instanceof HttpError && error.status === 412) return {
					messages: [],
					sessionExpired: false,
					resetCursor: true
				};
				if (error instanceof HttpError && (error.status === 401 || error.status === 403)) return {
					messages: [],
					sessionExpired: true
				};
				return {
					messages: [],
					sessionExpired: false,
					error: String(error?.message ?? error)
				};
			}
		}
		async sendText(to, text, contextToken, chunkSize = MAX_TEXT_CHARS) {
			const recipient = String(to || "").trim();
			if (!recipient) return {
				ok: false,
				ret: 0,
				errcode: 0,
				errmsg: "没有绑定微信账号"
			};
			if (!String(contextToken || "").trim()) return {
				ok: false,
				ret: 0,
				errcode: 0,
				errmsg: "缺少发送凭证：请先在微信里给机器人发一条消息"
			};
			const chunks = splitByCodePoints(String(text || "").trim(), chunkSize);
			if (!chunks.length || !chunks[0]) return {
				ok: false,
				ret: 0,
				errcode: 0,
				errmsg: "消息内容为空"
			};
			for (let i = 0; i < chunks.length; i++) {
				if (i > 0) await sleep(100);
				const result = await this.sendOneText(recipient, chunks[i], contextToken);
				if (!result.ok) return result;
			}
			return {
				ok: true,
				ret: 0,
				errcode: 0,
				errmsg: ""
			};
		}
		async sendOneText(to, text, contextToken) {
			const body = {
				msg: {
					from_user_id: "",
					to_user_id: to,
					client_id: `moozi-${randomHex(8)}`,
					message_type: 2,
					message_state: 2,
					item_list: [{
						type: 1,
						text_item: { text }
					}],
					context_token: contextToken
				},
				base_info: { channel_version: this.channelVersion }
			};
			try {
				const res = await this.transport.post(`${this.baseUrl}/ilink/bot/sendmessage`, this.authHeaders(), JSON.stringify(body), 15e3);
				return {
					...parseSendAck(res.status, bodyText(res)),
					status: res.status
				};
			} catch (error) {
				return {
					ok: false,
					ret: -1,
					errcode: 0,
					errmsg: String(error?.message ?? error)
				};
			}
		}
		async toInbound(raw) {
			if (!raw || typeof raw !== "object") return null;
			if (raw.message_type === 2) return null;
			if (raw.message_type !== 0 && raw.message_type !== 1) return null;
			const from = String(raw.from_user_id || "").trim();
			if (!from) return null;
			const items = Array.isArray(raw.item_list) ? raw.item_list : [];
			const text = textOnly(items);
			const messageId = raw.message_id ? String(raw.message_id) : String(raw.create_time_ms ?? Date.now());
			const { media, failures } = collectMediaItems(items, `msg_${messageId}`);
			if (!text && !media.length && !failures.length) return null;
			return {
				from,
				messageId,
				timeMs: Number(raw.create_time_ms) || Date.now(),
				text,
				media,
				attachmentFailures: failures,
				raw
			};
		}
		/** Download/decrypt media descriptors collected by toInbound(). */
		async downloadMedia(mediaList, prefix = "media") {
			const attachments = [];
			const failures = [];
			const tasks = [];
			let seq = 0;
			for (const descriptor of mediaList || []) {
				const index = ++seq;
				let url;
				try {
					url = buildMediaUrl(this.cdnBase, descriptor.media);
				} catch (error) {
					failures.push({
						kind: descriptor.kind,
						name: descriptor.originalName || descriptor.name,
						reason: String(error?.message ?? error)
					});
					continue;
				}
				const key = parseAesKey(descriptor.aesKey || descriptor.media?.aes_key);
				tasks.push((async () => {
					const res = await this.transport.get(url, {}, 6e4);
					if (res.status !== 200) throw new Error(`http ${res.status}`);
					let data = res.body instanceof Uint8Array ? res.body : new Uint8Array(res.body);
					if (data.length > 31457280) throw new Error(`超过 ${Math.floor(MAX_MEDIA_BYTES / 1048576)}MB`);
					if (key) data = decryptEcb(data, key);
					if (descriptor.kind === "image") {
						const ext = detectImageExt(data);
						attachments.push({
							kind: "image",
							name: `${descriptor.name}_${index}.${ext}`,
							mime: `image/${ext}`,
							data
						});
						return;
					}
					if (descriptor.kind === "audio") {
						if (!isSilk(data)) throw new Error("语音格式不是 SILK");
						const wav = await silkToWav(data);
						if (!wav) throw new Error("语音转码失败");
						attachments.push({
							kind: "audio",
							name: `${descriptor.name}_${index}.wav`,
							mime: "audio/wav",
							data: wav,
							transcript: descriptor.transcript || ""
						});
						return;
					}
					if (descriptor.kind === "video") {
						attachments.push({
							kind: "video",
							name: `${descriptor.name}_${index}.mp4`,
							mime: "video/mp4",
							data
						});
						return;
					}
					attachments.push({
						kind: "file",
						name: `${descriptor.name}_${index}_${descriptor.originalName || "attachment.bin"}`,
						originalName: descriptor.originalName || "attachment.bin",
						mime: descriptor.mime || "application/octet-stream",
						data
					});
				})().catch((error) => {
					failures.push({
						kind: descriptor.kind,
						name: descriptor.originalName || descriptor.name,
						reason: String(error?.message ?? error)
					});
				}));
			}
			await Promise.all(tasks);
			return {
				attachments,
				failures
			};
		}
	};
	function collectMediaItems(items, prefix) {
		const media = [];
		const failures = [];
		let seq = 0;
		for (const item of items) switch (item?.type) {
			case 2: {
				const image = item.image_item;
				if (!image?.media) {
					failures.push({
						kind: "image",
						name: "图片",
						reason: "缺少媒体数据"
					});
					break;
				}
				media.push({
					kind: "image",
					media: image.media,
					aesKey: image.aeskey || image.media.aes_key,
					name: `image_${prefix}_${++seq}`,
					mime: "image/*"
				});
				break;
			}
			case 4: {
				const file = item.file_item;
				if (!file?.media) {
					failures.push({
						kind: "file",
						name: file?.file_name || "附件",
						reason: "缺少媒体数据"
					});
					break;
				}
				media.push({
					kind: "file",
					media: file.media,
					aesKey: file.media.aes_key,
					name: `file_${prefix}_${++seq}`,
					mime: "application/octet-stream",
					originalName: safeFileName(file.file_name || "attachment.bin")
				});
				break;
			}
			case 5: {
				const video = item.video_item;
				if (!video?.media) {
					failures.push({
						kind: "video",
						name: "视频",
						reason: "缺少媒体数据"
					});
					break;
				}
				media.push({
					kind: "video",
					media: video.media,
					aesKey: video.media.aes_key,
					name: `video_${prefix}_${++seq}`,
					mime: "video/mp4"
				});
				break;
			}
			case 3: {
				const voice = item.voice_item;
				if (!voice?.media) {
					failures.push({
						kind: "audio",
						name: "语音",
						reason: "缺少媒体数据"
					});
					break;
				}
				media.push({
					kind: "audio",
					media: voice.media,
					aesKey: voice.media.aes_key,
					name: `voice_${prefix}_${++seq}`,
					mime: "audio/wav",
					transcript: String(voice.text ?? "").trim()
				});
				break;
			}
		}
		return {
			media,
			failures
		};
	}
	// src/state.js
	/** Local auth state (token/cursor) and per-workspace plugin settings. */
	function emptyAuthState() {
		return {
			token: "",
			botId: "",
			baseUrl: "",
			scannedUser: "",
			cursor: "",
			contextToken: "",
			dedup: []
		};
	}
	function normalizeAuthState(raw) {
		const base = emptyAuthState();
		if (!raw || typeof raw !== "object") return base;
		return {
			token: String(raw.token || ""),
			botId: String(raw.botId || ""),
			baseUrl: String(raw.baseUrl || ""),
			scannedUser: String(raw.scannedUser || ""),
			cursor: String(raw.cursor || ""),
			contextToken: String(raw.contextToken || ""),
			dedup: Array.isArray(raw.dedup) ? raw.dedup.map(String).slice(-DEDUP_LIMIT) : []
		};
	}
	function createAuthStore(storage = globalThis.localStorage, key = AUTH_STORAGE_KEY) {
		let state = emptyAuthState();
		let dedupSet = /* @__PURE__ */ new Set();
		let timer = null;
		try {
			state = normalizeAuthState(JSON.parse(storage?.getItem(key) || "null"));
		} catch {
			state = emptyAuthState();
		}
		dedupSet = new Set(state.dedup);
		function scheduleSave() {
			if (timer) return;
			timer = setTimeout(() => {
				timer = null;
				flush();
			}, 300);
		}
		function flush() {
			if (timer) {
				clearTimeout(timer);
				timer = null;
			}
			try {
				storage?.setItem(key, JSON.stringify(state));
			} catch (error) {
				console.warn("[WXLink] 保存登录状态失败:", error);
			}
		}
		return {
			get() {
				return state;
			},
			update(mutator) {
				mutator(state);
				scheduleSave();
			},
			seen(messageKey) {
				if (dedupSet.has(messageKey)) return true;
				dedupSet.add(messageKey);
				state.dedup.push(messageKey);
				if (state.dedup.length > 1e3) {
					state.dedup = state.dedup.slice(-DEDUP_LIMIT);
					dedupSet = new Set(state.dedup);
				}
				scheduleSave();
				return false;
			},
			clear() {
				state = emptyAuthState();
				dedupSet = /* @__PURE__ */ new Set();
				flush();
			},
			flush
		};
	}
	var DEFAULT_SETTINGS = {
		autoImport: true,
		autoReply: false,
		transcribeVoice: true,
		tag: DEFAULT_TAG
	};
	function normalizeSettings(raw) {
		const input = raw && typeof raw === "object" ? raw : {};
		const tag = String(input.tag ?? "微信").trim().slice(0, 20);
		return {
			autoImport: input.autoImport !== false,
			autoReply: input.autoReply === true,
			transcribeVoice: input.transcribeVoice !== false,
			tag: tag || "微信"
		};
	}
	async function loadSettings(api) {
		if (!api?.loadModuleData) return { ...DEFAULT_SETTINGS };
		try {
			const res = await api.loadModuleData(SETTINGS_DATA_TYPE);
			if (res?.success && res.data) return normalizeSettings(res.data);
		} catch (error) {
			console.warn("[WXLink] 读取设置失败:", error);
		}
		return { ...DEFAULT_SETTINGS };
	}
	async function saveSettings(api, settings) {
		if (!api?.saveModuleData) return false;
		try {
			return (await api.saveModuleData(SETTINGS_DATA_TYPE, normalizeSettings(settings)))?.success !== false;
		} catch (error) {
			console.warn("[WXLink] 保存设置失败:", error);
			return false;
		}
	}
	// node_modules/qrcode-generator/dist/qrcode.mjs
	/**
	* qrcode
	* @param typeNumber 1 to 40
	* @param errorCorrectionLevel 'L','M','Q','H'
	*/
	var qrcode = function(typeNumber, errorCorrectionLevel) {
		const PAD0 = 236;
		const PAD1 = 17;
		let _typeNumber = typeNumber;
		const _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
		let _modules = null;
		let _moduleCount = 0;
		let _dataCache = null;
		const _dataList = [];
		const _this = {};
		const makeImpl = function(test, maskPattern) {
			_moduleCount = _typeNumber * 4 + 17;
			_modules = function(moduleCount) {
				const modules = new Array(moduleCount);
				for (let row = 0; row < moduleCount; row += 1) {
					modules[row] = new Array(moduleCount);
					for (let col = 0; col < moduleCount; col += 1) modules[row][col] = null;
				}
				return modules;
			}(_moduleCount);
			setupPositionProbePattern(0, 0);
			setupPositionProbePattern(_moduleCount - 7, 0);
			setupPositionProbePattern(0, _moduleCount - 7);
			setupPositionAdjustPattern();
			setupTimingPattern();
			setupTypeInfo(test, maskPattern);
			if (_typeNumber >= 7) setupTypeNumber(test);
			if (_dataCache == null) _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
			mapData(_dataCache, maskPattern);
		};
		const setupPositionProbePattern = function(row, col) {
			for (let r = -1; r <= 7; r += 1) {
				if (row + r <= -1 || _moduleCount <= row + r) continue;
				for (let c = -1; c <= 7; c += 1) {
					if (col + c <= -1 || _moduleCount <= col + c) continue;
					if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) _modules[row + r][col + c] = true;
					else _modules[row + r][col + c] = false;
				}
			}
		};
		const getBestMaskPattern = function() {
			let minLostPoint = 0;
			let pattern = 0;
			for (let i = 0; i < 8; i += 1) {
				makeImpl(true, i);
				const lostPoint = QRUtil.getLostPoint(_this);
				if (i == 0 || minLostPoint > lostPoint) {
					minLostPoint = lostPoint;
					pattern = i;
				}
			}
			return pattern;
		};
		const setupTimingPattern = function() {
			for (let r = 8; r < _moduleCount - 8; r += 1) {
				if (_modules[r][6] != null) continue;
				_modules[r][6] = r % 2 == 0;
			}
			for (let c = 8; c < _moduleCount - 8; c += 1) {
				if (_modules[6][c] != null) continue;
				_modules[6][c] = c % 2 == 0;
			}
		};
		const setupPositionAdjustPattern = function() {
			const pos = QRUtil.getPatternPosition(_typeNumber);
			for (let i = 0; i < pos.length; i += 1) for (let j = 0; j < pos.length; j += 1) {
				const row = pos[i];
				const col = pos[j];
				if (_modules[row][col] != null) continue;
				for (let r = -2; r <= 2; r += 1) for (let c = -2; c <= 2; c += 1) if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) _modules[row + r][col + c] = true;
				else _modules[row + r][col + c] = false;
			}
		};
		const setupTypeNumber = function(test) {
			const bits = QRUtil.getBCHTypeNumber(_typeNumber);
			for (let i = 0; i < 18; i += 1) {
				const mod = !test && (bits >> i & 1) == 1;
				_modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
			}
			for (let i = 0; i < 18; i += 1) {
				const mod = !test && (bits >> i & 1) == 1;
				_modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
			}
		};
		const setupTypeInfo = function(test, maskPattern) {
			const data = _errorCorrectionLevel << 3 | maskPattern;
			const bits = QRUtil.getBCHTypeInfo(data);
			for (let i = 0; i < 15; i += 1) {
				const mod = !test && (bits >> i & 1) == 1;
				if (i < 6) _modules[i][8] = mod;
				else if (i < 8) _modules[i + 1][8] = mod;
				else _modules[_moduleCount - 15 + i][8] = mod;
			}
			for (let i = 0; i < 15; i += 1) {
				const mod = !test && (bits >> i & 1) == 1;
				if (i < 8) _modules[8][_moduleCount - i - 1] = mod;
				else if (i < 9) _modules[8][15 - i - 1 + 1] = mod;
				else _modules[8][15 - i - 1] = mod;
			}
			_modules[_moduleCount - 8][8] = !test;
		};
		const mapData = function(data, maskPattern) {
			let inc = -1;
			let row = _moduleCount - 1;
			let bitIndex = 7;
			let byteIndex = 0;
			const maskFunc = QRUtil.getMaskFunction(maskPattern);
			for (let col = _moduleCount - 1; col > 0; col -= 2) {
				if (col == 6) col -= 1;
				while (true) {
					for (let c = 0; c < 2; c += 1) if (_modules[row][col - c] == null) {
						let dark = false;
						if (byteIndex < data.length) dark = (data[byteIndex] >>> bitIndex & 1) == 1;
						if (maskFunc(row, col - c)) dark = !dark;
						_modules[row][col - c] = dark;
						bitIndex -= 1;
						if (bitIndex == -1) {
							byteIndex += 1;
							bitIndex = 7;
						}
					}
					row += inc;
					if (row < 0 || _moduleCount <= row) {
						row -= inc;
						inc = -inc;
						break;
					}
				}
			}
		};
		const createBytes = function(buffer, rsBlocks) {
			let offset = 0;
			let maxDcCount = 0;
			let maxEcCount = 0;
			const dcdata = new Array(rsBlocks.length);
			const ecdata = new Array(rsBlocks.length);
			for (let r = 0; r < rsBlocks.length; r += 1) {
				const dcCount = rsBlocks[r].dataCount;
				const ecCount = rsBlocks[r].totalCount - dcCount;
				maxDcCount = Math.max(maxDcCount, dcCount);
				maxEcCount = Math.max(maxEcCount, ecCount);
				dcdata[r] = new Array(dcCount);
				for (let i = 0; i < dcdata[r].length; i += 1) dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
				offset += dcCount;
				const rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
				const modPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1).mod(rsPoly);
				ecdata[r] = new Array(rsPoly.getLength() - 1);
				for (let i = 0; i < ecdata[r].length; i += 1) {
					const modIndex = i + modPoly.getLength() - ecdata[r].length;
					ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
				}
			}
			let totalCodeCount = 0;
			for (let i = 0; i < rsBlocks.length; i += 1) totalCodeCount += rsBlocks[i].totalCount;
			const data = new Array(totalCodeCount);
			let index = 0;
			for (let i = 0; i < maxDcCount; i += 1) for (let r = 0; r < rsBlocks.length; r += 1) if (i < dcdata[r].length) {
				data[index] = dcdata[r][i];
				index += 1;
			}
			for (let i = 0; i < maxEcCount; i += 1) for (let r = 0; r < rsBlocks.length; r += 1) if (i < ecdata[r].length) {
				data[index] = ecdata[r][i];
				index += 1;
			}
			return data;
		};
		const createData = function(typeNumber, errorCorrectionLevel, dataList) {
			const rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);
			const buffer = qrBitBuffer();
			for (let i = 0; i < dataList.length; i += 1) {
				const data = dataList[i];
				buffer.put(data.getMode(), 4);
				buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber));
				data.write(buffer);
			}
			let totalDataCount = 0;
			for (let i = 0; i < rsBlocks.length; i += 1) totalDataCount += rsBlocks[i].dataCount;
			if (buffer.getLengthInBits() > totalDataCount * 8) throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
			if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) buffer.put(0, 4);
			while (buffer.getLengthInBits() % 8 != 0) buffer.putBit(false);
			while (true) {
				if (buffer.getLengthInBits() >= totalDataCount * 8) break;
				buffer.put(PAD0, 8);
				if (buffer.getLengthInBits() >= totalDataCount * 8) break;
				buffer.put(PAD1, 8);
			}
			return createBytes(buffer, rsBlocks);
		};
		_this.addData = function(data, mode) {
			mode = mode || "Byte";
			let newData = null;
			switch (mode) {
				case "Numeric":
					newData = qrNumber(data);
					break;
				case "Alphanumeric":
					newData = qrAlphaNum(data);
					break;
				case "Byte":
					newData = qr8BitByte(data);
					break;
				case "Kanji":
					newData = qrKanji(data);
					break;
				default: throw "mode:" + mode;
			}
			_dataList.push(newData);
			_dataCache = null;
		};
		_this.isDark = function(row, col) {
			if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) throw row + "," + col;
			return _modules[row][col];
		};
		_this.getModuleCount = function() {
			return _moduleCount;
		};
		_this.make = function() {
			if (_typeNumber < 1) {
				let typeNumber = 1;
				for (; typeNumber < 40; typeNumber++) {
					const rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
					const buffer = qrBitBuffer();
					for (let i = 0; i < _dataList.length; i++) {
						const data = _dataList[i];
						buffer.put(data.getMode(), 4);
						buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber));
						data.write(buffer);
					}
					let totalDataCount = 0;
					for (let i = 0; i < rsBlocks.length; i++) totalDataCount += rsBlocks[i].dataCount;
					if (buffer.getLengthInBits() <= totalDataCount * 8) break;
				}
				_typeNumber = typeNumber;
			}
			makeImpl(false, getBestMaskPattern());
		};
		_this.createTableTag = function(cellSize, margin) {
			cellSize = cellSize || 2;
			margin = typeof margin == "undefined" ? cellSize * 4 : margin;
			let qrHtml = "";
			qrHtml += "<table style=\"";
			qrHtml += " border-width: 0px; border-style: none;";
			qrHtml += " border-collapse: collapse;";
			qrHtml += " padding: 0px; margin: " + margin + "px;";
			qrHtml += "\">";
			qrHtml += "<tbody>";
			for (let r = 0; r < _this.getModuleCount(); r += 1) {
				qrHtml += "<tr>";
				for (let c = 0; c < _this.getModuleCount(); c += 1) {
					qrHtml += "<td style=\"";
					qrHtml += " border-width: 0px; border-style: none;";
					qrHtml += " border-collapse: collapse;";
					qrHtml += " padding: 0px; margin: 0px;";
					qrHtml += " width: " + cellSize + "px;";
					qrHtml += " height: " + cellSize + "px;";
					qrHtml += " background-color: ";
					qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
					qrHtml += ";";
					qrHtml += "\"/>";
				}
				qrHtml += "</tr>";
			}
			qrHtml += "</tbody>";
			qrHtml += "</table>";
			return qrHtml;
		};
		_this.createSvgTag = function(cellSize, margin, alt, title) {
			let opts = {};
			if (typeof arguments[0] == "object") {
				opts = arguments[0];
				cellSize = opts.cellSize;
				margin = opts.margin;
				alt = opts.alt;
				title = opts.title;
			}
			cellSize = cellSize || 2;
			margin = typeof margin == "undefined" ? cellSize * 4 : margin;
			alt = typeof alt === "string" ? { text: alt } : alt || {};
			alt.text = alt.text || null;
			alt.id = alt.text ? alt.id || "qrcode-description" : null;
			title = typeof title === "string" ? { text: title } : title || {};
			title.text = title.text || null;
			title.id = title.text ? title.id || "qrcode-title" : null;
			const size = _this.getModuleCount() * cellSize + margin * 2;
			let c, mc, r, mr, qrSvg = "", rect;
			rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
			qrSvg += "<svg version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\"";
			qrSvg += !opts.scalable ? " width=\"" + size + "px\" height=\"" + size + "px\"" : "";
			qrSvg += " viewBox=\"0 0 " + size + " " + size + "\" ";
			qrSvg += " preserveAspectRatio=\"xMinYMin meet\"";
			qrSvg += title.text || alt.text ? " role=\"img\" aria-labelledby=\"" + escapeXml([title.id, alt.id].join(" ").trim()) + "\"" : "";
			qrSvg += ">";
			qrSvg += title.text ? "<title id=\"" + escapeXml(title.id) + "\">" + escapeXml(title.text) + "</title>" : "";
			qrSvg += alt.text ? "<description id=\"" + escapeXml(alt.id) + "\">" + escapeXml(alt.text) + "</description>" : "";
			qrSvg += "<rect width=\"100%\" height=\"100%\" fill=\"white\" cx=\"0\" cy=\"0\"/>";
			qrSvg += "<path d=\"";
			for (r = 0; r < _this.getModuleCount(); r += 1) {
				mr = r * cellSize + margin;
				for (c = 0; c < _this.getModuleCount(); c += 1) if (_this.isDark(r, c)) {
					mc = c * cellSize + margin;
					qrSvg += "M" + mc + "," + mr + rect;
				}
			}
			qrSvg += "\" stroke=\"transparent\" fill=\"black\"/>";
			qrSvg += "</svg>";
			return qrSvg;
		};
		_this.createDataURL = function(cellSize, margin) {
			cellSize = cellSize || 2;
			margin = typeof margin == "undefined" ? cellSize * 4 : margin;
			const size = _this.getModuleCount() * cellSize + margin * 2;
			const min = margin;
			const max = size - margin;
			return createDataURL(size, size, function(x, y) {
				if (min <= x && x < max && min <= y && y < max) {
					const c = Math.floor((x - min) / cellSize);
					const r = Math.floor((y - min) / cellSize);
					return _this.isDark(r, c) ? 0 : 1;
				} else return 1;
			});
		};
		_this.createImgTag = function(cellSize, margin, alt) {
			cellSize = cellSize || 2;
			margin = typeof margin == "undefined" ? cellSize * 4 : margin;
			const size = _this.getModuleCount() * cellSize + margin * 2;
			let img = "";
			img += "<img";
			img += " src=\"";
			img += _this.createDataURL(cellSize, margin);
			img += "\"";
			img += " width=\"";
			img += size;
			img += "\"";
			img += " height=\"";
			img += size;
			img += "\"";
			if (alt) {
				img += " alt=\"";
				img += escapeXml(alt);
				img += "\"";
			}
			img += "/>";
			return img;
		};
		const escapeXml = function(s) {
			let escaped = "";
			for (let i = 0; i < s.length; i += 1) {
				const c = s.charAt(i);
				switch (c) {
					case "<":
						escaped += "&lt;";
						break;
					case ">":
						escaped += "&gt;";
						break;
					case "&":
						escaped += "&amp;";
						break;
					case "\"":
						escaped += "&quot;";
						break;
					default: escaped += c;
				}
			}
			return escaped;
		};
		const _createHalfASCII = function(margin) {
			const cellSize = 1;
			margin = typeof margin == "undefined" ? 2 : margin;
			const size = _this.getModuleCount() * cellSize + margin * 2;
			const min = margin;
			const max = size - margin;
			let y, x, r1, r2, p;
			const blocks = {
				"██": "█",
				"█ ": "▀",
				" █": "▄",
				"  ": " "
			};
			const blocksLastLineNoMargin = {
				"██": "▀",
				"█ ": "▀",
				" █": " ",
				"  ": " "
			};
			let ascii = "";
			for (y = 0; y < size; y += 2) {
				r1 = Math.floor((y - min) / cellSize);
				r2 = Math.floor((y + 1 - min) / cellSize);
				for (x = 0; x < size; x += 1) {
					p = "█";
					if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) p = " ";
					if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) p += " ";
					else p += "█";
					ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
				}
				ascii += "\n";
			}
			if (size % 2 && margin > 0) return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("▀");
			return ascii.substring(0, ascii.length - 1);
		};
		_this.createASCII = function(cellSize, margin) {
			cellSize = cellSize || 1;
			if (cellSize < 2) return _createHalfASCII(margin);
			cellSize -= 1;
			margin = typeof margin == "undefined" ? cellSize * 2 : margin;
			const size = _this.getModuleCount() * cellSize + margin * 2;
			const min = margin;
			const max = size - margin;
			let y, x, r, p;
			const white = Array(cellSize + 1).join("██");
			const black = Array(cellSize + 1).join("  ");
			let ascii = "";
			let line = "";
			for (y = 0; y < size; y += 1) {
				r = Math.floor((y - min) / cellSize);
				line = "";
				for (x = 0; x < size; x += 1) {
					p = 1;
					if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) p = 0;
					line += p ? white : black;
				}
				for (r = 0; r < cellSize; r += 1) ascii += line + "\n";
			}
			return ascii.substring(0, ascii.length - 1);
		};
		_this.renderTo2dContext = function(context, cellSize) {
			cellSize = cellSize || 2;
			const length = _this.getModuleCount();
			for (let row = 0; row < length; row++) for (let col = 0; col < length; col++) {
				context.fillStyle = _this.isDark(row, col) ? "black" : "white";
				context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
			}
		};
		return _this;
	};
	qrcode.stringToBytes = function(s) {
		const bytes = [];
		for (let i = 0; i < s.length; i += 1) {
			const c = s.charCodeAt(i);
			bytes.push(c & 255);
		}
		return bytes;
	};
	/**
	* @param unicodeData base64 string of byte array.
	* [16bit Unicode],[16bit Bytes], ...
	* @param numChars
	*/
	qrcode.createStringToBytes = function(unicodeData, numChars) {
		const unicodeMap = function() {
			const bin = base64DecodeInputStream(unicodeData);
			const read = function() {
				const b = bin.read();
				if (b == -1) throw "eof";
				return b;
			};
			let count = 0;
			const unicodeMap = {};
			while (true) {
				const b0 = bin.read();
				if (b0 == -1) break;
				const b1 = read();
				const b2 = read();
				const b3 = read();
				const k = String.fromCharCode(b0 << 8 | b1);
				unicodeMap[k] = b2 << 8 | b3;
				count += 1;
			}
			if (count != numChars) throw count + " != " + numChars;
			return unicodeMap;
		}();
		const unknownChar = "?".charCodeAt(0);
		return function(s) {
			const bytes = [];
			for (let i = 0; i < s.length; i += 1) {
				const c = s.charCodeAt(i);
				if (c < 128) bytes.push(c);
				else {
					const b = unicodeMap[s.charAt(i)];
					if (typeof b == "number") {
						if ((b & 255) == b) bytes.push(b);
						else {
							bytes.push(b >>> 8);
							bytes.push(b & 255);
						}
					} else bytes.push(unknownChar);
				}
			}
			return bytes;
		};
	};
	var QRMode = {
		MODE_NUMBER: 1,
		MODE_ALPHA_NUM: 2,
		MODE_8BIT_BYTE: 4,
		MODE_KANJI: 8
	};
	var QRErrorCorrectionLevel = {
		L: 1,
		M: 0,
		Q: 3,
		H: 2
	};
	var QRMaskPattern = {
		PATTERN000: 0,
		PATTERN001: 1,
		PATTERN010: 2,
		PATTERN011: 3,
		PATTERN100: 4,
		PATTERN101: 5,
		PATTERN110: 6,
		PATTERN111: 7
	};
	var QRUtil = function() {
		const PATTERN_POSITION_TABLE = [
			[],
			[6, 18],
			[6, 22],
			[6, 26],
			[6, 30],
			[6, 34],
			[
				6,
				22,
				38
			],
			[
				6,
				24,
				42
			],
			[
				6,
				26,
				46
			],
			[
				6,
				28,
				50
			],
			[
				6,
				30,
				54
			],
			[
				6,
				32,
				58
			],
			[
				6,
				34,
				62
			],
			[
				6,
				26,
				46,
				66
			],
			[
				6,
				26,
				48,
				70
			],
			[
				6,
				26,
				50,
				74
			],
			[
				6,
				30,
				54,
				78
			],
			[
				6,
				30,
				56,
				82
			],
			[
				6,
				30,
				58,
				86
			],
			[
				6,
				34,
				62,
				90
			],
			[
				6,
				28,
				50,
				72,
				94
			],
			[
				6,
				26,
				50,
				74,
				98
			],
			[
				6,
				30,
				54,
				78,
				102
			],
			[
				6,
				28,
				54,
				80,
				106
			],
			[
				6,
				32,
				58,
				84,
				110
			],
			[
				6,
				30,
				58,
				86,
				114
			],
			[
				6,
				34,
				62,
				90,
				118
			],
			[
				6,
				26,
				50,
				74,
				98,
				122
			],
			[
				6,
				30,
				54,
				78,
				102,
				126
			],
			[
				6,
				26,
				52,
				78,
				104,
				130
			],
			[
				6,
				30,
				56,
				82,
				108,
				134
			],
			[
				6,
				34,
				60,
				86,
				112,
				138
			],
			[
				6,
				30,
				58,
				86,
				114,
				142
			],
			[
				6,
				34,
				62,
				90,
				118,
				146
			],
			[
				6,
				30,
				54,
				78,
				102,
				126,
				150
			],
			[
				6,
				24,
				50,
				76,
				102,
				128,
				154
			],
			[
				6,
				28,
				54,
				80,
				106,
				132,
				158
			],
			[
				6,
				32,
				58,
				84,
				110,
				136,
				162
			],
			[
				6,
				26,
				54,
				82,
				110,
				138,
				166
			],
			[
				6,
				30,
				58,
				86,
				114,
				142,
				170
			]
		];
		const G15 = 1335;
		const G18 = 7973;
		const G15_MASK = 21522;
		const _this = {};
		const getBCHDigit = function(data) {
			let digit = 0;
			while (data != 0) {
				digit += 1;
				data >>>= 1;
			}
			return digit;
		};
		_this.getBCHTypeInfo = function(data) {
			let d = data << 10;
			while (getBCHDigit(d) - getBCHDigit(G15) >= 0) d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
			return (data << 10 | d) ^ G15_MASK;
		};
		_this.getBCHTypeNumber = function(data) {
			let d = data << 12;
			while (getBCHDigit(d) - getBCHDigit(G18) >= 0) d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
			return data << 12 | d;
		};
		_this.getPatternPosition = function(typeNumber) {
			return PATTERN_POSITION_TABLE[typeNumber - 1];
		};
		_this.getMaskFunction = function(maskPattern) {
			switch (maskPattern) {
				case QRMaskPattern.PATTERN000: return function(i, j) {
					return (i + j) % 2 == 0;
				};
				case QRMaskPattern.PATTERN001: return function(i, j) {
					return i % 2 == 0;
				};
				case QRMaskPattern.PATTERN010: return function(i, j) {
					return j % 3 == 0;
				};
				case QRMaskPattern.PATTERN011: return function(i, j) {
					return (i + j) % 3 == 0;
				};
				case QRMaskPattern.PATTERN100: return function(i, j) {
					return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
				};
				case QRMaskPattern.PATTERN101: return function(i, j) {
					return i * j % 2 + i * j % 3 == 0;
				};
				case QRMaskPattern.PATTERN110: return function(i, j) {
					return (i * j % 2 + i * j % 3) % 2 == 0;
				};
				case QRMaskPattern.PATTERN111: return function(i, j) {
					return (i * j % 3 + (i + j) % 2) % 2 == 0;
				};
				default: throw "bad maskPattern:" + maskPattern;
			}
		};
		_this.getErrorCorrectPolynomial = function(errorCorrectLength) {
			let a = qrPolynomial([1], 0);
			for (let i = 0; i < errorCorrectLength; i += 1) a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
			return a;
		};
		_this.getLengthInBits = function(mode, type) {
			if (1 <= type && type < 10) switch (mode) {
				case QRMode.MODE_NUMBER: return 10;
				case QRMode.MODE_ALPHA_NUM: return 9;
				case QRMode.MODE_8BIT_BYTE: return 8;
				case QRMode.MODE_KANJI: return 8;
				default: throw "mode:" + mode;
			}
			else if (type < 27) switch (mode) {
				case QRMode.MODE_NUMBER: return 12;
				case QRMode.MODE_ALPHA_NUM: return 11;
				case QRMode.MODE_8BIT_BYTE: return 16;
				case QRMode.MODE_KANJI: return 10;
				default: throw "mode:" + mode;
			}
			else if (type < 41) switch (mode) {
				case QRMode.MODE_NUMBER: return 14;
				case QRMode.MODE_ALPHA_NUM: return 13;
				case QRMode.MODE_8BIT_BYTE: return 16;
				case QRMode.MODE_KANJI: return 12;
				default: throw "mode:" + mode;
			}
			else throw "type:" + type;
		};
		_this.getLostPoint = function(qrcode) {
			const moduleCount = qrcode.getModuleCount();
			let lostPoint = 0;
			for (let row = 0; row < moduleCount; row += 1) for (let col = 0; col < moduleCount; col += 1) {
				let sameCount = 0;
				const dark = qrcode.isDark(row, col);
				for (let r = -1; r <= 1; r += 1) {
					if (row + r < 0 || moduleCount <= row + r) continue;
					for (let c = -1; c <= 1; c += 1) {
						if (col + c < 0 || moduleCount <= col + c) continue;
						if (r == 0 && c == 0) continue;
						if (dark == qrcode.isDark(row + r, col + c)) sameCount += 1;
					}
				}
				if (sameCount > 5) lostPoint += 3 + sameCount - 5;
			}
			for (let row = 0; row < moduleCount - 1; row += 1) for (let col = 0; col < moduleCount - 1; col += 1) {
				let count = 0;
				if (qrcode.isDark(row, col)) count += 1;
				if (qrcode.isDark(row + 1, col)) count += 1;
				if (qrcode.isDark(row, col + 1)) count += 1;
				if (qrcode.isDark(row + 1, col + 1)) count += 1;
				if (count == 0 || count == 4) lostPoint += 3;
			}
			for (let row = 0; row < moduleCount; row += 1) for (let col = 0; col < moduleCount - 6; col += 1) if (qrcode.isDark(row, col) && !qrcode.isDark(row, col + 1) && qrcode.isDark(row, col + 2) && qrcode.isDark(row, col + 3) && qrcode.isDark(row, col + 4) && !qrcode.isDark(row, col + 5) && qrcode.isDark(row, col + 6)) lostPoint += 40;
			for (let col = 0; col < moduleCount; col += 1) for (let row = 0; row < moduleCount - 6; row += 1) if (qrcode.isDark(row, col) && !qrcode.isDark(row + 1, col) && qrcode.isDark(row + 2, col) && qrcode.isDark(row + 3, col) && qrcode.isDark(row + 4, col) && !qrcode.isDark(row + 5, col) && qrcode.isDark(row + 6, col)) lostPoint += 40;
			let darkCount = 0;
			for (let col = 0; col < moduleCount; col += 1) for (let row = 0; row < moduleCount; row += 1) if (qrcode.isDark(row, col)) darkCount += 1;
			const ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
			lostPoint += ratio * 10;
			return lostPoint;
		};
		return _this;
	}();
	var QRMath = function() {
		const EXP_TABLE = new Array(256);
		const LOG_TABLE = new Array(256);
		for (let i = 0; i < 8; i += 1) EXP_TABLE[i] = 1 << i;
		for (let i = 8; i < 256; i += 1) EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
		for (let i = 0; i < 255; i += 1) LOG_TABLE[EXP_TABLE[i]] = i;
		const _this = {};
		_this.glog = function(n) {
			if (n < 1) throw "glog(" + n + ")";
			return LOG_TABLE[n];
		};
		_this.gexp = function(n) {
			while (n < 0) n += 255;
			while (n >= 256) n -= 255;
			return EXP_TABLE[n];
		};
		return _this;
	}();
	var qrPolynomial = function(num, shift) {
		if (typeof num.length == "undefined") throw num.length + "/" + shift;
		const _num = function() {
			let offset = 0;
			while (offset < num.length && num[offset] == 0) offset += 1;
			const _num = new Array(num.length - offset + shift);
			for (let i = 0; i < num.length - offset; i += 1) _num[i] = num[i + offset];
			return _num;
		}();
		const _this = {};
		_this.getAt = function(index) {
			return _num[index];
		};
		_this.getLength = function() {
			return _num.length;
		};
		_this.multiply = function(e) {
			const num = new Array(_this.getLength() + e.getLength() - 1);
			for (let i = 0; i < _this.getLength(); i += 1) for (let j = 0; j < e.getLength(); j += 1) num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
			return qrPolynomial(num, 0);
		};
		_this.mod = function(e) {
			if (_this.getLength() - e.getLength() < 0) return _this;
			const ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
			const num = new Array(_this.getLength());
			for (let i = 0; i < _this.getLength(); i += 1) num[i] = _this.getAt(i);
			for (let i = 0; i < e.getLength(); i += 1) num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
			return qrPolynomial(num, 0).mod(e);
		};
		return _this;
	};
	var QRRSBlock = function() {
		const RS_BLOCK_TABLE = [
			[
				1,
				26,
				19
			],
			[
				1,
				26,
				16
			],
			[
				1,
				26,
				13
			],
			[
				1,
				26,
				9
			],
			[
				1,
				44,
				34
			],
			[
				1,
				44,
				28
			],
			[
				1,
				44,
				22
			],
			[
				1,
				44,
				16
			],
			[
				1,
				70,
				55
			],
			[
				1,
				70,
				44
			],
			[
				2,
				35,
				17
			],
			[
				2,
				35,
				13
			],
			[
				1,
				100,
				80
			],
			[
				2,
				50,
				32
			],
			[
				2,
				50,
				24
			],
			[
				4,
				25,
				9
			],
			[
				1,
				134,
				108
			],
			[
				2,
				67,
				43
			],
			[
				2,
				33,
				15,
				2,
				34,
				16
			],
			[
				2,
				33,
				11,
				2,
				34,
				12
			],
			[
				2,
				86,
				68
			],
			[
				4,
				43,
				27
			],
			[
				4,
				43,
				19
			],
			[
				4,
				43,
				15
			],
			[
				2,
				98,
				78
			],
			[
				4,
				49,
				31
			],
			[
				2,
				32,
				14,
				4,
				33,
				15
			],
			[
				4,
				39,
				13,
				1,
				40,
				14
			],
			[
				2,
				121,
				97
			],
			[
				2,
				60,
				38,
				2,
				61,
				39
			],
			[
				4,
				40,
				18,
				2,
				41,
				19
			],
			[
				4,
				40,
				14,
				2,
				41,
				15
			],
			[
				2,
				146,
				116
			],
			[
				3,
				58,
				36,
				2,
				59,
				37
			],
			[
				4,
				36,
				16,
				4,
				37,
				17
			],
			[
				4,
				36,
				12,
				4,
				37,
				13
			],
			[
				2,
				86,
				68,
				2,
				87,
				69
			],
			[
				4,
				69,
				43,
				1,
				70,
				44
			],
			[
				6,
				43,
				19,
				2,
				44,
				20
			],
			[
				6,
				43,
				15,
				2,
				44,
				16
			],
			[
				4,
				101,
				81
			],
			[
				1,
				80,
				50,
				4,
				81,
				51
			],
			[
				4,
				50,
				22,
				4,
				51,
				23
			],
			[
				3,
				36,
				12,
				8,
				37,
				13
			],
			[
				2,
				116,
				92,
				2,
				117,
				93
			],
			[
				6,
				58,
				36,
				2,
				59,
				37
			],
			[
				4,
				46,
				20,
				6,
				47,
				21
			],
			[
				7,
				42,
				14,
				4,
				43,
				15
			],
			[
				4,
				133,
				107
			],
			[
				8,
				59,
				37,
				1,
				60,
				38
			],
			[
				8,
				44,
				20,
				4,
				45,
				21
			],
			[
				12,
				33,
				11,
				4,
				34,
				12
			],
			[
				3,
				145,
				115,
				1,
				146,
				116
			],
			[
				4,
				64,
				40,
				5,
				65,
				41
			],
			[
				11,
				36,
				16,
				5,
				37,
				17
			],
			[
				11,
				36,
				12,
				5,
				37,
				13
			],
			[
				5,
				109,
				87,
				1,
				110,
				88
			],
			[
				5,
				65,
				41,
				5,
				66,
				42
			],
			[
				5,
				54,
				24,
				7,
				55,
				25
			],
			[
				11,
				36,
				12,
				7,
				37,
				13
			],
			[
				5,
				122,
				98,
				1,
				123,
				99
			],
			[
				7,
				73,
				45,
				3,
				74,
				46
			],
			[
				15,
				43,
				19,
				2,
				44,
				20
			],
			[
				3,
				45,
				15,
				13,
				46,
				16
			],
			[
				1,
				135,
				107,
				5,
				136,
				108
			],
			[
				10,
				74,
				46,
				1,
				75,
				47
			],
			[
				1,
				50,
				22,
				15,
				51,
				23
			],
			[
				2,
				42,
				14,
				17,
				43,
				15
			],
			[
				5,
				150,
				120,
				1,
				151,
				121
			],
			[
				9,
				69,
				43,
				4,
				70,
				44
			],
			[
				17,
				50,
				22,
				1,
				51,
				23
			],
			[
				2,
				42,
				14,
				19,
				43,
				15
			],
			[
				3,
				141,
				113,
				4,
				142,
				114
			],
			[
				3,
				70,
				44,
				11,
				71,
				45
			],
			[
				17,
				47,
				21,
				4,
				48,
				22
			],
			[
				9,
				39,
				13,
				16,
				40,
				14
			],
			[
				3,
				135,
				107,
				5,
				136,
				108
			],
			[
				3,
				67,
				41,
				13,
				68,
				42
			],
			[
				15,
				54,
				24,
				5,
				55,
				25
			],
			[
				15,
				43,
				15,
				10,
				44,
				16
			],
			[
				4,
				144,
				116,
				4,
				145,
				117
			],
			[
				17,
				68,
				42
			],
			[
				17,
				50,
				22,
				6,
				51,
				23
			],
			[
				19,
				46,
				16,
				6,
				47,
				17
			],
			[
				2,
				139,
				111,
				7,
				140,
				112
			],
			[
				17,
				74,
				46
			],
			[
				7,
				54,
				24,
				16,
				55,
				25
			],
			[
				34,
				37,
				13
			],
			[
				4,
				151,
				121,
				5,
				152,
				122
			],
			[
				4,
				75,
				47,
				14,
				76,
				48
			],
			[
				11,
				54,
				24,
				14,
				55,
				25
			],
			[
				16,
				45,
				15,
				14,
				46,
				16
			],
			[
				6,
				147,
				117,
				4,
				148,
				118
			],
			[
				6,
				73,
				45,
				14,
				74,
				46
			],
			[
				11,
				54,
				24,
				16,
				55,
				25
			],
			[
				30,
				46,
				16,
				2,
				47,
				17
			],
			[
				8,
				132,
				106,
				4,
				133,
				107
			],
			[
				8,
				75,
				47,
				13,
				76,
				48
			],
			[
				7,
				54,
				24,
				22,
				55,
				25
			],
			[
				22,
				45,
				15,
				13,
				46,
				16
			],
			[
				10,
				142,
				114,
				2,
				143,
				115
			],
			[
				19,
				74,
				46,
				4,
				75,
				47
			],
			[
				28,
				50,
				22,
				6,
				51,
				23
			],
			[
				33,
				46,
				16,
				4,
				47,
				17
			],
			[
				8,
				152,
				122,
				4,
				153,
				123
			],
			[
				22,
				73,
				45,
				3,
				74,
				46
			],
			[
				8,
				53,
				23,
				26,
				54,
				24
			],
			[
				12,
				45,
				15,
				28,
				46,
				16
			],
			[
				3,
				147,
				117,
				10,
				148,
				118
			],
			[
				3,
				73,
				45,
				23,
				74,
				46
			],
			[
				4,
				54,
				24,
				31,
				55,
				25
			],
			[
				11,
				45,
				15,
				31,
				46,
				16
			],
			[
				7,
				146,
				116,
				7,
				147,
				117
			],
			[
				21,
				73,
				45,
				7,
				74,
				46
			],
			[
				1,
				53,
				23,
				37,
				54,
				24
			],
			[
				19,
				45,
				15,
				26,
				46,
				16
			],
			[
				5,
				145,
				115,
				10,
				146,
				116
			],
			[
				19,
				75,
				47,
				10,
				76,
				48
			],
			[
				15,
				54,
				24,
				25,
				55,
				25
			],
			[
				23,
				45,
				15,
				25,
				46,
				16
			],
			[
				13,
				145,
				115,
				3,
				146,
				116
			],
			[
				2,
				74,
				46,
				29,
				75,
				47
			],
			[
				42,
				54,
				24,
				1,
				55,
				25
			],
			[
				23,
				45,
				15,
				28,
				46,
				16
			],
			[
				17,
				145,
				115
			],
			[
				10,
				74,
				46,
				23,
				75,
				47
			],
			[
				10,
				54,
				24,
				35,
				55,
				25
			],
			[
				19,
				45,
				15,
				35,
				46,
				16
			],
			[
				17,
				145,
				115,
				1,
				146,
				116
			],
			[
				14,
				74,
				46,
				21,
				75,
				47
			],
			[
				29,
				54,
				24,
				19,
				55,
				25
			],
			[
				11,
				45,
				15,
				46,
				46,
				16
			],
			[
				13,
				145,
				115,
				6,
				146,
				116
			],
			[
				14,
				74,
				46,
				23,
				75,
				47
			],
			[
				44,
				54,
				24,
				7,
				55,
				25
			],
			[
				59,
				46,
				16,
				1,
				47,
				17
			],
			[
				12,
				151,
				121,
				7,
				152,
				122
			],
			[
				12,
				75,
				47,
				26,
				76,
				48
			],
			[
				39,
				54,
				24,
				14,
				55,
				25
			],
			[
				22,
				45,
				15,
				41,
				46,
				16
			],
			[
				6,
				151,
				121,
				14,
				152,
				122
			],
			[
				6,
				75,
				47,
				34,
				76,
				48
			],
			[
				46,
				54,
				24,
				10,
				55,
				25
			],
			[
				2,
				45,
				15,
				64,
				46,
				16
			],
			[
				17,
				152,
				122,
				4,
				153,
				123
			],
			[
				29,
				74,
				46,
				14,
				75,
				47
			],
			[
				49,
				54,
				24,
				10,
				55,
				25
			],
			[
				24,
				45,
				15,
				46,
				46,
				16
			],
			[
				4,
				152,
				122,
				18,
				153,
				123
			],
			[
				13,
				74,
				46,
				32,
				75,
				47
			],
			[
				48,
				54,
				24,
				14,
				55,
				25
			],
			[
				42,
				45,
				15,
				32,
				46,
				16
			],
			[
				20,
				147,
				117,
				4,
				148,
				118
			],
			[
				40,
				75,
				47,
				7,
				76,
				48
			],
			[
				43,
				54,
				24,
				22,
				55,
				25
			],
			[
				10,
				45,
				15,
				67,
				46,
				16
			],
			[
				19,
				148,
				118,
				6,
				149,
				119
			],
			[
				18,
				75,
				47,
				31,
				76,
				48
			],
			[
				34,
				54,
				24,
				34,
				55,
				25
			],
			[
				20,
				45,
				15,
				61,
				46,
				16
			]
		];
		const qrRSBlock = function(totalCount, dataCount) {
			const _this = {};
			_this.totalCount = totalCount;
			_this.dataCount = dataCount;
			return _this;
		};
		const _this = {};
		const getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
			switch (errorCorrectionLevel) {
				case QRErrorCorrectionLevel.L: return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
				case QRErrorCorrectionLevel.M: return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
				case QRErrorCorrectionLevel.Q: return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
				case QRErrorCorrectionLevel.H: return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
				default: return;
			}
		};
		_this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
			const rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
			if (typeof rsBlock == "undefined") throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
			const length = rsBlock.length / 3;
			const list = [];
			for (let i = 0; i < length; i += 1) {
				const count = rsBlock[i * 3 + 0];
				const totalCount = rsBlock[i * 3 + 1];
				const dataCount = rsBlock[i * 3 + 2];
				for (let j = 0; j < count; j += 1) list.push(qrRSBlock(totalCount, dataCount));
			}
			return list;
		};
		return _this;
	}();
	var qrBitBuffer = function() {
		const _buffer = [];
		let _length = 0;
		const _this = {};
		_this.getBuffer = function() {
			return _buffer;
		};
		_this.getAt = function(index) {
			const bufIndex = Math.floor(index / 8);
			return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
		};
		_this.put = function(num, length) {
			for (let i = 0; i < length; i += 1) _this.putBit((num >>> length - i - 1 & 1) == 1);
		};
		_this.getLengthInBits = function() {
			return _length;
		};
		_this.putBit = function(bit) {
			const bufIndex = Math.floor(_length / 8);
			if (_buffer.length <= bufIndex) _buffer.push(0);
			if (bit) _buffer[bufIndex] |= 128 >>> _length % 8;
			_length += 1;
		};
		return _this;
	};
	var qrNumber = function(data) {
		const _mode = QRMode.MODE_NUMBER;
		const _data = data;
		const _this = {};
		_this.getMode = function() {
			return _mode;
		};
		_this.getLength = function(buffer) {
			return _data.length;
		};
		_this.write = function(buffer) {
			const data = _data;
			let i = 0;
			while (i + 2 < data.length) {
				buffer.put(strToNum(data.substring(i, i + 3)), 10);
				i += 3;
			}
			if (i < data.length) {
				if (data.length - i == 1) buffer.put(strToNum(data.substring(i, i + 1)), 4);
				else if (data.length - i == 2) buffer.put(strToNum(data.substring(i, i + 2)), 7);
			}
		};
		const strToNum = function(s) {
			let num = 0;
			for (let i = 0; i < s.length; i += 1) num = num * 10 + chatToNum(s.charAt(i));
			return num;
		};
		const chatToNum = function(c) {
			if ("0" <= c && c <= "9") return c.charCodeAt(0) - "0".charCodeAt(0);
			throw "illegal char :" + c;
		};
		return _this;
	};
	var qrAlphaNum = function(data) {
		const _mode = QRMode.MODE_ALPHA_NUM;
		const _data = data;
		const _this = {};
		_this.getMode = function() {
			return _mode;
		};
		_this.getLength = function(buffer) {
			return _data.length;
		};
		_this.write = function(buffer) {
			const s = _data;
			let i = 0;
			while (i + 1 < s.length) {
				buffer.put(getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)), 11);
				i += 2;
			}
			if (i < s.length) buffer.put(getCode(s.charAt(i)), 6);
		};
		const getCode = function(c) {
			if ("0" <= c && c <= "9") return c.charCodeAt(0) - "0".charCodeAt(0);
			else if ("A" <= c && c <= "Z") return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
			else switch (c) {
				case " ": return 36;
				case "$": return 37;
				case "%": return 38;
				case "*": return 39;
				case "+": return 40;
				case "-": return 41;
				case ".": return 42;
				case "/": return 43;
				case ":": return 44;
				default: throw "illegal char :" + c;
			}
		};
		return _this;
	};
	var qr8BitByte = function(data) {
		const _mode = QRMode.MODE_8BIT_BYTE;
		const _bytes = qrcode.stringToBytes(data);
		const _this = {};
		_this.getMode = function() {
			return _mode;
		};
		_this.getLength = function(buffer) {
			return _bytes.length;
		};
		_this.write = function(buffer) {
			for (let i = 0; i < _bytes.length; i += 1) buffer.put(_bytes[i], 8);
		};
		return _this;
	};
	var qrKanji = function(data) {
		const _mode = QRMode.MODE_KANJI;
		const stringToBytes = qrcode.stringToBytes;
		(function(c, code) {
			const test = stringToBytes(c);
			if (test.length != 2 || (test[0] << 8 | test[1]) != code) throw "sjis not supported.";
		})("友", 38726);
		const _bytes = stringToBytes(data);
		const _this = {};
		_this.getMode = function() {
			return _mode;
		};
		_this.getLength = function(buffer) {
			return ~~(_bytes.length / 2);
		};
		_this.write = function(buffer) {
			const data = _bytes;
			let i = 0;
			while (i + 1 < data.length) {
				let c = (255 & data[i]) << 8 | 255 & data[i + 1];
				if (33088 <= c && c <= 40956) c -= 33088;
				else if (57408 <= c && c <= 60351) c -= 49472;
				else throw "illegal char at " + (i + 1) + "/" + c;
				c = (c >>> 8 & 255) * 192 + (c & 255);
				buffer.put(c, 13);
				i += 2;
			}
			if (i < data.length) throw "illegal char at " + (i + 1);
		};
		return _this;
	};
	var byteArrayOutputStream = function() {
		const _bytes = [];
		const _this = {};
		_this.writeByte = function(b) {
			_bytes.push(b & 255);
		};
		_this.writeShort = function(i) {
			_this.writeByte(i);
			_this.writeByte(i >>> 8);
		};
		_this.writeBytes = function(b, off, len) {
			off = off || 0;
			len = len || b.length;
			for (let i = 0; i < len; i += 1) _this.writeByte(b[i + off]);
		};
		_this.writeString = function(s) {
			for (let i = 0; i < s.length; i += 1) _this.writeByte(s.charCodeAt(i));
		};
		_this.toByteArray = function() {
			return _bytes;
		};
		_this.toString = function() {
			let s = "";
			s += "[";
			for (let i = 0; i < _bytes.length; i += 1) {
				if (i > 0) s += ",";
				s += _bytes[i];
			}
			s += "]";
			return s;
		};
		return _this;
	};
	var base64EncodeOutputStream = function() {
		let _buffer = 0;
		let _buflen = 0;
		let _length = 0;
		let _base64 = "";
		const _this = {};
		const writeEncoded = function(b) {
			_base64 += String.fromCharCode(encode(b & 63));
		};
		const encode = function(n) {
			if (n < 0) throw "n:" + n;
			else if (n < 26) return 65 + n;
			else if (n < 52) return 97 + (n - 26);
			else if (n < 62) return 48 + (n - 52);
			else if (n == 62) return 43;
			else if (n == 63) return 47;
			else throw "n:" + n;
		};
		_this.writeByte = function(n) {
			_buffer = _buffer << 8 | n & 255;
			_buflen += 8;
			_length += 1;
			while (_buflen >= 6) {
				writeEncoded(_buffer >>> _buflen - 6);
				_buflen -= 6;
			}
		};
		_this.flush = function() {
			if (_buflen > 0) {
				writeEncoded(_buffer << 6 - _buflen);
				_buffer = 0;
				_buflen = 0;
			}
			if (_length % 3 != 0) {
				const padlen = 3 - _length % 3;
				for (let i = 0; i < padlen; i += 1) _base64 += "=";
			}
		};
		_this.toString = function() {
			return _base64;
		};
		return _this;
	};
	var base64DecodeInputStream = function(str) {
		const _str = str;
		let _pos = 0;
		let _buffer = 0;
		let _buflen = 0;
		const _this = {};
		_this.read = function() {
			while (_buflen < 8) {
				if (_pos >= _str.length) {
					if (_buflen == 0) return -1;
					throw "unexpected end of file./" + _buflen;
				}
				const c = _str.charAt(_pos);
				_pos += 1;
				if (c == "=") {
					_buflen = 0;
					return -1;
				} else if (c.match(/^\s$/)) continue;
				_buffer = _buffer << 6 | decode(c.charCodeAt(0));
				_buflen += 6;
			}
			const n = _buffer >>> _buflen - 8 & 255;
			_buflen -= 8;
			return n;
		};
		const decode = function(c) {
			if (65 <= c && c <= 90) return c - 65;
			else if (97 <= c && c <= 122) return c - 97 + 26;
			else if (48 <= c && c <= 57) return c - 48 + 52;
			else if (c == 43) return 62;
			else if (c == 47) return 63;
			else throw "c:" + c;
		};
		return _this;
	};
	var gifImage = function(width, height) {
		const _width = width;
		const _height = height;
		const _data = new Array(width * height);
		const _this = {};
		_this.setPixel = function(x, y, pixel) {
			_data[y * _width + x] = pixel;
		};
		_this.write = function(out) {
			out.writeString("GIF87a");
			out.writeShort(_width);
			out.writeShort(_height);
			out.writeByte(128);
			out.writeByte(0);
			out.writeByte(0);
			out.writeByte(0);
			out.writeByte(0);
			out.writeByte(0);
			out.writeByte(255);
			out.writeByte(255);
			out.writeByte(255);
			out.writeString(",");
			out.writeShort(0);
			out.writeShort(0);
			out.writeShort(_width);
			out.writeShort(_height);
			out.writeByte(0);
			const lzwMinCodeSize = 2;
			const raster = getLZWRaster(lzwMinCodeSize);
			out.writeByte(lzwMinCodeSize);
			let offset = 0;
			while (raster.length - offset > 255) {
				out.writeByte(255);
				out.writeBytes(raster, offset, 255);
				offset += 255;
			}
			out.writeByte(raster.length - offset);
			out.writeBytes(raster, offset, raster.length - offset);
			out.writeByte(0);
			out.writeString(";");
		};
		const bitOutputStream = function(out) {
			const _out = out;
			let _bitLength = 0;
			let _bitBuffer = 0;
			const _this = {};
			_this.write = function(data, length) {
				if (data >>> length != 0) throw "length over";
				while (_bitLength + length >= 8) {
					_out.writeByte(255 & (data << _bitLength | _bitBuffer));
					length -= 8 - _bitLength;
					data >>>= 8 - _bitLength;
					_bitBuffer = 0;
					_bitLength = 0;
				}
				_bitBuffer = data << _bitLength | _bitBuffer;
				_bitLength = _bitLength + length;
			};
			_this.flush = function() {
				if (_bitLength > 0) _out.writeByte(_bitBuffer);
			};
			return _this;
		};
		const getLZWRaster = function(lzwMinCodeSize) {
			const clearCode = 1 << lzwMinCodeSize;
			const endCode = (1 << lzwMinCodeSize) + 1;
			let bitLength = lzwMinCodeSize + 1;
			const table = lzwTable();
			for (let i = 0; i < clearCode; i += 1) table.add(String.fromCharCode(i));
			table.add(String.fromCharCode(clearCode));
			table.add(String.fromCharCode(endCode));
			const byteOut = byteArrayOutputStream();
			const bitOut = bitOutputStream(byteOut);
			bitOut.write(clearCode, bitLength);
			let dataIndex = 0;
			let s = String.fromCharCode(_data[dataIndex]);
			dataIndex += 1;
			while (dataIndex < _data.length) {
				const c = String.fromCharCode(_data[dataIndex]);
				dataIndex += 1;
				if (table.contains(s + c)) s = s + c;
				else {
					bitOut.write(table.indexOf(s), bitLength);
					if (table.size() < 4095) {
						if (table.size() == 1 << bitLength) bitLength += 1;
						table.add(s + c);
					}
					s = c;
				}
			}
			bitOut.write(table.indexOf(s), bitLength);
			bitOut.write(endCode, bitLength);
			bitOut.flush();
			return byteOut.toByteArray();
		};
		const lzwTable = function() {
			const _map = {};
			let _size = 0;
			const _this = {};
			_this.add = function(key) {
				if (_this.contains(key)) throw "dup key:" + key;
				_map[key] = _size;
				_size += 1;
			};
			_this.size = function() {
				return _size;
			};
			_this.indexOf = function(key) {
				return _map[key];
			};
			_this.contains = function(key) {
				return typeof _map[key] != "undefined";
			};
			return _this;
		};
		return _this;
	};
	var createDataURL = function(width, height, getPixel) {
		const gif = gifImage(width, height);
		for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) gif.setPixel(x, y, getPixel(x, y));
		const b = byteArrayOutputStream();
		gif.write(b);
		const base64 = base64EncodeOutputStream();
		const bytes = b.toByteArray();
		for (let i = 0; i < bytes.length; i += 1) base64.writeByte(bytes[i]);
		base64.flush();
		return "data:image/gif;base64," + base64;
	};
	qrcode.stringToBytes;
	// src/qr.js
	/** QR scan login flow for the iLink bot gateway. */
	var QR_PROACTIVE_REFRESH_AT = 8e4;
	var MAX_REFRESH = 3;
	var DEFAULT_DEADLINE = 48e4;
	async function fetchBotQrCode(transport, apiBase = ILINK_DEFAULT_BASE) {
		const url = `${apiBase.replace(/\/$/, "")}/ilink/bot/get_bot_qrcode?bot_type=3`;
		const res = await transport.get(url, {}, 2e4);
		if (res.status !== 200) throw new Error(`get_bot_qrcode http ${res.status}`);
		const out = bodyJson(res);
		if (!out?.qrcode || !out?.qrcode_img_content) throw new Error(`二维码响应缺少字段：${JSON.stringify(out).slice(0, 160)}`);
		return {
			qrKey: String(out.qrcode),
			qrContent: String(out.qrcode_img_content).trim()
		};
	}
	async function pollQrStatus(transport, apiBase, qrKey) {
		const url = `${apiBase.replace(/\/$/, "")}/ilink/bot/get_qrcode_status?qrcode=${encodeURIComponent(qrKey)}`;
		try {
			const res = await transport.get(url, { "iLink-App-ClientVersion": "1" }, 4e4);
			if (res.status !== 200) throw new Error(`get_qrcode_status http ${res.status}`);
			return bodyJson(res);
		} catch (error) {
			if (error instanceof HttpError && error.timeout) return { status: "wait" };
			throw error;
		}
	}
	/**
	* Full scan-login loop: fetch a code, poll until confirmed, refresh up to three
	* times on expiry. Returns null on timeout/cancel/error.
	*/
	async function loginLoop(transport, callbacks = {}) {
		const apiBase = callbacks.apiBase || "https://ilinkai.weixin.qq.com";
		const timeoutMs = callbacks.timeoutMs || DEFAULT_DEADLINE;
		const cancelled = typeof callbacks.cancelled === "function" ? callbacks.cancelled : () => false;
		const onQr = typeof callbacks.onQr === "function" ? callbacks.onQr : () => {};
		const onState = typeof callbacks.onState === "function" ? callbacks.onState : () => {};
		const onError = typeof callbacks.onError === "function" ? callbacks.onError : () => {};
		const deadline = Date.now() + timeoutMs;
		let current;
		let fetchedAt = 0;
		let refreshCount = 0;
		let scannedNotified = false;
		const refresh = async () => {
			const qr = await fetchBotQrCode(transport, apiBase);
			current = qr;
			fetchedAt = Date.now();
			scannedNotified = false;
			onQr(qr.qrContent, qr.qrKey);
			onState("waiting");
			return qr;
		};
		try {
			await refresh();
		} catch (error) {
			onError(`获取二维码失败：${String(error?.message ?? error)}`);
			return null;
		}
		while (Date.now() < deadline) {
			if (cancelled()) return null;
			if (Date.now() - fetchedAt > QR_PROACTIVE_REFRESH_AT && refreshCount < MAX_REFRESH) {
				refreshCount++;
				try {
					await refresh();
				} catch (error) {
					onError(`刷新二维码失败：${String(error?.message ?? error)}`);
					await sleep(1e3);
					continue;
				}
			}
			let status;
			try {
				status = await pollQrStatus(transport, apiBase, current.qrKey);
			} catch (error) {
				onError(`查询扫码状态失败：${String(error?.message ?? error)}`);
				await sleep(1e3);
				continue;
			}
			if (cancelled()) return null;
			const state = String(status?.status || "");
			if (state === "wait" || state === "") {
				await sleep(250);
				continue;
			}
			if (state === "scaned") {
				if (!scannedNotified) {
					scannedNotified = true;
					onState("scanned");
				}
				await sleep(300);
				continue;
			}
			if (state === "expired") {
				refreshCount++;
				if (refreshCount > MAX_REFRESH) {
					onError("二维码多次过期，请重新发起连接");
					return null;
				}
				try {
					await refresh();
				} catch (error) {
					onError(`刷新二维码失败：${String(error?.message ?? error)}`);
					await sleep(1e3);
				}
				continue;
			}
			if (state === "confirmed") {
				const token = String(status.bot_token || "").trim();
				const botId = String(status.ilink_bot_id || "").trim();
				if (!token || !botId) {
					onError("扫码已确认，但网关没有返回登录凭证");
					return null;
				}
				onState("confirmed");
				return {
					token,
					botId,
					baseUrl: String(status.baseurl || "").trim() || apiBase,
					scannedUser: String(status.ilink_user_id || "").trim()
				};
			}
			await sleep(500);
		}
		onError("二维码登录超时，请重新发起连接");
		return null;
	}
	/** Render the scanned URL as a QR data URL (GIF, no DOM required). */
	function qrDataUrl(content) {
		const qr = qrcode(0, "M");
		qr.addData(String(content));
		qr.make();
		return qr.createDataURL(6, 4);
	}
	// src/memoria.js
	/** Convert a received WeChat message into a 随记 (memoria) item. */
	function normalizeText(text) {
		return String(text || "").replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
	}
	function memoriaTitle(text) {
		const firstLine = normalizeText(text).split("\n").map((line) => line.trim()).find(Boolean);
		if (!firstLine) return "";
		return Array.from(firstLine).slice(0, 30).join("");
	}
	function textToDoc(text) {
		const lines = normalizeText(text).split("\n");
		const content = [];
		for (const line of lines) {
			const value = line.trimEnd();
			if (!value) content.push({ type: "paragraph" });
			else content.push({
				type: "paragraph",
				content: [{
					type: "text",
					text: value
				}]
			});
		}
		if (!content.length) content.push({ type: "paragraph" });
		return {
			type: "doc",
			content
		};
	}
	function fallbackTitle(kinds) {
		if (kinds.includes("image")) return "微信图片";
		if (kinds.includes("audio")) return "微信语音";
		if (kinds.includes("video")) return "微信视频";
		if (kinds.includes("file")) return "微信文件";
		return "微信消息";
	}
	/**
	* 旧版微信语音随记迁移：旧结构把转写文字放在音频节点之前（普通段落），
	* 现改为音频在前、转写段落收进其后的引用块（与新版写入结构一致）。
	* 只匹配「一个 customAudio 结尾 + 前面全是 paragraph」的微信条目；其它条目返回 null。
	*/
	function migrateLegacyVoiceItem(item, allowedTags = ["微信"]) {
		if (!item || typeof item !== "object") return null;
		if (!(Array.isArray(item.tags) ? item.tags.map(String) : []).some((tag) => allowedTags.includes(tag))) return null;
		const nodes = item.content?.content;
		if (!Array.isArray(nodes) || nodes.length < 2) return null;
		const audio = nodes[nodes.length - 1];
		if (audio?.type !== "customAudio") return null;
		const before = nodes.slice(0, -1);
		if (!before.length || !before.every((node) => node?.type === "paragraph")) return null;
		return {
			...item,
			content: {
				...item.content,
				content: [audio, {
					type: "blockquote",
					content: before
				}]
			}
		};
	}
	function buildMemoriaItem({ id, text, tag, now = Date.now(), mediaNodes = [], mediaKinds = [], textNodes: providedTextNodes = null }) {
		const normalized = normalizeText(text);
		if (!normalized && !mediaNodes.length) return null;
		const nodes = [...Array.isArray(providedTextNodes) ? providedTextNodes : normalized ? textToDoc(normalized).content : [], ...mediaNodes];
		if (!nodes.length) nodes.push({ type: "paragraph" });
		const title = memoriaTitle(normalized) || fallbackTitle(mediaKinds);
		const plainText = normalized || title;
		const createdAt = Number(now) || Date.now();
		const tags = tag ? [String(tag)] : [];
		return {
			id: String(id),
			uid: `uid-${createdAt}-${Math.random().toString(36).slice(2, 11)}`,
			type: "memoria",
			title,
			content: {
				type: "doc",
				content: nodes
			},
			footnotes: [],
			text: plainText,
			tags,
			createdAt,
			updatedAt: createdAt,
			isPinned: false,
			isStarred: false,
			location: "",
			fileName: String(id)
		};
	}
	// src/mentions.js
	/** Inline @date parsing for WeChat messages. Supported: YYYY-MM-DD / YYYY/M/D,
	*  今天/今日/昨天/昨日/明天/明日/前天/后天, N天前/N天后 (Arabic or Chinese 1-99). */
	var CN_DIGITS = {
		零: 0,
		一: 1,
		二: 2,
		两: 2,
		三: 3,
		四: 4,
		五: 5,
		六: 6,
		七: 7,
		八: 8,
		九: 9
	};
	function parseNumber(text) {
		const value = String(text || "").trim();
		if (/^\d+$/.test(value)) return Number(value);
		const index = value.indexOf("十");
		if (index === -1) return value.length === 1 ? CN_DIGITS[value] ?? NaN : NaN;
		const tens = index === 0 ? 1 : CN_DIGITS[value[0]];
		const ones = index === value.length - 1 ? 0 : CN_DIGITS[value[index + 1]];
		if (tens == null || ones == null) return NaN;
		return tens * 10 + ones;
	}
	function formatDate(date) {
		const pad = (value) => String(value).padStart(2, "0");
		return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
	}
	function buildDate(year, month, day) {
		if (month < 1 || month > 12 || day < 1 || day > 31) return null;
		const date = new Date(year, month - 1, day);
		if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
		return formatDate(date);
	}
	function resolveDateToken(token, now = /* @__PURE__ */ new Date()) {
		const value = String(token || "").trim();
		const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
		const separated = value.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
		if (separated) return buildDate(Number(separated[1]), Number(separated[2]), Number(separated[3]));
		if (/^(今天|今日)$/.test(value)) return formatDate(base);
		if (/^(昨天|昨日)$/.test(value)) {
			base.setDate(base.getDate() - 1);
			return formatDate(base);
		}
		if (/^(明天|明日)$/.test(value)) {
			base.setDate(base.getDate() + 1);
			return formatDate(base);
		}
		if (/^(前天|前日)$/.test(value)) {
			base.setDate(base.getDate() - 2);
			return formatDate(base);
		}
		if (/^(后天|后日)$/.test(value)) {
			base.setDate(base.getDate() + 2);
			return formatDate(base);
		}
		const shifted = value.match(/^(\d+|[零一二三四五六七八九十两]{1,3})天(前|后)$/);
		if (shifted) {
			const amount = parseNumber(shifted[1]);
			if (!Number.isFinite(amount) || amount < 0) return null;
			base.setDate(base.getDate() + (shifted[2] === "前" ? -amount : amount));
			return formatDate(base);
		}
		return null;
	}
	var MENTION_PATTERN = /@((?:\d{4})[-/.]\d{1,2}[-/.]\d{1,2}|今天|今日|昨天|昨日|明天|明日|前天|前日|后天|后日|(?:\d+|[零一二三四五六七八九十两]{1,3})天[前后])/g;
	/** Find inline date mentions; each token includes the resolved YYYY-MM-DD date. */
	function findDateMentions(text, now = /* @__PURE__ */ new Date()) {
		const source = String(text || "");
		const matches = [];
		const pattern = new RegExp(MENTION_PATTERN.source, "g");
		let match;
		while (match = pattern.exec(source)) {
			const date = resolveDateToken(match[1], now);
			if (!date) continue;
			matches.push({
				start: match.index,
				end: match.index + match[0].length,
				raw: match[0],
				date,
				label: date
			});
		}
		return matches;
	}
	/** Build ProseMirror paragraphs; resolved dates become journal mention nodes. */
	function buildTextDoc(text, mentionMap = /* @__PURE__ */ new Map(), now = /* @__PURE__ */ new Date()) {
		const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n");
		const content = [];
		for (const line of lines) {
			const mentions = findDateMentions(line, now);
			if (!mentions.length) {
				if (!line) content.push({ type: "paragraph" });
				else content.push({
					type: "paragraph",
					content: [{
						type: "text",
						text: line
					}]
				});
				continue;
			}
			const nodes = [];
			let cursor = 0;
			const pushText = (value) => {
				if (!value) return;
				const last = nodes[nodes.length - 1];
				if (last?.type === "text") last.text += value;
				else nodes.push({
					type: "text",
					text: value
				});
			};
			for (const mention of mentions) {
				pushText(line.slice(cursor, mention.start));
				const id = mentionMap instanceof Map ? mentionMap.get(mention.date) : mentionMap?.[mention.date];
				if (id) nodes.push({
					type: "mention",
					attrs: {
						id,
						label: mention.label,
						kind: "card",
						cardType: "journal",
						mentionSuggestionChar: "@"
					}
				});
				else pushText(mention.raw);
				cursor = mention.end;
			}
			pushText(line.slice(cursor));
			content.push(nodes.length ? {
				type: "paragraph",
				content: nodes
			} : { type: "paragraph" });
		}
		return {
			type: "doc",
			content: content.length ? content : [{ type: "paragraph" }]
		};
	}
	// src/receipts.js
	/** Build one batched receipt for messages saved in the same polling round. */
	function buildReceiptText(receipts) {
		const list = Array.isArray(receipts) ? receipts.filter(Boolean) : [];
		if (!list.length) return "";
		if (list.length === 1) return `已保存到随记 · ${formatTime(list[0].timeMs)}`;
		return `已保存 ${list.length} 条微信消息到随记`;
	}
	function formatTime(ms) {
		const value = Number(ms);
		return (Number.isFinite(value) && value > 0 ? new Date(value) : /* @__PURE__ */ new Date()).toLocaleTimeString("zh-CN", {
			hour: "2-digit",
			minute: "2-digit"
		});
	}
	// src/routing.js
	/** First-line WeChat routing triggers. */
	var ROUTE_TRIGGERS = {
		"#存到日记": "journal",
		"#存为笔记": "note"
	};
	function parseRouteTrigger(text) {
		const value = String(text || "").replace(/\r\n?/g, "\n");
		const newline = value.indexOf("\n");
		const route = ROUTE_TRIGGERS[(newline === -1 ? value : value.slice(0, newline)).trim()];
		if (!route) return null;
		return {
			route,
			body: newline === -1 ? "" : value.slice(newline + 1).replace(/^\n+/, "")
		};
	}
	function dateStamp(ms) {
		const date = new Date(Number(ms) || Date.now());
		const pad = (n) => String(n).padStart(2, "0");
		return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
	}
	function dateTitle(ms) {
		const date = new Date(Number(ms) || Date.now());
		return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
	}
	var MARKER_PATTERN = /^#待办(?:\s+(.*))?$/;
	function parseTodoCommand(text) {
		const source = String(text || "").replace(/\r\n?/g, "\n");
		if (!source.includes("#待办")) return null;
		const blocks = [];
		let inBlock = false;
		let matched = false;
		for (const raw of source.split("\n")) {
			const line = raw.trim();
			if (!line) continue;
			const marker = line.match(MARKER_PATTERN);
			if (marker) {
				matched = true;
				const inline = String(marker[1] || "").trim();
				if (inline) blocks.push({
					kind: "todo",
					text: inline
				});
				else inBlock = !inBlock;
				continue;
			}
			blocks.push({
				kind: inBlock ? "todo" : "text",
				text: line
			});
		}
		if (!matched) return null;
		return {
			blocks,
			todos: blocks.filter((block) => block.kind === "todo")
		};
	}
	/** 生成任务节点的 blockId（与宿主 generateTaskBlockId 同格式：13 位时间戳 + 6 位 36 进制）。 */
	function generateTodoBlockId(now = Date.now()) {
		return `${now}${Math.floor(Math.random() * 0x81bf1000).toString(36).padStart(6, "0")}`;
	}
	/** 把解析结果转成 ProseMirror 节点：待办行是 flatListItem（type=task），其余行是段落。 */
	function buildTodoNodes(blocks, now = Date.now()) {
		const nodes = [];
		for (const block of blocks || []) {
			const text = String(block?.text || "").trim();
			if (!text) continue;
			if (block.kind === "todo") nodes.push({
				type: "flatListItem",
				attrs: {
					type: "task",
					checked: false,
					createdAt: now,
					id: generateTodoBlockId(now)
				},
				content: [{
					type: "paragraph",
					content: [{
						type: "text",
						text
					}]
				}]
			});
			else nodes.push({
				type: "paragraph",
				content: [{
					type: "text",
					text
				}]
			});
		}
		return nodes;
	}
	/** 待办块的纯文本（去掉了 #待办 标记），用于随记标题与搜索文本。 */
	function todoPlainText(blocks) {
		return (blocks || []).map((block) => String(block?.text || "").trim()).filter(Boolean).join("\n");
	}
	var NETWORK_BACKOFF = [
		2e3,
		4e3,
		8e3,
		16e3,
		32e3,
		6e4
	];
	var RATE_BACKOFF = [
		6e4,
		3e5,
		9e5,
		18e5,
		36e5
	];
	function backoffMs(attempts, kind = "retryable") {
		const steps = kind === "rate-limited" ? RATE_BACKOFF : NETWORK_BACKOFF;
		return steps[Math.max(0, Math.min(steps.length - 1, Number(attempts) - 1))];
	}
	function normalizeOutbox(raw) {
		if (!Array.isArray(raw)) return [];
		return raw.filter((item) => item && typeof item === "object").map((item) => ({
			id: String(item.id || ""),
			text: String(item.text || ""),
			source: String(item.source || "manual"),
			attempts: Math.max(0, Number(item.attempts) || 0),
			createdAt: Number(item.createdAt) || Date.now(),
			nextAttemptAt: Number(item.nextAttemptAt) || 0,
			lastError: String(item.lastError || "")
		})).filter((item) => item.id && item.text).slice(-50);
	}
	function classifySendResult(result) {
		const ret = Number(result?.ret);
		const errcode = Number(result?.errcode);
		const status = Number(result?.status);
		const errmsg = String(result?.errmsg || "");
		if (result?.ok) return "ok";
		if (ret === -14 || errcode === -14) return "session-expired";
		if (/missing context_token|缺少发送凭证/i.test(errmsg)) return "missing-token";
		if (ret === -2 || errcode === -2 || status === 429) return "rate-limited";
		if (/rate limit|too many|frequent|限流/i.test(errmsg)) return "rate-limited";
		if (ret === -1 || status >= 500) return "retryable";
		if (/timeout|timed out|abort|network|ECONNRESET|ETIMEDOUT|ECONNREFUSED/i.test(errmsg)) return "retryable";
		return "permanent";
	}
	function createOutboxStore(storage = globalThis.localStorage) {
		let queue = [];
		try {
			queue = normalizeOutbox(JSON.parse(storage?.getItem("moozi:wxlink:outbox") || "null"));
		} catch {
			queue = [];
		}
		function persist() {
			try {
				storage?.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(queue));
			} catch (error) {
				console.warn("[WXLink] 保存发送队列失败:", error);
			}
		}
		return {
			getQueue() {
				return queue;
			},
			enqueue(text, source = "manual", nextAttemptAt = 0) {
				const now = Date.now();
				const item = {
					id: `${now}_${Math.random().toString(36).slice(2, 8)}`,
					text: String(text || "").trim(),
					source,
					attempts: 0,
					createdAt: now,
					nextAttemptAt: Number(nextAttemptAt) || now,
					lastError: ""
				};
				if (!item.text) return null;
				queue.push(item);
				if (queue.length > 50) queue = queue.slice(-50);
				persist();
				return item;
			},
			update(id, patch) {
				const item = queue.find((entry) => entry.id === id);
				if (!item) return null;
				Object.assign(item, patch || {});
				persist();
				return item;
			},
			remove(id) {
				queue = queue.filter((entry) => entry.id !== id);
				persist();
			},
			/** New inbound context token may have been the stale credential behind a
			*  ret=-2; give queued messages another immediate attempt. */
			resetBackoff(now = Date.now()) {
				let changed = false;
				for (const item of queue) if (item.attempts || item.nextAttemptAt > now) {
					item.attempts = 0;
					item.nextAttemptAt = now;
					changed = true;
				}
				if (changed) persist();
			},
			clear() {
				queue = [];
				persist();
			},
			flush: persist
		};
	}
	// src/ui.js
	var toastEl = null;
	var toastTimer = null;
	function removeToast() {
		if (toastTimer) {
			clearTimeout(toastTimer);
			toastTimer = null;
		}
		toastEl?.remove();
		toastEl = null;
	}
	function notify(message, { tone = "info", duration = 2600 } = {}) {
		const text = String(message || "").trim();
		if (!text || typeof document === "undefined") return;
		removeToast();
		toastEl = document.createElement("div");
		toastEl.className = `wxlink-toast is-${tone}`;
		toastEl.textContent = text;
		document.body.appendChild(toastEl);
		requestAnimationFrame(() => toastEl?.classList.add("is-visible"));
		toastTimer = setTimeout(() => {
			toastEl?.classList.remove("is-visible");
			toastTimer = setTimeout(removeToast, 200);
		}, duration);
	}
	// src/runtime.js
	var PLUGIN_ID = "wxlink";
	var PLUGIN_NAME = "微信直连";
	var ui = Vue.reactive({
		conn: "disconnected",
		error: "",
		settings: normalizeSettings(null),
		auth: {
			botId: "",
			scannedUser: ""
		},
		lastMessageAt: 0,
		lastMessagePreview: "",
		sending: false,
		pendingCount: 0,
		nextRetryAt: 0,
		qr: {
			active: false,
			dataUrl: "",
			state: "idle",
			error: ""
		}
	});
	function api() {
		return window.electronAPI;
	}
	var authStore = createAuthStore();
	var outboxStore = createOutboxStore();
	var transport = null;
	var polling = false;
	var pollGeneration = 0;
	var loginActive = false;
	var loginGeneration = 0;
	var sendingNow = false;
	var queueTimer = null;
	var queueBusy = false;
	var queuePendingDelay = null;
	var MEDIA_BATCH_DELAY = 2e3;
	var MEDIA_BATCH_WINDOW = 2e3;
	var mediaBatch = null;
	var mediaBatchTimer = null;
	function getTransport() {
		if (!transport) transport = createHostTransport(api());
		return transport;
	}
	function makeClient() {
		const auth = authStore.get();
		return new IlinkClient(getTransport(), { baseUrl: auth.baseUrl }, auth.token);
	}
	function refreshAuthUi() {
		const auth = authStore.get();
		ui.auth.botId = auth.botId;
		ui.auth.scannedUser = auth.scannedUser;
	}
	function syncAuthUi() {
		refreshAuthUi();
	}
	function hasCredentials() {
		const auth = authStore.get();
		return !!(auth.token && auth.scannedUser);
	}
	function setConn(state, error = "") {
		ui.conn = state;
		ui.error = error;
	}
	function refreshOutboxUi() {
		const queue = outboxStore.getQueue();
		ui.pendingCount = queue.length;
		ui.nextRetryAt = queue[0]?.nextAttemptAt || 0;
	}
	function scheduleQueue(delay = 0) {
		const wait = Math.max(0, Number(delay) || 0);
		if (!outboxStore.getQueue().length) {
			if (queueTimer) {
				clearTimeout(queueTimer);
				queueTimer = null;
			}
			queuePendingDelay = null;
			return;
		}
		if (queueBusy) {
			queuePendingDelay = queuePendingDelay == null ? wait : Math.min(queuePendingDelay, wait);
			return;
		}
		if (queueTimer) clearTimeout(queueTimer);
		queueTimer = setTimeout(() => {
			queueTimer = null;
			processQueue();
		}, wait);
	}
	async function sendWithLock(to, text, contextToken) {
		if (sendingNow) return {
			ok: false,
			ret: -1,
			errcode: 0,
			errmsg: "busy"
		};
		sendingNow = true;
		try {
			return await makeClient().sendText(to, text, contextToken);
		} finally {
			sendingNow = false;
		}
	}
	function enqueueSend(text, source, nextAttemptAt, lastError = "") {
		const item = outboxStore.enqueue(text, source, nextAttemptAt);
		if (item && lastError) outboxStore.update(item.id, { lastError });
		refreshOutboxUi();
		return item;
	}
	async function processQueue() {
		if (queueBusy) return;
		queueBusy = true;
		try {
			for (;;) {
				const auth = authStore.get();
				if (!auth.token || !auth.scannedUser) break;
				const queue = outboxStore.getQueue();
				if (!queue.length) break;
				const item = queue[0];
				const now = Date.now();
				if (item.nextAttemptAt > now) {
					scheduleQueue(item.nextAttemptAt - now);
					break;
				}
				if (!auth.contextToken) {
					scheduleQueue(6e4);
					break;
				}
				if (sendingNow) {
					scheduleQueue(1500);
					break;
				}
				let result;
				try {
					result = await sendWithLock(auth.scannedUser, item.text, auth.contextToken);
				} catch (error) {
					result = {
						ok: false,
						ret: -1,
						errcode: 0,
						errmsg: String(error?.message ?? error)
					};
				}
				const kind = classifySendResult(result);
				if (kind === "ok") {
					outboxStore.remove(item.id);
					refreshOutboxUi();
					if (item.source !== "auto-reply") notify("排队消息已发送");
					continue;
				}
				if (kind === "session-expired") {
					setConn("expired", "登录已过期，请重新扫码连接");
					break;
				}
				if (kind === "missing-token") {
					scheduleQueue(6e4);
					break;
				}
				if (kind === "rate-limited" || kind === "retryable") {
					const attempts = item.attempts + 1;
					const delay = backoffMs(attempts, kind);
					outboxStore.update(item.id, {
						attempts,
						nextAttemptAt: Date.now() + delay,
						lastError: result.errmsg || (kind === "rate-limited" ? "rate limited" : "network error")
					});
					refreshOutboxUi();
					scheduleQueue(delay);
					break;
				}
				outboxStore.remove(item.id);
				refreshOutboxUi();
				notify(`消息发送失败：${result.errmsg || "网关拒绝"}`, {
					tone: "error",
					duration: 4e3
				});
			}
		} finally {
			queueBusy = false;
			const delay = queuePendingDelay;
			queuePendingDelay = null;
			if (delay != null) scheduleQueue(delay);
		}
	}
	function stopQueue() {
		if (queueTimer) {
			clearTimeout(queueTimer);
			queueTimer = null;
		}
		queuePendingDelay = null;
	}
	function clearOutbox() {
		outboxStore.clear();
		refreshOutboxUi();
		stopQueue();
		notify("已清空待发送队列");
	}
	function retryOutbox() {
		if (!outboxStore.getQueue().length) return;
		outboxStore.resetBackoff();
		refreshOutboxUi();
		scheduleQueue(0);
		notify("已立即重试待发送消息");
	}
	async function init() {
		await reloadSettings();
		refreshAuthUi();
		refreshOutboxUi();
		migrateLegacyVoiceNotes();
		if (authStore.get().token) {
			startPoll();
			scheduleQueue(0);
		}
	}
	async function migrateLegacyVoiceNotes() {
		const electronAPI = api();
		if (!electronAPI?.memoriaLoadItems || !electronAPI?.memoriaSaveItem) return;
		try {
			const res = await electronAPI.memoriaLoadItems();
			const items = Array.isArray(res?.items) ? res.items : [];
			const allowedTags = Array.from(new Set(["微信", ui.settings.tag].filter(Boolean)));
			let changed = false;
			for (const item of items) {
				const next = migrateLegacyVoiceItem(item, allowedTags);
				if (!next) continue;
				if ((await electronAPI.memoriaSaveItem(JSON.parse(JSON.stringify(next))))?.success !== false) changed = true;
			}
			if (changed) window.dispatchEvent(new CustomEvent("memoria-items-changed"));
		} catch (error) {
			console.warn("[WXLink] 迁移旧版语音转写失败:", error);
		}
	}
	async function reloadSettings() {
		ui.settings = await loadSettings(api());
		refreshOutboxUi();
		scheduleQueue(0);
	}
	async function updateSettings(patch) {
		const next = normalizeSettings({
			...ui.settings,
			...patch
		});
		const ok = await saveSettings(api(), next);
		if (ok) {
			ui.settings = next;
			scheduleQueue(0);
		}
		return ok;
	}
	function startPoll() {
		if (polling) return;
		if (!authStore.get().token) return;
		polling = true;
		const generation = ++pollGeneration;
		setConn("connecting");
		pollLoop(generation);
	}
	function stopPoll() {
		polling = false;
		pollGeneration++;
	}
	async function pollLoop(generation) {
		let backoff = 1e3;
		try {
			while (polling && generation === pollGeneration) {
				const auth = authStore.get();
				if (!auth.token) break;
				const result = await makeClient().poll(auth.cursor);
				if (!polling || generation !== pollGeneration) break;
				if (result.sessionExpired) {
					setConn("expired", "登录已过期，请重新扫码连接");
					break;
				}
				if (result.resetCursor) {
					authStore.update((state) => {
						state.cursor = "";
					});
					authStore.flush();
					setConn("connecting", "连接游标已重置，正在重新连接");
					await sleep(2e3);
					continue;
				}
				if (result.error) {
					setConn("error", result.error);
					await sleep(backoff);
					backoff = Math.min(backoff * 2, 3e4);
					continue;
				}
				backoff = 1e3;
				setConn("connected");
				scheduleQueue(0);
				if (result.cursor && result.cursor !== auth.cursor) authStore.update((state) => {
					state.cursor = result.cursor;
				});
				const receipts = [];
				for (const message of result.messages) {
					if (!polling || generation !== pollGeneration) break;
					try {
						const receipt = await handleInbound(message);
						if (receipt) receipts.push(receipt);
					} catch (error) {
						console.error("[WXLink] 处理微信消息失败:", error);
					}
				}
				if (polling && generation === pollGeneration && ui.settings.autoReply && receipts.length) {
					if (authStore.get().contextToken) {
						enqueueSend(buildReceiptText(receipts), "auto-reply", Date.now());
						scheduleQueue(0);
					}
				}
			}
		} catch (error) {
			if (polling && generation === pollGeneration) setConn("error", String(error?.message ?? error));
		} finally {
			if (generation === pollGeneration) polling = false;
		}
	}
	async function handleInbound(message) {
		const auth = authStore.get();
		const from = String(message.from || "").trim();
		if (!from) return null;
		if (auth.scannedUser && from !== auth.scannedUser) return null;
		if (authStore.seen(messageKey(from, message.raw))) return null;
		const contextToken = String(message.raw?.context_token || "").trim();
		if (contextToken) {
			authStore.update((state) => {
				state.contextToken = contextToken;
			});
			outboxStore.resetBackoff();
			refreshOutboxUi();
			scheduleQueue(0);
		}
		ui.lastMessageAt = message.timeMs || Date.now();
		ui.lastMessagePreview = inboundPreview(message);
		if (!ui.settings.autoImport) return null;
		const route = parseRouteTrigger(message.text);
		if (route) {
			await flushMediaBatch({ autoReply: false });
			return saveRoutedItem(route.route, route.body, message);
		}
		const todo = parseTodoCommand(message.text);
		if (todo) {
			await flushMediaBatch({ autoReply: false });
			return saveTodoCommand(todo, message);
		}
		if (isMediaOnly(message)) {
			queueMediaMessage(message);
			return null;
		}
		await flushMediaBatch({ autoReply: false });
		return saveMediaNote([{
			media: message.media || [],
			attachmentFailures: message.attachmentFailures || [],
			text: message.text || "",
			timeMs: message.timeMs || Date.now(),
			prefix: `msg_${message.messageId}`
		}]);
	}
	function inboundPreview(message) {
		const text = String(message.text || "").trim();
		if (text) return Array.from(text).slice(0, 60).join("");
		const transcript = String((message.media || []).find((item) => item?.transcript)?.transcript || "").trim();
		if (transcript) return Array.from(transcript).slice(0, 60).join("");
		return {
			image: "图片",
			audio: "语音",
			video: "视频",
			file: "文件"
		}[message.media?.[0]?.kind] || "";
	}
	/** 只有图片/视频、没有文字和音频文件的消息先攒着，避免一次发多张变成多条随记 */
	function isMediaOnly(message) {
		if (String(message.text || "").trim()) return false;
		const media = message.media || [];
		if (media.some((item) => item.kind === "audio" || item.kind === "file")) return false;
		const failures = message.attachmentFailures || [];
		if (failures.some((item) => item.kind === "audio" || item.kind === "file")) return false;
		return media.some((item) => item.kind === "image" || item.kind === "video") || failures.some((item) => item.kind === "image" || item.kind === "video");
	}
	function queueMediaMessage(message) {
		const time = Number(message.timeMs) || Date.now();
		if (mediaBatch && time - mediaBatch.lastTime > MEDIA_BATCH_WINDOW) {
			flushMediaBatch({ autoReply: true });
			mediaBatch = null;
		}
		if (!mediaBatch) mediaBatch = {
			entries: [],
			lastTime: time
		};
		mediaBatch.entries.push({
			media: message.media || [],
			attachmentFailures: message.attachmentFailures || [],
			text: "",
			timeMs: time,
			prefix: `msg_${message.messageId}`
		});
		mediaBatch.lastTime = Math.max(mediaBatch.lastTime, time);
		if (mediaBatchTimer) clearTimeout(mediaBatchTimer);
		mediaBatchTimer = setTimeout(() => {
			mediaBatchTimer = null;
			flushMediaBatch({ autoReply: true });
		}, MEDIA_BATCH_DELAY);
	}
	async function flushMediaBatch({ autoReply = false } = {}) {
		if (mediaBatchTimer) {
			clearTimeout(mediaBatchTimer);
			mediaBatchTimer = null;
		}
		const batch = mediaBatch;
		mediaBatch = null;
		if (!batch?.entries.length) return null;
		const receipt = await saveMediaNote(batch.entries);
		if (receipt && autoReply && ui.settings.autoReply) {
			if (authStore.get().contextToken) {
				enqueueSend(buildReceiptText([receipt]), "auto-reply", Date.now());
				scheduleQueue(0);
			}
		}
		return receipt;
	}
	async function prepareMediaContent(entries) {
		const nodes = [];
		const slides = [];
		const kinds = [];
		const failures = [];
		const audioTranscripts = /* @__PURE__ */ new Map();
		const canStream = typeof api()?.pluginMediaDownloadEncrypted === "function";
		for (const entry of entries) {
			let client = null;
			for (const descriptor of entry.media || []) try {
				if (canStream && (descriptor.kind === "video" || descriptor.kind === "file")) {
					const saved = await saveStreamedMedia(descriptor);
					nodes.push(saved.node);
					if (saved.slide) slides.push(saved.slide);
					kinds.push(descriptor.kind);
					continue;
				}
				if (!client) client = makeClient();
				const downloaded = await client.downloadMedia([descriptor], entry.prefix || "media");
				failures.push(...downloaded.failures || []);
				const saved = await saveInboundMedia(downloaded.attachments || []);
				nodes.push(...saved.nodes);
				slides.push(...saved.slides);
				kinds.push(...saved.kinds);
				failures.push(...saved.failures);
				for (const pair of saved.transcripts || []) if (pair?.text) audioTranscripts.set(pair.node, pair.text);
			} catch (error) {
				failures.push({
					kind: descriptor.kind,
					name: descriptor.originalName || descriptor.name,
					reason: String(error?.message ?? error)
				});
			}
			failures.push(...entry.attachmentFailures || []);
		}
		const entryText = entries.map((entry) => String(entry.text || "").trim()).filter(Boolean).join("\n\n");
		const failureText = failures.map(mediaPlaceholder).filter(Boolean).join("\n");
		const text = [
			entryText,
			[...audioTranscripts.values()].map((value) => String(value || "").trim()).filter(Boolean).join("\n\n"),
			failureText
		].filter(Boolean).join("\n\n");
		const bodyText = [entryText, failureText].filter(Boolean).join("\n\n");
		const mentionMap = await resolveDateMentions(text);
		const textNodes = bodyText ? buildTextDoc(bodyText, mentionMap).content : [];
		const mediaWithTranscripts = [];
		for (const node of nodes) {
			mediaWithTranscripts.push(node);
			const transcript = audioTranscripts.get(node);
			if (!transcript) continue;
			const quoteContent = buildTextDoc(transcript, mentionMap).content;
			mediaWithTranscripts.push({
				type: "blockquote",
				content: quoteContent
			});
		}
		return {
			text,
			textNodes,
			mediaNodes: composeMediaNodes(mediaWithTranscripts, slides),
			kinds
		};
	}
	async function resolveDateMentions(text) {
		const mentions = findDateMentions(text);
		const map = /* @__PURE__ */ new Map();
		if (!mentions.length) return map;
		const electronAPI = api();
		if (!electronAPI?.loadCards || !electronAPI?.saveCard || !electronAPI?.generateCardId) return map;
		try {
			const list = await electronAPI.loadCards();
			if (list?.success) {
				for (const card of list.cards || []) if (card.type === "journal" && card.fileName) map.set(String(card.fileName), String(card.id));
			}
		} catch {}
		let created = false;
		for (const date of new Set(mentions.map((item) => item.date))) {
			if (map.has(date)) continue;
			try {
				const idRes = await electronAPI.generateCardId();
				if (!idRes?.success || !idRes.id) continue;
				const now = Date.now();
				const card = {
					id: String(idRes.id),
					type: "journal",
					title: journalTitle(date),
					content: {
						type: "doc",
						content: []
					},
					footnotes: [],
					tags: [],
					fileName: date,
					createdAt: now,
					updatedAt: now
				};
				if ((await electronAPI.saveCard(card))?.success) {
					map.set(date, String(card.id));
					created = true;
				}
			} catch {}
		}
		if (created) window.dispatchEvent(new CustomEvent("warehouse-cards-updated", { detail: { action: "update" } }));
		return map;
	}
	function journalTitle(date) {
		const [year, month, day] = String(date).split("-").map(Number);
		return `${year}年${month}月${day}日`;
	}
	async function saveMediaNote(entries) {
		const electronAPI = api();
		if (!electronAPI?.memoriaSaveItem || !electronAPI?.generateCardId) {
			setConn("error", "当前宿主缺少随记接口");
			return null;
		}
		const { text, textNodes, mediaNodes, kinds } = await prepareMediaContent(entries);
		const idRes = await electronAPI.generateCardId();
		if (!idRes?.success || !idRes.id) {
			notify("收到微信消息，但生成随记 id 失败", { tone: "error" });
			return null;
		}
		const now = Math.max(...entries.map((entry) => Number(entry.timeMs) || Date.now()));
		const item = buildMemoriaItem({
			id: idRes.id,
			text,
			tag: ui.settings.tag,
			now,
			mediaNodes,
			mediaKinds: kinds,
			textNodes
		});
		if (!item) return null;
		try {
			const res = await electronAPI.memoriaSaveItem(JSON.parse(JSON.stringify(item)));
			if (!res?.success) {
				notify(`保存随记失败：${res?.error || "未知错误"}`, {
					tone: "error",
					duration: 4e3
				});
				return null;
			}
			window.dispatchEvent(new CustomEvent("memoria-items-changed"));
		} catch (error) {
			notify(`保存随记失败：${String(error?.message ?? error)}`, {
				tone: "error",
				duration: 4e3
			});
			return null;
		}
		return { timeMs: now };
	}
	async function saveRoutedItem(route, body, message) {
		const entry = {
			media: message.media || [],
			attachmentFailures: message.attachmentFailures || [],
			text: body || "",
			timeMs: message.timeMs || Date.now(),
			prefix: `msg_${message.messageId}`
		};
		const prepared = await prepareMediaContent([entry]);
		if (!prepared.text && !prepared.mediaNodes.length) return null;
		try {
			if (route === "note") return await saveNoteCard(prepared, entry.timeMs);
			if (route === "journal") return await appendToJournal(prepared, entry.timeMs);
		} catch (error) {
			notify(`保存微信内容失败：${String(error?.message ?? error)}`, {
				tone: "error",
				duration: 4e3
			});
		}
		return null;
	}
	async function saveTodoCommand(parsed, message) {
		if (!parsed?.todos?.length) return null;
		const electronAPI = api();
		if (!electronAPI?.memoriaSaveItem || !electronAPI?.generateCardId) {
			setConn("error", "当前宿主缺少随记接口");
			return null;
		}
		const now = Number(message.timeMs) || Date.now();
		const prepared = await prepareMediaContent([{
			media: message.media || [],
			attachmentFailures: message.attachmentFailures || [],
			text: "",
			timeMs: now,
			prefix: `msg_${message.messageId}`
		}]);
		const textNodes = [...buildTodoNodes(parsed.blocks, now), ...prepared.textNodes || []];
		if (!textNodes.length && !prepared.mediaNodes.length) return null;
		const idRes = await electronAPI.generateCardId();
		if (!idRes?.success || !idRes.id) {
			notify("收到待办，但生成随记 id 失败", { tone: "error" });
			return null;
		}
		const item = buildMemoriaItem({
			id: idRes.id,
			text: todoPlainText(parsed.blocks),
			tag: ui.settings.tag,
			now,
			mediaNodes: prepared.mediaNodes,
			mediaKinds: prepared.kinds,
			textNodes
		});
		if (!item) return null;
		try {
			const res = await electronAPI.memoriaSaveItem(JSON.parse(JSON.stringify(item)));
			if (!res?.success) {
				notify(`保存待办失败：${res?.error || "未知错误"}`, {
					tone: "error",
					duration: 4e3
				});
				return null;
			}
			window.dispatchEvent(new CustomEvent("memoria-items-changed"));
			window.dispatchEvent(new CustomEvent("task-list-changed"));
		} catch (error) {
			notify(`保存待办失败：${String(error?.message ?? error)}`, {
				tone: "error",
				duration: 4e3
			});
			return null;
		}
		return { timeMs: now };
	}
	async function saveNoteCard(prepared, timeMs) {
		const electronAPI = api();
		if (!electronAPI?.saveCard || !electronAPI?.generateCardId) throw new Error("当前宿主缺少卡片接口");
		const idRes = await electronAPI.generateCardId();
		if (!idRes?.success || !idRes.id) throw new Error("生成卡片 id 失败");
		const content = [...prepared.textNodes || [], ...prepared.mediaNodes];
		if (!content.length) return null;
		const now = Date.now();
		const card = {
			id: String(idRes.id),
			type: "note",
			title: memoriaTitle(prepared.text) || fallbackTitle(prepared.kinds) || "微信笔记",
			content: {
				type: "doc",
				content
			},
			footnotes: [],
			tags: ui.settings.tag ? [ui.settings.tag] : [],
			createdAt: Number(timeMs) || now,
			updatedAt: now,
			fileName: String(idRes.id)
		};
		const res = await electronAPI.saveCard(card);
		if (!res?.success) throw new Error(res?.error || "保存笔记失败");
		window.dispatchEvent(new CustomEvent("warehouse-cards-updated", { detail: { action: "update" } }));
		return { timeMs: card.createdAt };
	}
	async function appendToJournal(prepared, timeMs) {
		const electronAPI = api();
		if (!electronAPI?.loadCards || !electronAPI?.loadCard || !electronAPI?.saveCard) throw new Error("当前宿主缺少日记接口");
		const date = dateStamp(timeMs);
		const list = await electronAPI.loadCards();
		if (!list?.success) throw new Error(list?.error || "读取日记失败");
		const matches = (list.cards || []).filter((card) => card.type === "journal" && card.fileName === date);
		let card = null;
		if (matches.length) {
			matches.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
			const full = await electronAPI.loadCard(matches[0].id);
			card = full?.success ? full.card : matches[0];
		} else {
			if (!electronAPI.generateCardId) throw new Error("当前宿主缺少卡片接口");
			const idRes = await electronAPI.generateCardId();
			if (!idRes?.success || !idRes.id) throw new Error("生成日记 id 失败");
			const now = Number(timeMs) || Date.now();
			card = {
				id: String(idRes.id),
				type: "journal",
				title: dateTitle(timeMs),
				content: {
					type: "doc",
					content: []
				},
				footnotes: [],
				tags: [],
				fileName: date,
				createdAt: now,
				updatedAt: now
			};
		}
		const nodes = [...prepared.textNodes || [], ...prepared.mediaNodes];
		if (!nodes.length) return null;
		const doc = card.content && typeof card.content === "object" ? JSON.parse(JSON.stringify(card.content)) : {
			type: "doc",
			content: []
		};
		if (!Array.isArray(doc.content)) doc.content = [];
		if (doc.content.length) doc.content.push({ type: "paragraph" });
		doc.content.push(...nodes);
		card.content = doc;
		card.updatedAt = Date.now();
		const res = await electronAPI.saveCard(card);
		if (!res?.success) throw new Error(res?.error || "保存日记失败");
		window.dispatchEvent(new CustomEvent("warehouse-cards-updated", { detail: { action: "update" } }));
		return { timeMs: card.updatedAt };
	}
	/** 多张图片/视频合成一个轮播块，其他媒体（音频/附件）保持独立节点 */
	function composeMediaNodes(nodes, slides) {
		if (slides.length > 1) return [{
			type: "carouselBlock",
			attrs: {
				slides,
				activeSlide: 0,
				autoplay: false,
				interval: 3e3,
				showCaption: false
			},
			content: [{ type: "paragraph" }]
		}, ...nodes.filter((node) => node.type !== "image" && node.type !== "customVideo")];
		return nodes;
	}
	async function saveStreamedMedia(descriptor) {
		const electronAPI = api();
		const url = buildMediaUrl(CDN_BASE, descriptor.media);
		const key = parseAesKey(descriptor.aesKey || descriptor.media?.aes_key);
		const aesKey = key ? Array.from(key, (byte) => byte.toString(16).padStart(2, "0")).join("") : "";
		const kind = descriptor.kind === "video" ? "video" : "attachment";
		const result = await electronAPI.pluginMediaDownloadEncrypted({
			url,
			aesKey,
			kind,
			fileName: descriptor.name,
			maxBytes: 0x6400000
		});
		if (!result?.success) throw new Error(result?.error || "流式下载失败");
		if (descriptor.kind === "video") return {
			node: {
				type: "customVideo",
				attrs: {
					src: `app://videos/${result.fileName}`,
					align: "left",
					width: "100%"
				}
			},
			slide: {
				type: "video",
				fileName: result.fileName
			}
		};
		return { node: {
			type: "attachment",
			attrs: {
				url: `app://attachments/${result.fileName}`,
				name: descriptor.originalName || descriptor.name,
				mimeType: descriptor.mime || "",
				size: result.fileSize || 0
			}
		} };
	}
	async function saveInboundMedia(attachments) {
		const nodes = [];
		const slides = [];
		const kinds = [];
		const failures = [];
		const transcripts = [];
		for (const attachment of attachments) try {
			const saved = await saveMediaAttachment(attachment);
			if (!saved?.node) throw new Error("宿主未返回文件名");
			nodes.push(saved.node);
			if (saved.slide) slides.push(saved.slide);
			if (saved.transcript) transcripts.push({
				node: saved.node,
				text: saved.transcript
			});
			kinds.push(attachment.kind);
		} catch (error) {
			failures.push({
				kind: attachment.kind,
				name: attachment.originalName || attachment.name,
				reason: String(error?.message ?? error)
			});
		}
		return {
			nodes,
			slides,
			kinds,
			failures,
			transcripts
		};
	}
	/** 语音转文字：微信自带转写已并入正文时跳过，否则调宿主的本地 ASR（模型未下载则静默跳过）。 */
	async function transcribeVoiceAttachment(fileName, provided = "") {
		if (String(provided || "").trim()) return "";
		if (ui.settings.transcribeVoice === false) return "";
		const electronAPI = api();
		if (typeof electronAPI?.asrTranscribeAudio !== "function") return "";
		try {
			const result = await electronAPI.asrTranscribeAudio(fileName);
			if (!result?.success) {
				if (result?.code && result.code !== "model-not-downloaded") console.warn("[WXLink] 语音转文字失败:", result.code, result.error || "");
				return "";
			}
			return (Array.isArray(result.segments) ? result.segments : []).map((segment) => String(segment?.text || "").trim()).filter(Boolean).join("\n") || String(result.text || "").trim();
		} catch (error) {
			console.warn("[WXLink] 语音转文字失败:", error);
			return "";
		}
	}
	async function saveMediaAttachment(attachment) {
		const electronAPI = api();
		const data = attachment.data;
		const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
		if (attachment.kind === "image") {
			if (!electronAPI?.saveImage) throw new Error("宿主缺少图片保存接口");
			const result = await electronAPI.saveImage(attachment.name, buffer);
			if (!result?.success && !result?.exists) throw new Error(result?.error || "保存图片失败");
			const fileName = result.fileName || attachment.name;
			return {
				node: {
					type: "image",
					attrs: {
						src: `app://images/${fileName}`,
						align: "left"
					}
				},
				slide: {
					type: "image",
					fileName
				}
			};
		}
		if (attachment.kind === "audio") {
			if (!electronAPI?.saveAudio) throw new Error("宿主缺少音频保存接口");
			const result = await electronAPI.saveAudio(attachment.name, buffer);
			if (!result?.success && !result?.exists) throw new Error(result?.error || "保存音频失败");
			const fileName = result.fileName || attachment.name;
			const node = {
				type: "customAudio",
				attrs: {
					src: `app://audios/${fileName}`,
					align: "left"
				}
			};
			const provided = String(attachment.transcript || "").trim();
			return {
				node,
				transcript: provided || await transcribeVoiceAttachment(fileName, provided)
			};
		}
		if (attachment.kind === "video") {
			if (!electronAPI?.saveVideo) throw new Error("宿主缺少视频保存接口");
			const result = await electronAPI.saveVideo(attachment.name, buffer);
			if (!result?.success && !result?.exists) throw new Error(result?.error || "保存视频失败");
			const fileName = result.fileName || attachment.name;
			return {
				node: {
					type: "customVideo",
					attrs: {
						src: `app://videos/${fileName}`,
						align: "left",
						width: "100%"
					}
				},
				slide: {
					type: "video",
					fileName
				}
			};
		}
		if (!electronAPI?.saveAttachment) throw new Error("宿主缺少附件保存接口");
		const result = await electronAPI.saveAttachment(attachment.name, buffer);
		if (!result?.success && !result?.exists) throw new Error(result?.error || "保存附件失败");
		return { node: {
			type: "attachment",
			attrs: {
				url: `app://attachments/${result.fileName || attachment.name}`,
				name: attachment.originalName || attachment.name,
				mimeType: attachment.mime || "",
				size: data.byteLength
			}
		} };
	}
	async function sendText(text, source = "manual", options = {}) {
		const silent = options.silent === true;
		const content = String(text || "").trim();
		if (!content) {
			if (!silent) notify("没有可发送的文字");
			return {
				ok: false,
				errmsg: "empty"
			};
		}
		if (ui.sending) return {
			ok: false,
			errmsg: "sending"
		};
		const auth = authStore.get();
		if (!auth.token || !auth.scannedUser) {
			if (!silent) notify("尚未连接微信，请先在插件设置里扫码", { tone: "error" });
			return {
				ok: false,
				errmsg: "not-connected"
			};
		}
		if (!auth.contextToken) {
			if (!silent) notify("请先在微信里给机器人发一条消息，之后才能发送", {
				tone: "error",
				duration: 4e3
			});
			return {
				ok: false,
				errmsg: "missing-context-token"
			};
		}
		ui.sending = true;
		try {
			const result = await sendWithLock(auth.scannedUser, content, auth.contextToken);
			if (result.errmsg === "busy") {
				enqueueSend(content, source, Date.now() + 1500, "busy");
				scheduleQueue(1500);
				if (!silent) notify("上一条消息还在发送，已加入队列");
				return {
					...result,
					queued: true
				};
			}
			const kind = classifySendResult(result);
			if (kind === "ok") {
				refreshOutboxUi();
				if (!silent) notify(source === "clipboard" ? "剪贴板已发送到微信" : "已发送到微信");
				return result;
			}
			if (kind === "rate-limited" || kind === "retryable") {
				const delay = backoffMs(1, kind);
				enqueueSend(content, source, Date.now() + delay, result.errmsg || kind);
				if (!silent) notify(kind === "rate-limited" ? "微信限流，消息已排队稍后重试" : "发送失败，消息已排队重试", {
					tone: "warning",
					duration: 4e3
				});
				scheduleQueue(delay);
				return {
					...result,
					queued: true
				};
			}
			if (kind === "session-expired") {
				setConn("expired", "登录已过期，请重新扫码连接");
				if (!silent) notify("登录已过期，请重新扫码", {
					tone: "error",
					duration: 4e3
				});
				return result;
			}
			if (kind === "missing-token") {
				if (!silent) notify("请先在微信里给机器人发一条消息，之后才能发送", {
					tone: "error",
					duration: 4e3
				});
				return result;
			}
			if (!silent) notify(`发送失败：${result.errmsg || "网关拒绝"}`, {
				tone: "error",
				duration: 4e3
			});
			return result;
		} catch (error) {
			const message = String(error?.message ?? error);
			const delay = backoffMs(1, "retryable");
			enqueueSend(content, source, Date.now() + delay, message);
			if (!silent) notify("发送失败，消息已排队重试", {
				tone: "warning",
				duration: 4e3
			});
			scheduleQueue(delay);
			return {
				ok: false,
				ret: -1,
				errcode: 0,
				errmsg: message,
				queued: true
			};
		} finally {
			ui.sending = false;
		}
	}
	async function sendSelection() {
		const detail = { text: "" };
		window.dispatchEvent(new CustomEvent("plugin-editor-selection-text", { detail }));
		const text = String(detail.text || "").trim();
		if (!text) {
			notify("没有选中文字");
			return;
		}
		await sendText(text, "selection");
	}
	async function sendClipboard() {
		try {
			await sendText(await navigator.clipboard.readText(), "clipboard");
		} catch (error) {
			notify(`读取剪贴板失败：${String(error?.message ?? error)}`, { tone: "error" });
		}
	}
	async function startLogin() {
		if (loginActive) return;
		loginActive = true;
		const generation = ++loginGeneration;
		ui.qr.active = true;
		ui.qr.dataUrl = "";
		ui.qr.state = "starting";
		ui.qr.error = "";
		try {
			const outcome = await loginLoop(getTransport(), {
				onQr: (content) => {
					if (generation !== loginGeneration) return;
					try {
						ui.qr.dataUrl = qrDataUrl(content);
						ui.qr.state = "waiting";
					} catch (error) {
						ui.qr.error = `生成二维码失败：${String(error?.message ?? error)}`;
					}
				},
				onState: (state) => {
					if (generation !== loginGeneration) return;
					ui.qr.state = state;
				},
				onError: (message) => {
					if (generation !== loginGeneration) return;
					ui.qr.error = message;
				},
				cancelled: () => generation !== loginGeneration || !ui.qr.active
			});
			if (generation !== loginGeneration) return;
			if (outcome) {
				applyLogin(outcome);
				ui.qr.active = false;
				ui.qr.state = "connected";
				notify("微信已连接");
				startPoll();
			} else if (ui.qr.active && !ui.qr.error) ui.qr.error = "连接未完成，请重试";
		} catch (error) {
			if (generation === loginGeneration) ui.qr.error = String(error?.message ?? error);
		} finally {
			if (generation === loginGeneration) loginActive = false;
		}
	}
	function applyLogin(outcome) {
		const previous = authStore.get().scannedUser;
		stopPoll();
		if (previous && outcome.scannedUser && previous !== outcome.scannedUser) outboxStore.clear();
		authStore.update((state) => {
			state.token = outcome.token;
			state.botId = outcome.botId;
			state.baseUrl = outcome.baseUrl || "";
			state.scannedUser = outcome.scannedUser || "";
			state.cursor = "";
			state.contextToken = "";
		});
		authStore.flush();
		refreshAuthUi();
		refreshOutboxUi();
		scheduleQueue(0);
	}
	function cancelLogin() {
		loginGeneration++;
		loginActive = false;
		ui.qr.active = false;
		ui.qr.dataUrl = "";
		ui.qr.state = "idle";
		ui.qr.error = "";
	}
	function restartLogin() {
		cancelLogin();
		return startLogin();
	}
	function disconnect() {
		cancelLogin();
		stopPoll();
		stopQueue();
		authStore.clear();
		refreshAuthUi();
		refreshOutboxUi();
		setConn("disconnected");
		ui.lastMessageAt = 0;
		ui.lastMessagePreview = "";
		notify("已断开微信");
	}
	function openSettings() {
		window.dispatchEvent(new CustomEvent("open-plugin-settings", { detail: {
			pluginId: PLUGIN_ID,
			pluginName: PLUGIN_NAME
		} }));
	}
	function cleanup() {
		stopPoll();
		stopQueue();
		cancelLogin();
		loginActive = false;
		if (mediaBatchTimer) {
			clearTimeout(mediaBatchTimer);
			mediaBatchTimer = null;
		}
		const pending = mediaBatch;
		mediaBatch = null;
		if (pending?.entries.length) saveMediaNote(pending.entries).catch(() => {});
	}
	// \0plugin-vue:export-helper
	var _plugin_vue_export_helper_default = (sfc, props) => {
		const target = sfc.__vccOpts || sfc;
		for (const [key, val] of props) target[key] = val;
		return target;
	};
	// src/WxlinkSettings.vue
	var _hoisted_1 = { class: "wxlink-settings" };
	var _hoisted_2 = { class: "wxlink-status-row" };
	var _hoisted_3 = { class: "wxlink-status" };
	var _hoisted_4 = ["disabled"];
	var _hoisted_5 = {
		key: 0,
		class: "wxlink-error"
	};
	var _hoisted_6 = {
		key: 1,
		class: "wxlink-hint"
	};
	var _hoisted_7 = {
		key: 2,
		class: "wxlink-pending"
	};
	var _hoisted_8 = {
		key: 3,
		class: "wxlink-qr"
	};
	var _hoisted_9 = ["src"];
	var _hoisted_10 = { class: "wxlink-qr-state" };
	var _hoisted_11 = {
		key: 1,
		class: "wxlink-error"
	};
	var _hoisted_12 = {
		key: 2,
		class: "wxlink-qr-actions"
	};
	var _hoisted_13 = {
		key: 3,
		class: "wxlink-qr-actions"
	};
	var _hoisted_14 = { class: "wxlink-field-row" };
	var _hoisted_15 = { class: "wxlink-switch" };
	var _hoisted_16 = { class: "wxlink-field-row" };
	var _hoisted_17 = { class: "wxlink-switch" };
	var _hoisted_18 = {
		key: 0,
		class: "wxlink-field-row"
	};
	var _hoisted_19 = { class: "wxlink-model-state" };
	var _hoisted_20 = {
		key: 0,
		class: "wxlink-model-ok"
	};
	var _hoisted_21 = { key: 1 };
	var _hoisted_22 = { class: "wxlink-field-row" };
	var _hoisted_23 = { class: "wxlink-field-row" };
	var _hoisted_24 = { class: "wxlink-switch" };
	var _hoisted_25 = { class: "wxlink-actions" };
	var _hoisted_26 = ["disabled"];
	var _hoisted_27 = ["disabled"];
	var _hoisted_28 = {
		key: 0,
		class: "wxlink-saved"
	};
	var WxlinkSettings_default = /*#__PURE__*/ _plugin_vue_export_helper_default({
		__name: "WxlinkSettings",
		setup(__props) {
			const draft = Vue.reactive({ ...ui.settings });
			const saving = Vue.ref(false);
			const message = Vue.ref("");
			const confirmingDisconnect = Vue.ref(false);
			const asr = Vue.reactive({
				supported: typeof window !== "undefined" && typeof window.electronAPI?.asrStatus === "function" && typeof window.electronAPI?.asrTranscribeAudio === "function",
				downloaded: false,
				downloading: false,
				progress: null,
				error: ""
			});
			let asrProgressListener = null;
			let asrPollTimer = null;
			async function refreshAsrStatus() {
				if (!asr.supported) return;
				try {
					const res = await window.electronAPI.asrStatus();
					if (!res) return;
					asr.downloaded = !!res.modelDownloaded;
					asr.downloading = !!res.downloading;
				} catch {}
			}
			function startAsrPolling() {
				if (asrPollTimer) return;
				asrPollTimer = setInterval(async () => {
					await refreshAsrStatus();
					if (asr.downloaded || !asr.downloading) {
						clearInterval(asrPollTimer);
						asrPollTimer = null;
						if (!asr.downloaded) asr.error = "下载失败";
					}
				}, 2e3);
			}
			function setupAsrStatus() {
				if (!asr.supported) return;
				refreshAsrStatus();
				asrProgressListener = window.electronAPI.onAsrDownloadProgress?.((progress) => {
					if (typeof progress?.progress === "number") asr.progress = progress.progress;
					if (progress?.status === "downloading") {
						asr.downloading = true;
						asr.error = "";
					}
				}) || null;
			}
			function teardownAsrStatus() {
				if (asrProgressListener && window.electronAPI?.offAsrDownloadProgress) window.electronAPI.offAsrDownloadProgress(asrProgressListener);
				asrProgressListener = null;
				if (asrPollTimer) {
					clearInterval(asrPollTimer);
					asrPollTimer = null;
				}
			}
			async function downloadAsrModel() {
				if (!asr.supported || asr.downloading) return;
				asr.downloading = true;
				asr.progress = 0;
				asr.error = "";
				try {
					const res = await window.electronAPI.asrDownloadModel();
					if (res?.success) {
						await refreshAsrStatus();
						asr.progress = asr.downloaded ? 100 : asr.progress;
						return;
					}
					if (res?.error === "downloading") {
						startAsrPolling();
						return;
					}
					asr.error = "下载失败";
				} catch {
					asr.error = "下载失败";
				} finally {
					if (!asrPollTimer) asr.downloading = false;
				}
			}
			const statusText = Vue.computed(() => {
				return {
					disconnected: "未连接",
					connecting: "连接中…",
					connected: "已连接",
					expired: "会话已过期",
					error: "连接异常"
				}[ui.conn] || "未连接";
			});
			const connected = Vue.computed(() => ui.conn === "connected");
			const bound = Vue.computed(() => !!ui.auth.scannedUser);
			const retryText = Vue.computed(() => {
				if (!ui.nextRetryAt) return "";
				return new Date(ui.nextRetryAt).toLocaleTimeString("zh-CN", {
					hour: "2-digit",
					minute: "2-digit"
				});
			});
			const qrStateText = Vue.computed(() => {
				if (ui.qr.error) return "二维码获取失败";
				return {
					starting: "正在获取二维码…",
					waiting: "请用微信扫码",
					scanned: "已扫码，请在手机上确认",
					expired: "二维码已过期，正在刷新",
					confirmed: "已确认，正在连接"
				}[ui.qr.state] || (ui.qr.dataUrl ? "请用微信扫码" : "正在获取二维码…");
			});
			Vue.watch(() => ui.settings, (value) => {
				Object.assign(draft, value);
			}, { deep: true });
			Vue.onMounted(async () => {
				await reloadSettings();
				syncAuthUi();
				setupAsrStatus();
				if ((!hasCredentials() || ui.conn === "expired") && !ui.qr.active) startLogin();
			});
			Vue.onBeforeUnmount(() => {
				teardownAsrStatus();
				cancelLogin();
			});
			async function save() {
				saving.value = true;
				message.value = "";
				const ok = await updateSettings({ ...draft });
				saving.value = false;
				message.value = ok ? "已保存" : "保存失败";
				setTimeout(() => {
					message.value = "";
				}, 1800);
			}
			function sendTest() {
				sendText("微信直连测试消息");
			}
			let disconnectTimer = null;
			function handleDisconnect() {
				if (!confirmingDisconnect.value) {
					confirmingDisconnect.value = true;
					clearTimeout(disconnectTimer);
					disconnectTimer = setTimeout(() => {
						confirmingDisconnect.value = false;
					}, 3e3);
					return;
				}
				clearTimeout(disconnectTimer);
				confirmingDisconnect.value = false;
				disconnect();
			}
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1, [
					Vue.createElementVNode("div", _hoisted_2, [
						Vue.createElementVNode("span", { class: Vue.normalizeClass(["wxlink-dot", "is-" + Vue.unref(ui).conn]) }, null, 2),
						Vue.createElementVNode("span", _hoisted_3, Vue.toDisplayString(statusText.value), 1),
						bound.value ? (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 0 }, [Vue.createElementVNode("button", {
							type: "button",
							class: "wxlink-btn",
							disabled: Vue.unref(ui).qr.active,
							onClick: _cache[0] || (_cache[0] = (...args) => Vue.unref(startLogin) && Vue.unref(startLogin)(...args))
						}, " 重新扫码 ", 8, _hoisted_4), Vue.createElementVNode("button", {
							type: "button",
							class: "wxlink-btn wxlink-btn-danger",
							onClick: handleDisconnect
						}, Vue.toDisplayString(confirmingDisconnect.value ? "确认断开" : "断开"), 1)], 64)) : Vue.createCommentVNode("", true)
					]),
					Vue.unref(ui).error ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_5, Vue.toDisplayString(Vue.unref(ui).error), 1)) : connected.value && Vue.unref(ui).lastMessagePreview ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_6, " 最近收到：" + Vue.toDisplayString(Vue.unref(ui).lastMessagePreview), 1)) : Vue.createCommentVNode("", true),
					Vue.unref(ui).pendingCount ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_7, [
						Vue.createElementVNode("span", null, [Vue.createTextVNode(" 待发送 " + Vue.toDisplayString(Vue.unref(ui).pendingCount) + " 条", 1), retryText.value ? (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 0 }, [Vue.createTextVNode(" · 约 " + Vue.toDisplayString(retryText.value) + " 重试", 1)], 64)) : Vue.createCommentVNode("", true)]),
						Vue.createElementVNode("button", {
							type: "button",
							class: "wxlink-link",
							onClick: _cache[1] || (_cache[1] = (...args) => Vue.unref(retryOutbox) && Vue.unref(retryOutbox)(...args))
						}, "重试"),
						Vue.createElementVNode("button", {
							type: "button",
							class: "wxlink-link",
							onClick: _cache[2] || (_cache[2] = (...args) => Vue.unref(clearOutbox) && Vue.unref(clearOutbox)(...args))
						}, "清空")
					])) : Vue.createCommentVNode("", true),
					!bound.value || Vue.unref(ui).qr.active ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_8, [
						Vue.unref(ui).qr.dataUrl ? (Vue.openBlock(), Vue.createElementBlock("img", {
							key: 0,
							class: "wxlink-qr-img",
							src: Vue.unref(ui).qr.dataUrl,
							alt: "微信登录二维码"
						}, null, 8, _hoisted_9)) : Vue.createCommentVNode("", true),
						Vue.createElementVNode("div", _hoisted_10, Vue.toDisplayString(qrStateText.value), 1),
						Vue.unref(ui).qr.error ? (Vue.openBlock(), Vue.createElementBlock("p", _hoisted_11, Vue.toDisplayString(Vue.unref(ui).qr.error), 1)) : Vue.createCommentVNode("", true),
						Vue.unref(ui).qr.error ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_12, [Vue.createElementVNode("button", {
							type: "button",
							class: "wxlink-link",
							onClick: _cache[3] || (_cache[3] = (...args) => Vue.unref(restartLogin) && Vue.unref(restartLogin)(...args))
						}, "重试"), bound.value ? (Vue.openBlock(), Vue.createElementBlock("button", {
							key: 0,
							type: "button",
							class: "wxlink-link",
							onClick: _cache[4] || (_cache[4] = (...args) => Vue.unref(cancelLogin) && Vue.unref(cancelLogin)(...args))
						}, "取消")) : Vue.createCommentVNode("", true)])) : bound.value ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_13, [Vue.createElementVNode("button", {
							type: "button",
							class: "wxlink-link",
							onClick: _cache[5] || (_cache[5] = (...args) => Vue.unref(cancelLogin) && Vue.unref(cancelLogin)(...args))
						}, "取消")])) : Vue.createCommentVNode("", true)
					])) : Vue.createCommentVNode("", true),
					Vue.createElementVNode("form", {
						class: "wxlink-form",
						onSubmit: Vue.withModifiers(save, ["prevent"])
					}, [
						Vue.createElementVNode("div", _hoisted_14, [_cache[11] || (_cache[11] = Vue.createElementVNode("label", { class: "wxlink-field-label" }, [Vue.createTextVNode(" 自动导入 "), Vue.createElementVNode("span", {
							class: "wxlink-tip",
							title: "默认写入随记；消息第一行写 #存到日记 会追加到当天日记，写 #存为笔记 会单独建一张笔记卡片；正文里的 @日期 会转成日记提及。"
						}, "?")], -1)), Vue.createElementVNode("label", _hoisted_15, [Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => draft.autoImport = $event),
							type: "checkbox"
						}, null, 512), [[Vue.vModelCheckbox, draft.autoImport]]), _cache[10] || (_cache[10] = Vue.createElementVNode("span", null, null, -1))])]),
						asr.supported ? (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 0 }, [Vue.createElementVNode("div", _hoisted_16, [_cache[13] || (_cache[13] = Vue.createElementVNode("label", { class: "wxlink-field-label" }, "语音转文字", -1)), Vue.createElementVNode("label", _hoisted_17, [Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => draft.transcribeVoice = $event),
							type: "checkbox"
						}, null, 512), [[Vue.vModelCheckbox, draft.transcribeVoice]]), _cache[12] || (_cache[12] = Vue.createElementVNode("span", null, null, -1))])]), draft.transcribeVoice ? (Vue.openBlock(), Vue.createElementBlock("div", _hoisted_18, [_cache[15] || (_cache[15] = Vue.createElementVNode("label", { class: "wxlink-field-label" }, "语音识别模型", -1)), Vue.createElementVNode("div", _hoisted_19, [asr.downloaded ? (Vue.openBlock(), Vue.createElementBlock("span", _hoisted_20, "已就绪")) : asr.downloading ? (Vue.openBlock(), Vue.createElementBlock("span", _hoisted_21, [_cache[14] || (_cache[14] = Vue.createTextVNode(" 下载中", -1)), asr.progress != null ? (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 0 }, [Vue.createTextVNode(Vue.toDisplayString(Math.round(asr.progress)) + "%", 1)], 64)) : Vue.createCommentVNode("", true)])) : (Vue.openBlock(), Vue.createElementBlock(Vue.Fragment, { key: 2 }, [Vue.createElementVNode("span", null, Vue.toDisplayString(asr.error || "未下载"), 1), Vue.createElementVNode("button", {
							type: "button",
							class: "wxlink-btn",
							onClick: downloadAsrModel
						}, " 下载（约 230MB） ")], 64))])])) : Vue.createCommentVNode("", true)], 64)) : Vue.createCommentVNode("", true),
						Vue.createElementVNode("div", _hoisted_22, [_cache[16] || (_cache[16] = Vue.createElementVNode("label", { class: "wxlink-field-label" }, "随记标签", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => draft.tag = $event),
							class: "wxlink-input",
							type: "text",
							maxlength: "20",
							placeholder: "微信"
						}, null, 512), [[Vue.vModelText, draft.tag]])]),
						Vue.createElementVNode("div", _hoisted_23, [_cache[18] || (_cache[18] = Vue.createElementVNode("label", { class: "wxlink-field-label" }, [Vue.createTextVNode(" 收到回执 "), Vue.createElementVNode("span", {
							class: "wxlink-tip",
							title: "回执属于出站消息，和主动发送共用网关额度；同一轮长轮询收到的多条消息会合并成一条回执。默认关闭，避免占满额度。"
						}, "?")], -1)), Vue.createElementVNode("label", _hoisted_24, [Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => draft.autoReply = $event),
							type: "checkbox"
						}, null, 512), [[Vue.vModelCheckbox, draft.autoReply]]), _cache[17] || (_cache[17] = Vue.createElementVNode("span", null, null, -1))])]),
						Vue.createElementVNode("div", _hoisted_25, [
							Vue.createElementVNode("button", {
								type: "button",
								class: "wxlink-btn",
								disabled: !bound.value || Vue.unref(ui).sending,
								onClick: sendTest
							}, Vue.toDisplayString(Vue.unref(ui).sending ? "发送中…" : "发送测试消息"), 9, _hoisted_26),
							Vue.createElementVNode("button", {
								type: "submit",
								class: "wxlink-btn wxlink-btn-primary",
								disabled: saving.value
							}, Vue.toDisplayString(saving.value ? "保存中…" : "保存设置"), 9, _hoisted_27),
							message.value ? (Vue.openBlock(), Vue.createElementBlock("span", _hoisted_28, Vue.toDisplayString(message.value), 1)) : Vue.createCommentVNode("", true)
						])
					], 32)
				]);
			};
		}
	}, [["__scopeId", "data-v-893c7eec"]]);
	// src/main.js
	window.registerPluginModule({
		key: PLUGIN_ID,
		label: PLUGIN_NAME,
		icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 16 16\" style=\"display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden\"><rect width=\"16\" height=\"16\" fill=\"#07c160\"/><path fill=\"#fff\" d=\"M8 2.2c-3.5 0-6.3 2.3-6.3 5.1 0 1.6.9 3.1 2.4 4.1l-.5 2.3 2.5-1.3c.6.2 1.2.2 1.9.2 3.5 0 6.3-2.3 6.3-5.1S11.5 2.2 8 2.2Z\"/><circle cx=\"5.6\" cy=\"6.5\" r=\".85\" fill=\"#07c160\"/><circle cx=\"10.4\" cy=\"6.5\" r=\".85\" fill=\"#07c160\"/></svg>",
		location: "background",
		component: {
			name: "WxlinkStub",
			render: () => null
		},
		settingsComponent: WxlinkSettings_default
	});
	if (window.registerPluginCommand) {
		const connect = () => {
			openSettings();
			setTimeout(() => void startLogin(), 400);
		};
		window.registerPluginCommand({
			key: "connect",
			label: "微信直连：连接 / 重新扫码",
			keywords: "wxlink weixin wechat lianjie saoma 微信 连接 扫码",
			group: "微信直连",
			run: connect
		});
		window.registerPluginCommand({
			key: "send-selection",
			label: "微信直连：发送选中文字到微信",
			keywords: "wxlink weixin fasong 微信 发送 选中",
			group: "微信直连",
			run: () => void sendSelection()
		});
		window.registerPluginCommand({
			key: "send-clipboard",
			label: "微信直连：发送剪贴板文字到微信",
			keywords: "wxlink weixin fasong jiantieban 微信 发送 剪贴板",
			group: "微信直连",
			run: () => void sendClipboard()
		});
		window.registerPluginCommand({
			key: "open-settings",
			label: "微信直连：打开设置",
			keywords: "wxlink weixin shezhi 微信 设置",
			group: "微信直连",
			run: openSettings
		});
		window.registerPluginCommand({
			key: "open-memoria",
			label: "微信直连：打开随记",
			keywords: "wxlink weixin suiji 微信 随记",
			group: "微信直连",
			run: () => window.dispatchEvent(new CustomEvent("app-open-memoria"))
		});
	}
	function handleWorkspaceChanged() {
		reloadSettings();
	}
	window.addEventListener("workspace-changed", handleWorkspaceChanged);
	init();
	if (window.registerPluginCleanup) window.registerPluginCleanup(() => {
		window.removeEventListener("workspace-changed", handleWorkspaceChanged);
		cleanup();
		removeToast();
	});
	console.log("[WXLink] 后台插件已注册（Ctrl+K：连接 / 发送选中 / 发送剪贴板）");
})();
