/* 그림 처리: 배경 지우기(누끼), 시트에서 조각 찾기, 잘라 내기 */
window.Imaging = (function () {
  'use strict';

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function load(src) {
    return new Promise(function (res, rej) {
      var url = typeof src === 'string' ? src : URL.createObjectURL(src), im = new Image();
      im.onload = function () { if (typeof src !== 'string') URL.revokeObjectURL(url); res(im); };
      im.onerror = function () { rej(new Error('load')); };
      im.src = url;
    });
  }

  // 긴 쪽이 max를 넘으면 줄여서 캔버스로
  function toCanvas(im, max) {
    var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.min(1, max / Math.max(w, h));
    var c = canvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, 0, 0, c.width, c.height);
    return c;
  }

  // 가장자리에서 바탕색을 찾음. 이미 투명하면 alpha=true
  function detectBg(c) {
    var w = c.width, h = c.height, p = c.getContext('2d').getImageData(0, 0, w, h).data;
    var bins = {}, total = 0, clear = 0;
    function add(x, y) {
      var k = (y * w + x) * 4;
      total++;
      if (p[k + 3] < 128) { clear++; return; }
      var key = (p[k] >> 4) + ',' + (p[k + 1] >> 4) + ',' + (p[k + 2] >> 4), b = bins[key] || (bins[key] = {n: 0, r: 0, g: 0, b: 0});
      b.n++; b.r += p[k]; b.g += p[k + 1]; b.b += p[k + 2];
    }
    var x, y, step = Math.max(1, Math.round(Math.max(w, h) / 400));
    for (x = 0; x < w; x += step) { add(x, 0); add(x, h - 1); add(x, 2); add(x, h - 3); }
    for (y = 0; y < h; y += step) { add(0, y); add(w - 1, y); add(2, y); add(w - 3, y); }
    if (clear > total * 0.3) return {alpha: true, colors: []};
    var list = Object.keys(bins).map(function (k) { return bins[k]; }).sort(function (a, b) { return b.n - a.n; });
    var colors = [], solid = total - clear;
    for (var i = 0; i < list.length && colors.length < 2; i++) {
      var b = list[i];
      if (i > 0 && b.n < solid * 0.12) break;
      colors.push([Math.round(b.r / b.n), Math.round(b.g / b.n), Math.round(b.b / b.n)]);
    }
    return {alpha: false, colors: colors};
  }

  // 가장자리에서 이어진 바탕색을 투명하게. holes=true면 안쪽에 갇힌 바탕색도 지움
  function removeBg(src, o) {
    var w = src.width, h = src.height, out = canvas(w, h), g = out.getContext('2d');
    g.drawImage(src, 0, 0);
    var colors = o.colors || [];
    if (!colors.length) return out;
    var d = g.getImageData(0, 0, w, h), p = d.data, tol2 = o.tol * o.tol, n = w * h;
    function dist2(k) {
      var best = 1e9;
      for (var i = 0; i < colors.length; i++) {
        var c = colors[i], dr = p[k] - c[0], dg = p[k + 1] - c[1], db = p[k + 2] - c[2], v = dr * dr + dg * dg + db * db;
        if (v < best) best = v;
      }
      return best;
    }
    var gone = new Uint8Array(n), i, x, y;
    if (o.holes) {
      for (i = 0; i < n; i++) if (p[i * 4 + 3] < 20 || dist2(i * 4) <= tol2) gone[i] = 1;
    } else {
      var seen = new Uint8Array(n), stack = new Int32Array(n), sp = 0;
      var push = function (j) { if (!seen[j]) { seen[j] = 1; stack[sp++] = j; } };
      for (x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
      for (y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
      while (sp) {
        i = stack[--sp];
        if (p[i * 4 + 3] >= 20 && dist2(i * 4) > tol2) continue;
        gone[i] = 1;
        x = i % w; y = (i / w) | 0;
        if (x > 0) push(i - 1);
        if (x < w - 1) push(i + 1);
        if (y > 0) push(i - w);
        if (y < h - 1) push(i + w);
      }
    }
    // 가장자리 한 줄은 반투명하게 해서 바탕색 테두리를 줄임
    var soft = (o.tol * 2.2) * (o.tol * 2.2);
    for (i = 0; i < n; i++) {
      if (gone[i]) { p[i * 4 + 3] = 0; continue; }
      x = i % w; y = (i / w) | 0;
      if ((x > 0 && gone[i - 1]) || (x < w - 1 && gone[i + 1]) || (y > 0 && gone[i - w]) || (y < h - 1 && gone[i + w])) {
        var v = dist2(i * 4);
        if (v < soft) p[i * 4 + 3] = Math.round(p[i * 4 + 3] * Math.max(0.25, Math.sqrt(v / soft)));
      }
    }
    g.putImageData(d, 0, 0);
    return out;
  }

  // 상자 안에서 그림이 있는 범위만 남김. 비어 있으면 null
  function trimBox(p, w, box) {
    var x0 = box.x + box.w, y0 = box.y + box.h, x1 = -1, y1 = -1, x, y;
    for (y = box.y; y < box.y + box.h; y++) for (x = box.x; x < box.x + box.w; x++) {
      if (p[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return null;
    return {x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1};
  }

  function sortReading(boxes) {
    var rows = [];
    boxes.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (b) {
      var cy = b.y + b.h / 2, row = null;
      for (var i = 0; i < rows.length; i++) if (cy >= rows[i].y0 && cy <= rows[i].y1) { row = rows[i]; break; }
      if (!row) { row = {y0: b.y, y1: b.y + b.h, items: []}; rows.push(row); }
      row.items.push(b); row.y0 = Math.min(row.y0, b.y); row.y1 = Math.max(row.y1, b.y + b.h);
    });
    var out = [];
    rows.sort(function (a, b) { return a.y0 - b.y0; }).forEach(function (r) {
      r.items.sort(function (a, b) { return a.x - b.x; }).forEach(function (b) { out.push(b); });
    });
    return out;
  }

  function gap(a, b) {
    var dx = Math.max(0, Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w))), dy = Math.max(0, Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h)));
    return Math.sqrt(dx * dx + dy * dy);
  }

  // 떨어져 있는 덩어리를 찾아 조각 상자로 돌려줌
  function components(c) {
    var w = c.width, h = c.height, p = c.getContext('2d').getImageData(0, 0, w, h).data;
    var cell = Math.max(3, Math.round(Math.max(w, h) / 220)), gw = Math.ceil(w / cell), gh = Math.ceil(h / cell);
    var occ = new Uint16Array(gw * gh), x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 60) occ[((y / cell) | 0) * gw + ((x / cell) | 0)]++;
    var need = Math.max(2, cell * cell * 0.05), lab = new Int32Array(gw * gh), boxes = [], stack = [];
    for (var s = 0; s < gw * gh; s++) {
      if (lab[s] || occ[s] < need) continue;
      var id = boxes.length + 1, bx0 = gw, by0 = gh, bx1 = 0, by1 = 0, cnt = 0;
      lab[s] = id; stack.push(s);
      while (stack.length) {
        var q = stack.pop(), qx = q % gw, qy = (q / gw) | 0;
        cnt++;
        if (qx < bx0) bx0 = qx; if (qx > bx1) bx1 = qx; if (qy < by0) by0 = qy; if (qy > by1) by1 = qy;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var nx = qx + dx, ny = qy + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          var ni = ny * gw + nx;
          if (!lab[ni] && occ[ni] >= need) { lab[ni] = id; stack.push(ni); }
        }
      }
      boxes.push({x: bx0 * cell, y: by0 * cell, w: Math.min(w, (bx1 + 1) * cell) - bx0 * cell, h: Math.min(h, (by1 + 1) * cell) - by0 * cell, n: cnt});
    }
    if (!boxes.length) return [];
    var maxA = 0;
    boxes.forEach(function (b) { b.a = b.w * b.h; if (b.a > maxA) maxA = b.a; });
    var big = boxes.filter(function (b) { return b.a >= maxA * 0.08; }), small = boxes.filter(function (b) { return b.a < maxA * 0.08; });
    small.forEach(function (sb) {
      var best = null, bd = 1e9;
      big.forEach(function (b) { var d = gap(sb, b); if (d < bd) { bd = d; best = b; } });
      if (best && bd < Math.max(best.w, best.h) * 0.14) {
        var x1 = Math.max(best.x + best.w, sb.x + sb.w), y1 = Math.max(best.y + best.h, sb.y + sb.h);
        best.x = Math.min(best.x, sb.x); best.y = Math.min(best.y, sb.y); best.w = x1 - best.x; best.h = y1 - best.y;
      } else if (sb.a >= maxA * 0.02) big.push(sb);
    });
    var out = [];
    big.forEach(function (b) { var t = trimBox(p, w, b); if (t) out.push(t); });
    return sortReading(out);
  }

  // 가로 cols, 세로 rows 칸으로 똑같이 나눔
  function grid(c, cols, rows) {
    var w = c.width, h = c.height, p = c.getContext('2d').getImageData(0, 0, w, h).data, out = [];
    for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) {
      var x0 = Math.round(q * w / cols), y0 = Math.round(r * h / rows);
      var t = trimBox(p, w, {x: x0, y: y0, w: Math.round((q + 1) * w / cols) - x0, h: Math.round((r + 1) * h / rows) - y0});
      if (t && t.w * t.h > 60) out.push(t);
    }
    return out;
  }

  // 조각을 잘라 PNG 글자(data URL)로. 높이가 maxH를 넘으면 줄임
  function crop(c, box, maxH) {
    var k = Math.min(1, maxH / box.h), o = canvas(Math.max(1, Math.round(box.w * k)), Math.max(1, Math.round(box.h * k))), g = o.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(c, box.x, box.y, box.w, box.h, 0, 0, o.width, o.height);
    return o.toDataURL('image/png');
  }

  return {canvas: canvas, load: load, toCanvas: toCanvas, detectBg: detectBg, removeBg: removeBg, components: components, grid: grid, crop: crop};
})();
