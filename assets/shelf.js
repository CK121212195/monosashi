/* =====================================================================
   数字のものさし｜Amazonアソシエイトの枠（全ページ共通）

   ■ 使い方
     ページの好きな位置に
       <div class="kz-shelf" data-shelf="lease-hint,lease-zukai" data-title="見出し"></div>
     を置き、</body> の直前で
       <script src="/assets/shelf.js?v=2" defer></script>
     を読み込むと、ここで定義した商品のパネルが表示されます。

   ■ 商品の追加・差し替え
     下の ITEMS を書き換えるだけで、全ページに反映されます。
     ・url  ：アソシエイト・セントラル（SiteStripe）で作ったリンク
     ・asin ：表紙画像を出すときのASIN（本はISBN-10と同じ）。無ければ大きなアイコンで表示
     ・kind ：種類（本・オーディオブックなど）。空なら表示しない
     ・by   ：著者・出版社
     ・note ：ひとこと。できれば運営者自身の言葉に書き換えてください
             （2026年4月の規約改定で、独自の解説が求められています）
     ・icon ：画像が無いときのアイコン（book / audio / tv）、tile：アイコンの下の文字
     ・価格は書かないこと（変動するため、手書きの価格表示は規約で禁止）
     ・商品画像を自分で保存して載せないこと（規約で禁止）。画像はAmazonの画像配信から読み込みます
       読み込めなかったとき（広告ブロッカーなど）は、自動でアイコン表示に切り替わります

   ■ 表記
     枠には小さく「PR」、ページの見出しの下に1行だけ
     「広告を含みます。本ページはAIを利用して作成しています。」を表示します。
     クリックは GA4 の select_content（content_type: amazon）で記録します。
   ===================================================================== */
