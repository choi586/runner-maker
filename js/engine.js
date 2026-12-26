/* 게임 엔진. 편집기 미리보기와 내려받은 게임이 같은 코드를 씁니다.
   내려받을 때 이 함수를 통째로 글자로 바꿔 넣으므로, 함수 밖의 것을 쓰면 안 됩니다. */
window.RunnerEngine = function RunnerEngine(root, theme, opts) {
  'use strict';
  opts = opts || {};
  var W = 960, H = 540, GROUND = 420, PCX = 250;
  var ORDER = ['attack', 'jump', 'crouch', 'dodge'];
  var POSES = ['idle', 'attack', 'jump', 'crouch', 'dodge'];
  var TYPES = {
    attack: {key: 'Z', act: '공격', color: '#b08cff', name: '몬스터', w: 62, h: 70},
    jump: {key: '↑', act: '점프', color: '#ffc857', name: '가시', w: 70, h: 62},
    crouch: {key: '↓', act: '숙이기', color: '#ff7ac0', name: '레이저', w: 108, h: 44},
    dodge: {key: 'X', act: '피하기', color: '#ff8a7a', name: '돌진 로봇', w: 84, h: 100}
  };
  var ITEMS = ['score', 'heal'];
  var ITEM_TYPES = {score: {name: '별', color: '#5fe3f0'}, heal: {name: '하트', color: '#ff6f9c'}};
  // 내 그림을 넣었을 때 장애물이 들어갈 상자(가로, 세로)
  var BOX = {attack: [112, 92], jump: [104, 76], crouch: [168, 62], dodge: [158, 118]};
  var KEYS = {KeyZ: 'attack', ArrowUp: 'jump', Space: 'jump', ArrowDown: 'crouch', KeyX: 'dodge'};

  /* ---------- 테마 정리 ---------- */
  function str(v, d, max) { return typeof v === 'string' ? v.slice(0, max || 200) : d; }
  function num(v, d, a, b) { v = +v; return isFinite(v) ? Math.min(b, Math.max(a, v)) : d; }
  function hex(v, d) { return /^#[0-9a-f]{6}$/i.test(v || '') ? v : d; }
  function bool(v, d) { return typeof v === 'boolean' ? v : d; }
  function normalize(t) {
    t = t || {};
    var o = {v: 1};
    o.title = str(t.title, '액션 서바이벌', 40);
    o.subtitle = str(t.subtitle, '네 가지 동작으로 장애물을 넘기고 끝까지 버티세요.', 120);
    var tx = t.text || {};
    o.text = {win: str(tx.win, '성공', 30), lose: str(tx.lose, '다시 도전', 30)};
    o.author = str(t.author, '', 24);
    o.pixel = bool(t.pixel, false);
    o.chars = (Array.isArray(t.chars) ? t.chars : []).slice(0, 12).map(function (c, i) {
      c = c || {};
      var poses = {}, src = c.poses || {};
      POSES.forEach(function (p) {
        var q = src[p];
        poses[p] = q && typeof q.src === 'string' && q.src ? {src: q.src, sh: +q.sh || 0, sid: q.sid || 0, sample: !!q.sample} : null;
      });
      // 달리기 동작: 차례로 돌려 보여 주는 그림 여러 장 (없으면 기본 그림 한 장)
      var run = (Array.isArray(c.run) ? c.run : []).filter(function (q) { return q && typeof q.src === 'string' && q.src; }).slice(0, 12)
        .map(function (q) { return {src: q.src, sample: !!q.sample}; });
      return {id: str(c.id, 'c' + i, 40), name: str(c.name, '캐릭터 ' + (i + 1), 16), size: num(c.size, 160, 90, 240),
        foot: num(c.foot, 0, -40, 40), flip: bool(c.flip, false), poses: poses, run: run, runScale: num(c.runScale, 1, 0.6, 1.6)};
    });
    o.obstacles = {};
    var ob = t.obstacles || {};
    ORDER.forEach(function (k) {
      var q = ob[k] || {};
      o.obstacles[k] = {name: str(q.name, TYPES[k].name, 12), src: typeof q.src === 'string' && q.src ? q.src : null,
        size: num(q.size, 1, 0.5, 1.8), flip: bool(q.flip, false), sample: !!q.sample};
    });
    var it = t.items || {};
    o.items = {on: bool(it.on, true)};
    ITEMS.forEach(function (k) {
      var q = it[k] || {};
      o.items[k] = {name: str(q.name, ITEM_TYPES[k].name, 12), src: typeof q.src === 'string' && q.src ? q.src : null, size: num(q.size, 1, 0.5, 1.8), sample: !!q.sample};
    });
    var b = t.bg || {};
    o.bg = {scene: ['city', 'hills', 'space'].indexOf(b.scene) >= 0 ? b.scene : 'city',
      src: typeof b.src === 'string' && b.src ? b.src : null,
      sky1: hex(b.sky1, '#1b1330'), sky2: hex(b.sky2, '#6a3f68'), ground: hex(b.ground, '#2a2338'),
      accent: hex(b.accent, '#d8a4ff'), showGround: bool(b.showGround, true), split: bool(b.split, true), sample: !!b.sample, sampleId: str(b.sampleId, '', 30)};
    var r = t.rules || {};
    o.rules = {time: num(r.time, 60, 20, 180), lives: Math.round(num(r.lives, 3, 1, 5)),
      speed: Math.round(num(r.speed, 3, 1, 5)), gap: Math.round(num(r.gap, 3, 1, 5)), hints: bool(r.hints, true)};
    o.sound = bool(t.sound, true);
    return o;
  }
  var T = normalize(theme);

  /* ---------- 색 ---------- */
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) {
    var A = rgb(a), B = rgb(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * k) + ',' + Math.round(A[1] + (B[1] - A[1]) * k) + ',' + Math.round(A[2] + (B[2] - A[2]) * k) + ')';
  }
  function alpha(h, a) { var A = rgb(h); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')'; }

  /* ---------- 화면 틀 ---------- */
  if (!document.getElementById('rg-style')) {
    var st = document.createElement('style');
    st.id = 'rg-style';
    st.textContent =
      ".rg{--ac:#d8a4ff;font-family:system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;color:#fff;word-break:keep-all;-webkit-user-select:none;user-select:none;line-height:1.4}" +
      ".rg *{box-sizing:border-box}" +
      ".rg-head{margin:0 0 14px}.rg-head h1{margin:0;font-size:clamp(22px,3.4vw,34px);letter-spacing:-.03em;line-height:1.15}" +
      ".rg-head p{margin:5px 0 0;font-size:13px;color:rgba(255,255,255,.66)}" +
      ".rg-frame{position:relative;border-radius:16px;overflow:hidden;background:#000;box-shadow:0 0 0 1px rgba(255,255,255,.12),0 18px 50px rgba(0,0,0,.45)}" +
      ".rg-frame canvas{display:block;width:100%;height:auto;aspect-ratio:16/9;touch-action:none}" +
      ".rg-ov{position:absolute;inset:0;display:flex;padding:14px;background:rgba(8,8,16,.7);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);overflow:auto}" +
      ".rg-ov[hidden],.rg-pick[hidden],.rg-guide[hidden]{display:none}" +
      ".rg-dlg{width:min(540px,100%);margin:auto;padding:clamp(14px,3.2vw,26px);border-radius:18px;background:rgba(22,20,34,.94);border:1px solid rgba(255,255,255,.14);text-align:center}" +
      ".rg-hint{font-size:11px;font-weight:800;letter-spacing:.2em;color:var(--ac)}" +
      ".rg-dlg h2{margin:8px 0 6px;font-size:clamp(20px,3.8vw,34px);line-height:1.2;letter-spacing:-.03em;text-wrap:balance}" +
      ".rg-dlg p{white-space:pre-line;margin:0;font-size:clamp(12px,1.6vw,14px);line-height:1.6;color:rgba(255,255,255,.74);text-wrap:balance}" +
      ".rg-pick{display:grid;grid-template-columns:repeat(auto-fit,minmax(74px,1fr));gap:6px;margin:14px 0 0}" +
      ".rg-pick button{appearance:none;font:inherit;font-size:11px;color:#fff;padding:6px 4px 5px;border-radius:10px;cursor:pointer;background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.14);min-width:0}" +
      ".rg-pick button[aria-pressed=true]{border-color:var(--ac);background:rgba(255,255,255,.14)}" +
      ".rg-pick img{display:block;width:100%;height:clamp(34px,7vw,58px);object-fit:contain;margin-bottom:3px}" +
      ".rg-pick span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".rg-guide{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:14px 0 0}" +
      ".rg-guide div{padding:8px 2px 7px;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-top:3px solid var(--c)}" +
      ".rg-guide b{display:block;font-size:clamp(13px,2.2vw,17px)}.rg-guide span{display:block;font-size:clamp(9px,1.4vw,11px);color:rgba(255,255,255,.72);margin-top:2px}" +
      ".rg-start{appearance:none;font:inherit;margin-top:16px;padding:12px 28px;min-height:44px;border:0;border-radius:12px;background:var(--ac);color:#15121d;font-size:15px;font-weight:800;cursor:pointer}" +
      ".rg-start:active{transform:translateY(1px)}" +
      ".rg-bar{display:flex;gap:8px;align-items:stretch;margin-top:10px}" +
      ".rg-ctrls{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:8px}" +
      ".rg-ctrl,.rg-tool{appearance:none;font:inherit;color:#fff;cursor:pointer;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);touch-action:none}" +
      ".rg-ctrl{padding:9px 4px 8px;font-size:12px;font-weight:700;border-top:3px solid var(--c)}" +
      ".rg-ctrl b{display:block;font-size:17px;line-height:1.2}" +
      ".rg-ctrl.on,.rg-ctrl:active{background:rgba(255,255,255,.2)}" +
      ".rg-tools{display:flex;gap:8px}.rg-tool{padding:0 14px;font-size:12px;font-weight:700;white-space:nowrap}" +
      "@media(max-width:560px){.rg-bar{flex-direction:column}.rg-tool{padding:9px 14px;flex:1}}";
    document.head.appendChild(st);
  }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var wrap = mk('div', 'rg'), head = null;
  if (opts.page) {
    head = mk('div', 'rg-head');
    head.appendChild(mk('h1'));
    head.appendChild(mk('p'));
    wrap.appendChild(head);
  }
  var frame = mk('div', 'rg-frame'), cv = mk('canvas');
  cv.width = W * 2; cv.height = H * 2;
  var ctx = cv.getContext('2d');
  ctx.scale(2, 2);
  var ov = mk('div', 'rg-ov'), dlg = mk('div', 'rg-dlg');
  var elHint = mk('div', 'rg-hint'), elTitle = mk('h2'), elDesc = mk('p'), elPick = mk('div', 'rg-pick'), elGuide = mk('div', 'rg-guide');
  var startBtn = mk('button', 'rg-start');
  startBtn.type = 'button';
  [elHint, elTitle, elDesc, elPick, elGuide, startBtn].forEach(function (e) { dlg.appendChild(e); });
  ov.appendChild(dlg); frame.appendChild(cv); frame.appendChild(ov); wrap.appendChild(frame);
  var bar = mk('div', 'rg-bar'), ctrls = mk('div', 'rg-ctrls'), tools = mk('div', 'rg-tools');
  var ctrlBtns = {};
  ORDER.forEach(function (k) {
    var b = mk('button', 'rg-ctrl');
    b.type = 'button';
    b.style.setProperty('--c', TYPES[k].color);
    b.appendChild(mk('b', '', TYPES[k].key));
    b.appendChild(document.createTextNode(TYPES[k].act));
    b.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch (_) {}
      b.classList.add('on'); press(k);
    });
    function up() { b.classList.remove('on'); release(k); }
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    ctrlBtns[k] = b; ctrls.appendChild(b);
  });
  var soundBtn = mk('button', 'rg-tool'), pauseBtn = mk('button', 'rg-tool', '일시정지');
  soundBtn.type = pauseBtn.type = 'button';
  tools.appendChild(soundBtn); tools.appendChild(pauseBtn);
  bar.appendChild(ctrls); bar.appendChild(tools); wrap.appendChild(bar);
  root.appendChild(wrap);

  /* ---------- 그림 ---------- */
  var cache = {};
  function img(src) {
    if (!src) return null;
    var e = cache[src];
    if (!e) { e = cache[src] = new Image(); e.src = src; }
    return e.complete && e.naturalWidth ? e : null;
  }
  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function limb(c, x1, y1, x2, y2, len, dir, w, col) {
    var dx = x2 - x1, dy = y2 - y1, d = Math.sqrt(dx * dx + dy * dy) || 0.01, a = Math.atan2(dy, dx);
    if (d > len * 2 - 0.5) d = len * 2 - 0.5;
    var b = Math.acos(d / (2 * len)), kx = x1 + Math.cos(a + b * dir) * len, ky = y1 + Math.sin(a + b * dir) * len;
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(kx, ky); c.lineTo(x1 + Math.cos(a) * d, y1 + Math.sin(a) * d); c.stroke();
  }
  // 기본 캐릭터. 그림을 넣지 않았을 때 씁니다. (x, gy)가 발 위치입니다.
  function drawHero(c, pose, t, x, gy, k, flip) {
    var s = Math.sin(t * 13), co = Math.cos(t * 13), P;
    if (pose === 'attack') P = {hip: 58, lean: 0.26, fa: [26, 0], fb: [-24, 0], aa: 1.75, ab: -0.7};
    else if (pose === 'jump') P = {hip: 64, lean: 0.06, fa: [18, -26], fb: [-16, -12], aa: 2.7, ab: -2.3};
    else if (pose === 'crouch') P = {hip: 30, lean: 0.55, fa: [24, 0], fb: [-22, 0], aa: 1.0, ab: 0.2};
    else if (pose === 'dodge') P = {hip: 57, lean: -0.42, fa: [-6, 0], fb: [-36, -8], aa: 1.1, ab: 0.5};
    else P = {hip: 60 - Math.abs(s) * 3, lean: 0.13, fa: [s * 24, -Math.max(0, co) * 12], fb: [-s * 24, -Math.max(0, -co) * 12], aa: -s * 0.95, ab: s * 0.95};
    var suit = T.bg.accent, dark = '#231d36', back = '#4a4166';
    c.save(); c.translate(x, gy); c.scale(flip ? -k : k, k);
    var hy = -P.hip, sn = Math.sin(P.lean), cs = Math.cos(P.lean);
    function up(d) { return [sn * d, hy - cs * d]; }
    var sh = up(42), hd = up(70), nk = up(50);
    limb(c, sh[0], sh[1], sh[0] + Math.sin(P.ab) * 36, sh[1] + Math.cos(P.ab) * 36, 20, 1, 11, back);
    limb(c, -3, hy, P.fb[0], P.fb[1] - 5, 31, -1, 14, back);
    var wv = Math.sin(t * 9) * 5;
    c.fillStyle = '#ffd166';
    c.beginPath(); c.moveTo(nk[0] + 4, nk[1] - 5); c.lineTo(nk[0] - 40, nk[1] - 10 + wv); c.lineTo(nk[0] - 30, nk[1] + 9 + wv * 0.6); c.lineTo(nk[0] + 2, nk[1] + 6); c.closePath(); c.fill();
    c.strokeStyle = suit; c.lineWidth = 34; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, hy - 4); c.lineTo(sh[0], sh[1]); c.stroke();
    limb(c, 3, hy, P.fa[0], P.fa[1] - 5, 31, -1, 15, dark);
    c.fillStyle = '#f6f2ff'; c.beginPath(); c.arc(hd[0], hd[1], 23, 0, 7); c.fill();
    c.save(); c.translate(hd[0], hd[1]); c.rotate(P.lean);
    c.fillStyle = dark; rr(c, 1, -10, 23, 16, 7); c.fill();
    c.fillStyle = suit; rr(c, 14, -7, 6, 4, 2); c.fill();
    c.strokeStyle = dark; c.lineWidth = 3; c.beginPath(); c.moveTo(-5, -22); c.lineTo(-9, -33); c.stroke();
    c.fillStyle = '#ffd166'; c.beginPath(); c.arc(-9, -35, 4, 0, 7); c.fill();
    c.restore();
    var hxp = sh[0] + Math.sin(P.aa) * 36, hyp = sh[1] + Math.cos(P.aa) * 36;
    limb(c, sh[0], sh[1], hxp, hyp, 20, 1, 12, dark);
    if (pose === 'attack') {
      c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(hxp, hyp); c.lineTo(hxp + 52, hyp - 12); c.stroke();
      c.strokeStyle = alpha(suit, 0.6); c.lineWidth = 12;
      c.beginPath(); c.moveTo(hxp + 6, hyp - 1); c.lineTo(hxp + 50, hyp - 11); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(hxp, hyp); c.lineTo(hxp + 52, hyp - 12); c.stroke();
    }
    c.restore();
  }
  // 기본 장애물. (0,0)이 왼쪽 아래(땅)입니다.
  function drawOb(c, kind, w, ph) {
    var col = TYPES[kind].color;
    if (kind === 'attack') {
      var cy = -95, cx = w / 2, f = Math.sin(ph * 4) * 10;
      c.fillStyle = mix(col, '#1a1030', 0.45);
      c.beginPath(); c.moveTo(cx - 20, cy - 4); c.lineTo(cx - 52, cy - 22 + f); c.lineTo(cx - 40, cy + 12); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(cx + 20, cy - 4); c.lineTo(cx + 52, cy - 22 + f); c.lineTo(cx + 40, cy + 12); c.closePath(); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(cx, cy, 27, 0, 7); c.fill();
      c.fillStyle = mix(col, '#1a1030', 0.55); c.beginPath(); c.arc(cx, cy + 6, 27, 0.25, Math.PI - 0.25); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(cx - 6, cy - 4, 11, 0, 7); c.fill();
      c.fillStyle = '#231d36'; c.beginPath(); c.arc(cx - 10, cy - 3, 5, 0, 7); c.fill();
      c.strokeStyle = '#231d36'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx - 20, cy - 20); c.lineTo(cx + 2, cy - 14); c.stroke();
      c.fillStyle = '#fff';
      c.beginPath(); c.moveTo(cx - 12, cy + 12); c.lineTo(cx - 7, cy + 20); c.lineTo(cx - 2, cy + 12); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(cx + 2, cy + 12); c.lineTo(cx + 7, cy + 20); c.lineTo(cx + 12, cy + 12); c.closePath(); c.fill();
    } else if (kind === 'jump') {
      for (var j = 0; j < 3; j++) {
        var q = 2 + j * 22, hh = j === 1 ? 62 : 50;
        c.fillStyle = col; c.beginPath(); c.moveTo(q, -10); c.lineTo(q + 11, -hh); c.lineTo(q + 22, -10); c.closePath(); c.fill();
        c.fillStyle = mix(col, '#ffffff', 0.5); c.beginPath(); c.moveTo(q, -10); c.lineTo(q + 11, -hh); c.lineTo(q + 9, -10); c.closePath(); c.fill();
      }
      c.fillStyle = mix(col, '#3a2a18', 0.55); rr(c, 0, -14, w, 14, 5); c.fill();
      c.fillStyle = mix(col, '#3a2a18', 0.3); rr(c, 0, -14, w, 5, 2.5); c.fill();
    } else if (kind === 'crouch') {
      var y = -150, pulse = 0.5 + 0.5 * Math.sin(ph * 6);
      c.fillStyle = alpha(col, 0.16 + pulse * 0.1); rr(c, 8, y - 4, w - 16, 40, 12); c.fill();
      c.fillStyle = col; rr(c, 10, y + 8, w - 20, 16, 8); c.fill();
      c.fillStyle = '#fff'; rr(c, 12, y + 13, w - 24, 6, 3); c.fill();
      c.fillStyle = '#2a2338';
      rr(c, -4, y - 4, 22, 40, 6); c.fill(); rr(c, w - 18, y - 4, 22, 40, 6); c.fill();
      c.fillStyle = col; rr(c, 1, y + 3, 12, 6, 3); c.fill(); rr(c, w - 13, y + 3, 12, 6, 3); c.fill();
      c.strokeStyle = '#2a2338'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(7, y - 4); c.lineTo(7, y - 40); c.moveTo(w - 7, y - 4); c.lineTo(w - 7, y - 40); c.stroke();
    } else {
      c.save(); c.translate(w / 2, 0); c.rotate(-0.06); c.translate(-w / 2, 0);
      c.fillStyle = '#2a2338';
      c.beginPath(); c.arc(18, -13, 13, 0, 7); c.arc(w - 18, -13, 13, 0, 7); c.fill();
      c.fillStyle = '#8b86a3';
      c.beginPath(); c.arc(18, -13, 5, 0, 7); c.arc(w - 18, -13, 5, 0, 7); c.fill();
      c.fillStyle = mix(col, '#2a1020', 0.5); rr(c, 4, -96, w - 8, 78, 14); c.fill();
      c.fillStyle = col; rr(c, 4, -100, w - 8, 72, 14); c.fill();
      c.fillStyle = '#231d36'; rr(c, 12, -84, w - 30, 26, 8); c.fill();
      c.fillStyle = '#ffe9c7'; rr(c, 17, -78, 12, 9, 3); c.fill(); rr(c, 36, -78, 12, 9, 3); c.fill();
      c.fillStyle = '#ffe9c7';
      c.beginPath(); c.moveTo(4, -70); c.lineTo(-20, -62); c.lineTo(4, -50); c.closePath(); c.fill();
      c.fillStyle = mix(col, '#ffffff', 0.35); rr(c, 12, -48, w - 24, 8, 4); c.fill();
      c.restore();
      c.strokeStyle = alpha(col, 0.55); c.lineWidth = 4; c.lineCap = 'round';
      for (var i = 0; i < 3; i++) {
        var lx = w + 10 + ((ph * 40 + i * 17) % 34);
        c.beginPath(); c.moveTo(lx, -84 + i * 26); c.lineTo(lx + 22 - i * 4, -84 + i * 26); c.stroke();
      }
    }
  }
  function thumb(kind, key) {
    var c = document.createElement('canvas');
    c.width = c.height = 160;
    var g = c.getContext('2d');
    if (kind === 'pose') drawHero(g, key, 0.35, 76, key === 'jump' ? 132 : 148, 0.86, false);
    else if (kind === 'item') { g.translate(80, 80); drawItemShape(g, key, 48); }
    else {
      var w = TYPES[key].w, k = key === 'crouch' ? 1.05 : 1.15;
      g.translate(80 - w * k / 2, key === 'attack' ? 80 + 95 * k : key === 'crouch' ? 80 + 142 * k : key === 'jump' ? 118 : 138);
      g.scale(k, k);
      drawOb(g, key, w, 1);
    }
    return c;
  }

  /* ---------- 배경 ---------- */
  var stars = [], builds = [], i;
  for (i = 0; i < 70; i++) stars.push({x: (i * 179 + 55) % W, y: (i * 71 + 11) % 300, s: 1 + i % 3, tw: i % 7});
  for (i = 0; i < 21; i++) builds.push({x: i * 57 - 20, w: 47 + i % 4 * 12, h: 67 + (i * 53) % 136});
  function wrapX(x, span) { return ((x % span) + span) % span; }
  function background(t, sc) {
    var b = T.bg, sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, b.sky1); sky.addColorStop(1, b.sky2);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    var im = img(b.src);
    if (im) {
      var bw = Math.max(60, H * im.naturalWidth / im.naturalHeight), ih = im.naturalHeight, iw = im.naturalWidth;
      var strip = function (y0, y1, speed) {
        var off = wrapX(sc * speed, bw * 2), sy = ih * y0 / H, sh = ih * (y1 - y0) / H;
        for (var x = -off, n = 0; x < W; x += bw, n++) {
          if (n % 2) { ctx.save(); ctx.translate(x + bw, 0); ctx.scale(-1, 1); ctx.drawImage(im, 0, sy, iw, sh, -1, y0, bw + 2, y1 - y0); ctx.restore(); }
          else ctx.drawImage(im, 0, sy, iw, sh, x, y0, bw + 1, y1 - y0);
        }
      };
      if (b.split && !b.showGround) { strip(0, GROUND, 0.42); strip(GROUND, H, 1); }
      else strip(0, H, 0.42);
    } else if (b.scene === 'city') {
      ctx.fillStyle = alpha(b.accent, 0.16); ctx.beginPath(); ctx.arc(760, 108, 88, 0, 7); ctx.fill();
      ctx.fillStyle = mix(b.accent, '#ffffff', 0.6); ctx.beginPath(); ctx.arc(760, 108, 42, 0, 7); ctx.fill();
      stars.forEach(function (s) { ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.2 * Math.sin(t * 1.7 + s.tw)) + ')'; ctx.fillRect(s.x, s.y * 0.85, s.s, s.s); });
      ctx.fillStyle = mix(b.sky2, b.sky1, 0.35);
      for (i = 0; i < 11; i++) { var bh = 83 + (i * 67) % 110; ctx.fillRect(wrapX(i * 110 - sc * 0.07, 1210) - 110, GROUND - 60 - bh, 95, bh + 60); }
      var near = mix(b.sky1, '#000000', 0.3), win = alpha(b.accent, 0.5);
      builds.forEach(function (d) {
        var bx = wrapX(d.x - sc * 0.2, 1100) - 70, by = GROUND - 20 - d.h;
        ctx.fillStyle = near; ctx.fillRect(bx, by, d.w, d.h + 20);
        ctx.fillStyle = win;
        for (var j = 0; j < 4; j++) for (var k = 0; k < 3; k++) if ((j * 7 + k + d.x) % 3 !== 0) ctx.fillRect(bx + 8 + k * 13, by + 15 + j * 24, 6, 10);
      });
      for (i = 0; i < 5; i++) {
        var px = wrapX(i * 248 - sc * 0.45, 1240) - 70;
        ctx.fillStyle = mix(b.sky1, '#000000', 0.5); ctx.fillRect(px, GROUND - 190, 6, 190); ctx.fillRect(px - 18, GROUND - 191, 32, 6);
        ctx.fillStyle = mix(b.accent, '#ffffff', 0.5); ctx.fillRect(px - 17, GROUND - 185, 24, 5);
      }
    } else if (b.scene === 'hills') {
      ctx.fillStyle = alpha(b.accent, 0.25); ctx.beginPath(); ctx.arc(770, 104, 76, 0, 7); ctx.fill();
      ctx.fillStyle = mix(b.accent, '#ffffff', 0.35); ctx.beginPath(); ctx.arc(770, 104, 46, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      for (i = 0; i < 5; i++) {
        var cx = wrapX(i * 250 - sc * 0.05 - t * 4, 1250) - 130, cy = 60 + (i * 47) % 110, cs2 = 0.7 + (i % 3) * 0.25;
        ctx.beginPath(); ctx.ellipse(cx, cy, 52 * cs2, 17 * cs2, 0, 0, 7); ctx.ellipse(cx + 30 * cs2, cy - 13 * cs2, 32 * cs2, 18 * cs2, 0, 0, 7); ctx.fill();
      }
      var layers = [[mix(b.sky2, b.ground, 0.45), 0.1, 110, 190, 34], [mix(b.ground, '#ffffff', 0.18), 0.22, 62, 120, 22]];
      layers.forEach(function (L, li) {
        ctx.fillStyle = L[0]; ctx.beginPath(); ctx.moveTo(0, GROUND);
        for (var hx = 0; hx <= W; hx += 10) { var u = hx + sc * L[1] + li * 300; ctx.lineTo(hx, GROUND - L[2] - Math.sin(u / L[3]) * L[4] - Math.sin(u / 53) * 7); }
        ctx.lineTo(W, GROUND); ctx.closePath(); ctx.fill();
      });
      for (i = 0; i < 7; i++) {
        var tx = wrapX(i * 190 - sc * 0.45, 1330) - 80, th = 54 + (i * 31) % 40;
        ctx.fillStyle = mix(b.ground, '#000000', 0.45); ctx.fillRect(tx - 4, GROUND - th * 0.5, 8, th * 0.5);
        ctx.fillStyle = mix(b.ground, '#000000', 0.22); ctx.beginPath(); ctx.arc(tx, GROUND - th * 0.72, th * 0.36, 0, 7); ctx.fill();
        ctx.fillStyle = mix(b.ground, '#ffffff', 0.12); ctx.beginPath(); ctx.arc(tx - th * 0.1, GROUND - th * 0.8, th * 0.2, 0, 7); ctx.fill();
      }
    } else {
      stars.forEach(function (s) { ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.3 * Math.sin(t * 1.4 + s.tw)) + ')'; ctx.fillRect(wrapX(s.x - sc * 0.02 * s.s, W), s.y * 1.25, s.s, s.s); });
      ctx.fillStyle = alpha(b.accent, 0.14); ctx.beginPath(); ctx.arc(250, 120, 96, 0, 7); ctx.fill();
      ctx.fillStyle = mix(b.accent, b.sky1, 0.4); ctx.beginPath(); ctx.arc(250, 120, 58, 0, 7); ctx.fill();
      ctx.fillStyle = mix(b.accent, b.sky1, 0.62); ctx.beginPath(); ctx.arc(232, 132, 58, 0.6, 2.6); ctx.fill();
      ctx.strokeStyle = alpha(b.accent, 0.7); ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(250, 122, 98, 20, -0.25, 0.1, Math.PI - 0.1); ctx.stroke();
      ctx.fillStyle = mix(b.sky2, b.ground, 0.5); ctx.beginPath(); ctx.moveTo(0, GROUND);
      for (var mx = 0; mx <= W; mx += 16) { var v = mx + sc * 0.12; ctx.lineTo(mx, GROUND - 46 - Math.abs(Math.sin(v / 90)) * 70 - Math.sin(v / 31) * 8); }
      ctx.lineTo(W, GROUND); ctx.closePath(); ctx.fill();
      for (i = 0; i < 4; i++) {
        var ax = wrapX(i * 330 - sc * 0.4, 1320) - 120;
        ctx.fillStyle = mix(b.ground, '#000000', 0.3); rr(ctx, ax, GROUND - 46, 70, 46, 8); ctx.fill();
        ctx.fillStyle = alpha(b.accent, 0.8); ctx.fillRect(ax + 10, GROUND - 34, 14, 8); ctx.fillRect(ax + 30, GROUND - 34, 14, 8);
        ctx.fillStyle = mix(b.ground, '#000000', 0.3); ctx.fillRect(ax + 54, GROUND - 78, 4, 34);
        ctx.fillStyle = b.accent; ctx.beginPath(); ctx.arc(ax + 56, GROUND - 80, 4, 0, 7); ctx.fill();
      }
    }
    if (b.showGround) {
      ctx.fillStyle = b.ground; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = mix(b.ground, '#000000', 0.28); ctx.fillRect(0, GROUND + 18, W, H - GROUND - 18);
      ctx.fillStyle = b.accent; ctx.fillRect(0, GROUND, W, 4);
      ctx.fillStyle = mix(b.ground, '#ffffff', 0.12);
      for (i = 0; i < 12; i++) ctx.fillRect(wrapX(i * 92 - sc, 1104) - 60, GROUND + 62, 52, 6);
      ctx.fillStyle = mix(b.ground, '#000000', 0.12);
      for (i = 0; i < 24; i++) ctx.fillRect(wrapX(i * 47 - sc, 1128) - 40, GROUND + 34, 22, 3);
    }
  }

  /* ---------- 소리 ---------- */
  var ac = null, muted = false;
  function beep(f1, f2, dur, type) {
    if (!T.sound || muted || demo) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
      o.type = type || 'square'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
      v.gain.setValueAtTime(0.05, t); v.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + dur);
    } catch (e) {}
  }

  /* ---------- 게임 ---------- */
  var mode = 'intro', demo = !!opts.demo, sel = 0, S, raf = 0, last = 0, clock = 0, scroll = 0, dead = false, hold = null, guides = false;
  function fresh() {
    return {life: T.rules.lives, score: 0, elapsed: 0, spawnIn: 1.1, level: 0, obs: [], parts: [], texts: [], jumpY: 0, jumpV: 0,
      attackT: 0, attackCD: 0, dodgeT: 0, dodgeCD: 0, down: false, hurtT: 0, shake: 0, ok: 0, combo: 0, bag: [], lastKind: null, items: [], itemIn: -1, got: 0};
  }
  S = fresh();
  function lv() { return Math.min(2, Math.floor(S.elapsed / (T.rules.time / 3))); }
  function burst(x, y, color, n) {
    for (var k = 0; k < n; k++) {
      var a = Math.random() * 6.28, s = 40 + Math.random() * 130;
      S.parts.push({x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 32, ttl: 0.3 + Math.random() * 0.45, color: color, size: 2 + Math.random() * 5});
    }
  }
  var runDist = 0, runFrame = -1;
  // 발이 땅에 닿을 때 먼지
  function step(x) {
    for (var k = 0; k < 3; k++) S.parts.push({x: x - Math.random() * 10, y: GROUND - 3 - Math.random() * 4, vx: -90 - Math.random() * 70, vy: -18 - Math.random() * 26, ttl: 0.22 + Math.random() * 0.2, color: 'rgba(255,255,255,.5)', size: 2 + Math.random() * 3});
  }
  function floatText(x, y, text, color) { S.texts.push({x: x, y: y, t: 1.1, text: text, color: color || '#fff'}); }
  function press(a) {
    if (mode !== 'playing') return;
    if (a === 'crouch') { S.down = true; return; }
    if (a === 'jump' && S.jumpY === 0 && S.dodgeT <= 0) { S.jumpV = 610; S.jumpY = 1; burst(PCX, GROUND, 'rgba(255,255,255,.7)', 8); beep(420, 760, 0.12); }
    if (a === 'attack' && S.attackCD <= 0 && S.dodgeT <= 0) { S.attackT = 0.38; S.attackCD = 0.66; beep(700, 240, 0.1, 'sawtooth'); }
    if (a === 'dodge' && S.dodgeCD <= 0 && S.jumpY === 0) { S.dodgeT = 0.68; S.dodgeCD = 1.6; burst(PCX - 30, GROUND, 'rgba(255,255,255,.7)', 9); beep(300, 520, 0.14, 'triangle'); }
  }
  function release(a) { if (a === 'crouch') S.down = false; }
  function obSize(kind) {
    var o = T.obstacles[kind], im = img(o.src), tp = TYPES[kind];
    if (o.src && im) { var k = Math.min(BOX[kind][0] / im.naturalWidth, BOX[kind][1] / im.naturalHeight) * o.size; return {w: im.naturalWidth * k, h: im.naturalHeight * k, im: im}; }
    return {w: tp.w * o.size, h: tp.h * o.size, im: null};
  }
  function spawn() {
    if (!S.bag.length) { S.bag = ORDER.slice().sort(function () { return Math.random() - 0.5; }); if (S.bag[S.bag.length - 1] === S.lastKind) S.bag.reverse(); }
    var kind = S.bag.pop();
    S.lastKind = kind;
    S.obs.push({kind: kind, x: W + 70, w: Math.min(170, Math.max(40, obSize(kind).w)), done: false, ph: Math.random() * 6.28});
  }
  function spawnItem() {
    if (!T.items.on) return;
    var kind = S.life < T.rules.lives && Math.random() < 0.3 ? 'heal' : 'score';
    S.items.push({kind: kind, x: W + 60, high: Math.random() < 0.45, ph: Math.random() * 6.28, got: false});
  }
  function itemY(o) { return (o.high ? GROUND - 205 : GROUND - 70) + Math.sin(o.ph) * 6; }
  function drawItemShape(c, kind, r) {
    if (kind === 'heal') {
      c.fillStyle = '#ff5c8a'; c.beginPath(); c.moveTo(0, r * 0.9);
      c.bezierCurveTo(-r * 1.3, r * 0.1, -r * 0.7, -r * 0.95, 0, -r * 0.3); c.bezierCurveTo(r * 0.7, -r * 0.95, r * 1.3, r * 0.1, 0, r * 0.9); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-r * 0.38, -r * 0.3, r * 0.2, r * 0.13, -0.6, 0, 7); c.fill();
    } else {
      c.fillStyle = '#ffd166'; c.beginPath();
      for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.48 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      c.closePath(); c.fill();
      c.fillStyle = '#5fe3f0'; c.beginPath();
      for (k = 0; k < 10; k++) { a = -Math.PI / 2 + k * Math.PI / 5; q = (k % 2 ? r * 0.48 : r) * 0.7; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      c.closePath(); c.fill();
    }
  }
  function drawItem(o) {
    var it = T.items[o.kind], im = img(it.src), s = 50 * it.size, y = itemY(o);
    ctx.save(); ctx.translate(o.x, y);
    if (it.src) {
      if (im) { var k = s / Math.max(im.naturalWidth, im.naturalHeight); ctx.imageSmoothingEnabled = !T.pixel; ctx.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k); ctx.imageSmoothingEnabled = true; }
    } else drawItemShape(ctx, o.kind, s / 2);
    ctx.restore();
  }
  function takeItems(dx) {
    S.items.forEach(function (o) {
      o.x -= dx; o.ph += 0.06;
      if (o.got || Math.abs(o.x - PCX) > 38) return;
      if (o.high ? S.jumpY < 60 : S.jumpY > 120) return;
      o.got = true;
      var col = ITEM_TYPES[o.kind].color;
      burst(o.x, itemY(o), col, 12);
      if (o.kind === 'heal') { S.life = Math.min(T.rules.lives, S.life + 1); floatText(o.x - 10, itemY(o) - 30, '+1', col); beep(520, 880, 0.16, 'sine'); }
      else { S.score += 50; S.got++; floatText(o.x - 16, itemY(o) - 30, '+50', col); beep(880, 1320, 0.08, 'sine'); }
    });
    S.items = S.items.filter(function (o) { return !o.got && o.x > -60; });
  }
  function success(o) {
    o.done = true; S.ok++; S.combo++;
    var pts = 100 + Math.min(S.combo, 5) * 20;
    S.score += pts;
    burst(o.x + o.w / 2, GROUND - (o.kind === 'crouch' ? 135 : o.kind === 'attack' ? 95 : 50), TYPES[o.kind].color, 14);
    floatText(o.x, GROUND - 190, '+' + pts, TYPES[o.kind].color);
    beep(660, 990, 0.09, 'triangle');
  }
  function fail(o) {
    o.done = true; S.combo = 0;
    if (demo || S.hurtT > 0) return;
    S.life--; S.hurtT = 0.82; S.shake = 12;
    burst(PCX, GROUND - 73, '#ff6b9a', 18);
    floatText(PCX - 40, GROUND - 200, '-1', '#ff9ca9');
    beep(260, 70, 0.3, 'sawtooth');
    if (S.life <= 0) finish(false);
  }
  function collide(o) {
    if (o.done) return;
    if (o.x < PCX + 22 && o.x + o.w > PCX - 21) {
      if (o.kind === 'attack') { if (S.attackT > 0) success(o); else fail(o); }
      else if (o.kind === 'jump') { if (S.jumpY > 55) success(o); else fail(o); }
      else if (o.kind === 'crouch') { if (S.down && S.jumpY < 10) success(o); else fail(o); }
      else { if (S.dodgeT > 0) success(o); else fail(o); }
    }
  }
  function autoplay() {
    var down = false;
    S.obs.forEach(function (o) {
      if (o.done) return;
      var d = o.x - PCX;
      if (o.kind === 'attack' && d < 118) press('attack');
      else if (o.kind === 'jump' && d < 96) press('jump');
      else if (o.kind === 'dodge' && d < 72) press('dodge');
      else if (o.kind === 'crouch' && d < 170) down = true;
    });
    S.down = down;
    var near = S.obs.some(function (o) { return !o.done && o.x - PCX < 300 && o.x - PCX > -60; });
    if (!near) S.items.forEach(function (o) { if (o.high && o.x - PCX < 92 && o.x - PCX > 40) press('jump'); });
  }
  function update(dt) {
    clock += dt;
    if (mode !== 'playing') { if (mode === 'intro') scroll += 40 * dt; return; }
    S.elapsed += dt;
    if (S.elapsed >= T.rules.time) { if (demo) S.elapsed = 0; else { finish(true); return; } }
    if (demo && !hold) autoplay();
    if (hold) { S.down = false; S.jumpY = hold === 'jump' ? 96 : 0; S.jumpV = 0; S.attackT = S.dodgeT = 0; }
    S.attackT = Math.max(0, S.attackT - dt); S.attackCD = Math.max(0, S.attackCD - dt);
    S.dodgeT = Math.max(0, S.dodgeT - dt); S.dodgeCD = Math.max(0, S.dodgeCD - dt);
    S.hurtT = Math.max(0, S.hurtT - dt); S.shake = Math.max(0, S.shake - dt * 26);
    if (S.jumpY > 0 || S.jumpV > 0) {
      S.jumpY += S.jumpV * dt; S.jumpV -= 1650 * dt;
      if (S.jumpY <= 0) { S.jumpY = 0; S.jumpV = 0; burst(PCX, GROUND, 'rgba(255,255,255,.6)', 5); }
    }
    var L = lv(), gf = 0.7 + (T.rules.gap - 1) * 0.15, sf = 0.76 + (T.rules.speed - 1) * 0.12;
    S.spawnIn -= dt;
    if (hold) S.obs.length = S.items.length = 0;
    else if (S.spawnIn <= 0) { spawn(); S.spawnIn = [2.2, 1.95, 1.75][L] * gf + Math.random() * 0.16; S.itemIn = Math.random() < 0.7 ? S.spawnIn / 2 : -1; }
    if (S.itemIn > 0) { S.itemIn -= dt; if (S.itemIn <= 0) spawnItem(); }
    var speed = [302, 330, 360][L] * sf;
    scroll += speed * dt; runDist += speed * dt;
    takeItems(speed * dt);
    S.obs.forEach(function (o) {
      o.x -= speed * dt; o.ph += dt * 3.3;
      if (o.kind === 'attack' && !o.done && S.attackT > 0 && o.x > PCX - 33 && o.x < PCX + 97) success(o);
      collide(o);
    });
    S.obs = S.obs.filter(function (o) { return o.x + o.w > -120 && !(o.done && o.kind === 'attack' && S.attackT > 0) && !(o.kill); });
    S.parts.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt; p.ttl -= dt; });
    S.parts = S.parts.filter(function (p) { return p.ttl > 0; });
    S.texts.forEach(function (x) { x.y -= 38 * dt; x.t -= dt; });
    S.texts = S.texts.filter(function (x) { return x.t > 0; });
    if (L + 1 !== S.level) { S.level = L + 1; if (!demo) floatText(W / 2 - 60, 200, 'LEVEL ' + S.level, '#ffe295'); }
    S.score += dt * 4;
  }

  function chip(x, y, key, label, color) {
    ctx.font = '700 13px system-ui,sans-serif';
    var wl = ctx.measureText(label).width, w = wl + 46, xx = Math.max(8, Math.min(W - w - 8, x - w / 2));
    ctx.fillStyle = 'rgba(14,12,24,.86)'; rr(ctx, xx, y - 24, w, 24, 12); ctx.fill();
    ctx.fillStyle = color; rr(ctx, xx + 3, y - 21, 24, 18, 9); ctx.fill();
    ctx.fillStyle = '#15121d'; ctx.textAlign = 'center'; ctx.fillText(key, xx + 15, y - 7.5);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(label, xx + 33, y - 7.5);
  }
  function drawObstacle(o) {
    var ob = T.obstacles[o.kind], sz = obSize(o.kind), top, bobY = o.kind === 'attack' ? Math.sin(o.ph) * 8 : 0;
    if (o.done && o.kind === 'attack') return;
    if (ob.src) {
      if (!sz.im) return;
      var cx = o.x + o.w / 2, y = o.kind === 'attack' ? GROUND - 95 - sz.h / 2 + bobY : o.kind === 'crouch' ? GROUND - 142 - sz.h / 2 : GROUND - sz.h;
      top = y;
      ctx.save(); ctx.translate(cx, y); if (ob.flip) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = !T.pixel;
      ctx.drawImage(sz.im, -sz.w / 2, 0, sz.w, sz.h);
      ctx.restore(); ctx.imageSmoothingEnabled = true;
    } else {
      ctx.save(); ctx.translate(o.x, GROUND + bobY); ctx.scale(ob.size, ob.size);
      drawOb(ctx, o.kind, TYPES[o.kind].w, o.ph);
      ctx.restore();
      top = o.kind === 'attack' ? GROUND - 126 * ob.size + bobY : o.kind === 'crouch' ? GROUND - 192 * ob.size : GROUND - (o.kind === 'jump' ? 62 : 100) * ob.size;
    }
    if (T.rules.hints && !o.done) chip(o.x + o.w / 2, Math.max(120, top - 10), TYPES[o.kind].key, TYPES[o.kind].act, TYPES[o.kind].color);
  }
  function drawGuides() {
    var ch = T.chars[sel], size = ch ? ch.size : 160;
    function line(y, label, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '700 12px system-ui,sans-serif'; var w = ctx.measureText(label).width + 14;
      ctx.fillStyle = col; rr(ctx, W - w - 12, y - 22, w, 20, 5); ctx.fill();
      ctx.fillStyle = '#10121a'; ctx.textAlign = 'left'; ctx.fillText(label, W - w - 5, y - 8);
    }
    line(GROUND, '땅', '#7df0c0');
    line(GROUND - size, '캐릭터 키', '#ffd166');
    line(GROUND - 142, '숙여야 하는 높이', '#ff7ac0');
  }
  function poseOf() { if (hold) return hold; return S.dodgeT > 0 ? 'dodge' : S.jumpY > 9 ? 'jump' : S.attackT > 0 ? 'attack' : S.down ? 'crouch' : 'idle'; }
  function drawPlayer() {
    if (S.hurtT > 0 && ((S.hurtT * 14) | 0) % 2 === 0) return;
    var pose = poseOf(), ch = T.chars[sel], size = ch ? ch.size : 160, running = mode === 'playing';
    var dx = S.dodgeT > 0 && !hold ? -58 * Math.sin(Math.PI * Math.min(1, (0.68 - S.dodgeT) / 0.68)) : 0;
    var x = PCX + dx, gy = GROUND - S.jumpY;
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.ellipse(x, GROUND + 2, Math.max(16, size * 0.3 - S.jumpY / 5), 7, 0, 0, 7); ctx.fill();
    if (S.dodgeT > 0 && !hold) {
      ctx.fillStyle = alpha(T.bg.accent, 0.5);
      for (var k = 0; k < 3; k++) rr(ctx, x + size * 0.28 + k * 24, gy - size * 0.7 + k * (size * 0.18), 30 - k * 6, 5, 2.5), ctx.fill();
    }
    var entry = ch && (ch.poses[pose] || ch.poses.idle);
    var moving = running && (!hold || hold === 'idle') && S.jumpY <= 0;
    if (ch && ch.run.length > 1 && pose === 'idle' && running) {
      // 달린 거리에 맞춰 그림을 넘겨서 발이 번갈아 나옴
      var n = ch.run.length, fi = Math.floor(runDist / (size * 0.92 / n)) % n, rf = ch.run[fi], rim = rf && img(rf.src);
      if (fi !== runFrame) { if (fi % Math.max(1, Math.round(n / 2)) === 0) step(x - size * 0.12); runFrame = fi; }
      if (rim) {
        var rh = size * ch.runScale, rw = rh * rim.naturalWidth / rim.naturalHeight;
        ctx.save(); ctx.translate(x, gy + ch.foot);
        if (ch.flip) ctx.scale(-1, 1);
        ctx.imageSmoothingEnabled = !T.pixel; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(rim, -rw / 2, -rh, rw, rh);
        ctx.restore(); ctx.imageSmoothingEnabled = true;
        entry = null; ch = {none: 1};
      }
    }
    if (ch && ch.none) { /* 달리기 그림을 그렸음 */ }
    else if (entry) {
      var im = img(entry.src);
      if (im) {
        var idle = ch.poses.idle, rel = 1;
        if (ch.poses[pose] && pose !== 'idle') {
          if (idle && entry.sh && idle.sh && entry.sid === idle.sid) rel = Math.min(1.25, Math.max(0.45, entry.sh / idle.sh));
          if (pose === 'crouch' && rel > 0.88) rel = 0.72;
        }
        var h = size * rel, w = h * im.naturalWidth / im.naturalHeight;
        var bob = running && pose === 'idle' ? Math.abs(Math.sin(clock * 11)) * -4 : 0;
        ctx.save(); ctx.translate(x, gy + ch.foot + bob);
        if (running && pose === 'idle') ctx.rotate(Math.sin(clock * 11) * 0.025);
        if (ch.flip) ctx.scale(-1, 1);
        ctx.imageSmoothingEnabled = !T.pixel; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(im, -w / 2, -h, w, h);
        ctx.restore(); ctx.imageSmoothingEnabled = true;
      }
    } else drawHero(ctx, pose, running ? clock : 0.35, x, gy, size / 150, false);
    if (S.attackT > 0 && !hold) {
      var p = 1 - S.attackT / 0.38;
      ctx.save(); ctx.translate(x + size * 0.12, gy - size * 0.5);
      ctx.strokeStyle = alpha(T.bg.accent, 0.85 * (1 - p)); ctx.lineWidth = 12 * (1 - p) + 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, size * 0.62, -1.15 + p * 0.5, 0.2 + p * 0.9); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + 0.9 * (1 - p) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, size * 0.62, -1.0 + p * 0.5, 0.1 + p * 0.9); ctx.stroke();
      ctx.restore();
    }
  }
  function pill(x, y, w, h) { ctx.fillStyle = 'rgba(14,12,24,.72)'; rr(ctx, x, y, w, h, h / 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.stroke(); }
  function heart(x, y, s, on) {
    ctx.fillStyle = on ? '#ff6f9c' : 'rgba(255,255,255,.2)';
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.25, y + s * 0.1, x - s * 0.7, y - s * 0.75, x, y - s * 0.15);
    ctx.bezierCurveTo(x + s * 0.7, y - s * 0.75, x + s * 1.25, y + s * 0.1, x, y + s * 0.9);
    ctx.fill();
  }
  function hud() {
    var n = T.rules.lives, lw = 24 + n * 26;
    ctx.textBaseline = 'alphabetic';
    pill(18, 16, lw, 40);
    for (var k = 0; k < n; k++) heart(18 + 25 + k * 26, 34, 10, k < S.life);
    pill(26 + lw, 16, 150, 40);
    ctx.font = '700 12px system-ui,sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.66)'; ctx.textAlign = 'left'; ctx.fillText('점수', 44 + lw, 41);
    ctx.font = '800 20px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText(String(Math.floor(S.score)), 160 + lw, 43);
    pill(W - 18 - 250, 16, 250, 40);
    ctx.font = '700 12px system-ui,sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.66)'; ctx.textAlign = 'left'; ctx.fillText('LEVEL ' + (lv() + 1), W - 250, 41);
    ctx.fillStyle = 'rgba(255,255,255,.16)'; rr(ctx, W - 186, 33, 104, 6, 3); ctx.fill();
    ctx.fillStyle = T.bg.accent; rr(ctx, W - 186, 33, Math.max(6, 104 * Math.min(1, S.elapsed / T.rules.time)), 6, 3); ctx.fill();
    ctx.font = '800 18px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'right';
    ctx.fillText(Math.max(0, Math.ceil(T.rules.time - S.elapsed)) + '초', W - 34, 42);
    if (S.combo >= 2) { ctx.textAlign = 'left'; ctx.font = '800 16px system-ui,sans-serif'; ctx.fillStyle = '#ffdc8e'; ctx.fillText(S.combo + ' COMBO', 20, 82); }
    if (demo) {
      ctx.font = '700 12px system-ui,sans-serif'; ctx.textAlign = 'center';
      var tag = hold ? '포즈 확인' : '자동 시연', w = ctx.measureText(tag).width + 24;
      ctx.fillStyle = 'rgba(14,12,24,.72)'; rr(ctx, W / 2 - w / 2, 22, w, 26, 13); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(tag, W / 2, 39.5);
    }
    ctx.textAlign = 'left';
  }
  function draw() {
    ctx.save(); ctx.clearRect(0, 0, W, H);
    if (S.shake > 0) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
    background(clock, scroll);
    if (mode === 'playing') {
      // 땅이 빠르게 지나가는 느낌을 주는 줄
      for (var gk = 0; gk < 7; gk++) {
        var gyy = GROUND + 14 + gk * 15, gsp = 1 + gk * 0.09, gx = W + 200 - wrapX(scroll * gsp + gk * 331, W + 400);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.05 + gk * 0.012) + ')'; rr(ctx, gx, gyy, 70 + gk * 22, 3 + gk * 0.5, 2); ctx.fill();
      }
    }
    S.obs.forEach(drawObstacle);
    S.items.forEach(drawItem);
    drawPlayer();
    if (guides) drawGuides();
    S.parts.forEach(function (p) { ctx.globalAlpha = Math.min(1, p.ttl / 0.45); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.size, p.size); });
    ctx.globalAlpha = 1;
    S.texts.forEach(function (x) {
      ctx.globalAlpha = Math.min(1, x.t); ctx.font = '800 20px system-ui,sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(14,12,24,.7)'; ctx.strokeText(x.text, x.x, x.y);
      ctx.fillStyle = x.color; ctx.fillText(x.text, x.x, x.y);
    });
    ctx.globalAlpha = 1;
    hud();
    ctx.restore();
  }
  function loop(t) {
    if (dead) return;
    var dt = Math.min(0.045, (t - last) / 1000 || 0.016);
    last = t; update(dt); draw();
    raf = requestAnimationFrame(loop);
  }

  /* ---------- 창 ---------- */
  function charThumb(ch) {
    if (ch && ch.poses.idle) return ch.poses.idle.src;
    return thumb('pose', 'idle').toDataURL();
  }
  function buildDialog() {
    elPick.textContent = ''; elGuide.textContent = '';
    T.chars.forEach(function (ch, idx) {
      var b = mk('button'), im = mk('img');
      b.type = 'button'; im.alt = ''; im.src = charThumb(ch);
      b.setAttribute('aria-pressed', String(idx === sel));
      b.appendChild(im); b.appendChild(mk('span', '', ch.name));
      b.addEventListener('click', function () {
        sel = idx;
        Array.prototype.forEach.call(elPick.children, function (c, j) { c.setAttribute('aria-pressed', String(j === idx)); });
      });
      elPick.appendChild(b);
    });
    ORDER.forEach(function (k) {
      var d = mk('div');
      d.style.setProperty('--c', TYPES[k].color);
      d.appendChild(mk('b', '', TYPES[k].key + ' ' + TYPES[k].act));
      d.appendChild(mk('span', '', T.obstacles[k].name));
      elGuide.appendChild(d);
    });
  }
  function show(hint, title, desc, button) {
    elHint.textContent = hint; elTitle.textContent = title; elDesc.textContent = desc; startBtn.textContent = button;
    elPick.hidden = mode === 'paused' || T.chars.length < 2;
    elGuide.hidden = mode !== 'intro';
    ov.hidden = false;
  }
  function showIntro() { show('READY', T.title, T.subtitle + (T.author ? '\n만든 사람 · ' + T.author : ''), '게임 시작'); }
  function best() { try { return +(localStorage.getItem('rg-best:' + T.title) || 0); } catch (e) { return 0; } }
  function finish(won) {
    mode = won ? 'won' : 'lost';
    var sc = Math.floor(S.score), b = best();
    if (sc > b) { b = sc; try { localStorage.setItem('rg-best:' + T.title, sc); } catch (e) {} }
    beep(won ? 520 : 200, won ? 1040 : 80, 0.4, 'triangle');
    show(won ? 'CLEAR' : 'GAME OVER', won ? T.text.win : T.text.lose, '점수 ' + sc + ' · 넘긴 장애물 ' + S.ok + '개' + (T.items.on ? ' · ' + T.items.score.name + ' ' + S.got + '개' : '') + '\n최고 점수 ' + b, '다시 시작');
  }
  function start() { S = fresh(); mode = 'playing'; ov.hidden = true; pauseBtn.textContent = '일시정지'; last = performance.now(); }
  function togglePause() {
    if (demo) return;
    if (mode === 'playing') { mode = 'paused'; S.down = false; show('PAUSE', '일시정지', '', '계속하기'); pauseBtn.textContent = '계속하기'; }
    else if (mode === 'paused') { mode = 'playing'; ov.hidden = true; pauseBtn.textContent = '일시정지'; last = performance.now(); }
  }
  startBtn.addEventListener('click', function () { if (mode === 'paused') togglePause(); else start(); });
  pauseBtn.addEventListener('click', togglePause);
  soundBtn.addEventListener('click', function () { muted = !muted; soundBtn.textContent = muted ? '소리 꺼짐' : '소리 켜짐'; });

  function typing(e) { var g = e.target, n = g && g.tagName; return n === 'INPUT' || n === 'TEXTAREA' || n === 'SELECT' || (g && g.isContentEditable); }
  function kd(e) {
    if (typing(e) || demo) return;
    var a = KEYS[e.code];
    if (a && mode === 'playing') { e.preventDefault(); if (!e.repeat || a === 'crouch') { press(a); ctrlBtns[a].classList.add('on'); } return; }
    var ae = document.activeElement;
    if (e.code === 'Enter' && mode !== 'playing' && !(ae && ae.tagName === 'BUTTON')) startBtn.click();
    if (e.code === 'Escape' && (mode === 'playing' || mode === 'paused')) togglePause();
  }
  function ku(e) { var a = KEYS[e.code]; if (a) { release(a); ctrlBtns[a].classList.remove('on'); } }
  function blur() { S.down = false; if (mode === 'playing' && !demo) togglePause(); }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur);

  function apply() {
    wrap.style.setProperty('--ac', T.bg.accent);
    if (head) { head.firstChild.textContent = T.title; head.lastChild.textContent = T.subtitle + (T.author ? ' · 만든 사람 ' + T.author : ''); document.title = T.title; }
    soundBtn.textContent = muted ? '소리 꺼짐' : '소리 켜짐';
    soundBtn.style.display = T.sound ? '' : 'none';
    if (sel >= T.chars.length) sel = 0;
    buildDialog();
    if (mode === 'intro') showIntro();
    bar.style.display = demo ? 'none' : '';
  }
  function setDemo(on) {
    demo = !!on; hold = null; S = fresh();
    if (demo) { mode = 'playing'; ov.hidden = true; }
    else { mode = 'intro'; }
    apply();
  }
  apply();
  if (demo) setDemo(true);
  last = performance.now();
  raf = requestAnimationFrame(loop);

  return {
    setTheme: function (t) { T = normalize(t); if (S.life > T.rules.lives) S.life = T.rules.lives; apply(); },
    setDemo: setDemo,
    select: function (idx) { sel = Math.max(0, Math.min(T.chars.length - 1, idx | 0)); buildDialog(); },
    hold: function (pose) { hold = pose || null; S = fresh(); },
    guides: function (on) { guides = !!on; },
    snapshot: function () {
      var c = document.createElement('canvas'); c.width = 480; c.height = 270;
      c.getContext('2d').drawImage(cv, 0, 0, 480, 270);
      try { return c.toDataURL('image/jpeg', 0.8); } catch (e) { return ''; }
    },
    normalize: normalize,
    thumb: thumb,
    itemTypes: ITEM_TYPES,
    types: TYPES,
    destroy: function () {
      dead = true; cancelAnimationFrame(raf);
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur);
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }
  };
};
