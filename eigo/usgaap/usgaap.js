/* =========================================================
   US-GAAPのものさし  usgaap.js（本体：章の切り替え・音声・用語のふきだし・図）
   ・問題とゲームは play.js、用語のデータは terms.js
   ・会社の数字は index.html の表（tr[data-k]）が唯一の元データ。図はその表を読んで描く。
     次の年度の数字に替えるときは、表と本文を直せば図も変わる
   ・外部へは何も送らない。進み具合は、このブラウザの中（localStorage）だけに残す
   ========================================================= */
(function () {
'use strict';
const d = document;
const $ = (s, r) => (r || d).querySelector(s);
const $$ = (s, r) => Array.prototype.slice.call((r || d).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dayKey = x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');

/* ---------------- 用語 ---------------- */
const CAT = { b: 'BS', p: 'PL', c: 'CF', e: '資本・OCI・為替', g: 'US-GAAPの考え方', t: '税務', r: '決算・報告', o: '半導体の後工程' };
const SIDE = { A: '資産', L: '負債', Q: '資本', R: '収益', X: '費用' };
const TERMS = (window.EIGO && window.EIGO.USGAAP || []).map(a => ({ w: a[0], ipa: a[1], c: a[2], side: a[3], ja: a[4], note: a[5], ex: a[6], exja: a[7] }));
const T = Object.create(null);
TERMS.forEach(t => { T[t.w.toLowerCase()] = t; });
const term = k => T[String(k).toLowerCase()];
const plain = s => s.replace(/\*\*/g, '');

/* ---------------- 単語と言い回し（words.js） ----------------
   用語集の310語のほかに、ページに出てくる単語と言い回しも引けるようにする。
   WD：見出し → {w, p:品詞, ja, ipa, x:例文, au:音声の名前}　　PH：最初の語 → 言い回しの一覧（長い順） */
const WD = Object.create(null), PH = Object.create(null);
const SENT = (window.EIGO && EIGO.UGSENT || '').trim().split('\n').map(l => l.split('|'));
const lowKey = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
// 変化形の、もとの形の候補（近いものから順）
function forms(w) {
  const c = [w], add = x => { if (x.length > 1 && c.indexOf(x) < 0) c.push(x); }, cut = n => w.slice(0, -n);
  if (w.endsWith("'s")) add(cut(2));
  if (w.endsWith('ies')) add(cut(3) + 'y');
  if (w.endsWith('s') && !w.endsWith('ss')) add(cut(1));
  if (w.endsWith('es')) add(cut(2));
  if (w.endsWith('ied')) add(cut(3) + 'y');
  if (w.endsWith('ed')) { add(cut(1)); add(cut(2)); if (/(.)\1ed$/.test(w)) add(cut(3)); }
  if (w.endsWith('ing')) { add(cut(3) + 'e'); add(cut(3)); if (/(.)\1ing$/.test(w)) add(cut(4)); }
  if (w.endsWith('er')) { add(cut(1)); add(cut(2)); if (/(.)\1er$/.test(w)) add(cut(3)); }
  if (w.endsWith('est')) { add(cut(2)); add(cut(3)); }
  if (w.endsWith('ly')) add(cut(2));
  return c;
}
const wordsOf = s => lowKey(s).split(/,\s*|[\s-]+/).filter(Boolean);
(function () {
  (window.EIGO && EIGO.UGWORDS || '').trim().split('\n').forEach(l => {
    const a = l.split('|'); if (!a[0]) return;
    if (a[1] === '=') { WD[a[0]] = { to: a[2] }; return; }                    // 別のつづり → 見出し
    WD[/[A-Z]{2}|^[A-Z]$|\d/.test(a[0]) ? a[0] : lowKey(a[0])] = { w: a[0], p: a[1], ja: a[2], ipa: a[3], x: a[4] || '', au: a[5] ? a[0] + ' (' + a[1] + ')' : a[0] };
  });
  const put = (w, k) => { const ws = wordsOf(w); if (ws.length < 2) return; const gap = lowKey(w).split(/[^\s,-]+/).slice(1, -1); (PH[ws[0]] = PH[ws[0]] || []).push({ ws, gap, k }); };
  TERMS.forEach(t => put(t.w, t.w.toLowerCase()));
  Object.keys(WD).forEach(k => put(k, WD[k].to || k));
  Object.keys(PH).forEach(k => PH[k].sort((a, b) => b.ws.length - a.ws.length));
})();
const entry = k => T[k] || WD[k] || T[lowKey(k)] || WD[lowKey(k)] || null;
function lookWord(raw) {
  if (WD[raw] && raw !== raw.toLowerCase()) return WD[raw].to || raw;         // AI、BEAT のような、大文字のつづりの見出し
  if (/^[A-Z&]{2,}s$/.test(raw) && WD[raw.slice(0, -1)]) return raw.slice(0, -1);   // IDMs、OEMs
  const f = forms(lowKey(raw));
  for (let i = 0; i < f.length; i++) { if (T[f[i]]) return f[i]; if (WD[f[i]]) return WD[f[i]].to || f[i]; }
  return null;
}
const same = (a, b) => a === b || forms(a).indexOf(b) >= 0 || forms(b).indexOf(a) >= 0;
const TOK = /U\.S\.|\d+-[KQ]\b|Q[1-4]\b|(?:US|J)-GAAP|(?:PP|SG|MD|[RQ])&[A-Z]\b|\bp\.(?=\s?\d)|[A-Za-z]+(?:['’][A-Za-z]+)*/g;
// 文字列の中の、引ける単語と言い回しの位置：[{s:始め, e:終わり, k:見出し}]
const unitMemo = new Map();
function units(text, skip) {                                                   // skip：この見出しだけは使わない（言い回しを、ばらばらの語に分けるとき）
  if (!skip && unitMemo.has(text)) return unitMemo.get(text);
  const tk = [], out = []; let m; TOK.lastIndex = 0;
  while ((m = TOK.exec(text))) tk.push({ s: m.index, e: m.index + m[0].length, w: m[0], l: lowKey(m[0]) });
  for (let i = 0; i < tk.length; i++) {
    let hit = null, best = -1;
    const heads = forms(tk[i].l);
    for (let h = 0; h < heads.length; h++) for (const p of PH[heads[h]] || []) {
      if (i + p.ws.length > tk.length || p.k === skip) continue;
      let ok = true, pt = p.ws[0] === tk[i].l ? 1 : 0;
      for (let k = 1; k < p.ws.length && ok; k++) {
        const gap = text.slice(tk[i + k - 1].e, tk[i + k].s), g = p.gap[k - 1];
        ok = same(tk[i + k].l, p.ws[k]) && (/^(?:[\s\u00a0]+|-)$/.test(gap) || (g.indexOf(',') >= 0 && /^,\s*$/.test(gap)));
        pt += (tk[i + k].l === p.ws[k] ? 1 : 0) + ((g === '-') === (gap === '-') ? .5 : 0);
      }
      if (ok && (!hit || p.ws.length > hit.ws.length || (p.ws.length === hit.ws.length && pt > best))) { hit = p; best = pt; }
    }
    if (hit) { out.push({ s: tk[i].s, e: tk[i + hit.ws.length - 1].e, k: hit.k }); i += hit.ws.length - 1; continue; }
    const w = tk[i].w, pre = text[tk[i].s - 1] || '';
    if (/\d/.test(pre) && w !== 'M') continue;                                 // 1A、48D などの英字
    if (w.length === 1 && w !== 'M' && !(w === 'a' ? /^$|[\s“"(（]/.test(pre) && /^(?:\s|$)/.test(text.slice(tk[i].e)) : /^[AI]$/.test(w) && /^\s+[a-z]/.test(text.slice(tk[i].e)))) continue;
    if (w === 'M' && !/\d/.test(pre)) continue;
    const k = lookWord(w); if (k) out.push({ s: tk[i].s, e: tk[i].e, k });
  }
  if (!skip) unitMemo.set(text, out);
  return out;
}
/* 単語と言い回し：ここまで */
const hl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<span class="hl">$1</span>');

/* ---------------- 保存 ---------------- */
const KEY = 'eigo-usgaap-v1', APP = 'eigo-monosashi-v1';
const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 保存できない環境でも動かす */ } };
const S = read(KEY);
S.q = S.q || {};       // 用語 -> {b:段階, d:次に出す時刻, n:回数, c:正解数}
S.ch = S.ch || {};     // 章 -> {s:正解数, n:問題数, t:時刻}
S.best = S.best || {}; // ゲーム -> 自己ベスト
const save = () => write(KEY, S);
// アプリ本体（英語のものさし）と共有する学習記録。別のタブで動いていても壊さないよう、書く直前に読み直す
function countAnswer() {
  const a = read(APP); a.days = a.days || {};
  const k = dayKey(new Date()); a.days[k] = (a.days[k] || 0) + 1; write(APP, a);
}
const accent = () => { const s = read(APP).set; return s && s.accent === 'uk' ? 'uk' : 'us'; };
const inBook = w => { const a = read(APP).words; return !!(a && a[normText(w).toLowerCase()]); };
function toggleBook(w) {
  const t = info(w); if (!t) return false;
  const a = read(APP); a.words = a.words || {};
  const k = normText(t.w).toLowerCase();
  if (a.words[k]) delete a.words[k];
  else a.words[k] = { box: 0, due: Date.now(), ctx: plain(t.ex), added: Date.now(), s: 'usgaap' };
  write(APP, a);
  return !!a.words[k];
}

/* ---------------- 音声 ---------------- */
function normText(t) { return String(t).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim(); }
function audioHash(t) { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }
const AUX = window.EIGO && EIGO.UGAUDIO || {};                                 // 名詞と動詞で読みがちがう用語の、音声の名前
const srcWord = (w, ac) => '/eigo/audio/w/' + (ac || accent()) + '/' + audioHash(normText(AUX[w] || w).toLowerCase()) + '.mp3';
const srcSent = s => '/eigo/audio/s/us/' + audioHash(normText(s)) + '.mp3';
const Snd = {
  a: null, btn: null,
  stop() { if (this.a) { this.a.onended = this.a.onerror = null; this.a.pause(); this.a = null; } if (this.btn) this.btn.classList.remove('playing'); this.btn = null; },
  play(src, btn, done, rate) {
    const again = btn && this.btn === btn;
    this.stop();
    if (again) return;                       // 再生中にもう一度押すと止まる
    const a = new Audio(src); this.a = a; this.btn = btn || null;
    if (rate) a.playbackRate = rate;
    if (btn) btn.classList.add('playing');
    const end = ok => { if (this.a !== a) return; this.stop(); if (done) done(ok); };
    a.onended = () => end(true);
    a.onerror = () => { end(false); if (!done) toast('音声を読み込めませんでした'); };
    const p = a.play(); if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError') end(false); });
  }
};
const sayBtn = (s, label) => `<button class="ib sm" type="button" data-say="${esc(s)}" aria-label="${esc(label || '文を聞く')}">🔊</button>`;
const wordBtn = (w, ac, label) => `<button class="ib sm" type="button" data-word="${esc(w)}"${ac ? ` data-ac="${ac}"` : ''} aria-label="${esc(label || w)} の発音を聞く${ac ? (ac === 'uk' ? '（英音）' : '（米音）') : ''}">🔊${ac ? `<small>${ac === 'uk' ? '英' : '米'}</small>` : ''}</button>`;
const starBtn = w => { const on = inBook(w); return `<button class="ib sm${on ? ' on' : ''}" type="button" data-star="${esc(w)}" aria-pressed="${on}" aria-label="${esc(w)} を単語帳に入れる">${on ? '★' : '☆'}</button>`; };

// 動画のページで、YouTubeのプレーヤーが出ている場所。その上には、何も重ねない（YouTubeの決まり）
const keepOut = () => { const e = $('.mv-v.live'); return e && e.getBoundingClientRect(); };
let toastT = 0;
function toast(m) {
  let t = $('#toast'); if (!t) { t = d.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); d.body.appendChild(t); }
  t.textContent = m; t.removeAttribute('style');
  const K = keepOut(), vw = d.documentElement.clientWidth, h = t.offsetHeight;
  if (K && K.bottom > window.innerHeight - h - 30 && K.top < window.innerHeight) {                     // いつもの場所（画面の下）に、動画がかかっているとき
    if (vw - K.right > 260) t.style.cssText = `left:${(K.right + vw) / 2}px;max-width:${vw - K.right - 24}px;border-radius:16px`;   // 右（台本の側）へ
    else t.style.bottom = Math.min(window.innerHeight - h - 6, window.innerHeight - K.top + 8) + 'px';                               // 動画のすぐ上へ
  }
  t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------------- ふきだし ----------------
   PCでは、英語にカーソルを合わせるだけで、発音・意味・例文が出る（スマホでは、押すと出る）。
   点線の用語だけでなく、本文・図・表・例文のどの英語でも同じ。ページの中身は書き換えず、
   カーソルの下にある文字を調べて、その単語や言い回しを引く */
const POS = { n: '名', v: '動', adj: '形', adv: '副', prep: '前', conj: '接', pron: '代', det: '限', aux: '助', phr: '句', num: '数', pn: '固', int: '間' };
// 見出しを引いて、ふきだしに出す中身にする
function info(w) {
  const k = T[w] || WD[w] ? w : T[lowKey(w)] || WD[lowKey(w)] ? lowKey(w) : lookWord(w), t = T[k];
  if (t) return { k, w: t.w, ipa: t.ipa, ja: t.ja, side: t.side, note: t.note, ex: t.ex, exja: t.exja, au: t.w };
  let e = WD[k]; if (e && e.to) return info(e.to);
  if (!e) return null;
  const x = !e.x ? null : e.x[0] === 't' ? [plain(TERMS[+e.x.slice(1)].ex), TERMS[+e.x.slice(1)].exja] : SENT[+e.x];
  return { k, w: e.w, p: e.p, ipa: e.ipa, ja: e.ja, ex: x ? markIn(x[0], k) : '', exja: x ? x[1] : '', au: e.au };
}
// 例文の中の、その語のところに印（**）をつける
function markIn(en, k) {
  let u = units(en).find(x => x.k === k), m;
  if (!u) { TOK.lastIndex = 0; while ((m = TOK.exec(en))) if (lookWord(m[0]) === k) { u = { s: m.index, e: m.index + m[0].length }; break; } }
  return u ? en.slice(0, u.s) + '**' + en.slice(u.s, u.e) + '**' + en.slice(u.e) : en;
}
// 語のつくり：2語以上の用語や言い回しを、ばらばらの語の意味で見せる
const MINOR = /^(?:an?|the|of|and|or|for|to|in|on|at|by|with|from|as|per|is|are|be|do|we|me|I|am|net)$/;
const gist = ja => ja.replace(/[（(][^）)]*[）)]/g, '').split(/[；・、。]/)[0].trim();
function partsOf(e) {
  const o = units(e.w, e.k).map(u => ({ t: e.w.slice(u.s, u.e), k: u.k })).filter(u => !MINOR.test(u.t));
  return o.length < 2 ? '' : `<div class="pop-mk"><b>語のつくり</b>${o.map(u => `<button type="button" data-look="${esc(u.k)}"><span class="en" lang="en">${esc(u.t)}</span> ${esc(gist(info(u.k).ja))}</button>`).join('<i>＋</i>')}</div>`;
}
// 和訳が近くに見えていない英文では、ふきだしに文の意味も出す（用語の例文と、words.js の UGSENT にある文）
const SJ = Object.create(null);
SENT.forEach(a => { SJ[a[0]] = a[1]; }); TERMS.forEach(t => { SJ[normText(plain(t.ex))] = t.exja; });
function sentAt(el) {
  for (let i = 0; el && i < 5; i++, el = el.parentElement) {
    if (el.textContent.length > 400) return '';
    const ja = SJ[normText(el.textContent.replace(/🔊/g, ''))];
    if (ja) return el.parentElement && el.parentElement.textContent.indexOf(ja) >= 0 ? '' : ja;
  }
  return '';
}

const pop = d.createElement('div'), mk = d.createElement('div');
pop.className = 'pop tpop'; pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '英語の発音と意味');
mk.className = 'wmk'; mk.setAttribute('aria-hidden', 'true');
d.body.appendChild(mk); d.body.appendChild(pop);
const canHover = !!window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
let hoverSet = true;                                         // アプリの設定「カーソルを合わせると意味を出す」に合わせる
const readSet = () => { const x = read(APP).set; hoverSet = !x || x.hover !== false; };
readSet(); window.addEventListener('focus', readSet); window.addEventListener('storage', readSet);

let cur = null, next = null, mute = null, tShow = 0, tHide = 0;   // cur：いま出している相手　next：まもなく出す相手　mute：ボタンを押した場所（そこを離れるまで出さない）
const sameHit = (a, b) => !!a && !!b && a.el === b.el && a.n === b.n && a.s === b.s;
const inBox = (r, x, y, m) => x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m;
// 問題に答える前は、問いと選択肢の上では出さない（答えが見えてしまうため）。穴埋めの文は、読むために引ける
function hush(el) {
  const q = el.closest('.qz'), part = q && el.closest('.qs,.opts,.bigq,.bins,.pm2');
  if (!part || !$('.opts .opt:not(:disabled),.bins button,.pm2 button:not(:disabled)', q)) return false;
  return !(part.classList.contains('qs') && $('.blank', part));
}
// 画面の位置（x, y）にある英語を探す：{el, n:文字のノード, s, e:何文字目か, k:見出し, t:表記, b:位置}
function hitAt(x, y, el) {
  if (!el || el.nodeType !== 1 || el.closest('input,select,textarea,.ipa,.pop-w,.wmk,#toast') || hush(el)) return null;
  const r = d.createRange(); let near = null;
  for (let n = el.firstChild; n; n = n.nextSibling) {
    if (n.nodeType !== 3 || !/[A-Za-z]/.test(n.data)) continue;
    r.selectNodeContents(n);
    if (!Array.prototype.some.call(r.getClientRects(), b => inBox(b, x, y, 3))) continue;
    for (const u of units(n.data)) {
      r.setStart(n, u.s); r.setEnd(n, u.e);
      const bs = Array.prototype.slice.call(r.getClientRects()), b = bs.find(q => inBox(q, x, y, 3));
      if (!b) continue;
      const h = { el, n, s: u.s, k: u.k, t: n.data.slice(u.s, u.e), b, bs };
      if (inBox(b, x, y, 0)) return h;
      near = near || h;                                                                                // 語と語のあいだのすき間では、近いほうの語にする
    }
  }
  return near;
}
const btnHit = (b, x, y) => { const bs = Array.prototype.slice.call(b.getClientRects()); return { el: b, n: null, s: 0, k: b.dataset.t, t: '', b: bs.find(q => inBox(q, x, y, 3)) || b.getBoundingClientRect() }; };

function hidePop() {
  clearTimeout(tShow); clearTimeout(tHide); tHide = 0; next = null;
  if (cur) cur.el.classList.remove('act');
  cur = null; pop.hidden = true; mk.innerHTML = '';
}
// 図10-2（増減の文を5つの部品に色分けした図）の、部品の役割
const PARTS = { 'p-what': ['何が', 'この文の主語。まず「どの行の話か」をつかみます。'], 'p-how': ['どう動いた', '動詞と数字。increased / decreased / was のどれかがほとんどです。'], 'p-when': ['いつ・いつと比べて', '期間と、比べる相手。for the … ended（〜までの期間）、compared to、from が目印です。'], 'p-why': ['なぜ', '主な理由。primarily due to、driven by、as a result of が目印。経営者による説明の、中心になる部分です。'], 'p-off': ['逆向きの要因', 'partially offset by、offset in part by が目印。良い話の裏にある、悪い話（またはその逆）を探せます。'] };
function fillPop(e, h) {
  const sq = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const form = h.t && sq(h.t) !== sq(e.w) ? `<div class="pop-form"><span class="en" lang="en">${esc(h.t)}</span> は、この語の変化形</div>` : '', sj = h.el ? sentAt(h.el) : '';
  const ro = h.el && h.el.closest('.sent span'), rk = ro && Object.keys(PARTS).find(k => ro.classList.contains(k));
  pop.innerHTML = `<button class="pop-x" type="button" aria-label="閉じる">×</button>
    <div class="pop-head"><div><div class="pop-w" lang="en">${esc(e.w)}</div>${form}</div></div>
    <div class="pop-ipa">${e.ipa ? `<span class="ipa" lang="en">/${esc(e.ipa)}/</span>` : ''}<span class="pop-btns">${wordBtn(e.au, 'us', e.w)}${wordBtn(e.au, 'uk', e.w)}${starBtn(e.w)}</span></div>
    <div class="pop-ja">${e.p && POS[e.p] ? `<span class="pos">${POS[e.p]}</span>` : ''}<b>${esc(e.ja)}</b>${e.side ? ` <span class="pill pill-line">${SIDE[e.side]}</span>` : ''}</div>
    ${e.note ? `<p class="pop-note">${esc(e.note)}</p>` : ''}${partsOf(e)}
    ${e.ex ? `<div class="pop-ex"><p class="en" lang="en">${sayBtn(plain(e.ex))} ${hl(e.ex)}</p><p class="ja">${esc(e.exja)}</p></div>` : ''}
    ${sj && sj !== e.exja ? `<p class="pop-sj"><b>いまの文の意味</b>${esc(sj)}</p>` : ''}${rk ? `<p class="pop-sj"><b>この部分の役割</b>${PARTS[rk][0]}</p>` : ''}`;
}
function openPop(h) {
  const e = info(h.k); if (!e) return;
  hidePop(); cur = h; h.el.classList.add('act');
  if (h.bs) mk.innerHTML = h.bs.map(b => `<i style="left:${b.left + window.scrollX}px;top:${b.top + window.scrollY}px;width:${b.width}px;height:${b.height}px"></i>`).join('');
  fillPop(e, h); pop.style.maxHeight = ''; pop.hidden = false; pop.scrollTop = 0;
  const r = h.b, pw = pop.offsetWidth, ph = pop.offsetHeight, vw = d.documentElement.clientWidth;
  const bar = $('.rul'), top = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
  const below = r.top - ph - 14 < top && (r.bottom + ph + 12 < window.innerHeight || r.top - top < window.innerHeight - r.bottom);   // 上に空きがあれば、上に出す（すぐ下にある和訳や、次の行を隠さない）
  let x = clamp(r.left + r.width / 2 - pw / 2, 10, Math.max(10, vw - pw - 10)), y = below ? r.bottom + 8 : Math.max(r.top - ph - 8, Math.min(r.top - ph - 1, top + 2));
  const K = keepOut();
  if (K && x < K.right + 6 && x + pw > K.left - 6 && y < K.bottom + 6 && y + ph > K.top - 6) {         // 動画にかかるときは、よける
    const fit = (a, b) => { const m = Math.max(150, b - a); if (ph > m) pop.style.maxHeight = m + 'px'; return Math.min(ph, m); };   // a から b までのあいだに収める（入りきらない分は、中で送る）
    if (r.left > K.right && K.right + pw + 12 <= vw) x = K.right + 8;                                   // 右の台本の語：右へよせる
    else if (r.top >= K.bottom - 4) {                                                                   // 動画より下の語：広いほう（語の下か、動画と語のあいだ）へ
      const dn = window.innerHeight - r.bottom - 16, up = r.top - K.bottom - 16;
      if (ph <= dn || dn >= up) { fit(r.bottom + 8, window.innerHeight - 8); y = r.bottom + 8; } else y = r.top - 8 - fit(K.bottom + 8, r.top - 8);
    } else {                                                                                            // 動画より上の語：語の横で、動画の手前まで
      const m = fit(6, K.top - 8); y = Math.max(6, Math.min(r.top - 20, K.top - 8 - m)); x = r.right + pw + 22 <= vw ? r.right + 12 : r.left - pw - 12 >= 10 ? r.left - pw - 12 : x;
    }
  }
  pop.style.left = (x + window.scrollX) + 'px'; pop.style.top = (y + window.scrollY) + 'px';
}
// PC：カーソルを合わせる
let mv = null, raf = 0, lx = -1, ly = -1;
function onMove() {
  raf = 0; const el = mv.target;
  if (!el || el.nodeType !== 1 || mv.buttons) { clearTimeout(tShow); next = null; return; }          // 文字を選んでいるあいだは出さない
  if (el.closest('.pop')) { clearTimeout(tShow); clearTimeout(tHide); tHide = 0; next = null; return; }
  const b = el.closest('button[data-t]'), h = b ? btnHit(b, mv.clientX, mv.clientY) : hitAt(mv.clientX, mv.clientY, el);
  if (mute && !sameHit(h, mute.h) && Math.hypot(mv.clientX - mute.x, mv.clientY - mute.y) > 30) mute = null;
  if (!h || mute) { clearTimeout(tShow); next = null; if (cur && !tHide) tHide = setTimeout(hidePop, 260); return; }
  if (sameHit(h, cur)) { clearTimeout(tShow); clearTimeout(tHide); tHide = 0; next = null; return; }
  if (sameHit(h, next)) return;
  clearTimeout(tShow); next = h; tShow = setTimeout(() => openPop(h), !b && el.closest('button,a,label,summary') ? 420 : 110);   // 押すためのボタンの上では、操作のじゃまをしないよう、少し待ってから出す
}
if (canHover) {
  d.addEventListener('mousemove', ev => {
    if (!hoverSet || (ev.screenX === lx && ev.screenY === ly)) return;                                 // ページが動いただけのときは出さない
    lx = ev.screenX; ly = ev.screenY; mv = ev; if (!raf) raf = requestAnimationFrame(onMove);
  }, { passive: true });
  d.documentElement.addEventListener('mouseleave', () => { clearTimeout(tShow); next = null; if (cur && !tHide) tHide = setTimeout(hidePop, 260); });
}
d.addEventListener('scroll', ev => { if (cur && ev.target !== d && !pop.contains(ev.target)) hidePop(); }, true);
const tBtn = (w, label) => `<button class="t" type="button" data-t="${esc(w)}" lang="en">${esc(label || w)}</button>`;

d.addEventListener('click', ev => {
  const e = ev.target;
  let b;
  if ((b = e.closest('button[data-t]'))) {
    if (cur && cur.el === b) { if (!canHover) hidePop(); }                                             // スマホでは、もう一度押すと閉じる
    else openPop(btnHit(b, ev.clientX, ev.clientY));
    return;
  }
  if ((b = e.closest('[data-word]'))) { Snd.play(srcWord(b.dataset.word, b.dataset.ac), b); return; }
  if ((b = e.closest('[data-say]'))) { Snd.play(srcSent(b.dataset.say), b); return; }
  if ((b = e.closest('[data-star]'))) {
    const w = b.dataset.star, on = toggleBook(w);
    $$('[data-star]').forEach(x => { if (x.dataset.star === w) { x.classList.toggle('on', on); x.textContent = on ? '★' : '☆'; x.setAttribute('aria-pressed', on); } });
    toast(on ? `「${w}」を英語のものさしの単語帳に入れました` : '単語帳から外しました');
    return;
  }
  if (e.closest('.pop-x')) { hidePop(); return; }
  if (e.closest('.pop')) {                                                                             // ふきだしの中の英語も、押すと引ける
    const h = (b = e.closest('[data-look]')) ? { k: b.dataset.look, t: '' } : hitAt(ev.clientX, ev.clientY, e), x = h && info(h.k);
    if (x) { fillPop(x, { t: h.t }); pop.scrollTop = 0; }
    return;
  }
  const h = hitAt(ev.clientX, ev.clientY, e);
  if (ev.composedPath().some(x => x.matches && x.matches('a,button,label,input,select,summary'))) { hidePop(); mute = { h, x: ev.clientX, y: ev.clientY }; return; }               // ボタンやリンクは、いつもの働きを優先する（押すと描き直す図もあるので、押した時点の親をたどる）
  if (!h) { hidePop(); return; }
  if (sameHit(h, cur)) { if (!canHover) hidePop(); return; }
  if (!String(window.getSelection() || '')) openPop(h);
});
const mainEl = $('main'); if (mainEl) mainEl.addEventListener('click', () => {});                      // iPhone・iPadで、本文を押したことが伝わるようにする
d.addEventListener('keydown', ev => { if (ev.key === 'Escape') { hidePop(); } });
// つまみ：左側をものさしの色で塗る
const paint = r => { const a = +r.min, b = +r.max; r.style.setProperty('--p', ((+r.value - a) / (b - a) * 100) + '%'); };
d.addEventListener('input', ev => { if (ev.target.classList.contains('rng')) paint(ev.target); }, true);

/* ---------------- 会社の数字（index.html の表を読む） ---------------- */
const D = Object.create(null);
function num(s) {
  s = String(s).replace(/[,\s$%]/g, '');
  if (s === '' || s === '—' || s === '–') return s === '' ? NaN : 0;
  const neg = /^\(.*\)$/.test(s) || /^[-−]/.test(s);
  const v = parseFloat(s.replace(/[()−-]/g, ''));
  return neg ? -v : v;
}
$$('tr[data-k]').forEach(tr => { D[tr.dataset.k] = $$('td.n', tr).map(td => num(td.textContent)); });
const V = (k, i) => { const a = D[k]; return a && isFinite(a[i || 0]) ? a[i || 0] : NaN; };     // 単位は千ドル
const M = (v, dg) => (Math.abs(v) / 1000).toLocaleString('en-US', { minimumFractionDigits: dg == null ? 1 : dg, maximumFractionDigits: dg == null ? 1 : dg });   // 百万ドル
const pct = (v, dg) => (v * 100).toFixed(dg == null ? 1 : dg) + '%';

/* ---------------- 図の部品 ---------------- */
const FIG = Object.create(null);
const seg = (opts, on) => `<div class="seg" role="group">${opts.map(o => `<button type="button" data-v="${o[0]}" aria-pressed="${o[0] === on}">${o[1]}</button>`).join('')}</div>`;
function onSeg(el, fn) {
  el.addEventListener('click', ev => {
    const b = ev.target.closest('.seg button,.pick button'); if (!b || !el.contains(b)) return;
    $$('button', b.parentNode).forEach(x => x.setAttribute('aria-pressed', x === b)); fn(b.dataset.v, b);
  });
}
/* 横向きの滝：rows=[{en,ja,v,t:'tot'|undefined,c:色,k}]。値は fmt で文字にする */
function waterfall(rows, fmt, opt) {
  opt = opt || {};
  let cur = 0, lo = 0, hi = 0;
  const r = rows.map(o => {
    let a, b;
    if (o.t === 'tot') { a = 0; b = o.v; cur = o.v; } else { a = cur; b = cur + o.v; cur = b; }
    if (o.t === 'tot' && opt.base != null) a = opt.base;
    lo = Math.min(lo, a, b); hi = Math.max(hi, a, b);
    return { o, a, b };
  });
  if (opt.base != null) lo = opt.base;
  const sp = hi - lo || 1, P = v => (v - lo) / sp * 100;
  return `<ol class="wf" style="--z:${P(Math.max(lo, 0))}%">` + r.map(({ o, a, b }) => {
    const x0 = Math.min(P(a), P(b)), w = Math.abs(P(b) - P(a)), neg = b < a;
    return `<li class="${o.t === 'tot' ? 'tot' : ''}${neg ? ' neg' : ''}"${o.k ? ` data-i="${o.k}"` : ''}>
      <span class="lb"><span class="en" lang="en">${o.term ? tBtn(o.term, o.en) : esc(o.en)}</span><span class="ja">${esc(o.ja)}</span></span>
      <span class="trk"><i class="br fill ${o.c}" style="left:${x0.toFixed(2)}%;width:${w.toFixed(2)}%"></i></span>
      <span class="v">${o.t === 'tot' ? '' : o.v >= 0 ? '+' : '−'}${fmt(o.v)}${o.sub ? `<small>${o.sub}</small>` : ''}</span></li>`;
  }).join('') + '</ol>';
}
// 表の1行を、図の1行にする（英語・日本語・1つめの数字）
const rowOf = tr => { const en = $('th .en', tr).textContent, j = $('th .ja', tr); return { en, ja: j ? j.textContent : '', v: num($('td.n', tr).textContent), term: term(en) ? en : '' }; };
/* 縦棒の列：items=[{l:下の文字, v:値, s:上の文字, c:色}] */
function columns(items, h, opt) {
  opt = opt || {};
  const mx = opt.max || Math.max.apply(null, items.map(i => i.v)) || 1;
  return `<div class="cols" style="min-height:${h + 40}px">` + items.map((it, i) =>
    `<${opt.btn ? `button type="button" data-i="${i}"` : 'div'} class="col${it.on ? ' on' : ''}"><span class="col-b" style="height:${h + 20}px"><b>${it.s}</b><i class="fill ${it.c}" style="height:${Math.max(it.v > 0 ? 2 : 0, it.v / mx * h).toFixed(1)}px"></i></span><small>${it.l}</small></${opt.btn ? 'button' : 'div'}>`).join('') + '</div>';
}

/* ---------------- 図：配線図 ---------------- */
FIG.wiring = el => {
  const dna = V('dna'), rows = {
    pl: [['sales', 'Net sales', '純売上高', V('sales')], ['cost', 'Costs and expenses', '売上原価・営業費用', -(V('cogs') + V('opex')), '減価償却費を含む'], ['ni', 'Net income', '当期純利益', V('ni')], ['nia', 'Attributable to Amkor', 'Amkorの株主の分', V('nia')]],
    cf: [['cf-ni', 'Net income', '当期純利益', V('cf_ni')], ['cf-da', 'Depreciation and amortization', '減価償却費など', dna], ['cf-capex', 'Payments for PP&E', '設備の購入', V('cf_capex')], ['cf-end', 'Cash, end of period', '期末の現金', V('cf_end')]],
    bs: [['bs-cash', 'Cash and cash equivalents', '現金及び現金同等物', V('cash')], ['bs-ppe', 'Property, plant and equipment, net', '有形固定資産', V('ppe')], ['bs-debt', 'Debt', '借入金・社債', V('debt_cur') + V('ltd')], ['bs-re', 'Retained earnings', '利益剰余金', V('re')]]
  };
  const W = [
    { id: 'w1', a: 'ni', b: 'cf-ni', t: '利益 → CFの出発点', h: `損益計算書の最後に出た <b>Net income（$${M(V('ni'))} million）</b>は、キャッシュ・フロー計算書のいちばん上の行になります。ここから「現金とのズレ」を直していきます。` },
    { id: 'w2', a: 'nia', b: 'bs-re', t: '利益 → 利益剰余金', h: `Amkorの株主の分（$${M(V('nia'))} million）は、配当に回した分を除いて、貸借対照表の <b>Retained earnings</b> に積み上がります。利益剰余金は、創業以来の利益の「残り」です。` },
    { id: 'w3', a: 'cost', b: 'cf-da', c: 'bs-ppe', t: '減価償却費は、3つの表に顔を出す', h: `PLでは費用、CFでは「現金は出ていない」ので足し戻し（+$${M(dna)} million）、BSでは設備の帳簿価額を減らします。<b>同じ金額が3か所に現れる</b>、いちばん大事な配線です。（この金額には、無形資産などの償却も含みます）` },
    { id: 'w4', a: 'cf-capex', b: 'bs-ppe', t: '設備の購入 → 有形固定資産', h: `買った年の費用にはなりません。CFでは投資活動の支出（$${M(V('cf_capex'))} million）、BSでは資産の増加になり、費用になるのは、使い始めてからの<b>減価償却</b>を通してです。` },
    { id: 'w5', a: 'cf-end', b: 'bs-cash', t: '期末の現金 → BSの現金', h: `CF計算書のゴールは、BSの現金です。US-GAAPでは<b>使い道が制限された現金（restricted cash）も合わせた額</b>で示すので、BSの現金（$${M(V('cash'))} million）に、制限付きの現金（$${M(V('cf_end') - V('cash'))} million）を足すと一致します。` }
  ];
  const die = (k, en, ja) => `<div class="wdie" data-die="${k}"><h4 lang="en">${en}<small>${ja}</small></h4>${rows[k].map(r => `<div class="wrow2" data-r="${r[0]}"><span lang="en">${r[1]}<small>${r[2]}</small></span><span class="num">${r[3] < 0 ? '(' + M(r[3]) + ')' : M(r[3])}</span></div>`).join('')}</div>`;
  el.innerHTML = `<div class="pick" role="group" aria-label="ワイヤを選ぶ">${W.map((w, i) => `<button type="button" data-v="${w.id}" aria-pressed="false">${'①②③④⑤'[i]} ${w.t}</button>`).join('')}</div>
    <div class="wire">${die('pl', 'Income Statement', '損益計算書')}${die('cf', 'Cash Flows', 'キャッシュ・フロー計算書')}${die('bs', 'Balance Sheet', '貸借対照表')}<svg aria-hidden="true"></svg></div>
    <div class="say-box" aria-live="polite"><p>上のボタンを押すと、金のワイヤがどの数字とどの数字をつないでいるかが光ります。単位は百万ドル。</p></div>`;
  const box = $('.wire', el), svg = $('svg', box);
  const at = id => { const r = $(`[data-r="${id}"]`, box).getBoundingClientRect(), o = box.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, y: r.top - o.top + r.height / 2, top: r.top - o.top }; };
  function draw() {
    const ds = $$('.wdie', box), one = ds[1].offsetTop > ds[0].offsetTop + 20; let h = '';   // 縦に積まれているか
    const link = (p, q, id, k) => {
      let path, e1, e2;
      if (one) { const bulge = 14 + k * 6; path = `M${p.r} ${p.y} C ${p.r + bulge} ${p.y}, ${q.r + bulge} ${q.y}, ${q.r} ${q.y}`; e1 = [p.r, p.y]; e2 = [q.r, q.y]; }
      else { const fwd = p.l < q.l, x1 = fwd ? p.r : p.l, x2 = fwd ? q.l : q.r, dx = Math.abs(x2 - x1) * .5 + 6, s = fwd ? 1 : -1; path = `M${x1} ${p.y} C ${x1 + dx * s} ${p.y - 26}, ${x2 - dx * s} ${q.y - 26}, ${x2} ${q.y}`; e1 = [x1, p.y]; e2 = [x2, q.y]; }
      h += `<path class="wl" data-w="${id}" d="${path}"/><circle class="wb" cx="${e1[0]}" cy="${e1[1]}" r="4"/><circle class="wb" cx="${e2[0]}" cy="${e2[1]}" r="4"/>`;
    };
    W.forEach((w, i) => { link(at(w.a), at(w.b), w.id, i); if (w.c) link(at(w.b), at(w.c), w.id, i + 1); });
    svg.innerHTML = h;
  }
  let cur = null;
  function pick(id) {
    cur = id; const w = W.find(x => x.id === id);
    box.classList.toggle('sel', !!w);
    $$('.wl', svg).forEach(p => p.classList.toggle('hot', !!w && p.dataset.w === id));
    $$('.wrow2', box).forEach(r => r.classList.toggle('hot', !!w && [w.a, w.b, w.c].indexOf(r.dataset.r) >= 0));
    if (w) $('.say-box', el).innerHTML = `<p>${w.h}</p>`;
  }
  onSeg(el, v => pick(v));
  draw(); return () => { draw(); if (cur) pick(cur); };
};

/* ---------------- 図：実物の財務諸表（表は index.html にある） ---------------- */
FIG.fs = el => {
  const bar = d.createElement('div');
  bar.innerHTML = seg([['bs', '<span class="en">Balance Sheets</span>'], ['pl', '<span class="en">Statements of Income</span>'], ['cf', '<span class="en">Statements of Cash Flows</span>']], 'bs') +
    ` <label class="check"><input type="checkbox" class="eo"> 日本語を隠して、英語だけで読む</label>`;
  el.insertBefore(bar, el.firstChild);
  const show = v => $$('.fs', el).forEach(x => { x.hidden = x.dataset.fs !== v; });
  onSeg(bar, show); show('bs');
  $('.eo', bar).addEventListener('change', e => el.classList.toggle('enonly', e.target.checked));
};

/* ---------------- 図：取引シミュレーター（仮の取引） ---------------- */
FIG.sim = el => {
  const TX = [
    { en: 'We borrowed $300 from a bank.', ja: '銀行から300借りた', je: [['Dr', 'Cash', 300], ['Cr', 'Long-term debt', 300]], ch: { cash: 300, debt: 300 }, cf: ['f', 300], why: '借りたお金は「売上」ではないので、PLは動きません。CFは財務活動です。' },
    { en: 'We received a $200 machine, not yet paid.', ja: '200の装置が届いた（代金はまだ）', je: [['Dr', 'Property, plant and equipment', 200], ['Cr', 'Capital expenditures payable', 200]], ch: { ppe: 200, cxp: 200 }, why: '資産と負債が同時に増えます。現金は動いていないので、CF計算書の本体には出ません（注記に「現金を伴わない投資」として書きます）。' },
    { en: 'We paid $200 for the machine.', ja: '装置の代金200を払った', je: [['Dr', 'Capital expenditures payable', 200], ['Cr', 'Cash', 200]], ch: { cxp: -200, cash: -200 }, cf: ['i', -200], why: 'ここで初めて、CFの投資活動に「設備投資」が出ます。' },
    { en: 'We bought $30 of materials on credit.', ja: '材料30をツケで買った', je: [['Dr', 'Inventories', 30], ['Cr', 'Accounts payable', 30]], ch: { inv: 30, ap: 30 }, why: '買った時点では費用ではありません。使うまでは「棚卸資産」です。' },
    { en: 'We used the $30 of materials.', ja: 'その材料30を使った', je: [['Dr', 'Cost of sales', 30], ['Cr', 'Inventories', 30]], ch: { inv: -30, re: -30 }, pl: { x: 30 }, why: '使った分が売上原価になります。利益が減り、資本（利益剰余金）も減ります。' },
    { en: 'We performed $150 of test services and billed the customer.', ja: '検査を終え、150を請求した', je: [['Dr', 'Accounts receivable', 150], ['Cr', 'Net sales', 150]], ch: { ar: 150, re: 150 }, pl: { r: 150 }, why: '現金はまだですが、売上は計上します。これが発生主義（accrual basis）です。' },
    { en: 'The customer paid us $150.', ja: '顧客から150が入金された', je: [['Dr', 'Cash', 150], ['Cr', 'Accounts receivable', 150]], ch: { cash: 150, ar: -150 }, cf: ['o', 150], why: '売掛金が現金に入れ替わるだけ。PLは動きません（売上はもう計上済みです）。' },
    { en: 'We recorded depreciation of $20.', ja: '減価償却費20を計上した', je: [['Dr', 'Cost of sales', 20], ['Cr', 'Accumulated depreciation', 20]], ch: { ppe: -20, re: -20 }, pl: { x: 20 }, why: '費用は増えるのに、現金は1円も出ていきません。だからCFで「足し戻す」のです。' },
    { en: 'We accrued $25 of wages for December.', ja: '12月分の賃金25を見越計上した', je: [['Dr', 'Cost of sales', 25], ['Cr', 'Accrued expenses', 25]], ch: { acc: 25, re: -25 }, pl: { x: 25 }, why: '支払いは翌月でも、働いてもらった月の費用にします。' },
    { en: 'We paid a $15 dividend.', ja: '配当15を払った', je: [['Dr', 'Retained earnings', 15], ['Cr', 'Cash', 15]], ch: { cash: -15, re: -15 }, cf: ['f', -15], why: '配当は費用ではありません。PLを通らずに、利益剰余金を直接減らします。' },
    { en: 'The customer sent us its wafers for assembly.', ja: '顧客から、組立用のウエハーを預かった', je: [], ch: {}, why: '仕訳なし（No entry）。所有権は顧客のままなので、どんなに高価なウエハーでも、自社の棚卸資産にはなりません。後工程の会社らしい取引です。' }
  ];
  const N = { cash: ['Cash', '現金', 'a'], ar: ['Accounts receivable', '売掛金', 'a'], inv: ['Inventories', '棚卸資産', 'a'], ppe: ['PP&E, net', '設備', 'a'], ap: ['Accounts payable', '買掛金', 'l'], acc: ['Accrued expenses', '未払費用', 'l'], cxp: ['Capex payable', '設備の未払金', 'l'], debt: ['Long-term debt', '長期借入金', 'l'], cs: ['Common stock', '資本金', 'q'], re: ['Retained earnings', '利益剰余金', 'q'] };
  const init = () => ({ b: { cash: 400, ar: 0, inv: 0, ppe: 200, ap: 0, acc: 0, cxp: 0, debt: 0, cs: 500, re: 100 }, r: 0, x: 0, o: 0, i: 0, f: 0 });
  let s = init(), last = -1;
  function render(ch) {
    const b = s.b, A = ['cash', 'ar', 'inv', 'ppe'], L = ['ap', 'acc', 'cxp', 'debt', 'cs', 're'];
    const ta = A.reduce((n, k) => n + b[k], 0), tl = L.reduce((n, k) => n + b[k], 0), mx = Math.max(ta, tl, 1100);
    const stack = ks => ks.filter(k => b[k] !== 0 || (ch && ch[k])).map(k => `<div class="sim-b ${N[k][2]}${ch && ch[k] ? ' flash2' : ''}" style="height:${Math.max(b[k] > 0 ? 8 : 0, b[k] / mx * 100)}%"><span lang="en">${N[k][0]}</span><b class="num">${b[k] < 0 ? '(' + -b[k] + ')' : b[k]}</b></div>`).join('');
    const sg = v => v === 0 ? '0' : v > 0 ? '<span class="up">+' + v + '</span>' : '<span class="dn">−' + -v + '</span>';
    $('.sim-out', el).innerHTML = `<div class="sim-bs"><div class="sim-c">${stack(A)}</div><div class="sim-c">${stack(L)}</div></div>
      <div class="sim-tot"><span>資産 <span class="num">${ta}</span></span><span>負債＋資本 <span class="num">${tl}</span></span></div>
      <div class="sim-r2"><div class="mini"><b>PL <span class="en">Income statement</span></b><div class="${ch && last >= 0 && TX[last].pl && TX[last].pl.r ? 'chg' : ''}"><span>収益</span><span class="num">${s.r}</span></div><div class="${ch && last >= 0 && TX[last].pl && TX[last].pl.x ? 'chg' : ''}"><span>費用</span><span class="num">${s.x ? '(' + s.x + ')' : 0}</span></div><div><span><b>利益</b></span><b class="num">${s.r - s.x < 0 ? '(' + (s.x - s.r) + ')' : s.r - s.x}</b></div></div>
      <div class="mini"><b>CF <span class="en">Cash flows</span></b>${[['o', '営業'], ['i', '投資'], ['f', '財務']].map(q => `<div class="${ch && last >= 0 && TX[last].cf && TX[last].cf[0] === q[0] ? 'chg' : ''}"><span>${q[1]}</span><span class="num">${sg(s[q[0]])}</span></div>`).join('')}</div></div>`;
    const t = TX[last];
    $('.sim-je', el).innerHTML = !t ? '<p class="muted small" style="margin:0">取引を、1から順に押してみてください。どの順でも、何回でも押せます。</p>'
      : `<div class="je">${t.je.length ? t.je.map(j => `<div class="${j[0] === 'Cr' ? 'cr' : ''}"><span class="drcr">${j[0]}.</span> <span class="en" lang="en">${esc(j[1])}</span> <span class="num">${j[2]}</span></div>`).join('') : '<div class="en" lang="en">No entry.</div>'}</div><p style="margin:8px 0 0;font-size:14px">${t.why}</p>`;
    $$('.sim-l button', el).forEach((x, i) => x.classList.toggle('last', i === last));
  }
  el.innerHTML = `<div class="sim"><div><div class="sim-l">${TX.map((t, i) => `<button type="button" data-i="${i}"><i>${i + 1}</i><span class="en" lang="en">${esc(t.en)}</span><small>${t.ja}</small></button>`).join('')}</div></div>
    <div><div class="sim-out"></div><div class="sim-je" aria-live="polite"></div><p style="margin:12px 0 0"><button class="btn btn-line btn-sm" type="button" data-reset>はじめに戻す</button></p></div></div>`;
  el.addEventListener('click', ev => {
    const b = ev.target.closest('[data-i]');
    if (ev.target.closest('[data-reset]')) { s = init(); last = -1; render(); return; }
    if (!b) return;
    last = +b.dataset.i; const t = TX[last];
    Object.keys(t.ch).forEach(k => { s.b[k] += t.ch[k]; });
    if (t.pl) { s.r += t.pl.r || 0; s.x += t.pl.x || 0; }
    if (t.cf) s[t.cf[0]] += t.cf[1];
    render(t.ch);
    const l = $('.sim-l', el), nx = b.nextElementSibling || b;
    if (l.scrollWidth > l.clientWidth + 4) l.scrollTo({ left: nx.offsetLeft - l.offsetLeft - (l.clientWidth - nx.offsetWidth) / 2, behavior: 'smooth' });
  });
  render();
};

/* ---------------- 図：桁のものさし ---------------- */
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function words3(n) { const o = []; if (n >= 100) { o.push(ONES[Math.floor(n / 100)] + ' hundred'); n %= 100; } if (n >= 20) { o.push(TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '')); } else if (n > 0) o.push(ONES[n]); return o.join(' '); }
function inWords(n) { if (!n) return 'zero'; const u = ['', ' thousand', ' million', ' billion', ' trillion'], o = []; let i = 0; while (n > 0) { const g = n % 1000; if (g) o.unshift(words3(g) + u[i]); n = Math.floor(n / 1000); i++; } return o.join(', '); }
function inJa(n) { if (!n) return '0'; const u = ['', '万', '億', '兆']; const o = []; let i = 0; while (n > 0) { const g = n % 10000; if (g) o.unshift(g.toLocaleString('en-US') + u[i]); n = Math.floor(n / 10000); i++; } return o.join(''); }
function shortEn(n) { const u = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]; for (const x of u) if (n >= x[0]) { const v = n / x[0]; return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.0+$|(\.\d*[1-9])0+$/, '$1') + ' ' + x[1]; } return String(n); }
FIG.digits = el => {
  const pre = [['sales', 'Net sales', '売上'], ['nia', 'Net income', '純利益'], ['assets', 'Total assets', '総資産'], ['cf_capex', 'Payments for PP&E', '設備の購入']].map(p => [Math.abs(V(p[0])) * 1000, p[1], p[2]]);
  let v = pre[0][0];
  el.innerHTML = `<div class="pick" role="group">${pre.map((p, i) => `<button type="button" data-v="${p[0]}" aria-pressed="${i === 0}"><span class="en">${p[1]}</span> ${p[2]}</button>`).join('')}</div>
    <div class="dig" aria-hidden="true"><div class="dig-col"><div class="dig-top"></div><div class="dig-g"></div><div class="dig-bot"></div></div></div>
    <div class="rng-l" style="margin-top:14px"><span>つまみを動かして、ほかの金額も試す</span><output></output></div>
    <input class="rng" type="range" min="3" max="12.99" step="0.01" aria-label="金額の大きさ">
    <div class="read3"><div><small>表に in thousands とあるとき</small><b class="num o1"></b></div><div><small>記事や会話での言い方</small><b class="en o2" lang="en"></b></div><div><small>英語で全部読むと</small><span class="en o3" lang="en"></span></div><div><small>日本語では</small><b class="o4"></b></div></div>`;
  const R = $('.rng', el);
  function render() {
    const s = String(v), n = s.length;
    $('.dig-g', el).innerHTML = s.split('').map(c => `<span>${c}</span>`).join('');
    const box = $('.dig-g span', el).getBoundingClientRect().width;
    const braces = (sz, names) => { const o = []; let left = n; const g = []; while (left > 0) { g.unshift(Math.min(sz, left)); left -= sz; } g.forEach((k, i) => { const nm = names[g.length - 1 - i]; o.push(`<span style="width:${(k * box - 2).toFixed(1)}px">${k * box < 40 && nm.length > 5 ? nm.slice(0, 1) + '.' : nm}</span>`); }); return o.join(''); };
    $('.dig-top', el).innerHTML = braces(3, ['', 'thousand', 'million', 'billion', 'trillion']);
    $('.dig-bot', el).innerHTML = braces(4, ['', '万', '億', '兆']);
    $('output', el).textContent = '$' + v.toLocaleString('en-US');
    $('.o1', el).textContent = v % 1000 === 0 ? '$ ' + (v / 1000).toLocaleString('en-US') : '$ ' + Math.round(v / 1000).toLocaleString('en-US') + '（四捨五入）';
    $('.o2', el).textContent = '$' + shortEn(v);
    $('.o3', el).textContent = inWords(v) + ' dollars';
    $('.o4', el).textContent = inJa(v) + 'ドル';
  }
  R.addEventListener('input', () => { const e = +R.value, p = Math.floor(e) - 1; v = Math.round(Math.pow(10, e) / Math.pow(10, p)) * Math.pow(10, p); $$('.pick button', el).forEach(b => b.setAttribute('aria-pressed', 'false')); render(); });
  onSeg(el, x => { v = +x; R.value = Math.log10(v); paint(R); render(); });
  R.value = Math.log10(v); render(); return render;
};

