/* 시트 가져오기 창: 바탕 지우기 → 손으로 다듬기 → 조각 나누기 → 쓸 곳 정하기 */
(function () {
  'use strict';
  var A = window.App, el = A.el;
  var ZOOMS = [1, 1.5, 2, 3, 4, 6];

  function seg(items, value, onpick, cls) {
    var box = el('div', {class: 'seg ' + (cls || 'wide')});
    box.pick = function (v) { Array.prototype.forEach.call(box.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); };
    items.forEach(function (it) {
      box.append(el('button', {type: 'button', 'data-v': it[0], 'aria-pressed': String(it[0] === value), title: it[3] || null, onclick: function () { box.pick(it[0]); onpick(it[0]); }},
        it[2] ? A.icon(it[2]) : null, it[1]));
    });
    return box;
  }

  /* cfg: {title, slots:[[key,label]], minH, maxH, frames, done(result)}  result[key] = {src, sh, sid}
     file에 그림 주소를 주고 cfg.edit를 켜면 이미 넣은 그림 한 장을 다듬는 창이 됨 (크기와 자리는 그대로) */
  A.importSheet = function (file, cfg) {
    if (typeof file !== 'string' && !A.isImage(file)) return A.toast('그림 파일만 넣을 수 있습니다.');
    Imaging.load(file).then(function (im) {
      var src = Imaging.toCanvas(im, 2000), W = src.width, H = src.height, det = Imaging.detectBg(src), one = cfg.slots.length === 1;
      var srcPx = src.getContext('2d').getImageData(0, 0, W, H).data;
      var st = {cut: !det.alpha, colors: det.colors, tol: 38, holes: false, split: 'auto', cols: cfg.frames ? 4 : cfg.slots.length, rows: 1, pick: false,
        out: src, boxes: [], map: [], tool: 'none', brush: 22, zoom: 0, fitW: 0,
        manual: new Uint8Array(W * H), undo: [], edits: 0};   // manual: 1 = 지움, 2 = 되살림

      var wrap = el('div', {class: 'sl-canvas checker'}), boxesEl = el('div', {class: 'sl-boxes'}), ring = el('div', {class: 'sl-ring'});
      var colorsEl = el('div', {class: 'sl-colors'}), piecesEl = el('div', {class: 'pieces'}), checksEl = el('ul', {class: 'checks'});
      var view = el('div', {class: 'sl-view'}, wrap);

      /* ---------- 다듬기 도구 ---------- */
      var toolSeg = seg([['none', '보기', 'eye', '조각 상자 보기'], ['wand', '틈 지우기', 'wand', '누른 곳과 이어진 같은 색을 지움'],
        ['erase', '지우개', 'eraser', '문질러서 지움'], ['restore', '되살리기', 'brush', '문질러서 지워진 그림을 되살림']], 'none', setTool, 'tools');
      var brushIn = el('input', {type: 'range', min: 3, max: 120, step: 1, 'aria-label': '붓 굵기'}), dot = el('i', {class: 'sl-dot'});
      brushIn.value = st.brush;
      function showBrush() { var d = Math.max(4, Math.min(26, st.brush / 3.2)); dot.style.width = dot.style.height = d + 'px'; }
      brushIn.addEventListener('input', function () { st.brush = +brushIn.value; showBrush(); });
      showBrush();
      var brushBox = el('label', {class: 'sl-brush'}, el('span', {class: 'sl-dotbox'}, dot), brushIn);
      var undoBtn = A.btn('icon', 'undo', '', undoEdit, '되돌리기');
      var zoomOut = el('output', {class: 'sl-zoom', text: '100%'});
      var tools = el('div', {class: 'sl-tools'}, toolSeg, brushBox, el('span', {class: 'grow'}), undoBtn, el('span', {class: 'sep'}),
        A.btn('icon', 'minus', '', function () { setZoom(st.zoom - 1); }, '축소'), zoomOut, A.btn('icon', 'plus', '', function () { setZoom(st.zoom + 1); }, '확대'));
      function setTool(t) {
        st.tool = t; st.pick = false; toolSeg.pick(t);
        wrap.dataset.tool = t; wrap.classList.remove('pick');
        brushBox.style.visibility = t === 'erase' || t === 'restore' ? 'visible' : 'hidden';
        ring.style.display = 'none';
      }
      function pushUndo() { st.undo.push(st.manual.slice()); if (st.undo.length > 20) st.undo.shift(); }
      function undoEdit() {
        if (!st.undo.length) return;
        st.manual = st.undo.pop(); st.edits = 0;
        for (var i = 0; i < st.manual.length; i++) if (st.manual[i]) { st.edits = 1; break; }
        run(true);
      }
      function setZoom(z) {
        z = Math.max(0, Math.min(ZOOMS.length - 1, z));
        var c = wrap.querySelector('canvas');
        if (!st.fitW && c) st.fitW = c.getBoundingClientRect().width / ZOOMS[st.zoom];
        st.zoom = z; zoomOut.textContent = Math.round(ZOOMS[z] * 100) + '%';
        sizeCanvas();
      }
      function sizeCanvas() {
        var c = wrap.querySelector('canvas');
        if (!c) return;
        wrap.classList.toggle('zoomed', st.zoom > 0 && !!st.fitW);
        if (st.zoom === 0 || !st.fitW) { c.style.width = c.style.maxWidth = c.style.maxHeight = ''; return; }
        c.style.maxWidth = c.style.maxHeight = 'none'; c.style.width = Math.round(st.fitW * ZOOMS[st.zoom]) + 'px';
      }
      view.addEventListener('wheel', function (e) {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault(); setZoom(st.zoom + (e.deltaY < 0 ? 1 : -1));
      }, {passive: false});

      function at(e) {
        var r = wrap.querySelector('canvas').getBoundingClientRect();
        return {x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H, k: r.width / W};
      }
      // 누른 곳에서 이어진 비슷한 색을 지움
      function wand(px, py) {
        var x = Math.max(0, Math.min(W - 1, px | 0)), y = Math.max(0, Math.min(H - 1, py | 0));
        var g = st.out.getContext('2d'), d = g.getImageData(0, 0, W, H), p = d.data, s = (y * W + x) * 4;
        if (p[s + 3] < 20) return false;
        var r0 = p[s], g0 = p[s + 1], b0 = p[s + 2], tol2 = st.tol * st.tol, seen = new Uint8Array(W * H), stack = new Int32Array(W * H), sp = 0, n = 0, i;
        seen[y * W + x] = 1; stack[sp++] = y * W + x;
        while (sp) {
          i = stack[--sp];
          var k = i * 4, dr = p[k] - r0, dg = p[k + 1] - g0, db = p[k + 2] - b0;
          if (p[k + 3] < 20 || dr * dr + dg * dg + db * db > tol2) continue;
          p[k + 3] = 0; st.manual[i] = 1; n++;
          var qx = i % W, qy = (i / W) | 0;
          if (qx > 0 && !seen[i - 1]) { seen[i - 1] = 1; stack[sp++] = i - 1; }
          if (qx < W - 1 && !seen[i + 1]) { seen[i + 1] = 1; stack[sp++] = i + 1; }
          if (qy > 0 && !seen[i - W]) { seen[i - W] = 1; stack[sp++] = i - W; }
          if (qy < H - 1 && !seen[i + W]) { seen[i + W] = 1; stack[sp++] = i + W; }
        }
        g.putImageData(d, 0, 0);
        return n > 0;
      }
      // 붓 한 번: 화면에 바로 보이게 그리고, 손으로 고친 자리도 적어 둠
      function dab(cx, cy) {
        var r = st.brush, g = st.out.getContext('2d'), mode = st.tool === 'erase' ? 1 : 2;
        g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 6.2832);
        if (mode === 1) { g.globalCompositeOperation = 'destination-out'; g.fill(); }
        else { g.clip(); g.clearRect(cx - r - 1, cy - r - 1, r * 2 + 2, r * 2 + 2); g.drawImage(src, 0, 0); }
        g.restore();
        var x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(H - 1, Math.ceil(cy + r)), r2 = r * r;
        for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2) st.manual[y * W + x] = mode;
      }
      function stroke(a, b) {
        var dx = b.x - a.x, dy = b.y - a.y, n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / Math.max(1, st.brush * 0.4)));
        for (var i = 1; i <= n; i++) dab(a.x + dx * i / n, a.y + dy * i / n);
      }
      var drawing = null;
      wrap.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        var p = at(e);
        if (st.pick) {
          var k = (Math.max(0, Math.min(H - 1, p.y | 0)) * W + Math.max(0, Math.min(W - 1, p.x | 0))) * 4;
          st.colors = [[srcPx[k], srcPx[k + 1], srcPx[k + 2]]]; st.cut = true; cutSeg.pick('on'); cutBox.style.display = '';
          st.pick = false; wrap.classList.remove('pick'); run();
          return;
        }
        if (st.tool === 'wand') {
          pushUndo();
          if (wand(p.x, p.y)) { st.edits = 1; findBoxes(true); } else st.undo.pop();
          undoBtn.disabled = !st.undo.length;
        } else if (st.tool === 'erase' || st.tool === 'restore') {
          e.preventDefault(); wrap.setPointerCapture(e.pointerId);
          pushUndo(); st.edits = 1; drawing = p; dab(p.x, p.y);
        }
      });
      wrap.addEventListener('pointermove', function (e) {
        if (st.tool !== 'erase' && st.tool !== 'restore') return;
        var p = at(e), d = st.brush * 2 * p.k, wr = wrap.getBoundingClientRect();
        ring.style.display = 'block'; ring.style.width = ring.style.height = d + 'px';
        ring.style.left = (e.clientX - wr.left - d / 2) + 'px'; ring.style.top = (e.clientY - wr.top - d / 2) + 'px';
        if (drawing) { stroke(drawing, p); drawing = p; }
      });
      function endStroke() { if (drawing) { drawing = null; findBoxes(true); undoBtn.disabled = !st.undo.length; } }
      wrap.addEventListener('pointerup', endStroke);
      wrap.addEventListener('pointercancel', endStroke);
      wrap.addEventListener('pointerleave', function () { ring.style.display = 'none'; });

      /* ---------- 옆 칸 ---------- */
      var pickBtn = el('button', {class: 'btn sm', type: 'button', text: '바탕색 찍기', onclick: function () {
        setTool('none'); st.pick = true; wrap.classList.add('pick');
        A.toast('지울 바탕색을 그림에서 누르세요.');
      }});
      var gridBox = el('div', {class: 'row2', style: 'margin-top:10px;display:none'});
      function numIn(key, label) {
        var i = el('input', {class: 'in', type: 'number', min: 1, max: 12});
        i.value = st[key];
        i.addEventListener('input', function () { st[key] = Math.max(1, Math.min(12, +i.value || 1)); run(); });
        return el('label', {class: 'f'}, el('span', {class: 'f-l', text: label}), i);
      }
      gridBox.append(numIn('cols', '가로 칸'), numIn('rows', '세로 칸'));
      var tolIn = el('input', {type: 'range', min: 5, max: 120, step: 1}), tolOut = el('output', {text: '38'}), runT;
      tolIn.value = 38;
      tolIn.addEventListener('input', function () { st.tol = +tolIn.value; tolOut.textContent = tolIn.value; clearTimeout(runT); runT = setTimeout(function () { run(true); }, 90); });
      var holes = el('input', {type: 'checkbox'});
      holes.addEventListener('change', function () { st.holes = holes.checked; run(true); });
      var cutBox = el('div', null, colorsEl, el('label', {class: 'chk'}, holes, '안쪽 틈도 한꺼번에 지우기'));
      cutBox.style.display = st.cut ? '' : 'none';
      var cutSeg = seg([['on', '지우기'], ['off', '그대로 쓰기']], st.cut ? 'on' : 'off', function (v) { st.cut = v === 'on'; cutBox.style.display = st.cut ? '' : 'none'; run(true); });
      function grp(title) {
        var g = el('section', {class: 'group'}, el('h3', {text: title}));
        for (var i = 1; i < arguments.length; i++) if (arguments[i]) g.append(arguments[i]);
        return g;
      }
      var side = el('div', {class: 'sl-side'},
        cfg.edit ? null : grp('검사', checksEl),
        grp('바탕', cutSeg, el('div', {style: 'height:10px'}),
          el('label', {class: 'f'}, el('span', {class: 'f-l', text: '지우는 세기'}), el('div', {class: 'rng'}, tolIn, tolOut)), cutBox),
        one ? null : grp('나누기', seg([['auto', '자동'], ['grid', '칸으로']], 'auto', function (v) { st.split = v; gridBox.style.display = v === 'grid' ? 'grid' : 'none'; run(); }), gridBox),
        cfg.edit ? null : grp('조각', piecesEl));
      var applyBtn = el('button', {class: 'btn primary lg', type: 'button', onclick: applyIt}, A.icon('check'), cfg.edit ? '저장' : '게임에 넣기');
      var back = el('div', {class: 'modal-back'},
        el('div', {class: 'modal', role: 'dialog', 'aria-modal': 'true'},
          el('div', {class: 'modal-head'}, el('h2', {text: cfg.title}), A.btn('ghost icon', 'x', '', close, '닫기')),
          el('div', {class: 'modal-body'}, el('div', {class: 'sl-col'}, tools, view), side),
          el('div', {class: 'modal-foot'}, cfg.replace ? A.btn('lg', 'upload', '다른 그림', function () { close(); cfg.replace(); }) : null, el('span', {class: 'grow'}),
            el('button', {class: 'btn lg', type: 'button', text: '취소', onclick: close}), applyBtn)));
      function close() { back.remove(); document.removeEventListener('keydown', keys, true); }
      function keys(e) {
        if (e.key === 'Escape') { if (st.tool !== 'none' || st.pick) setTool('none'); else close(); }
        else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopPropagation(); undoEdit(); }
      }
      document.addEventListener('keydown', keys, true);

      function label(key) { for (var i = 0; i < cfg.slots.length; i++) if (cfg.slots[i][0] === key) return cfg.slots[i][1]; return ''; }
      function checks() {
        var used = st.map.filter(Boolean).length, minH = 1e9, need = cfg.minH || 200;
        st.map.forEach(function (k, i) { if (k) minH = Math.min(minH, st.boxes[i].h); });
        var rows = [];
        rows.push(one ? [st.boxes.length > 0, st.boxes.length ? '조각 찾음' : '조각 없음', st.boxes.length ? '' : '지우는 세기를 바꾸거나 바탕색을 찍습니다.']
          : cfg.frames ? [used >= 3, '그림 ' + used + '장', used >= 3 ? '' : '3장 이상 필요']
          : [used >= cfg.slots.length, '조각 ' + st.boxes.length + ' / ' + cfg.slots.length, used >= cfg.slots.length ? '' : '붙은 조각은 지우개로 끊거나 ‘칸으로’ 나눕니다.']);
        if (used && !cfg.edit) rows.push([minH >= need, '높이 ' + minH + 'px', minH >= need ? '' : need + 'px보다 작으면 흐립니다.']);
        rows.push([!st.cut || st.colors.length > 0, !st.cut ? '바탕 그대로' : st.colors.length ? '바탕 지움' : '바탕색 못 찾음', !st.cut || st.colors.length ? '' : '‘바탕색 찍기’를 누릅니다.']);
        checksEl.textContent = '';
        rows.forEach(function (r) { checksEl.append(el('li', null, el('i', {class: r[0] ? 'ok' : 'warn'}, A.icon(r[0] ? 'check' : 'alert')), el('div', null, r[1], r[2] ? el('span', {text: r[2]}) : null))); });
        applyBtn.disabled = !used;
      }
      function paint() {
        boxesEl.textContent = '';
        st.boxes.forEach(function (b, i) {
          var k = st.map[i];
          boxesEl.append(el('div', {class: 'sl-box' + (k ? '' : ' off'),
            style: 'left:' + (b.x / W * 100) + '%;top:' + (b.y / H * 100) + '%;width:' + (b.w / W * 100) + '%;height:' + (b.h / H * 100) + '%'},
            el('b', {text: k ? label(k) : '안 씀'})));
        });
        checks();
      }
      function list() {
        piecesEl.textContent = '';
        st.boxes.forEach(function (b, i) {
          var k = Math.min(1, 96 / Math.max(b.w, b.h)), c = Imaging.canvas(Math.max(1, b.w * k | 0), Math.max(1, b.h * k | 0));
          c.getContext('2d').drawImage(st.out, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height);
          var s = el('select', {class: 'in'}, el('option', {value: '', text: '안 씀'}), cfg.slots.map(function (sl) { return el('option', {value: sl[0], text: sl[1]}); }));
          s.value = st.map[i] || '';
          s.addEventListener('change', function () {
            if (s.value) st.map = st.map.map(function (m, j) { return j !== i && m === s.value ? '' : m; });
            st.map[i] = s.value; list(); paint();
          });
          piecesEl.append(el('div', {class: 'piece'}, el('div', {class: 'pthumb checker'}, c), s));
        });
        if (!st.boxes.length) piecesEl.append(el('div', {class: 'note', text: '조각이 없습니다.'}));
      }
      // 조각을 다시 찾음. keep이면 조각 수가 같을 때 쓸 곳을 그대로 둠
      function findBoxes(keep) {
        var old = st.map;
        st.boxes = cfg.edit ? [{x: 0, y: 0, w: W, h: H}] : st.split === 'grid' ? Imaging.grid(st.out, st.cols, st.rows) : Imaging.components(st.out);
        if (keep && old.length === st.boxes.length && old.length) st.map = old;
        else {
          st.map = st.boxes.map(function () { return ''; });
          if (one) {
            var bi = -1, ba = 0;
            st.boxes.forEach(function (b, i) { if (b.w * b.h > ba) { ba = b.w * b.h; bi = i; } });
            if (bi >= 0) st.map[bi] = cfg.slots[0][0];
          } else cfg.slots.forEach(function (sl, i) { if (i < st.boxes.length) st.map[i] = sl[0]; });
        }
        list(); paint();
      }
      function run(keep) {
        var out = st.cut ? Imaging.removeBg(src, {colors: st.colors, tol: st.tol, holes: st.holes}) : Imaging.toCanvas(src, 1e9);
        if (st.edits) {
          var g = out.getContext('2d'), d = g.getImageData(0, 0, W, H), p = d.data, m = st.manual;
          for (var i = 0, n = W * H; i < n; i++) {
            if (m[i] === 1) p[i * 4 + 3] = 0;
            else if (m[i] === 2) { p[i * 4] = srcPx[i * 4]; p[i * 4 + 1] = srcPx[i * 4 + 1]; p[i * 4 + 2] = srcPx[i * 4 + 2]; p[i * 4 + 3] = srcPx[i * 4 + 3]; }
          }
          g.putImageData(d, 0, 0);
        }
        st.out = out;
        wrap.textContent = ''; wrap.append(st.out, boxesEl, ring);
        sizeCanvas();
        colorsEl.textContent = '';
        st.colors.forEach(function (c) { colorsEl.append(el('i', {style: 'background:rgb(' + c.join(',') + ')'})); });
        colorsEl.append(el('span', {style: 'flex:1'}), pickBtn);
        findBoxes(keep);
        undoBtn.disabled = !st.undo.length;
      }
      function applyIt() {
        var res = {}, sid = Date.now(), n = 0, boxes = st.boxes;
        if (cfg.frames) {
          // 모든 그림을 같은 높이 범위로 잘라 위아래 움직임을 그대로 둠
          var y0 = 1e9, y1 = 0;
          st.map.forEach(function (k, i) { if (k) { y0 = Math.min(y0, boxes[i].y); y1 = Math.max(y1, boxes[i].y + boxes[i].h); } });
          boxes = boxes.map(function (b) { return {x: b.x, y: y0, w: b.w, h: y1 - y0}; });
        }
        st.map.forEach(function (k, i) { if (k) { res[k] = {src: Imaging.crop(st.out, boxes[i], cfg.maxH || 340), sh: boxes[i].h, sid: sid}; n++; } });
        if (!n) return;
        close(); cfg.done(res);
      }
      document.body.append(back);
      if (cfg.edit) back.classList.add('is-edit');
      setTool(cfg.edit ? 'wand' : 'none');
      run();
      if (cfg.edit) {
        // 작은 그림은 처음부터 크게 보여 줌
        var c0 = wrap.querySelector('canvas'), h0 = c0.getBoundingClientRect().height, room = view.clientHeight - 44, z0 = 0;
        while (z0 < ZOOMS.length - 1 && h0 * ZOOMS[z0 + 1] <= room) z0++;
        if (z0) setZoom(z0);
      }
    }, function () { A.toast('이 그림은 열 수 없습니다.'); });
  };
})();
