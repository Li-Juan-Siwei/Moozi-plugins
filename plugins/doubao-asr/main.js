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
	// src/capture.js
	function resampleTo16k(input, sourceRate) {
		if (sourceRate === 16e3) {
			const out = new Int16Array(input.length);
			for (let i = 0; i < input.length; i += 1) {
				const sample = Math.max(-1, Math.min(1, input[i]));
				out[i] = sample < 0 ? sample * 32768 : sample * 32767;
			}
			return out;
		}
		const ratio = sourceRate / 16e3;
		const length = Math.max(1, Math.round(input.length / ratio));
		const out = new Int16Array(length);
		for (let i = 0; i < length; i += 1) {
			const position = i * ratio;
			const index = Math.floor(position);
			const next = Math.min(input.length - 1, index + 1);
			const fraction = position - index;
			const sample = input[index] * (1 - fraction) + input[next] * fraction;
			const clamped = Math.max(-1, Math.min(1, sample));
			out[i] = clamped < 0 ? clamped * 32768 : clamped * 32767;
		}
		return out;
	}
	/**
	* 打开麦克风并持续输出 16 kHz 单声道 Int16 PCM。
	* 用 ScriptProcessor 而不是 MediaRecorder：豆包流式 ASR 需要裸 PCM。
	*/
	async function startPcmCapture(onFrame, onError) {
		let stream = null;
		let context = null;
		let source = null;
		let processor = null;
		let gain = null;
		let stopped = false;
		const stop = async () => {
			if (stopped) return;
			stopped = true;
			try {
				if (processor) processor.onaudioprocess = null;
				source?.disconnect();
				processor?.disconnect();
				gain?.disconnect();
			} catch {}
			stream?.getTracks().forEach((track) => track.stop());
			try {
				await context?.close();
			} catch {}
		};
		try {
			stream = await navigator.mediaDevices.getUserMedia({ audio: {
				channelCount: 1,
				echoCancellation: true,
				noiseSuppression: true,
				autoGainControl: true
			} });
			context = new AudioContext({ sampleRate: 16e3 });
			await context.resume();
			source = context.createMediaStreamSource(stream);
			processor = context.createScriptProcessor(2048, 1, 1);
			gain = context.createGain();
			gain.gain.value = 0;
			processor.onaudioprocess = (event) => {
				if (stopped) return;
				const input = event.inputBuffer.getChannelData(0);
				onFrame(new Uint8Array(resampleTo16k(input, context.sampleRate).buffer));
			};
			source.connect(processor);
			processor.connect(gain);
			gain.connect(context.destination);
		} catch (error) {
			await stop();
			onError?.(error?.name === "NotAllowedError" ? "麦克风权限被拒绝，请在系统/应用设置中允许麦克风" : error?.message || "无法打开麦克风");
			throw error;
		}
		return { stop };
	}
	// node_modules/fflate/esm/browser.js
	var u8 = Uint8Array;
	var u16 = Uint16Array;
	var i32 = Int32Array;
	var fleb = new u8([
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		1,
		1,
		1,
		1,
		2,
		2,
		2,
		2,
		3,
		3,
		3,
		3,
		4,
		4,
		4,
		4,
		5,
		5,
		5,
		5,
		0,
		0,
		0,
		0
	]);
	var fdeb = new u8([
		0,
		0,
		0,
		0,
		1,
		1,
		2,
		2,
		3,
		3,
		4,
		4,
		5,
		5,
		6,
		6,
		7,
		7,
		8,
		8,
		9,
		9,
		10,
		10,
		11,
		11,
		12,
		12,
		13,
		13,
		0,
		0
	]);
	var clim = new u8([
		16,
		17,
		18,
		0,
		8,
		7,
		9,
		6,
		10,
		5,
		11,
		4,
		12,
		3,
		13,
		2,
		14,
		1,
		15
	]);
	var freb = function(eb, start) {
		var b = new u16(31);
		for (var i = 0; i < 31; ++i) b[i] = start += 1 << eb[i - 1];
		var r = new i32(b[30]);
		for (var i = 1; i < 30; ++i) for (var j = b[i]; j < b[i + 1]; ++j) r[j] = j - b[i] << 5 | i;
		return {
			b,
			r
		};
	};
	var _a = freb(fleb, 2);
	var fl = _a.b;
	var revfl = _a.r;
	fl[28] = 258, revfl[258] = 28;
	var _b = freb(fdeb, 0);
	var fd = _b.b;
	var revfd = _b.r;
	var rev = new u16(32768);
	for (var i = 0; i < 32768; ++i) {
		var x = (i & 43690) >> 1 | (i & 21845) << 1;
		x = (x & 52428) >> 2 | (x & 13107) << 2;
		x = (x & 61680) >> 4 | (x & 3855) << 4;
		rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
	}
	var hMap = (function(cd, mb, r) {
		var s = cd.length;
		var i = 0;
		var l = new u16(mb);
		for (; i < s; ++i) if (cd[i]) ++l[cd[i] - 1];
		var le = new u16(mb);
		for (i = 1; i < mb; ++i) le[i] = le[i - 1] + l[i - 1] << 1;
		var co;
		if (r) {
			co = new u16(1 << mb);
			var rvb = 15 - mb;
			for (i = 0; i < s; ++i) if (cd[i]) {
				var sv = i << 4 | cd[i];
				var r_1 = mb - cd[i];
				var v = le[cd[i] - 1]++ << r_1;
				for (var m = v | (1 << r_1) - 1; v <= m; ++v) co[rev[v] >> rvb] = sv;
			}
		} else {
			co = new u16(s);
			for (i = 0; i < s; ++i) if (cd[i]) co[i] = rev[le[cd[i] - 1]++] >> 15 - cd[i];
		}
		return co;
	});
	var flt = new u8(288);
	for (var i = 0; i < 144; ++i) flt[i] = 8;
	for (var i = 144; i < 256; ++i) flt[i] = 9;
	for (var i = 256; i < 280; ++i) flt[i] = 7;
	for (var i = 280; i < 288; ++i) flt[i] = 8;
	var fdt = new u8(32);
	for (var i = 0; i < 32; ++i) fdt[i] = 5;
	var flm = /*#__PURE__*/ hMap(flt, 9, 0);
	var flrm = /*#__PURE__*/ hMap(flt, 9, 1);
	var fdm = /*#__PURE__*/ hMap(fdt, 5, 0);
	var fdrm = /*#__PURE__*/ hMap(fdt, 5, 1);
	var max = function(a) {
		var m = a[0];
		for (var i = 1; i < a.length; ++i) if (a[i] > m) m = a[i];
		return m;
	};
	var bits = function(d, p, m) {
		var o = p / 8 | 0;
		return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
	};
	var bits16 = function(d, p) {
		var o = p / 8 | 0;
		return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
	};
	var shft = function(p) {
		return (p + 7) / 8 | 0;
	};
	var slc = function(v, s, e) {
		if (s == null || s < 0) s = 0;
		if (e == null || e > v.length) e = v.length;
		return new u8(v.subarray(s, e));
	};
	var ec = [
		"unexpected EOF",
		"invalid block type",
		"invalid length/literal",
		"invalid distance",
		"stream finished",
		"no stream handler",
		,
		"no callback",
		"invalid UTF-8 data",
		"invalid extra field",
		"date not in range 1980-2099",
		"filename too long",
		"stream finishing",
		"invalid zip data",
		"comment too long"
	];
	var err = function(ind, msg, nt) {
		var e = new Error(msg || ec[ind]);
		e.code = ind;
		if (Error.captureStackTrace) Error.captureStackTrace(e, err);
		if (!nt) throw e;
		return e;
	};
	var inflt = function(dat, st, buf, dict) {
		var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
		var noBuf = !buf, fst = st.i;
		var resize = noBuf || fst != 2;
		var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
		if (!sl || final && !lm) return noBuf ? new u8(0) : buf.subarray(0, st.b || 0);
		if (noBuf) buf = new u8(sl * 3);
		var cbuf = function(l) {
			var bl = buf.length;
			if (l > bl) {
				var nbuf = new u8(Math.max(bl * 2, l));
				nbuf.set(buf);
				buf = nbuf;
			}
		};
		do {
			if (!lm) {
				final = bits(dat, pos, 1);
				var type = bits(dat, pos + 1, 3);
				pos += 3;
				if (!type) {
					var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
					if (t > sl) {
						if (fst) err(0);
						break;
					}
					if (resize) cbuf(bt + l);
					buf.set(dat.subarray(s, Math.min(t, s + buf.length - bt)), bt);
					st.b = bt += l, st.p = pos = t * 8, st.f = final;
					continue;
				} else if (type == 1) lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
				else if (type == 2) {
					var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
					var tl = hLit + bits(dat, pos + 5, 31) + 1;
					pos += 14;
					var ldt = new u8(tl);
					var clt = new u8(19);
					for (var i = 0; i < hcLen; ++i) clt[clim[i]] = bits(dat, pos + i * 3, 7);
					pos += hcLen * 3;
					var clb = max(clt), clbmsk = (1 << clb) - 1;
					var clm = hMap(clt, clb, 1);
					for (var i = 0; i < tl;) {
						var r = clm[bits(dat, pos, clbmsk)];
						pos += r & 15;
						var s = r >> 4;
						if (s < 16) ldt[i++] = s;
						else {
							var c = 0, n = 0;
							if (s == 16) n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i - 1];
							else if (s == 17) n = 3 + bits(dat, pos, 7), pos += 3;
							else if (s == 18) n = 11 + bits(dat, pos, 127), pos += 7;
							while (n--) ldt[i++] = c;
						}
					}
					var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
					lbt = max(lt);
					dbt = max(dt);
					lm = hMap(lt, lbt, 1);
					dm = hMap(dt, dbt, 1);
				} else err(1);
				if (pos > tbts) {
					if (fst) err(0);
					break;
				}
			}
			if (resize) cbuf(bt + 131072);
			var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
			var lpos = pos;
			for (;; lpos = pos) {
				var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
				pos += c & 15;
				if (pos > tbts) {
					if (fst) err(0);
					break;
				}
				if (!c) err(2);
				if (sym < 256) buf[bt++] = sym;
				else if (sym == 256) {
					lpos = pos, lm = null;
					break;
				} else {
					var add = sym - 254;
					if (sym > 264) {
						var i = sym - 257, b = fleb[i];
						add = bits(dat, pos, (1 << b) - 1) + fl[i];
						pos += b;
					}
					var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
					if (!d) err(3);
					pos += d & 15;
					var dt = fd[dsym];
					if (dsym > 3) {
						var b = fdeb[dsym];
						dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
					}
					if (pos > tbts) {
						if (fst) err(0);
						break;
					}
					if (resize) cbuf(bt + 131072);
					var end = bt + add;
					if (bt < dt) {
						var shift = dl - dt, dend = Math.min(dt, end);
						if (shift + bt < 0) err(3);
						for (; bt < dend; ++bt) buf[bt] = dict[shift + bt];
					}
					for (; bt < end; ++bt) buf[bt] = buf[bt - dt];
				}
			}
			st.l = lm, st.p = lpos, st.b = bt, st.f = final;
			if (lm) final = 1, st.m = lbt, st.d = dm, st.n = dbt;
		} while (!final && (resize || bt < buf.length));
		return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
	};
	var wbits = function(d, p, v) {
		v <<= p & 7;
		var o = p / 8 | 0;
		d[o] |= v;
		d[o + 1] |= v >> 8;
	};
	var wbits16 = function(d, p, v) {
		v <<= p & 7;
		var o = p / 8 | 0;
		d[o] |= v;
		d[o + 1] |= v >> 8;
		d[o + 2] |= v >> 16;
	};
	var hTree = function(d, mb) {
		var t = [];
		for (var i = 0; i < d.length; ++i) if (d[i]) t.push({
			s: i,
			f: d[i]
		});
		var s = t.length;
		var t2 = t.slice();
		if (s <= 1) {
			var c = s && t[0].s;
			var v = new u8(c + 1);
			v[c] = 1;
			return {
				t: v,
				l: 1
			};
		}
		t.sort(function(a, b) {
			return a.f - b.f;
		});
		t.push({
			s: -1,
			f: 25001
		});
		var l = t[0], r = t[1], i0 = 0, i1 = 1, i2 = 2;
		t[0] = {
			s: -1,
			f: l.f + r.f,
			l,
			r
		};
		while (i1 != s - 1) {
			l = t[t[i0].f < t[i2].f ? i0++ : i2++];
			r = t[i0 != i1 && t[i0].f < t[i2].f ? i0++ : i2++];
			t[i1++] = {
				s: -1,
				f: l.f + r.f,
				l,
				r
			};
		}
		var maxSym = t2[0].s;
		for (var i = 1; i < s; ++i) if (t2[i].s > maxSym) maxSym = t2[i].s;
		var tr = new u16(maxSym + 1);
		var mbt = ln(t[i1 - 1], tr, 0);
		if (mbt > mb) {
			var i = 0, dt = 0;
			var lft = mbt - mb, cst = 1 << lft;
			t2.sort(function(a, b) {
				return tr[b.s] - tr[a.s] || a.f - b.f;
			});
			for (; i < s; ++i) {
				var i2_1 = t2[i].s;
				if (tr[i2_1] > mb) {
					dt += cst - (1 << mbt - tr[i2_1]);
					tr[i2_1] = mb;
				} else break;
			}
			dt >>= lft;
			while (dt > 0) {
				var i2_2 = t2[i].s;
				if (tr[i2_2] < mb) dt -= 1 << mb - tr[i2_2]++ - 1;
				else ++i;
			}
			for (; i >= 0 && dt; --i) {
				var i2_3 = t2[i].s;
				if (tr[i2_3] == mb) {
					--tr[i2_3];
					++dt;
				}
			}
			mbt = mb;
		}
		return {
			t: new u8(tr),
			l: mbt
		};
	};
	var ln = function(n, l, d) {
		return n.s == -1 ? Math.max(ln(n.l, l, d + 1), ln(n.r, l, d + 1)) : l[n.s] = d;
	};
	var lc = function(c) {
		var s = c.length;
		while (s && !c[--s]);
		var cl = new u16(++s);
		var cli = 0, cln = c[0], cls = 1;
		var w = function(v) {
			cl[cli++] = v;
		};
		for (var i = 1; i <= s; ++i) if (c[i] == cln && i != s) ++cls;
		else {
			if (!cln && cls > 2) {
				for (; cls > 138; cls -= 138) w(32754);
				if (cls > 2) {
					w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
					cls = 0;
				}
			} else if (cls > 3) {
				w(cln), --cls;
				for (; cls > 6; cls -= 6) w(8304);
				if (cls > 2) w(cls - 3 << 5 | 8208), cls = 0;
			}
			while (cls--) w(cln);
			cls = 1;
			cln = c[i];
		}
		return {
			c: cl.subarray(0, cli),
			n: s
		};
	};
	var clen = function(cf, cl) {
		var l = 0;
		for (var i = 0; i < cl.length; ++i) l += cf[i] * cl[i];
		return l;
	};
	var wfblk = function(out, pos, dat) {
		var s = dat.length;
		var o = shft(pos + 2);
		out[o] = s;
		out[o + 1] = s >> 8;
		out[o + 2] = out[o] ^ 255;
		out[o + 3] = out[o + 1] ^ 255;
		for (var i = 0; i < s; ++i) out[o + i + 4] = dat[i];
		return (o + 4 + s) * 8;
	};
	var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
		wbits(out, p++, final);
		++lf[256];
		var _a = hTree(lf, 15), dlt = _a.t, mlb = _a.l;
		var _b = hTree(df, 15), ddt = _b.t, mdb = _b.l;
		var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
		var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
		var lcfreq = new u16(19);
		for (var i = 0; i < lclt.length; ++i) ++lcfreq[lclt[i] & 31];
		for (var i = 0; i < lcdt.length; ++i) ++lcfreq[lcdt[i] & 31];
		var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
		var nlcc = 19;
		for (; nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc);
		var flen = bl + 5 << 3;
		var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
		var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
		if (bs >= 0 && flen <= ftlen && flen <= dtlen) return wfblk(out, p, dat.subarray(bs, bs + bl));
		var lm, ll, dm, dl;
		wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
		if (dtlen < ftlen) {
			lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
			var llm = hMap(lct, mlcb, 0);
			wbits(out, p, nlc - 257);
			wbits(out, p + 5, ndc - 1);
			wbits(out, p + 10, nlcc - 4);
			p += 14;
			for (var i = 0; i < nlcc; ++i) wbits(out, p + 3 * i, lct[clim[i]]);
			p += 3 * nlcc;
			var lcts = [lclt, lcdt];
			for (var it = 0; it < 2; ++it) {
				var clct = lcts[it];
				for (var i = 0; i < clct.length; ++i) {
					var len = clct[i] & 31;
					wbits(out, p, llm[len]), p += lct[len];
					if (len > 15) wbits(out, p, clct[i] >> 5 & 127), p += clct[i] >> 12;
				}
			}
		} else lm = flm, ll = flt, dm = fdm, dl = fdt;
		for (var i = 0; i < li; ++i) {
			var sym = syms[i];
			if (sym > 255) {
				var len = sym >> 18 & 31;
				wbits16(out, p, lm[len + 257]), p += ll[len + 257];
				if (len > 7) wbits(out, p, sym >> 23 & 31), p += fleb[len];
				var dst = sym & 31;
				wbits16(out, p, dm[dst]), p += dl[dst];
				if (dst > 3) wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
			} else wbits16(out, p, lm[sym]), p += ll[sym];
		}
		wbits16(out, p, lm[256]);
		return p + ll[256];
	};
	var deo = /*#__PURE__*/ new i32([
		65540,
		131080,
		131088,
		131104,
		262176,
		1048704,
		1048832,
		2114560,
		2117632
	]);
	var et = /*#__PURE__*/ new u8(0);
	var dflt = function(dat, lvl, plvl, pre, post, st) {
		var s = st.z == null ? dat.length : st.z;
		var o = new u8(pre + s + 5 * (1 + Math.ceil(s / 7e3)) + post);
		var w = o.subarray(pre, o.length - post);
		var lst = st.l;
		var pos = (st.r || 0) & 7, wi = st.w || 0;
		if (lvl) {
			if (pos) w[0] = st.r >> 3;
			var opt = deo[lvl - 1];
			var n = opt >> 13, c = opt & 8191;
			var msk_1 = (1 << plvl) - 1;
			var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
			var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
			var hsh = function(i) {
				return (dat[i] ^ dat[i + 1] << bs1_1 ^ dat[i + 2] << bs2_1) & msk_1;
			};
			var syms = new i32(25e3);
			var lf = new u16(288), df = new u16(32);
			var lc_1 = 0, eb = 0, i = st.i || 0, li = 0, bs = wi;
			for (; i + 2 < s; ++i) {
				var hv = hsh(i);
				var imod = i & 32767, pimod = head[hv];
				prev[imod] = pimod;
				head[hv] = imod;
				if (wi <= i) {
					var rem = s - i;
					if ((lc_1 > 7e3 || li > 24576) && (rem > 423 || !lst)) {
						pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i - bs, pos);
						li = lc_1 = eb = 0, bs = i;
						for (var j = 0; j < 286; ++j) lf[j] = 0;
						for (var j = 0; j < 30; ++j) df[j] = 0;
					}
					var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
					if (rem > 2 && hv == hsh(i - dif)) {
						var maxn = Math.min(n, rem) - 1;
						var maxd = Math.min(32767, i);
						var ml = Math.min(258, rem);
						while (dif <= maxd && --ch_1 && imod != pimod) {
							if (dat[i + l] == dat[i + l - dif]) {
								var nl = 0;
								for (; nl < ml && dat[i + nl] == dat[i + nl - dif]; ++nl);
								if (nl > l) {
									l = nl, d = dif;
									if (nl > maxn) break;
									var mmd = Math.min(dif, nl - 2);
									var md = 0;
									for (var j = 0; j < mmd; ++j) {
										var ti = i - dif + j & 32767;
										var cd = ti - prev[ti] & 32767;
										if (cd > md) md = cd, pimod = ti;
									}
								}
							}
							imod = pimod, pimod = prev[imod];
							dif += imod - pimod & 32767;
						}
					}
					if (d) {
						syms[li++] = 268435456 | revfl[l] << 18 | revfd[d];
						var lin = revfl[l] & 31, din = revfd[d] & 31;
						eb += fleb[lin] + fdeb[din];
						++lf[257 + lin];
						++df[din];
						wi = i + l;
						++lc_1;
					} else {
						syms[li++] = dat[i];
						++lf[dat[i]];
					}
				}
			}
			for (i = Math.max(i, wi); i < s; ++i) {
				syms[li++] = dat[i];
				++lf[dat[i]];
			}
			pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i - bs, pos);
			if (!lst) {
				st.r = pos & 7 | w[pos / 8 | 0] << 3;
				pos -= 7;
				st.h = head, st.p = prev, st.i = i;
			}
		} else {
			var z = Math.max(s, wi + lst);
			for (var i = wi; i < z; i += 65535) {
				var e = i + 65535;
				if (e >= s) {
					w[pos / 8 | 0] = lst;
					e = s;
				}
				pos = wfblk(w, pos + 1, dat.subarray(i, e));
			}
			st.i = s;
		}
		return slc(o, 0, pre + shft(pos) + post);
	};
	var crct = /*#__PURE__*/ (function() {
		var t = /* @__PURE__ */ new Int32Array(256);
		for (var i = 0; i < 256; ++i) {
			var c = i, k = 9;
			while (--k) c = (c & 1 && -306674912) ^ c >>> 1;
			t[i] = c;
		}
		return t;
	})();
	var crc = function() {
		var c = -1;
		return {
			p: function(d) {
				var cr = c;
				for (var i = 0; i < d.length; ++i) cr = crct[cr & 255 ^ d[i]] ^ cr >>> 8;
				c = cr;
			},
			d: function() {
				return ~c;
			}
		};
	};
	var dopt = function(dat, opt, pre, post, st) {
		if (!st) {
			st = { l: 1 };
			if (opt.dictionary) {
				var dict = opt.dictionary.subarray(-32768);
				var newDat = new u8(dict.length + dat.length);
				newDat.set(dict);
				newDat.set(dat, dict.length);
				dat = newDat;
				st.w = dict.length;
			}
		}
		return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
	};
	var wbytes = function(d, b, v) {
		for (; v; ++b) d[b] = v, v >>>= 8;
	};
	var gzh = function(c, o) {
		var fn = o.filename;
		c[0] = 31, c[1] = 139, c[2] = 8, c[8] = o.level < 2 ? 4 : o.level == 9 ? 2 : 0, c[9] = 3;
		if (o.mtime != 0) wbytes(c, 4, Math.floor(new Date(o.mtime || Date.now()) / 1e3));
		if (fn) {
			c[3] = 8;
			for (var i = 0; i <= fn.length; ++i) c[i + 10] = fn.charCodeAt(i);
		}
	};
	var gzs = function(d) {
		if (d[0] != 31 || d[1] != 139 || d[2] != 8) err(6, "invalid gzip data");
		var flg = d[3];
		var st = 10;
		if (flg & 4) st += (d[10] | d[11] << 8) + 2;
		for (var zs = (flg >> 3 & 1) + (flg >> 4 & 1); zs > 0; zs -= !d[st++]);
		return st + (flg & 2);
	};
	var gzl = function(d) {
		var l = d.length;
		return (d[l - 4] | d[l - 3] << 8 | d[l - 2] << 16 | d[l - 1] << 24) >>> 0;
	};
	var gzhl = function(o) {
		return 10 + (o.filename ? o.filename.length + 1 : 0);
	};
	/**
	* Compresses data with GZIP
	* @param data The data to compress
	* @param opts The compression options
	* @returns The gzipped version of the data
	*/
	function gzipSync(data, opts) {
		if (!opts) opts = {};
		var c = crc(), l = data.length;
		c.p(data);
		var d = dopt(data, opts, gzhl(opts), 8), s = d.length;
		return gzh(d, opts), wbytes(d, s - 8, c.d()), wbytes(d, s - 4, l), d;
	}
	function gunzipSync(data, opts) {
		var st = gzs(data), sc = data.length - st - 8, su = gzl(data);
		if (sc < 0 || su > sc * 1032) err(6, "invalid gzip data");
		return inflt(data.subarray(st, -8), { i: 2 }, opts && opts.out || new u8(su), opts && opts.dictionary);
	}
	var td = typeof TextDecoder != "undefined" && /*#__PURE__*/ new TextDecoder();
	try {
		td.decode(et, { stream: true });
	} catch (e) {}
	// src/protocol.js
	var MAX_PAYLOAD = 1048576;
	function encodeRequest(type, sequence, payload, last = false) {
		const compressed = gzipSync(payload, { mtime: 0 });
		const packet = new Uint8Array(12 + compressed.length);
		packet.set([
			17,
			(type === "config" ? 1 : 2) << 4 | (last ? 3 : 1),
			(type === "config" ? 16 : 0) | 1,
			0
		]);
		const view = new DataView(packet.buffer);
		view.setInt32(4, last ? -sequence : sequence, false);
		view.setUint32(8, compressed.length, false);
		packet.set(compressed, 12);
		return packet;
	}
	function decodeResponse(packet) {
		if (packet.length < 8 || packet[0] >> 4 !== 1) throw new Error("语音服务返回了无效协议头");
		const view = new DataView(packet.buffer, packet.byteOffset, packet.byteLength);
		const type = packet[1] >> 4;
		const flags = packet[1] & 15;
		let offset = (packet[0] & 15) * 4;
		if (offset < 4 || flags > 3) throw new Error("语音服务协议版本不受支持");
		const take = () => {
			if (offset + 4 > packet.length) throw new Error("语音服务响应不完整");
			const value = view.getUint32(offset, false);
			offset += 4;
			return value;
		};
		if (flags & 1) take();
		if (type === 11) return { last: false };
		if (type !== 9 && type !== 15) throw new Error("语音服务响应类型不受支持");
		const errorCode = type === 15 ? take() : void 0;
		const size = take();
		if (size > MAX_PAYLOAD || offset + size !== packet.length) throw new Error("语音服务响应长度无效");
		if (errorCode !== void 0) return {
			last: true,
			errorCode
		};
		let bytes = packet.subarray(offset);
		const compression = packet[2] & 15;
		if (compression === 1) {
			if (bytes.length < 18) throw new Error("语音服务压缩数据不完整");
			const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(bytes.length - 4, true);
			if (length > MAX_PAYLOAD) throw new Error("语音服务解压结果过大");
			bytes = gunzipSync(bytes, { out: new Uint8Array(length) });
		} else if (compression !== 0) throw new Error("语音服务压缩格式不受支持");
		if (packet[2] >> 4 !== 1) throw new Error("语音服务结果必须为 JSON");
		const payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
		if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("语音识别结果无效");
		return {
			last: Boolean(flags & 2),
			payload
		};
	}
	// src/results.js
	var object = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : void 0;
	var time = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : void 0;
	/** 豆包流式响应 → { text, segments }；UI 只需要最新全文与分句 */
	function parseSeedResult(payload) {
		const result = object(payload?.result);
		if (!result) return {
			text: "",
			segments: []
		};
		const utterances = Array.isArray(result.utterances) ? result.utterances : [];
		const segments = [];
		for (const value of utterances) {
			const row = object(value);
			if (!row || typeof row.text !== "string") continue;
			const startMs = time(row.start_time);
			const endMs = time(row.end_time);
			segments.push({
				text: row.text,
				definite: row.definite === true,
				...startMs !== void 0 ? { startMs } : {},
				...endMs !== void 0 ? { endMs } : {}
			});
		}
		return {
			text: typeof result.text === "string" ? result.text : segments.map((segment) => segment.text).join(""),
			segments
		};
	}
	// src/session.js
	/**
	* 豆包流式识别 2.0 的会话常量与报文构造（麦克风实时输入与录音文件转写共用，
	* 避免 WS 地址/计费资源/鉴权头在两处各写一份）。
	*/
	var WS_URL = "wss://openspeech.bytedance.com/api/v3/sauc/bigmodel_async";
	var RESOURCES = ["volc.seedasr.sauc.duration", "volc.seedasr.sauc.concurrent"];
	var CONFIG_DEFAULT = {
		apiKey: "",
		resourceId: "volc.seedasr.sauc.duration"
	};
	/** 会话首包：16kHz 单声道 PCM + 分句 + 标点/ITN */
	function initialConfigBytes() {
		return new TextEncoder().encode(JSON.stringify({
			user: { uid: "moozi" },
			audio: {
				format: "pcm",
				codec: "raw",
				rate: 16e3,
				bits: 16,
				channel: 1
			},
			request: {
				model_name: "bigmodel",
				result_type: "full",
				show_utterances: true,
				enable_nonstream: true,
				enable_itn: true,
				enable_punc: true,
				end_window_size: 800
			}
		}));
	}
	/** 每个 WS 会话独立的鉴权头（request/connect id 相同，以便在控制台关联一次会话） */
	function sessionHeaders(apiKey, resourceId) {
		const requestId = crypto.randomUUID();
		return {
			"X-Api-Key": apiKey,
			"X-Api-Resource-Id": resourceId,
			"X-Api-Request-Id": requestId,
			"X-Api-Connect-Id": requestId,
			"X-Api-Sequence": "-1"
		};
	}
	// src/ui.js
	/**
	* 插件自绘的最小状态 UI：轻提示 + 录音状态条。
	* 后台插件没有面板，录音只能靠这条状态条结束/看进度（z-index 90 = 轻提示与小弹层，
	* 见宿主 DragHandle.js 顶部层级表）。
	*/
	var toastEl = null;
	var toastTimer = null;
	var recorderEl = null;
	var recorderDot = null;
	var recorderTitle = null;
	var recorderTime = null;
	var recorderPreview = null;
	var recorderStopBtn = null;
	function ensureToast() {
		if (toastEl && toastEl.isConnected) return toastEl;
		toastEl = document.createElement("div");
		toastEl.className = "doubao-asr-toast";
		document.body.appendChild(toastEl);
		return toastEl;
	}
	function toast(message, tone = "info") {
		const text = String(message || "").trim();
		if (!text) return;
		const el = ensureToast();
		el.textContent = text;
		el.className = `doubao-asr-toast is-${tone}`;
		clearTimeout(toastTimer);
		requestAnimationFrame(() => el.classList.add("is-visible"));
		toastTimer = setTimeout(() => {
			el.classList.remove("is-visible");
		}, 3600);
	}
	function showRecorder(onStop) {
		if (recorderEl && recorderEl.isConnected) {
			recorderStopBtn.onclick = (event) => {
				event.preventDefault();
				onStop?.();
			};
			return;
		}
		recorderEl = document.createElement("div");
		recorderEl.className = "doubao-asr-recorder";
		recorderDot = document.createElement("span");
		recorderDot.className = "doubao-asr-recorder-dot";
		recorderEl.appendChild(recorderDot);
		recorderTitle = document.createElement("span");
		recorderTitle.className = "doubao-asr-recorder-title";
		recorderTitle.textContent = "连接中…";
		recorderEl.appendChild(recorderTitle);
		recorderTime = document.createElement("span");
		recorderTime.className = "doubao-asr-recorder-time";
		recorderEl.appendChild(recorderTime);
		recorderPreview = document.createElement("span");
		recorderPreview.className = "doubao-asr-recorder-preview";
		recorderEl.appendChild(recorderPreview);
		recorderStopBtn = document.createElement("button");
		recorderStopBtn.type = "button";
		recorderStopBtn.className = "doubao-asr-recorder-stop";
		recorderStopBtn.textContent = "结束并插入";
		recorderStopBtn.onclick = (event) => {
			event.preventDefault();
			onStop?.();
		};
		recorderEl.appendChild(recorderStopBtn);
		document.body.appendChild(recorderEl);
	}
	function updateRecorder({ time = "", preview = "", connecting = false } = {}) {
		if (!recorderEl || !recorderEl.isConnected) return;
		recorderTitle.textContent = connecting ? "连接中…" : "录音中";
		recorderDot.classList.toggle("is-connecting", !!connecting);
		recorderTime.textContent = time || "";
		recorderPreview.textContent = preview || (connecting ? "" : "说话时会实时出字");
	}
	function hideRecorder() {
		if (recorderEl) recorderEl.remove();
		recorderEl = null;
		recorderDot = null;
		recorderTitle = null;
		recorderTime = null;
		recorderPreview = null;
		recorderStopBtn = null;
	}
	function destroyUi() {
		clearTimeout(toastTimer);
		toastTimer = null;
		if (toastEl) toastEl.remove();
		toastEl = null;
		hideRecorder();
	}
	// src/store.js
	var CONFIG_KEY = "moozi:doubao-asr:config";
	var MAX_DURATION_MS = 12e4;
	function readConfig() {
		try {
			const raw = JSON.parse(localStorage.getItem(CONFIG_KEY) || "null");
			const value = raw && typeof raw === "object" ? raw : {};
			return {
				apiKey: typeof value.apiKey === "string" ? value.apiKey.trim() : "",
				resourceId: RESOURCES.includes(value.resourceId) ? value.resourceId : CONFIG_DEFAULT.resourceId
			};
		} catch {
			return { ...CONFIG_DEFAULT };
		}
	}
	function bytesToBase64$1(bytes) {
		let binary = "";
		for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
		return btoa(binary);
	}
	function base64ToBytes$1(base64) {
		const binary = atob(base64 || "");
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
		return bytes;
	}
	var state = Vue.reactive({
		config: readConfig(),
		recording: false,
		connecting: false,
		elapsed: 0,
		text: ""
	});
	var capture = null;
	var wsId = "";
	var wsOff = null;
	var sequence = 1;
	var openResolve = null;
	var openReject = null;
	var finalResolve = null;
	var finalReject = null;
	var finalPromise = null;
	var queuedEvents = [];
	var stopping = false;
	var restoring = false;
	var elapsedTimer = null;
	var limitTimer = null;
	var elapsedText = Vue.computed(() => {
		const minutes = Math.floor(state.elapsed / 60);
		const seconds = state.elapsed % 60;
		return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
	});
	function previewText() {
		const text = String(state.text || "").trim();
		if (!text) return "";
		return text.length > 60 ? `…${text.slice(-60)}` : text;
	}
	function renderRecorder() {
		updateRecorder({
			time: state.recording ? elapsedText.value : "",
			preview: previewText(),
			connecting: state.connecting
		});
	}
	function clearTimers() {
		clearInterval(elapsedTimer);
		clearTimeout(limitTimer);
		elapsedTimer = null;
		limitTimer = null;
	}
	function closeTransport() {
		if (wsOff) {
			wsOff();
			wsOff = null;
		}
		if (wsId) {
			try {
				window.electronAPI?.pluginWsClose?.(wsId);
			} catch {}
			wsId = "";
		}
		queuedEvents = [];
	}
	async function stopCapture() {
		if (!capture) return;
		const current = capture;
		capture = null;
		try {
			await current.stop();
		} catch {}
	}
	function sendPacket(bytes) {
		if (!wsId) throw new Error("语音连接尚未建立");
		window.electronAPI.pluginWsSend(wsId, bytesToBase64$1(bytes));
	}
	function sendAudio(frame) {
		if (!state.recording) return;
		try {
			sendPacket(encodeRequest("audio", sequence++, frame));
		} catch (error) {
			fail(error);
		}
	}
	function insertIntoEditor(text) {
		const detail = {
			text,
			inserted: false
		};
		window.dispatchEvent(new CustomEvent("plugin-editor-insert-text", { detail }));
		return !!detail.inserted;
	}
	function deliver(text, options = {}) {
		const content = String(text || "").trim();
		if (!content) {
			toast(options.message || "没有识别到文字", "info");
			return;
		}
		if (insertIntoEditor(content)) {
			if (!options.silentSuccess) toast(options.message || "已插入到笔记", "success");
			return;
		}
		navigator.clipboard.writeText(content).then(() => toast("没有可插入的编辑器，已复制到剪贴板", "success"), () => toast("没有可插入的编辑器，复制也失败了", "error"));
	}
	function handleWsEvent(event) {
		if (!event || event.id !== wsId) {
			if (!wsId) queuedEvents.push(event);
			return;
		}
		if (event.type === "open") {
			openResolve?.();
			openResolve = null;
			openReject = null;
			return;
		}
		if (event.type === "message") {
			try {
				const result = decodeResponse(base64ToBytes$1(event.dataBase64));
				if (result.errorCode !== void 0) throw new Error(`语音服务返回错误（${result.errorCode}），请检查账号与额度`);
				const parsed = parseSeedResult(result.payload);
				if (parsed.text) state.text = parsed.text;
				renderRecorder();
				if (result.last) {
					finalResolve?.();
					finalResolve = null;
					finalReject = null;
				}
			} catch (error) {
				fail(error);
			}
			return;
		}
		if (event.type === "error") {
			fail(new Error(event.message || "语音连接失败"));
			return;
		}
		if (event.type === "close") {
			if (!stopping && (state.recording || state.connecting)) fail(/* @__PURE__ */ new Error("语音服务连接已断开"));
		}
	}
	async function fail(error) {
		if (restoring) return;
		restoring = true;
		state.recording = false;
		state.connecting = false;
		clearTimers();
		await stopCapture();
		closeTransport();
		finalReject?.(error);
		openReject?.(error);
		finalReject = null;
		finalResolve = null;
		openReject = null;
		openResolve = null;
		hideRecorder();
		const partial = state.text.trim();
		const detail = error?.message || "语音识别失败";
		if (partial) {
			deliver(partial, { silentSuccess: true });
			toast(`${detail}（已插入已识别部分）`, "error");
		} else toast(detail, "error");
		state.text = "";
		restoring = false;
	}
	function waitFor(promise, ms, message) {
		return Promise.race([promise, new Promise((_, reject) => {
			const timer = setTimeout(() => reject(new Error(message)), ms);
			const clear = () => clearTimeout(timer);
			promise.then(clear, clear);
		})]);
	}
	async function start() {
		if (state.recording || state.connecting) {
			toast("语音输入已经在进行中");
			return;
		}
		if (!state.config.apiKey) {
			toast("请先在设置中填写豆包语音 API Key", "error");
			return;
		}
		if (typeof window.electronAPI?.pluginWsConnect !== "function" || typeof window.electronAPI?.onPluginWsEvent !== "function") {
			toast("当前宿主没有 WebSocket 桥，请升级应用后重试", "error");
			return;
		}
		state.connecting = true;
		state.text = "";
		state.elapsed = 0;
		sequence = 1;
		queuedEvents = [];
		stopping = false;
		showRecorder(() => {
			stop();
		});
		renderRecorder();
		wsOff = window.electronAPI.onPluginWsEvent(handleWsEvent);
		const openPromise = new Promise((resolve, reject) => {
			openResolve = resolve;
			openReject = reject;
		});
		try {
			const result = await window.electronAPI.pluginWsConnect({
				url: WS_URL,
				headers: sessionHeaders(state.config.apiKey, state.config.resourceId)
			});
			if (!result?.success) throw new Error(result?.error || "无法建立语音连接");
			wsId = result.id;
			const pending = queuedEvents;
			queuedEvents = [];
			for (const event of pending) handleWsEvent(event);
			await waitFor(openPromise, 15e3, "语音连接超时，请检查网络与账号");
			sendPacket(encodeRequest("config", sequence++, initialConfigBytes()));
			finalPromise = new Promise((resolve, reject) => {
				finalResolve = resolve;
				finalReject = reject;
			});
			finalPromise.catch(() => void 0);
			capture = await startPcmCapture(sendAudio, (message) => {
				fail(new Error(message));
			});
			state.recording = true;
			state.connecting = false;
			const startedAt = Date.now();
			elapsedTimer = setInterval(() => {
				state.elapsed = Math.floor((Date.now() - startedAt) / 1e3);
				renderRecorder();
			}, 500);
			limitTimer = setTimeout(() => {
				stop("达到单次 2 分钟上限，已自动停止");
			}, MAX_DURATION_MS);
			renderRecorder();
		} catch (error) {
			state.connecting = false;
			await fail(error);
		}
	}
	async function stop(reason = "") {
		if (restoring) return;
		if (!state.recording && !state.connecting) {
			toast("当前没有正在进行的语音输入");
			return;
		}
		restoring = true;
		stopping = true;
		clearTimers();
		state.recording = false;
		state.connecting = false;
		await stopCapture();
		if (wsId && finalPromise) try {
			sendPacket(encodeRequest("audio", sequence++, /* @__PURE__ */ new Uint8Array(), true));
			await waitFor(finalPromise, 8e3, "等待最终结果超时");
		} catch {}
		closeTransport();
		finalPromise = null;
		finalResolve = null;
		finalReject = null;
		hideRecorder();
		const text = state.text;
		state.text = "";
		restoring = false;
		stopping = false;
		deliver(text, reason ? { message: `${reason}，识别文字已插入` } : {});
	}
	async function saveConfig(raw) {
		const value = raw && typeof raw === "object" ? raw : {};
		const apiKey = typeof value.apiKey === "string" ? value.apiKey.trim() : "";
		if (!apiKey) throw new Error("请填写豆包语音 API Key");
		if (!RESOURCES.includes(value.resourceId)) throw new Error("请选择流式识别 2.0 的计费资源");
		const config = {
			apiKey,
			resourceId: value.resourceId
		};
		try {
			localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
		} catch {}
		state.config = config;
		return config;
	}
	function cleanup() {
		clearTimers();
		stopCapture();
		closeTransport();
		finalReject?.(/* @__PURE__ */ new Error("插件已停用"));
		finalPromise = null;
		finalResolve = null;
		finalReject = null;
		hideRecorder();
		destroyUi();
	}
	function useDoubaoAsrStore() {
		return {
			state,
			elapsedText,
			start,
			stop,
			saveConfig,
			cleanup,
			MAX_DURATION_MS,
			resourceOptions: [{
				value: "volc.seedasr.sauc.duration",
				label: "按时长（小时版）"
			}, {
				value: "volc.seedasr.sauc.concurrent",
				label: "按并发（并发版）"
			}]
		};
	}
	// src/DoubaoAsrSettings.vue
	var _hoisted_1 = { class: "asr-settings" };
	var _hoisted_2 = { class: "asr-settings-head" };
	var _hoisted_3 = { class: "asr-settings-sub" };
	var _hoisted_4 = { class: "asr-field" };
	var _hoisted_5 = ["disabled"];
	var _hoisted_6 = { class: "asr-field" };
	var _hoisted_7 = ["disabled"];
	var _hoisted_8 = ["value"];
	var _hoisted_9 = { class: "asr-actions" };
	var _hoisted_10 = ["disabled"];
	var DoubaoAsrSettings_default = /*#__PURE__*/ _plugin_vue_export_helper_default({
		__name: "DoubaoAsrSettings",
		setup(__props) {
			const store = useDoubaoAsrStore();
			const { state, resourceOptions } = store;
			const saving = Vue.ref(false);
			const message = Vue.ref("");
			const tone = Vue.ref("info");
			const draft = Vue.reactive({
				apiKey: "",
				resourceId: "volc.seedasr.sauc.duration"
			});
			function load() {
				Object.assign(draft, state.config);
			}
			async function save() {
				if (saving.value) return;
				saving.value = true;
				message.value = "";
				try {
					await store.saveConfig({ ...draft });
					message.value = "设置已保存";
					tone.value = "success";
				} catch (error) {
					message.value = error?.message || "保存失败";
					tone.value = "error";
				} finally {
					saving.value = false;
				}
			}
			function openConsole() {
				window.electronAPI?.openExternal?.("https://console.volcengine.com/speech/new/");
			}
			Vue.onMounted(load);
			return (_ctx, _cache) => {
				return Vue.openBlock(), Vue.createElementBlock("div", _hoisted_1, [
					Vue.createElementVNode("div", _hoisted_2, [Vue.createElementVNode("div", null, [_cache[4] || (_cache[4] = Vue.createElementVNode("p", { class: "asr-settings-title" }, "账号与连接", -1)), Vue.createElementVNode("p", _hoisted_3, [_cache[3] || (_cache[3] = Vue.createTextVNode(" 豆包流式语音识别 2.0 · Seed ASR ", -1)), Vue.createVNode(InfoTip_default, null, {
						default: Vue.withCtx(() => [..._cache[2] || (_cache[2] = [
							Vue.createTextVNode(" 后台插件：按 Ctrl+K 输入「语音输入」开始/结束，识别文字插入当前笔记光标处；录音期间底部有状态条。编辑器里已保存的录音，音频块工具栏「转文字」可转成文字。", -1),
							Vue.createElementVNode("br", null, null, -1),
							Vue.createTextVNode(" 需在火山引擎控制台开通「流式语音识别 2.0」并创建 API Key；识别音频会发送到豆包语音服务，费用计入你的账号。", -1),
							Vue.createElementVNode("br", null, null, -1),
							Vue.createTextVNode(" API Key 只保存在本机，不随工作空间同步。实时识别经主进程 WebSocket 桥连接，改主进程/preload 后需重启应用。 ", -1)
						])]),
						_: 1
					})])]), Vue.createElementVNode("button", {
						type: "button",
						class: "asr-link",
						onClick: openConsole
					}, "打开控制台")]),
					Vue.createElementVNode("form", {
						class: "asr-form",
						onSubmit: Vue.withModifiers(save, ["prevent"])
					}, [
						Vue.createElementVNode("label", _hoisted_4, [_cache[5] || (_cache[5] = Vue.createElementVNode("span", null, "API Key *", -1)), Vue.withDirectives(Vue.createElementVNode("input", {
							"onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => draft.apiKey = $event),
							type: "password",
							autocomplete: "off",
							placeholder: "粘贴豆包语音 API Key",
							disabled: saving.value
						}, null, 8, _hoisted_5), [[Vue.vModelText, draft.apiKey]])]),
						Vue.createElementVNode("label", _hoisted_6, [_cache[6] || (_cache[6] = Vue.createElementVNode("span", null, "计费资源 *", -1)), Vue.withDirectives(Vue.createElementVNode("select", {
							"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => draft.resourceId = $event),
							disabled: saving.value
						}, [(Vue.openBlock(true), Vue.createElementBlock(Vue.Fragment, null, Vue.renderList(Vue.unref(resourceOptions), (item) => {
							return Vue.openBlock(), Vue.createElementBlock("option", {
								key: item.value,
								value: item.value
							}, Vue.toDisplayString(item.label), 9, _hoisted_8);
						}), 128))], 8, _hoisted_7), [[Vue.vModelSelect, draft.resourceId]])]),
						Vue.createElementVNode("div", _hoisted_9, [Vue.createElementVNode("button", {
							type: "submit",
							class: "asr-btn asr-btn-primary",
							disabled: saving.value || !draft.apiKey.trim()
						}, Vue.toDisplayString(saving.value ? "保存中…" : "保存设置"), 9, _hoisted_10)])
					], 32),
					message.value ? (Vue.openBlock(), Vue.createElementBlock("p", {
						key: 0,
						class: Vue.normalizeClass(["asr-message", "is-" + tone.value])
					}, Vue.toDisplayString(message.value), 3)) : Vue.createCommentVNode("", true)
				]);
			};
		}
	}, [["__scopeId", "data-v-d786dd79"]]);
	// src/file.js
	var SAMPLE_RATE = 16e3;
	var FRAME_SAMPLES = 3200;
	var SEND_YIELD_EVERY = 20;
	var CHUNK_SECONDS = 110;
	var MAX_SECONDS = 1800;
	var OPEN_TIMEOUT_MS = 15e3;
	var FINAL_TIMEOUT_MS = 3e4;
	function abortedError() {
		return new DOMException("已取消", "AbortError");
	}
	function bytesToBase64(bytes) {
		let binary = "";
		for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
		return btoa(binary);
	}
	function base64ToBytes(base64) {
		const binary = atob(base64 || "");
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
		return bytes;
	}
	function withTimeout(promise, ms, message) {
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => reject(new Error(message)), ms);
			promise.then((value) => {
				clearTimeout(timer);
				resolve(value);
			}, (error) => {
				clearTimeout(timer);
				reject(error);
			});
		});
	}
	/** AudioBuffer → 16kHz 单声道 Int16 PCM（多声道取平均） */
	function audioBufferToPcm16k(audioBuffer) {
		const length = audioBuffer.length;
		const channels = audioBuffer.numberOfChannels;
		let mono = audioBuffer.getChannelData(0);
		if (channels > 1) {
			mono = new Float32Array(length);
			for (let c = 0; c < channels; c += 1) {
				const data = audioBuffer.getChannelData(c);
				for (let i = 0; i < length; i += 1) mono[i] += data[i] / channels;
			}
		}
		return resampleTo16k(mono, audioBuffer.sampleRate);
	}
	/** 把一段 16k PCM 送进一个流式识别会话，返回该段的全文与分句 */
	async function transcribePcm(pcm, { apiKey, resourceId, signal, onSent }) {
		if (!window.electronAPI?.pluginWsConnect || !window.electronAPI?.onPluginWsEvent) throw new Error("当前宿主没有 WebSocket 桥，请升级应用后重试");
		if (signal?.aborted) throw abortedError();
		let wsId = "";
		let wsOff = null;
		let sequence = 1;
		let queued = [];
		let finished = false;
		let openResolve = null;
		let openReject = null;
		let finalResolve = null;
		let finalReject = null;
		let text = "";
		let segments = [];
		const openPromise = new Promise((resolve, reject) => {
			openResolve = resolve;
			openReject = reject;
		});
		const finalPromise = new Promise((resolve, reject) => {
			finalResolve = resolve;
			finalReject = reject;
		});
		finalPromise.catch(() => void 0);
		const cleanup = () => {
			signal?.removeEventListener?.("abort", onAbort);
			if (wsOff) {
				wsOff();
				wsOff = null;
			}
			if (wsId) {
				try {
					window.electronAPI.pluginWsClose(wsId);
				} catch {}
				wsId = "";
			}
			queued = [];
		};
		const fail = (error) => {
			cleanup();
			openReject?.(error);
			finalReject?.(error);
			openReject = null;
			openResolve = null;
			finalReject = null;
			finalResolve = null;
		};
		const onAbort = () => fail(abortedError());
		signal?.addEventListener?.("abort", onAbort);
		const sendPacket = (bytes) => {
			if (!wsId) throw new Error("语音连接尚未建立");
			window.electronAPI.pluginWsSend(wsId, bytesToBase64(bytes));
		};
		const handleEvent = (event) => {
			if (!event) return;
			if (!wsId) {
				queued.push(event);
				return;
			}
			if (event.id !== wsId) return;
			if (event.type === "open") {
				openResolve?.();
				openResolve = null;
				openReject = null;
				return;
			}
			if (event.type === "message") {
				try {
					const result = decodeResponse(base64ToBytes(event.dataBase64));
					if (result.errorCode !== void 0) throw new Error(`语音服务返回错误（${result.errorCode}），请检查账号与额度`);
					const parsed = parseSeedResult(result.payload);
					if (parsed.text) text = parsed.text;
					if (parsed.segments.length) segments = parsed.segments;
					if (result.last) {
						finished = true;
						finalResolve?.();
						finalResolve = null;
						finalReject = null;
					}
				} catch (error) {
					fail(error);
				}
				return;
			}
			if (event.type === "error") {
				fail(new Error(event.message || "语音连接失败"));
				return;
			}
			if (event.type === "close" && !finished) fail(/* @__PURE__ */ new Error("语音服务连接已断开"));
		};
		wsOff = window.electronAPI.onPluginWsEvent(handleEvent);
		try {
			const result = await window.electronAPI.pluginWsConnect({
				url: WS_URL,
				headers: sessionHeaders(apiKey, resourceId)
			});
			if (!result?.success) throw new Error(result?.error || "无法建立语音连接");
			wsId = result.id;
			const pending = queued;
			queued = [];
			for (const event of pending) handleEvent(event);
			await withTimeout(openPromise, OPEN_TIMEOUT_MS, "语音连接超时，请检查网络与账号");
			sendPacket(encodeRequest("config", sequence++, initialConfigBytes()));
			const total = pcm.length;
			let sentFrames = 0;
			for (let offset = 0; offset < total; offset += FRAME_SAMPLES) {
				if (signal?.aborted) throw abortedError();
				const frame = pcm.subarray(offset, Math.min(offset + FRAME_SAMPLES, total));
				const bytes = new Uint8Array(frame.buffer, frame.byteOffset, frame.byteLength);
				sendPacket(encodeRequest("audio", sequence++, bytes));
				sentFrames += 1;
				onSent?.(Math.min(1, (offset + frame.length) / total));
				if (sentFrames % SEND_YIELD_EVERY === 0) await new Promise((resolve) => setTimeout(resolve, 0));
			}
			sendPacket(encodeRequest("audio", sequence++, /* @__PURE__ */ new Uint8Array(), true));
			await withTimeout(finalPromise, FINAL_TIMEOUT_MS, "等待识别结果超时");
			return {
				text,
				segments
			};
		} catch (error) {
			fail(error);
			throw error;
		} finally {
			finished = true;
			cleanup();
		}
	}
	function toHostSegments(serviceSegments, baseSeconds) {
		const rows = [];
		for (const segment of serviceSegments || []) {
			if (!segment || typeof segment.text !== "string" || !segment.text.trim()) continue;
			const startMs = Number.isFinite(segment.startMs) ? segment.startMs : 0;
			const endMs = Number.isFinite(segment.endMs) ? segment.endMs : startMs;
			rows.push({
				start: baseSeconds + startMs / 1e3,
				end: baseSeconds + endMs / 1e3,
				text: segment.text
			});
		}
		return rows;
	}
	/**
	* 录音文件 → 文字（编辑器音频块的「转文字」入口）。
	* 文件在渲染进程 fetch + 解码，按 110 秒分段送流式识别，结果按时间戳合并。
	* @param {string} src app:// 音频地址
	* @param {{config?: {apiKey: string, resourceId: string}, signal?: AbortSignal,
	*   onProgress?: (info: {ratio: number, message?: string}) => void}} options
	* @returns {Promise<{text: string, segments: Array<{start: number, end: number, text: string}>}>}
	*/
	async function transcribeAudioFile(src, { config, signal, onProgress } = {}) {
		if (!config?.apiKey) throw new Error("请先在设置里填写豆包语音 API Key");
		if (signal?.aborted) throw abortedError();
		let data;
		try {
			const response = await fetch(src, signal ? { signal } : void 0);
			if (!response.ok) throw new Error(`读取音频失败（HTTP ${response.status}）`);
			data = await response.arrayBuffer();
		} catch (error) {
			if (error?.name === "AbortError") throw abortedError();
			throw new Error(error?.message || "读取音频失败");
		}
		if (signal?.aborted) throw abortedError();
		const AudioCtx = window.AudioContext || window.webkitAudioContext;
		let audio = null;
		const context = new AudioCtx();
		try {
			audio = await context.decodeAudioData(data);
		} catch {
			throw new Error("无法解码这段音频（仅支持系统可播放的格式）");
		} finally {
			context.close();
		}
		if (signal?.aborted) throw abortedError();
		const durationSec = audio.duration;
		if (!Number.isFinite(durationSec) || durationSec <= 0) throw new Error("音频时长为 0，无法转写");
		if (durationSec > MAX_SECONDS) throw new Error(`录音超过 ${Math.round(MAX_SECONDS / 60)} 分钟，请先裁剪后再转文字`);
		const pcm = audioBufferToPcm16k(audio);
		const totalSamples = pcm.length;
		const chunkSamples = CHUNK_SECONDS * SAMPLE_RATE;
		const segments = [];
		const texts = [];
		for (let offset = 0; offset < totalSamples; offset += chunkSamples) {
			if (signal?.aborted) throw abortedError();
			const end = Math.min(offset + chunkSamples, totalSamples);
			const baseSeconds = offset / SAMPLE_RATE;
			const part = await transcribePcm(pcm.subarray(offset, end), {
				apiKey: config.apiKey,
				resourceId: config.resourceId,
				signal,
				onSent: (fraction) => {
					const processed = offset + fraction * (end - offset);
					onProgress?.({
						ratio: processed / totalSamples,
						message: `正在转文字… ${Math.round(processed / totalSamples * 100)}%`
					});
				}
			});
			segments.push(...toHostSegments(part.segments, baseSeconds));
			if (part.text && part.text.trim()) texts.push(part.text.trim());
			onProgress?.({
				ratio: end / totalSamples,
				message: `正在转文字… ${Math.round(end / totalSamples * 100)}%`
			});
		}
		return {
			text: segments.length ? segments.map((segment) => segment.text).join("\n") : texts.join("\n"),
			segments
		};
	}
	// src/main.js
	var ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 48 48\" style=\"display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden\"><image width=\"48\" height=\"48\" href=\"data:image/png;base64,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\"/></svg>";
	var store = useDoubaoAsrStore();
	window.registerPluginModule({
		key: "doubao-asr",
		label: "豆包语音识别",
		icon: ICON,
		location: "background",
		component: {
			name: "DoubaoAsrStub",
			render: () => null
		},
		settingsComponent: DoubaoAsrSettings_default
	});
	if (window.registerPluginCommand) {
		window.registerPluginCommand({
			key: "start",
			label: "豆包语音：开始语音输入",
			keywords: "doubao asr yuyin shuru tingxie 语音 输入 听写 识别",
			group: "豆包语音识别",
			run: () => {
				store.start();
			}
		});
		window.registerPluginCommand({
			key: "stop",
			label: "豆包语音：结束语音输入并插入",
			keywords: "doubao asr yuyin shuru jieshu 语音 输入 结束 插入",
			group: "豆包语音识别",
			run: () => {
				store.stop();
			}
		});
	}
	if (window.registerAudioTranscriber) window.registerAudioTranscriber({
		id: "doubao-asr",
		label: "豆包语音识别",
		transcribe: ({ src, signal, onProgress }) => transcribeAudioFile(src, {
			config: store.state.config,
			signal,
			onProgress
		})
	});
	if (window.registerPluginCleanup) window.registerPluginCleanup(() => store.cleanup());
	console.log("[DoubaoASR] 后台插件已注册（Ctrl+K 命令：开始语音输入 / 结束并插入）");
})();