/* ---------------- 図：BSの面積図 ---------------- */
FIG.bsv = el => {
  const G = {
    a: [['cash', 'Cash and cash equivalents', '現金及び現金同等物', 'cash and cash equivalents'], ['sti', 'Short-term investments', '短期投資', 'short-term investments', 'Short-term investments'], ['ar', 'Accounts receivable, net', '売掛金（貸倒引当金を引いた額）', 'accounts receivable'], ['inv', 'Inventories', '棚卸資産', 'inventory'], ['oca', 'Other current assets', 'その他の流動資産', 'current assets', 'Other current'], ['ppe', 'Property, plant and equipment, net', '有形固定資産（償却累計額を引いた額）', 'property, plant and equipment'], ['onca', 'Other noncurrent assets', '使用権資産・のれん・制限付きの現金など', 'noncurrent', 'Other noncurrent']],
    l: [['ap', 'Trade accounts payable', '買掛金', 'accounts payable'], ['acc', 'Accrued expenses', '未払費用', 'accrued expenses'], ['cxp', 'Capital expenditures payable', '設備の未払金', 'capital expenditures payable', 'Capex payable'], ['ocl', 'Debt due within one year and other', '1年以内に返す借入金・短期リース負債', 'current portion of long-term debt', 'Current debt, etc.'], ['ltd', 'Long-term debt', '長期借入金・社債', 'long-term debt'], ['oncl', 'Other non-current liabilities', '退職給付・リース負債・その他', 'pension and severance obligations'], ['eq', 'Total equity', '純資産（株主の分）', 'equity']]
  };
  const X = i => { const v = k => V(k, i); return { cash: v('cash'), sti: v('sti'), ar: v('ar'), inv: v('inv'), oca: v('oca'), ppe: v('ppe'), onca: v('assets') - v('ca') - v('ppe'), ap: v('ap'), acc: v('acc'), cxp: v('cxp'), ocl: v('debt_cur') + v('lease_cur'), ltd: v('ltd'), oncl: v('pens') + v('lease_nc') + v('oncl'), eq: v('eq'), t: v('assets') }; };
  let yr = 0, on = null;
  const y = [$('#fs-bs thead th:nth-child(2)'), $('#fs-bs thead th:nth-child(3)')].map(x => x ? x.textContent.trim() : '');
  el.innerHTML = seg([['0', y[0]], ['1', y[1]]], '0') + `<div class="bsv-h"><span><i class="dot a"></i>資産 <span class="en">Assets</span><span class="num" data-sum></span></span><span><i class="dot l"></i>負債 <i class="dot q" style="margin-left:6px"></i>資本<span class="num" data-sum></span></span></div>
    <div class="bsv"><div class="bsv-c"></div><div class="bsv-c"></div></div><div class="say-box" aria-live="polite"><p>四角の大きさが、金額の大きさです。気になる四角を押してください。</p></div>`;
  const [ca, cl] = $$('.bsv-c', el);
  const cls = k => k === 'eq' ? 'q' : 'l';
  ca.innerHTML = G.a.map(g => `<button type="button" class="bsv-b a" data-k="${g[0]}"></button>`).join('');
  cl.innerHTML = G.l.map(g => `<button type="button" class="bsv-b ${cls(g[0])}" data-k="${g[0]}"></button>`).join('');
  const NOTE = {
    cash: x => `すぐ使えるお金です。短期投資と合わせると $${M(x.cash + x.sti)} million で、総資産の${pct((x.cash + x.sti) / x.t, 0)}。半導体の会社は、好不況の波と大きな設備投資に備えて、手元のお金を厚めに持つ傾向があります。`,
    sti: () => '余っているお金の運用です。注記6によると、中身は、社債・米国債・資産担保証券・コマーシャルペーパーなど。現金同等物（買った時点で、満期まで3か月以内のもの）より、少し長いものがここに入ります。',
    ar: x => `顧客から受け取る約束のお金。年間の売上に対して約${Math.round(x.ar / V('sales', yr) * 365)}日分です（期末の残高 ÷ 年間売上 × 365で計算）。まだ請求していない分（unbilled receivables）も含みます。`,
    inv: x => `総資産の${pct(x.inv / x.t, 0)}だけ。モノを作る会社なのに小さいのは、<b>加工するウエハーが顧客の持ち物</b>で、ここに載らないからです。中身は、原材料と購入部品です。`,
    oca: () => 'おもに、先に払ったもの（前払いの資産）と、投資税額控除です。1つずつは小さいものを、まとめて1行にしています。',
    ppe: x => `総資産の<b>${pct(x.ppe / x.t, 0)}</b>。後工程の会社の正体は、この四角です。中身は、工場の建物と、組立・検査の装置。減価償却費など（1年で $${M(V('dna', yr))} million）を生みます。`,
    onca: () => '借りた土地・建物などを使う権利（使用権資産）、のれん、使い道が制限された現金と、その他の資産の合計です。その他の資産は、おもに繰延税金資産、設備の手付金、あとで返ってくる保証金です。',
    ap: () => '材料などの仕入先への、支払い前の代金です。',
    acc: () => '賃金・賞与・税金・利息など、発生したのにまだ払っていないもの。決算でいちばん手を動かす科目の1つです。',
    cxp: x => `届いた設備の、まだ払っていない代金。普通の買掛金と分けて、<b>独立した行</b>で示しています。それだけ設備投資が大きい会社だということです。`,
    ocl: () => '長期の借金のうち、1年以内に返す分などです。時間がたつと、下の Long-term debt からここへ移ってきます。',
    ltd: x => `1年より先に返す借金。短期の分と合わせた借金は $${M(V('debt_cur', yr) + x.ltd)} million で、手元の現金と短期投資（$${M(x.cash + x.sti)} million）より${V('debt_cur', yr) + x.ltd < x.cash + x.sti ? '少なく、差し引きでは「実質無借金」です' : '多くなっています'}。`,
    oncl: () => '退職給付の負債、1年を超えるリース負債、その他の固定負債の合計です。その他の固定負債には、顧客からの前払いのうち、売上になるのが1年より先の分も入っています。',
    eq: x => `資産から負債を引いた残り＝株主の分です。総資産の${pct(x.eq / x.t, 0)}（日本でいう自己資本比率に近い数字。ここでは非支配株主の分も含みます）。`
  };
  function render() {
    const x = X(yr);
    $$('[data-sum]', el).forEach(s => { s.textContent = '$' + M(x.t, 0) + 'M'; });
    [[ca, G.a], [cl, G.l]].forEach(([c, gs]) => gs.forEach((g, i) => {
      const b = c.children[i], v = x[g[0]], sh = v / x.t; b.style.flexGrow = sh * 1000; b.classList.toggle('thin', sh < .075); b.classList.toggle('mid', sh >= .075 && sh < .1); b.classList.toggle('slim', sh < .055); b.classList.toggle('on', on === g[0]);
      b.innerHTML = `<span><span class="en${g[4] ? ' lg' : ''}" lang="en">${g[1]}</span>${g[4] ? `<span class="en sm" lang="en" aria-hidden="true">${g[4]}</span>` : ''}<span class="ja">${g[2]}</span></span><span class="num">${M(v, 0)}<small>${pct(sh, 0)}</small></span>`;
    }));
    if (on) { const g = G.a.concat(G.l).find(q => q[0] === on); $('.say-box', el).innerHTML = `<p>${tBtn(g[3], g[1])}（${g[2]}）　<b>$${M(x[on])} million</b>（総資産の${pct(x[on] / x.t)}）</p><p>${NOTE[on](x)}</p>`; }
  }
  el.addEventListener('click', ev => { const b = ev.target.closest('.bsv-b'); if (b) { on = b.dataset.k; render(); } });
  onSeg(el, v => { yr = +v; render(); }); render();
};