(function () {
  'use strict';

  // 表紙画像の読み込みに添えるトラッキングID（任意。例：xxxxx-22）
  var TAG = '';

  var ITEMS = {
    'lease-hint': {
      url: 'https://link.amazon/B07rYzdzd',
      kind: '',
      name: '図解・設例でわかる！新リース会計実務のヒント',
      by: '',
      note: '新しいリース会計基準の実務を、図解と設例で確かめたい人に。',
      icon: 'book', tile: '新リース会計'
    },
    'lease-zukai': {
      url: 'https://link.amazon/B0074mfYD',
      asin: '4502558117',
      kind: '本',
      name: '【図解でざっくり会計シリーズ】8　リース会計のしくみ〈第2版〉',
      by: 'EY新日本有限責任監査法人 編／中央経済社',
      note: '新リース会計基準に対応した第2版。リース会計の全体像を、図解でつかむ入門書。',
      icon: 'book', tile: '本'
    },
    'kessan': {
      url: 'https://link.amazon/B0dMvtYKI',
      asin: '486680338X',
      kind: '本',
      name: '７つのステップでビジネスモデルを可視化する決算分析の技術',
      by: '妄想する決算 著／フォレスト出版',
      note: '決算書から、その会社の稼ぎ方（ビジネスモデル）を7つのステップで読み解く本。',
      icon: 'book', tile: '本'
    },
    'toukei': {
      url: 'https://link.amazon/B04Hn0gtb',
      asin: '4478820090',
      kind: '本',
      name: '完全独習　統計学入門',
      by: '小島寛之 著／ダイヤモンド社',
      note: '数式を最小限に、統計の基礎をひとりで学べる入門書。穴埋めの練習問題つき。',
      icon: 'book', tile: '本'
    },
    'audible': {
      url: 'https://link.amazon/B04RKX2GR',
      kind: 'オーディオブック',
      name: 'Audible（オーディブル）',
      by: '',
      note: '本を耳で聴けるAmazonのサービス。通勤や家事の時間に。',
      icon: 'audio', tile: 'Audible'
    },
    'firetv': {
      url: 'https://link.amazon/B0dTwUm55',
      kind: 'Amazonデバイス',
      name: 'Amazon Fire TV Stick HD',
      by: '',
      note: 'テレビのHDMI端子に挿して、動画配信を大きな画面で。',
      icon: 'tv', tile: 'Fire TV'
    }
  };

  var PAGE_NOTE = '広告を含みます。本ページはAIを利用して作成しています。';
  var DEFAULT_TITLE = 'あわせて';

  var SVG_ATTR = 'viewBox="0 0 48 48" aria-hidden="true" focusable="false"';
  var ICONS = {
    book: '<svg ' + SVG_ATTR + '><path d="M24 13c-4.5-3.2-10.5-3.6-16-1.6v26c5.5-2 11.5-1.6 16 1.6"/>' +
          '<path d="M24 13c4.5-3.2 10.5-3.6 16-1.6v26c-5.5-2-11.5-1.6-16 1.6z"/></svg>',
    audio: '<svg ' + SVG_ATTR + '><path d="M9 31v-5a15 15 0 0 1 30 0v5"/>' +
           '<rect x="6" y="28" width="9" height="13" rx="3.5"/><rect x="33" y="28" width="9" height="13" rx="3.5"/></svg>',
    tv: '<svg ' + SVG_ATTR + '><rect x="5" y="9" width="38" height="25" rx="3.5"/><path d="M17 41h14M24 34v7"/></svg>'
  };

  var CSS =
    '.kz-shelf{margin:36px 0;padding:16px 18px 18px;border:1px solid var(--line,#EDE6D6);border-radius:16px;background:#fff;' +
      'color:var(--ink,#222B45);font-family:var(--sans,"Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic",YuGothic,sans-serif);' +
      'text-align:left;clear:both;box-sizing:border-box;max-width:100%;}' +
    '.kz-shelf *{box-sizing:border-box;}' +
    '.kz-shelf__head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 12px;}' +
    // ページ側のCSS（.about p や .body a など）に負けないよう、文字まわりは !important で固定
    '.kz-shelf .kz-shelf__ttl{font-size:16px!important;font-weight:700!important;line-height:1.4!important;color:var(--ink,#222B45)!important;}' +
    '.kz-shelf .kz-shelf__pr{flex:none;font-size:10px!important;font-weight:600!important;line-height:1!important;letter-spacing:.08em;' +
      'color:var(--ink-faint,#56617D)!important;border:1px solid var(--line,#EDE6D6);border-radius:4px;padding:3px 5px;}' +
    '.kz-shelf__list{display:grid;grid-template-columns:1fr;gap:12px;}' +
    'a.kz-shelf__item{display:flex;align-items:center;gap:18px;margin:0;padding:16px;border:1px solid var(--line,#EDE6D6);border-radius:12px;' +
      'background:var(--paper,#FFFCF4);color:var(--ink,#222B45)!important;font-weight:400!important;text-decoration:none!important;opacity:1;' +
      'transition:box-shadow .15s ease,transform .15s ease;}' +
    'a.kz-shelf__item:hover{box-shadow:0 8px 22px rgba(34,43,69,.12);transform:translateY(-2px);}' +
    'a.kz-shelf__item:focus-visible{outline:2px solid var(--sea-deep,#1B6FC7);outline-offset:2px;}' +
    '.kz-shelf__vis{position:relative;display:block;flex:none;width:128px;height:172px;border-radius:10px;overflow:hidden;background:#fff;' +
      'box-shadow:0 2px 10px rgba(34,43,69,.10);}' +
    '.kz-shelf__tile{position:absolute;top:0;right:0;bottom:0;left:0;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'gap:10px;padding:10px;text-align:center;}' +
    '.kz-shelf__tile svg{display:block;width:56px;height:56px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;}' +
    '.kz-shelf .kz-shelf__tilelabel{display:block;font-size:13px!important;font-weight:700!important;line-height:1.3!important;color:inherit!important;}' +
    '.kz-shelf__vis--book .kz-shelf__tile{background:linear-gradient(150deg,#E4F7EE,#BFE9D6);color:#0F7D55;}' +
    '.kz-shelf__vis--audio .kz-shelf__tile{background:linear-gradient(150deg,#FFF1D6,#FFCF7A);color:#8A4B00;}' +
    '.kz-shelf__vis--tv .kz-shelf__tile{background:linear-gradient(150deg,#E6F1FF,#B7D6FF);color:#1B4F9C;}' +
    '.kz-shelf__img{position:absolute;top:0;left:0;width:100%;height:100%;max-width:none;margin:0;padding:6px;border:0;object-fit:contain;' +
      'background:#fff;opacity:0;transition:opacity .2s ease;}' +
    '.kz-shelf__vis.has-img .kz-shelf__img{opacity:1;}' +
    '.kz-shelf__body{display:flex;flex-direction:column;gap:6px;min-width:0;flex:1 1 auto;}' +
    '.kz-shelf .kz-shelf__kind{align-self:flex-start;font-size:12px!important;font-weight:700!important;line-height:1!important;padding:5px 10px;' +
      'border-radius:999px;background:var(--sun-s,#FFF3CC);color:var(--sun-d,#B98100)!important;}' +
    '.kz-shelf .kz-shelf__name{font-size:19px!important;font-weight:700!important;line-height:1.5!important;color:var(--ink,#222B45)!important;}' +
    '.kz-shelf .kz-shelf__by{font-size:13px!important;font-weight:400!important;line-height:1.5!important;color:var(--ink-faint,#56617D)!important;}' +
    '.kz-shelf .kz-shelf__note{font-size:14.5px!important;font-weight:400!important;line-height:1.7!important;color:var(--ink-soft,#3D4763)!important;}' +
    '.kz-shelf .kz-shelf__go{margin-top:8px;align-self:flex-start;font-size:15px!important;font-weight:700!important;line-height:1!important;' +
      'padding:13px 24px;border-radius:999px;background:var(--sun,#FFC83D)!important;color:#222B45!important;box-shadow:0 2px 0 rgba(185,129,0,.35);}' +
    '.kz-shelf__go::after{content:" \\203A";}' +
    'p.kz-pagenote{margin:6px 0 0!important;padding:0!important;max-width:none!important;text-indent:0!important;font-size:11.5px!important;' +
      'font-weight:400!important;line-height:1.5!important;letter-spacing:0!important;color:var(--ink-faint,#56617D)!important;}' +
    '@media (max-width:560px){' +
      '.kz-shelf{margin:28px 0;padding:14px 12px;}' +
      'a.kz-shelf__item{align-items:flex-start;gap:14px;padding:14px 12px;}' +
      '.kz-shelf__vis{width:100px;height:136px;}' +
      '.kz-shelf__tile svg{width:44px;height:44px;}' +
      '.kz-shelf .kz-shelf__name{font-size:16.5px!important;}' +
      '.kz-shelf .kz-shelf__note{font-size:13.5px!important;}' +
      '.kz-shelf .kz-shelf__go{align-self:stretch;text-align:center;padding:13px 10px;}' +
    '}' +
    '@media print{.kz-shelf,.kz-pagenote{display:none!important;}}';

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Amazonアソシエイトの画像リンクと同じ画像配信（ASINから表紙・商品画像を返す）
  function imgUrl(asin) {
    return 'https://ws-fe.amazon-adsystem.com/widgets/q?_encoding=UTF8&ASIN=' + encodeURIComponent(asin) +
      '&Format=_SL250_&ID=AsinImage&MarketPlace=JP&ServiceVersion=20070822&WS=1&language=ja_JP' +
      (TAG ? '&tag=' + encodeURIComponent(TAG) : '');
  }

  function injectCSS() {
    if (document.getElementById('kz-shelf-css')) return;
    var st = document.createElement('style');
    st.id = 'kz-shelf-css';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function itemHTML(key, it) {
    var icon = ICONS[it.icon] ? it.icon : 'book';
    var vis =
      '<span class="kz-shelf__vis kz-shelf__vis--' + icon + '">' +
        '<span class="kz-shelf__tile">' + ICONS[icon] + '<span class="kz-shelf__tilelabel">' + esc(it.tile || '') + '</span></span>' +
        (it.asin ? '<img class="kz-shelf__img" src="' + esc(imgUrl(it.asin)) + '" alt="" loading="lazy" decoding="async">' : '') +
      '</span>';
    return '<a class="kz-shelf__item" href="' + esc(it.url) + '" target="_blank" rel="sponsored noopener" data-amz="' + esc(key) + '">' +
      vis +
      '<span class="kz-shelf__body">' +
        (it.kind ? '<span class="kz-shelf__kind">' + esc(it.kind) + '</span>' : '') +
        '<span class="kz-shelf__name">' + esc(it.name) + '</span>' +
        (it.by ? '<span class="kz-shelf__by">' + esc(it.by) + '</span>' : '') +
        '<span class="kz-shelf__note">' + esc(it.note) + '</span>' +
        '<span class="kz-shelf__go">Amazonで見る</span>' +
      '</span>' +
    '</a>';
  }

  // 画像が読めたら表示、読めない・1pxの空画像ならアイコンのまま
  function wireImages(box) {
    var imgs = box.querySelectorAll('img.kz-shelf__img');
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        var vis = img.parentNode;
        function fail() { if (img.parentNode) img.parentNode.removeChild(img); }
        function ok() {
          if (img.naturalWidth >= 40 && img.naturalHeight >= 40) vis.className += ' has-img';
          else fail();
        }
        if (img.complete) { if (img.naturalWidth) ok(); else fail(); }
        else {
          img.addEventListener('load', ok);
          img.addEventListener('error', fail);
        }
      })(imgs[i]);
    }
  }

  function render(box) {
    if (box.getAttribute('data-done')) return true;
    var keys = (box.getAttribute('data-shelf') || '').split(',');
    var html = '';
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i].replace(/^\s+|\s+$/g, '');
      if (ITEMS[key]) html += itemHTML(key, ITEMS[key]);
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
    wireImages(box);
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
