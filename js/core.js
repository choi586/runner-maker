/* 공통 도구: 화면 부품, 저장소, 견본, 내보내기 */
window.App = (function () {
  'use strict';
  var A = {};
  A.RUN = [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return ['r' + n, n + '번']; });
  A.POSES = [['idle', '기본'], ['attack', '공격'], ['jump', '점프'], ['crouch', '숙이기'], ['dodge', '피하기']];
  A.OBS = ['attack', 'jump', 'crouch', 'dodge'];
  A.ITEMS = [['score', '점수 아이템'], ['heal', '회복 아이템']];

  A.$ = function (id) { return document.getElementById(id); };
  A.el = function (tag, props) {
    var e = document.createElement(tag), k, v;
    if (props) for (k in props) {
      v = props[k];
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'style') e.style.cssText = v;
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x != null && x !== false) e.append(x); });
      else e.append(c);
    }
    return e;
  };
  var ICON = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    wand: '<path d="M4 20L15 9M13 7l4 4"/><path d="M18 3v3M16.5 4.5h3M6 5v2M5 6h2M19 14v2M18 15h2"/>',
    eraser: '<path d="M8 20l-4.5-4.5a2 2 0 0 1 0-2.8L13 3.2a2 2 0 0 1 2.8 0l4.5 4.5a2 2 0 0 1 0 2.8L11 20z"/><path d="M8.5 8l7.5 7.5M8 20h12"/>',
    brush: '<path d="M14 4l6 6-8.5 8.5-6-6z"/><path d="M5.5 12.5L3 21l8.500-2.500"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    type: '<path d="M5 6h14M12 6v13M9 19h6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.4-4 4.6-6 8-6s6.6 2 8 6"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.8z"/>',
    image: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/>',
    ruler: '<path d="M3 16L16 3l5 5L8 21z"/><path d="M7.5 11.5l2 2M11 8l2 2M14.5 4.5l2 2"/>',
    play: '<path d="M7 5l12 7-12 7z"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>'
  };
  A.icon = function (name) {
    var s = document.createElement('span');
    s.className = 'ico';
    s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICON[name] + '</svg>';
    return s;
  };
  A.btn = function (cls, icon, label, onclick, title) {
    return A.el('button', {class: 'btn ' + (cls || ''), type: 'button', onclick: onclick, title: title || null, 'aria-label': label ? null : title}, icon ? A.icon(icon) : null, label || null);
  };
  var toastT;
  A.toast = function (t) {
    var m = A.$('toast');
    m.textContent = t; m.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { m.classList.remove('on'); }, 2800);
  };
  A.clone = function clone(v) {
    if (Array.isArray(v)) return v.map(clone);
    if (v && typeof v === 'object') { var o = {}; for (var k in v) o[k] = clone(v[k]); return o; }
    return v;
  };
  A.pickFile = function (accept, cb) {
    var i = A.el('input', {type: 'file', accept: accept});
    i.addEventListener('change', function () { if (i.files[0]) cb(i.files[0]); });
    i.click();
  };
  A.isImage = function (f) { return !!f && /^image\//.test(f.type); };
  A.download = function (name, data, type) {
    var a = A.el('a', {download: name});
    a.href = URL.createObjectURL(new Blob([data], {type: type}));
    document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  };
  A.fileName = function (title) { return (title || '게임').replace(/[\\/:*?"<>|]/g, '').trim() || '게임'; };
  A.when = function (t) {
    var d = new Date(t), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + p(d.getHours()) + ':' + p(d.getMinutes());
  };
  A.size = function (n) { return n < 1048576 * 0.1 ? Math.round(n / 1024) + 'KB' : (n / 1048576).toFixed(1) + 'MB'; };

  /* ---------- 견본 ---------- */
  var BASE = 'assets/sample/';
  A.sampleBg = function (i) {
    var b = window.SAMPLES.bgs[i];
    return {scene: 'city', src: BASE + b.file, sky1: b.sky1, sky2: b.sky2, ground: b.ground, accent: b.accent, showGround: false, split: true, sample: true, sampleId: b.id};
  };
  A.samplePose = function (k) { var p = window.SAMPLES.hero[k]; return {src: BASE + p.file, sh: p.sh, sid: 1, sample: true}; };
  A.sampleOb = function (k) { return BASE + window.SAMPLES.obstacles[k].file; };
  A.sampleItem = function (k) { return BASE + window.SAMPLES.items[k].file; };
  A.sampleTheme = function () {
    var poses = {};
    A.POSES.forEach(function (p) { poses[p[0]] = A.samplePose(p[0]); });
    return {
      v: 1, title: '새 게임', subtitle: '네 가지 동작으로 장애물을 넘기고 끝까지 버티세요.', author: '',
      chars: [{id: 'sample', name: '코리', size: 172, foot: 0, flip: false, poses: poses, runScale: window.SAMPLES.runScale || 1,
        run: (window.SAMPLES.run || []).map(function (f) { return {src: BASE + f, sample: true}; })}],
      obstacles: {
        attack: {name: '박쥐 드론', src: A.sampleOb('attack'), size: 1, flip: false, sample: true},
        jump: {name: '수정 가시', src: A.sampleOb('jump'), size: 1, flip: false, sample: true},
        crouch: {name: '레이저 문', src: A.sampleOb('crouch'), size: 1, flip: false, sample: true},
        dodge: {name: '돌진 로봇', src: A.sampleOb('dodge'), size: 1, flip: true, sample: true}
      },
      items: {on: true, score: {name: '별', src: A.sampleItem('score'), size: 1, sample: true}, heal: {name: '하트', src: A.sampleItem('heal'), size: 1, sample: true}},
      bg: A.sampleBg(0)
    };
  };

  /* ---------- 프로젝트 저장소 (브라우저 안) ---------- */
  function db() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('action-game-studio', 2);
      r.onupgradeneeded = function () {
        var d = r.result;
        if (d.objectStoreNames.contains('kv')) d.deleteObjectStore('kv');
        if (!d.objectStoreNames.contains('projects')) d.createObjectStore('projects', {keyPath: 'id'});
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('projects', mode), q = fn(t.objectStore('projects'));
        t.oncomplete = function () { res(q && q.result); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  A.store = {
    list: function () { return tx('readonly', function (s) { return s.getAll(); }).then(function (a) { return (a || []).sort(function (x, y) { return y.updated - x.updated; }); }); },
    get: function (id) { return tx('readonly', function (s) { return s.get(id); }); },
    put: function (p) { p.updated = Date.now(); return tx('readwrite', function (s) { return s.put(p); }); },
    remove: function (id) { return tx('readwrite', function (s) { return s.delete(id); }); }
  };
  A.newId = function () { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };

  /* ---------- 내보내기 ---------- */
  var urlCache = {};
  function toData(src) {
    if (!src || src.slice(0, 5) === 'data:') return Promise.resolve(src);
    if (urlCache[src]) return Promise.resolve(urlCache[src]);
    return fetch(src).then(function (r) { if (!r.ok) throw new Error(src); return r.blob(); }).then(function (b) {
      return new Promise(function (res, rej) { var f = new FileReader(); f.onload = function () { urlCache[src] = f.result; res(f.result); }; f.onerror = rej; f.readAsDataURL(b); });
    });
  }
  // 견본처럼 주소로 들어 있는 그림을 파일 안에 넣을 수 있게 글자로 바꿈
  A.inline = function (theme) {
    var t = A.clone(theme), jobs = [];
    function fix(o) { if (o && o.src) jobs.push(toData(o.src).then(function (d) { o.src = d; })); }
    t.chars.forEach(function (c) { A.POSES.forEach(function (p) { fix(c.poses[p[0]]); }); (c.run || []).forEach(fix); });
    A.OBS.forEach(function (k) { fix(t.obstacles[k]); });
    A.ITEMS.forEach(function (k) { fix(t.items[k[0]]); });
    fix(t.bg);
    return Promise.all(jobs).then(function () { return t; });
  };
  /* ---------- 주소로 공유 (Supabase) ---------- */
  var SHARE = {url: 'https://acqvxgbesmeexpcrjemi.supabase.co/rest/v1/rpc/', key: 'sb_publishable_h6pfGaZnEKCRIwqkKGzO4w_I_MpfTYZ', max: 900000};
  A.rpc = function (name, args) {
    return fetch(SHARE.url + name, {method: 'POST', headers: {apikey: SHARE.key, 'Content-Type': 'application/json'}, body: JSON.stringify(args)})
      .then(function (r) { if (!r.ok) throw new Error('rpc ' + r.status); return r.json(); });
  };
  // 이 기기를 구분하는 이름. 한 기기에서 2개까지만 올릴 수 있게 하는 데 씀
  A.ownerId = function () {
    var id = null;
    try { id = localStorage.getItem('ags-owner'); } catch (e) {}
    if (!id || id.length < 16) {
      var a = new Uint8Array(16); crypto.getRandomValues(a);
      id = Array.prototype.map.call(a, function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('');
      try { localStorage.setItem('ags-owner', id); } catch (e) {}
    }
    return id;
  };
  A.playUrl = function (id) { return location.origin + location.pathname + '#/play/' + id; };
  function shrink(src, maxH, type, q) {
    return window.Imaging.load(src).then(function (im) {
      var k = Math.min(1, maxH / im.naturalHeight), c = window.Imaging.canvas(Math.max(1, Math.round(im.naturalWidth * k)), Math.max(1, Math.round(im.naturalHeight * k))), g = c.getContext('2d');
      g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
      var out = c.toDataURL(type, q);
      return out.length < src.length ? out : src;
    }, function () { return src; });
  }
  // 공유용으로 작게: 견본 그림은 주소 그대로 두고, 내 그림만 줄여서 넣음
  A.pack = function (theme, scale) {
    var t = A.clone(theme), jobs = [], k = scale || 1;
    function fix(o, maxH, bg) {
      if (!o || !o.src || o.src.slice(0, 5) !== 'data:') return;
      jobs.push(shrink(o.src, Math.round(maxH * k), bg ? 'image/jpeg' : 'image/webp', bg ? 0.72 : 0.82).then(function (d) { o.src = d; }));
    }
    t.chars.forEach(function (c) { A.POSES.forEach(function (p) { fix(c.poses[p[0]], 280); }); (c.run || []).forEach(function (f) { fix(f, 280); }); });
    A.OBS.forEach(function (o) { fix(t.obstacles[o], 190); });
    A.ITEMS.forEach(function (o) { fix(t.items[o[0]], 130); });
    fix(t.bg, 720, true);
    return Promise.all(jobs).then(function () {
      var data = JSON.stringify(t);
      if (data.length > SHARE.max && k > 0.4) return A.pack(theme, k * 0.7);
      return data;
    });
  };
  A.buildHTML = function (theme) {
    var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    var data = JSON.stringify(theme).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    return '<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(theme.title) + '</title>\n' +
      '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 64 64%27%3E%3Crect width=%2764%27 height=%2764%27 rx=%2716%27 fill=%27%237b61ff%27/%3E%3Cpath d=%27M25 18l22 14-22 14z%27 fill=%27%23fff%27/%3E%3C/svg%3E">\n' +
      '<style>html,body{margin:0;min-height:100%}body{background:#0c0e13;display:flex;justify-content:center}#app{width:min(1080px,100%);padding:22px 14px 40px}</style>\n' +
      '</head>\n<body>\n<div id="app"></div>\n<script>\nvar THEME=' + data + ';\nvar RunnerEngine=' + window.RunnerEngine.toString() +
      ';\nRunnerEngine(document.getElementById("app"),THEME,{page:true});\n<\/script>\n</body>\n</html>\n';
  };
  return A;
})();