/* ---------------- 図：1年の線 ---------------- */
FIG.oneyear = el => {
  const loans = [['A', 6], ['B', 18], ['C', 30], ['D', 54]];
  el.innerHTML = `<div class="rng-l"><span>決算日を、何か月あとにずらす？</span><output></output></div><input class="rng" type="range" min="0" max="48" step="6" value="0" aria-label="経過した月数">
    <div class="yr"><div class="yr-line"><span>1年の線</span></div>${loans.map((l, i) => `<span class="yr-b" style="top:${4 + i * 31}px" data-i="${i}">借入${l[0]}</span>`).join('')}</div>
    <div class="yr-ax">${['決算日', '1年後', '2年後', '3年後', '4年後', '5年後'].map((x, i) => `<span style="left:${i * 20}%">${x}</span>`).join('')}</div><div class="say-box" aria-live="polite"></div>`;
  const R = $('.rng', el), P = m => m / 60 * 100;
  $('.yr-line', el).style.left = P(12) + '%';
  function render() {
    const t = +R.value; $('output', el).textContent = t ? t + 'か月後' : 'いま';
    const cur = [], non = [], paid = [];
    $$('.yr-b', el).forEach((b, i) => { const m = loans[i][1] - t; b.className = 'yr-b ' + (m <= 0 ? 'paid' : m <= 12 ? 'cur' : 'non'); b.textContent = '借入' + loans[i][0] + (m <= 0 ? ' 返済済み' : ' あと' + m + 'か月'); const W = b.parentNode.clientWidth || 300, h = b.offsetWidth / 2; b.style.left = clamp(P(Math.max(0, m)) / 100 * W, h, W - h) + 'px'; (m <= 0 ? paid : m <= 12 ? cur : non).push(loans[i][0]); });
    $('.say-box', el).innerHTML = `<p>${tBtn('current portion of long-term debt')}（流動負債）：<b>${cur.length ? '借入' + cur.join('・') : 'なし'}</b>　／　${tBtn('long-term debt')}（非流動負債）：<b>${non.length ? '借入' + non.join('・') : 'なし'}</b></p><p>借金そのものは変わらなくても、返す日まで1年を切ると、置き場所が変わります。決算のたびに確かめて、組み替えます。</p>`;
  }
  R.addEventListener('input', render); render(); return render;
};

