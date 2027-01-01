// 挑戦者数とクリア率の記録。index.html の </body> の直前で読み込みます。
// 通信に失敗しても、ゲームは普通に遊べます。
(() => {
  const API = 'https://script.google.com/macros/s/AKfycby6tyBP8QT7RaQ8DEWzzd3tceixk2_JZIJ0aXa1OrGDsySy9CkWBC1V21sTSx2QNFh3MA/exec';
  if (!API) return;

  let player;       // この端末の番号（名前などは含まない）
  try {
    player = localStorage.getItem('dx-player');
    if (!player) { player = crypto.randomUUID(); localStorage.setItem('dx-player', player); }
  } catch (e) { player = crypto.randomUUID(); }

  const call = data => fetch(API + '?' + new URLSearchParams(data), { keepalive: true })
    .then(r => r.ok ? r.json() : null).catch(() => null);

  let ticket = null;   // 今の挑戦の番号札
  const originalStart = window.start, originalShow = window.show;

  window.start = key => {                 // ステージ開始・リトライ
    originalStart(key);
    // 公開ページで遊んだときだけ記録する（手元のテストは数えない）
    ticket = location.hostname === 'kawakousasuke.github.io' ? call({ a: 'start', mode: key, player }) : null;
  };
  window.show = name => {                 // 画面の切り替え
    originalShow(name);
    if (name === 'result' && ticket && !game.custom) {   // 速度を変えたプレイは、クリア率に入れない
      const current = ticket, result = game.result;   // 'clear' か 'fall'
      ticket = null;
      current.then(t => t && t.ticket && call({ a: 'finish', ticket: t.ticket, result })
        .then(() => { loadedAt = 0; load(); }));   // 記録が終わったら、すぐ読み直す
    }
    if (name === 'home') { ticket = null; load(); }
  };

  // クリア率の行が増えるぶん、ホーム画面の余白を詰める
  const css = document.createElement('style');
  css.textContent = '#home{gap:5px;padding:8px}#mode-list{max-height:none;flex-shrink:0;gap:6px}#mode-list .choice{padding:4px 6px;line-height:1.25}';
  document.head.appendChild(css);

  let rates = {}, loadedAt = 0;
  function draw() {
    const buttons = document.querySelectorAll('#mode-list .choice');
    Object.keys(MODES).forEach(key => {
      const button = [...buttons].find(b => b.firstChild.textContent === MODES[key].name);
      if (!button) return;
      let el = button.querySelector('.rate');
      if (!el) {
        el = document.createElement('small');
        el.className = 'rate';
        el.style.cssText = 'font-size:10px;line-height:1.2;color:#ffd45c';
        button.appendChild(el);
      }
      const r = rates[key], total = r ? r.clears + r.falls : 0;
      el.textContent = 'クリア率 ' + (total ? (r.clears / total * 100).toFixed(1) + '%' : '--');
    });
  }
  function load() {
    draw();
    if (Date.now() - loadedAt < 30000) return;   // 読み込みは30秒に1回まで
    loadedAt = Date.now();
    call({ a: 'stats' }).then(data => { if (data) { rates = data; draw(); } });
  }
  load();
})();
