/* 시트 가져오기 창: 바탕 지우기 → 조각 나누기 → 쓸 곳 정하기 */
(function () {
  'use strict';
  var A = window.App, el = A.el;

  function seg(items, value, onpick) {
    var box = el('div', {class: 'seg wide'});
    items.forEach(function (it) {
      box.append(el('button', {type: 'button', 'aria-pressed': String(it[0] === value), text: it[1], onclick: function () {
        Array.prototype.forEach.call(box.children, function (b) { b.setAttribute('aria-pressed', 'false'); });
        this.setAttribute('aria-pressed', 'true'); onpick(it[0]);
      }}));
    });
    return box;
  }

  /* cfg: {title, slots:[[key,label]], minH, done(result)}  result[key] = {src, sh, sid} */
  A.importSheet = function (file, cfg) {
    if (!A.isImage(file)) return A.toast('그림 파일만 넣을 수 있습니다.');
    Imaging.load(file).then(function (im) {
      var src = Imaging.toCanvas(im, 2000), det = Imaging.detectBg(src), one = cfg.slots.length === 1;
      var st = {cut: !det.alpha, colors: det.colors, tol: 38, holes: false, split: 'auto', cols: cfg.frames ? 4 : cfg.slots.length, rows: 1, pick: false, out: src, boxes: [], map: []};
      var wrap = el('div', {class: 'sl-canvas checker'}), boxesEl = el('div', {class: 'sl-boxes'});
      var colorsEl = el('div', {class: 'sl-colors'}), piecesEl = el('div', {class: 'pieces'}), checksEl = el('ul', {class: 'checks'});
      var pickBtn = el('button', {class: 'btn sm', type: 'button', text: '바탕색 찍기', onclick: function () {
        st.pick = !st.pick; wrap.classList.toggle('pick', st.pick);
        if (st.pick) A.toast('지울 바탕색을 그림에서 누르세요.');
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
      tolIn.addEventListener('input', function () { st.tol = +tolIn.value; tolOut.textContent = tolIn.value; clearTimeout(runT); runT = setTimeout(run, 90); });
      var holes = el('input', {type: 'checkbox'});
      holes.addEventListener('change', function () { st.holes = holes.checked; run(); });
      var cutBox = el('div', null, colorsEl,
        el('label', {class: 'f'}, el('span', {class: 'f-l', text: '지우는 범위'}), el('div', {class: 'rng'}, tolIn, tolOut),
          el('span', {class: 'f-h', text: '바탕이 남으면 올리고, 그림이 깎이면 내립니다.'})),
        el('label', {class: 'chk'}, holes, '팔 사이처럼 갇힌 바탕도 지우기'));
      cutBox.style.display = st.cut ? '' : 'none';
      function grp(title) {
        var g = el('section', {class: 'group'}, el('h3', {text: title}));
        for (var i = 1; i < arguments.length; i++) if (arguments[i]) g.append(arguments[i]);
        return g;
      }
      var side = el('div', {class: 'sl-side'},
        grp('규격 검사', checksEl),
        grp('1. 바탕 지우기', seg([['on', '지우기'], ['off', '그대로 쓰기']], st.cut ? 'on' : 'off', function (v) { st.cut = v === 'on'; cutBox.style.display = st.cut ? '' : 'none'; run(); }),
          el('div', {style: 'height:10px'}), cutBox),
        one ? null : grp('2. 조각 나누기', seg([['auto', '자동'], ['grid', '칸으로 나누기']], 'auto', function (v) { st.split = v; gridBox.style.display = v === 'grid' ? 'grid' : 'none'; run(); }), gridBox),
        grp(one ? '2. 쓸 조각' : '3. 조각마다 쓸 곳', piecesEl));
      var applyBtn = el('button', {class: 'btn primary', type: 'button', text: '게임에 넣기', onclick: applyIt});
      var back = el('div', {class: 'modal-back'},
        el('div', {class: 'modal', role: 'dialog', 'aria-modal': 'true'},
          el('div', {class: 'modal-head'}, el('h2', {text: cfg.title}), A.btn('ghost icon', 'x', '', close, '닫기')),
          el('div', {class: 'modal-body'}, el('div', {class: 'sl-view'}, wrap), side),
          el('div', {class: 'modal-foot'}, el('span', {class: 'msg', text: '순서는 왼쪽 위부터입니다. 다르면 조각마다 쓸 곳을 바꾸세요.'}),
            el('button', {class: 'btn', type: 'button', text: '취소', onclick: close}), applyBtn)));
      function close() { back.remove(); document.removeEventListener('keydown', esc); }
      function esc(e) { if (e.key === 'Escape') close(); }
      document.addEventListener('keydown', esc);
      wrap.addEventListener('click', function (e) {
        if (!st.pick) return;
        var c = wrap.querySelector('canvas'), r = c.getBoundingClientRect();
        var x = Math.max(0, Math.min(src.width - 1, Math.floor((e.clientX - r.left) / r.width * src.width)));
        var y = Math.max(0, Math.min(src.height - 1, Math.floor((e.clientY - r.top) / r.height * src.height)));
        var d = src.getContext('2d').getImageData(x, y, 1, 1).data;
        st.colors = [[d[0], d[1], d[2]]]; st.cut = true; st.pick = false; wrap.classList.remove('pick'); run();
      });
      function label(key) { for (var i = 0; i < cfg.slots.length; i++) if (cfg.slots[i][0] === key) return cfg.slots[i][1]; return ''; }
      function checks() {
        var used = st.map.filter(Boolean).length, minH = 1e9;
        st.map.forEach(function (k, i) { if (k) minH = Math.min(minH, st.boxes[i].h); });
        var rows = [];
        rows.push(one ? [st.boxes.length > 0, '조각 찾음', st.boxes.length ? '가장 큰 조각을 씁니다.' : '조각을 찾지 못했습니다. 지우는 범위를 바꾸거나 바탕색을 찍어 보세요.']
          : cfg.frames ? [used >= 3, '그림 ' + used + '장', used >= 3 ? used + '장을 차례로 돌립니다.' : '3장 이상이 필요합니다. 조각이 붙어 있으면 ‘칸으로 나누기’를 씁니다.']
          : [used >= cfg.slots.length, '조각 ' + st.boxes.length + '개', used >= cfg.slots.length ? cfg.slots.length + '칸을 모두 채웁니다.' : cfg.slots.length + '개가 필요합니다. 조각이 붙어 있으면 ‘칸으로 나누기’를 씁니다.']);
        if (used) rows.push([minH >= (cfg.minH || 200), '조각 크기', minH >= (cfg.minH || 200) ? '가장 작은 조각 높이 ' + minH + 'px' : '가장 작은 조각이 ' + minH + 'px입니다. ' + (cfg.minH || 200) + 'px보다 작으면 흐리게 보입니다.']);
        rows.push([!st.cut || st.colors.length > 0, '바탕', !st.cut ? '투명한 그림을 그대로 씁니다.' : st.colors.length ? '바탕색을 찾아 지웠습니다.' : '바탕색을 찾지 못했습니다. ‘바탕색 찍기’를 누르세요.']);
        checksEl.textContent = '';
        rows.forEach(function (r) { checksEl.append(el('li', null, el('i', {class: r[0] ? 'ok' : 'warn'}, A.icon(r[0] ? 'check' : 'alert')), el('div', null, r[1], el('span', {text: r[2]})))); });
        applyBtn.disabled = !used;
      }
      function paint() {
        boxesEl.textContent = '';
        st.boxes.forEach(function (b, i) {
          var k = st.map[i];
          boxesEl.append(el('div', {class: 'sl-box' + (k ? '' : ' off'),
            style: 'left:' + (b.x / st.out.width * 100) + '%;top:' + (b.y / st.out.height * 100) + '%;width:' + (b.w / st.out.width * 100) + '%;height:' + (b.h / st.out.height * 100) + '%'},
            el('b', {text: cfg.frames ? (k ? label(k) : '안 씀') : (i + 1) + (k ? ' ' + label(k) : '')})));
        });
        checks();
      }
      function list() {
        piecesEl.textContent = '';
        st.boxes.forEach(function (b, i) {
          var k = Math.min(1, 80 / Math.max(b.w, b.h)), c = Imaging.canvas(Math.max(1, b.w * k | 0), Math.max(1, b.h * k | 0));
          c.getContext('2d').drawImage(st.out, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height);
          var s = el('select', {class: 'in'}, el('option', {value: '', text: '안 씀'}), cfg.slots.map(function (sl) { return el('option', {value: sl[0], text: sl[1]}); }));
          s.value = st.map[i] || '';
          s.addEventListener('change', function () {
            if (s.value) st.map = st.map.map(function (m, j) { return j !== i && m === s.value ? '' : m; });
            st.map[i] = s.value; list(); paint();
          });
          piecesEl.append(el('div', {class: 'piece'}, el('div', {class: 'pthumb checker'}, c), el('span', {text: String(i + 1)}), s));
        });
        if (!st.boxes.length) piecesEl.append(el('div', {class: 'note', text: '조각이 없습니다.'}));
      }
      function run() {
        st.out = st.cut ? Imaging.removeBg(src, {colors: st.colors, tol: st.tol, holes: st.holes}) : src;
        st.boxes = st.split === 'grid' ? Imaging.grid(st.out, st.cols, st.rows) : Imaging.components(st.out);
        st.map = st.boxes.map(function () { return ''; });
        if (one) {
          var bi = -1, ba = 0;
          st.boxes.forEach(function (b, i) { if (b.w * b.h > ba) { ba = b.w * b.h; bi = i; } });
          if (bi >= 0) st.map[bi] = cfg.slots[0][0];
        } else cfg.slots.forEach(function (sl, i) { if (i < st.boxes.length) st.map[i] = sl[0]; });
        wrap.textContent = ''; wrap.append(st.out, boxesEl);
        colorsEl.textContent = '';
        colorsEl.append(el('span', {class: 'f-l', style: 'margin:0 4px 0 0', text: '찾은 바탕색'}));
        st.colors.forEach(function (c) { colorsEl.append(el('i', {style: 'background:rgb(' + c.join(',') + ')'})); });
        colorsEl.append(el('span', {style: 'flex:1'}), pickBtn);
        list(); paint();
      }
      function applyIt() {
        var res = {}, sid = Date.now(), n = 0;
        if (cfg.frames) {
          // 모든 그림을 같은 높이 범위로 잘라 위아래 움직임을 그대로 둠
          var y0 = 1e9, y1 = 0;
          st.map.forEach(function (k, i) { if (k) { y0 = Math.min(y0, st.boxes[i].y); y1 = Math.max(y1, st.boxes[i].y + st.boxes[i].h); } });
          st.boxes = st.boxes.map(function (b) { return {x: b.x, y: y0, w: b.w, h: y1 - y0}; });
        }
        st.map.forEach(function (k, i) { if (k) { res[k] = {src: Imaging.crop(st.out, st.boxes[i], cfg.maxH || 340), sh: st.boxes[i].h, sid: sid}; n++; } });
        if (!n) return;
        close(); cfg.done(res);
      }
      document.body.append(back);
      run();
    }, function () { A.toast('이 그림은 열 수 없습니다.'); });
  };
})();