/* ---------------- 図：表の行を、そのまま滝にする（data-src の表の tr[data-w]） ----------------
   data-w：tot がつけば合計の棒。最後の語が色で、頭に - がつけば引く行（表では正の数） */
FIG.wft = el => {
  const rows = $$('#' + el.dataset.src + ' tr[data-w]'); if (!rows.length) return;
  el.innerHTML = waterfall(rows.map(tr => { const o = rowOf(tr), p = tr.dataset.w.split(' '), c = p[p.length - 1]; if (c[0] === '-') o.v = -o.v; o.c = c.replace('-', ''); o.t = p.length > 1 ? 'tot' : ''; return o; }), v => M(v));
};

/* ---------------- 図：設備の増減（ロールフォワード。表 #tb-rf を読む） ---------------- */
FIG.ppe = el => {
  const rows = $$('#tb-rf tbody tr'), C = ['a', 'a', 'a', 'x', 'a', 'n', 'a']; if (!rows.length) return;
  el.innerHTML = waterfall(rows.map((tr, i) => Object.assign(rowOf(tr), { t: tr.classList.contains('sum') ? 'tot' : '', c: C[i] })), v => M(v));
};

/* ---------------- 図：取得原価から純額まで（表 #tb-ppe を読む） ---------------- */
FIG.ppegross = el => {
  const rows = $$('#tb-ppe tbody tr'); if (!rows.length) return;
  el.innerHTML = waterfall(rows.map(tr => { const v = num($('td.n', tr).textContent); return { en: $('th .en', tr).textContent, ja: $('th .ja', tr).textContent, v, t: tr.dataset.tot ? 'tot' : '', c: v < 0 ? 'x' : 'a' }; }), v => M(v));
};

