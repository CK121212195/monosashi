/* =====================================================================
   数字のものさし｜Amazonアソシエイトの枠（全ページ共通）

   ■ 使い方
     ページの好きな位置に
       <div class="kz-shelf" data-shelf="lease-hint,lease-zukai" data-title="見出し"></div>
     を置き、</body> の直前で
       <script src="/assets/shelf.js?v=1" defer></script>
     を読み込むと、ここで定義した商品のカードが表示されます。

   ■ 商品の追加・差し替え
     下の ITEMS を書き換えるだけで、全ページに反映されます。
     ・url  ：アソシエイト・セントラル（SiteStripe）で作ったリンク
     ・note ：ひとこと。できれば運営者自身の言葉に書き換えてください
             （2026年4月の規約改定で、独自の解説が求められています）
     ・価格は書かないこと（変動するため、手書きの価格表示は規約で禁止）
     ・商品画像を自分で保存して載せないこと（規約で禁止）

   ■ 表記
     枠には小さく「PR」、ページの見出しの下に1行だけ
     「広告を含みます。本ページはAIを利用して作成しています。」を表示します。
     クリックは GA4 の select_content（content_type: amazon）で記録します。
   ===================================================================== */
(function () {
  'use strict';

  var ITEMS = {
    'lease-hint': {
      url: 'https://link.amazon/B07rYzdzd',
      kind: '本',
      name: '図解・設例でわかる！新リース会計実務のヒント',
      note: '新しいリース会計基準の実務を、図解と設例で確かめたい人に。'
    },
    'lease-zukai': {
      url: 'https://link.amazon/B0074mfYD',
      kind: '本',
      name: '【図解でざっくり会計シリーズ】8　リース会計のしくみ〈第2版〉',
      note: 'リース会計の全体像を、図解でざっくりつかむ入門書。'
    },
    'kessan': {
      url: 'https://link.amazon/B0dMvtYKI',
      kind: '本',
      name: '７つのステップでビジネスモデルを可視化する決算分析の技術',
      note: '決算書から、その会社の稼ぎ方を7つのステップで読み解く本。'
    },
    'toukei': {
      url: 'https://link.amazon/B04Hn0gtb',
      kind: '本',
      name: '完全独習　統計学入門',
      note: '統計の基礎を、ひとりで最初から学びたい人に。'
    },
    'audible': {
      url: 'https://link.amazon/B04RKX2GR',
      kind: 'オーディオブック',
      name: 'Audible（オーディブル）',
      note: '本を耳で聴けるAmazonのサービス。通勤や家事の時間に。'
    },
    'firetv': {
      url: 'https://link.amazon/B0dTwUm55',
      kind: 'Amazonデバイス',
      name: 'Amazon Fire TV Stick HD',
      note: 'テレビのHDMI端子に挿して、動画配信を大きな画面で。'
    }
  };

  var PAGE_NOTE = '広告を含みます。本ページはAIを利用して作成しています。';
  var DEFAULT_TITLE = 'あわせて';

  var CSS =
    '.kz-shelf{margin:32px 0;padding:14px 16px 16px;border:1px solid var(--line,#EDE6D6);border-radius:14px;background:#fff;' +
      'color:var(--ink,#222B45);font-family:var(--sans,"Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic",YuGothic,sans-serif);' +
      'text-align:left;clear:both;box-sizing:border-box;max-width:100%;}' +
    '.kz-shelf *{box-sizing:border-box;}' +
    '.kz-shelf__head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px;}' +
    '.kz-shelf__ttl{font-size:14px;font-weight:700;line-height:1.4;color:var(--ink-soft,#3D4763);}' +
    '.kz-shelf__pr{flex:none;font-size:10px;font-weight:600;line-height:1;letter-spacing:.08em;color:var(--ink-faint,#56617D);' +
      'border:1px solid var(--line,#EDE6D6);border-radius:4px;padding:3px 5px;}' +
    '.kz-shelf__list{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;}' +
    'a.kz-shelf__item{display:flex;flex-direction:column;gap:4px;margin:0;padding:12px 14px;border:1px solid var(--line,#EDE6D6);border-radius:10px;' +
      'background:var(--paper,#FFFCF4);color:var(--ink,#222B45)!important;font-weight:400!important;text-decoration:none!important;opacity:1;' +
      'transition:box-shadow .15s ease,transform .15s ease;}' +
    'a.kz-shelf__item:hover{box-shadow:0 6px 18px rgba(34,43,69,.10);transform:translateY(-1px);}' +
    'a.kz-shelf__item:focus-visible{outline:2px solid var(--sea-deep,#1B6FC7);outline-offset:2px;}' +
    // ページ側のCSS（.about p など）に負けないよう、文字まわりは !important で固定
    '.kz-shelf .kz-shelf__kind{font-size:11px!important;font-weight:400!important;line-height:1.4!important;color:var(--ink-faint,#56617D)!important;}' +
    '.kz-shelf .kz-shelf__name{font-size:15px!important;line-height:1.5!important;font-weight:700!important;color:var(--ink,#222B45)!important;}' +
    '.kz-shelf .kz-shelf__note{font-size:13px!important;font-weight:400!important;line-height:1.65!important;color:var(--ink-soft,#3D4763)!important;}' +
    '.kz-shelf .kz-shelf__go{margin-top:6px;align-self:flex-start;font-size:13px!important;font-weight:700!important;line-height:1!important;padding:8px 14px;border-radius:999px;' +
      'background:var(--sun,#FFC83D)!important;color:#222B45!important;}' +
    '.kz-shelf__go::after{content:" \\203A";}' +
    'p.kz-pagenote{margin:6px 0 0!important;padding:0!important;max-width:none!important;text-indent:0!important;font-size:11.5px!important;' +
      'font-weight:400!important;line-height:1.5!important;letter-spacing:0!important;color:var(--ink-faint,#56617D)!important;}' +
    '@media (max-width:480px){.kz-shelf{margin:24px 0;padding:12px 12px 14px;}.kz-shelf .kz-shelf__name{font-size:14.5px!important;}}' +
    '@media print{.kz-shelf,.kz-pagenote{display:none!important;}}';

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function injectCSS() {
    if (document.getElementById('kz-shelf-css')) return;
    var st = document.createElement('style');
    st.id = 'kz-shelf-css';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function render(box) {
    if (box.getAttribute('data-done')) return true;
    var keys = (box.getAttribute('data-shelf') || '').split(',');
    var html = '';
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i].replace(/^\s+|\s+$/g, '');
      var it = ITEMS[key];
      if (!it) continue;
      html +=
        '<a class="kz-shelf__item" href="' + esc(it.url) + '" target="_blank" rel="sponsored noopener" data-amz="' + esc(key) + '">' +
          '<span class="kz-shelf__kind">' + esc(it.kind) + '</span>' +
          '<span class="kz-shelf__name">' + esc(it.name) + '</span>' +
          '<span class="kz-shelf__note">' + esc(it.note) + '</span>' +
          '<span class="kz-shelf__go">Amazonで見る</span>' +
        '</a>';
    }
    if (!html) {
      if (box.parentNode) box.parentNode.removeChild(box);
      return false;
    }
    var title = box.getAttribute('data-title') || DEFAULT_TITLE;
    box.innerHTML =
      '<div class="kz-shelf__head"><span class="kz-shelf__ttl">' + esc(title) + '</span>' +
      '<span class="kz-shelf__pr" title="Amazonアソシエイトの広告です">PR</span></div>' +
      '<div class="kz-shelf__list">' + html + '</div>';
    box.setAttribute('aria-label', '広告');
    box.setAttribute('data-done', '1');
    return true;
  }

  // 見出し（h1）の下に1行だけ。h1の親が横並び（flex/grid）なら、その親の下に置く
  function addPageNote() {
    if (document.querySelector('.kz-pagenote')) return;
    var h1 = document.querySelector('h1');
    if (!h1 || !h1.parentNode) return;
    var anchor = h1;
    var parent = h1.parentElement;
    if (parent && parent !== document.body && window.getComputedStyle) {
      var d = window.getComputedStyle(parent).display || '';
      if (d.indexOf('flex') > -1 || d.indexOf('grid') > -1) anchor = parent;
    }
    var p = document.createElement('p');
    p.className = 'kz-pagenote';
    p.textContent = PAGE_NOTE;
    anchor.parentNode.insertBefore(p, anchor.nextSibling);
  }

  function track(e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.getAttribute && t.getAttribute('data-amz')) {
        try {
          if (typeof gtag === 'function') {
            gtag('event', 'select_content', { content_type: 'amazon', item_id: t.getAttribute('data-amz') });
          }
        } catch (_) {}
        return;
      }
      t = t.parentNode;
    }
  }

  function init() {
    var boxes = document.querySelectorAll('.kz-shelf[data-shelf]');
    if (!boxes.length) return;
    injectCSS();
    var shown = 0;
    for (var i = 0; i < boxes.length; i++) {
      if (render(boxes[i])) shown++;
    }
    if (shown) {
      addPageNote();
      document.addEventListener('click', track, true);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
