/* =========================================================
   US-GAAPのものさし  look.js（用語・単語・言い回しの引き方）
   ・特設ページと動画のページ（usgaap.js）、アプリ（/eigo/app.js）で共通に使う。画面には何も書かない
   ・データは terms.js（用語集の310語）と words.js（そのほかの単語と言い回し）。先に読み込んでおく
   ========================================================= */
(function () {
'use strict';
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
// 不規則に変化する動詞（wrote off → write off のように、言い回しの中の変化形も引けるようにする）
const IRR = {};
'write:wrote,written draw:drew,drawn take:took,taken pay:paid go:went,gone get:got,gotten make:made hold:held sell:sold keep:kept lead:led run:ran come:came give:gave,given break:broke,broken fall:fell,fallen rise:rose,risen grow:grew,grown see:saw,seen send:sent spend:spent build:built buy:bought bring:brought find:found leave:left meet:met tell:told say:said do:did,done know:knew,known show:shown stand:stood'
  .split(' ').forEach(x => { const [b, f] = x.split(':'); f.split(',').forEach(y => { IRR[y] = b; }); });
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
  if (IRR[w]) add(IRR[w]);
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
    if (w.length === 1 && w !== 'M' && !(w === 'a' ? /^$|[\s“"(（]/.test(pre) && /^(?:\s|$)/.test(text.slice(tk[i].e)) : /^[AI]$/.test(w) && /^\s+(?:[a-z]|___)/.test(text.slice(tk[i].e)))) continue;
    if (w === 'M' && !/\d/.test(pre)) continue;
    const k = lookWord(w); if (k) out.push({ s: tk[i].s, e: tk[i].e, k });
  }
  if (!skip) unitMemo.set(text, out);
  return out;
}
// 見出しを引いて、画面に出す中身にする：{w, p:品詞, ipa, ja, note:メモ, ex:例文（**で印）, exja, au:音声の名前, c:分野, side:種類}（c・side・note は用語だけ）
function info(w) {
  const k = T[w] || WD[w] ? w : T[lowKey(w)] || WD[lowKey(w)] ? lowKey(w) : lookWord(w), t = T[k];
  if (t) return { k, w: t.w, c: t.c, ipa: t.ipa, ja: t.ja, side: t.side, note: t.note, ex: t.ex, exja: t.exja, au: t.w };
  let e = WD[k]; if (e && e.to) return info(e.to);
  if (!e) return null;
  const x = !e.x ? null : e.x[0] === 't' ? [plain(TERMS[+e.x.slice(1)].ex), TERMS[+e.x.slice(1)].exja] : SENT[+e.x];
  return { k, w: e.w, p: e.p, ipa: e.ipa, ja: e.ja, ex: x ? markIn(x[0], k) : '', exja: x ? x[1] : '', au: e.au };
}
// 例文の中の、その語のところに印（**）をつける
function markIn(en, k) {
  let u = units(en).find(x => x.k === k), m;
  if (!u) { TOK.lastIndex = 0; while ((m = TOK.exec(en))) if (lookWord(m[0]) === k) { u = { s: m.index, e: m.index + m[0].length }; break; } }
  if (!u) { const i = en.toLowerCase().indexOf(k.toLowerCase()); if (i >= 0) u = { s: i, e: i + k.length }; }   // Dr. や Section 48D のように、区切り方がちがう見出し
  return u ? en.slice(0, u.s) + '**' + en.slice(u.s, u.e) + '**' + en.slice(u.e) : en;
}
// 語のつくり：2語以上の用語や言い回しを、ばらばらの語に分ける：[{t:表記, k:見出し, ja:短い意味}]
const MINOR = /^(?:an?|the|of|and|or|for|to|in|on|at|by|with|from|as|per|is|are|be|do|we|me|I|am|net)$/;
const gist = ja => ja.replace(/[（(][^）)]*[）)]/g, '').split(/[；・、。]/)[0].trim();
const parts = e => units(e.w, e.k).map(u => ({ t: e.w.slice(u.s, u.e), k: u.k })).filter(u => !MINOR.test(u.t)).map(u => ({ t: u.t, k: u.k, ja: gist(info(u.k).ja) }));

/* ---------------- 選択肢に並べない組 ----------------
   意味が重なり、並ぶと答えが割れる語（特設ページのゲームと、アプリの単語4択で共通に使う） */
const SYN = [['net sales', 'revenue', 'top line'], ['net income', 'bottom line', 'net income attributable to', 'book income'], ['reconcile', 'tie out', 'reconciliation', 'true-up', 'rate reconciliation', 'rollforward', 'adjusting entry'], ['write down', 'write off', 'impairment', 'charge'], ['depreciation', 'amortization', 'accumulated depreciation', 'accelerated depreciation', 'straight-line method'], ['variance', 'flux analysis'], ['accrue', 'accrual basis', 'recognize', 'accrued expenses', 'provision', 'journal entry'], ['deferred revenue', 'contract liability'], ['unbilled receivable', 'contract asset'], ['forecast', 'guidance', 'estimate', 'budget'], ['overhead', 'fixed costs'], ['fair value', 'net realizable value'], ['cycle time', 'lead time'], ['capacity', 'throughput', 'utilization'], ['probable', 'more likely than not', 'reasonably possible'], ['disclose', 'supplemental disclosure', 'notes to the financial statements'], ['outsourced semiconductor assembly and test', 'back-end', 'packaging', 'turnkey'], ['provision', 'income tax expense', 'charge', 'current tax'], ['uncertain tax position', 'unrecognized tax benefit'], ['tax audit', 'assessment', 'external auditor'], ['immaterial', 'materiality'], ['equity', 'stockholder', 'common stock'], ['tax credit', 'deduction'], ['debit', 'credit'], ['close the books', 'cutoff'], ['supporting documentation', 'audit trail'], ['repayment', 'collection', 'proceeds'], ['noncurrent', 'long-term debt'], ['liquidity', 'working capital'], ['due', 'maturity'], ['outstanding', 'due', 'open item'], ['one-time', 'restructuring charge'], ['subsidiary', 'intercompany'], ['die', 'chiplet'], ['forward contract', 'derivative', 'hedge'],
  ['book', 'ledger', 'journal', 'general ledger'], ['line', 'item', 'matter'], ['support', 'supporting documentation', 'documentation', 'audit trail'], ['fixed asset', 'long-lived assets', 'property, plant and equipment', 'plant'], ['establishment', 'plant', 'fixture', 'fab', 'foundry', 'contract foundry'],
  ['manufacturing', 'production', 'processing', 'assembly'], ['assembly', 'packaging', 'molding', 'mold', 'mold compound', 'back-end', 'outsourced semiconductor assembly and test'], ['wafer-level processing', 'wafer-level packaging'], ['freight', 'transit', 'shipment', 'delivery', 'drop shipment'], ['buyback', 'repurchase', 'share repurchase', 'treasury stock'],
  ['bond', 'note', 'debt', 'debt securities', 'debt investments', 'long-term debt', 'debt issuance costs'], ['cash equivalents', 'short-term investments'], ['cash flow', 'operating cash flow', 'free cash flow', 'net cash provided by', 'operating activities'], ['market risk', 'currency risk', 'exchange rate fluctuations', 'currency effects', 'foreign currency loss', 'translation adjustment'], ['consideration', 'transaction price'],
  ['timing difference', 'temporary difference'], ['tax benefit', 'tax effect', 'tax credit', 'deduction'], ['customer advance', 'deferred revenue', 'contract liability', 'advance payment', 'prepaid expenses'], ['right to payment', 'contract asset', 'accounts receivable', 'unbilled receivable'],
  ['receipt', 'collection', 'proceeds'], ['topside entry', 'consolidation', 'adjusting entry'], ['point in time', 'snapshot'], ['tax provision', 'provision', 'income tax expense', 'current tax'], ['Section 48D', 'advanced manufacturing investment credit', 'investment tax credit'],
  ['minimum tax', 'global minimum tax', 'Pillar Two', 'Model Rules'], ['act', 'tax law'], ['results of operations', 'earnings', 'performance'], ['closing', 'deadline', 'cutoff', 'monthly close', 'quarter-end close'], ['examination', 'final test', 'wafer probe', 'test yield', 'burn-in', 'assessment', 'tax audit'],
  ['adjustment', 'remediation', 'rework'], ['shortfall', 'loss'], ['representation', 'disclosure', 'presentation'], ['carry', 'record', 'recognize', 'post', 'account for', 'capitalize', 'accrue'], ['install', 'mount'],
  ['subtract', 'withhold', 'write down'], ['weaken', 'slow down'], ['missing', 'deficient', 'incomplete', 'defective'], ['nonrecurring', 'one-time'], ['foreign-derived', 'cross-border', 'multinational'],
  ['probable', 'likely to', 'expected to', 'contingent', 'reasonably possible'], ['unpaid', 'payable', 'past-due', 'outstanding', 'accrued'], ['authorized', 'qualified', 'unissued'], ['cumulative', 'accumulated', 'year-to-date'], ['for the full year', 'for the year ended', 'annually'],
  ['versus', 'compared to', 'year over year'], ['driven by', 'primarily due to'], ['stated at', 'carried at', 'recorded at', 'classified as'], ['translated into', 'translated at'], ['in process', 'in progress'],
  ['sharply', 'significantly'], ['on a quarterly basis', 'three months ended', 'sequentially'], ['get back to', 'follow up']];
const syn = Object.create(null); SYN.forEach((g, i) => g.forEach(w => { (syn[w] = syn[w] || []).push(i); }));
const bits = s => s.replace(/[（(][^）)]*[）)]/g, '').split(/[・、／；\s]/).filter(x => x.length > 1);
function near(a, b) {
  const x = syn[a.w], y = syn[b.w]; if (x && y && x.some(i => y.indexOf(i) >= 0)) return true;
  return bits(a.ja).some(p => bits(b.ja).some(q => p === q || (p.length > 2 && q.indexOf(p) >= 0) || (q.length > 2 && p.indexOf(q) >= 0)));
}

window.UGL = { SIDE, TERMS, T, term, plain, WD, SENT, lowKey, TOK, units, lookWord, info, markIn, parts, near };
})();