/* ---------------- 図：耐用年数と1年分の費用（仮の数字） ---------------- */
FIG.life = el => {
  const cost = 1000, base = 5;
  el.innerHTML = `<div class="rng-l"><span>${tBtn('useful life')}（耐用年数）</span><output></output></div><input class="rng" type="range" min="3" max="10" step="1" value="5" aria-label="耐用年数">
    <p class="cols-h">1年ごとの減価償却費</p><div data-o></div><div class="say-box" aria-live="polite"></div>`;
  const R = $('.rng', el);
  function render() {
    const n = +R.value, a = cost / n, df = Math.round(cost / base) - Math.round(a);
    $('output', el).textContent = n + '年';
    $('[data-o]', el).innerHTML = columns(Array.from({ length: 10 }, (_, i) => ({ l: (i + 1) + '年', v: i < n ? a : 0, s: i < n ? a.toFixed(0) : '', c: 'x' })), 120, { max: 340 });
    $('.say-box', el).innerHTML = `<p>1年分の費用は <b>${a.toFixed(0)}</b>。${n === base ? 'つまみを7年に動かしてみてください。' : df > 0 ? `5年で償却するときより <b>${df}</b> 少なく、そのぶん、いまの利益は大きくなります。` : `5年で償却するときより <b>${-df}</b> 多く、そのぶん、いまの利益は小さくなります。`}でも、棒を全部足せば、いつでも1,000。変わるのは<b>費用にする時期</b>だけです。</p>`;
  }
  R.addEventListener('input', render); render();
};

/* ---------------- 図：資本の中身 ---------------- */
FIG.equity = el => {
  el.innerHTML = waterfall([
    { en: 'Common stock', ja: '普通株式（額面の分だけなので、ごくわずか）', v: V('cs'), c: 'q', term: 'common stock' },
    { en: 'Additional paid-in capital', ja: '資本剰余金（額面を超えて払い込まれた分）', v: V('apic'), c: 'q', term: 'additional paid-in capital' },
    { en: 'Retained earnings', ja: '利益剰余金（配当せずに残した利益）', v: V('re'), c: 'q', term: 'retained earnings' },
    { en: 'Accumulated other comprehensive income', ja: 'その他の包括利益累計額', v: V('aoci'), c: 'q', term: 'accumulated other comprehensive income' },
    { en: 'Treasury stock', ja: '自己株式（会社が買い戻した株。マイナス）', v: V('ts'), c: 'l', term: 'treasury stock' },
    { en: 'Noncontrolling interests', ja: '非支配株主持分（子会社の、ほかの株主の分）', v: V('nci'), c: 'q', term: 'noncontrolling interest' },
    { en: 'Total equity', ja: '純資産の合計', v: V('eq'), t: 'tot', c: 'q', term: 'equity' }], v => M(v));
};

/* ---------------- 図：比率のものさし ---------------- */
FIG.ratios = el => {
  const debt = V('debt_cur') + V('ltd'), R = [
    ['Current ratio', '流動比率', V('ca') / V('cl'), '倍', 4, [1, 2, 3], `流動資産 $${M(V('ca'), 0)}M ÷ 流動負債 $${M(V('cl'), 0)}M。1倍を超えていれば、1年以内に返すお金より、1年以内に現金になる資産のほうが多いということです。`],
    ['Debt-to-equity ratio', '負債資本倍率（借入金 ÷ 純資産）', debt / V('eq'), '倍', 2, [.5, 1, 1.5], `借入金 $${M(debt, 0)}M ÷ 純資産 $${M(V('eq'), 0)}M。小さいほど、借金に頼っていません。`],
    ['Return on equity', '自己資本利益率（ROE）', V('nia') / ((V('eqa') + V('eqa', 1)) / 2) * 100, '%', 30, [10, 20], `Amkorの株主に帰属する純利益 $${M(V('nia'))}M ÷ 株主資本の期首・期末の平均。株主のお金を、どれだけ増やしたか。`]
  ];
  el.innerHTML = R.map((r, i) => `<div style="margin:${i ? 20 : 6}px 0 0"><div class="rng-l"><span><span class="en" lang="en">${r[0]}</span>　<span class="small muted">${r[1]}</span></span><output>${r[2].toFixed(2)}${r[3]}</output></div>
    <div style="position:relative;height:26px;margin:4px 0 2px"><div style="position:absolute;inset:8px 0 auto;height:10px;border-radius:9px;background:var(--track)"></div><div class="fill a" style="position:absolute;left:0;top:8px;height:10px;border-radius:9px 4px 4px 9px;width:${clamp(r[2] / r[4] * 100, 1, 100)}%"></div>${r[5].map(t => `<span style="position:absolute;left:${t / r[4] * 100}%;top:3px;height:20px;border-left:1.5px solid var(--sub)"></span><span class="num" style="position:absolute;left:calc(${t / r[4] * 100}% + 4px);top:-6px;font-size:11px;color:var(--sub)">${t}</span>`).join('')}</div>
    <p class="fig-n" style="margin-top:2px!important">${r[6]}</p></div>`).join('');
};

/* ---------------- 図：100ドルのマス ---------------- */
FIG.waffle = el => {
  // 売上原価の4つの内訳は、注記18（セグメント情報）の表から
  const s = V('sales'), CS = 4, P = [['x1', 'Materials', '材料費', V('sg_mat')], ['x2', 'Labor', '人件費', V('sg_lab')], ['x3', 'Depreciation', '減価償却費', V('sg_dep')], ['x4', 'Other', 'そのほかの製造費用', V('sg_ocs')], ['l', 'SG&A', '販売費及び一般管理費', V('sga')], ['a', 'R&D', '研究開発費', V('rnd')], ['n', 'Interest and other, net', '利息など（純額）', V('othnet')], ['r', 'Income taxes', '税金費用', V('tax')], ['q', 'Net income', '当期純利益', V('ni')]];
  const raw = P.map(p => p[3] / s * 100), fl = raw.map(Math.floor); let rest = 100 - fl.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0]).slice(0, rest).forEach(q => { fl[q[1]]++; });
  const cells = []; fl.forEach((n, i) => { for (let k = 0; k < n; k++) cells.push(i); });
  el.innerHTML = `<div class="waf"><div class="waf-g" role="img" aria-label="売上100ドルの内訳：${P.map((p, i) => p[2] + raw[i].toFixed(1) + 'ドル').join('、')}">${cells.map(i => `<i class="fill ${P[i][0]}" data-i="${i}"></i>`).join('')}</div>
    <div class="waf-l"><p class="gh"><span>${tBtn('cost of sales', 'Cost of sales')}　売上原価</span><span class="num">$${(V('cogs') / s * 100).toFixed(1)}</span></p>${P.map((p, i) => `<button type="button" data-i="${i}"${i < CS ? ' class="in"' : ''}><span class="dot ${p[0]}"></span><span><span class="en" lang="en">${p[1]}</span><small>${p[2]}${fl[i] ? '' : '（1マスに満たない）'}</small></span><span class="num">$${raw[i].toFixed(1)}</span></button>`).join('')}</div></div>`;
  const g = $('.waf-g', el);
  el.addEventListener('click', ev => { const b = ev.target.closest('[data-i]'); if (!b) return; const same = b.classList.contains('on'); $$('.waf-l button', el).forEach(x => x.classList.toggle('on', !same && x.dataset.i === b.dataset.i)); g.classList.toggle('dim', !same); $$('i', g).forEach(x => x.classList.toggle('hot', !same && x.dataset.i === b.dataset.i)); });
};

/* ---------------- 図：損益の滝 ---------------- */
FIG.plwf = el => {
  const s = V('sales'), sub = v => pct(v / s);
  el.innerHTML = waterfall([
    { en: 'Gross profit', ja: '売上総利益', v: V('gp'), t: 'tot', c: 'q', sub: sub(V('gp')), term: 'gross profit' },
    { en: 'Selling, general and administrative', ja: '販売費及び一般管理費', v: -V('sga'), c: 'x', term: 'selling, general and administrative expenses' },
    { en: 'Research and development', ja: '研究開発費', v: -V('rnd'), c: 'x', term: 'research and development' },
    { en: 'Operating income', ja: '営業利益', v: V('oi'), t: 'tot', c: 'q', sub: sub(V('oi')), term: 'operating income' },
    { en: 'Interest expense', ja: '支払利息', v: -V('int'), c: 'x', term: 'interest expense' },
    { en: 'Other income, net', ja: 'その他の収益（純額。受取利息や為替など）', v: -V('oth'), c: 'r' },
    { en: 'Income before taxes', ja: '税引前利益', v: V('pbt'), t: 'tot', c: 'q', sub: sub(V('pbt')), term: 'income before taxes' },
    { en: 'Income tax expense', ja: '法人税等', v: -V('tax'), c: 'x', term: 'income tax expense' },
    { en: 'Net income', ja: '当期純利益', v: V('ni'), t: 'tot', c: 'q', sub: sub(V('ni')), term: 'net income' },
    { en: 'Attributable to noncontrolling interests', ja: '非支配株主の分', v: V('nia') - V('ni'), c: 'n', term: 'noncontrolling interest' },
    { en: 'Net income attributable to Amkor', ja: 'Amkorの株主に帰属する純利益', v: V('nia'), t: 'tot', c: 'q', sub: sub(V('nia')), term: 'net income attributable to' }], v => M(v));
};

/* ---------------- 図：作業の進み具合と売上（仮の数字） ---------------- */
FIG.progress = el => {
  const P = 100, C = 80;
  el.innerHTML = `<div class="rng-l"><span>作業の進み具合（かかったコスト ÷ 見積総コスト）</span><output></output></div><input class="rng" type="range" min="0" max="100" step="5" value="50" aria-label="作業の進み具合">
    <div class="lad"><div class="lad-c"><h4><span class="en">Over time</span>　顧客の資産を加工している場合</h4><div data-a></div></div><div class="lad-c"><h4><span class="en">Point in time</span>　自社の製品を作って売る場合</h4><div data-b></div></div></div><div class="say-box" aria-live="polite"></div>`;
  const R = $('.rng', el);
  const line = (n, ja, v, c, mx) => `<div class="yld" style="margin-bottom:6px"><div style="grid-template-columns:minmax(112px,38%) 1fr"><span><span class="en" lang="en">${n}</span><br><small class="muted">${ja}</small></span><span style="position:relative;height:24px;background:var(--track);border-radius:6px;display:block"><i class="fill ${c}" style="position:absolute;left:0;top:0;height:24px;border-radius:6px 4px 4px 6px;width:${v / mx * 100}%"></i><b class="num" style="position:absolute;right:8px;top:1px;font-size:14px">${v}</b></span></div></div>`;
  function render() {
    const t = +R.value, rev = Math.round(P * t / 100), cst = Math.round(C * t / 100), done = t === 100;
    $('output', el).textContent = t + '%';
    $('[data-a]', el).innerHTML = line('Net sales', 'PL：売上', rev, 'r', 100) + line('Cost of sales', 'PL：売上原価', cst, 'x', 100) + line(done ? 'Accounts receivable' : 'Unbilled receivable', done ? 'BS：請求済みの売掛金' : 'BS：未請求の債権', rev, 'a', 100);
    $('[data-b]', el).innerHTML = line('Net sales', 'PL：売上', done ? P : 0, 'r', 100) + line('Cost of sales', 'PL：売上原価', done ? C : 0, 'x', 100) + line(done ? 'Accounts receivable' : 'Work in process', done ? 'BS：売掛金' : 'BS：仕掛品（かかったコスト）', done ? P : cst, 'a', 100);
    $('.say-box', el).innerHTML = done ? '<p>完了。どちらの方法でも、最後の売上と利益は同じです。ちがうのは<b>いつ計上するか</b>だけ。だから期末をまたぐ仕事の量で、その期の売上が変わります。</p>'
      : `<p>${t}%まで進んだところで期末を迎えたら？　左は<b>${rev}の売上</b>と「未請求の債権」、右は<b>売上ゼロ</b>で「仕掛品」。同じ工場の同じ作業でも、誰の資産を加工しているかで、決算書の姿が変わります。</p>`;
  }
  R.addEventListener('input', render); render();
};

/* ---------------- 図：稼働率（仮の数字） ---------------- */
FIG.util = el => {
  const cap = 1250, vr = .55, fix = 300;
  el.innerHTML = `<div class="rng-l"><span>${tBtn('utilization')}（稼働率）</span><output></output></div><input class="rng" type="range" min="40" max="100" step="1" value="80" aria-label="稼働率"><div data-o></div><div class="say-box" aria-live="polite"></div>`;
  const R = $('.rng', el);
  function render() {
    const u = +R.value / 100, s = cap * u, v = s * vr, g = s - v - fix, gm = g / s;
    $('output', el).textContent = Math.round(u * 100) + '%';
    const W = x => Math.max(0, x / cap * 100);
    const bar = (parts) => `<div style="display:flex;gap:2px;height:30px;margin:3px 0 8px">${parts.map(p => `<i class="fill ${p[0]}" style="width:${W(p[1]).toFixed(2)}%;border-radius:4px"></i>`).join('')}</div>`;
    $('[data-o]', el).innerHTML = `<div class="leg"><span><i class="dot r"></i>売上 <span class="num">${Math.round(s)}</span></span></div>${bar([['r', s]])}
      <div class="leg"><span><i class="dot x"></i>変動費（材料など） <span class="num">${Math.round(v)}</span></span><span><i class="dot n"></i>固定費（償却・人件費など） <span class="num">${fix}</span></span><span><i class="dot ${g >= 0 ? 'q' : 'l'}"></i>${g >= 0 ? '売上総利益' : '赤字（売上総損失）'} <span class="num">${g >= 0 ? Math.round(g) : '(' + Math.round(-g) + ')'}</span></span></div>${bar([['x', v], ['n', fix]].concat(g > 0 ? [['q', g]] : []))}
      <p style="margin:0;text-align:center"><span class="en" lang="en">Gross margin</span> <b class="num" style="font-size:34px;color:var(${g >= 0 ? '--leaf-d' : '--coral-d'})">${(gm * 100).toFixed(1)}%</b></p>`;
    $('.say-box', el).innerHTML = `<p>灰色の固定費は、つまみを動かしても長さが変わりません。だから稼働率が下がると、1個あたりの負担が重くなり、粗利率が一気に落ちます。${gm < 0 ? '<b>この例では、約53%を下回ると固定費をまかないきれず、粗利が赤字になります。</b>' : '売上が100増えても変動費は55しか増えないので、差の45がそのまま利益に足されます。'}</p><p class="en" lang="en">Low utilization hurts gross margin. ${sayBtn('Low utilization hurts gross margin.')}</p>`;
  }
  R.addEventListener('input', render); render();
};

/* ---------------- 図：四半期（QoQ と YoY） ---------------- */
FIG.quarters = el => {
  const rows = $$('#tb-q tbody tr').map(tr => ({ l: $('th', tr).textContent.trim(), s: num($$('td.n', tr)[0].textContent), g: num($$('td.n', tr)[1].textContent) }));
  if (!rows.length) return;
  let i = rows.length - 1, mode = 'yoy';
  el.innerHTML = seg([['yoy', '前年の同じ四半期と比べる（<span class="en">year over year</span>）'], ['qoq', '直前の四半期と比べる（<span class="en">sequentially</span>）']], 'yoy') + '<div data-o></div><div class="say-box" aria-live="polite"></div>';
  function render() {
    const j = mode === 'yoy' ? i - 4 : i - 1, has = j >= 0;
    const mk = (f, s, c) => rows.map((r, k) => ({ l: r.l.replace(' ', '<br>'), v: r[f], s: s(r[f]), c: k === i ? c : has && k === j ? c : 'n', on: k === i || (has && k === j) }));
    $('[data-o]', el).innerHTML = `<p class="cols-h"><span class="en">Net sales</span>（百万ドル）　<span class="small muted">棒を押すと、比べる四半期が変わります</span></p>${columns(mk('s', v => v.toLocaleString('en-US'), 'r'), 120, { btn: 1 })}<p class="cols-h"><span class="en">Gross margin</span>（粗利率）</p>${columns(mk('g', v => v.toFixed(1) + '%', 'q'), 80, { btn: 1 })}`;
    const a = rows[i], b = rows[j];
    if (!has) { $('.say-box', el).innerHTML = '<p>この図には比べる相手の四半期がありません。もっと右の棒を押してください。</p>'; return; }
    const ch = (a.s / b.s - 1) * 100, up = ch >= 0, gp = a.g - b.g;
    $('.say-box', el).innerHTML = `<p class="en" lang="en">Net sales ${up ? 'increased' : 'decreased'} ${Math.abs(ch).toFixed(0)}% ${mode === 'yoy' ? 'year over year' : 'sequentially'} to $${a.s.toLocaleString('en-US')} million. Gross margin ${gp >= 0 ? 'improved' : 'declined'} to ${a.g.toFixed(1)}%.</p><p>${a.l} と ${b.l} の比較：売上は${Math.abs(ch).toFixed(1)}%の${up ? '増加' : '減少'}、粗利率は${Math.abs(gp).toFixed(1)}ポイントの${gp >= 0 ? '上昇' : '低下'}。${mode === 'qoq' ? '季節の波が混ざるので、直前との比較だけで「好調・不調」は決められません。' : '同じ季節どうしなので、成長の実力が見えやすい比べ方です。'}</p>`;
  }
  el.addEventListener('click', ev => { const b = ev.target.closest('button.col'); if (b) { i = +b.dataset.i; render(); } });
  onSeg(el, v => { mode = v; render(); }); render();
};

