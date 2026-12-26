/* 홈(프로젝트 목록)과 제작 가이드 */
(function () {
  'use strict';
  var A = window.App, el = A.el;
  var STYLES = [
    ['2D 모바일 게임풍. 굵고 어두운 외곽선, 셀 셰이딩, 선명한 색', '2D 게임풍'],
    ['픽셀 아트(도트). 16비트 게임풍, 또렷한 픽셀, 외곽선 1픽셀', '픽셀 아트'],
    ['손그림 동화책풍. 색연필 질감, 부드러운 색, 어두운 외곽선', '손그림'],
    ['3D 클레이 인형풍. 둥글고 매끈한 재질, 부드러운 조명', '클레이']
  ];
  var COMMON = [
    '- 배경은 무늬 없는 순백(#FFFFFF) 한 가지 색으로 전체를 채운다',
    '- 그림자, 바닥 그림자, 빛 번짐, 반짝임 효과는 넣지 않는다',
    '- 글자, 번호, 이름표, 테두리 선, 칸 나눔 선은 넣지 않는다',
    '- 조각마다 어두운 외곽선으로 또렷하게 닫힌 모양으로 그린다'
  ];
  // 조각이 붙거나 겹치면 자동으로 나눌 수 없어서, 칸을 정해 주고 그 안에만 그리게 함
  function GAP(n, unit) {
    return ['', '간격 (가장 중요)',
      '- 그림을 세로선으로 똑같은 너비의 ' + n + '칸으로 나눈다고 생각하고, 한 칸에 ' + unit + ' 하나씩만 한가운데에 그린다 (칸을 나누는 선은 그리지 않는다)',
      '- 하나의 크기는 자기 칸 너비의 70%를 넘지 않게 작게 그린다. 양옆에 빈 흰 바탕이 넉넉히 남아야 한다',
      '- 머리카락, 목도리, 망토, 꼬리, 무기, 효과까지 모두 자기 칸 안에 들어가야 한다. 옆 칸으로 넘어가거나 옆의 것과 닿거나 겹치면 안 된다',
      '- 이웃한 둘 사이에는 흰 바탕만 보이는 빈 틈이 뚜렷하게 있어야 한다',
      '- 그림의 위·아래·왼쪽·오른쪽 가장자리에도 닿지 않게 여백을 둔다. 잘린 부분이 없어야 한다',
      '- 반드시 가로 한 줄로만 그린다. 두 줄로 나누지 않는다'];
  }
  var KINDS = {
    chars: {
      title: '캐릭터 시트', lead: '한 캐릭터를 포즈 5개로 그린 그림 한 장입니다.', sheet: 'assets/guide/hero-sheet.jpg', file: '캐릭터-견본시트.jpg',
      slots: ['① 기본', '② 공격', '③ 점프', '④ 숙이기', '⑤ 피하기'], ph: '예: 빨간 망토를 두른 꼬마 기사, 은색 투구, 짧은 검',
      spec: [['그림 비율', '16:9 가로, 긴 쪽 2000px 이상'], ['배치', '가로 한 줄, 왼쪽부터 기본(달리는 자세) · 공격 · 점프 · 숙이기 · 피하기'], ['방향', '오른쪽을 보는 옆모습'], ['크기', '5개 모두 같은 캐릭터, 같은 비율. 숙이기만 키의 60%쯤'], ['간격', '한 칸에 하나씩, 칸 너비의 70% 이하. 목도리·무기·효과도 옆 포즈와 닿지 않게'], ['바탕', '순백 한 가지 색 또는 투명 PNG']],
      prompt: function (d, s) {
        return ['게임 캐릭터 스프라이트 시트를 한 장 그려 줘.', '', '캐릭터: ' + d, '',
          '한 캐릭터의 전신을 5가지 포즈로, 가로 한 줄에 왼쪽부터 이 순서로 그린다.', '① 달리는 자세 ② 공격하는 자세 ③ 높이 뛰어오른 자세 ④ 아주 낮게 숙인 자세 ⑤ 놀라서 뒤로 물러나는 자세', '',
          '규격', '- 그림 비율 16:9', '- 5개 모두 같은 캐릭터, 같은 옷, 같은 비율로 그린다',
          '- 모두 오른쪽을 보는 옆모습 전신이다', '- 발이 같은 높이에 오게 맞춘다. 숙인 자세는 선 키의 60% 정도로 낮게 그린다', '- 공격 효과(휘두른 자국 등)는 캐릭터 몸에 붙여서 작게 그린다'].concat(GAP(5, '포즈'), ['', '바탕과 효과'], COMMON, ['', '그림체: ' + s]).join('\n');
      },
      faq: ['포즈가 서로 겹쳐 나오면 다시 만드는 것이 가장 빠릅니다. 프롬프트의 ‘간격’ 부분을 그대로 두고 다시 요청합니다.', '겹치지는 않고 붙어서 한 조각으로 잡히면 ‘칸으로 나누기’에서 가로 5칸으로 나눕니다.', '포즈마다 캐릭터가 달라 보이면 “5개 모두 같은 캐릭터”를 다시 강조해 새로 만듭니다.', '흰 옷이 같이 지워지면 ‘지우는 범위’를 내리거나 바탕을 초록 같은 다른 색으로 다시 만듭니다.']
    },
    run: {
      title: '달리기 시트', lead: '같은 캐릭터가 달리는 동작을 4장으로 나눠 그린 그림 한 장입니다. 차례로 돌려서 발이 번갈아 나옵니다.', sheet: 'assets/guide/run-sheet.jpg', file: '달리기-견본시트.jpg',
      slots: ['① 뻗기', '② 디딤', '③ 모으기', '④ 밀기'], ph: '예: 빨간 망토를 두른 꼬마 기사, 은색 투구, 짧은 검',
      spec: [['그림 비율', '16:9 가로, 긴 쪽 2000px 이상'], ['장수', '4장을 권장 (4~8장까지 가능), 가로 한 줄'], ['순서', '왼쪽부터 동작 순서대로. 마지막 장 다음에 첫 장으로 이어짐'], ['다리', '장마다 다리 모양이 뚜렷하게 달라야 함'], ['몸', '모든 장에서 같은 크기, 같은 머리 높이, 서서 달리는 자세'], ['방향', '오른쪽을 보는 옆모습'], ['바탕', '순백 한 가지 색 또는 투명 PNG']],
      prompt: function (d, s) {
        return ['게임 캐릭터의 달리기 애니메이션 스프라이트 시트를 한 장 그려 줘.', '', '캐릭터: ' + d, '(캐릭터 시트를 이미 만들었다면 그 그림을 함께 첨부하고 “첨부한 그림과 같은 캐릭터로”라고 덧붙인다)', '',
          '같은 캐릭터가 달리는 동작을 4장으로 나눠 가로 한 줄에 왼쪽부터 순서대로 그린다.', '① 뻗기: 앞다리를 앞으로 길게, 뒷다리를 뒤로 길게 뻗어 두 발이 땅에서 떨어진 자세', '② 디딤: 앞발이 몸 바로 아래 땅을 딛고, 뒷다리는 뒤에서 접혀 발뒤꿈치가 올라간 자세',
          '③ 모으기: 두 다리가 몸 아래에서 엇갈리며 한쪽 무릎이 앞으로 올라온 자세', '④ 밀기: 뒷발로 땅을 밀어내고 앞 무릎을 높이 든 자세', '',
          '규격', '- 그림 비율 16:9', '- 4장 모두 같은 캐릭터, 같은 옷, 같은 크기, 같은 머리 높이로 그린다', '- 모두 오른쪽을 보는 옆모습이고, 몸을 세우고 달린다 (숙이거나 앉지 않는다)',
          '- 장마다 다리 모양이 뚜렷하게 다르다. 팔은 다리와 반대로 흔든다', '- 속도선, 먼지 같은 효과는 넣지 않는다'].concat(GAP(4, '장'), ['', '바탕과 효과'], COMMON, ['', '그림체: ' + s]).join('\n');
      },
      faq: ['달리기 시트가 없으면 ‘기본’ 그림 한 장만 보여서 달리는 느낌이 나지 않습니다.', '같은 자세가 여러 장 나오거나 숙인 그림이 섞이면 가져오기 창에서 그 조각을 ‘안 씀’으로 바꿉니다. 서로 다른 자세 3장만 있어도 됩니다.', '두 줄로 나오면 ‘칸으로 나누기’에서 가로·세로 칸 수를 맞춥니다.', '다른 포즈보다 크거나 작게 보이면 편집기의 ‘달리기 그림 크기’로 맞춥니다.']
    },
    obs: {
      title: '장애물 시트', lead: '넘기는 동작마다 하나씩, 장애물 4개를 그린 그림 한 장입니다.', sheet: 'assets/guide/obstacles-sheet.jpg', file: '장애물-견본시트.jpg',
      slots: ['① 공격용', '② 점프용', '③ 숙이기용', '④ 피하기용'], ph: '예: 유령이 나오는 오래된 성',
      spec: [['그림 비율', '16:9 가로, 긴 쪽 2000px 이상'], ['배치', '가로 한 줄, 왼쪽부터 공격용 · 점프용 · 숙이기용 · 피하기용'], ['방향', '왼쪽을 봄 (오른쪽에서 왼쪽으로 옵니다)'], ['공격용', '공중에 뜬 적. 가로세로 비슷하게'], ['점프용', '바닥에 놓인 낮은 것. 캐릭터 무릎 높이'], ['숙이기용', '머리 높이로 지나가는 납작한 것. 가로가 세로의 3배 이상'], ['피하기용', '달려드는 큰 적. 캐릭터 키의 70%쯤']],
      prompt: function (d, s) {
        return ['게임 장애물 스프라이트 시트를 한 장 그려 줘.', '', '게임 주제: ' + d, '',
          '주제에 어울리는 장애물 4개를 가로 한 줄에 왼쪽부터 이 순서로 그린다.', '① 공중에 떠 있는 작은 적 (가로세로 비슷한 크기)', '② 바닥에 놓인 낮은 장애물 (뛰어넘을 수 있는 높이)', '③ 머리 높이로 날아오는 납작한 장애물 (가로가 세로의 3~4배)', '④ 달려드는 덩치 큰 적', '',
          '규격', '- 그림 비율 16:9', '- 4개 모두 왼쪽을 본다 (오른쪽에서 왼쪽으로 움직인다)', '- 4개의 그림체와 외곽선 굵기를 똑같이 맞춘다', '- 속도선, 연기처럼 떨어져 있는 효과는 넣지 않는다'].concat(GAP(4, '장애물'), ['', '바탕과 효과'], COMMON, ['', '그림체: ' + s]).join('\n');
      },
      faq: ['방향이 반대로 나오면 장애물마다 ‘좌우 뒤집기’를 켭니다.', '빛나는 효과를 넣으면 바탕이 깨끗하게 지워지지 않습니다.']
    },
    items: {
      title: '아이템 시트', lead: '점수 아이템과 회복 아이템, 2개를 그린 그림 한 장입니다.', sheet: 'assets/guide/items-sheet.jpg', file: '아이템-견본시트.jpg',
      slots: ['① 점수 아이템', '② 회복 아이템'], ph: '예: 유령이 나오는 오래된 성',
      spec: [['그림 비율', '16:9 가로, 긴 쪽 1500px 이상'], ['배치', '가로 한 줄, 왼쪽 점수 아이템 · 오른쪽 회복 아이템'], ['모양', '가로세로가 비슷한 한 덩어리'], ['크기', '2개를 비슷한 크기로'], ['바탕', '순백 한 가지 색 또는 투명 PNG']],
      prompt: function (d, s) {
        return ['게임 아이템 스프라이트 시트를 한 장 그려 줘.', '', '게임 주제: ' + d, '',
          '주제에 어울리는 아이템 2개를 가로 한 줄로 그린다.', '① 왼쪽: 먹으면 점수가 오르는 아이템 (보석, 동전, 별처럼 모으고 싶은 것)', '② 오른쪽: 먹으면 목숨이 하나 늘어나는 아이템 (하트, 물약처럼 회복을 뜻하는 것)', '',
          '규격', '- 그림 비율 16:9', '- 2개 모두 가로세로가 비슷한 한 덩어리 모양, 비슷한 크기로 그린다', '- 작게 줄여도 알아볼 수 있게 단순한 모양으로 그린다'].concat(GAP(2, '아이템'), ['', '바탕과 효과'], COMMON, ['', '그림체: ' + s]).join('\n');
      },
      faq: ['게임에서는 약 50px로 작게 나옵니다. 자잘한 무늬는 보이지 않습니다.']
    },
    bg: {
      title: '배경', lead: '옆으로 이어 붙여 흘러가는 그림 한 장입니다.', sheet: 'assets/sample/bg-city.jpg', file: '배경-견본.jpg',
      slots: null, ph: '예: 유령이 나오는 오래된 성, 보름달이 뜬 밤',
      spec: [['그림 비율', '16:9 가로, 세로 1080px 이상'], ['땅', '아래 22%는 평평하고 비어 있는 땅. 윗선이 곧은 가로줄'], ['구도', '왼쪽 끝과 오른쪽 끝에 큰 물체를 두지 않음'], ['내용', '캐릭터, 글자 없음'], ['파일', 'JPG 또는 PNG. 바탕을 지우지 않고 그대로 씁니다']],
      prompt: function (d, s) {
        return ['옆으로 흘러가는 2D 게임 배경을 한 장 그려 줘.', '', '장소: ' + d, '',
          '규격', '- 그림 비율 16:9, 옆에서 본 풍경', '- 아래 22%는 평평하고 비어 있는 땅(길)이다. 윗선이 그림 왼쪽 끝부터 오른쪽 끝까지 곧은 가로줄이다', '- 땅 위에는 아무것도 세우지 않는다',
          '- 땅 위쪽은 먼 곳부터 가까운 곳까지 여러 겹으로 겹친 풍경으로 깊이감을 준다', '- 옆으로 이어 붙일 수 있게 왼쪽 끝과 오른쪽 끝에 큰 물체를 두지 않고 고르게 배치한다', '- 캐릭터, 글자, 로고, 테두리는 넣지 않는다', '', '그림체: ' + s].join('\n');
      },
      faq: ['땅 높이가 맞지 않으면 편집기 배경 항목에서 ‘땅 띠 보이기’를 켜서 덮습니다.', '이어 붙는 자리는 좌우를 뒤집어 붙이므로 끊겨 보이지 않습니다.']
    }
  };
  A.guideKinds = KINDS;

  function svg(html, vb) { var d = el('div', {class: 'diagram'}); d.innerHTML = '<svg viewBox="' + vb + '" role="img">' + html + '</svg>'; return d; }
  function screenDiagram() {
    var t = function (x, y, s, c, a) { return '<text x="' + x + '" y="' + y + '" fill="' + (c || '#a4adbd') + '" font-size="11" font-weight="600" text-anchor="' + (a || 'start') + '">' + s + '</text>'; };
    return svg(
      '<rect x="1" y="1" width="638" height="358" rx="10" fill="#141821" stroke="#323a49"/>' +
      '<rect x="1" y="280" width="638" height="79" fill="#1c2230"/><line x1="1" y1="280" x2="639" y2="280" stroke="#3ddc97" stroke-width="2" stroke-dasharray="6 5"/>' +
      t(628, 274, '땅 · 위에서 78%', '#3ddc97', 'end') + t(628, 300, '아래 22%는 땅', '#6f7889', 'end') +
      '<rect x="138" y="167" width="56" height="113" rx="6" fill="rgba(123,97,255,.18)" stroke="#7b61ff"/>' + t(166, 160, '캐릭터', '#b9abff', 'middle') + t(166, 228, '키 30%', '#b9abff', 'middle') +
      '<rect x="300" y="188" width="46" height="46" rx="23" fill="rgba(176,140,255,.16)" stroke="#b08cff"/>' + t(323, 180, '공격용', '#b08cff', 'middle') +
      '<rect x="392" y="240" width="46" height="40" rx="4" fill="rgba(255,200,87,.16)" stroke="#ffc857"/>' + t(415, 232, '점프용', '#ffc857', 'middle') +
      '<rect x="470" y="150" width="96" height="30" rx="4" fill="rgba(255,122,192,.16)" stroke="#ff7ac0"/>' + t(518, 142, '숙이기용', '#ff7ac0', 'middle') +
      '<rect x="560" y="206" width="66" height="74" rx="4" fill="rgba(255,138,122,.16)" stroke="#ff8a7a"/>' + t(593, 198, '피하기용', '#ff8a7a', 'middle') +
      '<circle cx="240" cy="110" r="14" fill="rgba(95,227,240,.16)" stroke="#5fe3f0"/>' + t(240, 88, '아이템(높이)', '#5fe3f0', 'middle') +
      '<circle cx="246" cy="250" r="14" fill="rgba(95,227,240,.16)" stroke="#5fe3f0"/>' +
      t(14, 24, '게임 화면 960 × 540 (16:9)', '#e9ecf2'), '0 0 640 360');
  }
  function sheetDiagram(slots) {
    var n = slots.length, w = 600 / n, h = '';
    slots.forEach(function (s, i) {
      var x = 20 + i * w;
      h += '<rect x="' + (x + 8) + '" y="60" width="' + (w - 16) + '" height="120" rx="8" fill="rgba(123,97,255,.12)" stroke="#7b61ff" stroke-dasharray="5 4"/>' +
        '<text x="' + (x + w / 2) + '" y="125" fill="#4b3bb5" font-size="13" font-weight="700" text-anchor="middle">' + s + '</text>';
    });
    return svg('<rect x="1" y="1" width="638" height="238" rx="10" fill="#f7f7f4" stroke="#323a49"/>' + h +
      '<text x="320" y="34" fill="#5a6272" font-size="12" font-weight="600" text-anchor="middle">순백 바탕 · 가로 한 줄 · 한 칸에 하나씩, 칸의 70% 이하</text>' +
      '<text x="320" y="214" fill="#5a6272" font-size="12" font-weight="600" text-anchor="middle">왼쪽부터 순서대로</text>', '0 0 640 240');
  }
  function bgDiagram() {
    return svg('<rect x="1" y="1" width="638" height="358" rx="10" fill="#141821" stroke="#323a49"/>' +
      '<rect x="1" y="1" width="638" height="279" rx="10" fill="rgba(123,97,255,.1)"/><rect x="1" y="280" width="638" height="79" fill="rgba(61,220,151,.14)"/>' +
      '<line x1="1" y1="280" x2="639" y2="280" stroke="#3ddc97" stroke-width="2"/>' +
      '<text x="320" y="150" fill="#d6ceff" font-size="14" font-weight="700" text-anchor="middle">풍경 (천천히 흐름)</text>' +
      '<text x="320" y="326" fill="#8ff0c4" font-size="14" font-weight="700" text-anchor="middle">평평한 땅 22% (빠르게 흐름)</text>' +
      '<rect x="1" y="1" width="70" height="279" fill="rgba(255,107,129,.12)"/><rect x="569" y="1" width="70" height="279" fill="rgba(255,107,129,.12)"/>' +
      '<text x="36" y="24" fill="#ff9aa9" font-size="10" font-weight="600" text-anchor="middle">큰 물체 X</text><text x="604" y="24" fill="#ff9aa9" font-size="10" font-weight="600" text-anchor="middle">큰 물체 X</text>', '0 0 640 360');
  }

  function promptBox(kind) {
    var K = KINDS[kind], desc = el('input', {class: 'in', type: 'text', maxlength: 120, placeholder: K.ph});
    var styleSel = el('select', {class: 'in'}, STYLES.map(function (s, i) { return el('option', {value: i, text: s[1]}); }));
    var out = el('textarea', {class: 'in prompt-out', readonly: true, spellcheck: 'false'});
    function fill() { out.value = K.prompt(desc.value.trim() || '(여기에 내 ' + (kind === 'chars' || kind === 'run' ? '캐릭터' : kind === 'bg' ? '장소' : '게임 주제') + ' 설명을 적는다)', STYLES[+styleSel.value][0]); }
    desc.addEventListener('input', fill); styleSel.addEventListener('change', fill); fill();
    return el('div', {class: 'prompt-box'},
      el('div', {class: 'prompt-in'},
        el('label', {class: 'f'}, el('span', {class: 'f-l', text: kind === 'chars' || kind === 'run' ? '캐릭터 설명' : kind === 'bg' ? '장소 설명' : '게임 주제'}), desc),
        el('label', {class: 'f'}, el('span', {class: 'f-l', text: '그림체'}), styleSel)),
      out,
      el('div', {class: 'btn-row'}, A.btn('primary', 'copy', '프롬프트 복사', function () {
        (navigator.clipboard ? navigator.clipboard.writeText(out.value) : Promise.reject()).then(function () { A.toast('복사했습니다.'); },
          function () { out.select(); A.toast('글을 선택했습니다. 직접 복사하세요.'); });
      })));
  }
  A.promptBox = promptBox;

  function section(kind) {
    var K = KINDS[kind];
    return el('section', {class: 'g-sec', id: 'g-' + kind},
      el('div', {class: 'g-head'}, el('h2', {text: K.title}), el('p', {text: K.lead})),
      el('div', {class: 'g-grid'},
        el('div', null,
          el('h3', {text: '배치'}), K.slots ? sheetDiagram(K.slots) : bgDiagram(),
          el('h3', {text: '견본'}), el('figure', {class: 'g-sample'}, el('img', {src: K.sheet, alt: K.title + ' 견본', loading: 'lazy'}),
            el('figcaption', null, el('a', {class: 'btn sm', href: K.sheet, download: K.file}, A.icon('download'), '견본 내려받기')))),
        el('div', null,
          el('h3', {text: '규격'}), el('dl', {class: 'spec'}, K.spec.concat(K.slots && kind !== 'chars' ? [['간격', '한 칸에 하나씩, 칸 너비의 70% 이하. 서로 닿거나 겹치지 않게']] : []).map(function (r) { return el('div', null, el('dt', {text: r[0]}), el('dd', {text: r[1]})); })),
          el('h3', {text: '프롬프트 틀'}), promptBox(kind),
          el('h3', {text: '자주 생기는 문제'}), el('ul', {class: 'g-faq'}, K.faq.map(function (f) { return el('li', {text: f}); })))));
  }

  A.viewGuide = function (root, hash) {
    var toc = [['screen', '화면 규격'], ['chars', '캐릭터 시트'], ['run', '달리기 시트'], ['obs', '장애물 시트'], ['items', '아이템 시트'], ['bg', '배경']];
    var body = el('div', {class: 'guide-body'},
      el('section', {class: 'g-sec', id: 'g-screen'},
        el('div', {class: 'g-head'}, el('h2', {text: '화면 규격'}), el('p', {text: '모든 그림은 이 화면에 맞춰 들어갑니다.'})),
        el('div', {class: 'g-grid'}, el('div', null, screenDiagram()),
          el('div', null, el('dl', {class: 'spec'}, [['화면', '960 × 540, 16:9'], ['땅 높이', '위에서 78% (아래 22%가 땅)'], ['캐릭터 키', '화면 높이의 30%쯤. 편집기에서 조절'], ['움직임', '캐릭터는 제자리, 장애물이 오른쪽에서 왼쪽으로'], ['파일', 'PNG 또는 JPG. 시트는 긴 쪽 2000px 이상'], ['바탕', '순백 한 가지 색이면 자동으로 지움. 투명 PNG는 그대로']].map(function (r) { return el('div', null, el('dt', {text: r[0]}), el('dd', {text: r[1]})); })),
            el('div', {class: 'note'}, '그림 만드는 도구에 프롬프트 틀을 붙여 넣고, 나온 그림을 편집기에 올리면 자동으로 바탕을 지우고 조각으로 나눕니다.')))),
      section('chars'), section('run'), section('obs'), section('items'), section('bg'));
    root.append(A.appbar('guide'),
      el('div', {class: 'guide'},
        el('nav', {class: 'guide-toc'}, el('div', {class: 'toc-title', text: '제작 가이드'}),
          toc.map(function (t) { return el('a', {href: '#/guide/' + t[0], text: t[1], 'data-k': t[0]}); })),
        body));
    var k = (hash.split('/')[2] || 'screen');
    Array.prototype.forEach.call(root.querySelectorAll('.guide-toc a'), function (a) { a.setAttribute('aria-current', String(a.dataset.k === k)); });
    var target = A.$('g-' + k);
    if (target && k !== 'screen') target.scrollIntoView();
  };

  /* ---------- 공유 주소로 연 게임 ---------- */
  var playGame = null;
  A.leavePlay = function () { if (playGame) { playGame.destroy(); playGame = null; } };
  A.viewPlay = function (root, id) {
    var box = el('div', {class: 'play'}), stage = el('div', {class: 'play-stage'});
    root.append(box);
    box.append(el('div', {class: 'play-msg', text: '불러오는 중…'}));
    A.rpc('runner_get', {p_id: id}).then(function (r) {
      box.textContent = '';
      var theme = null;
      try { theme = r && JSON.parse(r.data); } catch (e) {}
      if (!theme) { box.append(el('div', {class: 'play-msg'}, el('b', {text: '게임을 찾을 수 없습니다'}), '주소가 틀렸거나 일주일이 지나 지워졌습니다.')); return; }
      document.title = theme.title || '게임';
      box.append(stage, el('a', {class: 'play-made', href: '#/'}, '액션 게임 스튜디오에서 만들기'));
      playGame = window.RunnerEngine(stage, theme, {page: true});
    }, function () {
      box.textContent = '';
      box.append(el('div', {class: 'play-msg'}, el('b', {text: '불러오지 못했습니다'}), '인터넷 연결을 확인하고 새로고침하세요.'));
    });
  };

  /* ---------- 홈 ---------- */
  A.appbar = function (cur) {
    return el('header', {class: 'appbar'},
      el('a', {class: 'brand', href: '#/'}, el('span', {class: 'logo'}), '액션 게임 스튜디오'),
      el('nav', {class: 'tabs'},
        el('a', {href: '#/', 'aria-current': String(cur === 'home')}, A.icon('grid'), '프로젝트'),
        el('a', {href: '#/guide', 'aria-current': String(cur === 'guide')}, A.icon('book'), '제작 가이드')),
      el('span', {class: 'grow'}),
      cur === 'home' ? A.btn('', 'upload', '프로젝트 파일 열기', A.importProject) : null);
  };
  A.createProject = function (theme, name) {
    var t = theme || A.sampleTheme();
    if (name) t.title = name;
    var p = {id: A.newId(), name: t.title, thumb: '', theme: t};
    return A.store.put(p).then(function () { location.hash = '#/p/' + p.id; });
  };
  A.importProject = function () {
    A.pickFile('.json,application/json', function (f) {
      f.text().then(function (txt) {
        var obj;
        try { obj = JSON.parse(txt); } catch (e) { obj = null; }
        if (!obj || typeof obj !== 'object' || !obj.bg || !obj.obstacles) return A.toast('프로젝트 파일이 아닙니다.');
        A.createProject(obj);
      });
    });
  };
  var homeGame = null;
  A.leaveHome = function () { if (homeGame) { homeGame.destroy(); homeGame = null; } };
  A.viewHome = function (root) {
    var demo = el('div', {class: 'hero-demo'}), grid = el('div', {class: 'proj-grid'}), count = el('span', {class: 'count'});
    root.append(A.appbar('home'),
      el('main', {class: 'home'},
        el('section', {class: 'hero'},
          el('div', {class: 'hero-copy'},
            el('div', {class: 'eyebrow', text: 'ACTION GAME STUDIO'}),
            el('h1', {text: '내 그림으로 완성하는 액션 게임'}),
            el('p', {text: '그림을 올리면 게임이 됩니다.'}),
            el('div', {class: 'btn-row'}, A.btn('primary lg', 'plus', '새 프로젝트', function () { A.createProject(); }),
              el('a', {class: 'btn lg', href: '#/guide'}, A.icon('book'), '제작 가이드'))),
          el('div', {class: 'hero-frame'}, demo)),
        el('section', {class: 'flow'}, [['image', '그림 만들기'], ['upload', '올리기'], ['play', '게임 완성']].map(function (f, n) {
          return el('div', {class: 'flow-card'}, el('span', {class: 'flow-ico'}, A.icon(f[0])), el('b', {text: f[1]}), n < 2 ? el('span', {class: 'flow-arrow'}, A.icon('next')) : null);
        })),
        el('section', {class: 'projects'},
          el('div', {class: 'sec-title'}, el('h2', {text: '내 프로젝트'}), count, el('span', {class: 'grow'}), el('span', {class: 'hint', text: '이 브라우저에 저장됩니다'})),
          grid)));
    homeGame = window.RunnerEngine(demo, A.sampleTheme(), {demo: true});
    function draw() {
      A.store.list().then(function (list) {
        count.textContent = list.length ? String(list.length) : '';
        grid.textContent = '';
        grid.append(el('button', {class: 'proj-new', type: 'button', onclick: function () { A.createProject(); }}, A.icon('plus'), el('b', {text: '새 프로젝트'}), el('span', {text: '견본 그림으로 시작'})));
        list.forEach(function (p) {
          grid.append(el('div', {class: 'proj-card'},
            el('a', {class: 'proj-thumb', href: '#/p/' + p.id}, p.thumb ? el('img', {src: p.thumb, alt: ''}) : el('span', {class: 'empty', text: '미리보기 없음'})),
            el('div', {class: 'proj-meta'},
              el('a', {class: 'proj-name', href: '#/p/' + p.id, text: p.name || '이름 없음'}),
              el('span', {class: 'proj-time', text: A.when(p.updated)}),
              el('div', {class: 'proj-act'},
                A.btn('ghost icon sm', 'copy', '', function () {
                  A.store.put({id: A.newId(), name: (p.name || '') + ' 사본', thumb: p.thumb, theme: Object.assign(A.clone(p.theme), {title: (p.theme.title || '') + ' 사본'})}).then(draw);
                }, '복제'),
                A.btn('ghost icon sm', 'trash', '', function () {
                  if (confirm('‘' + (p.name || '이름 없음') + '’ 프로젝트를 지울까요? 되돌릴 수 없습니다.')) A.store.remove(p.id).then(draw);
                }, '삭제')))));
        });
      }, function () { grid.append(el('div', {class: 'note', text: '이 브라우저에서는 프로젝트를 저장할 수 없습니다.'})); });
    }
    draw();
  };
})();
