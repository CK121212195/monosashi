/* =========================================================
   US-GAAPのものさし THE MOVIE  movie.js（動画ページの操作）
   ・動画は、YouTubeの埋め込みプレーヤー（IFrame Player API・youtube-nocookie.com）で再生する
     - 再生ボタンを押すまで、YouTubeには何もつながない（表紙の絵は、このサイトのもの）
     - プレーヤーの上には、何も重ねない（YouTubeの決まり。ふきだしは usgaap.js がよける）
   ・台本の文は index.html の中にあり、いま見ている章の分だけを、動画の横へ移して使う
   ・英語の発音と意味は usgaap.js（window.UG）のふきだしを、そのまま使う
   ・どこまで見たかは、このブラウザの中（localStorage）だけに残す
   ========================================================= */
(function () {
'use strict';
const d = document, $ = (s, r) => (r || d).querySelector(s), $$ = (s, r) => Array.prototype.slice.call((r || d).querySelectorAll(s));
const box = $('#mv'); if (!box) return;
const DIR = '/eigo/usgaap/movie/', KEY = 'eigo-ugmovie-v1', LIST = box.dataset.list, cover = $('.mv-cv', box);
const secs = $$('.mvc'), N = secs.length;
const CH = secs.map((s, i) => ({ el: s, n: i, v: s.dataset.yt, dur: +s.dataset.dur, ja: s.dataset.ja, en: s.dataset.en, name: i ? '第' + i + '章 ' + s.dataset.ja : 'プロローグ', box: $('.mv-lines', s), home: $('.mvc-tr', s), ln: null, sc: null }));
const pane = $('.mv-tr'), msg = $('.mv-msg'), nx = $('.mv-nx');
const mmss = t => { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

/* ---------------- 保存 ---------------- */
const S = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
S.t = S.t || {};         // 章 -> いま何秒目か
S.m = S.m || {};         // 章 -> いちばん先まで見た秒
S.done = S.done || {};   // 章 -> 見終わった
S.ex = S.ex || {};       // 試験の答え合わせ
S.set = Object.assign({ auto: true, hold: true, follow: true, rate: 1 }, S.set);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 保存できない環境でも動かす */ } };

let cur = -1, li = -1, held = false, tHold = 0, tNext = 0, lastSave = 0, manual = 0, over = false;
// 動画の下のお知らせ。to：押したときの働き、またはリンク先　kind：'once' 再生が始まったら消す、'soon' 始まって少ししたら消す
const say = (t, btn, to, kind) => {
  msg.textContent = t || ''; msg.hidden = !t; msg.dataset.kind = kind || ''; if (!t || !btn) return;
  const b = d.createElement(typeof to === 'string' ? 'a' : 'button'); b.textContent = btn;
  if (typeof to === 'string') { b.href = to; b.target = '_blank'; b.rel = 'noopener'; } else { b.type = 'button'; b.onclick = to; }
  msg.appendChild(b);
};

/* ---------------- YouTubeのプレーヤー ---------------- */
let yt = null,        // プレーヤー
  stage = 0,          // 0：まだつないでいない　1：つないでいる途中　2：使える
  vid = '',           // 入れてある動画
  st = -1,            // 状態（-1 始まる前・0 終わり・1 再生中・2 停止中・3 読み込み中・5 待機中）
  ok = false,         // 入れた動画が動き出していて、時刻を信じてよい
  pos = 0,            // いまの章の、何秒目か
  aim = null, aimAt = 0, // 移る先の秒と、移り始めた時刻（着くまでは、古い時刻を読まない）
  rateAt = 0,         // 速さを合わせた時刻（0：この動画では、まだ）
  going = false,      // 再生するつもり（読み込み中に時刻を変えても、再生を続けるため）
  first = 0, tBoot = 0, failed = false;
const moving = () => stage === 2 && (st === 1 || st === 3);
const watch = (c, t) => 'https://www.youtube.com/watch?v=' + c.v + (LIST ? '&list=' + LIST : '') + (t > 1 ? '&t=' + Math.floor(t) + 's' : '');
const begin = () => { ok = false; st = -1; aim = pos; aimAt = 0; rateAt = 0; };
const label = () => { const f = yt && yt.getIframe && yt.getIframe(), t = '動画：' + CH[cur].name; if (f && f.title !== t) f.title = t; };   // 読み上げソフトのための名前
const api = () => new Promise((yes, no) => {
  if (window.YT && window.YT.Player) { yes(); return; }
  if (failed && window.YT && !window.YT.loaded) window.YT = undefined;             // 前に途中で失敗していたら、はじめから
  const old = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { if (old) old(); yes(); };
  const s = d.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = no; d.head.appendChild(s);
});
function start() {                                                                 // 再生ボタンが押された
  if (stage === 2) { play(); return; }
  if (stage === 1) return;
  stage = 1; if (msg.dataset.kind !== 'soon') say(''); cover.classList.add('ld'); clearTimeout(tBoot); tBoot = setTimeout(stuck, 20000);
  api().then(make).catch(stuck);
}
function make() {
  if (stage !== 1) return;
  const e = d.createElement('div'); box.insertBefore(e, cover); cover.hidden = true; cover.classList.remove('ld'); box.classList.add('live');
  vid = CH[cur].v; first = pos; begin(); going = true;
  yt = new window.YT.Player(e, {
    host: 'https://www.youtube-nocookie.com', videoId: vid, width: '100%', height: '100%',
    playerVars: { autoplay: 1, start: Math.floor(pos), playsinline: 1, rel: 0, iv_load_policy: 3, hl: 'ja', origin: location.origin },
    events: {
      onReady: () => { clearTimeout(tBoot); stage = 2; label(); if (vid !== CH[cur].v || Math.abs(pos - first) > 1) put(true); else yt.playVideo(); },   // 待っているあいだに、ほかの章や時刻が選ばれていたら、そちらへ
      onStateChange: e2 => state(e2.data),
      onPlaybackRateChange: e2 => { if (ok && rateAt && Date.now() - rateAt > 1500 && Math.abs(e2.data - S.set.rate) > .01) rate(e2.data, true); },     // 動画の中のメニューで変えたとき
      onAutoplayBlocked: () => { if (st !== 1) say('ブラウザの設定で、自動では始まりませんでした。動画の再生ボタンを、もう一度押してください。', '', null, 'once'); },
      onError: e2 => broken(e2.data)
    }
  });
}
function stuck() {                                                                 // つながらなかった：表紙にもどす
  if (stage === 2) return;
  clearTimeout(tBoot); stage = 0; failed = true; try { if (yt && yt.destroy) yt.destroy(); } catch (e) { /* 作りかけのまま片づける */ } yt = null;
  $$('iframe,div', box).forEach(e => e.remove()); box.classList.remove('live'); cover.hidden = false; cover.classList.remove('ld');
  say('YouTubeにつながりませんでした。職場や学校のネットワークでは、止められていることがあります。台本と、英語の意味は、このまま使えます。', 'もう一度つなぐ', start);
}
function broken(n) {
  const why = n === 100 ? '動画が見つかりません' : n === 101 || n === 150 ? 'YouTubeの外での再生が、許可されていません' : 'エラー ' + n;
  say('この動画を、ここでは再生できませんでした（' + why + '）。', 'YouTubeで開く', watch(CH[cur], pos), 'once');
}
const put = go => { vid = CH[cur].v; begin(); going = !!go; yt[go ? 'loadVideoById' : 'cueVideoById']({ videoId: vid, startSeconds: Math.max(0, pos) }); label(); };   // いまの章を、pos 秒目から入れる
const play = () => { if (stage !== 2) start(); else if (vid !== CH[cur].v) put(true); else yt.playVideo(); };
const pause = () => { if (stage === 2) yt.pauseVideo(); };
function state(n) {
  st = n; if (n >= 0 && n < 3) going = n === 1; label();                          // 動画を入れかえると、YouTubeが名前を書きかえるので、付け直す
  if (n === 1) {
    nx.hidden = true; clearTimeout(tNext); held = false; if (!aimAt) aimAt = Date.now();
    const far = Math.abs(yt.getPlaybackRate() - S.set.rate) > .01; if (far || !rateAt) rateAt = Date.now(); if (far) yt.setPlaybackRate(S.set.rate);   // 新しい動画を入れると、速さは1にもどるので、合わせ直す
    if (msg.dataset.kind === 'once') say(''); else if (msg.dataset.kind === 'soon') setTimeout(() => { if (msg.dataset.kind === 'soon') say(''); }, 6000);
  }
  tick(); if (n === 2) keep(true); if (n === 0 && ok) fin();
}
// 0.2秒ごとに、いまの秒を読む（時刻が変わったことを知らせる仕組みが、YouTubeにはないため）
function tick() {
  if (stage !== 2) return;
  const m = /[?&]v=([\w-]{11})/.exec((yt.getVideoUrl && yt.getVideoUrl()) || ''), x = m && m[1];   // いま、プレーヤーに入っている動画
  if (x && x !== vid) {
    if (vid && !ok) return;                                                        // こちらで入れかえている途中
    const k = CH.findIndex(c => c.v === x);                                        // 動画の中のおすすめから、別の動画が開かれた
    if (k < 0) { ok = false; vid = ''; return; }
    if (k !== cur) { ok = false; show(k); history.replaceState(null, '', location.pathname + '#ch' + k); label(); }   // ほかの章なら、台本もその章に合わせる
    vid = x; aim = null; ok = true;
  }
  if (!vid) return;
  if (!ok) { if (st !== 1 && st !== 2) return; ok = true; }
  const t = yt.getCurrentTime(); if (typeof t !== 'number' || isNaN(t)) return;
  if (aim != null) { if (Math.abs(t - aim) > 3 && !(aimAt && Date.now() - aimAt > 2500)) return; aim = null; }
  if (Math.abs(t - pos) < .02) return;
  pos = t; mark(t); if (st === 1) keep();
}
setInterval(tick, 200);

/* ---------------- 章を選ぶ ---------------- */
function ready(c) {
  if (c.ln) return;
  c.ln = $$('.ln', c.box).map(el => ({ el, t: +el.dataset.at })); c.sc = $$('.mvc-sc a', c.el).map(el => ({ el, t: +el.dataset.at }));
  c.ln.forEach(x => { if ($('.en', x.el)) x.el.classList.add('he'); });
}
function show(n) {                                                                  // 画面を、その章に切りかえる
  const c = CH[n]; ready(c); if (cur >= 0) { keep(true); CH[cur].home.appendChild(CH[cur].box); }
  cur = n; li = -1; S.c = n;
  CH.forEach(x => x.el.classList.toggle('on', x.n === n));
  $$('[data-go]').forEach(a => { const on = +a.dataset.go === n; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  pane.innerHTML = ''; pane.appendChild(c.box); pane.scrollTop = 0; if (S.done[n]) c.ln.forEach(x => x.el.classList.add('ok'));
  const h = $('.mv-now'); h.textContent = c.name + ' '; const e = d.createElement('span'); e.className = 'en'; e.lang = 'en'; e.textContent = c.en; h.appendChild(e);
  $('[data-do="prev"]').disabled = n === 0; $('[data-do="next"]').disabled = n === N - 1;
  if (cover.dataset.n !== String(n)) { cover.dataset.n = n; $('img', cover).src = DIR + 'p' + n + '.jpg'; cover.href = watch(c); cover.setAttribute('aria-label', c.name + 'を再生する（YouTube）'); }
  save(); if (!$('.wb button', c.el) && window.UG) $$('.wb', c.el).forEach(b => { b.innerHTML = UG.wordBtn(b.dataset.w) + UG.starBtn(b.dataset.w); });
}
// opt：{t:何秒目から, play:すぐ再生, hash:URLも変える, top:プレーヤーを画面に出す}
function select(n, opt) {
  opt = opt || {}; n = Math.max(0, Math.min(N - 1, n)); clearTimeout(tNext); nx.hidden = true; say('');
  const same = n === cur; if (!same) show(n);
  let t = opt.t;
  if (t == null && !same) {
    const p = S.t[n] || 0; t = 0;
    if (p > 8 && p < CH[n].dur - 12) { t = p; say('前回のつづき（' + mmss(p) + '）から始まります。', 'はじめから見る', () => { say(''); seek(0, true); }, 'soon'); }
  }
  if (t != null) seek(t, opt.play); else { mark(pos); if (opt.play) play(); }
  if (opt.hash !== false) history.replaceState(null, '', location.pathname + (n || location.hash || location.search ? '#ch' + n : ''));
  if (opt.top) { const r = $('#player').getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .4) window.scrollTo({ top: r.top + window.scrollY - 6, behavior: 'smooth' }); }
  paint();
}
function seek(t, go) {
  pos = t = Math.max(0, Math.min(t, CH[cur].dur - .3)); mark(t);
  if (stage !== 2) { if (go) start(); return; }                                    // まだつないでいなければ、始まる秒だけ変えておく
  if (vid !== CH[cur].v || !ok || st === 0) { put(go || (going && st !== 0)); return; }
  aim = t; aimAt = Date.now(); yt.seekTo(t, true); if (go) yt.playVideo();
}

/* ---------------- 台本の、いまの行 ---------------- */
const find = (a, t) => { let i = -1; for (let k = 0; k < a.length && a[k].t <= t + .05; k++) i = k; return i; };
function mark(t) {
  const c = CH[cur], i = find(c.ln, t);
  if (i !== li) {
    if (li >= 0 && c.ln[li]) c.ln[li].el.classList.remove('on');
    li = i;
    for (let k = 0; k <= i; k++) { const e = c.ln[k].el; if (!e.classList.contains('q') || k < i) e.classList.add('ok'); }   // クイズの答えは、動画がそこへ来たら見せる
    if (i >= 0) { c.ln[i].el.classList.add('on'); follow(); }
    const s = find(c.sc, t); c.sc.forEach((x, k) => x.el.classList.toggle('on', k === s));
  }
  const k = $('.mv-rul .mvk'), w = $('.mv-rul').clientWidth; k.style.left = ((cur + Math.min(1, t / c.dur)) / N * w) + 'px';
}
function follow() {
  if (!S.set.follow || over || li < 0 || Date.now() - manual < 5000) return;
  if (pop && !pop.hidden) return;
  const e = CH[cur].ln[li].el; if (!e.offsetParent) return;
  const y = e.offsetTop - pane.clientHeight * .3; if (Math.abs(pane.scrollTop - y) > 6) pane.scrollTo({ top: Math.max(0, y), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
pane.addEventListener('mouseenter', () => { over = true; }); pane.addEventListener('mouseleave', () => { over = false; follow(); });
['wheel', 'touchmove'].forEach(k => pane.addEventListener(k, () => { manual = Date.now(); }, { passive: true }));

/* ---------------- 進み具合 ---------------- */
function keep(force) {
  const t = pos; if (cur < 0 || !ok) return;                                       // 見ていないあいだは、記録しない
  S.t[cur] = Math.round(t * 10) / 10; S.m[cur] = Math.max(S.m[cur] || 0, S.t[cur]);
  if (t > CH[cur].dur - 5 && !S.done[cur]) { S.done[cur] = 1; paint(); }
  if (force || Date.now() - lastSave > 4000) { lastSave = Date.now(); save(); paint(); }
}
function paint() {
  CH.forEach(c => {
    const p = S.done[c.n] ? 1 : Math.min(1, (S.m[c.n] || 0) / c.dur), pc = (p * 100).toFixed(1) + '%';
    const r = $('.mv-rul a[data-go="' + c.n + '"] .mvf'), k = $('.mv-card[data-go="' + c.n + '"]');
    r.style.width = pc; $('.pg', k).style.width = pc;
    $('.cs', k).textContent = S.done[c.n] ? '✓ 見ました' : p > .02 ? 'つづきから（' + mmss(S.t[c.n] || 0) + '）' : '';
  });
  if (CH.every(c => S.done[c.n]) && !$('.mv-cong')) { const p = d.createElement('p'); p.className = 'mv-cong'; p.textContent = '🎓 全11章、見終わりました。修了、おめでとうございます！'; $('.mv-l').appendChild(p); }
}
window.addEventListener('pagehide', () => keep(true));
const seen = () => { const r = box.getBoundingClientRect(); return !!d.fullscreenElement || d.visibilityState !== 'hidden' && Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > r.height / 2; };
function fin() {                                                                   // 章の終わり
  S.done[cur] = 1; S.t[cur] = 0; save(); paint();
  if (cur >= N - 1) return;
  $('b', nx).textContent = CH[cur + 1].name; nx.hidden = false;
  if (S.set.auto) tNext = setTimeout(() => { if (seen()) select(cur + 1, { t: 0, play: true }); }, 4000);   // 動画が画面に見えているときだけ、自動で進む
}

/* ---------------- 意味を見ているあいだは、動画を止める ---------------- */
const pop = $('.tpop');
if (pop && window.MutationObserver) new MutationObserver(() => {
  clearTimeout(tHold);
  if (!pop.hidden) { if (S.set.hold && moving()) tHold = setTimeout(() => { if (!pop.hidden && moving()) { pause(); held = true; } }, 450); }
  else if (held) tHold = setTimeout(() => { if (pop.hidden && held) { held = false; play(); } }, 450);
}).observe(pop, { attributes: true, attributeFilter: ['hidden'] });

/* ---------------- 操作 ---------------- */
const again = () => { const c = CH[cur], t = pos; let i = find(c.ln, t); if (i > 0 && t - c.ln[i].t < .8) i--; seek(i < 0 ? 0 : c.ln[i].t - .05, true); };   // 始まってすぐなら、1つ前の文へ
const rate = (r, inside) => { S.set.rate = r; if (stage === 2 && rateAt && !inside) { rateAt = Date.now(); yt.setPlaybackRate(r); } $$('[data-rate]').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.rate - r) < .01)); save(); };
d.addEventListener('click', ev => {
  const e = ev.target; let b;
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;                          // 新しいタブで開く操作は、そのまま
  if ((b = e.closest('.mv-cv'))) { ev.preventDefault(); start(); return; }
  if ((b = e.closest('.ln .tm'))) { ev.preventDefault(); manual = 0; seek(+b.parentNode.dataset.at, true); return; }
  if ((b = e.closest('.mvc-sc a'))) { ev.preventDefault(); select(+b.dataset.n, { t: +b.dataset.at, play: true, top: true }); return; }
  if ((b = e.closest('[data-go]'))) { ev.preventDefault(); select(+b.dataset.go, { play: true, top: true }); return; }
  if ((b = e.closest('.ln.sp:not(.ok),.ln.q:not(.ok)'))) { b.classList.add('ok'); return; }
  if ((b = e.closest('[data-do]'))) { const k = b.dataset.do; if (k === 'again') again(); else select(cur + (k === 'next' ? 1 : -1), { play: true }); return; }
  if ((b = e.closest('[data-rate]'))) { rate(+b.dataset.rate); return; }
  if ((b = e.closest('[data-nx]'))) { clearTimeout(tNext); nx.hidden = true; if (b.dataset.nx === 'go') select(cur + 1, { t: 0, play: true }); return; }
  if ((b = e.closest('[data-view]'))) { $$('[data-view]').forEach(x => x.setAttribute('aria-pressed', x === b)); pane.classList.toggle('eo', b.dataset.view === 'en'); manual = 0; follow(); return; }
  if ((b = e.closest('.ox button'))) exam(b);
});
$$('[data-set]').forEach(x => { x.checked = S.set[x.dataset.set] !== false; x.addEventListener('change', () => { S.set[x.dataset.set] = x.checked; save(); if (x.dataset.set === 'follow') { manual = 0; follow(); } }); });
d.addEventListener('keydown', ev => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.isComposing) return;
  const t = ev.target, k = ev.key; if (t.closest('input,textarea,select')) return;
  const free = t === d.body || t === pane || t === d.documentElement;             // ボタンや動画の上では、もとの働きを優先する
  if (k === 'r' || k === 'R') again();
  else if (k === 'n' || k === 'N') { if (cur < N - 1) select(cur + 1, { play: true }); }
  else if (k === 'p' || k === 'P') { if (cur > 0) select(cur - 1, { play: true }); }
  else if (free && (k === ' ' || k === 'k')) { if (moving()) pause(); else play(); }
  else if (free && k === 'ArrowLeft') seek(pos - 5, false);
  else if (free && k === 'ArrowRight') seek(pos + 5, false);
  else return;
  ev.preventDefault();
});
window.addEventListener('resize', () => mark(pos));