/* ---------------- 図：段のちがい（米国と日本） ---------------- */
FIG.ladder = el => {
  const IT = [['sale', '工場の土地を売ってもうかった'], ['imp', '設備を減損した'], ['intr', '借入の利息を払った'], ['fx', '為替で損をした'], ['fire', '火災で大きな損失が出た']];
  const MAPS = { sale: ['op', 'ext'], imp: ['op', 'ext'], intr: ['non', 'non'], fx: ['non', 'non'], fire: ['op', 'ext'] };
  const WHY = { sale: '米国では、営業利益の段を示すなら、固定資産の売却損益も原則としてその中。日本では「特別利益」に出すのが一般的です。<b>同じ会社でも、営業利益がちがって見えます。</b>', imp: '米国では営業費用の一部。日本では「特別損失」が原則です。', intr: 'どちらの国でも、営業利益の下です。', fx: '本業の外の損益として、営業利益の下に出すことが多い項目です（取引の性質によっては、営業の中に入ることもあります）。', fire: '米国に「特別損益（extraordinary items）」という区分はもうありません（2015年に廃止）。まれな損失でも、通常の損益の中に示します。' };
  const step = (cls, en, ja, id) => `<div class="stp ${cls}"${id ? ` data-s="${id}"` : ''}><span class="en" lang="en">${en}</span> ${ja}${id ? '<div class="here"></div>' : ''}</div>`;
  el.innerHTML = `<div class="pick" role="group">${IT.map(i => `<button type="button" data-v="${i[0]}" aria-pressed="false">${i[1]}</button>`).join('')}</div><div class="lad"><div class="lad-c us"><h4><span class="fg us" aria-hidden="true"></span>US-GAAP（よくある形）</h4>
    ${step('', 'Net sales', '売上')}${step('', 'Cost of sales', '売上原価')}${step('big', 'Gross profit', '売上総利益')}${step('', 'Operating expenses', '営業費用', 'op')}${step('big', 'Operating income', '営業利益')}${step('', 'Other income / expense', 'その他の収益・費用', 'non')}${step('none', '—', '「経常利益」に当たる段はない')}${step('none', '—', '「特別損益」に当たる段もない')}${step('big', 'Income before taxes', '税引前利益')}${step('', 'Income tax expense', '法人税等')}${step('big', 'Net income', '当期純利益（非支配株主の分を含む）')}</div>
    <div class="lad-c jp"><h4><span class="fg jp" aria-hidden="true"></span>日本基準</h4>${step('', 'Net sales', '売上高')}${step('', 'Cost of sales', '売上原価')}${step('big', 'Gross profit', '売上総利益')}${step('', 'SG&A', '販売費及び一般管理費', 'op')}${step('big', 'Operating income', '営業利益')}${step('', 'Non-operating', '営業外収益・費用', 'non')}${step('big', 'Ordinary income', '経常利益')}${step('', 'Extraordinary', '特別利益・特別損失', 'ext')}${step('big', 'Income before taxes', '税金等調整前当期純利益')}${step('', 'Income taxes', '法人税等')}${step('big', 'Net income', '当期純利益')}</div></div><div class="say-box" aria-live="polite"><p>上の出来事を1つ選ぶと、それぞれの国で、どの段に入るかが光ります。</p></div>`;
  onSeg(el, (v, b) => {
    $$('.stp', el).forEach(s => s.classList.remove('hot'));
    [['.us', 0], ['.jp', 1]].forEach(([c, i]) => { const s = $(`${c} [data-s="${MAPS[v][i]}"]`, el); if (s) { s.classList.add('hot'); $('.here', s).textContent = '← ' + b.textContent; } });
    $('.say-box', el).innerHTML = `<p>${WHY[v]}</p>`;
  });
};

/* ---------------- 図：EBITDA と EPS ---------------- */
FIG.ebitda = el => {
  const t = V('ni') + V('int') + V('tax') + V('dna');
  el.innerHTML = waterfall([
    { en: 'Net income', ja: '当期純利益', v: V('ni'), t: 'tot', c: 'q', term: 'net income' },
    { en: 'Interest expense', ja: '支払利息（I）', v: V('int'), c: 'x', term: 'interest expense' },
    { en: 'Income tax expense', ja: '税金費用（T）', v: V('tax'), c: 'x', term: 'income tax expense' },
    { en: 'Depreciation and amortization', ja: '減価償却費・償却費（D と A）', v: V('dna'), c: 'x', term: 'depreciation' },
    { en: 'EBITDA', ja: '利息・税金・償却を引く前の利益', v: t, t: 'tot', c: 'a', sub: pct(t / V('sales')) }], v => M(v));
};

/* ---------------- 図：現金の滝・利益から現金へ ---------------- */
FIG.cfwf = el => {
  const c = v => v >= 0 ? 'a' : 'l', r = (en, ja, k, t) => ({ en, ja, v: V(k), c: c(V(k)), term: t });
  el.innerHTML = `<div class="leg"><span><i class="dot a"></i>入ってきた現金（＋）</span><span><i class="dot l"></i>出ていった現金（−）</span></div>` + waterfall([
    { en: 'Beginning of period', ja: '期首の現金（制限付きを含む）', v: V('cf_beg'), t: 'tot', c: 'n' },
    r('Operating activities', '営業活動：本業で', 'cfo', 'operating activities'), r('Investing activities', '投資活動：設備や有価証券に', 'cfi', 'investing activities'), r('Financing activities', '財務活動：借入・返済・配当', 'cff', 'financing activities'), r('Effect of exchange rate', '為替による換算の差', 'cf_fx'),
    { en: 'End of period', ja: '期末の現金（制限付きを含む）', v: V('cf_end'), t: 'tot', c: 'n' }], v => M(v));
};
FIG.indirect = el => {
  const r = (en, ja, k, t) => ({ en, ja, v: V(k), c: V(k) >= 0 ? 'a' : 'l', term: t });
  const keys = $$('#fs-cf tr[data-k]').map(tr => tr.dataset.k), shown = ['cf_ni', 'dna', 'cf_gain', 'cf_ar', 'cf_inv', 'cf_ap', 'cf_oncl'];
  const rest = keys.slice(0, keys.indexOf('cfo')).filter(k => shown.indexOf(k) < 0), other = rest.reduce((a, k) => a + V(k), 0);
  el.innerHTML = waterfall([
    { en: 'Net income', ja: 'PLの当期純利益から出発', v: V('cf_ni'), t: 'tot', c: 'q', term: 'net income' },
    r('Depreciation and amortization', '費用だが、現金は出ていない → 足す', 'dna', 'depreciation'),
    r('Gain on disposal of fixed assets, net', '売却益は、投資活動の側に入れる → 引く', 'cf_gain', 'gain on disposal'),
    r('Accounts receivable', '売ったのに、まだもらっていない分が増えた → 引く', 'cf_ar', 'accounts receivable'),
    r('Inventories', '買った材料が、まだ残っている → 引く', 'cf_inv', 'inventory'),
    r('Trade accounts payable', '仕入れたが、まだ払っていない分が増えた → 足す', 'cf_ap', 'accounts payable'),
    r('Other non-current liabilities', '顧客からの前払いなどが増えた → 足す', 'cf_oncl', 'noncurrent'),
    { en: 'All other items', ja: `ほかの${rest.length}行の合計`, v: other, c: other >= 0 ? 'a' : 'l' },
    { en: 'Net cash provided by operating activities', ja: '営業活動によるキャッシュ', v: V('cfo'), t: 'tot', c: 'a', term: 'net cash provided by' }], v => M(v));
};
FIG.fcf = el => {
  el.innerHTML = waterfall([
    { en: 'Net cash provided by operating activities', ja: '営業活動によるキャッシュ', v: V('cfo'), t: 'tot', c: 'a', term: 'operating activities' },
    { en: 'Payments for PP&E', ja: '設備の購入', v: V('cf_capex'), c: 'l', term: 'capital expenditures' },
    { en: 'Proceeds from sale of and grants for PP&E', ja: '設備の売却代金と、設備のための補助金', v: V('cf_sale'), c: 'a', term: 'proceeds' },
    { en: 'Free cash flow', ja: 'フリー・キャッシュ・フロー（会社の定義）', v: V('fcf'), t: 'tot', c: 'q', term: 'free cash flow' }], v => M(v));
};

/* ---------------- 図：円とドル（仮の数字） ---------------- */
FIG.fx = el => {
  const na = 30000, base = 150;
  el.innerHTML = `<div class="rng-l"><span>期末の為替レート（1ドル＝）</span><output></output></div><input class="rng" type="range" min="110" max="190" step="1" value="150" aria-label="為替レート">
    <div data-o></div><div class="say-box" aria-live="polite"></div>`;
  const R = $('.rng', el), mx = na / 110;
  function render() {
    const r = +R.value, v = na / r, b = na / base, df = v - b;
    $('output', el).textContent = '¥' + r;
    const row = (l, x, c, t) => `<div style="display:grid;grid-template-columns:minmax(120px,34%) 1fr 84px;gap:10px;align-items:center;margin:6px 0;font-size:13.5px;line-height:1.4"><span>${l}</span><span style="display:block;height:24px;background:var(--track);border-radius:6px"><i class="fill ${c}" style="display:block;height:24px;border-radius:6px 4px 4px 6px;width:${x / mx * 100}%"></i></span><b class="num" style="text-align:right">${t}</b></div>`;
    $('[data-o]', el).innerHTML = '<p style="margin:10px 0 6px;font-size:14px"><b>円の帳簿</b>：純資産 300億円（<span class="num">¥30.0 billion</span>）。レートが動いても、変わりません。</p>' + row('前期末のドル換算<br><small class="muted">1ドル150円</small>', b, 'a', '$' + b.toFixed(1) + 'M') + row('当期末のドル換算<br><small class="muted">1ドル' + r + '円</small>', v, 'a', '$' + v.toFixed(1) + 'M');
    $('.say-box', el).innerHTML = Math.abs(df) < .05 ? '<p>レートが同じなら、換算の差は出ません。つまみを動かしてください。</p>' : `<p>${r > base ? '円安' : '円高'}になると、日本の子会社の純資産は、円では1円も変わっていないのに、ドルでは <b>${df > 0 ? '+' : '−'}$${Math.abs(df).toFixed(1)} million</b>。この差額が ${tBtn('translation adjustment', 'cumulative translation adjustment')} として、<b>利益を通らずに</b> ${tBtn('other comprehensive income', 'OCI')} に入ります。</p>`;
  }
  R.addEventListener('input', render); render();
};

/* ---------------- 図：ASC の番号 ---------------- */
FIG.asc = el => {
  const P = [['606', 'Topic', '主題', '「何の会計か」。606は収益（Revenue from Contracts with Customers）。3けたの最初の数字で分野が分かります（下のものさし）。'], ['10', 'Subtopic', '副主題', '主題の中の小分け。10は「全般（Overall）」で、まずここを読みます。'], ['25', 'Section', '節', '<b>どの主題でも番号の意味は同じ</b>です。10＝目的、15＝範囲、20＝用語、25＝認識（計上するか）、30＝当初の測定（いくらで）、35＝その後の測定、40＝認識の中止、45＝表示、50＝開示、55＝適用指針と例。覚えると、知らない主題でも読みたい場所に直接行けます。'], ['27', 'Paragraph', '段落', '最後が段落番号。ASC 606-10-25-27 は「一定の期間にわたって売上を計上する3つの条件」の段落です。']];
  el.innerHTML = `<div class="asc" role="group" aria-label="ASC 606-10-25-27">${P.map((p, i) => `${i ? '<i>-</i>' : ''}<button type="button" data-i="${i}" aria-pressed="${i === 0}"><b>${p[0]}</b><small><span class="en">${p[1]}</span> ${p[2]}</small></button>`).join('')}</div><div class="say-box" aria-live="polite"></div>
    <div class="mr" style="margin-top:22px;margin-bottom:10px"></div><div class="say-box" data-z aria-live="polite" style="margin-top:0"></div>`;
  const show = i => { $$('.asc button', el).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('.say-box', el).innerHTML = `<p><b><span class="en" lang="en">${P[i][1]}</span>（${P[i][2]}）</b>　${P[i][3]}</p>`; };
  const Z = [[200, 300, '表示', '2xx Presentation（表示）：205 財務諸表の表示、210 貸借対照表、220 損益計算書・包括利益、230 キャッシュ・フロー計算書、260 1株当たり利益、280 セグメント情報'], [300, 400, '資産', '3xx Assets（資産）：326 信用損失（CECL）、330 棚卸資産、350 のれん・無形資産、360 有形固定資産'], [400, 500, '負債', '4xx Liabilities（負債）：410 資産除去債務、450 偶発事象、460 保証、470 借入金'], [500, 600, '資本', '5xx Equity（資本）：505 資本'], [600, 700, '収益', '6xx Revenue（収益）：606 顧客との契約から生じる収益'], [700, 800, '費用', '7xx Expenses（費用）：710・715 人件費・退職給付、718 株式報酬、730 研究開発、740 法人所得税'], [800, 900, '<span><i>幅広い</i>取引</span>', '8xx Broad Transactions（幅広い取引）：805 企業結合、810 連結、815 デリバティブ、820 公正価値、830 外貨、832 政府補助、842 リース、850 関連当事者、855 後発事象'], [900, 1000, '<span>業種<i>別</i></span>', '9xx Industry（業種別）：銀行・保険・建設など、特定の業種だけの規定']];
  const m = $('.mr', el), X = v => (v - 200) / 800 * 100;
  let h = ''; for (let v = 200; v <= 1000; v += 20) h += `<span class="tk${v % 100 ? ' s' : ''}" style="left:${X(v)}%"></span>`;
  Z.forEach((z, i) => { h += `<button class="zn" type="button" data-z="${i}" style="left:${X(z[0])}%;width:${100 / 8}%">${z[2]}</button><span class="tl" style="left:${X(z[0]) + 6.25}%">${z[0] / 100}xx</span>`; });
  m.innerHTML = h;
  const zone = i => { $$('.zn', m).forEach((b, k) => b.classList.toggle('on', k === i)); $('[data-z]:not(button)', el).innerHTML = `<p>${Z[i][3]}</p>`; };
  el.addEventListener('click', ev => { let b = ev.target.closest('.asc button'); if (b) show(+b.dataset.i); b = ev.target.closest('.zn'); if (b) zone(+b.dataset.z); });
  show(0); zone(4);
};

