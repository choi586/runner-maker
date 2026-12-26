/* 편집기: 왼쪽 단계, 가운데 무대, 오른쪽 속성 */
(function () {
  'use strict';
  var A = window.App, el = A.el, POSES = A.POSES, OBS = A.OBS, ITEMS = A.ITEMS;
  var STEPS = [['info', '기본 정보', 'type'], ['chars', '캐릭터', 'user'], ['obs', '장애물', 'alert'], ['items', '아이템', 'star'], ['bg', '배경', 'image'], ['rules', '규칙', 'sliders'], ['out', '내보내기', 'download']];
  var live = null;

  A.leaveEditor = function () { var p = live ? live.close() : null; live = null; return Promise.resolve(p); };

  A.viewEditor = function (root, id) {
    A.store.get(id).then(function (rec) {
      if (!rec) { location.hash = '#/'; return; }
      open(root, rec);
    }, function () { location.hash = '#/'; });
  };

  function open(root, rec) {
    var stageEl = el('div', {id: 'preview'});
    var game = window.RunnerEngine(stageEl, rec.theme, {demo: true});
    var TYPES = game.types;
    var P = game.normalize(rec.theme), cur = 'chars', curChar = 0, view = 'demo', holdPose = 'idle';
    var hist = [A.clone(P)], hi = 0, histT, saveT, closed = false;

    /* ---------- 틀 ---------- */
    var titleIn = el('input', {class: 'ed-title', maxlength: 40, 'aria-label': '게임 이름'});
    var savedEl = el('span', {class: 'saved'}), undoBtn = A.btn('ghost icon', 'undo', '', undo, '되돌리기 (⌘Z)'), redoBtn = A.btn('ghost icon', 'redo', '', redo, '다시 실행 (⇧⌘Z)');
    var stepsEl = el('nav', {class: 'steps', 'aria-label': '편집 단계'}), insp = el('aside', {class: 'insp'}), poseBar = el('div', {class: 'pose-bar'});
    var progEl = el('div', {class: 'prog'});
    var guideChk = el('input', {type: 'checkbox'});
    guideChk.addEventListener('change', function () { game.guides(guideChk.checked); });
    var modeSeg = el('div', {class: 'seg'}, [['demo', '자동 시연'], ['play', '직접 플레이'], ['pose', '포즈 확인']].map(function (m) {
      return el('button', {type: 'button', 'aria-pressed': String(m[0] === view), text: m[1], onclick: function () { setView(m[0]); this.blur(); }});
    }));
    titleIn.value = P.title;
    titleIn.addEventListener('input', function () { P.title = titleIn.value; commit(cur === 'info'); });
    root.append(
      el('header', {class: 'edbar'},
        el('a', {class: 'btn ghost', href: '#/'}, A.icon('back'), '프로젝트'),
        el('span', {class: 'sep'}), titleIn, savedEl,
        el('span', {class: 'grow'}), undoBtn, redoBtn, el('span', {class: 'sep'}),
        el('a', {class: 'btn ghost', href: '#/guide', target: '_blank', rel: 'noopener'}, A.icon('book'), '가이드'),
        A.btn('primary', 'download', '게임 내려받기', exportGame)),
      el('div', {class: 'ed'},
        el('div', {class: 'ed-left'}, stepsEl, progEl),
        el('main', {class: 'stage'},
          el('div', {class: 'stage-bar'}, modeSeg, poseBar, el('span', {class: 'grow'}), el('label', {class: 'chk mini'}, guideChk, '기준선')),
          el('div', {class: 'stage-body'}, stageEl)),
        insp));

    function setView(v) {
      view = v;
      Array.prototype.forEach.call(modeSeg.children, function (b, i) { b.setAttribute('aria-pressed', String(['demo', 'play', 'pose'][i] === v)); });
      game.setDemo(v !== 'play'); game.select(curChar);
      game.hold(v === 'pose' ? holdPose : null);
      poseBar.textContent = '';
      if (v === 'pose') POSES.forEach(function (p) {
        poseBar.append(el('button', {class: 'chip', type: 'button', 'aria-pressed': String(p[0] === holdPose), text: p[1], onclick: function () { holdPose = p[0]; setView('pose'); }}));
      });
    }

    /* ---------- 저장, 되돌리기 ---------- */
    function persist() {
      clearTimeout(saveT);
      savedEl.textContent = '저장 중…';
      saveT = setTimeout(function () {
        if (closed) return;
        rec.theme = P; rec.name = P.title; rec.thumb = game.snapshot() || rec.thumb;
        A.store.put(rec).then(function () { savedEl.textContent = '저장됨'; }, function () { savedEl.textContent = '저장 실패'; });
      }, 600);
    }
    function refresh(structural) {
      game.setTheme(P); game.select(curChar);
      if (document.activeElement !== titleIn) titleIn.value = P.title;
      drawSteps();
      if (structural) render();
      undoBtn.disabled = hi <= 0; redoBtn.disabled = hi >= hist.length - 1;
    }
    function commit(structural) {
      refresh(structural); persist();
      clearTimeout(histT);
      histT = setTimeout(function () {
        hist.splice(hi + 1); hist.push(A.clone(P)); hi = hist.length - 1;
        if (hist.length > 40) { hist.shift(); hi--; }
        undoBtn.disabled = hi <= 0; redoBtn.disabled = true;
      }, 450);
    }
    function undo() { if (hi > 0) { hi--; P = A.clone(hist[hi]); refresh(true); persist(); } }
    function redo() { if (hi < hist.length - 1) { hi++; P = A.clone(hist[hi]); refresh(true); persist(); } }
    function keys(e) {
      var g = e.target, n = g && g.tagName;
      if (n === 'INPUT' && g.type !== 'range' && g.type !== 'checkbox' || n === 'TEXTAREA' || n === 'SELECT') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    }
    document.addEventListener('keydown', keys);

    /* ---------- 입력 부품 ---------- */
    function field(label, control, hint) { return el('label', {class: 'f'}, el('span', {class: 'f-l', text: label}), control); }
    function text(obj, key, max, multi) {
      var i = el(multi ? 'textarea' : 'input', {class: 'in', maxlength: max});
      if (!multi) i.type = 'text';
      i.value = obj[key] || '';
      i.addEventListener('input', function () { obj[key] = i.value; commit(); });
      return i;
    }
    function range(obj, key, min, max, step, fmt) {
      var i = el('input', {type: 'range', min: min, max: max, step: step}), o = el('output');
      i.value = obj[key];
      function show() { o.textContent = fmt ? fmt(+i.value) : i.value; }
      show();
      i.addEventListener('input', function () { obj[key] = +i.value; show(); commit(); });
      return el('div', {class: 'rng'}, i, o);
    }
    function check(obj, key, label, structural) {
      var i = el('input', {type: 'checkbox'});
      i.checked = !!obj[key];
      i.addEventListener('change', function () { obj[key] = i.checked; commit(structural); });
      return el('label', {class: 'chk'}, i, label);
    }
    function color(obj, key, label) {
      var i = el('input', {type: 'color'});
      i.value = obj[key];
      i.addEventListener('input', function () { obj[key] = i.value; commit(); });
      return el('label', {class: 'col'}, i, label);
    }
    function head(title, lead, action) { return el('div', {class: 'sec-head'}, el('div', null, el('h2', {text: title})), action || null); }
    function group(title) {
      var g = el('section', {class: 'group'}, title ? el('h3', {text: title}) : null);
      for (var i = 1; i < arguments.length; i++) if (arguments[i]) g.append(arguments[i]);
      return g;
    }
    function drop(node, onFile) {
      node.addEventListener('dragover', function (e) { e.preventDefault(); node.classList.add('over'); });
      node.addEventListener('dragleave', function () { node.classList.remove('over'); });
      node.addEventListener('drop', function (e) {
        e.preventDefault(); node.classList.remove('over');
        var f = e.dataTransfer.files[0];
        if (A.isImage(f)) onFile(f); else A.toast('그림 파일만 넣을 수 있습니다.');
      });
    }
    // 그림 한 칸
    function tile(o) {
      var canEdit = !!(o.src && o.onEdit), thumb = el('div', {class: 'tile-thumb checker', title: canEdit ? '눌러서 다듬기' : '눌러서 그림 넣기'});
      if (o.src) thumb.append(el('img', {src: o.src, alt: ''})); else thumb.append(el('span', {class: 'tile-empty', text: '없음'}));
      if (o.onReset) thumb.append(el('button', {class: 'tile-x', type: 'button', title: o.resetTitle || '견본으로 되돌리기', onclick: function (e) { e.stopPropagation(); o.onReset(); }}, A.icon(o.resetIcon || 'reset')));
      if (canEdit) thumb.append(el('button', {class: 'tile-x tile-up', type: 'button', title: '다른 그림으로 바꾸기', onclick: function (e) { e.stopPropagation(); A.pickFile('image/*', o.onFile); }}, A.icon('upload')));
      thumb.addEventListener('click', function () { if (canEdit) o.onEdit(); else A.pickFile('image/*', o.onFile); });
      drop(thumb, o.onFile);
      return el('div', {class: 'tile'}, thumb, o.name ? el('div', {class: 'tile-name', text: o.name}) : null,
        o.name ? el('div', {class: 'tile-sub' + (o.mine ? ' mine' : ''), text: o.mine ? '내 그림' : o.src ? '견본' : '비어 있음'}) : null);
    }
    // 이미 넣은 그림 한 장을 누끼 편집 창으로 열기
    function editImage(src, title, onFile, save) {
      A.importSheet(src, {title: title + ' 다듬기', slots: [['x', title]], edit: true, maxH: 400,
        replace: function () { A.pickFile('image/*', onFile); }, done: function (res) { save(res.x.src); commit(true); }});
    }
    function dropzone(title, sub, onFile) {
      var z = el('button', {class: 'dropzone', type: 'button', onclick: function () { A.pickFile('image/*', onFile); }},
        A.icon('upload'), el('b', {text: title}), el('span', {text: sub}));
      drop(z, onFile);
      return z;
    }
    function guideLink(kind) { return el('a', {class: 'link', href: '#/guide/' + kind, target: '_blank', rel: 'noopener'}, A.icon('ruler'), '만드는 법'); }

    /* ---------- 단계 목록 ---------- */
    function mineCount() {
      var best = 0;
      P.chars.forEach(function (c) { var n = POSES.filter(function (p) { var q = c.poses[p[0]]; return q && !q.sample; }).length; if (n > best) best = n; });
      var ob = OBS.filter(function (k) { return P.obstacles[k].src && !P.obstacles[k].sample; }).length;
      var it = ITEMS.filter(function (k) { return P.items[k[0]].src && !P.items[k[0]].sample; }).length;
      var bg = P.bg.src && !P.bg.sample ? 1 : 0;
      return {chars: best, obs: ob, items: it, bg: bg, total: best + ob + it + bg};
    }
    function drawSteps() {
      var m = mineCount(), meta = {
        info: P.author || '',
        chars: P.chars.length + '명' + (P.chars.some(function (c) { return c.run.length < 2; }) ? ' · 달리기 없음' : ''),
        obs: '내 그림 ' + m.obs + '/4',
        items: P.items.on ? '내 그림 ' + m.items + '/2' : '끔',
        bg: m.bg ? '내 그림' : '견본',
        rules: P.rules.time + '초 · 목숨 ' + P.rules.lives,
        out: ''
      };
      stepsEl.textContent = '';
      STEPS.forEach(function (s) {
        stepsEl.append(el('button', {type: 'button', 'aria-current': String(s[0] === cur), onclick: function () { cur = s[0]; drawSteps(); insp.scrollTop = 0; render(); }},
          A.icon(s[2]), el('span', {class: 'st-name', text: s[1]}), el('span', {class: 'st-meta', text: meta[s[0]]})));
      });
      progEl.textContent = '';
      progEl.append(el('div', {class: 'prog-top'}, el('span', {text: '내 그림'}), el('b', {text: m.total + ' / 12'})),
        el('div', {class: 'prog-bar'}, el('i', {style: 'width:' + (m.total / 12 * 100) + '%'})));
    }

    /* ---------- 단계별 속성 ---------- */
    function newChar(res) {
      var poses = {};
      POSES.forEach(function (p) { poses[p[0]] = res[p[0]] || null; });
      P.chars.push({id: 'c' + Date.now(), name: '캐릭터 ' + (P.chars.length + 1), size: 172, foot: 0, flip: false, poses: poses, run: [], runScale: 1});
      curChar = P.chars.length - 1;
    }
    function charSheet(file, idx) {
      A.importSheet(file, {title: '캐릭터 시트 가져오기', slots: POSES, minH: 200, done: function (res) {
        var n = Object.keys(res).length;
        if (idx == null) {
          // 견본 캐릭터만 있을 때는 그 자리를 바꿈
          if (P.chars.length === 1 && POSES.every(function (p) { var q = P.chars[0].poses[p[0]]; return !q || q.sample; })) {
            POSES.forEach(function (p) { P.chars[0].poses[p[0]] = res[p[0]] || null; });
            P.chars[0].name = '내 캐릭터'; P.chars[0].run = []; P.chars[0].runScale = 1; curChar = 0;
          } else newChar(res);
        } else Object.keys(res).forEach(function (k) { P.chars[idx].poses[k] = res[k]; });
        commit(true); A.toast('포즈 ' + n + '개를 넣었습니다.');
      }});
    }
    var VIEWS = {
      info: function (box) {
        box.append(head('기본 정보', '시작 화면과 끝 화면에 나오는 글입니다.'),
          group(null, field('게임 이름', text(P, 'title', 40)), field('시작 화면 설명', text(P, 'subtitle', 120, true)), field('만든 사람', text(P, 'author', 24), '시작 화면에 나옵니다. 비워 두면 나오지 않습니다.')),
          group('끝 화면', el('div', {class: 'row2'}, field('성공했을 때', text(P.text, 'win', 30)), field('실패했을 때', text(P.text, 'lose', 30)))));
      },
      chars: function (box) {
        if (curChar >= P.chars.length) curChar = Math.max(0, P.chars.length - 1);
        var ch = P.chars[curChar];
        box.append(head('캐릭터', '시트 한 장에 포즈 5개를 그려서 올립니다.', guideLink('chars')),
          dropzone('캐릭터 시트 올리기', '포즈 5개 한 장', function (f) { charSheet(f, null); }));
        box.append(group('캐릭터 목록', el('div', {class: 'chars'}, P.chars.map(function (c, i) {
          return el('span', {class: 'char-wrap'},
            el('button', {class: 'char-chip', type: 'button', 'aria-pressed': String(i === curChar), onclick: function () { curChar = i; game.select(i); render(); }},
              c.poses.idle ? el('img', {src: c.poses.idle.src, alt: ''}) : el('span', {class: 'ph'}), el('span', {text: c.name})),
            P.chars.length > 1 ? el('button', {class: 'char-x', type: 'button', title: '‘' + c.name + '’ 지우기', onclick: function () {
              if (!confirm('‘' + c.name + '’ 캐릭터를 지울까요?')) return;
              P.chars.splice(i, 1);
              curChar = Math.max(0, Math.min(P.chars.length - 1, i < curChar ? curChar - 1 : curChar)); commit(true);
            }}, A.icon('x')) : null);
        }))));
        if (!ch) return;
        var nameIn = text(ch, 'name', 16);
        nameIn.addEventListener('change', function () { render(); });
        box.append(group('선택한 캐릭터', field('이름', nameIn),
          el('div', {class: 'tiles'}, POSES.map(function (p) {
            var q = ch.poses[p[0]];
            return tile({src: q && q.src, name: p[1], mine: !!q && !q.sample,
              onFile: function (f) { A.importSheet(f, {title: p[1] + ' 포즈 그림 넣기', slots: [p], minH: 200, done: function (res) { ch.poses[p[0]] = {src: res[p[0]].src, sh: 0, sid: 0}; commit(true); }}); },
              onEdit: function () { editImage(q.src, p[1] + ' 포즈', this.onFile, function (s) { q.src = s; q.sample = false; }); },
              onReset: q && p[0] !== 'idle' ? function () { ch.poses[p[0]] = null; commit(true); } : null, resetTitle: '빼기', resetIcon: 'x'});
          })),
          el('div', {style: 'height:12px'}),
          el('div', {class: 'btn-row'},
            A.btn('', 'upload', '이 캐릭터에 시트 다시 올리기', function () { A.pickFile('image/*', function (f) { charSheet(f, curChar); }); }),
            P.chars.length > 1 ? A.btn('danger', 'trash', '삭제', function () {
              if (!confirm('‘' + ch.name + '’ 캐릭터를 지울까요?')) return;
              P.chars.splice(curChar, 1); curChar = Math.max(0, curChar - 1); commit(true);
            }) : null)));
        var mineRun = ch.run.length > 1 && !ch.run[0].sample;
        box.append(group('달리기 동작', el('div', {style: 'margin:-4px 0 10px'}, guideLink('run')),
          ch.run.length > 1 ? el('div', {class: 'frames'}, ch.run.map(function (f, i) { return el('button', {class: 'frame checker', type: 'button', title: '눌러서 다듬기', onclick: function () { editImage(f.src, '달리기 ' + (i + 1) + '번', function () {}, function (s) { f.src = s; f.sample = false; }); }}, el('img', {src: f.src, alt: ''}), el('span', {text: String(i + 1)})); })) :
            el('div', {class: 'note warn'}, '달리기 그림 없음'),
          el('div', {style: 'height:12px'}),
          el('div', {class: 'btn-row'},
            A.btn(ch.run.length > 1 ? '' : 'primary', 'upload', '달리기 시트 올리기', function () {
              A.pickFile('image/*', function (f) {
                A.importSheet(f, {title: '달리기 시트 가져오기', slots: A.RUN, frames: true, minH: 200, done: function (res) {
                  ch.run = A.RUN.map(function (r) { return res[r[0]]; }).filter(Boolean).map(function (r) { return {src: r.src}; });
                  ch.runScale = 1; commit(true); A.toast('달리기 그림 ' + ch.run.length + '장을 넣었습니다.');
                }});
              });
            }),
            mineRun ? A.btn('danger', 'trash', '빼기', function () { ch.run = []; commit(true); }) : null),
          ch.run.length > 1 ? el('div', {style: 'margin-top:12px'}, field('달리기 그림 크기', range(ch, 'runScale', 0.6, 1.6, 0.02, function (v) { return Math.round(v * 100) + '%'; }), '다른 포즈와 키가 다르면 맞춥니다.')) : null));
        box.append(group('크기와 위치',
          field('키', range(ch, 'size', 90, 240, 2, function (v) { return v + 'px'; })),
          field('발 높이', range(ch, 'foot', -40, 40, 1, function (v) { return (v > 0 ? '+' : '') + v; }), '‘포즈 확인’과 ‘기준선’을 켜고 땅 줄에 맞춥니다.'),
          check(ch, 'flip', '좌우 뒤집기'), check(P, 'pixel', '픽셀 그림')));
      },
      obs: function (box) {
        box.append(head('장애물', '넘기는 동작마다 하나씩, 4개입니다.', guideLink('obs')),
          dropzone('장애물 시트 올리기', '4개 한 장', function (f) {
            A.importSheet(f, {title: '장애물 시트 가져오기', slots: OBS.map(function (k) { return [k, TYPES[k].act + '용']; }), minH: 120, maxH: 220, done: function (res) {
              Object.keys(res).forEach(function (k) { P.obstacles[k].src = res[k].src; P.obstacles[k].sample = false; P.obstacles[k].flip = false; });
              commit(true);
            }});
          }));
        OBS.forEach(function (k) {
          var o = P.obstacles[k], tp = TYPES[k];
          box.append(el('div', {class: 'card'},
            el('div', {class: 'card-head'}, el('i', {class: 'dot', style: 'background:' + tp.color}), el('b', {text: tp.act + '용'}), el('kbd', {text: tp.key})),
            el('div', {class: 'ob'},
              tile({src: o.src, mine: !o.sample,
                onFile: function (f) { A.importSheet(f, {title: tp.act + '용 장애물 그림 넣기', slots: [[k, tp.act + '용']], minH: 120, maxH: 220, done: function (res) { o.src = res[k].src; o.sample = false; o.flip = false; commit(true); }}); },
                onEdit: function () { editImage(o.src, tp.act + '용 장애물', this.onFile, function (s) { o.src = s; o.sample = false; }); },
                onReset: o.sample ? null : function () { var d = A.sampleTheme().obstacles[k]; o.src = d.src; o.sample = true; o.flip = d.flip; commit(true); }}),
              el('div', null, field('이름', text(o, 'name', 12)),
                field('크기', range(o, 'size', 0.5, 1.8, 0.05, function (v) { return Math.round(v * 100) + '%'; })),
                check(o, 'flip', '좌우 뒤집기')))));
        });
      },
      items: function (box) {
        box.append(head('아이템', '장애물 사이에 나옵니다.', guideLink('items')), group(null, check(P.items, 'on', '아이템 나오게 하기', true)));
        if (!P.items.on) return;
        box.append(dropzone('아이템 시트 올리기', '2개 한 장', function (f) {
          A.importSheet(f, {title: '아이템 시트 가져오기', slots: ITEMS, minH: 100, maxH: 160, done: function (res) {
            Object.keys(res).forEach(function (k) { P.items[k].src = res[k].src; P.items[k].sample = false; });
            commit(true);
          }});
        }));
        ITEMS.forEach(function (it) {
          var k = it[0], o = P.items[k];
          box.append(el('div', {class: 'card'},
            el('div', {class: 'card-head'}, el('i', {class: 'dot', style: 'background:' + game.itemTypes[k].color}), el('b', {text: it[1]}), el('span', {text: k === 'score' ? '+50점' : '목숨 +1'})),
            el('div', {class: 'ob'},
              tile({src: o.src, mine: !o.sample,
                onFile: function (f) { A.importSheet(f, {title: it[1] + ' 그림 넣기', slots: [it], minH: 100, maxH: 160, done: function (res) { o.src = res[k].src; o.sample = false; commit(true); }}); },
                onEdit: function () { editImage(o.src, it[1], this.onFile, function (s) { o.src = s; o.sample = false; }); },
                onReset: o.sample ? null : function () { o.src = A.sampleItem(k); o.sample = true; commit(true); }}),
              el('div', null, field('이름', text(o, 'name', 12)), field('크기', range(o, 'size', 0.5, 1.8, 0.05, function (v) { return Math.round(v * 100) + '%'; }))))));
        });
      },
      bg: function (box) {
        function setBg(file) {
          if (!A.isImage(file)) return A.toast('그림 파일만 넣을 수 있습니다.');
          Imaging.load(file).then(function (im) {
            var k = Math.min(1, 1080 / im.naturalHeight), c = Imaging.canvas(Math.round(im.naturalWidth * k), Math.round(im.naturalHeight * k));
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            P.bg.src = c.toDataURL('image/jpeg', 0.86); P.bg.sample = false; P.bg.sampleId = ''; P.bg.showGround = false; commit(true);
          }, function () { A.toast('이 그림은 열 수 없습니다.'); });
        }
        box.append(head('배경', '가로로 긴 그림 한 장이 옆으로 이어져 흐릅니다.', guideLink('bg')),
          dropzone('배경 그림 올리기', '16:9 한 장', setBg));
        box.append(group('견본 배경', el('div', {class: 'swatches'}, window.SAMPLES.bgs.map(function (b, i) {
          return el('button', {class: 'swatch', type: 'button', 'aria-pressed': String(P.bg.sample && P.bg.sampleId === b.id), onclick: function () { P.bg = A.sampleBg(i); commit(true); }},
            el('img', {src: 'assets/sample/' + b.thumb, alt: ''}), el('span', {text: b.name}));
        }))));
        if (P.bg.src && !P.bg.sample) box.append(group('내 배경', el('div', {class: 'ob'},
          tile({src: P.bg.src, mine: true, onFile: setBg, onReset: function () { P.bg = A.sampleBg(0); commit(true); }}),
          el('div'))));
        box.append(group('땅',
          check(P.bg, 'split', '땅 빠르게 흐르기'),
          check(P.bg, 'showGround', '땅을 색으로 덮기')),
          group('색', el('div', {class: 'colors'}, color(P.bg, 'accent', '강조색'), color(P.bg, 'ground', '땅 띠'), color(P.bg, 'sky1', '하늘 위'), color(P.bg, 'sky2', '하늘 아래'))));
      },
      rules: function (box) {
        box.append(head('규칙', '난이도를 정합니다.'),
          group(null,
            field('버티는 시간', range(P.rules, 'time', 20, 180, 5, function (v) { return v + '초'; })),
            field('목숨', range(P.rules, 'lives', 1, 5, 1, function (v) { return v + '개'; })),
            field('빠르기', range(P.rules, 'speed', 1, 5, 1, function (v) { return ['아주 느림', '느림', '보통', '빠름', '아주 빠름'][v - 1]; })),
            field('장애물 간격', range(P.rules, 'gap', 1, 5, 1, function (v) { return ['아주 좁게', '좁게', '보통', '넓게', '아주 넓게'][v - 1]; }))),
          group('도움', check(P.rules, 'hints', '누를 키 보여 주기'), check(P, 'sound', '소리')));
      },
      out: function (box) {
        var m = mineCount(), items = [], sizeEl = el('span', {text: '크기 계산 중…'});
        P.chars.forEach(function (c) {
          var n = POSES.filter(function (p) { return c.poses[p[0]]; }).length;
          items.push([n === 5, c.name, '포즈 ' + n + '/5']);
          items.push([c.run.length > 1, c.name + ' 달리기', c.run.length > 1 ? c.run.length + '장' : '없음']);
        });
        items.push([m.obs === 4, '장애물', '내 그림 ' + m.obs + '/4']);
        items.push([!P.items.on || m.items === 2, '아이템', !P.items.on ? '끔' : '내 그림 ' + m.items + '/2']);
        items.push([!!m.bg, '배경', m.bg ? '내 그림' : '견본']);
        items.push([!!P.author, '만든 사람', P.author || '없음']);
        box.append(head('내보내기', '게임을 파일 하나로 받습니다.'),
          group('확인', el('ul', {class: 'checks'}, items.map(function (it) { return el('li', null, el('i', {class: it[0] ? 'ok' : 'info'}, A.icon(it[0] ? 'check' : 'alert')), el('div', null, it[1], el('span', {text: it[2]}))); }))),
          shareBox(),
          group('게임 파일', A.btn('block lg', 'download', '게임 내려받기 (.html)', exportGame),
            el('p', {class: 'f-h', style: 'margin-top:8px'}, sizeEl)),
          group('프로젝트 파일', A.btn('', 'file', '프로젝트 파일 저장 (.json)', saveProject)));
        A.inline(game.normalize(P)).then(function (t) { sizeEl.textContent = '크기 약 ' + A.size(A.buildHTML(t).length); }, function () { sizeEl.textContent = '크기를 계산하지 못했습니다'; });
      }
    };
    function render() {
      var top = insp.scrollTop;
      insp.textContent = '';
      VIEWS[cur](insp);
      insp.scrollTop = top;
    }

    /* ---------- 주소로 공유 ---------- */
    function shareBox() {
      var body = el('div'), owner = A.ownerId();
      var btn = A.btn('primary block lg', 'link', '공유 주소 만들기', function () {
        btn.disabled = true; say('올리는 중…');
        A.pack(game.normalize(P)).then(function (data) { return A.rpc('runner_publish', {p_owner: owner, p_title: P.title, p_data: data}); }).then(function (r) {
          btn.disabled = false;
          if (r.id) { draw(null, r.id); A.toast('공유 주소를 만들었습니다.'); return A.rpc('runner_mine', {p_owner: owner}).then(function (l) { draw(l, r.id); }); }
          if (r.error === 'limit') { draw(r.games); say('2개까지 올릴 수 있습니다. 하나를 지우고 다시 누르세요.', true); }
          else if (r.error === 'size') say('그림이 너무 큽니다. 배경이나 캐릭터 그림을 줄여 주세요.', true);
          else if (r.error === 'full') say('저장 공간이 가득 찼습니다. 선생님께 알려 주세요.', true);
          else say('올리지 못했습니다.', true);
        }).catch(function () { btn.disabled = false; say('올리지 못했습니다. 인터넷 연결을 확인하세요.', true); });
      });
      var msg = el('div', {class: 'share-msg'}), listEl = el('div', {class: 'share-list'});
      function say(t, bad) { msg.textContent = t; msg.className = 'share-msg' + (bad ? ' bad' : ''); }
      function day(t) { var d = new Date(t); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일까지'; }
      function draw(list, fresh) {
        if (fresh) say('');
        if (!list) return;
        listEl.textContent = '';
        list.slice().reverse().forEach(function (g) {
          var url = A.playUrl(g.id), inp = el('input', {class: 'in', readonly: true, 'aria-label': '공유 주소'});
          inp.value = url;
          inp.addEventListener('focus', function () { inp.select(); });
          listEl.append(el('div', {class: 'share-item' + (g.id === fresh ? ' fresh' : '')},
            el('div', {class: 'share-top'}, el('b', {text: g.title || '이름 없음'}), el('span', {text: day(g.expires)})),
            el('div', {class: 'share-row'}, inp,
              A.btn('icon', 'copy', '', function () {
                (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { A.toast('주소를 복사했습니다.'); }, function () { inp.focus(); inp.select(); });
              }, '주소 복사'),
              el('a', {class: 'btn icon', href: url, target: '_blank', rel: 'noopener', title: '열기'}, A.icon('play')),
              A.btn('icon danger', 'trash', '', function () {
                if (!confirm('‘' + (g.title || '이름 없음') + '’ 공유를 지울까요? 주소가 열리지 않게 됩니다.')) return;
                A.rpc('runner_delete', {p_owner: owner, p_id: g.id}).then(function (l) { draw(l); say(''); }, function () { say('지우지 못했습니다.', true); });
              }, '지우기'))));
        });
        countEl.textContent = list.length + ' / 2';
      }
      var countEl = el('span', {class: 'share-count', text: ''});
      body.append(btn, msg, listEl);
      A.rpc('runner_mine', {p_owner: owner}).then(function (l) { draw(l); }, function () {});
      var g = group('주소로 공유', body);
      g.querySelector('h3').append(countEl);
      return g;
    }

    /* ---------- 파일 ---------- */
    function exportGame() {
      A.inline(game.normalize(P)).then(function (t) {
        A.download(A.fileName(P.title) + '.html', A.buildHTML(t), 'text/html');
        A.toast('게임 파일을 내려받았습니다.');
      }, function () { A.toast('견본 그림을 불러오지 못했습니다. 인터넷 연결을 확인하세요.'); });
    }
    function saveProject() {
      A.inline(game.normalize(P)).then(function (t) { A.download(A.fileName(P.title) + '.json', JSON.stringify(t), 'application/json'); },
        function () { A.toast('견본 그림을 불러오지 못했습니다.'); });
    }

    drawSteps(); render(); setView('demo');
    undoBtn.disabled = redoBtn.disabled = true;
    savedEl.textContent = '저장됨';
    // 처음 연 프로젝트도 목록에 미리보기가 보이게
    setTimeout(function () { if (!closed && !rec.thumb) { rec.thumb = game.snapshot(); if (rec.thumb) A.store.put(rec); } }, 1500);

    live = {close: function () {
      closed = true; clearTimeout(saveT); clearTimeout(histT);
      document.removeEventListener('keydown', keys);
      rec.theme = P; rec.name = P.title; rec.thumb = game.snapshot() || rec.thumb;
      game.destroy();
      return A.store.put(rec).catch(function () {});
    }};
  }
})();