// 試験の答え合わせカード
const EX = $$('#exam li');
function exam(b) {
  if (b) { const q = b.closest('li').dataset.q, x = b.dataset.v; if (S.ex[q] === x) delete S.ex[q]; else S.ex[q] = x; save(); }
  let ok = 0, n = 0; const back = [];
  EX.forEach(l => { const a = S.ex[l.dataset.q]; $$('button', l).forEach(z => z.setAttribute('aria-pressed', z.dataset.v === a)); if (a != null) n++; if (a === '1') ok++; if (a === '0' && back.indexOf(+l.dataset.rv) < 0) back.push(+l.dataset.rv); });
  const o = $('.mv-exr'); if (!n) { o.textContent = ''; return; }
  back.sort((a, c) => a - c);
  o.innerHTML = (n < EX.length ? 'ここまで <b>' + n + '問中 ' + ok + '問</b> 正解。' : ok === EX.length ? '<b>10問中 10問</b>。満点です！　ピヨをこえました。' : ok >= 7 ? '<b>10問中 ' + ok + '問</b>。合格です！' : '<b>10問中 ' + ok + '問</b>。合格まで、あと' + (7 - ok) + '問。何度でも挑戦できます。') +
    (back.length ? '<br>見直す章：' + back.map(c => '<a href="#ch' + c + '" data-go="' + c + '">' + CH[c].name + '</a>').join('・') : '') + '<button class="ib" type="button" data-exr>消してやり直す</button>';
  $('[data-exr]', o).onclick = () => { S.ex = {}; save(); exam(); };
}
if (EX.length) exam();

/* ---------------- はじめの表示 ---------------- */
// #ch3 … 第3章、 #ch3-68 … 第3章の68秒から（検索の結果などからは、 ?c=3&t=68 でも同じ）
const fromHash = () => { const m = /^#ch(\d+)(?:-(\d+))?$/.exec(location.hash) || /^\?c=(\d+)(?:&t=(\d+))?/.exec(location.search); return m && +m[1] < N ? { n: +m[1], t: m[2] == null ? null : +m[2] } : null; };
window.addEventListener('hashchange', () => { const h = fromHash(); if (h) select(h.n, { t: h.t, play: true, top: true, hash: false }); });
rate(S.set.rate || 1); paint();
const h0 = fromHash(); if (h0) select(h0.n, { t: h0.t, hash: false, top: false }); else select(S.c && S.c < N ? S.c : 0, { hash: false });
if (h0) requestAnimationFrame(() => window.scrollTo(0, 0));
})();