/* ---------------- 図：確率のものさし ---------------- */
FIG.prob = el => {
  const Z = [['remote', 'remote', 0, 18, '「起こる見込みはわずか（slight）」。原則として、計上も開示もしません。'], ['rp', 'reasonably possible', 18, 68, '「remote より高いが、probable より低い」。計上はせず、<b>注記で開示</b>します。'], ['pr', 'probable', 68, 100, '「起こりそうである（likely to occur）」。金額を見積もれるなら、<b>負債に計上</b>します。']];
  el.innerHTML = `<div class="mr"><span></span></div><div class="say-box" aria-live="polite"></div>`;
  const m = $('.mr', el); let h = '';
  for (let v = 0; v <= 100; v += 5) h += `<span class="tk${v % 50 ? ' s' : ''}" style="left:${v}%"></span>`;
  h += '<span class="tl" style="left:3%">0%</span><span class="tl" style="left:50%">50%</span><span class="tl" style="left:96%">100%</span>';
  Z.forEach((z, i) => { h += `<button class="zn" type="button" data-z="${i}" style="left:${z[2]}%;width:${z[3] - z[2]}%"><span class="en" lang="en">${z[1]}</span></button>`; });
  h += `<span style="position:absolute;left:50%;top:-34px;height:34px;border-left:3px solid var(--x)"></span><span class="mr-t"><span class="en" lang="en">more likely than not</span> <i>→</i> 50%を超える</span>`;
  h += `<span style="position:absolute;left:0;right:0;bottom:-48px;font-size:12.5px;line-height:1.5;color:var(--sub)">上の線は税務（ASC 740）で使う基準。下の3つは偶発損失（ASC 450）の言葉です。</span>`;
  m.innerHTML = h;
  const zone = i => { $$('.zn', m).forEach((b, k) => b.classList.toggle('on', k === i)); $('.say-box', el).innerHTML = `<p>${tBtn(Z[i][1])}　${Z[i][4]}</p>`; };
  el.addEventListener('click', ev => { const b = ev.target.closest('.zn'); if (b) zone(+b.dataset.z); });
  zone(2);
};

/* ---------------- 図：繰延税金（仮の数字） ---------------- */
FIG.dtl = el => {
  const bk = [20, 20, 20, 20, 20], tx = [40, 30, 20, 10, 0], rt = .3;
  let cum = 0; const bal = bk.map((b, i) => { cum += tx[i] - b; return cum * rt; });
  let on = 0;
  el.innerHTML = '<div data-o></div><div class="say-box" aria-live="polite"></div>';
  function render() {
    $('[data-o]', el).innerHTML = `<div class="leg"><span><i class="dot x"></i>会計の減価償却費（<span class="en">book</span>）</span><span><i class="dot a"></i>税務の減価償却費（<span class="en">tax</span>）</span></div>
      <div class="cols pair">${bk.map((b, i) => `<button type="button" class="col${on === i ? ' on' : ''}" data-i="${i}"><span class="col-b" style="height:116px"><span><b>${b}</b><i class="fill x" style="height:${b * 2.3}px"></i></span><span><b>${tx[i]}</b><i class="fill a" style="height:${tx[i] * 2.3}px"></i></span></span><small>${i + 1}年目</small></button>`).join('')}</div>
      <p class="cols-h">${tBtn('deferred tax liability')}（繰延税金負債）の残高</p>${columns(bal.map((v, i) => ({ l: (i + 1) + '年目', v, s: v.toFixed(0), c: 'l', on: i === on })), 60, { btn: 1, max: 9 })}`;
    const dff = tx[on] - bk[on], ch = dff * rt;
    $('.say-box', el).innerHTML = `<p><b>${on + 1}年目</b>：税務の償却が会計より${dff > 0 ? dff + '多い → いまの税金は' + (dff * rt).toFixed(0) + '少ない。でも<b>あとで払うことになる</b>ので、負債を' + ch.toFixed(0) + '積みます。' : dff === 0 ? '同じ → 残高は動きません。' : -dff + '少ない → 先に減らした税金を、ここで払います。負債を' + (-ch).toFixed(0) + '取り崩します。'}</p><p>5年を通せば、償却の合計はどちらも100。ちがうのは<b>時期</b>だけなので、最後は必ずゼロに戻ります。これが ${tBtn('temporary difference')}（一時差異）です。</p>`;
  }
  el.addEventListener('click', ev => { const b = ev.target.closest('button.col'); if (b) { on = +b.dataset.i; render(); } });
  render();
};

/* ---------------- 図：21%から実効税率まで（表 #tb-etr を読む） ---------------- */
FIG.etr = el => {
  const rows = $$('#tb-etr tbody tr').filter(tr => $('td[data-p]', tr)); if (!rows.length) return;
  const out = []; let rest = 0, n = 0;
  rows.forEach(tr => {
    const s = tr.dataset, v = num($('td[data-p]', tr).textContent), en = $('th .en', tr).textContent, ja = $('th .ja', tr).textContent;
    if (s.tot) { if (out.length) out.push({ en: 'All other items', ja: `そのほか（${n}行の合計）`, v: rest, c: rest < 0 ? 'a' : 'l' }); out.push({ en, ja, v, t: 'tot', c: 'q' }); }
    else if (s.f) out.push({ en: (s.g ? s.g + ': ' : '') + en, ja: (s.gj ? s.gj + '：' : '') + ja, v, c: v < 0 ? 'a' : 'l' });
    else { rest += v; n++; }
  });
  el.innerHTML = waterfall(out, v => Math.abs(v).toFixed(1) + '%');
};

/* ---------------- 図：不確実な税務ポジションの2段階（仮の数字） ---------------- */
FIG.utp = el => {
  const O = [[100, 25], [80, 20], [60, 25], [0, 30]];
  el.innerHTML = `<div class="rng-l"><span>① 税務当局に調べられたとき、認められる可能性</span><output></output></div><input class="rng" type="range" min="10" max="90" step="5" value="65" aria-label="認められる可能性"><div data-o></div><div class="say-box" aria-live="polite"></div>`;
  const R = $('.rng', el);
  function render() {
    const p = +R.value, ok = p > 50; $('output', el).textContent = p + '%';
    let c = 0, hit = null;
    const tr = O.map(o => { c += o[1]; const f = hit == null && c > 50; if (f) hit = o[0]; return `<tr class="${f && ok ? 'hot' : ''}"><td class="n">${o[0]}</td><td class="n">${o[1]}%</td><td class="n">${c}%</td><td>${f ? '← ここで50%を超える' : ''}</td></tr>`; }).join('');
    $('[data-o]', el).innerHTML = ok ? `<p style="margin:10px 0 4px"><b>② いくらまで認めるか</b>　申告で減らした税金は100。大きいほうから確率を足し、50%を超えたところの金額まで。</p><table class="tb" style="max-width:560px"><thead><tr><th class="n">認められる額</th><th class="n">その確率</th><th class="n">累積</th><th></th></tr></thead><tbody>${tr}</tbody></table>` : '';
    $('.say-box', el).innerHTML = ok ? `<p>①を通過（50%超）。②で <b>${hit}</b> まで財務諸表で認め、残りの <b>${100 - hit}</b> は ${tBtn('unrecognized tax benefit')} として負債などに残します。</p>` : '<p>①で50%を超えないので、財務諸表では<b>まったく認めません</b>。申告で減らした100は、全額が未認識の税務ベネフィットです。</p>';
  }
  R.addEventListener('input', render); render();
};

/* ---------------- 図：15%の床（仮の数字） ---------------- */
FIG.pillar = el => {
  el.innerHTML = `<div class="rng-l"><span>ある国での実効税率</span><output></output></div><input class="rng" type="range" min="0" max="30" step="1" value="9" aria-label="その国の実効税率">
    <div style="position:relative;height:34px;margin:30px 0 8px;background:var(--track);border-radius:8px"><i class="fill a" data-a style="position:absolute;left:0;top:0;height:34px;border-radius:8px 4px 4px 8px"></i><i class="fill l" data-b style="position:absolute;top:0;height:34px;border-radius:4px"></i><span style="position:absolute;left:50%;top:-24px;bottom:-6px;border-left:3px dashed var(--ink)"></span><span style="position:absolute;left:calc(50% + 7px);top:-26px;font-size:12.5px;font-weight:800">15%の床（<span class="en">minimum rate</span>）</span></div><div class="say-box" aria-live="polite"></div>`;
  const R = $('.rng', el);
  function render() {
    const r = +R.value, g = Math.max(0, 15 - r); $('output', el).textContent = r + '%';
    $('[data-a]', el).style.width = r / 30 * 100 + '%'; const b = $('[data-b]', el); b.style.left = 'calc(' + r / 30 * 100 + '% + 2px)'; b.style.width = g ? 'calc(' + g / 30 * 100 + '% - 2px)' : '0';
    $('.say-box', el).innerHTML = g ? `<p>足りない <b>${g}ポイント</b> 分が ${tBtn('top-up tax')}（上乗せ税）です。税率の低い国に利益を集めても、合計で15%になるように、どこかの国が上乗せして課税します。</p>` : '<p>15%以上なので、上乗せはありません。</p>';
  }
  R.addEventListener('input', render); render();
};

/* ---------------- 図：増減の説明文をつくる ---------------- */
FIG.maker = el => {
  const A = [['Net sales', '純売上高'], ['Gross margin', '粗利率'], ['Operating expenses', '営業費用'], ['Accounts receivable', '売掛金'], ['Income tax expense', '税金費用']], B = [['increased', '増えた', 1], ['decreased', '減った', 0]],
    C = [['higher unit volume', '数量の増加'], ['lower factory utilization', '工場の稼働率の低下'], ['a favorable product mix', '良い製品構成'], ['higher employee compensation costs', '人件費の増加'], ['the timing of customer payments', '顧客からの入金の時期'], ['a change in the valuation allowance', '評価性引当額の変動']],
    E = [['', '（なし）'], ['foreign currency effects', '為替の影響'], ['higher material costs', '材料費の上昇'], ['cost reductions', 'コスト削減'], ['lower interest income', '受取利息の減少']];
  const sel = (n, l, o) => `<label>${l}<select data-n="${n}">${o.map((x, i) => `<option value="${i}">${x[1]}${x[0] ? '（' + x[0] + '）' : ''}</option>`).join('')}</select></label>`;
  el.innerHTML = `<div class="mk">${sel('a', '① 何が', A)}${sel('b', '② どう動いた', B)}${sel('c', '③ 主な理由', C)}${sel('e', '④ 逆向きの要因', E)}</div><p class="sent" lang="en"></p><p class="mk-ja" style="margin:0;font-size:14.5px"></p>`;
  function render() {
    const g = n => +$(`[data-n="${n}"]`, el).value, a = A[g('a')], b = B[g('b')], c = C[g('c')], e = E[g('e')];
    const pt = a[0] === 'Gross margin';
    $('.sent', el).innerHTML = `<span class="p-what">${a[0]}</span> <span class="p-how">${b[0]} by ${pt ? '1.5 percentage points' : '8%'}</span> <span class="p-when">compared to the prior year,</span> <span class="p-why">primarily due to ${c[0]}</span>${e[0] ? `<span class="p-off">, partially offset by ${e[0]}</span>` : ''}.`;
    $('.mk-ja', el).textContent = `${a[1]}は、前年と比べて${pt ? '1.5ポイント' : '8%'}${b[1]}。主な理由は${c[1]}${e[0] ? 'で、' + e[1] + 'が一部を打ち消した' : ''}。`;
  }
  el.addEventListener('change', render); render();
};

