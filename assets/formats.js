/* Pasafoto — lectores propios de formatos que el navegador no abre (ICO, ICNS, TGA, DDS, PCX).
   Se carga solo al elegir un archivo de estos tipos. Cada lector recibe un Uint8Array y devuelve
   { w, h, rgba } o { png: Uint8Array } (imagen PNG incrustada), más { sizes } en los iconos. */
(function () {
  "use strict";
  function view(u) { return new DataView(u.buffer, u.byteOffset, u.byteLength); }
  function check(w, h) { if (!(w > 0 && h > 0 && w <= 32768 && h <= 32768 && w * h <= 268435456)) throw new Error("size"); }
  function isPng(u) { return u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4E && u[3] === 0x47; }
  function opaqueIfEmpty(rgba) { // alfa a cero en toda la imagen = canal sin usar
    for (var i = 3; i < rgba.length; i += 4) if (rgba[i]) return;
    for (i = 3; i < rgba.length; i += 4) rgba[i] = 255;
  }

  /* ---------- ICO y CUR ---------- */
  function dib(u, dw, dh) {
    var v = view(u), hs = v.getUint32(0, true), w = v.getInt32(4, true), h = Math.abs(v.getInt32(8, true)) >> 1, bpp = v.getUint16(14, true);
    if (hs < 40 || v.getUint32(16, true) !== 0) throw new Error("ico");
    check(w, h);
    var n = bpp <= 8 ? (v.getUint32(32, true) || 1 << bpp) : 0, pal = hs, px = hs + n * 4;
    var row = ((w * bpp + 31) >> 5) * 4, mrow = ((w + 31) >> 5) * 4, mask = px + row * h, out = new Uint8ClampedArray(w * h * 4), any = false;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var s = px + (h - 1 - y) * row, o = (y * w + x) * 4, p, a = 255;
      if (bpp === 32) { p = s + x * 4; a = u[p + 3]; if (a) any = true; }
      else if (bpp === 24) p = s + x * 3;
      else if (bpp === 8 || bpp === 4 || bpp === 1) { var per = 8 / bpp; p = pal + ((u[s + Math.floor(x / per)] >> ((per - 1 - x % per) * bpp)) & ((1 << bpp) - 1)) * 4; }
      else throw new Error("ico");
      out[o] = u[p + 2]; out[o + 1] = u[p + 1]; out[o + 2] = u[p]; out[o + 3] = a;
    }
    if (!any) for (y = 0; y < h; y++) for (x = 0; x < w; x++) { // sin alfa: manda la máscara de 1 bit
      var m = mask + (h - 1 - y) * mrow + (x >> 3);
      out[(y * w + x) * 4 + 3] = m < u.length && (u[m] >> (7 - (x & 7))) & 1 ? 0 : 255;
    }
    return { w: w, h: h, rgba: out };
  }
  function ico(u) {
    var v = view(u), n = v.getUint16(4, true), list = [];
    for (var i = 0; i < n; i++) {
      var e = 6 + 16 * i, off = v.getUint32(e + 12, true), len = v.getUint32(e + 8, true);
      if (off + len > u.length) continue;
      list.push({ w: u[e] || 256, h: u[e + 1] || 256, bpp: v.getUint16(e + 6, true), data: u.subarray(off, off + len) });
    }
    if (!list.length) throw new Error("ico");
    list.sort(function (a, b) { return b.w * b.h - a.w * a.h || b.bpp - a.bpp; });
    var r = isPng(list[0].data) ? { png: list[0].data } : dib(list[0].data);
    r.sizes = list.map(function (x) { return x.w; }).filter(function (s, k, all) { return all.indexOf(s) === k; });
    return r;
  }

  /* ---------- ICNS ---------- */
  var ICNS_PX = { icp4: 16, icp5: 32, icp6: 64, ic04: 16, ic05: 32, ic07: 128, ic08: 256, ic09: 512, ic10: 1024, ic11: 32, ic12: 64, ic13: 256, ic14: 512,
    is32: 16, il32: 32, ih32: 48, it32: 128 };
  var ICNS_MASK = { is32: "s8mk", il32: "l8mk", ih32: "h8mk", it32: "t8mk" };
  function unrle(u, p, count) { // RLE de Apple: cada canal va seguido
    var out = new Uint8Array(count), o = 0;
    while (o < count && p < u.length) {
      var c = u[p++], k;
      if (c & 0x80) { k = c - 125; out.fill(u[p++], o, o + k); o += k; }
      else { k = c + 1; out.set(u.subarray(p, p + Math.min(k, count - o)), o); p += k; o += k; }
    }
    if (o < count) throw new Error("icns");
    return out;
  }
  function icns(u) {
    var v = view(u), p = 8, parts = {}, list = [];
    while (p + 8 <= u.length) {
      var tag = String.fromCharCode(u[p], u[p + 1], u[p + 2], u[p + 3]), len = v.getUint32(p + 4);
      if (len < 8 || p + len > u.length) break;
      parts[tag] = u.subarray(p + 8, p + len);
      if (ICNS_PX[tag]) list.push(tag);
      p += len;
    }
    list.sort(function (a, b) { return ICNS_PX[b] - ICNS_PX[a]; });
    var sizes = list.map(function (t) { return ICNS_PX[t]; }).filter(function (s, k, all) { return all.indexOf(s) === k; });
    for (var i = 0; i < list.length; i++) {
      var t = list[i], d = parts[t], s = ICNS_PX[t], n = s * s, r = null, k;
      if (isPng(d)) r = { png: d };
      else if (d[0] === 65 && d[1] === 82 && d[2] === 71 && d[3] === 66) { // «ARGB»
        var a = unrle(d, 4, n * 4); r = { w: s, h: s, rgba: new Uint8ClampedArray(n * 4) };
        for (k = 0; k < n; k++) { r.rgba[k * 4] = a[n + k]; r.rgba[k * 4 + 1] = a[2 * n + k]; r.rgba[k * 4 + 2] = a[3 * n + k]; r.rgba[k * 4 + 3] = a[k]; }
      } else if (ICNS_MASK[t]) {
        var c = unrle(d, t === "it32" ? 4 : 0, n * 3), m = parts[ICNS_MASK[t]]; r = { w: s, h: s, rgba: new Uint8ClampedArray(n * 4) };
        for (k = 0; k < n; k++) { r.rgba[k * 4] = c[k]; r.rgba[k * 4 + 1] = c[n + k]; r.rgba[k * 4 + 2] = c[2 * n + k]; r.rgba[k * 4 + 3] = m ? m[k] : 255; }
      } // lo demás es JPEG 2000 (Mac OS X 10.5 a 10.6): se prueba el tamaño siguiente
      if (r) { r.sizes = sizes; r.skipped = s < sizes[0]; return r; }
    }
    throw new Error("icns");
  }

  /* ---------- TGA ---------- */
  function tga(u) {
    var v = view(u), type = u[2], base = type & 7, w = v.getUint16(12, true), h = v.getUint16(14, true), bpp = u[16], desc = u[17];
    if ([1, 2, 3, 9, 10, 11].indexOf(type) < 0 || [8, 15, 16, 24, 32].indexOf(bpp) < 0) throw new Error("tga");
    check(w, h);
    var p = 18 + u[0], mapLen = v.getUint16(5, true), mapFirst = v.getUint16(3, true), mapBpp = u[7], map = p, B = (bpp + 7) >> 3;
    if (u[1]) p += mapLen * ((mapBpp + 7) >> 3); else if (base === 1) throw new Error("tga");
    var n = w * h, raw;
    if (type > 8) {
      raw = new Uint8Array(n * B);
      for (var o = 0; o < raw.length;) {
        if (p >= u.length) throw new Error("tga");
        var c = u[p++], k = Math.min((c & 127) + 1, (raw.length - o) / B);
        if (c & 128) { for (var i = 0; i < k; i++, o += B) for (var b = 0; b < B; b++) raw[o + b] = u[p + b]; p += B; }
        else { raw.set(u.subarray(p, p + k * B), o); p += k * B; o += k * B; }
      }
    } else { raw = u.subarray(p, p + n * B); if (raw.length < n * B) throw new Error("tga"); }
    var out = new Uint8ClampedArray(n * 4);
    function put(src, q, bits, o) {
      if (bits === 8) { out[o] = out[o + 1] = out[o + 2] = src[q]; out[o + 3] = 255; }
      else if (bits <= 16) { var s = src[q] | src[q + 1] << 8; out[o] = (s >> 10 & 31) * 255 / 31; out[o + 1] = (s >> 5 & 31) * 255 / 31; out[o + 2] = (s & 31) * 255 / 31; out[o + 3] = 255; }
      else { out[o] = src[q + 2]; out[o + 1] = src[q + 1]; out[o + 2] = src[q]; out[o + 3] = bits === 32 ? src[q + 3] : 255; }
    }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var s = (y * w + x) * B, d = ((desc & 32 ? y : h - 1 - y) * w + (desc & 16 ? w - 1 - x : x)) * 4;
      if (base === 1) put(u, map + ((B === 2 ? raw[s] | raw[s + 1] << 8 : raw[s]) - mapFirst) * ((mapBpp + 7) >> 3), mapBpp, d);
      else if (base === 3 && bpp === 16) { out[d] = out[d + 1] = out[d + 2] = raw[s]; out[d + 3] = raw[s + 1]; }
      else put(raw, s, bpp, d);
    }
    opaqueIfEmpty(out);
    return { w: w, h: h, rgba: out };
  }

  /* ---------- DDS: BC1 a BC5 y sin comprimir ---------- */
  function dds(u) {
    var v = view(u), h = v.getUint32(12, true), w = v.getUint32(16, true), pf = v.getUint32(80, true), off = 128;
    var cc = String.fromCharCode(u[84], u[85], u[86], u[87]), kind = "", bits = v.getUint32(88, true);
    var masks = [92, 96, 100, 104].map(function (o) { return v.getUint32(o, true); });
    check(w, h);
    if (pf & 4) {
      if (cc === "DX10") {
        var f = v.getUint32(128, true); off = 148;
        kind = f >= 70 && f <= 72 ? "BC1" : f >= 73 && f <= 75 ? "BC2" : f >= 76 && f <= 78 ? "BC3" : f === 79 || f === 80 ? "BC4" : f === 82 || f === 83 ? "BC5" : "";
        if (f >= 27 && f <= 29) { bits = 32; masks = [0xFF, 0xFF00, 0xFF0000, 0xFF000000]; kind = "RAW"; }
        if (f === 87 || f === 91) { bits = 32; masks = [0xFF0000, 0xFF00, 0xFF, 0xFF000000]; kind = "RAW"; }
        if (f >= 94 && f <= 99) throw Object.assign(new Error("dds"), { bc7: true });
      } else kind = { DXT1: "BC1", DXT2: "BC2", DXT3: "BC2", DXT4: "BC3", DXT5: "BC3", ATI1: "BC4", BC4U: "BC4", ATI2: "BC5", BC5U: "BC5" }[cc] || "";
    } else if (pf & 0x20040 || pf & 0x20000) kind = "RAW";
    if (!kind) throw new Error("dds");
    var out = new Uint8ClampedArray(w * h * 4), x, y, i;
    if (kind === "RAW") {
      if (!(pf & 1) && cc !== "DX10") masks[3] = 0;
      if (pf & 0x20000) masks[1] = masks[2] = masks[0];
      var B = bits >> 3, sh = masks.map(function (m) { var s = 0; if (!m) return 0; while (!((m >>> s) & 1)) s++; return s; });
      var mx = masks.map(function (m, k) { return m >>> sh[k]; });
      if ([1, 2, 3, 4].indexOf(B) < 0 || off + w * h * B > u.length) throw new Error("dds");
      for (i = 0; i < w * h; i++) {
        var q = off + i * B, val = 0;
        for (var b = 0; b < B; b++) val += u[q + b] * Math.pow(256, b);
        for (var c = 0; c < 4; c++) out[i * 4 + c] = mx[c] ? ((val & masks[c]) >>> sh[c]) * 255 / mx[c] : c === 3 ? 255 : 0;
      }
      return { w: w, h: h, rgba: out };
    }
    var size = kind === "BC1" || kind === "BC4" ? 8 : 16;
    if (off + Math.ceil(w / 4) * Math.ceil(h / 4) * size > u.length) throw new Error("dds");
    var px = new Uint8ClampedArray(64);
    function color(p, bc1) {
      var c0 = v.getUint16(p, true), c1 = v.getUint16(p + 2, true), idx = v.getUint32(p + 4, true);
      var e = [c0, c1].map(function (c) { return [(c >> 11) * 255 / 31, (c >> 5 & 63) * 255 / 63, (c & 31) * 255 / 31, 255]; });
      var mix = function (a, b) { return [0, 1, 2].map(function (k) { return (e[0][k] * a + e[1][k] * b) / (a + b); }).concat(255); };
      if (!bc1 || c0 > c1) e.push(mix(2, 1), mix(1, 2)); else e.push(mix(1, 1), [0, 0, 0, 0]);
      for (var i = 0; i < 16; i++) { var s = e[(idx >>> (i * 2)) & 3]; for (var k = 0; k < 4; k++) px[i * 4 + k] = s[k]; }
    }
    function ramp(p, ch) {
      var a = [u[p], u[p + 1]], k, bit = 0;
      if (a[0] > a[1]) for (k = 1; k < 7; k++) a.push((a[0] * (7 - k) + a[1] * k) / 7);
      else { for (k = 1; k < 5; k++) a.push((a[0] * (5 - k) + a[1] * k) / 5); a.push(0, 255); }
      for (var i = 0; i < 16; i++, bit += 3) {
        var at = p + 2 + (bit >> 3), w16 = u[at] | (bit >> 3 < 5 ? u[at + 1] << 8 : 0);
        px[i * 4 + ch] = a[w16 >> (bit & 7) & 7];
      }
    }
    for (y = 0; y < h; y += 4) for (x = 0; x < w; x += 4, off += size) {
      if (kind === "BC1") color(off, true);
      else if (kind === "BC2") { color(off + 8); for (i = 0; i < 16; i++) px[i * 4 + 3] = (u[off + (i >> 1)] >> ((i & 1) * 4) & 15) * 17; }
      else if (kind === "BC3") { color(off + 8); ramp(off, 3); }
      else if (kind === "BC4") { ramp(off, 0); for (i = 0; i < 16; i++) { px[i * 4 + 1] = px[i * 4 + 2] = px[i * 4]; px[i * 4 + 3] = 255; } }
      else { // BC5: mapa de normales, se reconstruye el azul
        ramp(off, 0); ramp(off + 8, 1);
        for (i = 0; i < 16; i++) { var nx = px[i * 4] / 127.5 - 1, ny = px[i * 4 + 1] / 127.5 - 1; px[i * 4 + 2] = (Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) + 1) * 127.5; px[i * 4 + 3] = 255; }
      }
      for (i = 0; i < 16; i++) {
        var X = x + (i & 3), Y = y + (i >> 2);
        if (X < w && Y < h) for (var z = 0; z < 4; z++) out[(Y * w + X) * 4 + z] = px[i * 4 + z];
      }
    }
    return { w: w, h: h, rgba: out };
  }

  /* ---------- PCX ---------- */
  function pcx(u) {
    var v = view(u), bpp = u[3], planes = u[65], bpl = v.getUint16(66, true);
    var w = v.getUint16(8, true) - v.getUint16(4, true) + 1, h = v.getUint16(10, true) - v.getUint16(6, true) + 1;
    if (u[0] !== 10) throw new Error("pcx");
    check(w, h);
    var size = bpl * planes * h, raw = new Uint8Array(size), p = 128, o = 0;
    if (u[2] === 1) while (o < size && p < u.length) {
      var c = u[p++];
      if (c >= 192) { raw.fill(u[p++], o, o + c - 192); o += c - 192; } else raw[o++] = c;
    } else raw.set(u.subarray(p, p + size));
    var pal = null, base = 16;
    if (bpp === 8 && planes === 1 && u[u.length - 769] === 12) { pal = u; base = u.length - 768; } else if (bpp < 8) pal = u;
    var bw = bpp === 1 && planes === 1, out = new Uint8ClampedArray(w * h * 4);
    if (!(bpp === 8 && (planes === 1 || planes === 3 || planes === 4)) && !(bpp < 8 && bpp * planes <= 4)) throw new Error("pcx");
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var row = y * bpl * planes, d = (y * w + x) * 4, i;
      out[d + 3] = 255;
      if (bpp === 8 && planes > 1) { out[d] = raw[row + x]; out[d + 1] = raw[row + bpl + x]; out[d + 2] = raw[row + 2 * bpl + x]; continue; }
      if (bpp === 8) i = raw[row + x];
      else { i = 0; var per = 8 / bpp; for (var k = 0; k < planes; k++) i |= ((raw[row + k * bpl + Math.floor(x / per)] >> ((per - 1 - x % per) * bpp)) & ((1 << bpp) - 1)) << (k * bpp); }
      if (bw) out[d] = out[d + 1] = out[d + 2] = i ? 255 : 0;
      else if (pal) { out[d] = pal[base + i * 3]; out[d + 1] = pal[base + i * 3 + 1]; out[d + 2] = pal[base + i * 3 + 2]; }
      else out[d] = out[d + 1] = out[d + 2] = i;
    }
    return { w: w, h: h, rgba: out };
  }

  /* ---------- crear DDS: DXT1 (opaco), DXT5 (con transparencia) o sin comprimir, con mipmaps ---------- */
  function half(l) { // nivel siguiente: media de cada bloque de 2×2, ponderada por la opacidad
    var w = Math.max(1, l.w >> 1), h = Math.max(1, l.h >> 1), out = new Uint8ClampedArray(w * h * 4);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var s = [0, 0, 0, 0], plain = [0, 0, 0], o = (y * w + x) * 4, c;
      for (var k = 0; k < 4; k++) {
        var p = (Math.min(l.h - 1, y * 2 + (k >> 1)) * l.w + Math.min(l.w - 1, x * 2 + (k & 1))) * 4, a = l.rgba[p + 3];
        for (c = 0; c < 3; c++) { s[c] += l.rgba[p + c] * a; plain[c] += l.rgba[p + c]; }
        s[3] += a;
      }
      for (c = 0; c < 3; c++) out[o + c] = s[3] ? s[c] / s[3] : plain[c] / 4;
      out[o + 3] = s[3] / 4;
    }
    return { w: w, h: h, rgba: out };
  }
  function pack565(c) { return Math.round(c[0] * 31 / 255) << 11 | Math.round(c[1] * 63 / 255) << 5 | Math.round(c[2] * 31 / 255); }
  function colorBlock(b, v, p) { // extremos sobre el eje principal del bloque
    var i, c, m = [0, 0, 0], ax = [0, 0, 0], cov = [0, 0, 0, 0, 0, 0], n = 0;
    for (i = 0; i < 16; i++) if (b[i * 4 + 3] > 0) { n++; for (c = 0; c < 3; c++) m[c] += b[i * 4 + c]; }
    if (!n) { v.setUint32(p, 0, true); v.setUint32(p + 4, 0, true); return; }
    for (c = 0; c < 3; c++) m[c] /= n;
    for (i = 0; i < 16; i++) if (b[i * 4 + 3] > 0) {
      var r = b[i * 4] - m[0], g = b[i * 4 + 1] - m[1], z = b[i * 4 + 2] - m[2];
      cov[0] += r * r; cov[1] += r * g; cov[2] += r * z; cov[3] += g * g; cov[4] += g * z; cov[5] += z * z;
    }
    ax = [1, 1, 1];
    for (i = 0; i < 6; i++) {
      var t = [cov[0] * ax[0] + cov[1] * ax[1] + cov[2] * ax[2], cov[1] * ax[0] + cov[3] * ax[1] + cov[4] * ax[2], cov[2] * ax[0] + cov[4] * ax[1] + cov[5] * ax[2]];
      var len = Math.max(Math.abs(t[0]), Math.abs(t[1]), Math.abs(t[2]));
      if (!len) break;
      ax = [t[0] / len, t[1] / len, t[2] / len];
    }
    var L2 = ax[0] * ax[0] + ax[1] * ax[1] + ax[2] * ax[2], lo = 1e9, hi = -1e9;
    for (i = 0; i < 16; i++) if (b[i * 4 + 3] > 0) {
      var d = ((b[i * 4] - m[0]) * ax[0] + (b[i * 4 + 1] - m[1]) * ax[1] + (b[i * 4 + 2] - m[2]) * ax[2]) / L2;
      lo = Math.min(lo, d); hi = Math.max(hi, d);
    }
    var clamp = function (x) { return Math.max(0, Math.min(255, x)); };
    var c0 = pack565(m.map(function (x, k) { return clamp(x + ax[k] * hi); })), c1 = pack565(m.map(function (x, k) { return clamp(x + ax[k] * lo); }));
    if (c0 < c1) { var sw = c0; c0 = c1; c1 = sw; }
    var un = function (q) { return [(q >> 11) * 255 / 31, (q >> 5 & 63) * 255 / 63, (q & 31) * 255 / 31]; }, e0 = un(c0), e1 = un(c1), idx = 0;
    var pal = [e0, e1, e0.map(function (x, k) { return (2 * x + e1[k]) / 3; }), e0.map(function (x, k) { return (x + 2 * e1[k]) / 3; })];
    if (c0 !== c1) for (i = 15; i >= 0; i--) {
      var best = 0, bd = 1e9;
      for (var j = 0; j < 4; j++) { var dr = b[i * 4] - pal[j][0], dg = b[i * 4 + 1] - pal[j][1], db = b[i * 4 + 2] - pal[j][2], q = dr * dr + dg * dg + db * db; if (q < bd) { bd = q; best = j; } }
      idx = idx * 4 + best;
    }
    v.setUint16(p, c0, true); v.setUint16(p + 2, c1, true); v.setUint32(p + 4, idx, true);
  }
  function alphaBlock(b, u, p) {
    var hi = 0, lo = 255, i;
    for (i = 0; i < 16; i++) { hi = Math.max(hi, b[i * 4 + 3]); lo = Math.min(lo, b[i * 4 + 3]); }
    u[p] = hi; u[p + 1] = lo;
    if (hi === lo) return;
    for (i = 0; i < 16; i++) {
      var k = Math.round((hi - b[i * 4 + 3]) * 7 / (hi - lo)), code = k === 0 ? 0 : k === 7 ? 1 : k + 1, bit = i * 3, at = p + 2 + (bit >> 3), w16 = code << (bit & 7);
      u[at] |= w16 & 255; if (w16 > 255) u[at + 1] |= w16 >> 8;
    }
  }
  function makeDds(img, mode) {
    var alpha = false, i;
    for (i = 3; i < img.rgba.length; i += 4) if (img.rgba[i] < 255) { alpha = true; break; }
    var raw = mode === "raw", bs = alpha ? 16 : 8, levels = [img], total = 128;
    while (levels[levels.length - 1].w > 1 || levels[levels.length - 1].h > 1) levels.push(half(levels[levels.length - 1]));
    var sizeOf = function (l) { return raw ? l.w * l.h * 4 : Math.ceil(l.w / 4) * Math.ceil(l.h / 4) * bs; };
    levels.forEach(function (l) { total += sizeOf(l); });
    var u = new Uint8Array(total), v = view(u), p = 128;
    var set = function (o, x) { v.setUint32(o, x, true); };
    set(0, 0x20534444); set(4, 124); set(8, raw ? 0x2100F : 0xA1007); set(12, img.h); set(16, img.w); set(20, raw ? img.w * 4 : sizeOf(img)); set(28, levels.length);
    set(76, 32); set(108, 0x401008);
    if (raw) { set(80, 0x41); set(88, 32); set(92, 0xFF0000); set(96, 0xFF00); set(100, 0xFF); set(104, 0xFF000000); }
    else { set(80, 4); set(84, alpha ? 0x35545844 : 0x31545844); }
    var b = new Uint8Array(64);
    levels.forEach(function (l) {
      if (raw) { for (i = 0; i < l.rgba.length; i += 4, p += 4) { u[p] = l.rgba[i + 2]; u[p + 1] = l.rgba[i + 1]; u[p + 2] = l.rgba[i]; u[p + 3] = l.rgba[i + 3]; } return; }
      for (var y = 0; y < l.h; y += 4) for (var x = 0; x < l.w; x += 4) {
        for (var k = 0; k < 16; k++) { var q = (Math.min(l.h - 1, y + (k >> 2)) * l.w + Math.min(l.w - 1, x + (k & 3))) * 4; for (var c = 0; c < 4; c++) b[k * 4 + c] = l.rgba[q + c]; }
        if (alpha) { alphaBlock(b, u, p); p += 8; }
        colorBlock(b, v, p); p += 8;
      }
    });
    return { bytes: u, kind: raw ? "BGRA" : alpha ? "DXT5" : "DXT1", levels: levels.length };
  }

  window.PFFormats = { ico: ico, icns: icns, tga: tga, dds: dds, pcx: pcx, makeDds: makeDds };
})();
