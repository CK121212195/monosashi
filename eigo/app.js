/* =========================================================
   英語のものさし  app.js
   - 依存ライブラリなし。すべてブラウザ内で動作します。
   - 学習記録は localStorage にのみ保存し、外部へは送信しません。
   - 発音：サイト内の音声ファイルを再生します。
   ========================================================= */
(() => {
'use strict';

const E = window.EIGO || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dayMs = 86400000;

/* ---------------- ラベル ---------------- */
const TOPICS = {
  stocks:  { ja: '株式・市場',   c: 'sky' },
  crypto:  { ja: '暗号資産',     c: 'grape' },
  rates:   { ja: '金利・金融政策', c: 'sun' },
  ai:      { ja: 'AI・テクノロジー', c: 'leaf' },
  art:     { ja: 'アート',       c: 'coral' },
  film:    { ja: '映画',         c: 'rose' },
  society: { ja: '社会・ビジネス', c: 'teal' },
  science: { ja: '環境・科学', c: 'leaf' },
  health:  { ja: '健康・医療', c: 'rose' },
  edu:     { ja: '教育・文化', c: 'grape' },
  usgaap:  { ja: 'US-GAAP・英文会計', c: 'teal' }
};
const CATS = {
  vocab:   '語彙',
  idiom:   '熟語・句動詞',
  grammar: '文法・語法',
  confuse: '紛らわしい語'
};
const LV = {
  B: { short: 'Lv.B', ja: '英検2級〜準1級', toeic: 'TOEIC 600〜750 相当' },
  A: { short: 'Lv.A', ja: '英検1級',       toeic: 'TOEIC 751〜990 相当' }
};
// 単語のレベル（単語一覧の区分）
const WLV = { C: ['pill-leaf', '2級語彙'], B: ['pill-sky', '準1級語彙'], A: ['pill-coral', '1級語彙'] };
const POS = { n: '名', v: '動', adj: '形', adv: '副', prep: '前', conj: '接', pron: '代', det: '限', aux: '助', phr: '句', num: '数', pn: '固', int: '間' };

/* ---------------- 保存 ---------------- */
const KEY = 'eigo-monosashi-v1';
const Store = {
  d: null,
  load() {
    try { this.d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { this.d = {}; }
    const d = this.d;
    d.q = d.q || {};         // 問題ID -> {n:回数, c:正解数, last:正誤, t:時刻}
    d.words = d.words || {}; // 単語 -> {box, due, ctx, added}
    d.days = d.days || {};   // 日付 -> 解答数
    d.read = d.read || {};   // 長文ID -> {score, total, wpm, t}
    d.set = Object.assign({ accent: 'us', rate: 1, hover: true }, d.set || {});
    d.gram = d.gram || {};   // 文法単元ID -> 学習済みの印
    d.vq = d.vq || {};       // 単語4択：見出し語（US-GAAPの語は g:見出し語） -> {n:回数, c:正解数, s:連続正解, last:正誤, t:時刻}
    d.srch = Array.isArray(d.srch) ? d.srch : [];   // 単語検索の履歴：[{q:語, f:収録なら1, t:時刻}]（新しい順）
    return d;
  },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* 保存できない環境でも動かす */ } }
};
Store.load();

function recordAnswer(id, ok) {
  const r = Store.d.q[id] || { n: 0, c: 0 };
  r.n++; if (ok) r.c++; r.last = ok ? 1 : 0; r.t = Date.now();
  Store.d.q[id] = r;
  const t = today(); Store.d.days[t] = (Store.d.days[t] || 0) + 1;
  Store.save();
}
function streak() {
  let n = 0; const d = new Date();
  // 今日まだ解いていなければ、昨日までの連続日数を数える
  const key = x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  if (!Store.d.days[key(d)]) d.setDate(d.getDate() - 1);
  while (Store.d.days[key(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------------- 辞書 ---------------- */
const DICT = Object.create(null);
const IDIOM = Object.create(null);   // 先頭語 -> [[語,...], ...]
(E.DICT_PARTS || []).join('\n').split('\n').forEach(line => {
  line = line.trim();
  if (!line || line[0] === '#') return;
  const [w, p, ja, ipa, lv] = line.split('|').map(s => (s || '').trim());
  if (!w) return;
  // 先頭が = の見出しは大文字小文字を区別する（US＝米国 と us＝私たちを を分ける）
  const key = w[0] === '=' ? w.slice(1) : w.toLowerCase().replace(/’/g, "'");
  if (DICT[key]) { if (!DICT[key].ja.includes(ja)) DICT[key].ja += '；' + ja; if (!DICT[key].ipa && ipa) DICT[key].ipa = ipa; if (!DICT[key].lv && lv) DICT[key].lv = lv; return; }
  DICT[key] = { w: w[0] === '=' ? w.slice(1) : w, p, ja, ipa: ipa || '', lv: lv || '' };
  if (key.includes(' ')) {
    const parts = key.split(' ');
    (IDIOM[parts[0]] = IDIOM[parts[0]] || []).push(parts);
  }
});
Object.values(IDIOM).forEach(list => list.sort((a, b) => b.length - a.length));
const IRREG = E.IRREG || {};
const TRAPS = E.TRAPS || {};
const HETERO = E.HETERO || {};

function candidates(w) {
  const c = [w];
  if (IRREG[w]) c.push(IRREG[w]);
  const add = x => { if (x && x.length > 1) c.push(x); };
  if (w.endsWith("'s")) add(w.slice(0, -2));
  if (w.endsWith("s'")) add(w.slice(0, -1));
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('s') && !w.endsWith('ss')) add(w.slice(0, -1));
  if (w.endsWith('es')) add(w.slice(0, -2));
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ed')) { add(w.slice(0, -2)); add(w.slice(0, -1)); if (/(.)\1ed$/.test(w)) add(w.slice(0, -3)); }
  if (w.endsWith('ing')) { const s = w.slice(0, -3); add(s); add(s + 'e'); if (/(.)\1$/.test(s)) add(s.slice(0, -1)); }
  if (w.endsWith('ier')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('iest')) add(w.slice(0, -4) + 'y');
  if (w.endsWith('er')) { add(w.slice(0, -2)); add(w.slice(0, -1)); if (/(.)\1er$/.test(w)) add(w.slice(0, -3)); }
  if (w.endsWith('est')) { add(w.slice(0, -3)); add(w.slice(0, -2)); }
  if (w.endsWith('ily')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ly')) { add(w.slice(0, -2)); add(w.slice(0, -2) + 'le'); }
  return c;
}
function lookup(raw) {
  if (raw === raw.toUpperCase() && DICT[raw]) return { key: raw, e: DICT[raw], surface: raw };
  const w = raw.toLowerCase().replace(/’/g, "'");
  const cands = candidates(w).filter(k => DICT[k] && !k.includes(' '));
  if (!cands.length) return null;
  // 見出し語そのものがあればそれを優先。-ing / -ed 形は動詞の見出しを優先する（using → use、us ではない）
  let k = cands[0];
  if (k !== w && /(ing|ed)$/.test(w)) k = cands.find(c => DICT[c].p === 'v') || k;
  return { key: k, e: DICT[k], surface: raw };
}

/* ---------------- 紛らわしい語 ---------------- */
const CONF = E.CONFUSE || [];
const CONF_IDX = Object.create(null);
CONF.forEach((g, gi) => g.g.forEach(w => { (CONF_IDX[w.toLowerCase()] = CONF_IDX[w.toLowerCase()] || []).push(gi); }));

// つづりが1文字違い・1文字入れ替えの語を辞書から自動で探す（登録済みグループの補完）
const SINGLE = Object.keys(DICT).filter(k => !k.includes(' ') && k.length >= 5 && /^[a-z]+$/.test(k));
function nearMiss(key) {
  if (key.length < 5) return [];
  const out = [];
  for (const k of SINGLE) {
    if (k === key || Math.abs(k.length - key.length) > 1) continue;
    // 語形変化の関係（-s/-d/-e の付け外し）は除外
    const [s, l] = k.length < key.length ? [k, key] : [key, k];
    if (l.startsWith(s) && /^(s|d|e|r)$/.test(l.slice(s.length))) continue;
    if (editClose(key, k)) out.push(k);
    if (out.length >= 4) break;
  }
  return out;
}
function editClose(a, b) {
  if (a.length === b.length) {
    const diff = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
    if (diff.length === 1) return true;
    if (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]) return true;
    return false;
  }
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  let i = 0, j = 0, skip = 0;
  while (i < s.length && j < l.length) { if (s[i] === l[j]) { i++; j++; } else { if (++skip > 1) return false; j++; } }
  return true;
}

// 2語の差分を文字単位で色分けする（LCS）
function diffPair(a, b) {
  const n = a.length, m = b.length, dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const markA = new Array(n).fill(true), markB = new Array(m).fill(true);
  let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] === b[j]) { markA[i] = markB[j] = false; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
  const render = (s, mk) => [...s].map((ch, k) => mk[k] ? `<mark>${esc(ch)}</mark>` : esc(ch)).join('');
  return [render(a, markA), render(b, markB)];
}
function diffGroup(words) {
  if (words.length === 2) return diffPair(words[0], words[1]);
  // 3語以上：先頭語との差分で色分け
  return words.map((w, i) => i === 0 ? diffPair(w, words[1])[0] : diffPair(words[0], w)[1]);
}

/* ---------------- テキストの描画（単語ごとにホバー可能に） ---------------- */
const TOKEN_RE = /[A-Za-z]+(?:['’][A-Za-z]+)*|___/g;
function renderText(text, opt = {}) {
  // opt.marks: [{s:部分文字列, cls}] 根拠箇所などのハイライト
  let segs = [{ t: text, cls: '' }];
  (opt.marks || []).forEach(mk => {
    const next = [];
    segs.forEach(sg => {
      if (sg.cls) { next.push(sg); return; }
      const at = sg.t.indexOf(mk.s);
      if (at < 0 || !mk.s) { next.push(sg); return; }
      next.push({ t: sg.t.slice(0, at), cls: '' }, { t: mk.s, cls: mk.cls }, { t: sg.t.slice(at + mk.s.length), cls: '' });
    });
    segs = next;
  });
  return segs.map(sg => {
    const inner = tokenizeHTML(sg.t, opt);
    return sg.cls ? `<span class="${sg.cls}">${inner}</span>` : inner;
  }).join('');
}
function tokenizeHTML(text, opt) {
  const toks = []; let last = 0, m;
  TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(text))) { toks.push({ gap: text.slice(last, m.index), w: m[0] }); last = m.index + m[0].length; }
  const tail = text.slice(last);
  let html = '';
  for (let i = 0; i < toks.length; i++) {
    const tk = toks[i];
    html += esc(tk.gap);
    if (tk.w === '___') { html += opt.blank || '<span class="blank">&nbsp;</span>'; continue; }
    // 熟語の検出（最長一致・活用形も許容）
    const idm = matchIdiom(toks, i);
    if (idm) {
      html += `<span class="idm" data-i="${esc(idm.key)}">`;
      for (let k = i; k < i + idm.len; k++) { if (k > i) html += esc(toks[k].gap); html += wordSpan(toks[k].w); }
      html += '</span>';
      i += idm.len - 1;
      continue;
    }
    html += wordSpan(tk.w);
  }
  return html + esc(tail);
}
function wordSpan(w) {
  const hit = lookup(w);
  if (!hit) return `<span class="w nf">${esc(w)}</span>`;
  const warn = CONF_IDX[hit.key] || TRAPS[hit.key] || HETERO[hit.key];
  const lv = hit.e.lv ? ` lv${hit.e.lv}` : '';
  return `<span class="w${warn ? ' warn' : ''}${lv}" data-k="${esc(hit.key)}">${esc(w)}</span>`;
}
function matchIdiom(toks, i) {
  const first = toks[i].w.toLowerCase().replace(/’/g, "'");
  const cand = candidates(first);
  for (const c of cand) {
    const list = IDIOM[c]; if (!list) continue;
    for (const parts of list) {
      if (i + parts.length > toks.length) continue;
      let ok = true;
      for (let k = 1; k < parts.length; k++) {
        const t = toks[i + k];
        if (/[.,;:!?()"]/.test(t.gap)) { ok = false; break; } // 句読点をまたがない
        const tw = t.w.toLowerCase().replace(/’/g, "'");
        if (tw !== parts[k] && !candidates(tw).includes(parts[k])) { ok = false; break; }
      }
      if (ok) return { key: parts.join(' '), len: parts.length };
    }
  }
  return null;
}

/* ---------------- 音声 ----------------
   単語と例文は、サイト内の音声ファイルを再生する。
   ファイルがない文だけ端末の英語音声で読み上げる。端末に英語の音声がない場合は読み上げない
   （日本語の音声に英語を読ませるとカタカナ読みになり、誤った発音で覚えてしまうため）。 */
function normText(t) { return String(t).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim(); }
// 音声ファイルの名前（文字列から決まる）
function audioHash(t) { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }
const AUD = (() => { const src = E.AUDIO || {}; const set = k => new Set(String(src[k] || '').split(',').filter(Boolean)); return { 'w/us': set('w/us'), 'w/uk': set('w/uk'), 's/us': set('s/us') }; })();
function audioSrc(text, kind, accOpt) {
  const h = audioHash(normText(text));
  if (kind === 'w') {
    const acc = accOpt || Store.d.set.accent, other = acc === 'us' ? 'uk' : 'us';
    if (AUD['w/' + acc].has(h)) return { url: 'audio/w/' + acc + '/' + h + '.mp3', acc };
    if (AUD['w/' + other].has(h)) return { url: 'audio/w/' + other + '/' + h + '.mp3', acc: other };
    return null;
  }
  return AUD['s/us'].has(h) ? { url: 'audio/s/us/' + h + '.mp3', acc: 'us' } : null;
}
const NOVELTY = /(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|espeak)/i;
function voiceScore(v, acc) {
  const want = acc === 'uk' ? /en[-_]GB/i : /en[-_]US/i;
  let s = 0;
  if (want.test(v.lang)) s += 20; else if (/^en/i.test(v.lang)) s += 5; else return -99;
  if (/natural|neural|online|premium|enhanced/i.test(v.name)) s += 12;
  if (/google/i.test(v.name)) s += 9;
  if (/(samantha|ava|allison|susan|zoe|evan|nathan|tom|daniel|serena|kate|oliver|arthur|martha|aria|jenny|guy|libby|ryan|sonia)/i.test(v.name)) s += 6;
  if (NOVELTY.test(v.name)) s -= 60;
  return s;
}
const Speech = {
  voices: [],
  init() {
    if (!('speechSynthesis' in window)) return;
    const load = () => { this.voices = speechSynthesis.getVoices() || []; renderVoiceInfo(); };
    load();
    speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', load);
  },
  pick(acc) {
    if (!this.voices.length && 'speechSynthesis' in window) this.voices = speechSynthesis.getVoices() || [];
    const best = this.voices.map(v => ({ v, s: voiceScore(v, acc) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s)[0];
    return best || null;
  },
  quality(acc) {
    const p = this.pick(acc);
    if (!p) return { level: 'none', name: '' };
    return { level: p.s >= 29 ? 'good' : p.s >= 20 ? 'ok' : 'low', name: p.v.name + '（' + p.v.lang + '）' };
  },
  speak(text, rate) {
    if (!('speechSynthesis' in window)) { toast('このブラウザは音声読み上げに対応していません'); return false; }
    const p = this.pick(Store.d.set.accent);
    // 英語の音声が見つからないときは読み上げない（日本語音声によるカタカナ読みを防ぐ）
    if (!p) { toast('この文の音声は未収録で、端末にも英語の読み上げ音声がありません'); return false; }
    const u = new SpeechSynthesisUtterance(text);
    u.voice = p.v; u.lang = p.v.lang;
    u.rate = rate || Store.d.set.rate;
    speechSynthesis.speak(u);
    return true;
  }
};
const Player = {
  audio: null, btn: null,
  stop() {
    if (this.audio) { try { this.audio.pause(); } catch (e) {} this.audio = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (this.btn) this.btn.classList.remove('playing');
    this.btn = null;
  },
  // 再生中のボタンをもう一度押すと止まる
  play(text, kind, opt = {}) {
    const again = opt.btn && this.btn === opt.btn;
    this.stop();
    if (again) return { kind: 'stopped' };
    const src = audioSrc(text, kind, opt.acc);
    if (!src) {
      const ok = Speech.speak(text, opt.slow ? 0.7 : undefined);
      return { kind: ok ? 'tts' : 'none' };
    }
    const a = new Audio(src.url);
    a.playbackRate = opt.slow ? 0.75 : (kind === 's' ? Store.d.set.rate : 1);
    if ('preservesPitch' in a) a.preservesPitch = true;
    this.audio = a; this.btn = opt.btn || null;
    if (this.btn) this.btn.classList.add('playing');
    a.addEventListener('ended', () => { if (this.audio === a) this.stop(); });
    a.play().catch(() => { if (this.audio === a) { this.stop(); if (!opt.quiet) toast('音声を再生できませんでした'); } });
    return { kind: 'file', acc: src.acc };
  }
};
// 見出し語として収録されていればその音声、なければ文の音声
function sayText(text, opt) {
  const key = normText(text).toLowerCase();
  if (DICT[key] && audioSrc(key, 'w')) return Player.play(key, 'w', opt);
  return Player.play(text, 's', opt);
}
/* ---------------- US-GAAPの語（特設ページと共通のデータ） ----------------
   DICT には混ぜず、見出しの頭に「g:」をつけて別の語として扱う（balance の「均衡」と「残高」のように、ふだんの意味と会計での意味を分けて出題するため）。
   ・usgaap/cards.js：単語4択に出す語の一覧。語数や見出しを出すのに要るので、最初に読み込む
   ・usgaap/terms.js・words.js・look.js：意味・発音記号・例文と、その引き方。要る画面を開いたときに読み込む（loadUG） */
const isG = k => k.startsWith('g:');
const lowWord = w => normText(w).toLowerCase();
const UGC = Object.create(null);   // 'g:見出し' -> {w:見出し, k:種, m:4択で見せる意味（空なら、辞書の1つめの意味）}
const UGSAME = new Set();          // 2級・準1級の一覧にある語と意味が同じ用語（別の1枚にせず、その語の答えの画面でメモと例文を見せる）
(E.UGCARDS || '').trim().split('\n').forEach(l => {
  const [w, k, m] = l.split('|'); if (!w) return;
  if (k === '=') UGSAME.add(w); else UGC['g:' + w] = { w, k, m: m || '' };
});
let UG = null, UGI = null, ugLoading = null;   // UG：look.js の引き方　　UGI：小文字の見出し -> 見出し
const addJS = src => new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = res; document.head.appendChild(s); });
function loadUG() {
  if (!ugLoading) ugLoading = Promise.all([addJS('usgaap/terms.js?v=1'), addJS('usgaap/words.js?v=3')]).then(() => addJS('usgaap/look.js?v=1')).then(() => {
    const L = window.UGL;
    if (!L || !L.TERMS.length || L.SENT.length < 2) { ugLoading = null; return; }   // 読み込めなかったら、US-GAAPの語なしで動かす（次に開いたときに、もう一度試す）
    UGI = Object.create(null);
    Object.values(L.WD).forEach(e => { if (e.w) UGI[lowWord(e.w)] = e.w; });
    L.TERMS.forEach(t => { UGI[lowWord(t.w)] = t.w; });   // 同じつづりは、用語集を優先
    UG = L;
  });
  return ugLoading;
}
// US-GAAPの語を引く（k は 'g:見出し'。g: なし・小文字でもよい）
const UGPOS = { n: '名', v: '動', a: '形', d: '句', k: '略', s: '句' };
const ugMemo = new Map();
function ugOf(k) {
  if (!UG) return null;
  const w = isG(k) ? k.slice(2) : k;
  if (ugMemo.has(w)) return ugMemo.get(w);
  let i = UG.info(w), r = null;
  if (!i || i.w !== w) i = UGI[lowWord(w)] ? UG.info(UGI[lowWord(w)]) : null;
  if (i) {
    const c = UGC['g:' + i.w], d = DICT[lowWord(i.w)];
    const pos = c && !(c.k === 'd' && !i.w.includes(' ')) ? UGPOS[c.k] : POS[i.p] || (c ? '副' : d ? POS[d.p] : '') || '';
    r = { g: 'g:' + i.w, w: i.w, pos, ipa: i.ipa, ja: i.ja, m: c && c.m || i.ja.split('；')[0], note: i.note || '', ex: i.ex || '', exja: i.exja || '', c: i.c || '', au: lowWord((E.UGAUDIO || {})[i.au] || i.au), card: !!c };
  }
  ugMemo.set(w, r); return r;
}
// ふだんの意味（DICT）のうち、US-GAAPの語の説明に入っていないものがあれば返す（balance：均衡・バランス）
function plainAlt(e) {
  const d = /[A-Z]{2}/.test(e.w) ? null : DICT[lowWord(e.w)];
  return d && d.ja.replace(/（[^）]*）/g, '').split(/[・、,／；]/).some(x => x && !e.ja.includes(x)) ? d : null;
}
// 英文のどの語にもカーソルを合わせられるようにする（US-GAAPの例文と問題。会計での意味が出る）
function ugText(text, blank) {
  let h = '', p = 0;
  UG.units(text).forEach(u => { h += esc(text.slice(p, u.s)) + `<span class="w" data-k="${esc('g:' + UG.info(u.k).w)}">${esc(text.slice(u.s, u.e))}</span>`; p = u.e; });
  return (h + esc(text.slice(p))).split('___').join(blank || '<span class="blank">&nbsp;</span>');
}
// 単語帳に、US-GAAPの語（s:'usgaap'）か辞書に無い語が入っているときは、その意味を出すために読み込む
const ugNeeded = () => !UG && Object.entries(Store.d.words).some(([k, v]) => v.s === 'usgaap' || !DICT[k]);
// 単語帳の語を引く。US-GAAPの語として入れたものは、その意味を優先する（単語帳の画面だけ。長文などでは、いつもの辞書が先）
const wordOf = k => { const v = Store.d.words[k], x = UG && UGI[k] ? ugOf(UGI[k]) : null; return (v && v.s === 'usgaap' && x) || DICT[k] || x || null; };
const entryOf = k => isG(k) ? ugOf(k) : /^#\/?words/.test(location.hash) ? wordOf(k) : DICT[k] || ugOf(k);
const playWord = (k, opt) => Player.play((entryOf(k) || {}).au || k, 'w', opt || {});
/* ---------------- ポップオーバー ---------------- */
const pop = document.createElement('div');
pop.className = 'pop'; pop.setAttribute('role', 'dialog'); pop.hidden = true;
document.body.appendChild(pop);
let popFor = null, popTimer = 0, hideTimer = 0;

function entryHTML(key, surface, idiomKey) {
  const e = entryOf(key);
  if (e && e.g) return ugPopHTML(e, surface);
  let h = '';
  if (idiomKey && DICT[idiomKey]) {
    const ie = DICT[idiomKey];
    h += `<div class="pop-idm"><span class="pill pill-grape">熟語</span> <b>${esc(ie.w)}</b><div class="pop-ja">${esc(ie.ja)}</div>
      <button class="ib" data-say="${esc(ie.w)}" title="熟語の発音を聞く">🔊</button></div>`;
  }
  if (!e) return h || '<div class="pop-none">辞書に未登録の語です</div>';
  const form = surface && surface.toLowerCase() !== key ? `<span class="pop-form">${esc(surface)} → 原形</span>` : '';
  const lvw = WLV[e.lv];
  const lv = lvw ? `<span class="pill ${lvw[0]}">${lvw[1]}</span>` : '';
  h += `<div class="pop-head">
    <div><div class="pop-w">${esc(e.w)} ${lv}</div>${form}</div>
    <div class="pop-btns">
      <button class="ib" data-play="${esc(key)}" title="発音を聞く">🔊</button>
      <button class="ib" data-play="${esc(key)}" data-slow="1" title="ゆっくり聞く">🐢</button>
      <button class="ib ${inBook(key) ? 'on' : ''}" data-save="${esc(key)}" title="単語帳に入れる">${inBook(key) ? '★' : '☆'}</button>
    </div></div>
    <div class="pop-ipa" data-ipa="${esc(key)}">${e.ipa ? '<span class="ipa">/' + esc(e.ipa) + '/</span>' : ''}</div>
    <div class="pop-ja"><span class="pos">${esc(POS[e.p] || e.p || '')}</span>${esc(e.ja)}</div>`;
  return h + entryAlerts(key);
}
// US-GAAPの語のふきだし：意味・メモ・例文を、その場で確かめられるようにする
// 答える前の穴埋めの文から引いたときは、選択肢の語が入った例文とメモを、ポップアップに出さない（答えが見えてしまうため）
function spoils(t) {
  const q = t && quiz && popFor && popFor.closest('.qwrap .qtext') && quiz.res[quiz.i] === undefined ? quiz.list[quiz.i] : null;
  return !!q && q.o.some(o => /[A-Za-z]/.test(o) && new RegExp('(^|[^A-Za-z])' + normText(o).replace(/[^A-Za-z0-9 ]/g, '\\$&') + '([^A-Za-z]|$)', 'i').test(normText(t)));
}
function ugPopHTML(e, surface) {
  const k = e.g, on = inBook(k), alt = plainAlt(e), x = exOf(k);
  return `<div class="pop-head">
    <div><div class="pop-w">${esc(e.w)} ${e.card || e.c ? '<span class="pill pill-teal">US-GAAP</span>' : ''}</div>${surface && lowWord(surface) !== lowWord(e.w) ? `<span class="pop-form">${esc(surface)} → 見出し語</span>` : ''}</div>
    <div class="pop-btns">
      <button class="ib" data-play="${esc(k)}" title="発音を聞く">🔊</button>
      <button class="ib" data-play="${esc(k)}" data-slow="1" title="ゆっくり聞く">🐢</button>
      <button class="ib ${on ? 'on' : ''}" data-save="${esc(k)}" title="単語帳に入れる">${on ? '★' : '☆'}</button>
    </div></div>
    <div class="pop-ipa" data-ipa="${esc(k)}">${e.ipa ? '<span class="ipa">/' + esc(e.ipa) + '/</span>' : ''}</div>
    <div class="pop-ja"><span class="pos">${esc(e.pos)}</span>${esc(e.ja)}</div>
    ${e.note && !spoils(e.note) ? `<div class="pop-note">${esc(e.note)}</div>` : ''}${alt ? `<div class="pop-note">ふだんの意味：${esc(alt.ja)}</div>` : ''}
    ${x && spoils(x.plain) ? '<div class="pop-note">例文は、答えたあとに出ます（選択肢の語が入っているため）。</div>' : x ? `<div class="pop-ex"><button class="ib sm" data-say="${esc(x.plain)}" title="例文を聞く">🔊</button><p><span lang="en">${esc(x.pre)}<b>${esc(x.hl)}</b>${esc(x.post)}</span><br>${esc(x.ja)}</p></div>` : ''}`;
}
// 発音とつづりの注意（ポップアップと検索結果で共通）。links：紛らわしい語の解説ページへのリンクを付ける
function entryAlerts(key, links) {
  let h = '';
  if (HETERO[key]) h += `<div class="alert alert-sun"><b>品詞で発音が変わる語</b>${esc(HETERO[key])}<br><small>単語だけの音声は片方の読みしか流れません。文ごと聞いて確かめてください。</small></div>`;
  if (TRAPS[key]) h += `<div class="alert alert-coral"><b>カタカナ発音の罠</b>${esc(TRAPS[key])}</div>`;
  const groups = CONF_IDX[key] || [];
  groups.forEach(gi => {
    const g = CONF[gi];
    const d = diffGroup(g.g);
    h += `<div class="alert alert-grape"><b>混同注意</b>
      <div class="cmp">${g.g.map((w, i) => `<span class="cmp-w ${w.toLowerCase() === key ? 'me' : ''}">${d[i]}</span><span class="cmp-m">${esc(g.m[i])}</span>`).join('')}</div>
      <small>${esc(g.tip)}</small>${links ? `<a class="cg-more" href="${cfUrl(g)}">この組の例文と見分けるコツを見る →</a>` : ''}</div>`;
  });
  if (!groups.length) {
    const nm = nearMiss(key);
    if (nm.length) h += `<div class="alert alert-grape"><b>つづりが1文字違いの語</b>${nm.map(k => { const d = diffPair(key, k); return `<div class="nm"><span class="cmp-w">${d[1]}</span> <span class="cmp-m">${esc(DICT[k].ja)}</span></div>`; }).join('')}</div>`;
  }
  return h;
}
function showPop(el) {
  const k = el.dataset.k; const idm = el.closest('.idm');
  if (!k && !idm) return;
  popFor = el;
  pop.innerHTML = `<button class="pop-x" aria-label="閉じる">×</button>` + entryHTML(k, el.textContent, idm && idm.dataset.i);
  pop.hidden = false;
  const r = el.getBoundingClientRect();
  const pw = Math.min(360, window.innerWidth - 24);
  pop.style.width = pw + 'px';
  let left = r.left + window.scrollX + r.width / 2 - pw / 2;
  left = Math.max(12 + window.scrollX, Math.min(left, window.scrollX + window.innerWidth - pw - 12));
  pop.style.left = left + 'px';
  const ph = pop.offsetHeight;
  const below = r.bottom + 10, above = r.top - ph - 10;
  const top = (below + ph > window.innerHeight && above > 0) ? above : below;
  pop.style.top = (top + window.scrollY) + 'px';
  $$('.w.act').forEach(x => x.classList.remove('act'));
  el.classList.add('act');
}
function hidePop() { pop.hidden = true; popFor = null; $$('.w.act').forEach(x => x.classList.remove('act')); }
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

document.addEventListener('mouseover', ev => {
  if (!canHover || !Store.d.set.hover) return;
  let w = ev.target.closest('.w');
  // 回答前の選択肢の上ではポップアップを出さない（ほかの選択肢を覆ってしまうため）
  if (w && w.closest('.opt:not(:disabled)')) w = null;
  if (w && (w.dataset.k || w.closest('.idm'))) {
    clearTimeout(hideTimer); clearTimeout(popTimer);
    if (popFor === w) return;
    popTimer = setTimeout(() => showPop(w), 110);
  } else if (ev.target.closest('.pop')) {
    clearTimeout(hideTimer);
  }
});
document.addEventListener('mouseout', ev => {
  if (!canHover || !Store.d.set.hover) return;
  const from = ev.target.closest('.w, .pop');
  if (!from) return;
  const to = ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest('.w, .pop');
  if (to === from) return;
  clearTimeout(popTimer);
  hideTimer = setTimeout(hidePop, 260);
});
document.addEventListener('click', async ev => {
  const t = ev.target;
  const w = t.closest('.w');
  if (w && (w.dataset.k || w.closest('.idm')) && !t.closest('button:not(:disabled)')) {
    if (popFor === w && !canHover) { hidePop(); return; }
    showPop(w); return;
  }
  const play = t.closest('[data-play]');
  if (play) {
    const key = play.dataset.play;
    const r = playWord(key, { slow: !!play.dataset.slow, btn: play, acc: play.dataset.acc });
    const ipaBox = $(`.pop [data-ipa="${CSS.escape(key)}"]`);
    if (ipaBox && r.kind !== 'stopped') {
      const e = entryOf(key) || {};
      const src = r.kind === 'file'
        ? `<span class="src src-rec">収録音声（${r.acc === 'uk' ? '英' : '米'}）</span>`
        : r.kind === 'tts' ? '<span class="src src-tts">端末の読み上げ音声（未収録のため）</span>' : '';
      ipaBox.innerHTML = (e.ipa ? `<span class="ipa">/${esc(e.ipa)}/</span>` : '') + src;
    }
    return;
  }
  const say = t.closest('[data-say]');
  if (say) { sayText(say.dataset.say, { slow: !!say.dataset.slow, btn: say }); return; }
  const save = t.closest('[data-save]');
  if (save) {
    const key = save.dataset.save;
    const holder = (popFor || save).closest('[data-ctx]');
    const ctx = holder ? holder.dataset.ctx || '' : '';
    const e0 = entryOf(key);
    toggleWord(key, ctx);
    const on = inBook(key);
    $$('[data-save]').filter(b => bookKey(b.dataset.save) === bookKey(key)).forEach(b => { b.classList.toggle('on', on); if (b.classList.contains('ib')) b.textContent = on ? '★' : '☆'; });
    toast(on ? `「${e0 ? e0.w : key}」を単語帳に入れました` : '単語帳から外しました');
    return;
  }
  if (t.closest('.pop-x')) { hidePop(); return; }
  if (!t.closest('.pop')) hidePop();
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') hidePop(); });
window.addEventListener('resize', hidePop);

/* ---------------- 単語帳（間隔反復） ---------------- */
const BOX_DAYS = [0, 1, 3, 7, 16, 35];
// 単語帳の見出し：US-GAAPの語（g:…）は、特設ページと同じく、小文字の見出し語に s:'usgaap' の印をつけて入れる
const bookKey = k => isG(k) ? lowWord(k.slice(2)) : k;
const inBook = k => !!Store.d.words[bookKey(k)];
const bookNew = (key, ctx) => Object.assign({ box: 0, due: Date.now(), ctx: ctx || '', added: Date.now() }, isG(key) ? { s: 'usgaap' } : {});
function toggleWord(key, ctx) {
  const k = bookKey(key);
  if (Store.d.words[k]) delete Store.d.words[k];
  else Store.d.words[k] = bookNew(key, ctx);
  Store.save(); updateBadges();
}
function addWord(key, ctx) {
  const k = bookKey(key), v = Store.d.words[k];
  if (v) { if (isG(key) && v.s !== 'usgaap') { v.s = 'usgaap'; Store.save(); } return; }   // ふだんの意味で入っている語は、両方の意味を出すようにする
  if (!isG(key) && !DICT[key]) return;
  Store.d.words[k] = bookNew(key, ctx);
  Store.save();
}
function dueWords() { const now = Date.now(); return Object.entries(Store.d.words).filter(([, v]) => v.due <= now).map(([k]) => k); }

/* ---------------- 共通UI ---------------- */
function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}
function topicPill(tp) { const t = TOPICS[tp] || { ja: tp, c: 'sky' }; return `<span class="pill pill-${t.c}">${esc(t.ja)}</span>`; }
function lvPill(lv) { return `<span class="pill ${lv === 'A' ? 'pill-lvA' : 'pill-lvB'}" title="${esc(LV[lv].toeic)}">${LV[lv].short} ${esc(LV[lv].ja)}</span>`; }
// 会計の用語の難しさは英検の級では測れないので、US-GAAPの問題には「標準・難しめ」と出す
const lvPillUg = lv => `<span class="pill pill-lv${lv}">${LV[lv].short} ${lv === 'A' ? '難しめ' : '標準'}</span>`;
const CHEER_OK = ['Nice! その調子です', 'Great! 語感が育っています', 'Perfect! 本番でも取れる1問', 'Excellent! 着実に積み上がっています', 'Well done! この1問は自分のものです'];
const CHEER_NG = ['惜しい！ここで出会えたのが収穫です', '大丈夫。今ここで覚えれば本番で取れます', 'ナイスチャレンジ！解説で一気に定着させましょう', '間違えた問題ほど記憶に残ります。解説へどうぞ'];
const pickOne = a => a[Math.floor(Math.random() * a.length)];
function updateBadges() {
  const n = dueWords().length;
  $$('[data-due]').forEach(b => { b.textContent = n; b.hidden = !n; });
}
function renderVoiceInfo() {
  const box = $('#voiceInfo'); if (!box) return;
  const q = Speech.quality(Store.d.set.accent);
  const lab = { good: '良好', ok: '標準', low: '注意', none: '見つかりません' }[q.level];
  box.innerHTML = `<b>合成音声：</b>${q.name ? esc(q.name) : '（英語の音声がありません）'} <span class="pill ${q.level === 'good' ? 'pill-leaf' : q.level === 'ok' ? 'pill-sun' : 'pill-coral'}">${lab}</span>` +
    (q.level === 'low' || q.level === 'none' ? '<p class="muted small">この端末の英語読み上げ音声は品質が低いか、見つかりません。収録済みの音声はこれとは関係なく再生されます（端末の音声を使うのは、音声が未収録の文だけです）。</p>' : '');
}

/* ---------------- ルーター ---------------- */
const view = () => $('#view');
const routes = {};
function go(hash) { if (location.hash !== hash) location.hash = hash; else route(); }
function route() {
  hidePop();
  Player.stop();
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  const [name, arg] = h.split('/');
  $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.r === name));
  $$('.srch-btn').forEach(a => a.classList.toggle('on', name === 'search'));
  (routes[name] || routes.home)(arg);
  updateBadges();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
// ほかのページ（US-GAAPの英語）や別のタブで単語帳・学習日数が書き換わったら、読み直してから使う（古い内容で上書きしないように）
function reStore() { Store.load(); updateBadges(); if (/^#\/?words$/.test(location.hash)) routes.words(); }
window.addEventListener('pageshow', ev => { if (ev.persisted) reStore(); });
window.addEventListener('storage', ev => { if (ev.key === KEY || ev.key === null) reStore(); });

/* ---------------- ホーム ---------------- */
routes.home = () => {
  const cz = E.CLOZE || [], ps = E.PASSAGES || [];
  const nB = cz.filter(q => q.lv === 'B').length + ps.filter(p => p.lv === 'B').reduce((s, p) => s + p.qs.length, 0);
  const nA = cz.filter(q => q.lv === 'A').length + ps.filter(p => p.lv === 'A').reduce((s, p) => s + p.qs.length, 0);
  const pctA = nA + nB ? Math.round(nA / (nA + nB) * 100) : 0;
  const answered = Object.values(Store.d.q);
  const acc = answered.reduce((s, r) => s + r.n, 0) ? Math.round(answered.reduce((s, r) => s + r.c, 0) / answered.reduce((s, r) => s + r.n, 0) * 100) : null;
  const topicCount = {};
  ps.forEach(p => topicCount[p.tp] = (topicCount[p.tp] || 0) + 1);
  cz.forEach(q => topicCount[q.tp] = (topicCount[q.tp] || 0) + 1);
  const words = ps.reduce((s, p) => s + wordCount(p), 0);
  view().innerHTML = `
  <section class="hero">
    <div class="hero-in">
      <p class="eyebrow">Read. Touch. Listen. Remember.</p>
      <h1>読みながら、<br><em>触れた単語</em>がそのまま身につく。</h1>
      <p class="lead">英検2級〜1級・TOEIC 600点以上をめざす人のための、筆記（リーディング）特化の無料問題集です。本文のどの単語も、カーソルを合わせるだけで意味・発音記号・混同しやすい語が出ます。登録は不要、学習記録はお使いのブラウザの中だけに保存されます。</p>
      <div class="demo card" data-ctx="The central bank's decision to raise interest rates rattled the stock market, yet investors who had diversified into bonds stayed calm.">
        <p class="demo-lab">試しに単語へカーソルを（スマホはタップ）</p>
        <p class="demo-en">${renderText("The central bank's decision to raise interest rates rattled the stock market, yet investors who had diversified into bonds stayed calm.")}</p>
        <p class="demo-hint"><span class="w warn demo-key">点線の語</span>は、混同しやすい語・カタカナ発音の罠がある語です。</p>
      </div>
      <div class="cta">
        <a class="btn btn-sun" href="#vocab">単語4択をはじめる →</a>
        <a class="btn btn-sky" href="#cloze">穴埋め問題 →</a>
        <a class="btn btn-line" href="#reading">長文を読む →</a>
      </div>
    </div>
  </section>

  <section class="stats-row">
    <div class="stat"><span class="stat-n">${streak()}</span><span class="stat-l">日連続</span></div>
    <div class="stat"><span class="stat-n">${Store.d.days[today()] || 0}</span><span class="stat-l">今日の解答</span></div>
    <div class="stat"><span class="stat-n">${acc === null ? '—' : acc + '<small>%</small>'}</span><span class="stat-l">これまでの正答率</span></div>
    <a class="stat stat-link" href="#words"><span class="stat-n">${dueWords().length}</span><span class="stat-l">今日の単語復習</span></a>
  </section>

  <section class="hsrch card">
    <h2 class="hsrch-t"><span aria-hidden="true">${SRCH_ICON}</span>分からない単語を調べる</h2>
    ${srchFormHTML('', 'hsrch')}
    <p class="muted small hsrch-p">このサイトに載っている語なら、意味・発音・例文と「このサイトのどこで出会えるか」を表示します。載っていない語なら、外部の辞書を案内します。</p>
  </section>

  <section class="modes">
    <a class="mode card mode-hot" href="#vocab"><span class="mode-ic">⚡</span><h2>単語4択</h2><p>英検2級・準1級・共通テストの語とUS-GAAPの用語をまとめた「総合」${vLists().M.length.toLocaleString()}語と、英検1級、熟語。あわせて${vTotal().toLocaleString()}語を4択で。答えるたびに発音（米・英）と例文（和訳・音声つき）を確認でき、間違えた語は単語帳で復習できます。</p></a>
    <a class="mode card" href="#cloze"><span class="mode-ic">✏️</span><h2>穴埋め問題</h2><p>語彙・熟語・文法・紛らわしい語の4分野 ${cz.length}問。選択肢すべての意味と、ほかの選択肢が「なぜ違うか」まで解説します。</p></a>
    <a class="mode card" href="#reading"><span class="mode-ic">📰</span><h2>長文読解</h2><p>投資・金利・暗号資産・AI・アート・映画など ${ps.length}本（計 約${words.toLocaleString()}語）。根拠の一文をハイライトし、読む速さ（語/分）も測れます。</p></a>
    <a class="mode card" href="#grammar"><span class="mode-ic">📘</span><h2>文法解説</h2><p>高校文法の全範囲から、TOEIC上級の語法、難関大・東大レベルの読解・和訳・英作文まで${GRAM.length}単元。演習${GQ.length}問つき。</p></a>
    <a class="mode card" href="#confuse"><span class="mode-ic">🔍</span><h2>紛らわしい語ドリル</h2><p>conform / confirm のような一文字違い・似た意味の語 ${CONF.length}組。違う文字に色がつくので、目で見て区別できます。</p></a>
    <a class="mode card" href="#words"><span class="mode-ic">⭐</span><h2>単語帳と復習</h2><p>☆で入れた語と、間違えた問題の語を、忘れかけた頃に出し直します（間隔反復）。 <span class="badge" data-due hidden></span></p></a>
    <a class="mode card" href="/eigo/maekara/"><span class="mode-ic">🎬</span><h2>動画：前から読む4ステップ</h2><p>返り読みのクセを直す約17分の解説動画。スラッシュ・ツッコミ・映像化・音読の4ステップと、単語は分かるのに意味がズレる原因TOP4を、練習問題つきで。</p></a>
    <a class="mode card" href="/eigo/listen/"><span class="mode-ic">🎧</span><h2>聞き流しリスニング</h2><p>英検2級・準1級・US-GAAPの単語と、熟語・長文を、英語 → 日本語 → 英語の順に耳で覚える音声（全54本・約23時間20分）。単語は例文つきと例文なしの2種類。本物の決算書の英文もあります。ジョギングや通勤中に、再生を押すだけで聞き続けられます。</p></a>
    <a class="mode card mode-wide" href="/eigo/usgaap/"><span class="mode-ic">📊</span><h2>特設：US-GAAPの英語</h2><p>本物の年次報告書（Form 10-K）を教材に、BS・PL・キャッシュフローから税務、半導体の後工程まで。さわれる図解と音声、用語310語、ミニゲームつき。ここの用語と単語は、単語4択と穴埋めにも出てきます。経理・財務の実務で英語が要る人に。</p></a>
    <a class="mode card mode-wide" href="/eigo/usgaap/movie/"><span class="mode-ic">🎞️</span><h2>動画：『ウエハー1枚の大冒険』</h2><p>US-GAAPの特設ページの内容を、物語で学ぶ動画（全11章・約75分）。ピヨとシリコが、本物の Form 10-K を旅します。BS・PL・キャッシュフロー、税金、為替、長い英文の読み方、決算の英会話まで。</p></a>
  </section>

  <section class="features">
    <h2 class="sec-title">間違った発音で覚えないための工夫</h2>
    <div class="feat-grid">
      <div class="feat card"><h3>🎙️ すぐ鳴る、ぶれない発音</h3><p>全単語・全例文の音声を<strong>あらかじめ用意</strong>しています。端末の読み上げ機能に頼らないので、押した瞬間に、どの端末でも同じ発音で再生されます。</p></div>
      <div class="feat card"><h3>🔤 発音記号とアクセント</h3><p>重要語には発音記号（IPA）を収録。強く読む位置（ˈ）が一目でわかります。米音・英音も切り替えられます。</p></div>
      <div class="feat card"><h3>⚠️ カタカナ発音の罠</h3><p>label（レイベル）、vitamin（ヴァイタミン）、debt（bを読まない）など、日本語のカタカナ読みで覚えやすい語に警告を出します。</p></div>
      <div class="feat card"><h3>🔁 品詞で発音が変わる語</h3><p>record・present・contract など、名詞と動詞で強勢が移る語は両方の読みを表示し、文ごとの読み上げで確かめるよう促します。</p></div>
    </div>
  </section>

  <section class="levels card">
    <h2 class="sec-title">レベル構成</h2>
    <p>穴埋め・長文の全${(nA + nB)}問のうち、<b>${LV.B.short}（${LV.B.ja}／${LV.B.toeic}）が${100 - pctA}%</b>、<b>${LV.A.short}（${LV.A.ja}／${LV.A.toeic}）が${pctA}%</b>です。穴埋めの「おまかせ」出題も、この比率（約85：15）で組み立てます。</p>
    <div class="lvbar"><span class="lvbar-b" style="width:${100 - pctA}%">${LV.B.short} ${100 - pctA}%</span><span class="lvbar-a" style="width:${pctA}%">${pctA}%</span></div>
    <p class="muted small">※ レベル区分は、英検・TOEICの公開情報をもとに当サイトが判断した目安です。各試験の公式問題ではありません。文法解説の演習（${GQ.length}問）は土台づくりが目的のため、この比率には含めていません。US-GAAP・英文会計の穴埋め（${cz.filter(q => q.tp === 'usgaap').length}問）は、会計の用語が中心で級では測れないため、標準をLv.B、難しめをLv.Aに数えています。</p>
    <div class="topic-chips">${Object.keys(TOPICS).filter(t => topicCount[t]).map(t => `${topicPill(t)}<small>${topicCount[t]}</small>`).join(' ')}</div>
  </section>`;
  srchBind('hsrch');
};
function wordCount(p) { return p.body.join(' ').split(/\s+/).filter(Boolean).length; }

/* ---------------- 穴埋め ---------------- */
let quiz = null;
routes.cloze = tp => {
  const cz = E.CLOZE || [];
  let last = Store.d.set.cloze || { n: 10, lv: 'mix', cat: 'all', tp: 'all', wrong: false };
  if (tp && cz.some(q => q.tp === tp)) last = { n: last.n, lv: 'mix', cat: 'all', tp, wrong: false };   // #cloze/usgaap のように、題材を選んだ状態で開く
  const wrongCount = cz.filter(q => Store.d.q[q.id] && Store.d.q[q.id].last === 0).length;
  const catCount = c => cz.filter(q => q.cat === c).length;
  view().innerHTML = `
  <section class="page-head"><h1>穴埋め問題</h1><p>文の空所に入る語句を選びます。問題文の単語にもカーソルを合わせて、意味と発音を確かめながら進めましょう。</p></section>
  <form class="setup card" id="setup">
    <fieldset><legend>問題数</legend>
      ${[10, 20, 30].map(n => `<label class="chip"><input type="radio" name="n" value="${n}" ${last.n == n ? 'checked' : ''}><span>${n}問</span></label>`).join('')}
    </fieldset>
    <fieldset><legend>レベル</legend>
      <label class="chip"><input type="radio" name="lv" value="mix" ${last.lv === 'mix' ? 'checked' : ''}><span>おまかせ（85：15）</span></label>
      <label class="chip"><input type="radio" name="lv" value="B" ${last.lv === 'B' ? 'checked' : ''}><span>${LV.B.short}のみ</span></label>
      <label class="chip"><input type="radio" name="lv" value="A" ${last.lv === 'A' ? 'checked' : ''}><span>${LV.A.short}のみ</span></label>
    </fieldset>
    <fieldset><legend>分野</legend>
      <label class="chip"><input type="radio" name="cat" value="all" ${last.cat === 'all' ? 'checked' : ''}><span>すべて</span></label>
      ${Object.entries(CATS).map(([k, v]) => `<label class="chip"><input type="radio" name="cat" value="${k}" ${last.cat === k ? 'checked' : ''}><span>${v} <small>${catCount(k)}</small></span></label>`).join('')}
    </fieldset>
    <fieldset><legend>題材</legend>
      <label class="chip"><input type="radio" name="tp" value="all" ${last.tp === 'all' ? 'checked' : ''}><span>すべて</span></label>
      ${Object.entries(TOPICS).filter(([k]) => cz.some(q => q.tp === k)).map(([k, v]) => `<label class="chip"><input type="radio" name="tp" value="${k}" ${last.tp === k ? 'checked' : ''}><span>${v.ja}</span></label>`).join('')}
    </fieldset>
    <label class="check"><input type="checkbox" name="wrong" ${last.wrong ? 'checked' : ''} ${wrongCount ? '' : 'disabled'}> 前回まちがえた問題だけ（${wrongCount}問）</label>
    <button class="btn btn-sun btn-wide" type="submit">スタート →</button>
  </form>`;
  $('#setup').addEventListener('submit', ev => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    const s = { n: +f.get('n'), lv: f.get('lv'), cat: f.get('cat'), tp: f.get('tp'), wrong: !!f.get('wrong') };
    Store.d.set.cloze = s; Store.save();
    let pool = cz.filter(q => (s.cat === 'all' || q.cat === s.cat) && (s.tp === 'all' || q.tp === s.tp));
    if (s.wrong) pool = pool.filter(q => Store.d.q[q.id] && Store.d.q[q.id].last === 0);
    // 未回答の問題を優先して出す
    const fresh = q => Store.d.q[q.id] ? 1 : 0;
    const order = arr => shuffle(arr).sort((a, b) => fresh(a) - fresh(b));
    let list;
    if (s.lv === 'mix') {
      const nA = Math.round(s.n * 0.15);
      const A = order(pool.filter(q => q.lv === 'A')).slice(0, nA);
      const B = order(pool.filter(q => q.lv === 'B')).slice(0, s.n - A.length);
      list = shuffle(A.concat(B));
      if (list.length < s.n) list = list.concat(order(pool.filter(q => !list.includes(q))).slice(0, s.n - list.length));
    } else list = order(pool.filter(q => q.lv === s.lv)).slice(0, s.n);
    if (!list.length) { toast('条件に合う問題がありません。条件をゆるめてください'); return; }
    const start = () => { quiz = { list, i: 0, res: [] }; renderQ(); };
    // US-GAAPの問題は、会計での意味を出すために、特設ページの辞書を読み込んでから始める
    if (!UG && list.some(q => q.tp === 'usgaap')) { const h0 = location.hash; loadUG().then(() => { if (location.hash === h0) start(); }); } else start();
  });
};
// 問題文・正解の文：どの単語にもカーソルを合わせられるようにする（US-GAAPの問題は、会計での意味を出す）
const qSay = (q, t, blank) => q.tp === 'usgaap' && UG ? ugText(t, blank) : renderText(t, blank ? { blank } : {});
function optMeaning(o, q) {
  if (!q || q.tp !== 'usgaap' || !UG) return optDict(o);
  const us = UG.units(o), hit = u => { const e = u && ugOf('g:' + UG.info(u.k).w); return e ? { key: e.g, e } : null; };
  if (us.length === 1 && us[0].s === 0 && us[0].e === o.length) { const h = hit(us[0]); if (h) return h; }
  // 見出しの前後に短い語がついただけのもの（at a point in time、sign off on、to assess）は、その見出しの意味を出す
  return optDict(o) || hit(us.find(u => (o.slice(u.s, u.e).includes(' ') || /^to /.test(o)) && (o.slice(0, u.s) + ' ' + o.slice(u.e)).trim().split(/\s+/).every(w => /^(to|at|a|on)$/.test(w)) && u.e - u.s > 2));
}
function optDict(o) {
  // 選択肢の語句を辞書で引く（熟語→単語の順）
  const low = o.toLowerCase().replace(/’/g, "'");
  if (DICT[low]) return { key: low, e: DICT[low] };
  const words = low.split(/\s+/);
  if (words.length > 1) {
    const cand = candidates(words[0]);
    for (const c of cand) { const k = [c].concat(words.slice(1)).join(' '); if (DICT[k]) return { key: k, e: DICT[k] }; }
    return DICT['be ' + low] ? { key: 'be ' + low, e: DICT['be ' + low] } : null;
  }
  const hit = lookup(o);
  return hit ? { key: hit.key, e: hit.e } : null;
}
function renderQ() {
  const q = quiz.list[quiz.i];
  const n = quiz.list.length;
  // 選択肢の並びは毎回入れ替える（データ上の正解位置が画面に出ないように）
  quiz.order = quiz.order || [];
  if (!quiz.order[quiz.i]) quiz.order[quiz.i] = shuffle(q.o.map((o, i) => i));
  const opts = quiz.order[quiz.i].map(i => ({ o: q.o[i], i }));
  const meta = q.unit ? `<span class="pill pill-teal">${esc(q.unit)}</span>` : `${topicPill(q.tp)} <span class="pill pill-line">${CATS[q.cat]}</span>`;
  const lvTag = q.ulv === 'ADV' ? glvPill('ADV') : q.tp === 'usgaap' ? lvPillUg(q.lv) : lvPill(q.lv);
  view().innerHTML = `
  <section class="qwrap">
    <div class="qtop">
      <div class="prog"><span style="width:${(quiz.i) / n * 100}%"></span></div>
      <div class="qmeta"><span class="qnum">${quiz.i + 1} / ${n}</span> ${lvTag} ${meta}</div>
    </div>
    <div class="qcard card" data-ctx="${esc(qFull(q))}">
      ${q.unit ? qKind(q) : ''}<p class="qtext">${q.unit ? qText(q, '<span class="blank" id="blank">&emsp;&emsp;&emsp;</span>') : qSay(q, q.q, '<span class="blank" id="blank">&emsp;&emsp;&emsp;</span>')}</p>
      <div class="opts">${opts.map(({ o, i }, k) => `<button class="opt" data-i="${i}"><span class="opt-k">${k + 1}</span><span class="opt-t">${esc(o)}</span></button>`).join('')}</div>
      <div id="fb"></div>
    </div>
    <p class="kbd muted small">キーボード：1〜4で選択、Enterで次へ</p>
  </section>`;
  $$('.opt').forEach(b => b.addEventListener('click', () => answerQ(+b.dataset.i)));
}
function answerQ(i) {
  const q = quiz.list[quiz.i];
  if (quiz.res[quiz.i] !== undefined) return;
  const ok = i === q.a;
  quiz.res[quiz.i] = { ok, pick: i };
  recordAnswer(q.id, ok);
  $$('.opt').forEach(b => {
    const k = +b.dataset.i; b.disabled = true;
    if (k === q.a) b.classList.add('ok'); else if (k === i) b.classList.add('ng');
  });
  const blank = $('#blank');
  if (blank) blank.outerHTML = `<span class="blank filled ${ok ? 'ok' : 'ng'}">${esc(q.o[q.a])}</span>`;
  // 間違えたら、正解の語を単語帳へ自動で入れる
  const full = q.unit ? qFull(q) : q.q.replace('___', q.o[q.a]);
  // 和訳を選ぶ問題・誤りを選ぶ問題では、選択肢は単語ではないので単語帳に入れない
  const hit = q.fix || !/[A-Za-z]/.test(q.o[q.a]) ? null : optMeaning(q.o[q.a], q);
  if (!ok && hit) addWord(hit.key, full);
  const rows = quiz.order[quiz.i].map(k => {
    const o = q.o[k];
    const m = q.fix || !/[A-Za-z]/.test(o) ? null : optMeaning(o, q);
    const note = q.w && q.w[k] ? q.w[k] : '';
    return `<tr class="${k === q.a ? 'is-ok' : ''}"><td class="o-w">${k === q.a ? '◎ ' : ''}${m ? `<span class="w${CONF_IDX[m.key] ? ' warn' : ''}" data-k="${esc(m.key)}">${esc(o)}</span>` : esc(o)}</td>
      <td>${m ? esc(m.e.ja) : ''}${note ? `<div class="o-note">${esc(note)}</div>` : ''}</td>
      <td class="o-a">${m ? `<button class="ib sm" data-play="${esc(m.key)}" title="発音">🔊</button>` : /[A-Za-z]/.test(o) ? `<button class="ib sm" data-say="${esc(o)}" title="発音">🔊</button>` : ''}</td></tr>`;
  }).join('');
  // 選択肢に紛らわしい語の組があれば差分を表示
  let confBox = '';
  const inOpts = q.o.map(o => o.toLowerCase());
  const g = CONF.find(g => g.g.filter(w => inOpts.includes(w.toLowerCase())).length >= 2);
  if (g) {
    const d = diffGroup(g.g);
    confBox = `<div class="alert alert-grape"><b>見分けるコツ</b><div class="cmp">${g.g.map((w, k) => `<span class="cmp-w">${d[k]}</span><span class="cmp-m">${esc(g.m[k])}</span>`).join('')}</div><small>${esc(g.tip)}</small></div>`;
  }
  $('#fb').innerHTML = `
    <div class="fb ${ok ? 'fb-ok' : 'fb-ng'}"><b>${ok ? '◎ ' + pickOne(CHEER_OK) : '△ ' + pickOne(CHEER_NG)}</b></div>
    <div class="exp">
      <div class="exp-en">${q.fix ? '<span class="qkind">正しい文</span> ' : ''}${qSay(q, full)} <button class="ib sm" data-say="${esc(full)}" title="文を聞く">🔊<small>文</small></button></div>
      <p class="exp-ja">${esc(q.ja)}</p>
      ${q.unit ? `<p class="small"><a href="#grammar/${esc(q.uid)}">📘 「${esc(q.unit)}」の解説を読む</a></p>` : ''}
      <p class="exp-body">${esc(q.ex)}</p>
      ${q.fix || !q.o.some(o => /[A-Za-z]/.test(o)) ? '' : `<table class="otable"><tbody>${rows}</tbody></table>`}
      ${confBox}
      ${!ok && hit ? '<p class="muted small">正解の語を単語帳に入れました。明日から復習に出てきます。</p>' : ''}
    </div>
    <button class="btn btn-sun btn-wide" id="next">${quiz.i + 1 < quiz.list.length ? '次の問題へ →' : '結果を見る →'}</button>`;
  $('#next').addEventListener('click', nextQ);
  $('#next').focus({ preventScroll: true });
  $('#fb').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function nextQ() {
  if (quiz.i + 1 < quiz.list.length) { quiz.i++; renderQ(); window.scrollTo(0, 0); }
  else renderResult();
}
function renderResult() {
  const n = quiz.list.length, c = quiz.res.filter(r => r && r.ok).length;
  const pct = Math.round(c / n * 100);
  const msg = pct >= 90 ? '見事です！この範囲はもう得点源です。' : pct >= 70 ? 'いい流れです。間違えた問題だけもう一度解くと、一気に固まります。' : pct >= 50 ? '伸びしろが見えました。解説を読み返してから再挑戦すると効果的です。' : '今日の一歩が、いちばん大きな一歩です。まずは間違えた語を単語帳で復習しましょう。';
  view().innerHTML = `
  <section class="result card">
    <p class="eyebrow">Result</p>
    <div class="ring" style="--p:${pct}"><span>${c}<small>/${n}</small></span></div>
    <p class="result-msg">${msg}</p>
    <div class="cta center">
      ${c < n ? '<button class="btn btn-coral" id="retry">間違えた問題をもう一度</button>' : ''}
      <a class="btn btn-sun" href="${quiz.back || '#cloze'}">新しいセットへ</a>
    </div>
  </section>
  <section class="review">
    ${quiz.list.map((q, k) => { const r = quiz.res[k] || {}; return `<details class="rv card ${r.ok ? 'rv-ok' : 'rv-ng'}"><summary><span class="rv-m">${r.ok ? '◎' : '△'}</span> ${esc(q.fix ? q.fix : q.q.replace('___', '[' + q.o[q.a] + ']'))}</summary><div class="rv-b"><p>${qSay(q, q.fix || q.q.replace('___', q.o[q.a]))}</p><p class="exp-ja">${esc(q.ja)}</p><p>${esc(q.ex)}</p></div></details>`; }).join('')}
  </section>`;
  const rt = $('#retry');
  if (rt) rt.addEventListener('click', () => { const wrong = quiz.list.filter((q, k) => !(quiz.res[k] || {}).ok); quiz = { list: shuffle(wrong), i: 0, res: [], back: quiz.back }; renderQ(); });
}
document.addEventListener('keydown', ev => {
  if (!quiz || !$('.qwrap') || ev.target.closest('input, textarea')) return;
  if (/^[1-4]$/.test(ev.key)) { const b = $$('.opt')[+ev.key - 1]; if (b && !b.disabled) b.click(); }
  if (ev.key === 'Enter' && $('#next') && document.activeElement !== $('#next')) { ev.preventDefault(); $('#next').click(); }
});

/* ---------------- 文法 ---------------- */
const GRAM = E.GRAMMAR || [];
// 演習問題を穴埋めと同じ形にそろえる（ランダム演習・記録で共通に使う）
const GQ = GRAM.flatMap(u => u.qs.map((q, k) => ({ id: 'gq-' + u.id + '-' + k, lv: q.lv || 'B', cat: 'grammar', tp: 'gram', unit: u.title, uid: u.id, ulv: u.lv, q: q.q, o: q.o, a: q.a, ja: q.ja, ex: q.ex, fix: q.fix })));
// 単元のレベル
const GLV = { HS: ['pill-leaf', '高校'], UNI: ['pill-coral', '大学・TOEIC上級'], ADV: ['pill-grape', '難関大・東大'] };
function glvPill(lv) { const g = GLV[lv] || GLV.HS; return `<span class="pill ${g[0]}">${g[1]}</span>`; }
// 問題の型：穴埋め（___ あり）／誤りを含む箇所を選ぶ（fix あり）／英文の意味を選ぶ（どちらもなし）
function qFull(q) { return q.fix || q.q.replace('___', q.o[q.a]); }
function qKind(q) { return q.q.includes('___') ? '' : q.fix ? '<span class="qkind">誤りを含む下線部を選ぶ</span>' : '<span class="qkind">英文の意味として最も適切なものを選ぶ</span>'; }
function qText(q, blank) { return renderText(q.q, { blank, marks: q.fix ? q.o.map(s => ({ s, cls: 'eu' })) : [] }); }
function fmt(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }
function unitScore(u) { let c = 0, n = 0; u.qs.forEach((q, k) => { const r = Store.d.q['gq-' + u.id + '-' + k]; if (r) { n++; if (r.last) c++; } }); return { c, n }; }
let gst = null;
routes.grammar = (id) => {
  if (id === 'drill') return startGramDrill(false, false);
  if (id === 'drill-adv') return startGramDrill(false, true);
  if (id === 'wrong') return startGramDrill(true);
  if (id) return renderUnit(id);
  const cats = [...new Set(GRAM.map(u => u.cat))];
  const wrong = GQ.filter(q => Store.d.q[q.id] && Store.d.q[q.id].last === 0).length;
  const nLv = lv => GRAM.filter(u => u.lv === lv).length;
  view().innerHTML = `
  <section class="page-head"><h1>文法解説</h1>
    <p>高校で学ぶ文法の全範囲、大学・TOEIC上級で問われる語法、難関大・東大レベルの読解・和訳・英作文に必要な文法を、${GRAM.length}単元にまとめました。各単元に、解説・音声つきの例文・間違えやすい点・試験での出方・演習（計${GQ.length}問）があります。</p>
    <p class="glv-route">${glvPill('HS')} ${nLv('HS')}単元 → ${glvPill('UNI')} ${nLv('UNI')}単元 → ${glvPill('ADV')} ${nLv('ADV')}単元</p>
    <div class="cta" style="margin-top:6px"><a class="btn btn-sun" href="#grammar/drill">ランダム演習10問（高校〜大学）→</a><a class="btn btn-grape" href="#grammar/drill-adv">難関大・東大の演習10問 →</a>${wrong ? `<a class="btn btn-coral" href="#grammar/wrong">間違えた問題（${wrong}問）</a>` : ''}</div>
  </section>
  <div class="card gnote"><b>どこから始めればいい？</b>
    <p>まずは「高校」の単元から始めてください。「難関大・東大」の単元は、高校の文法を一通り学んだ人が、長い英文の構造をつかむ力・和訳・英作文・誤りを見抜く力を伸ばすためのものです。各単元の最初に、先に確認したい基礎の単元を示しています。</p></div>
  <div class="card gnote"><b>TOEIC 800点をめざす方へ</b>
    <p>TOEICはリスニング495点・リーディング495点の合計です。このサイトはリーディング（Part 5〜7）の土台づくりに特化しています。文法はPart 5の約3分の1とPart 6に直結し、Part 7の読解速度にも効きます。目安として、各単元の演習で全問正解できる状態を「文法の土台完成」と考えてください（点数を保証するものではありません）。</p></div>
  ${cats.map(c => `<h2 class="sec-title sm gcat">${esc(c)}</h2><div class="glist">${GRAM.filter(u => u.cat === c).map(u => {
    const s = unitScore(u);
    return `<a class="gcard card" href="#grammar/${u.id}"><span class="gno">${u.id.slice(1)}</span><span class="gt">${esc(u.title)}</span>
      <span class="gm">${glvPill(u.lv)} ${s.n ? `<span class="gsc ${s.c === u.qs.length ? 'full' : ''}">${s.c}/${u.qs.length}</span>` : ''}</span></a>`;
  }).join('')}</div>`).join('')}`;
};
function renderUnit(id) {
  const idx = GRAM.findIndex(u => u.id === id);
  const u = GRAM[idx];
  if (!u) { go('#grammar'); return; }
  if (!gst || gst.id !== id) gst = { id, ans: [], order: u.qs.map(q => shuffle(q.o.map((o, i) => i))) };
  const prev = GRAM[idx - 1], next = GRAM[idx + 1];
  const secs = u.sec.map(s => `<section class="gsec card"><h2>${esc(s.h)}</h2><p class="gtext">${fmt(s.t)}</p>
    ${s.ex.length ? `<ul class="gex">${s.ex.map(([en, ja, note]) => `<li data-ctx="${esc(en)}"><div class="gex-en"><button class="ib sm" data-say="${esc(en)}" title="例文を聞く">🔊</button> <span lang="en">${renderText(en)}</span></div><div class="gex-ja">${esc(ja)}${note ? `<span class="gex-note">${esc(note)}</span>` : ''}</div></li>`).join('')}</ul>` : ''}</section>`).join('');
  const qs = u.qs.map((q, k) => {
    const a = gst.ans[k];
    const full = qFull(q);
    return `<div class="rq card ${a !== undefined ? (a === q.a ? 'rq-ok' : 'rq-ng') : ''}">
      ${qKind(q)}<p class="rq-q"><span class="rq-n evi1">Q${k + 1}</span> ${qText(q, a !== undefined ? `<span class="blank filled ${a === q.a ? 'ok' : 'ng'}">${esc(q.o[q.a])}</span>` : '<span class="blank">&emsp;&emsp;</span>')}${q.lv === 'A' ? ' <span class="pill pill-lvA">Lv.A</span>' : ''}</p>
      <div class="opts">${gst.order[k].map((i, n) => `<button class="opt ${a !== undefined ? (i === q.a ? 'ok' : i === a ? 'ng' : '') : ''}" data-q="${k}" data-i="${i}" ${a !== undefined ? 'disabled' : ''}><span class="opt-k">${n + 1}</span><span class="opt-t">${esc(q.o[i])}</span></button>`).join('')}</div>
      ${a !== undefined ? `<div class="exp"><div class="fb ${a === q.a ? 'fb-ok' : 'fb-ng'}"><b>${a === q.a ? '◎ ' + pickOne(CHEER_OK) : '△ 正解は「' + esc(q.o[q.a]) + '」'}</b></div>
        <div class="exp-en">${q.fix ? '<span class="qkind">正しい文</span> ' : ''}${renderText(full)} <button class="ib sm" data-say="${esc(full)}" title="文を聞く">🔊<small>文</small></button></div>
        <p class="exp-ja">${esc(q.ja)}</p><p class="exp-body">${esc(q.ex)}</p></div>` : ''}
    </div>`;
  }).join('');
  const done = gst.ans.filter(x => x !== undefined).length;
  const score = u.qs.filter((q, k) => gst.ans[k] === q.a).length;
  const unitLink = x => `<a href="#grammar/${x.id}">${esc(x.title)}</a>`;
  const bases = (u.base || []).map(b => GRAM.find(x => x.id === b)).filter(Boolean);
  const advs = GRAM.filter(x => (x.base || []).includes(u.id));
  view().innerHTML = `
  <article class="gunit">
    <a class="back" href="#grammar">← 文法の一覧へ</a> <a class="small" href="/eigo/bunpou/${u.id}/" style="float:right">📄 1ページで読む（印刷・共有向け）</a>
    <header class="p-head"><div><span class="pill pill-teal">${esc(u.cat)}</span> ${glvPill(u.lv)}</div>
      <h1 class="gh1">${esc(u.title)}</h1><p class="glead">${esc(u.lead)}</p></header>
    ${bases.length ? `<p class="gbase">📗 先に確認したい基礎：${bases.map(unitLink).join('、')}</p>` : ''}
    ${secs}
    <section class="gsec card gtrap"><h2>⚠️ 間違えやすいポイント</h2><ul>${u.trap.map(t => `<li>${fmt(t)}</li>`).join('')}</ul></section>
    <section class="gsec card gtoeic"><h2>${u.lv === 'ADV' ? '🎯 入試（難関大・東大）での出方' : '🎯 TOEIC・英検での出方'}</h2><p>${fmt(u.exam || u.toeic)}</p></section>
    <h2 class="sec-title">演習 <small class="muted">${done}/${u.qs.length}</small></h2>
    <div class="gqs">${qs}</div>
    ${done === u.qs.length ? `<div class="card p-done"><b>${score} / ${u.qs.length} 問正解</b><p>${score === u.qs.length ? 'この単元は完璧です！次の単元へ進みましょう。' : '間違えた問題は、上の解説の該当箇所を読み返してから「もう一度」で解き直すと定着します。'}</p><button class="btn btn-sun btn-sm" id="gRetry">もう一度解く</button></div>` : ''}
    ${advs.length ? `<p class="gbase">🚀 この先の発展（難関大・東大）：${advs.map(unitLink).join('、')}</p>` : ''}
    <nav class="gnav">${prev ? `<a class="btn btn-line btn-sm" href="#grammar/${prev.id}">← ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn btn-sky btn-sm" href="#grammar/${next.id}">${esc(next.title)} →</a>` : ''}</nav>
  </article>`;
  $$('.gqs .opt').forEach(b => b.addEventListener('click', () => {
    const k = +b.dataset.q, i = +b.dataset.i;
    if (gst.ans[k] !== undefined) return;
    gst.ans[k] = i;
    recordAnswer('gq-' + u.id + '-' + k, i === u.qs[k].a);
    keepScroll(() => renderUnit(id));
  }));
  const rt = $('#gRetry'); if (rt) rt.addEventListener('click', () => { gst = null; renderUnit(id); });
}
function startGramDrill(onlyWrong, adv) {
  // ランダム演習は「高校〜大学」と「難関大・東大」を分ける（基礎の演習に難しい問題が混ざらないように）
  let pool = onlyWrong ? GQ.filter(q => Store.d.q[q.id] && Store.d.q[q.id].last === 0) : GQ.filter(q => adv ? q.ulv === 'ADV' : q.ulv !== 'ADV');
  if (!pool.length) { go('#grammar'); return; }
  const fresh = q => Store.d.q[q.id] ? 1 : 0;
  quiz = { list: shuffle(pool).sort((a, b) => fresh(a) - fresh(b)).slice(0, 10), i: 0, res: [], back: '#grammar' };
  renderQ();
}

/* ---------------- 単語4択 ---------------- */
// 出題の枠。「総合」は、2級・共通テスト（C）＋準1級（B）＋US-GAAP（U）を1つにまとめたもの。アルファベット順に50語ずつのステージに分ける
const VLV = [
  { id: 'M', name: '英検2級・準1級・共通テスト＋US-GAAP', short: '総合', pill: 'pill-sun' },
  { id: 'A', name: '英検1級', short: '1級', pill: 'pill-coral', page: '1kyu' },
  { id: 'P', name: '熟語・句動詞', short: '熟語', pill: 'pill-grape', page: 'jukugo' }
];
const VMIX = ['C', 'B', 'U'];
// 語の出どころ（問題や検索結果につける札）。区分は単語一覧（/eigo/tango/）のページと同じ
const VORG = {
  C: { id: 'C', name: '英検2級・共通テスト', short: '2級', pill: 'pill-leaf', page: '2kyu' },
  B: { id: 'B', name: '英検準1級', short: '準1級', pill: 'pill-sky', page: 'jun1' },
  U: { id: 'U', name: 'US-GAAP・英文会計', short: 'US-GAAP', pill: 'pill-teal', page: 'usgaap' },
  A: VLV[1], P: VLV[2]
};
const vFrame = id => VLV.find(x => x.id === id) || VORG[id];
const VSTAGE = 50;
const VMODES = { ej: '英語 → 意味', je: '意味 → 英語', li: '聞いて選ぶ' };
const EX_FILES = ['data/ex-c.js?v=1', 'data/ex-b.js?v=2', 'data/ex-a.js?v=1', 'data/ex-p.js?v=2'];
let VLIST = null;
let vq = null;   // いま解いているセット
const vHead = k => isG(k) ? k.slice(2) : k;
const VCOL = new Intl.Collator('en');
const vCmp = (x, y) => { const a = vHead(x), b = vHead(y); return /^\d/.test(a) - /^\d/.test(b) || VCOL.compare(a, b) || isG(x) - isG(y); };   // 数字で始まる語（10-K など）は最後
function vOrg(k) {
  if (isG(k)) return UGC[k] ? 'U' : '';
  const e = DICT[k]; if (!e) return '';
  return e.p === 'phr' ? (k.includes(' ') ? 'P' : '') : VORG[e.lv] ? e.lv : '';
}
function vLists() {
  if (VLIST) return VLIST;
  VLIST = { C: [], B: [], A: [], P: [], U: Object.keys(UGC) };
  Object.keys(DICT).forEach(k => { const o = vOrg(k); if (o) VLIST[o].push(k); });
  VLIST.M = VMIX.flatMap(o => VLIST[o]);
  Object.values(VLIST).forEach(a => a.sort(vCmp));
  return VLIST;
}
const vTotal = () => VLV.reduce((n, v) => n + vLists()[v.id].length, 0);
// 例文は単語4択を開いたときに読み込む（最初の表示を軽くするため）
let exLoading = null, exReady = false;
function loadEx() {
  if (!exLoading) exLoading = Promise.all(EX_FILES.map(addJS)).then(() => { exReady = true; });   // 読み込みに失敗しても、例文なしで動かす
  return exLoading;
}
function exOf(k) {
  let en, ja;
  if (isG(k)) { const e = ugOf(k); if (e && e.ex) [en, ja] = [e.ex, e.exja]; }
  else [en, ja] = (window.EIGO.EX || {})[k] || [];
  if (!en) return null;
  const m = en.match(/^(.*?)\*\*(.+?)\*\*(.*)$/);
  return { ja, plain: en.replace(/\*\*/g, ''), pre: m ? m[1] : en, hl: m ? m[2] : '', post: m ? m[3] : '' };
}
function exHTML(k, label) {
  const x = exOf(k), tx = isG(k) ? ugText : t => renderText(t);
  if (!x) return '';
  return `<div class="vq-ex" data-ctx="${esc(x.plain)}"><p class="vq-ex-lab">${label || '例文'}</p>
    <p class="vq-ex-en" lang="en">${tx(x.pre)}${x.hl ? `<b class="ex-hl">${tx(x.hl)}</b>` : ''}${tx(x.post)} <button class="ib sm" data-say="${esc(x.plain)}" title="例文を聞く">🔊<small>文</small></button></p>
    <p class="vq-ex-ja">${esc(x.ja)}</p></div>`;
}
const vShort = e => e.ja.split('；')[0];
// 4択に出す1枚：{w:見出し, pos:品詞, ipa, ja:意味（全部）, m:4択で見せる意味}
function vCard(k) {
  if (isG(k)) return ugOf(k) || { w: vHead(k), pos: '', ipa: '', ja: '', m: '' };
  const e = DICT[k]; return { w: e.w, pos: POS[e.p] || '', ipa: e.ipa, ja: e.ja, m: vShort(e) };
}
// 意味が重なる選択肢を避ける（hinder と hamper のように同じ訳の語が並ぶと正解が2つになるため）
function vParts(s) { return s.replace(/（[^）]*）/g, '').split(/[・、,／]/).map(x => x.replace(/[～〜\s]/g, '')).filter(Boolean); }
function vClash(a, b) { const A = vParts(a), B = vParts(b); return !A.length || !B.length || A.some(x => B.some(y => x.includes(y) || y.includes(x))); }
// 「巨大な」と「莫大な」のように同じ漢字を含む意味は、似た意味のことが多い
function vKanji(a, b) { const A = vParts(a).join('').match(/[㐀-鿿]/g) || [], t = vParts(b).join(''); return A.some(c => t.includes(c)); }
const vAlike = (a, b) => { const A = [...new Set(vParts(a).join('').match(/[㐀-鿿]/g) || [])], t = vParts(b).join(''), n = A.filter(c => t.includes(c)).length; return n > 1 && n >= A.length / 2; };
// 片方の見出しの語が、もう片方に全部入っている組（lease と operating lease）。どちらとも答えられてしまう
const vWords = w => w.toLowerCase().split(/[^a-z0-9&]+/).filter(x => x && !/^(?:of|the|an?|and|or|in|on|to|for|by|with|at)$/.test(x));
function vInside(a, b) { const A = vWords(a), B = vWords(b); return A.length && B.length ? A.every(x => B.includes(x)) || B.every(x => A.includes(x)) : false; }
function vOptions(key) {
  const c = vCard(key), L = vLists(), o = vOrg(key);
  let pool, bad;
  if (o === 'U') {
    // US-GAAPの語どうしで、種（名詞・動詞・略語など）をそろえる。用語集の語は、同じ分野（税務なら税務）を先に選ぶ
    pool = shuffle(L.U.filter(k => k !== key && UGC[k].k === UGC[key].k));
    if (c.c) pool = pool.filter(k => ugOf(k).c === c.c).concat(pool.filter(k => ugOf(k).c !== c.c));
    // 「繰延税金資産」に対する「繰延税金負債」のような、まぎらわしいが意味のちがう語があれば、4回に3回は1つ混ぜる
    const twin = pool.filter(k => vAlike(c.m, vCard(k).m));
    if (twin.length && Math.random() < .75) { const t = pickOne(twin); pool = [t].concat(pool.filter(k => k !== t)); }
    bad = (a, b) => vClash(vCard(a).m, vCard(b).m) || UG.near(ugOf(a), ugOf(b)) || vInside(vHead(a), vHead(b));
  } else {
    const base = o === 'C' || o === 'B' ? L.C.concat(L.B) : L[o];
    const same = base.filter(k => k !== key && (o === 'P' || DICT[k].p === DICT[key].p));
    pool = shuffle(same.length >= 12 ? same : base.filter(k => k !== key));
    pool = pool.filter(k => !vKanji(c.m, vCard(k).m)).concat(pool.filter(k => vKanji(c.m, vCard(k).m)));
    bad = (a, b) => vClash(vCard(a).m, vCard(b).m);
  }
  const picks = [];
  for (const k of pool) {
    if (bad(key, k) || picks.some(p => bad(p, k))) continue;
    picks.push(k);
    if (picks.length === 3) break;
  }
  return shuffle([key].concat(picks));
}
const vSt = k => Store.d.vq[k];
const vKnown = k => { const s = vSt(k); return !!(s && s.s >= 2); };   // 2回続けて正解したら「覚えた」
function vCount(keys) {
  let known = 0, doing = 0;
  keys.forEach(k => { const s = vSt(k); if (!s) return; if (s.s >= 2) known++; else doing++; });
  return { known, doing, fresh: keys.length - known - doing, all: keys.length, p: keys.length ? Math.round(known / keys.length * 100) : 0 };
}
// まだ覚えていない語を優先：前回まちがえた語 → 未学習 → 学習中。全部覚えていたら復習として出す
function vPick(keys, n) {
  const wrong = [], fresh = [], doing = [];
  keys.forEach(k => { const s = vSt(k); if (!s) fresh.push(k); else if (s.s >= 2) return; else if (s.last === 0) wrong.push(k); else doing.push(k); });
  let list = shuffle(wrong).concat(shuffle(fresh), shuffle(doing)).slice(0, n);
  if (list.length < n) list = list.concat(shuffle(keys.filter(k => !list.includes(k))).slice(0, n - list.length));
  return shuffle(list);
}
function vSet() { return Object.assign({ mode: 'ej', n: 10, fast: false, auto: true }, Store.d.set.vq || {}); }
function vSource(lvId, type, stage) {
  let L = vLists()[lvId];
  if (type === 'stage') L = L.slice(stage * VSTAGE, (stage + 1) * VSTAGE);
  if (type === 'wrong') L = L.filter(k => { const s = vSt(k); return s && s.last === 0; });
  return UG ? L : L.filter(k => !isG(k));   // US-GAAPの語の意味を読み込めなかったときは、その語を出さない
}
function vStart(lvId, type, stage, list) {
  const set = vSet();
  const keys = list || vPick(vSource(lvId, type, stage), set.n);
  if (!keys.length) { toast('出題できる語がありません'); return; }
  vq = { lv: lvId, type, stage, mode: set.mode, list: keys, i: 0, res: [], opts: [] };
  go('#vocab/play');
}
function vPlayBtns(k) {
  return `<button class="ib" data-play="${esc(k)}" data-acc="us" title="米音で聞く">🔊<small>米</small></button><button class="ib" data-play="${esc(k)}" data-acc="uk" title="英音で聞く">🔊<small>英</small></button><button class="ib" data-play="${esc(k)}" data-slow="1" title="ゆっくり聞く">🐢</button>`;
}
const vBar = p => `<span class="vbar"><span style="width:${p}%"></span></span>`;
// 「総合」の内訳（どの語がどれだけ入っているか、覚えたか）
const vMixHTML = () => `<span class="vmix">${VMIX.map(o => { const c = vCount(vLists()[o]); return `<span class="vmix-i"><span class="pill ${VORG[o].pill}">${o === 'C' ? '2級・共通テスト' : VORG[o].short}</span><span class="vmix-n">${c.known.toLocaleString()} / ${c.all.toLocaleString()}語</span>${vBar(c.p)}</span>`; }).join('')}</span>`;
routes.vocab = (arg, tried) => {
  if (!exReady || (!UG && !tried)) {
    view().innerHTML = '<p class="center muted" style="padding:40px 0">読み込んでいます…</p>';
    Promise.all([loadEx(), loadUG()]).then(() => {
      const h = location.hash.replace(/^#\/?/, '').split('/');
      if (h[0] === 'vocab') { routes.vocab(h[1], true); if (!UG) toast('US-GAAPの語を読み込めませんでした。ほかの語だけで出題します'); }
    });
    return;
  }
  // 以前の「2級」「準1級」の枠へのリンクは、まとめた「総合」へ
  if (arg === 'C' || arg === 'B') { history.replaceState(history.state, '', '#vocab/M'); arg = 'M'; }
  if (arg === 'play') return vq ? vRender() : go('#vocab');
  if (arg === 'result') return vq ? vResult() : go('#vocab');
  if (arg === 'U' || VLV.some(x => x.id === arg)) return vLevel(arg);
  const L = vLists();
  view().innerHTML = `
  <section class="page-head"><h1>単語4択</h1>
    <p>英単語を見て、4つの中から意味を選ぶドリルです。答えるたびに、発音（米音・英音）と例文（和訳・音声つき）を確かめられます。2回続けて正解した語は「覚えた」になり、間違えた語は単語帳に入って、忘れかけたころに復習が出ます。</p></section>
  <div class="vlv-grid">${VLV.map(v => { const c = vCount(L[v.id]); return `<a class="vlv card ${v.id === 'M' ? 'vlv-w' : ''}" href="#vocab/${v.id}">
    <span class="pill ${v.pill}">${esc(v.short)}</span><span class="vlv-name">${esc(v.name)}</span>
    <span class="vlv-n"><b>${c.all.toLocaleString()}</b>語</span>
    ${vBar(c.p)}
    <span class="vlv-st">覚えた ${c.known.toLocaleString()}語・学習中 ${c.doing.toLocaleString()}語</span>${v.id === 'M' ? vMixHTML() : ''}</a>`; }).join('')}</div>
  <p class="muted small">※ レベル区分は当サイトの判断による目安です。「総合」は、英検2級・準1級・共通テストの語に、特設ページ「<a href="/eigo/usgaap/">US-GAAPの英語</a>」の用語と単語を加えたものです。単語の一覧は <a href="/eigo/tango/">英単語一覧</a> でも見られます。</p>`;
};
function vLevel(lvId) {
  const v = vFrame(lvId), L = vLists()[lvId], set = vSet();
  const c = vCount(L), wrongN = vSource(lvId, 'wrong').length;
  const stages = [], jump = {};
  for (let i = 0; i * VSTAGE < L.length; i++) stages.push(L.slice(i * VSTAGE, (i + 1) * VSTAGE));
  L.forEach((k, i) => { const h = vHead(k)[0].toUpperCase(), g = /[A-Z]/.test(h) ? h : '0-9'; if (!(g in jump)) jump[g] = Math.floor(i / VSTAGE); });
  const lists = lvId === 'M' ? VMIX.map(o => VORG[o]) : [v];
  view().innerHTML = `
  <a class="back" href="#vocab${lvId === 'U' ? '/M' : ''}">← ${lvId === 'U' ? '「総合」' : '単語4択のトップ'}へ</a>
  <section class="page-head"><h1>単語4択：${lvId === 'M' ? `${esc(v.short)}<small class="h1-sub">${esc(v.name)}</small>` : esc(v.name)}</h1>
    <p>${L.length.toLocaleString()}語・覚えた ${c.known.toLocaleString()}語（${c.p}%）・学習中 ${c.doing.toLocaleString()}語・未学習 ${c.fresh.toLocaleString()}語</p>
    ${lvId === 'M' ? vMixHTML() : lvId === 'U' ? '<p class="muted small">「総合」に入っている語のうち、特設ページ「<a href="/eigo/usgaap/">US-GAAPの英語</a>」の用語と単語だけを出題します。覚えた記録は「総合」と共通です。</p>' : ''}</section>
  <form class="card vq-setf" id="vqf">
    <div class="vq-row"><span class="vq-lab">出題のしかた</span>${Object.entries(VMODES).map(([k, t]) => `<label class="chip"><input type="radio" name="mode" value="${k}" ${set.mode === k ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
    <div class="vq-row"><span class="vq-lab">1回の問題数</span>${[10, 20].map(n => `<label class="chip"><input type="radio" name="n" value="${n}" ${set.n === n ? 'checked' : ''}><span>${n}問</span></label>`).join('')}</div>
    <div class="vq-row"><label class="chk"><input type="checkbox" name="auto" ${set.auto ? 'checked' : ''}> 出題と同時に発音を流す</label><label class="chk"><input type="checkbox" name="fast" ${set.fast ? 'checked' : ''}> 正解したら自動で次へ（テンポ重視）</label></div>
  </form>
  <div class="cta"><button class="btn btn-sun" data-vgo="auto">おまかせ${set.n}問（まだ覚えていない語から）→</button>${wrongN ? `<button class="btn btn-coral" data-vgo="wrong">前回まちがえた語（${wrongN}語）</button>` : ''}${lvId === 'M' ? '<a class="btn btn-line" href="#vocab/U">US-GAAPの語だけを解く →</a>' : ''}</div>
  <h2 class="sec-title sm">ステージを選ぶ（${VSTAGE}語ずつ・アルファベット順）</h2>
  ${stages.length > 12 ? `<nav class="vjump" aria-label="頭文字のステージへ">${Object.entries(jump).map(([h, i]) => `<button type="button" data-vjump="${i}">${h}</button>`).join('')}</nav>` : ''}
  <div class="vstages">${stages.map((s, i) => { const sc = vCount(s); return `<button class="vstage card" data-vstage="${i}">
    <span class="vst-no">${i * VSTAGE + 1}〜${i * VSTAGE + s.length}</span><span class="vst-w" lang="en">${esc(vHead(s[0]))} 〜 ${esc(vHead(s[s.length - 1]))}</span>
    ${vBar(sc.p)}<span class="vst-st">覚えた ${sc.known}/${sc.all}</span></button>`; }).join('')}</div>
  <p class="small">${lists.map(x => `<a href="/eigo/tango/${x.page}/">📄 ${esc(x.name)}${x.id === 'U' ? 'の単語・用語' : x.id === 'P' ? '' : 'レベルの英単語'}の一覧（意味・発音記号・音声つき）</a>`).join('<br>')}</p>`;
  $('#vqf').addEventListener('change', () => {
    const f = new FormData($('#vqf'));
    Store.d.set.vq = { mode: f.get('mode'), n: +f.get('n'), auto: !!f.get('auto'), fast: !!f.get('fast') };
    Store.save(); keepScroll(() => vLevel(lvId));
  });
  $$('[data-vgo]').forEach(b => b.addEventListener('click', () => vStart(lvId, b.dataset.vgo)));
  $$('[data-vstage]').forEach(b => b.addEventListener('click', () => vStart(lvId, 'stage', +b.dataset.vstage)));
  $$('[data-vjump]').forEach(b => b.addEventListener('click', () => { const t = $(`[data-vstage="${b.dataset.vjump}"]`); t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.focus({ preventScroll: true }); }));
}
// 答えの画面に足す説明：US-GAAPの語なら、メモ・語のつくり・ふだんの意味。ふつうの語なら、US-GAAPでの意味（ちがうときや、用語集にあるとき）
function vNoteHTML(k) {
  const row = (t, h) => `<p class="vq-note"><b>${t}</b><span>${h}</span></p>`;
  if (isG(k)) {
    const e = ugOf(k); if (!e) return '';
    const alt = plainAlt(e), ps = e.w.includes(' ') || e.w.includes('-') ? UG.parts(Object.assign({ k: UG.info(e.w).k }, e)) : [];
    return (e.note ? row('メモ', esc(e.note)) : '') +
      (ps.length > 1 ? row('語のつくり', ps.map(p => `<span class="w" data-k="${esc('g:' + UG.info(p.k).w)}" lang="en">${esc(p.t)}</span> ${esc(p.ja)}`).join('<i>＋</i>')) : '') +
      (alt ? row('ふだんの意味', esc(alt.ja)) : '');
  }
  const same = UGSAME.has(k), e = same || UGC['g:' + k] ? ugOf(k) : null;
  return !e ? '' : row('US-GAAPでは', esc(e.ja) + (e.note ? `<br>${esc(e.note)}` : ''));
}
function vRender() {
  const k = vq.list[vq.i], e = vCard(k), n = vq.list.length, v = VORG[vOrg(k)] || vFrame(vq.lv);
  if (!vq.opts[vq.i]) vq.opts[vq.i] = vOptions(k);
  const opts = vq.opts[vq.i], r = vq.res[vq.i], done = r !== undefined;
  const optText = o => vq.mode === 'je' ? vCard(o).w : vCard(o).m;
  const optSub = o => vq.mode === 'je' ? vCard(o).m : vCard(o).w;
  let prompt;
  if (vq.mode === 'je') prompt = `<p class="vq-ask">${esc(e.m)}</p><p class="vq-sub">${esc(e.pos)}　この意味の${e.pos === '略' ? '略語' : '英語'}は？</p>`;
  else if (vq.mode === 'li' && !done) prompt = `<button class="vq-listen" data-play="${esc(k)}" title="もう一度聞く">🔊</button><p class="vq-sub">音声を聞いて、意味を選んでください（ボタンでもう一度聞けます）</p>`;
  else prompt = `<div class="vq-w ${e.w.length > 24 ? 'vq-wl' : ''}" lang="en">${esc(e.w)}</div>${e.ipa ? `<div class="vq-ipa" lang="en">/${esc(e.ipa)}/</div>` : ''}<div class="vq-btns">${vPlayBtns(k)}</div>`;
  view().innerHTML = `
  <section class="vqwrap">
    <div class="qtop">
      <div class="prog"><span style="width:${vq.i / n * 100}%"></span></div>
      <div class="qmeta"><span class="qnum">${vq.i + 1} / ${n}</span> <span class="pill ${v.pill}">${esc(v.short)}</span> <span class="pill pill-line">${VMODES[vq.mode]}</span></div>
    </div>
    <div class="qcard card vq-card" data-ctx="${esc((exOf(k) || {}).plain || '')}">
      <div class="vq-prompt">${prompt}</div>
      <div class="opts ${vq.mode === 'je' ? '' : 'opts-ja'}">${opts.map((o, i) => `<button class="opt vopt ${done ? (o === k ? 'ok' : o === r.pick ? 'ng' : '') : ''}" data-o="${esc(o)}" ${done ? 'disabled' : ''}><span class="opt-k">${i + 1}</span><span class="opt-t">${esc(optText(o))}${done ? `<small class="opt-sub" ${vq.mode === 'je' ? '' : 'lang="en"'}>${esc(optSub(o))}</small>` : ''}</span></button>`).join('')}</div>
      ${done ? '' : '<button class="btn btn-line btn-sm vq-skip" id="vskip">わからない（答えを見る）</button>'}
      ${done ? `<div class="fb ${r.ok ? 'fb-ok' : 'fb-ng'}"><b>${r.ok ? '◎ ' + pickOne(CHEER_OK) : r.pick ? '△ 正解は「' + esc(vq.mode === 'je' ? e.w : e.m) + '」' : '答えを確認しましょう'}</b></div>
      <div class="vq-ans">
        <div class="vq-ans-h"><span class="vq-ans-w" lang="en">${esc(e.w)}</span>${e.ipa ? `<span class="vq-ipa" lang="en">/${esc(e.ipa)}/</span>` : ''}</div>
        <div class="vq-btns">${vPlayBtns(k)}<button class="ib ${inBook(k) ? 'on' : ''}" data-save="${esc(k)}" title="単語帳に入れる">${inBook(k) ? '★' : '☆'}</button></div>
        <p class="vq-mean"><span class="pos">${esc(e.pos)}</span>${esc(e.ja)}</p>
        ${isG(k) ? vNoteHTML(k) : ''}${exHTML(k)}${isG(k) ? '' : vNoteHTML(k) + (UGSAME.has(k) && UG ? exHTML('g:' + k, 'US-GAAPの例文') : '')}
      </div>
      <button class="btn btn-sun btn-wide" id="vnext">${vq.i + 1 < n ? '次の問題へ →' : '結果を見る →'}</button>` : ''}
    </div>
    <p class="kbd muted small">キーボード：1〜4で選択、0でわからない、Enterで次へ、Spaceで発音</p>
  </section>`;
  $$('.vopt').forEach(b => b.addEventListener('click', () => vAnswer(b.dataset.o)));
  const sk = $('#vskip'); if (sk) sk.addEventListener('click', () => vAnswer(null));
  const nx = $('#vnext'); if (nx) { nx.addEventListener('click', vNext); nx.focus({ preventScroll: true }); }
  if (!done && (vSet().auto || vq.mode === 'li') && vq.mode !== 'je') setTimeout(() => { if (vq && vq.list[vq.i] === k && vq.res[vq.i] === undefined && $('.vqwrap')) playWord(k, { quiet: true }); }, 120);
}
function vAnswer(pick) {
  if (!vq || vq.res[vq.i] !== undefined) return;
  const k = vq.list[vq.i], ok = pick === k;
  vq.res[vq.i] = { pick, ok };
  const s = Store.d.vq[k] || { n: 0, c: 0, s: 0 };
  s.n++; if (ok) { s.c++; s.s++; } else s.s = 0;
  s.last = ok ? 1 : 0; s.t = Date.now();
  Store.d.vq[k] = s;
  const t = today(); Store.d.days[t] = (Store.d.days[t] || 0) + 1;
  // 間違えた語は単語帳へ（例文を文脈として残す）
  if (!ok) addWord(k, (exOf(k) || {}).plain || '');
  Store.save(); updateBadges();
  vRender();
  if (vq.mode !== 'ej' || !vSet().auto) playWord(k, { quiet: true });
  if (ok && vSet().fast) { const i = vq.i; setTimeout(() => { if (vq && vq.i === i && $('#vnext')) vNext(); }, 1100); }
}
function vNext() {
  if (!vq) return;
  if (vq.i + 1 < vq.list.length) { vq.i++; vRender(); window.scrollTo(0, 0); }
  else go('#vocab/result');
}
function vResult() {
  const n = vq.list.length, c = vq.res.filter(r => r && r.ok).length, pct = Math.round(c / n * 100);
  const wrong = vq.list.filter((k, i) => !(vq.res[i] || {}).ok);
  const msg = pct === 100 ? '全問正解！この調子で次のセットへ。' : pct >= 70 ? 'いい流れです。間違えた語だけもう一度解くと定着します。' : '間違えた語は単語帳に入りました。もう一度解いて覚えてしまいましょう。';
  view().innerHTML = `
  <section class="result card">
    <p class="eyebrow">Result</p>
    <div class="ring" style="--p:${pct}"><span>${c}<small>/${n}</small></span></div>
    <p class="result-msg">${msg}</p>
    ${wrong.length ? '<p class="muted small">間違えた語は単語帳に入れました。忘れかけたころに「単語帳と復習」で出てきます。</p>' : ''}
    <div class="cta center">
      ${wrong.length ? '<button class="btn btn-coral" id="vretry">間違えた語をもう一度</button>' : ''}
      <button class="btn btn-sun" id="vmore">続けて${vSet().n}問 →</button>
      <a class="btn btn-line" href="#vocab/${vq.lv}">ステージ一覧へ</a>
    </div>
  </section>
  <section class="vq-review">${vq.list.map((k, i) => { const r = vq.res[i] || {}, e = vCard(k); return `<div class="vq-rv card ${r.ok ? 'rv-ok' : 'rv-ng'}"><span class="rv-m">${r.ok ? '◎' : '△'}</span><span class="vq-rv-w" lang="en">${esc(e.w)}</span><button class="ib sm" data-play="${esc(k)}" title="発音">🔊</button><span class="vq-rv-m">${esc(e.m)}</span><span class="vq-rv-st">${vKnown(k) ? '覚えた' : ''}</span></div>`; }).join('')}</section>`;
  const rt = $('#vretry'); if (rt) rt.addEventListener('click', () => vStart(vq.lv, vq.type, vq.stage, shuffle(wrong)));
  $('#vmore').addEventListener('click', () => vStart(vq.lv, vq.type, vq.stage));
}
document.addEventListener('keydown', ev => {
  if (!vq || !$('.vqwrap') || ev.target.closest('input, textarea, select') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (/^[1-4]$/.test(ev.key)) { const b = $$('.vopt')[+ev.key - 1]; if (b && !b.disabled) b.click(); }
  else if (ev.key === '0') { const b = $('#vskip'); if (b) b.click(); }
  else if (ev.key === 'Enter' && $('#vnext') && document.activeElement !== $('#vnext')) { ev.preventDefault(); $('#vnext').click(); }
  else if (ev.key === ' ') { ev.preventDefault(); if (vq.mode !== 'je' || vq.res[vq.i] !== undefined) playWord(vq.list[vq.i]); }
});

/* ---------------- 試験対策（有料問題集・買い切り） ---------------- */
const SHK_PAY_URL = 'https://buy.stripe.com/bJe28s3H885BaQ93sgaR203';
const SHK_WORKER = 'https://square-license.stats-okinawa.workers.dev';
const SHK_PEND = 'eigo-shiken-pending';   // 支払いへ進んだセットと、戻ってきた注文番号（確認が済むまで残す）
const SHK_ORDERS = 'eigo-shiken-orders';  // 確認が済んだ購入番号（別の端末で開くときに使う）
function lsGet(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
function b64bytes(s) { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
const shkCryptoKeys = {};
// 形式：先頭12バイトが IV、残りが AES-256-GCM の暗号文（認証タグつき）
async function shkDecrypt(buf, keyB64) {
  const k = shkCryptoKeys[keyB64] || (shkCryptoKeys[keyB64] = await crypto.subtle.importKey('raw', b64bytes(keyB64), 'AES-GCM', false, ['decrypt']));
  const u = new Uint8Array(buf);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, k, u.slice(12));
}
const shkAudioUrls = {};
async function shkAudioUrl(src, keyB64) {
  if (shkAudioUrls[src]) return shkAudioUrls[src];
  const r = await fetch(src);
  if (!r.ok) throw new Error('audio ' + r.status);
  const plain = await shkDecrypt(await r.arrayBuffer(), keyB64);
  return (shkAudioUrls[src] = URL.createObjectURL(new Blob([plain], { type: 'audio/mpeg' })));
}
async function fetchJSON(url, ms) {
  const ctl = 'AbortController' in window ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), ms || 15000) : 0;
  try {
    const r = await fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined });
    if (!r.ok) throw new Error(url + ' ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
const SHK_REASON = {
  not_paid: 'お支払いの完了をまだ確認できません。少し待ってから「もう一度確かめる」を押してください。',
  not_found: 'この購入番号は見つかりませんでした。番号をご確認ください。',
  bad_order: '購入番号の形が正しくありません（cs_live_ で始まる番号です）。',
  wrong_product: 'この購入番号は、英語の問題集のお支払いではありません。',
  wrong_link: 'この購入番号は、英語の問題集のお支払いではありません。',
  no_set: 'どのセットのお支払いかを確認できませんでした。お手数ですが、お問い合わせください。',
  too_many: 'この購入番号で開ける回数の上限に達しました。お手数ですが、お問い合わせください。',
  inactive: 'この購入番号は無効になっています。お問い合わせください。'
};
// 購入の確認の状態（試験対策の一覧に表示する）
let shkNotice = null;   // { kind: 'busy' | 'ng', text, order, retry }
let shkBuyOpen = null;  // 購入前の確認を開いているセット
let shkRestoreVal = '';
let shkRestoreOpen = false;  // 「別の端末で開く」の欄を開いているか（描き直しても閉じないように）
function shkRefresh() { if (/^#shiken\/?$/.test(location.hash)) keepScroll(() => routes.shiken()); }
async function shkUnlock(order, want) {
  shkNotice = { kind: 'busy', text: '購入を確認しています…', order };
  shkRefresh();
  let j;
  try {
    j = await fetchJSON(`${SHK_WORKER}/eigo/unlock?order=${encodeURIComponent(order)}${want ? '&set=' + encodeURIComponent(want) : ''}`);
  } catch (e) {
    shkNotice = { kind: 'ng', text: '通信に失敗したため、購入を確認できませんでした。電波の良い所で「もう一度確かめる」を押してください。', order, retry: true };
    shkRefresh(); return false;
  }
  if (!j.valid) {
    shkNotice = { kind: 'ng', text: SHK_REASON[j.reason] || `購入を確認できませんでした（${j.reason}）。お手数ですが、お問い合わせください。`, order, retry: j.reason === 'not_paid' };
    shkRefresh(); return false;
  }
  let set;
  try {
    const r = await fetch(`paid/${encodeURIComponent(j.set)}/set.bin`, { cache: 'no-cache' });
    if (!r.ok) throw new Error('set ' + r.status);
    set = JSON.parse(new TextDecoder().decode(await shkDecrypt(await r.arrayBuffer(), j.key)));
  } catch (e) {
    shkNotice = { kind: 'ng', text: 'お支払いは確認できましたが、問題データを開けませんでした。「もう一度確かめる」を押しても直らないときは、お問い合わせください（購入番号をお知らせください）。', order, retry: true };
    shkRefresh(); return false;
  }
  set.key = j.key; set.order = order; set.audioBase = `paid/${j.set}/`; set.boughtAt = Date.now();
  const orders = lsGet(SHK_ORDERS, {}); orders[order] = { set: j.set, t: Date.now() }; lsSet(SHK_ORDERS, orders);
  const p = lsGet(SHK_PEND, null); if (p && (p.order === order || p.id === j.set)) lsDel(SHK_PEND);
  shkNotice = null;
  window.EIGO_SHIKEN.install(set);
  toast('購入ありがとうございます。この端末に保存しました');
  return true;
}
// 購入ボタン：受付中かを確かめてから支払いリンクへ
async function shkPay(id, btn) {
  if (btn) { btn.disabled = true; btn.textContent = '確認しています…'; }
  let st = null;
  try { st = await fetchJSON(`${SHK_WORKER}/eigo/status`, 10000); } catch (e) { st = null; }
  // Worker が今の価格を受け付けると答えたときだけ支払いへ進む（古い Worker のままだと、払えても開けなくなるため）
  if (!st || !st.ready || !(st.sets || []).includes(id) || !(st.amounts || []).includes(SHK_PRICE)) {
    if (btn) { btn.disabled = false; btn.textContent = '支払いへ進む'; }
    toast(st ? 'ただいま購入の受付を準備中です。もうしばらくお待ちください' : '通信に失敗しました。電波の良い所でもう一度お試しください');
    return;
  }
  lsSet(SHK_PEND, { id, t: Date.now() });
  location.href = `${SHK_PAY_URL}?client_reference_id=${encodeURIComponent('eigo_' + id)}`;
}
// Stripe から戻ってきたとき：注文番号をアドレス欄から消し、確認する
function shkReturn() {
  const id = new URLSearchParams(location.search).get('session_id');
  if (!id) return;
  const u = new URL(location.href); u.searchParams.delete('session_id');
  history.replaceState(null, '', u.pathname + u.search + '#shiken');
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,}$/.test(id)) return;
  const p = lsGet(SHK_PEND, {}) || {}; p.order = id; lsSet(SHK_PEND, p);
  route();
  shkUnlock(id, p.id);
}
const SHK_KEY = 'eigo-shiken-sets';
// 価格と、まだ販売していないセット（Stripe の新しい支払いリンクと Worker の設定が済んだら切り替える）
const SHK_PRICE = 300;
const SHK_HIDDEN = [];
const SHK_PRODUCTS_ALL = [
  { id: 'kyotsu-01', price: SHK_PRICE, pitch: '掲示・ウェブページの読み取り、事実と意見の区別、出来事の順序、グラフつきの2資料の読み比べ、伝記のメモ完成、説明文の要約とスライド完成。共通テストの形式に沿った50問です。', who: '大学入学共通テストを受ける高校生・受験生' },
  { id: 'toeic-01', price: SHK_PRICE, pitch: 'Part 5（短文穴埋め）34問と Part 6（長文穴埋め）4文書16問。品詞・時制・前置詞と接続詞・関係詞・語法・文の挿入まで、800点を超えるのに必要な型を網羅しました。', who: 'TOEIC 600点台から800点以上をめざす人' },
  { id: 'kyotsu-02', price: SHK_PRICE, pitch: 'ビーチ清掃のちらし、レンタサイクルの料金表、学習アプリのレビュー、制服をめぐる記事、農家のブログ、駅ピアノの物語、食品ロスのグラフと報告、地域の冷蔵庫を始めた人物の伝記、先延ばしの心理学、宇宙ごみのポスター。第1回と同じ形式の新作50問です。', who: '大学入学共通テストを受ける高校生・受験生（第1回を解いた人にも）' },
  { id: 'toeic-02', price: SHK_PRICE, pitch: 'Part 5 34問（前置詞と接続詞、品詞、時制、関係詞、語彙）と Part 6 4文書16問（在庫切れの連絡、駐車場工事の告知、受賞記事、在宅勤務の社内通知）。第1回と重ならない新作です。', who: 'TOEIC 600点台から800点以上をめざす人（第1回を解いた人にも）' }
];
const SHK_PRODUCTS = SHK_PRODUCTS_ALL.filter(p => !SHK_HIDDEN.includes(p.id));
function shkOwned() { try { return JSON.parse(localStorage.getItem(SHK_KEY)) || {}; } catch (e) { return {}; } }
window.EIGO_SHIKEN = {
  // 決済の確認後、受け取ったセットのデータを端末に保存して開く
  install(set) {
    if (!set || !set.id || !Array.isArray(set.parts)) throw new Error('セットのデータが正しくありません');
    const all = shkOwned(); all[set.id] = set;
    try { localStorage.setItem(SHK_KEY, JSON.stringify(all)); } catch (e) { toast('端末に保存できませんでした（プライベートブラウズなど）'); }
    go('#shiken/' + set.id);
  },
  owned: () => Object.keys(shkOwned()),
  products: SHK_PRODUCTS
};
let shk = null;
const CIRC = '①②③④⑤⑥';
routes.shiken = (arg) => {
  if (arg) return renderSet(arg);
  const owned = shkOwned();
  const samples = E.SHIKEN_SAMPLE || {};
  const hist = Store.d.shiken || {};
  // 支払いから戻ったのに確認が済んでいない注文（ページを閉じた・通信が切れた など）
  const pend = lsGet(SHK_PEND, null);
  const note = shkNotice || (pend && pend.order && !(pend.id && owned[pend.id]) ? { kind: 'ng', text: 'お支払いから戻ってきた注文の確認が済んでいません。', order: pend.order, retry: true } : null);
  view().innerHTML = `
  <section class="page-head"><h1>試験対策</h1><p>本番の形式に合わせた問題集です。1セット50問・${SHK_PRICE}円の買い切りで、購入したセットはお使いの端末に保存され、何度でも解き直せます。どのセットも、最初の数問は無料で試せます。</p></section>
  ${note ? `<div class="card shk-notice-box ${note.kind === 'busy' ? 'is-busy' : 'is-ng'}" role="status">
    <p><b>${note.kind === 'busy' ? '⏳ ' : ''}${esc(note.text)}</b></p>
    ${note.order ? `<p class="small">購入番号：<code class="shk-order">${esc(note.order)}</code></p>` : ''}
    ${note.retry && note.kind !== 'busy' ? `<button class="btn btn-sm btn-sun" type="button" id="shkRetryUnlock">もう一度確かめる</button>` : ''}
  </div>` : ''}
  <div class="shk-list">${SHK_PRODUCTS.map(p => {
    const s = samples[p.id] || {}; const h = hist[p.id];
    const have = !!owned[p.id];
    return `<div class="card shk-card">
      <div class="shk-card-top"><span class="pill ${s.kind === 'toeic' ? 'pill-sky' : 'pill-coral'}">${s.kind === 'toeic' ? 'TOEIC' : '共通テスト'}</span> <span class="muted small">${s.total || 50}問・目安${s.kind === 'toeic' ? 20 : 50}分</span></div>
      <h2>${esc(s.title || p.id)}</h2>
      <p>${esc(p.pitch)}</p>
      <p class="small muted">こんな人に：${esc(p.who)}</p>
      ${h ? `<p class="small shk-best">これまでの最高点：<b>${h.best}</b> / ${h.total}</p>` : ''}
      ${!have && shkBuyOpen === p.id ? `<div class="shk-buy">
        <p><b>${esc(s.title || p.id)}（${s.total || 50}問）を ${p.price}円（税込）で購入します</b></p>
        <ul>
          <li>支払いは Stripe の画面で行います（クレジットカード・PayPay など）。カード番号などは当サイトに届きません。</li>
          <li>支払いが終わるとこのページに戻り、問題がこの端末のブラウザに保存されます。<b>買い切り</b>で、期限はありません。</li>
          <li>画面に出る<b>購入番号</b>を控えておくと、別の端末やブラウザでも開けます（1つの購入番号で最大10回まで）。</li>
          <li>デジタルデータのため、お客様のご都合による返金はお受けできません。まず無料サンプルで形式をお確かめください。詳しくは<a href="/tokusho/">特定商取引法に基づく表記</a>をご覧ください。</li>
        </ul>
        <div class="shk-actions"><button class="btn btn-sun" type="button" data-pay="${p.id}">支払いへ進む</button><button class="btn btn-sm btn-line" type="button" data-buy-cancel>やめる</button></div>
      </div>` : ''}
      <div class="shk-actions">
        ${have ? `<a class="btn btn-sun" href="#shiken/${p.id}">解く →</a><span class="pill pill-leaf">購入済み</span>`
          : `<a class="btn btn-sky" href="#shiken/sample-${p.id}">無料サンプルを解く</a>${shkBuyOpen === p.id ? '' : `<button class="btn btn-sun" type="button" data-buy="${p.id}">${p.price}円で購入</button>`}`}
      </div></div>`;
  }).join('')}</div>
  <details class="card shk-restore"${shkRestoreOpen ? ' open' : ''}>
    <summary>購入したセットを、別の端末・ブラウザで開く</summary>
    <p class="small">購入したときに表示された<b>購入番号</b>（cs_live_ で始まる番号）を入れてください。購入済みのセットの画面の上部にも表示しています。</p>
    <form id="shkRestore" class="shk-restore-f"><input type="text" name="order" inputmode="latin" autocomplete="off" spellcheck="false" placeholder="cs_live_…" aria-label="購入番号" value="${esc(shkRestoreVal)}"><button class="btn btn-sm btn-sky" type="submit">開く</button></form>
    <p class="small muted">購入番号が分からなくなったときは、<a href="/contact/">お問い合わせ</a>から、お支払いの日時と金額、Stripe から届いた領収書のメールの内容をお知らせください。</p>
  </details>
  <p class="muted small note">※ 問題はすべてオリジナルで、大学入試センター・ETS の公式問題ではありません。購入したデータはこの端末のブラウザに保存されます。ブラウザのデータを消去すると消えるので、購入番号を控えておいてください。</p>`;
  $$('[data-buy]').forEach(b => b.addEventListener('click', () => { shkBuyOpen = b.dataset.buy; keepScroll(() => routes.shiken()); }));
  $$('[data-buy-cancel]').forEach(b => b.addEventListener('click', () => { shkBuyOpen = null; keepScroll(() => routes.shiken()); }));
  $$('[data-pay]').forEach(b => b.addEventListener('click', () => shkPay(b.dataset.pay, b)));
  const rt = $('#shkRetryUnlock'); if (rt) rt.addEventListener('click', () => shkUnlock(note.order, pend && pend.id));
  $('.shk-restore').addEventListener('toggle', e => { shkRestoreOpen = e.target.open; });
  $('#shkRestore').addEventListener('submit', e => {
    e.preventDefault();
    const v = e.target.order.value.trim();
    if (!/^cs_(live|test)_[A-Za-z0-9]{10,}$/.test(v)) { toast(SHK_REASON.bad_order); return; }
    shkRestoreOpen = true;
    shkRestoreVal = v;
    shkUnlock(v, null);
  });
};
function renderSet(arg) {
  const isSample = arg.startsWith('sample-');
  const id = isSample ? arg.slice(7) : arg;
  const set = isSample ? (E.SHIKEN_SAMPLE || {})[id] : shkOwned()[id];
  if (!set) { go('#shiken'); return; }
  if (!shk || shk.key !== arg) shk = { key: arg, set, ans: {}, start: Date.now(), done: false, showJa: false };
  const base = set.audioBase || 'audio/p/';
  // 購入したセットの音声は暗号化してある（鍵で開いてから再生する）
  const ext = set.key ? '.bin' : '.mp3', encAttr = set.key ? ' data-enc="1"' : '';
  const toeic = set.kind === 'toeic';
  const label = i => toeic ? '(' + 'ABCDEF'[i] + ')' : CIRC[i];
  let qn = 0;
  const total = set.parts.reduce((a, p) => a + p.qs.length, 0);
  const partHTML = set.parts.map((p, pi) => {
    // 採点後は根拠の文をハイライト
    const marks = shk.done ? p.qs.filter(q => q.ev).map(q => q.ev) : [];
    const blanks = {}; p.qs.forEach(q => { const m = /^\[(\d+)\]$/.exec(q.q); if (m) blanks[m[1]] = q; });
    const docs = p.docs.map(d => `<div class="shk-doc shk-${esc(d.kind)}">
      ${d.title ? `<h3 class="shk-doc-t">${esc(d.title)}</h3>` : ''}
      ${d.body.map((b, bi) => {
        const mk = marks.filter(s => b.includes(s)).map(s => ({ s, cls: 'evi evi1' }));
        let html = renderText(b, { marks: mk });
        html = html.replace(/\[(\d+)\]/g, (all, n) => { const q = blanks[n]; return `<span class="shk-blank">${shk.done && q ? esc(q.o[q.a]) : '[' + n + ']'}</span>`; });
        const au = d.au && d.au[bi];
        return `<div class="shk-para" data-ctx="${esc(b)}">${au ? `<button class="ib sm shk-say" data-src="${esc(base + au + ext)}"${encAttr} title="この段落を聞く">🔊</button>` : ''}<p lang="en">${html}</p>${shk.showJa && d.ja && d.ja[bi] ? `<p class="para-ja">${esc(d.ja[bi])}</p>` : ''}</div>`;
      }).join('')}
      ${d.table ? shkTable(d.table) : ''}
      ${shk.showJa && d.ja && d.ja.length > d.body.length ? `<p class="para-ja">${esc(d.ja.slice(d.body.length).join(' '))}</p>` : ''}
    </div>`).join('');
    const qs = p.qs.map(q => {
      const n = ++qn, a = shk.ans[n];
      const isBlank = /^\[\d+\]$/.test(q.q);
      const qtext = isBlank ? `空所 <b>${esc(q.q)}</b> に入るもの` : renderText(q.q, { blank: '<span class="blank">&emsp;&emsp;</span>' }).replace(/\n/g, '<br>');
      return `<div class="card shk-q ${shk.done ? (a === q.a ? 'rq-ok' : 'rq-ng') : ''}" id="sq${n}">
        <p class="rq-q"><span class="rq-n evi1">${n}</span> ${qtext}</p>
        <div class="shk-opts">${q.o.map((o, i) => `<button class="opt ${!shk.done && a === i ? 'sel' : ''} ${shk.done ? (i === q.a ? 'ok' : i === a ? 'ng' : '') : ''}" data-n="${n}" data-i="${i}" ${shk.done ? 'disabled' : ''}><span class="opt-k">${label(i)}</span><span class="opt-t">${renderText(o)}</span></button>`).join('')}</div>
        ${shk.done ? `<div class="exp"><div class="fb ${a === q.a ? 'fb-ok' : 'fb-ng'}"><b>${a === q.a ? '◎ 正解' : a === undefined ? '無回答：正解は ' + label(q.a) : '△ 正解は ' + label(q.a)}</b></div>${q.ja ? `<p class="exp-ja">${esc(q.ja)}</p>` : ''}<p class="exp-body">${esc(q.ex)}</p>${q.au ? `<button class="ib sm" data-src="${esc(base + q.au + ext)}"${encAttr}>🔊<small>文</small></button>` : ''}</div>` : ''}
      </div>`;
    }).join('');
    return `<section class="card shk-part"><h2 class="shk-no">${esc(p.no)}</h2><p class="shk-lead" lang="en">${esc(p.lead)}</p><p class="shk-leadja">${esc(p.leadJa || '')}</p>${docs}<div class="shk-qs">${qs}</div></section>`;
  }).join('');
  const answered = Object.keys(shk.ans).length;
  let score = 0; if (shk.done) { let k = 0; set.parts.forEach(p => p.qs.forEach(q => { k++; if (shk.ans[k] === q.a) score++; })); }
  const sheet = Array.from({ length: total }, (_, i) => { const n = i + 1; let q2; let k = 0; set.parts.some(p => p.qs.some(q => { k++; if (k === n) { q2 = q; return true; } return false; })); const cls = shk.done ? (shk.ans[n] === q2.a ? 'ok' : 'ng') : (shk.ans[n] !== undefined ? 'on' : ''); return `<a class="sh-cell ${cls}" href="#sq${n}" data-jump="${n}">${n}</a>`; }).join('');
  view().innerHTML = `
  <article class="shk">
    <a class="back" href="#shiken">← 試験対策の一覧へ</a>
    <header class="p-head"><div>${isSample ? '<span class="pill pill-sky">無料サンプル</span>' : '<span class="pill pill-leaf">購入済み</span>'} <span class="muted small">${total}問${isSample ? `（全${set.total}問のうち）` : ''}・目安${set.minutes}分</span></div>
      <h1 class="gh1">${esc(set.title)}</h1><p class="small muted">${esc(set.note || '')}</p>
      ${!isSample && set.order ? `<p class="small shk-orderline">購入番号：<code class="shk-order">${esc(set.order)}</code> <button class="ib sm" type="button" id="shkCopy">コピー</button><br><span class="muted">別の端末やブラウザで開くときに使います。控えておいてください。</span></p>` : ''}</header>
    <div class="toolbar card shk-bar">
      <div class="timer"><span class="timer-ic">⏱</span><span id="shkTm"></span></div>
      <span class="small"><b id="shkCnt">${answered}</b> / ${total} 解答</span>
      <label class="switch"><input type="checkbox" id="shkJa" ${shk.showJa ? 'checked' : ''}><span>和訳</span></label>
      ${shk.done ? `<span class="wpm"><b>${score}</b> / ${total} 点</span>` : '<button class="btn btn-sm btn-sun" id="shkSubmit">採点する</button>'}
    </div>
    <div class="shk-sheet card">${sheet}</div>
    ${shk.done ? `<div class="card p-done"><b>${score} / ${total} 問正解（${Math.round(score / total * 100)}%）</b><p>${shkMsg(score / total)}</p><button class="btn btn-sm btn-sun" id="shkRetry">もう一度解く</button> ${isSample ? `<a class="btn btn-sm btn-sky" href="#shiken">全${set.total}問のセットを見る</a>` : ''}</div>` : ''}
    ${partHTML}
    ${shk.done ? '' : '<button class="btn btn-sun btn-wide" id="shkSubmit2">採点する</button>'}
  </article>`;
  const tick = () => {
    const el = $('#shkTm'); if (!el || shk.key !== arg) return false;
    const used = (shk.done ? shk.end : Date.now()) - shk.start, left = set.minutes * 60000 - used;
    el.textContent = shk.done ? '所要 ' + fmtTime(used) : (left >= 0 ? '残り ' + fmtTime(left) : '超過 ' + fmtTime(-left));
    el.parentNode.classList.toggle('over', !shk.done && left < 0);
    return true;
  };
  tick(); clearInterval(shk.iv); if (!shk.done) shk.iv = setInterval(() => { if (!tick()) clearInterval(shk.iv); }, 1000);
  $$('.shk-opts .opt').forEach(b => b.addEventListener('click', () => {
    if (shk.done) return;
    const n = +b.dataset.n; shk.ans[n] = +b.dataset.i;
    $$(`.opt[data-n="${n}"]`).forEach(x => x.classList.toggle('sel', x === b));
    $(`.sh-cell[data-jump="${n}"]`).classList.add('on');
    $('#shkCnt').textContent = Object.keys(shk.ans).length;
  }));
  const submit = () => {
    const left = total - Object.keys(shk.ans).length;
    if (left && !confirm(`まだ ${left} 問が未解答です。採点しますか？`)) return;
    shk.done = true; shk.end = Date.now(); clearInterval(shk.iv);
    let k = 0, sc = 0; set.parts.forEach(p => p.qs.forEach(q => { k++; const ok = shk.ans[k] === q.a; if (ok) sc++; recordAnswer('sk-' + arg + '-' + k, ok); }));
    if (!isSample) { const h = (Store.d.shiken = Store.d.shiken || {}); const r = h[id] || { best: 0, total }; r.best = Math.max(r.best, sc); r.last = sc; r.total = total; r.t = Date.now(); h[id] = r; Store.save(); }
    renderSet(arg); window.scrollTo(0, 0);
  };
  const s1 = $('#shkSubmit'), s2 = $('#shkSubmit2'); if (s1) s1.addEventListener('click', submit); if (s2) s2.addEventListener('click', submit);
  const rt = $('#shkRetry'); if (rt) rt.addEventListener('click', () => { shk = null; renderSet(arg); window.scrollTo(0, 0); });
  $('#shkJa').addEventListener('change', e => { shk.showJa = e.target.checked; keepScroll(() => renderSet(arg)); });
  const cp = $('#shkCopy'); if (cp) cp.addEventListener('click', () => {
    const done = () => toast('購入番号をコピーしました');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(set.order).then(done, () => toast('コピーできませんでした。番号を長押しして選んでください'));
    else toast('コピーできませんでした。番号を長押しして選んでください');
  });
}
function shkTable(t) {
  if (t.chart === 'bar') {
    const max = Math.max(...t.rows.map(r => parseFloat(r[1]) || 0));
    return `<figure class="shk-chart"><figcaption>${esc(t.cols[1])}</figcaption>${t.rows.map(r => `<div class="bar-row"><span class="bar-l" lang="en">${esc(r[0])}</span><span class="bar"><span style="width:${(parseFloat(r[1]) || 0) / max * 100}%"></span></span><span class="bar-v">${esc(r[1])}</span></div>`).join('')}</figure>`;
  }
  return `<div class="shk-tw"><table class="shk-table"><thead><tr>${t.cols.map(c => `<th lang="en">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td lang="en">${renderText(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function shkMsg(r) {
  if (r >= 0.9) return 'すばらしい仕上がりです。この得点を本番の時間内で出せれば、上位を狙えます。';
  if (r >= 0.7) return '合格圏まであと一歩です。間違えた問題の根拠（黄色の部分）を読み直すと、同じ型で落とさなくなります。';
  if (r >= 0.5) return '土台はできています。解説と和訳で「どこを読めば解けたか」を確かめ、1週間後にもう一度解きましょう。';
  return '最初は時間を気にせず、和訳を見ながら1問ずつ根拠を確かめるのがおすすめです。2回目で得点は大きく伸びます。';
}
// 採点後の音声（段落・文）
document.addEventListener('click', async ev => {
  const b = ev.target.closest('.shk [data-src]'); if (!b) return;
  const again = Player.btn === b; Player.stop(); if (again) return;
  Player.btn = b; b.classList.add('playing');
  let src = b.dataset.src;
  if (b.dataset.enc) {
    try { src = await shkAudioUrl(src, shk.set.key); } catch (e) { if (Player.btn === b) Player.stop(); toast('音声を読み込めませんでした'); return; }
    if (Player.btn !== b) return;   // 読み込み中に止めた・別の音声を押した
  }
  const a = new Audio(src); Player.audio = a;
  a.addEventListener('ended', () => { if (Player.audio === a) Player.stop(); });
  a.play().catch(() => { if (Player.audio === a) { Player.stop(); toast('音声を再生できませんでした'); } });
});

/* ---------------- 長文 ---------------- */
routes.reading = (id) => {
  if (id) return renderPassage(id);
  const ps = E.PASSAGES || [];
  const f = Store.d.set.readTp || 'all';
  view().innerHTML = `
  <section class="page-head"><h1>長文読解</h1><p>いまの社会とつながる題材を書き下ろしました。本文のどの単語もホバーで意味が出ます。まず時間を計って読み、設問を解いたあと、根拠の一文と全訳で確かめましょう。</p></section>
  <div class="filters" id="rf">
    <button class="chip-btn ${f === 'all' ? 'on' : ''}" data-tp="all">すべて <small>${ps.length}</small></button>
    ${Object.entries(TOPICS).filter(([k]) => ps.some(p => p.tp === k)).map(([k, v]) => `<button class="chip-btn ${f === k ? 'on' : ''}" data-tp="${k}">${v.ja} <small>${ps.filter(p => p.tp === k).length}</small></button>`).join('')}
  </div>
  <div class="plist">${ps.filter(p => f === 'all' || p.tp === f).map(p => {
    const r = Store.d.read[p.id]; const wc = wordCount(p);
    return `<a class="pcard card" href="#reading/${p.id}">
      <div class="pcard-top">${topicPill(p.tp)} ${lvPill(p.lv)}</div>
      <h2 lang="en">${esc(p.title)}</h2>
      <p class="pcard-ja">${esc(p.jt)}</p>
      <div class="pcard-meta"><span>${wc}語</span><span>設問${p.qs.length}</span>${r ? `<span class="done">✓ ${r.score}/${r.total}${r.wpm ? '・' + r.wpm + '語/分' : ''}</span>` : ''}</div>
    </a>`;
  }).join('')}</div>
  <p class="muted small note">※ 本文は学習用に書き下ろしたものです。制度や技術の一般的な仕組みを題材にしていますが、登場する企業・人物・数値の一部は架空です。投資判断の参考にはしないでください。</p>`;
  $$('#rf [data-tp]').forEach(b => b.addEventListener('click', () => { Store.d.set.readTp = b.dataset.tp; Store.save(); routes.reading(); }));
};
let rd = null;
function renderPassage(id) {
  const p = (E.PASSAGES || []).find(x => x.id === id);
  if (!p) { go('#reading'); return; }
  if (!rd || rd.id !== id) rd = { id, start: Date.now(), stop: 0, ans: [], showJa: false };
  const wc = wordCount(p);
  const marks = rd.ans.map((a, k) => a !== undefined && p.qs[k].ev ? { p: p.qs[k].ev[0], s: p.qs[k].ev[1], k } : null).filter(Boolean);
  const paraHTML = p.body.map((para, pi) => {
    const mk = marks.filter(m => m.p === pi).map(m => ({ s: m.s, cls: 'evi evi' + ((m.k % 4) + 1) }));
    return `<div class="para" data-ctx="${esc(para)}">
      <button class="ib sm para-say" data-say="${esc(para)}" title="この段落を合成音声で聞く">🔊</button>
      <p lang="en">${renderText(para, { marks: mk })}</p>
      ${rd.showJa ? `<p class="para-ja">${esc(p.ja[pi] || '')}</p>` : ''}
    </div>`;
  }).join('');
  const qsHTML = p.qs.map((q, k) => {
    const a = rd.ans[k];
    return `<div class="rq card ${a !== undefined ? (a === q.a ? 'rq-ok' : 'rq-ng') : ''}" id="rq${k}">
      <p class="rq-q"><span class="rq-n evi${(k % 4) + 1}">Q${k + 1}</span> ${renderText(q.q)}</p>
      <div class="opts">${q.o.map((o, i) => `<button class="opt ${a !== undefined ? (i === q.a ? 'ok' : i === a ? 'ng' : '') : ''}" data-q="${k}" data-i="${i}" ${a !== undefined ? 'disabled' : ''}><span class="opt-k">${i + 1}</span><span class="opt-t">${renderText(o)}</span></button>`).join('')}</div>
      ${a !== undefined ? `<div class="exp"><div class="fb ${a === q.a ? 'fb-ok' : 'fb-ng'}"><b>${a === q.a ? '◎ 正解' : '△ 正解は ' + (q.a + 1)}</b></div>${q.qj ? `<p class="exp-ja">設問訳：${esc(q.qj)}</p>` : ''}<p class="exp-body">${esc(q.ex)}</p>${q.ev ? '<p class="muted small">本文の<span class="evi evi' + ((k % 4) + 1) + '">色つきの部分</span>が根拠です。</p>' : ''}</div>` : ''}
    </div>`;
  }).join('');
  const done = rd.ans.filter(a => a !== undefined).length;
  const score = p.qs.filter((q, k) => rd.ans[k] === q.a).length;
  const elapsed = (rd.stop || Date.now()) - rd.start;
  const wpm = rd.stop ? calcWpm(wc, elapsed) : 0;
  view().innerHTML = `
  <article class="passage">
    <a class="back" href="#reading">← 長文の一覧へ</a>
    <header class="p-head">
      <div>${topicPill(p.tp)} ${lvPill(p.lv)} <span class="muted small">${wc}語</span></div>
      <h1 lang="en">${esc(p.title)}</h1>
      <p class="pcard-ja">${esc(p.jt)}</p>
    </header>
    <div class="toolbar card">
      <div class="timer"><span class="timer-ic">⏱</span><span id="tm">${fmtTime(elapsed)}</span>
        ${rd.stop ? (wpm ? `<span class="wpm"><b>${wpm}</b> 語/分</span>` : '<span class="muted small">計測時間が短すぎるため、読む速さは記録していません</span>') : '<button class="btn btn-sm btn-sky" id="stopRead">読み終えた</button>'}</div>
      <label class="switch"><input type="checkbox" id="jaT" ${rd.showJa ? 'checked' : ''}><span>全訳を表示</span></label>
    </div>
    ${rd.stop && wpm ? `<p class="wpm-note muted small">${wpmNote(wpm, p.lv)}</p>` : ''}
    <div class="p-grid">
      <div class="p-body">${paraHTML}</div>
      <aside class="p-qs">
        <h2 class="sec-title sm">設問 <small class="muted">${done}/${p.qs.length}</small></h2>
        ${qsHTML}
        ${done === p.qs.length ? `<div class="card p-done"><b>${score} / ${p.qs.length} 問正解</b><p>${score === p.qs.length ? '全問正解！論旨をしっかりつかめています。' : '根拠の色つき部分と全訳を見比べると、取りこぼしの理由がはっきりします。'}</p><a class="btn btn-sun btn-sm" href="#reading">ほかの長文へ</a></div>` : ''}
      </aside>
    </div>
  </article>`;
  clearInterval(rd.iv);
  if (!rd.stop) rd.iv = setInterval(() => { const t = $('#tm'); if (!t || location.hash !== '#reading/' + id) { clearInterval(rd.iv); return; } t.textContent = fmtTime(Date.now() - rd.start); }, 1000);
  const stopBtn = $('#stopRead'); if (stopBtn) stopBtn.addEventListener('click', () => { rd.stop = Date.now(); keepScroll(() => renderPassage(id)); });
  $('#jaT').addEventListener('change', e => { rd.showJa = e.target.checked; keepScroll(() => renderPassage(id)); });
  $$('.p-qs .opt').forEach(b => b.addEventListener('click', ev => {
    if (ev.target.closest('.w') && canHover) { /* ホバー中の単語クリックでも回答にする */ }
    const k = +b.dataset.q, i = +b.dataset.i;
    if (rd.ans[k] !== undefined) return;
    if (!rd.stop) rd.stop = Date.now(); // 最初の回答で読む時間の計測を止める
    rd.ans[k] = i;
    recordAnswer(p.id + '-' + k, i === p.qs[k].a);
    const doneNow = rd.ans.filter(a => a !== undefined).length;
    if (doneNow === p.qs.length) {
      const sc = p.qs.filter((q, kk) => rd.ans[kk] === q.a).length;
      Store.d.read[p.id] = { score: sc, total: p.qs.length, wpm: calcWpm(wc, rd.stop - rd.start), t: Date.now() };
      Store.save();
    }
    keepScroll(() => renderPassage(id));
  }));
}
// 本文を通読したとは考えにくい速さ（600語/分超）や短すぎる計測（20秒未満）は記録しない
function calcWpm(words, ms) { if (ms < 20000) return 0; const w = Math.round(words / (ms / 60000)); return w > 600 ? 0 : w; }
function keepScroll(fn) { const y = window.scrollY; fn(); window.scrollTo(0, y); }
function fmtTime(ms) { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function wpmNote(w, lv) {
  const target = lv === 'A' ? 130 : 110;
  const base = `当サイトの目安は ${LV[lv].short} で ${target}語/分 前後です（試験の公式基準ではありません）。`;
  if (w >= target * 1.6) return base + 'かなり速く読めています。設問の正答率も合わせて確認してください。';
  if (w >= target) return base + '目安を超えています。この速さを保ちながら精度を上げていきましょう。';
  if (w >= target * 0.7) return base + 'あと少しです。わからない単語で止まらず、段落の要点を先につかむ読み方を試してみてください。';
  return base + 'まずは正確に読めていれば十分です。同じ本文を翌日にもう一度読むと、速さが目に見えて上がります。';
}

/* ---------------- 紛らわしい語 ---------------- */
let drill = null;
routes.confuse = (arg) => {
  if (arg === 'drill') return renderDrill();
  view().innerHTML = `
  <section class="page-head"><h1>紛らわしい語</h1><p>一文字違い・似た音・似た意味で取り違えやすい組です。<mark class="demo-mark">色がついた文字</mark>が違う部分。語をタップすると意味と発音が出ます。</p>
    <a class="btn btn-grape" href="#confuse/drill">ドリルを始める（15問）→</a></section>
  <div class="cgrid">${CONF.map(g => {
    const d = diffGroup(g.g);
    return `<div class="cg card cg-link" data-href="${cfUrl(g)}">
      ${g.g.map((w, i) => `<div class="cg-row"><span class="w cg-w" data-k="${esc(w.toLowerCase())}">${d[i]}</span><button class="ib sm" data-play="${esc(w.toLowerCase())}" title="発音">🔊</button><span class="cg-m">${esc(g.m[i])}</span></div>`).join('')}
      <p class="cg-tip">${esc(g.tip)}</p>
      <a class="cg-more" href="${cfUrl(g)}">例文と見分けるコツを見る →</a>
    </div>`;
  }).join('')}</div>`;
  // パネルのどこを押しても、その組の解説ページへ（単語・発音ボタン・リンクはそれぞれの動きを優先）
  $('.cgrid').addEventListener('click', ev => {
    const c = ev.target.closest('.cg-link');
    if (!c || ev.target.closest('.w, button, a')) return;
    if (!pop.hidden && !canHover) { hidePop(); return; } // スマホ：開いている意味の表示を先に閉じる
    const sel = window.getSelection && String(window.getSelection());
    if (sel) return; // 文字を選んでいるときは移動しない
    location.href = c.dataset.href;
  });
};
// 紛らわしい語の解説ページ（/eigo/magirawashii/<語-語>/）
const cfUrl = g => '/eigo/magirawashii/' + g.g.join('-').toLowerCase() + '/';
function renderDrill() {
  if (!drill || drill.fin) {
    const items = [];
    CONF.forEach((g, gi) => (g.q || []).forEach((q, qi) => items.push({ gi, qi, s: q.s, a: q.a, ja: q.ja })));
    drill = { list: shuffle(items).slice(0, 15), i: 0, c: 0, fin: false };
  }
  const it = drill.list[drill.i];
  if (!it) { drill.fin = true; return routes.confuse(); }
  const g = CONF[it.gi];
  view().innerHTML = `
  <section class="qwrap">
    <div class="qtop"><div class="prog grape"><span style="width:${drill.i / drill.list.length * 100}%"></span></div>
      <div class="qmeta"><span class="qnum">${drill.i + 1} / ${drill.list.length}</span> <span class="pill pill-grape">紛らわしい語</span></div></div>
    <div class="qcard card">
      <p class="qtext">${renderText(it.s, { blank: '<span class="blank" id="blank">&emsp;&emsp;&emsp;</span>' })}</p>
      <div class="opts">${shuffle(g.g.map((w, i) => ({ w, i }))).map(({ w, i }, k) => `<button class="opt" data-i="${i}"><span class="opt-k">${k + 1}</span><span class="opt-t">${esc(w)}</span></button>`).join('')}</div>
      <div id="fb"></div>
    </div>
  </section>`;
  $$('.opt').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.i, ok = i === it.a;
    if ($('#fb').innerHTML) return;
    if (ok) drill.c++;
    recordAnswer('cf-' + it.gi + '-' + it.qi, ok);
    $$('.opt').forEach(x => { x.disabled = true; const k = +x.dataset.i; if (k === it.a) x.classList.add('ok'); else if (k === i) x.classList.add('ng'); });
    $('#blank').outerHTML = `<span class="blank filled ${ok ? 'ok' : 'ng'}">${esc(g.g[it.a])}</span>`;
    if (!ok) addWord(g.g[it.a].toLowerCase(), it.s.replace('___', g.g[it.a]));
    const d = diffGroup(g.g);
    const full = it.s.replace('___', g.g[it.a]);
    $('#fb').innerHTML = `<div class="fb ${ok ? 'fb-ok' : 'fb-ng'}"><b>${ok ? '◎ ' + pickOne(CHEER_OK) : '△ ' + pickOne(CHEER_NG)}</b></div>
      <div class="exp"><div class="exp-en">${renderText(full)} <button class="ib sm" data-say="${esc(full)}">🔊<small>文</small></button></div>
      ${it.ja ? `<p class="exp-ja">${esc(it.ja)}</p>` : ''}
      <div class="alert alert-grape"><b>見分けるコツ</b><div class="cmp">${g.g.map((w, k) => `<span class="cmp-w">${d[k]}</span><span class="cmp-m">${esc(g.m[k])}</span>`).join('')}</div><small>${esc(g.tip)}</small><a class="cg-more" href="${cfUrl(g)}" target="_blank" rel="noopener">この組の例文と解説を見る（別タブ）→</a></div></div>
      <button class="btn btn-grape btn-wide" id="next">${drill.i + 1 < drill.list.length ? '次へ →' : '結果を見る →'}</button>`;
    $('#next').addEventListener('click', () => {
      drill.i++;
      if (drill.i >= drill.list.length) {
        const c = drill.c, n = drill.list.length; drill.fin = true;
        view().innerHTML = `<section class="result card"><p class="eyebrow">Drill result</p><div class="ring grape" style="--p:${Math.round(c / n * 100)}"><span>${c}<small>/${n}</small></span></div>
          <p class="result-msg">${c === n ? '完璧です！取り違えやすい語を確実に見分けられています。' : '取り違えた語は単語帳に入れました。色つきの文字を意識して、もう一度見てみましょう。'}</p>
          <div class="cta center"><a class="btn btn-grape" href="#confuse/drill" id="again">もう一度</a><a class="btn btn-sky" href="#confuse">一覧へ</a></div></section>`;
        $('#again').addEventListener('click', ev => { ev.preventDefault(); drill = null; renderDrill(); });
      } else renderDrill();
    });
    $('#next').focus({ preventScroll: true });
  }));
}

/* ---------------- 単語帳 ---------------- */
let rv = null;
routes.words = (arg, tried) => {
  if (!tried && ugNeeded()) { const h0 = location.hash; loadUG().then(() => { if (location.hash === h0) routes.words(arg, true); }); return; }
  if (arg === 'review') return renderReview();
  const ws = Object.entries(Store.d.words).sort((a, b) => a[1].due - b[1].due);
  const due = dueWords().length;
  view().innerHTML = `
  <section class="page-head"><h1>単語帳</h1><p>☆を押した語と、間違えた問題の正解の語がここに入ります。思い出せた語ほど次の復習までの間隔が伸び（1→3→7→16→35日）、忘れた語はすぐに出し直します。</p>
    ${due ? `<a class="btn btn-sun" href="#words/review">今日の復習をはじめる（${due}語）→</a>` : ws.length ? '<p class="fb fb-ok"><b>今日の復習は完了しています。お疲れさまでした！</b></p>' : ''}
  </section>
  ${ws.length ? `<div class="wlist">${ws.map(([k, v]) => { const e = wordOf(k) || { w: k, ja: '' }; return `<div class="wrow card">
    <span class="w" data-k="${esc(k)}">${esc(e.w)}</span>
    <button class="ib sm" data-play="${esc(k)}">🔊</button>
    <span class="wrow-ja">${esc(e.ja)}${e.g && plainAlt(e) ? `<small class="wrow-alt">ふだんの意味：${esc(plainAlt(e).ja)}</small>` : ''}</span>
    <span class="wrow-box" title="復習段階">${'●'.repeat(v.box)}${'○'.repeat(5 - v.box)}</span>
    <span class="muted small">${v.due <= Date.now() ? '今日' : Math.ceil((v.due - Date.now()) / dayMs) + '日後'}</span>
    <button class="ib sm on" data-save="${esc(k)}" title="単語帳から外す">★</button></div>`; }).join('')}</div>`
    : '<div class="empty card"><p>まだ単語が入っていません。</p><p class="muted">問題文や長文の単語にカーソルを合わせ、☆を押すと入ります。</p></div>'}`;
};
function renderReview() {
  if (!rv || !rv.list.length || rv.done) rv = { list: shuffle(dueWords()), i: 0, flip: false, done: false, stats: [0, 0, 0] };
  const k = rv.list[rv.i];
  if (!k) { rv.done = true; return routes.words(); }
  const e = wordOf(k) || { w: k, ja: '', ipa: '' };
  const v = Store.d.words[k] || {};
  view().innerHTML = `
  <section class="qwrap">
    <div class="qtop"><div class="prog"><span style="width:${rv.i / rv.list.length * 100}%"></span></div><div class="qmeta"><span class="qnum">${rv.i + 1} / ${rv.list.length}</span></div></div>
    <div class="flash card ${rv.flip ? 'flip' : ''}">
      <div class="flash-w">${esc(e.w)} <button class="ib" data-play="${esc(k)}">🔊</button></div>
      ${v.ctx ? `<p class="flash-ctx">${e.g ? ugText(v.ctx) : renderText(v.ctx)}</p>` : ''}
      ${rv.flip ? `<div class="flash-back"><div data-ipa="${esc(k)}">${e.ipa ? '<span class="ipa">/' + esc(e.ipa) + '/</span>' : ''}</div><p class="flash-ja">${esc(e.ja)}</p>${e.g && e.note ? `<p class="muted small">${esc(e.note)}</p>` : ''}${e.g && plainAlt(e) ? `<p class="muted small">ふだんの意味：${esc(plainAlt(e).ja)}</p>` : ''}${TRAPS[k] ? `<div class="alert alert-coral"><b>カタカナ発音の罠</b>${esc(TRAPS[k])}</div>` : ''}</div>
        <div class="grade"><button class="btn btn-coral" data-g="0">忘れた</button><button class="btn btn-sun" data-g="1">あやしい</button><button class="btn btn-leaf" data-g="2">覚えた</button></div>`
      : '<p class="muted">意味を思い浮かべてから、めくってください。</p><button class="btn btn-sky btn-wide" id="flip">めくる</button>'}
    </div>
  </section>`;
  const f = $('#flip'); if (f) f.addEventListener('click', () => { rv.flip = true; renderReview(); });
  $$('[data-g]').forEach(b => b.addEventListener('click', () => {
    const g = +b.dataset.g, w = Store.d.words[k];
    if (w) {
      if (g === 0) w.box = 0; else if (g === 2) w.box = Math.min(5, w.box + 1);
      w.due = Date.now() + (g === 0 ? 10 * 60000 : BOX_DAYS[Math.max(1, w.box)] * dayMs * (g === 1 ? 0.5 : 1));
      Store.save();
    }
    rv.i++; rv.flip = false; renderReview();
  }));
}

/* ---------------- 単語検索 ----------------
   収録語なら、意味・発音・例文と「このサイトのどこで出会えるか」を出す（覚えきれていない語＝勉強不足に気づくため）。
   収録外の語なら、外部の辞書を案内する（このサイトの外に広がる英語の世界に触れていると気づくため）。
   調べた語は URL に載せない（アクセス解析などへ送られないように）。ページの中の変数と、ブラウザの履歴の状態（history.state）にだけ持つ。 */
const SRCH_ICON = '<svg class="srch-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4 21 21"/></svg>';
const SRCH_MAX = 30;   // 履歴に残す件数
const SRCH_JA_MAX = 60;   // 日本語で調べたときに並べる件数
const isJa = s => /[぀-ヿ㐀-鿿豈-﫿]/.test(s);
// 全角の英字・空白は半角に。前後の引用符・句読点は外す
const normQ = s => String(s || '').normalize('NFKC').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim()
  .replace(/^["'“”「『(\[]+|["'“”」』)\].,!?;:。、]+$/g, '').trim();
const SRCH_MSG = {
  new: '収録語＝このサイトで覚えられた語です。分からなかったなら、それは<b>勉強不足のサイン</b>。まだ単語4択で出会っていない語なので、ここで出会えたのを一歩目にしましょう。',
  doing: '収録語＝このサイトで覚えられた語です。単語4択で学習中ですが、分からなかったなら、まだ定着していない<b>勉強不足のサイン</b>。あと一押しです。',
  known: '収録語＝このサイトで覚えられた語です。単語4択で「覚えた」になっていますが、分からなかったなら<b>記憶が薄れかけています</b>。いまが復習のしどきです。',
  base: '土台になる語として辞書に収録している基本語です（単語4択・単語一覧の対象外）。分からなかったなら、<b>基礎を見直すチャンス</b>です。',
  ug: '特設ページ「US-GAAPの英語」の教材に出てくる語です（単語4択・単語一覧の対象外）。'
};
const SRCH_HUMBLE = '<div class="humble"><p class="humble-t" lang="en">Stay humble.</p><p>英語のものさしで測れるのは、英検1級レベルまでの、英語のほんの一部です。いま調べたのは、その外に広がる<b>本当の英語の世界</b>の語。知らない語に出会えるのは、世界が広い証拠です。</p></div>';

let VPOS = null;   // 見出し語 -> {lv, i}：単語4択の枠（総合・1級・熟語）と、その中の並び（0から）
function vPos(k) {
  if (!VPOS) { VPOS = Object.create(null); VLV.forEach(v => vLists()[v.id].forEach((w, i) => { VPOS[w] = { lv: v.id, i }; })); }
  return VPOS[k] || null;
}
// 聞き流しリスニングの番組に入っている語（検索ページを開いたときに読み込む）
let LIDX = null, lidxLoading = null;
function loadListenIdx() {
  if (!lidxLoading) lidxLoading = new Promise(res => {
    const s = document.createElement('script'); s.src = 'data/listen-idx.js?v=2'; s.onload = res; s.onerror = res; document.head.appendChild(s);
  }).then(() => {   // 読み込みに失敗しても、番組の案内なしで動かす
    LIDX = Object.create(null);
    (window.EIGO.LISTEN_IDX || []).forEach(f => {
      let part = 0, end = f.parts[0];
      f.k.split('|').forEach((k, i) => {
        while (i >= end && part < f.parts.length - 1) end += f.parts[++part];
        if (f.lv === 'U') k = k[0] === '=' ? k.slice(1) : 'g:' + k;   // US-GAAPの番組：「=」は、ふだんの単語と共通の語
        (LIDX[k] || (LIDX[k] = [])).push({ f, n: i + 1, part: part + 1 });
      });
    });
  });
  return lidxLoading;
}
// 長文の本文と穴埋め問題（正解を入れた文）に出てくる語。ホバー辞書と同じ見つけ方（活用形・熟語も）
let OCC = null;
function occIndex() {
  if (OCC) return OCC;
  OCC = Object.create(null);
  const o = k => OCC[k] || (OCC[k] = { ps: [], cz: 0 });
  const scan = (text, add) => {
    const toks = []; let m, last = 0;
    TOKEN_RE.lastIndex = 0;
    while ((m = TOKEN_RE.exec(text))) { toks.push({ gap: text.slice(last, m.index), w: m[0] }); last = m.index + m[0].length; }
    const seen = new Set();
    toks.forEach((t, i) => {
      if (t.w === '___') return;
      const idm = matchIdiom(toks, i); if (idm) seen.add(idm.key);
      const hit = lookup(t.w); if (hit) seen.add(hit.key);
    });
    seen.forEach(add);
  };
  // 段落の境目を「.」でつなぎ、段落をまたいで熟語と見なさないようにする
  (E.PASSAGES || []).forEach(p => scan(p.body.join(' . '), k => o(k).ps.push(p.id)));
  (E.CLOZE || []).forEach(q => {
    const t = q.q.replace('___', q.o[q.a]);
    scan(t, k => { o(k).cz++; });
    if (q.tp === 'usgaap' && UG) new Set(UG.units(t).map(u => 'g:' + UG.info(u.k).w)).forEach(k => { o(k).cz++; });
  });
  return OCC;
}
// 調べる対象の見出し（小文字）：いつもの辞書（熟語も）と、US-GAAPの語。コード順に並べて、前方一致・つづりの近い語の検索に使う
let SKEYS = null, SKUG = null;
function srchKeys() {
  if (!SKEYS || SKUG !== UG) { SKUG = UG; SKEYS = [...new Set(Object.keys(DICT).filter(k => k === k.toLowerCase()).concat(UG ? Object.keys(UGI) : []))].sort(); }   // US-GAAPの語を読み込んだら、入れて作り直す
  return SKEYS;
}
const srchKey = k => DICT[k] ? k : UG && UGI[k] ? 'g:' + UGI[k] : k;   // 小文字の見出し -> 引くときの見出し
function srchPrefix(q, n) {
  const keys = srchKeys(); let lo = 0, hi = keys.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (keys[mid] < q) lo = mid + 1; else hi = mid; }
  const out = [];
  for (let i = lo; i < keys.length && keys[i].startsWith(q) && out.length < 300; i++) out.push(keys[i]);
  return out.sort((a, b) => (a === q ? -1 : b === q ? 1 : 0) || a.length - b.length || (a < b ? -1 : 1)).slice(0, n);
}
// 編集距離（max を超えたら打ち切り）。隣り合う2文字の入れ替えも1と数える
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2 = null, prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (prev2 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v); if (v < low) low = v;
    }
    if (low > max) return max + 1;
    prev2 = prev; prev = cur;
  }
  return prev[b.length];
}
function srchNear(w) {
  if (w.length < 3) return [];
  const max = w.length >= 7 ? 2 : 1;
  return srchKeys().map(k => [k, k === w ? 9 : lev(w, k, max)]).filter(x => x[1] <= max)
    .sort((a, b) => a[1] - b[1] || a[0].length - b[0].length || (a[0] < b[0] ? -1 : 1)).slice(0, 6).map(x => x[0]);
}
// 英語で調べたとき：見出し語そのもの（いつもの辞書 → US-GAAPの語） → 変化形（took → take）→ 熟語の変化形（took off → take off）→ US-GAAPの語の変化形
function srchFind(q) {
  if (DICT[q]) return { key: q, how: 'exact' };   // 大文字の見出し（US など）もそのまま
  const w = q.toLowerCase(), g = UG && q !== w && UG.WD[q] ? ugOf(q) : null;
  if (g && g.w === q) return { key: g.g, how: 'exact' };   // AR・BEAT のような、大文字の略語
  if (DICT[w]) return { key: w, how: 'exact' };
  if (UG && UGI[w]) return { key: 'g:' + UGI[w], how: 'exact' };
  const toks = w.match(TOKEN_RE) || [];
  if (toks.length === 1 && toks[0] === w) { const hit = lookup(q); if (hit) return { key: hit.key, how: 'form' }; }
  if (toks.length > 1 && toks.join(' ') === w) {
    const m = matchIdiom(toks.map(x => ({ gap: ' ', w: x })), 0);
    if (m && m.len === toks.length) return { key: m.key, how: 'form' };
  }
  const u = UG ? UG.units(q) : [];
  return u.length === 1 && u[0].s === 0 && u[0].e === q.length ? { key: 'g:' + UG.info(u[0].k).w, how: 'form' } : null;
}
// 日本語で調べたとき：意味に含む語。意味の区切りと一致する語 → 区切りの頭が一致する語 → それ以外、の順。同じなら単語4択の区分順
function srchJa(q) {
  const res = [];
  const add = (k, w, ja) => {
    const sg = ja.split(/[・；、，,／（）()]/).map(s => s.replace(/^[～〜]/, '').trim());
    const sc = sg.some(s => s === q || s === q + 'する' || s === q + 'な' || s === q + 'の' || s === q + 'に') ? 0 : sg.some(s => s.startsWith(q)) ? 1 : 2;
    const lv = 'CBUAP'.indexOf(vOrg(k) || '-');
    res.push({ k, sc, lv: lv < 0 ? 5 : lv, n: ja.length, w });
  };
  for (const k in DICT) if (DICT[k].ja.includes(q)) add(k, k, DICT[k].ja);
  // US-GAAPの語：いつもの辞書に同じ見出しがあって、そこでもう出ているものは、会計での意味を別に出題している語だけ加える
  if (UG) Object.values(UGI).forEach(w => { const e = ugOf(w), d = DICT[lowWord(w)]; if (e.ja.includes(q) && (!d || !d.ja.includes(q) || (e.card && plainAlt(e)))) add(e.g, w, e.ja); });
  return res.sort((a, b) => a.sc - b.sc || a.lv - b.lv || a.n - b.n || (a.w < b.w ? -1 : 1)).map(x => x.k);
}
function srchLvPill(k) {
  const v = VORG[vOrg(k)] || (isG(k) ? VORG.U : null);
  return v ? `<span class="pill ${v.pill}">${esc(v.short)}</span>` : '<span class="pill pill-base">基本語</span>';
}
function srchChip(k0) {
  const k = srchKey(k0), c = vCard(k);
  return `<button class="srch-chip" type="button" data-sq="${esc(c.w)}"><span lang="en">${esc(c.w)}</span><small>${esc(c.m)}</small></button>`;
}
function srchStatus(k) {
  const s = Store.d.vq[k], w = Store.d.words[bookKey(k)];
  const a = !s ? 'まだ出題されていません'
    : s.s >= 2 ? `覚えた（2回続けて正解）・これまで ${s.n}回中 ${s.c}回正解`
    : s.last === 0 ? `前回まちがえた・これまで ${s.n}回中 ${s.c}回正解`
    : `学習中・これまで ${s.n}回中 ${s.c}回正解`;
  const b = w ? `入っています（次の復習：${w.due <= Date.now() ? '今日' : Math.ceil((w.due - Date.now()) / dayMs) + '日後'}）` : 'まだ入っていません（☆で入れられます）';
  return { a, b, st: !s ? 'new' : s.s >= 2 ? 'known' : 'doing' };
}
// このサイトで出会える場所
const UGCH = { b: ['bs', '貸借対照表'], p: ['pl', '損益計算書'], c: ['cf', 'キャッシュ・フロー計算書'], e: ['oci', '資本・OCI・為替'], g: ['gaap', '日本基準とのちがい'], t: ['tax', '税務の英語'], r: ['close', '決算と、仕事の英語'], o: ['osat', '半導体の後工程'] };
function srchWhere(k) {
  const items = [], p = vPos(k), org = vOrg(k), n1 = vSet().n;
  const li = (ic, title, body) => items.push(`<li><span class="sw-ic" aria-hidden="true">${ic}</span><div><b>${title}</b>${body}</div></li>`);
  if (isG(k)) {
    const e = ugOf(k), c = UGCH[e.c];
    li('📊', '特設ページ「US-GAAPの英語」', (c ? `<a href="/eigo/usgaap/#${c[0]}">「${esc(c[1])}」の章へ →</a><a href="/eigo/usgaap/#words">用語集へ →</a>` : '<a href="/eigo/usgaap/">特設ページへ →</a>'));
  }
  if (p) {
    const o = VORG[org], OL = vLists()[org], v = vFrame(p.lv), L = vLists()[p.lv], st = Math.floor(p.i / VSTAGE), ch = vHead(k)[0].toUpperCase();
    const an = /[A-Z]/.test(ch) ? ch : '0-9';
    li('📄', `単語一覧（${esc(o.name)}）`, `<span>${(OL.indexOf(k) + 1).toLocaleString()}語目／${OL.length.toLocaleString()}語（アルファベット順）</span><a href="/eigo/tango/${o.page}/#w-${an}">一覧の「${an}」の見出しへ →</a>`);
    li('⚡', `単語4択（${esc(v.short)}）`, `<span>ステージ${st + 1}（${st * VSTAGE + 1}〜${Math.min((st + 1) * VSTAGE, L.length)}語目）</span><button class="btn btn-sun btn-sm" type="button" data-vstart="${esc(k)}">この語を含む${n1}問を解く →</button>`);
  }
  const ls = LIDX && LIDX[k];
  if (ls) li('🎧', '聞き流しリスニング', ls.map(x => x.f.progs.map(([id, name]) => `<a href="/eigo/listen/#${id}-${x.part}/${x.n}">${esc(name)} パート${x.part}・${x.n}${esc(x.f.unit)}から聞く →</a>`).join('')).join(''));
  const o = occIndex()[k];
  if (o && o.ps.length) {
    const ps = o.ps.map(id => (E.PASSAGES || []).find(x => x.id === id)).filter(Boolean);
    li('📰', `長文読解（${ps.length}本の本文に登場）`, ps.slice(0, 5).map(x => `<a href="#reading/${esc(x.id)}"><span lang="en">${esc(x.title)}</span>${x.jt ? `<small>${esc(x.jt)}</small>` : ''} →</a>`).join('') + (ps.length > 5 ? `<span>ほか${ps.length - 5}本</span>` : ''));
  }
  if (o && o.cz) li('✏️', `穴埋め問題（${o.cz}問の問題文・正解に登場）`, '<a href="#cloze">穴埋め問題へ →</a>');
  if (TRAPS[k]) li('⚠️', 'カタカナ発音の罠', '<a href="/eigo/tango/katakana/">カタカナ読みで覚えやすい語の一覧へ →</a>');
  return items;
}
function srchExtHTML(q, ja) {
  const plus = encodeURIComponent(q).replace(/%20/g, '+');
  const links = [['Weblio英和・和英辞典', 'https://ejje.weblio.jp/content/' + plus], ['英辞郎 on the WEB', 'https://eow.alc.co.jp/search?q=' + plus]];
  if (!ja) links.push(['Cambridge 英和', 'https://dictionary.cambridge.org/dictionary/english-japanese/' + encodeURIComponent(q.toLowerCase().replace(/ /g, '-'))]);
  return `<div class="srch-ext"><p class="srch-ext-l">外部の辞書で調べる<small>（別のサイトが新しいタブで開きます）</small></p>
    <div class="srch-ext-a">${links.map(([t, h]) => `<a class="btn btn-line btn-sm" href="${esc(h)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('')}</div></div>`;
}
// ふつうの語の結果に足す、US-GAAPでの意味（balance なら「残高」）。会計での意味を別に出題している語は、その状況も出す
function srchUgHTML(e) {
  const p = vPos(e.g), st = p ? Math.floor(p.i / VSTAGE) + 1 : 0, c = UGCH[e.c];
  return `<section class="srch-ug"><h3 class="srch-h3"><span class="pill pill-teal">US-GAAP</span> 会計・財務の英語では</h3>
    <p class="srch-ja"><span class="pos">${esc(e.pos)}</span>${esc(e.ja)}</p>${e.note ? `<p class="vq-note"><b>メモ</b><span>${esc(e.note)}</span></p>` : ''}${exHTML(e.g, 'US-GAAPの例文')}
    <p class="srch-ug-a">${p ? `<span>単語4択（総合・ステージ${st}）：${esc(srchStatus(e.g).a)}</span><button class="btn btn-sun btn-sm" type="button" data-vstart="${esc(e.g)}">この意味を含む${vSet().n}問を解く →</button>` : ''}<a href="/eigo/usgaap/${c ? '#' + c[0] : ''}">特設ページ${c ? `「${esc(c[1])}」の章` : '「US-GAAPの英語」'}へ →</a></p></section>`;
}
function srchHitHTML(q, hit) {
  const k = hit.key, g = isG(k), e = vCard(k), p = vPos(k), x = exOf(k);
  const ug = !g && UG && UGI[lowWord(k)] && k === k.toLowerCase() ? ugOf(UGI[lowWord(k)]) : null;   // 同じつづりの、US-GAAPでの語
  const two = ug && (ug.card || ug.c || plainAlt(ug)) && !/[A-Z]{2}/.test(ug.w) ? ug : null;
  const alt = g ? plainAlt(e) : null, stt = p ? srchStatus(k) : null, on = inBook(k), where = srchWhere(k);
  const msg = p ? SRCH_MSG[stt.st] : g ? SRCH_MSG.ug : two && two.card ? '土台になる語として、辞書に収録しています。会計・財務では別の使い方をするので、<b>US-GAAPでの意味を、単語4択（総合）で出題しています</b>。' : SRCH_MSG.base;
  return `<article class="srch-card card" data-ctx="${x ? esc(x.plain) : ''}">
    <p class="sv sv-in"><span class="sv-ic" aria-hidden="true">✔</span><b>${p || g || (two && two.card) ? '英語のものさしに収録されている語です' : '英語のものさしの辞書に収録されている基本語です'}</b></p>
    <p class="srch-msg">${msg}</p>
    ${hit.how === 'form' ? `<p class="srch-form">「<span lang="en">${esc(q)}</span>」そのものは見出し語になく、変化形とみなして「<span lang="en">${esc(e.w)}</span>」を表示しています。</p>` : ''}
    <div class="srch-head"><h2 class="srch-w" lang="en">${esc(e.w)}</h2>${srchLvPill(k)}
      <div class="srch-btns">${vPlayBtns(k)}<button class="ib ${on ? 'on' : ''}" data-save="${esc(k)}" title="単語帳に入れる">${on ? '★' : '☆'}</button></div></div>
    ${e.ipa ? `<p class="srch-ipa"><span class="ipa">/${esc(e.ipa)}/</span></p>` : ''}
    <p class="srch-ja"><span class="pos">${esc(e.pos || (DICT[k] || {}).p || '')}</span>${esc(e.ja)}</p>
    ${g ? vNoteHTML(k) : entryAlerts(k, true)}
    ${exHTML(k)}
    ${two ? srchUgHTML(two) : ''}
    ${p ? `<h3 class="srch-h3">学習の状況</h3><dl class="srch-st"><dt>単語4択</dt><dd>${esc(stt.a)}</dd><dt>単語帳</dt><dd id="srchWst">${esc(stt.b)}</dd></dl>` : ''}
    ${where.length ? `<h3 class="srch-h3">このサイトで出会える場所</h3><ul class="srch-where">${where.join('')}</ul>` : ''}
    ${srchExtHTML(e.w, false)}
  </article>`;
}
function srchMissHTML(q) {
  const w = q.toLowerCase(), near = srchNear(w), pre = srchPrefix(w, 8).filter(k => !near.includes(k));
  return `<article class="srch-card card">
    <p class="sv sv-out"><span class="sv-ic" aria-hidden="true">🌏</span><b>英語のものさしの外の語です</b></p>
    <p class="srch-msg">「<span lang="en">${esc(q)}</span>」は、このサイトの辞書（US-GAAPの用語も含めて${srchKeys().length.toLocaleString()}語・熟語）に載っていません。</p>
    ${near.length ? `<div class="srch-near"><p class="srch-near-l">つづりが違うだけかもしれません。もしかして：</p>${near.map(srchChip).join('')}</div>` : ''}
    ${pre.length ? `<div class="srch-near"><p class="srch-near-l">「<span lang="en">${esc(q)}</span>」で始まる語：</p>${pre.map(srchChip).join('')}</div>` : ''}
    ${SRCH_HUMBLE}
    ${srchExtHTML(q, false)}
  </article>`;
}
function srchJaHTML(q) {
  const r = srchJa(q);
  if (!r.length) return `<article class="srch-card card">
    <p class="sv sv-out"><span class="sv-ic" aria-hidden="true">🌏</span><b>英語のものさしの外の意味です</b></p>
    <p class="srch-msg">意味に「${esc(q)}」を含む語は、このサイトの辞書に載っていません。</p>
    ${SRCH_HUMBLE}${srchExtHTML(q, true)}</article>`;
  const hl = s => esc(s).split(esc(q)).join(`<mark>${esc(q)}</mark>`);
  return `<article class="srch-card card">
    <p class="sv sv-in"><span class="sv-ic" aria-hidden="true">✔</span><b>意味に「${esc(q)}」を含む語：${r.length.toLocaleString()}件</b></p>
    <p class="srch-msg">語を押すと、発音・例文と、このサイトで出会える場所が出ます。</p>
    <ul class="srch-jl">${r.slice(0, SRCH_JA_MAX).map(k => { const e = vCard(k); return `<li><button type="button" data-sq="${esc(e.w)}"><span class="srch-jw" lang="en">${esc(e.w)}</span>${srchLvPill(k)}<span class="srch-jm"><span class="pos">${esc(e.pos)}</span>${hl(e.ja)}</span></button></li>`; }).join('')}</ul>
    ${r.length > SRCH_JA_MAX ? `<p class="muted small">ほか${(r.length - SRCH_JA_MAX).toLocaleString()}件。ことばを足すと絞り込めます。</p>` : ''}
    ${srchExtHTML(q, true)}</article>`;
}
function srchRecord(q, f) {
  const h = Store.d.srch.filter(x => x.q.toLowerCase() !== q.toLowerCase());
  h.unshift({ q, f: f ? 1 : 0, t: Date.now() });
  Store.d.srch = h.slice(0, SRCH_MAX); Store.save();
}
function srchHistHTML() {
  const h = Store.d.srch; if (!h.length) return '';
  const nIn = h.filter(x => x.f).length;
  return `<section class="srch-hist"><h2 class="sec-title sm">調べた語の履歴 <small class="muted">収録 ${nIn}・収録外 ${h.length - nIn}</small></h2>
    <div class="srch-hl">${h.map(x => `<button class="srch-hc ${x.f ? 'in' : 'out'}" type="button" data-sq="${esc(x.q)}" title="${x.f ? '収録語' : '収録外'}"><span lang="${isJa(x.q) ? 'ja' : 'en'}">${esc(x.q)}</span></button>`).join('')}</div>
    <p class="muted small">緑は収録語、灰色は収録外の語です（新しい順に最大${SRCH_MAX}件）。履歴はこのブラウザの中だけに保存されます。 <button class="linkish" type="button" id="srchClear">履歴を消す</button></p></section>`;
}
function srchFormHTML(q, id) {
  return `<form class="srch-f" id="${id}" role="search" autocomplete="off">
    <div class="srch-box"><input type="search" name="q" value="${esc(q)}" placeholder="英単語・熟語、または日本語の意味" aria-label="調べたい英単語・熟語、または日本語の意味" enterkeyhint="search" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="80">
      <button class="btn btn-sun" type="submit">検索</button></div>
    <div class="srch-sug" hidden></div>
  </form>`;
}
function srchBind(id) {
  const f = $('#' + id); if (!f) return;
  const inp = f.querySelector('input'), sug = f.querySelector('.srch-sug');
  f.addEventListener('submit', ev => {
    ev.preventDefault();
    const q = normQ(inp.value);
    if (!q) { inp.focus(); return; }
    inp.blur();
    srchGo(q);
  });
  // 入力中の候補（前方一致）。日本語の変換中は出さない
  const upd = () => {
    const q = normQ(inp.value).toLowerCase(), list = q && !isJa(q) ? srchPrefix(q, 8) : [];
    sug.hidden = !list.length;
    sug.innerHTML = list.length ? '<span class="srch-sug-l">候補</span>' + list.map(srchChip).join('') : '';
  };
  inp.addEventListener('input', ev => { if (!ev.isComposing) upd(); });
  inp.addEventListener('compositionend', upd);
}
let srchPending = '', srchSeq = 0;
function srchGo(q) { srchPending = normQ(q); go('#search'); }
// 候補・履歴・意味の一覧の語を押したら、その語を調べる
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-sq]');
  if (b) { ev.preventDefault(); srchGo(b.dataset.sq); }
});
routes.search = () => {
  const st = history.state && typeof history.state.sq === 'string' ? history.state.sq : '';
  const q = srchPending || normQ(st);
  srchPending = '';
  const h0 = location.hash, n0 = ++srchSeq;
  view().innerHTML = `
  <section class="page-head"><h1>単語検索</h1>
    <p>分からない語を調べると、<b>英語のものさしに載っている語かどうか</b>が分かります。載っている語なら、意味・発音・例文と、このサイトのどこで出会えるかを表示します。載っていない語なら、外部の辞書を案内します。</p></section>
  <div class="card srch-wrap">${srchFormHTML(q, 'srchf')}</div>
  <div class="srch-res" id="srchRes">${q ? '<p class="muted">調べています…</p>' : `<p class="srch-hint muted">英単語・熟語（変化形でも：<button class="linkish" type="button" data-sq="took off">took off</button>）、または日本語の意味（<button class="linkish" type="button" data-sq="緩和">緩和</button>）で調べられます。例：<button class="linkish" type="button" data-sq="mitigate">mitigate</button>・<button class="linkish" type="button" data-sq="serendipity">serendipity</button></p>`}</div>
  <div id="srchHist"></div>`;
  srchBind('srchf');
  const done = () => {
    $('#srchHist').innerHTML = srchHistHTML();
    const c = $('#srchClear');
    if (c) c.addEventListener('click', () => {
      if (!confirm('検索の履歴をすべて消します。よろしいですか？')) return;
      Store.d.srch = []; Store.save(); $('#srchHist').innerHTML = ''; toast('検索の履歴を消しました');
    });
  };
  if (!q) { $('#srchf input').focus(); done(); return; }
  Promise.all([loadEx(), loadListenIdx(), loadUG()]).then(() => {
    if (location.hash !== h0 || n0 !== srchSeq || !$('#srchRes')) return;   // 待つあいだに別のページ・別の語へ移っていたら何もしない
    // この履歴の項目に語を覚えておく（戻る・進むで戻ってきたときに同じ結果を出すため。URL は変えない）
    try { history.replaceState({ sq: q }, ''); } catch (e) { /* 使えない環境では覚えない */ }
    let html, f;
    if (isJa(q)) { html = srchJaHTML(q); f = /sv-in/.test(html); }
    else { const hit = srchFind(q); html = hit ? srchHitHTML(q, hit) : srchMissHTML(q); f = !!hit; }
    $('#srchRes').innerHTML = html;
    srchRecord(q, f);
    done();
    $$('#srchRes [data-vstart]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.vstart, p = vPos(k); if (!p) return;
      const st = Math.floor(p.i / VSTAGE), n = vSet().n;
      vStart(p.lv, 'stage', st, shuffle([k].concat(vPick(vSource(p.lv, 'stage', st).filter(x => x !== k), n - 1))));
    }));
    // ☆を押したら「単語帳」の行も書き換える（☆の切り替えは共通の処理が先に行う）
    $('#srchRes').addEventListener('click', ev => {
      const s = ev.target.closest('[data-save]'); if (!s) return;
      setTimeout(() => { const el = $('#srchWst'); if (el) el.textContent = srchStatus(s.dataset.save).b; }, 0);
    });
  });
};

/* ---------------- 学習記録 ---------------- */
routes.stats = () => {
  const cz = E.CLOZE || [];
  const agg = (items) => { let n = 0, c = 0; items.forEach(id => { const r = Store.d.q[id]; if (r) { n += r.n; c += r.c; } }); return { n, c, p: n ? Math.round(c / n * 100) : null }; };
  const byCat = Object.keys(CATS).map(k => ({ l: CATS[k], ...agg(cz.filter(q => q.cat === k).map(q => q.id)) }));
  byCat.push({ l: '文法解説の演習', ...agg(GQ.map(q => q.id)) });
  const byLv = ['B', 'A'].map(lv => ({ l: LV[lv].short + ' ' + LV[lv].ja, ...agg(cz.filter(q => q.lv === lv).map(q => q.id).concat((E.PASSAGES || []).filter(p => p.lv === lv).flatMap(p => p.qs.map((_, k) => p.id + '-' + k)))) }));
  const byTp = Object.keys(TOPICS).map(tp => ({ l: TOPICS[tp].ja, ...agg(cz.filter(q => q.tp === tp).map(q => q.id).concat((E.PASSAGES || []).filter(p => p.tp === tp).flatMap(p => p.qs.map((_, k) => p.id + '-' + k)))) }));
  const bars = rows => rows.map(r => `<div class="bar-row"><span class="bar-l">${esc(r.l)}</span><span class="bar"><span style="width:${r.p || 0}%"></span></span><span class="bar-v">${r.p === null ? '—' : r.p + '%'}<small>${r.n ? ' (' + r.c + '/' + r.n + ')' : ''}</small></span></div>`).join('');
  const days = []; const d = new Date(); d.setDate(d.getDate() - 27);
  for (let i = 0; i < 28; i++) { const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); days.push({ k, n: Store.d.days[k] || 0, m: d.getMonth() + 1, dd: d.getDate() }); d.setDate(d.getDate() + 1); }
  const reads = Object.entries(Store.d.read);
  view().innerHTML = `
  <section class="page-head"><h1>学習記録</h1><p>記録はこのブラウザの中だけに保存されています。別の端末とは共有されません。</p></section>
  <div class="card st-card"><h2 class="sec-title sm">直近4週間 <small class="muted">${streak()}日連続</small></h2>
    <div class="heat">${days.map(x => `<span class="hc h${x.n === 0 ? 0 : x.n < 5 ? 1 : x.n < 15 ? 2 : 3}" title="${x.m}/${x.dd}：${x.n}問"></span>`).join('')}</div></div>
  <div class="card st-card"><h2 class="sec-title sm">単語4択 <small class="muted">2回続けて正解した語を「覚えた」と数えます</small></h2>${VLV.flatMap(v => [v].concat(v.id === 'M' ? VMIX.map(o => VORG[o]) : [])).map(v => { const c = vCount(vLists()[v.id]); return `<div class="bar-row ${VMIX.includes(v.id) ? 'bar-in' : ''}"><span class="bar-l">${esc(v.short)}（${c.all.toLocaleString()}語）</span><span class="bar"><span style="width:${c.p}%"></span></span><span class="bar-v">${c.p}%<small> (${c.known}/${c.all})</small></span></div>`; }).join('')}</div>
  <div class="card st-card"><h2 class="sec-title sm">分野別の正答率</h2>${bars(byCat)}</div>
  <div class="card st-card"><h2 class="sec-title sm">レベル別</h2>${bars(byLv)}<p class="muted small">※ US-GAAP・英文会計の穴埋めは、標準をLv.B、難しめをLv.Aに数えています。</p></div>
  <div class="card st-card"><h2 class="sec-title sm">題材別</h2>${bars(byTp)}</div>
  <div class="card st-card"><h2 class="sec-title sm">長文の記録</h2>${reads.length ? `<table class="rtable"><tbody>${reads.map(([id, r]) => { const p = (E.PASSAGES || []).find(x => x.id === id); return p ? `<tr><td><a href="#reading/${id}">${esc(p.title)}</a></td><td>${r.score}/${r.total}</td><td>${r.wpm ? r.wpm + '語/分' : ''}</td></tr>` : ''; }).join('')}</tbody></table>` : '<p class="muted">まだありません。</p>'}</div>
  <p class="center"><button class="btn btn-line btn-sm" id="reset">学習記録をすべて消す</button></p>`;
  $('#reset').addEventListener('click', () => {
    if (!confirm('学習記録・単語帳・検索の履歴をすべて消去します。元に戻せません。よろしいですか？')) return;
    const s = Store.d.set; localStorage.removeItem(KEY); Store.load(); Store.d.set = s; Store.save(); routes.stats(); toast('学習記録を消去しました');
  });
};

/* ---------------- 設定 ---------------- */
function initSettings() {
  const dlg = $('#settings');
  $('#openSet').addEventListener('click', () => { syncSettings(); dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); renderVoiceInfo(); });
  $('#closeSet').addEventListener('click', () => dlg.close ? dlg.close() : dlg.removeAttribute('open'));
  dlg.addEventListener('change', ev => {
    const t = ev.target;
    if (t.name === 'accent') Store.d.set.accent = t.value;
    if (t.name === 'rate') Store.d.set.rate = +t.value;
    if (t.name === 'hover') Store.d.set.hover = t.checked;
    // 画面の明るさは解説ページとも共有するため、学習記録とは別に保存する（各ページの <head> のスクリプトが読む）
    if (t.name === 'theme') { if (window.eigoTheme) window.eigoTheme.set(t.value); return; }
    Store.save(); renderVoiceInfo();
  });
  $('#testVoice').addEventListener('click', () => Speech.speak('The committee will confirm whether the design conforms to the new standard.'));
}
function syncSettings() {
  const s = Store.d.set;
  $$('#settings [name=accent]').forEach(r => r.checked = r.value === s.accent);
  $$('#settings [name=rate]').forEach(r => r.checked = +r.value === s.rate);
  $('#settings [name=hover]').checked = s.hover;
  const th = window.eigoTheme ? window.eigoTheme.get() : 'auto';
  $$('#settings [name=theme]').forEach(r => r.checked = r.value === th);
}

/* ---------------- 起動 ---------------- */
Speech.init();
initSettings();
route();
shkReturn();

// 開発用：辞書の収録状況を確認する（コンソールで EIGO_DEBUG.missing() ）
window.EIGO_DEBUG = {
  lookup, DICT,
  missing() {
    const texts = [];
    (E.CLOZE || []).forEach(q => { texts.push(q.q); q.o.forEach(o => texts.push(o)); });
    (E.PASSAGES || []).forEach(p => { texts.push(p.title); p.body.forEach(b => texts.push(b)); p.qs.forEach(q => { texts.push(q.q); q.o.forEach(o => texts.push(o)); }); });
    CONF.forEach(g => (g.q || []).forEach(q => texts.push(q.s)));
    const miss = {};
    texts.forEach(t => (t.match(TOKEN_RE) || []).forEach(w => { if (w !== '___' && !lookup(w)) miss[w.toLowerCase()] = (miss[w.toLowerCase()] || 0) + 1; }));
    return miss;
  }
};
})();