/* ---------------- 図：後工程の流れ ---------------- */
FIG.process = el => {
  const ic = {
    in: '<circle cx="32" cy="24" r="18" fill="var(--sky-s)" stroke="var(--a)" stroke-width="2"/><path d="M14 24h36M32 6v36M22 9v30M42 9v30M17 15h30M17 33h30" stroke="var(--a)" stroke-width="1"/>',
    bump: '<rect x="8" y="26" width="48" height="10" rx="2" fill="var(--sky-s)" stroke="var(--a)" stroke-width="2"/><g fill="var(--gold)"><circle cx="15" cy="22" r="4"/><circle cx="26" cy="22" r="4"/><circle cx="38" cy="22" r="4"/><circle cx="49" cy="22" r="4"/></g>',
    probe: '<rect x="8" y="32" width="48" height="8" rx="2" fill="var(--sky-s)" stroke="var(--a)" stroke-width="2"/><path d="M18 6 30 30M46 6 34 30" stroke="var(--sub)" stroke-width="2.5" fill="none"/><circle cx="30" cy="31" r="2.5" fill="var(--gold)"/><circle cx="34" cy="31" r="2.5" fill="var(--gold)"/>',
    dice: '<g fill="var(--sky-s)" stroke="var(--a)" stroke-width="2"><rect x="8" y="8" width="13" height="13" rx="2"/><rect x="26" y="8" width="13" height="13" rx="2"/><rect x="44" y="8" width="13" height="13" rx="2"/><rect x="8" y="27" width="13" height="13" rx="2"/><rect x="26" y="27" width="13" height="13" rx="2"/><rect x="44" y="27" width="13" height="13" rx="2"/></g>',
    attach: '<rect x="8" y="34" width="48" height="7" rx="2" fill="var(--pcb)"/><rect x="20" y="22" width="24" height="9" rx="2" fill="var(--die2)"/><path d="M32 4v12m-5-5 5 5 5-5" stroke="var(--sun-e)" stroke-width="2.5" fill="none"/>',
    wire: '<rect x="8" y="34" width="48" height="7" rx="2" fill="var(--pcb)"/><rect x="21" y="24" width="22" height="10" rx="2" fill="var(--die2)"/><path d="M23 24C20 8 12 14 12 33M41 24C44 8 52 14 52 33" stroke="var(--gold)" stroke-width="2.5" fill="none"/>',
    mold: '<rect x="8" y="36" width="48" height="6" rx="2" fill="var(--pcb)"/><path d="M11 36V17q0-4 4-4h34q4 0 4 4v19z" fill="var(--sub)" opacity=".75"/><rect x="21" y="27" width="22" height="9" rx="2" fill="var(--die2)"/>',
    test: '<rect x="14" y="20" width="36" height="14" rx="3" fill="var(--sub)" opacity=".75"/><g stroke="var(--gold)" stroke-width="2.5"><path d="M18 34v7M25 34v7M32 34v7M39 34v7M46 34v7"/></g><path d="M23 10l6 6 12-13" stroke="var(--q)" stroke-width="3.5" fill="none"/>'
  };
  const P = [
    ['in', 'Wafer receipt', 'ウエハーを受け取る', '顧客やファウンドリから、回路の入ったウエハーが届きます。', '<b>仕訳なし。</b>ウエハーは顧客の物（consigned）。数量と所在は厳しく管理しますが、棚卸資産には載せません。', 'consigned'],
    ['bump', 'Wafer bumping', 'バンプをつける', 'チップの端子に、小さな突起（バンプ）を作ります。フリップチップで使う工程です。', '自社で買った薬品や金属は、使った分が売上原価に。ここから<b>売上の計上も始まります</b>（一定の期間にわたって計上）。', 'wafer bumping'],
    ['probe', 'Wafer probe', 'ウエハー検査', '針を当てて、良いチップと悪いチップを見分け、地図にします。', '検査装置は高価で、減価償却費が大きい工程。装置の<b>耐用年数の見積り</b>が利益に効きます。', 'wafer probe'],
    ['dice', 'Back grinding and dicing', '薄く削り、切り分ける', '裏を削って薄くし、ダイヤモンドの刃やレーザーで1個ずつに切ります。', '切り損じは歩留まりの低下に。良品だけに請求するなら、不良の分のコストも売上原価に入ったままです。', 'dicing'],
    ['attach', 'Die attach', 'チップを載せる', '基板（サブストレート）やリードフレームに、チップを貼り付けます。', '基板は自社が買う材料の中でも大きなもの。<b>Inventories</b> の中心です。', 'die attach'],
    ['wire', 'Wire bond / Flip chip', 'つなぐ', '細い金属の線でつなぐか、チップを裏返してバンプで直接つなぎます。', '金線を使うと、金の相場が材料費に響きます。Amkorの10-Kでは、フリップチップは <span class="en">Advanced Products</span>、ワイヤボンディングは主に <span class="en">Mainstream Products</span> の売上に入ります。', 'wire bonding'],
    ['mold', 'Molding', '樹脂で守る', '黒い樹脂で包み、湿気や衝撃から守ります。', 'ここまでのかかったコストが、「進み具合」の計算のもとになります。', 'mold compound'],
    ['test', 'Final test and ship', '最終検査・出荷', '電気検査に合格した製品を、顧客や、その先の工場へ送ります。', '完了すると<b>請求</b>。未請求の債権（unbilled）が、請求済みの売掛金に変わります。', 'final test']
  ];
  el.innerHTML = `<div class="proc" role="group">${P.map((p, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}"><svg viewBox="0 0 64 48" aria-hidden="true">${ic[p[0]]}</svg><span class="en" lang="en">${p[1]}</span><small>${i + 1}. ${p[2]}</small></button>`).join('')}</div><div class="say-box" aria-live="polite"></div>`;
  const show = i => { const p = P[i]; $$('.proc button', el).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('.say-box', el).innerHTML = `<p><b>${i + 1}. ${p[2]}</b>　${tBtn(p[5])}</p><p>🏭 ${p[3]}</p><p>📒 ${p[4]}</p>`; };
  el.addEventListener('click', ev => { const b = ev.target.closest('.proc button'); if (b) show(+b.dataset.i); }); show(0);
};

/* ---------------- 図：歩留まり（仮の数字） ---------------- */
FIG.yield = el => {
  el.innerHTML = `<div class="rng-l"><span>各工程の ${tBtn('yield')}（歩留まり）</span><output></output></div><input class="rng" type="range" min="90" max="100" step="0.5" value="98" aria-label="各工程の歩留まり"><div class="yld" data-o></div><div class="say-box" aria-live="polite"></div>`;
  const R = $('.rng', el), N = ['ウエハー検査', '切り分け', 'チップの貼り付け', '接続', '封止', '最終検査'];
  function render() {
    const y = +R.value / 100; $('output', el).textContent = (y * 100).toFixed(1) + '%'; let v = 10000;
    $('[data-o]', el).innerHTML = `<div><span>投入</span><span class="bw"><i class="bx" style="width:100%"></i><b></b></span></div>` + N.map(n => { v *= y; return `<div><span>${n}</span><span class="bw"><i class="bx" style="width:${(v / 100).toFixed(1)}%"></i></span></div>`; }).join('');
    const f = Math.round(v), t = Math.pow(y, 6) * 100;
    $('.say-box', el).innerHTML = `<p>10,000個を投入 → 良品は <b class="num">${f.toLocaleString('en-US')}個</b>（全体では${t.toFixed(1)}%）。1工程が${(y * 100).toFixed(1)}%でも、6回かけ合わせると、ここまで減ります。</p><p class="en" lang="en">A higher yield means fewer defective units. ${sayBtn('A higher yield means fewer defective units.')}</p>`;
  }
  R.addEventListener('input', render); render();
};

/* ---------------- 図：内訳の横棒（表を読む） ----------------
   data-u：数字のあとの単位。data-m="1"：千ドルの表を、百万ドルで見せる。合計の行があれば、割合も出す */
FIG.mix = el => {
  const tb = $('#' + el.dataset.src); if (!tb) return;
  const rows = $$('tbody tr:not(.sum)', tb).map(rowOf), sum = $('tbody tr.sum td.n', tb), u = el.dataset.u || '';
  const mx = Math.max.apply(null, rows.map(r => Math.abs(r.v))), all = sum && rows.every(r => r.v >= 0) ? num(sum.textContent) : 0;
  const f = v => (v < 0 ? '−' : '') + (el.dataset.m ? M(v, mx < 1e6 ? 1 : 0) : Math.abs(v).toLocaleString('en-US')) + u;
  const sh = v => all ? `<small>${v / all < .005 ? '1%未満' : pct(v / all, 0)}</small>` : '';
  el.innerHTML = `<ol class="wf">${rows.map(r => `<li><span class="lb"><span class="en" lang="en">${esc(r.en)}</span><span class="ja">${esc(r.ja)}</span></span><span class="trk"><i class="br fill ${r.v < 0 ? 'l' : 'a'}" style="left:0;width:${(Math.abs(r.v) / mx * 100).toFixed(2)}%"></i></span><span class="v">${f(r.v)}${sh(r.v)}</span></li>`).join('')}</ol>`;
};

/* ---------------- 図：10-Qの損益計算書（3か月と累計の列を切り替える） ---------------- */
FIG.pq = el => {
  const t = $('table', el); if (!t) return;
  const b = d.createElement('div'), on = window.innerWidth < 640 ? 'a' : '';
  b.innerHTML = seg([['', '両方'], ['a', '3か月だけ'], ['r', '累計だけ']], on); el.insertBefore(b, el.firstChild);
  const show = v => { t.classList.toggle('only-a', v === 'a'); t.classList.toggle('only-r', v === 'r'); };
  onSeg(b, show); show(on);
};

/* ---------------- 図：累計から、3か月だけを取り出す（表 #tb-ytd を読む） ---------------- */
FIG.ytd = el => {
  const R = $$('#tb-ytd tbody tr').map(tr => ({ k: tr.dataset.k, ja: $('th .ja', tr).textContent, v: $$('td.n', tr).map(td => Math.abs(num(td.textContent))) }));
  if (!R.length) return;
  const C = { yt_cfo: 'a', yt_capex: 'l', yt_dna: 'x' };
  el.innerHTML = seg(R.map(r => [r.k, r.ja]), R[0].k) + '<div data-o></div><div class="say-box" aria-live="polite"></div>';
  const show = k => {
    const r = R.find(x => x.k === k), v = r.v, c = C[k];
    $('[data-o]', el).innerHTML = waterfall([
      { en: 'Six months ended June 30', ja: '1〜6月の累計（第2四半期の10-Qに載っている）', v: v[1], t: 'tot', c },
      { en: 'Three months ended March 31', ja: '1〜3月（第1四半期の10-Qに載っている）', v: -v[0], c: 'n' },
      { en: 'Three months ended June 30', ja: '4〜6月だけ（引き算で出す。このサイトの計算）', v: v[2], t: 'tot', c }], x => M(x));
    $('.say-box', el).innerHTML = `<p>累計の $${M(v[1])} million を「4〜6月の数字」だと思いこむと、本当の $${M(v[2])} million の約${(v[1] / v[2]).toFixed(1)}倍に見えてしまいます。${k === 'yt_capex' ? '（出ていった現金なので、10-Qではカッコ付きの数字です）' : ''}</p>`;
  };
  onSeg(el, show); show(R[0].k);
};

/* ---------------- 図：文の部品・前から読む ---------------- */
FIG.parts = el => {
  const box = d.createElement('div'); box.className = 'say-box'; box.setAttribute('aria-live', 'polite'); box.innerHTML = '<p>色のついた部分を押すと、その部品の役割が出ます。</p>'; el.appendChild(box);
  el.addEventListener('click', ev => { const s = ev.target.closest('.sent span'); if (!s) return; $$('.sent span', el).forEach(x => x.classList.toggle('on', x === s)); const c = Object.keys(PARTS).find(k => s.classList.contains(k)); box.innerHTML = `<p><b>${PARTS[c][0]}</b>　${PARTS[c][1]}</p>`; });
};
FIG.chunks = el => {
  const b = d.createElement('p'); b.style.margin = '10px 0 0'; b.innerHTML = '<button class="btn btn-line btn-sm" type="button">日本語をかくす</button>'; el.appendChild(b);
  const l = $('.chunk', el);
  $('button', b).addEventListener('click', e => { const h = l.classList.toggle('hide'); e.target.textContent = h ? '日本語を出す' : '日本語をかくす'; });
  l.addEventListener('click', e => { const j = e.target.closest('.ja'); if (j && l.classList.contains('hide')) j.style.filter = 'none'; });
};
FIG.flip = el => { el.addEventListener('click', ev => { const b = ev.target.closest('.fc'); if (b) { const on = b.classList.toggle('on'); b.setAttribute('aria-pressed', on); } }); };

/* ---------------- 図：パッケージの断面（説明を切り替える） ---------------- */
FIG.section = el => {
  const show = v => $$('[data-p]', el).forEach(x => { x.hidden = x.dataset.p !== v; });
  const o = $$('[data-p]', el); const b = d.createElement('div'); b.innerHTML = seg(o.map(x => [x.dataset.p, x.dataset.l]), o[0].dataset.p); el.insertBefore(b, el.firstChild);
  onSeg(b, show); show(o[0].dataset.p);
};

/* ---------------- 章の単語・用語集・連続再生 ---------------- */
const Plr = {
  el: null, list: [], i: 0, on: false, tm: 0,
  start(list, i) {
    if (!this.el) {
      const p = d.createElement('div'); p.className = 'plr'; p.innerHTML = '<div class="tx"></div><div class="bt"><button class="ib" type="button" data-p="prev" aria-label="前へ">⏮</button><button class="ib" type="button" data-p="tog" aria-label="一時停止・再開">⏸</button><button class="ib" type="button" data-p="next" aria-label="次へ">⏭</button><button class="ib" type="button" data-p="x" aria-label="閉じる">✕</button></div>';
      d.body.appendChild(p); this.el = p;
      p.addEventListener('click', ev => { const b = ev.target.closest('[data-p]'); if (!b) return; const c = b.dataset.p; if (c === 'x') this.stop(); else if (c === 'tog') { this.on ? this.pause() : this.go(this.i); } else this.go(clamp(this.i + (c === 'next' ? 1 : -1), 0, this.list.length - 1)); });
    }
    this.list = list; this.el.hidden = false; this.go(i || 0);
  },
  btn(t) { $('[data-p="tog"]', this.el).textContent = t; },
  pause() { this.on = false; clearTimeout(this.tm); Snd.stop(); this.btn('▶'); },
  stop() { this.pause(); this.el.hidden = true; },
  go(i) {
    clearTimeout(this.tm); this.i = i; this.on = true; this.btn('⏸');
    const t = this.list[i]; if (!t) { this.stop(); return; }
    $('.tx', this.el).innerHTML = `<div class="small muted num">${i + 1} / ${this.list.length}</div><div class="en" lang="en">${esc(t.w)}</div><p><b>${esc(t.ja)}</b></p><p class="muted en" lang="en" style="font-weight:500">${hl(t.ex)}</p>`;
    const next = () => { if (!this.on) return; if (this.i + 1 >= this.list.length) { this.stop(); toast('最後まで聞きました'); } else this.go(this.i + 1); };
    const wait = (f, ms) => { this.tm = setTimeout(() => { if (this.on) f(); }, ms); };
    Snd.play(srcWord(t.w), null, () => wait(() => Snd.play(srcSent(plain(t.ex)), null, () => wait(next, 900)), 700));
  }
};
FIG.chwords = el => {
  const L = el.dataset.l ? el.dataset.l.split('|').map(term).filter(Boolean) : TERMS.filter(t => el.dataset.c.indexOf(t.c) >= 0);
  el.innerHTML = `<p style="margin:0 0 10px"><button class="btn btn-sky btn-sm" type="button" data-go>▶ ${L.length}語を続けて聞く</button> <span class="small muted">単語 → 例文の順に流れます。語にカーソルを合わせると（スマホでは押すと）、意味と発音が出ます。</span></p><div class="wchips">${L.map(t => tBtn(t.w)).join('')}</div>`;
  $('[data-go]', el).addEventListener('click', () => Plr.start(L, 0));
};
FIG.glossary = el => {
  let cat = '', q = '';
  el.innerHTML = `<div class="gl-bar"><input type="search" placeholder="英語でも日本語でも探せます（例：accrued、減損）" aria-label="用語を探す" autocomplete="off"></div><div class="gl-bar" data-cats>${[['', 'すべて']].concat(Object.keys(CAT).map(k => [k, CAT[k]])).map(c => `<button class="chip-btn${c[0] ? '' : ' on'}" type="button" data-c="${c[0]}">${c[1]} <small>${c[0] ? TERMS.filter(t => t.c === c[0]).length : TERMS.length}</small></button>`).join('')}</div><p style="margin:0 0 10px"><button class="btn btn-sky btn-sm" type="button" data-go>▶ この並びで続けて聞く</button> <span class="small muted" data-n></span></p><div class="gl"></div>`;
  let L = [];
  function render() {
    const s = q.normalize('NFKC').toLowerCase().trim();
    L = TERMS.filter(t => (!cat || t.c === cat) && (!s || t.w.toLowerCase().indexOf(s) >= 0 || t.ja.indexOf(s) >= 0 || t.note.toLowerCase().indexOf(s) >= 0));
    if (s) L.sort((a, b) => (b.w.toLowerCase().indexOf(s) === 0) - (a.w.toLowerCase().indexOf(s) === 0));
    $('[data-n]', el).textContent = L.length + '語';
    $('.gl', el).innerHTML = L.length ? L.map(t => `<div class="gl-r card"><div class="gl-b">${wordBtn(t.w)}</div><div><div class="gl-w"><span class="en" lang="en">${esc(t.w)}</span><span class="ipa" lang="en">/${esc(t.ipa)}/</span></div><div class="gl-ja">${esc(t.ja)} <span class="pill pill-line">${CAT[t.c]}</span></div><div class="gl-note">${esc(t.note)}</div></div><div class="pg">${starBtn(t.w)}</div><div class="gl-ex">${sayBtn(plain(t.ex))} <span class="en" lang="en">${hl(t.ex)}</span><span class="ja">${esc(t.exja)}</span></div></div>`).join('') : '<p class="empty card">見つかりませんでした。別の書き方でも試してみてください。</p>';
  }
  $('input', el).addEventListener('input', e => { q = e.target.value; render(); });
  $('[data-cats]', el).addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; cat = b.dataset.c; $$('[data-c]', el).forEach(x => x.classList.toggle('on', x === b)); render(); });
  $('[data-go]', el).addEventListener('click', () => { if (L.length) Plr.start(L.slice(), 0); });
  render();
};

/* ---------------- 章の切り替え ---------------- */
const CH = $$('.ch').map(s => s.id);
const made = new Set(), redraw = [];
function build(sec) {
  $$('[data-fig]', sec).forEach(el => {
    if (made.has(el)) return; made.add(el);
    const f = FIG[el.dataset.fig]; if (!f) return;
    try { const r = f(el); if (typeof r === 'function') redraw.push([el, r]); $$('.rng', el).forEach(paint); }
    catch (e) { el.innerHTML = '<p class="muted small">この図を表示できませんでした。</p>'; if (window.console) console.error(el.dataset.fig, e); }
  });
}
function marks() {
  $$('[data-ch]').forEach(a => { const c = S.ch[a.dataset.ch], ok = !!c; a.classList.toggle('done', ok); const st = $('.map-st', a); if (st) st.textContent = ok ? (c.s === c.n ? '★ 全問正解' : `✓ ${c.s}/${c.n}`) : ''; });
  const n = CH.filter(c => S.ch[c]).length, b = $('[data-prog]'); if (b) { b.style.width = n / $$('.rul a[data-ch]').filter(a => a.dataset.quiz === '1').length * 100 + '%'; }
}
function route(first) {
  if (!CH.length) return;                                                     // 章のないページ（動画のページ）では、ふきだしと音声だけを使う
  let id = decodeURIComponent(location.hash.slice(1)); let target = null;
  if (CH.indexOf(id) < 0) { const x = id && d.getElementById(id); target = x && x.closest('.ch') ? x : null; id = target ? target.closest('.ch').id : 'home'; }
  if (id === 'home' && location.hash) history.replaceState(null, '', location.pathname + location.search);
  hidePop();
  CH.forEach(c => d.getElementById(c).classList.toggle('on', c === id));
  $$('.rul a').forEach(a => { const on = a.dataset.ch === id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const cur = $('.rul a.on'), rr = $('.rul-in'); if (cur && rr) rr.scrollLeft = cur.offsetLeft - rr.clientWidth / 2 + cur.offsetWidth / 2;
  build(d.getElementById(id));
  const h = $('.ch.on h1, .ch.on h2'); if (h) d.title = (id === 'home' ? '' : h.textContent.trim() + '｜') + BASE;
  if (target) target.scrollIntoView();
  else if (!first) { const y = $('.rul').getBoundingClientRect().top + window.scrollY; window.scrollTo(0, id === 'home' ? 0 : y); }
  if (!first && window.gtag) window.gtag('event', 'page_view', { page_title: d.title, page_location: location.origin + location.pathname + (id === 'home' ? '' : '#' + id) });
}
const BASE = d.title;
window.addEventListener('hashchange', () => route());
let rw = window.innerWidth, rt = 0;
window.addEventListener('resize', () => { hidePop(); if (Math.abs(window.innerWidth - rw) < 2) return; clearTimeout(rt); rt = setTimeout(() => { rw = window.innerWidth; redraw.forEach(r => { if (r[0].offsetParent) r[1](); }); }, 120); });
if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => redraw.forEach(r => { if (r[0].offsetParent) r[1](); }));

window.UG = { info, units, hitAt, $, $$, esc, shuffle, clamp, TERMS, term, T, CAT, SIDE, S, save, countAnswer, Snd, srcWord, srcSent, sayBtn, wordBtn, starBtn, tBtn, plain, hl, toast, FIG, D, V, M, marks, inWords, seg, onSeg };
d.addEventListener('DOMContentLoaded', () => { route(true); marks(); });
})();
