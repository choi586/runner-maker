/* 화면 전환: #/ 홈, #/p/<id> 편집기, #/guide 가이드 */
(function () {
  'use strict';
  var A = window.App, root = A.$('root'), busy = Promise.resolve();
  function route() {
    var h = location.hash || '#/';
    busy = busy.then(function () { A.leaveHome(); A.leavePlay(); document.title = '액션 게임 스튜디오'; return A.leaveEditor(); }).then(function () {
      root.textContent = '';
      window.scrollTo(0, 0);
      if (h.indexOf('#/play/') === 0) { document.body.className = 'is-play'; A.viewPlay(root, h.slice(7)); }
      else if (h.indexOf('#/p/') === 0) { document.body.className = 'is-editor'; A.viewEditor(root, h.slice(4)); }
      else if (h.indexOf('#/guide') === 0) { document.body.className = 'is-guide'; A.viewGuide(root, h); }
      else { document.body.className = 'is-home'; A.viewHome(root); }
    });
  }
  window.addEventListener('hashchange', route);
  route();
})();
