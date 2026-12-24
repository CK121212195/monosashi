/* =========================================================
   US-GAAPのものさし  play.js（章末の問題・練習場）
   ・usgaap.js の window.UG を使う。音声・保存・用語は本体と共通
   ・{{ }} で囲んだところは英語（英語用の書体で表示する）
   ========================================================= */
(function () {
'use strict';
const U = window.UG; if (!U) return;
const { $, $$, esc, shuffle, clamp, TERMS, term, S, save, countAnswer, Snd, srcWord, srcSent, sayBtn, wordBtn, starBtn, plain, hl, FIG, marks } = U;
const d = document;
const E = s => String(s).replace(/\{\{(.+?)\}\}/g, '<span class="en" lang="en">$1</span>');
const isEn = s => !/[\u3040-\u30ff\u3400-\u9fff]/.test(s);

/* ---------------- 章末の問題：[問い, [正解, 誤答…], 解説] ---------------- */
const QZ = {
  start: [
    ['「期末の1日を写した写真」に当たる表は？', ['{{Balance sheet}}', '{{Income statement}}', '{{Statement of cash flows}}', '{{Statement of comprehensive income}}'], '貸借対照表だけが、ある1日の残高を示します。題名の下の {{as of December 31, 2025}} が目印。ほかの表は {{for the year ended …}}＝1年分の動画です。'],
    ['減価償却費を20多く計上しました（税金は考えません）。3つの表はどうなる？', ['利益は20減るが、営業キャッシュ・フローは変わらない', '利益も、営業キャッシュ・フローも20減る', '利益は変わらず、現金だけが20減る', '貸借対照表は変わらない'], '減価償却費は、現金の出ない費用。利益は減りますが、キャッシュ・フロー計算書で同じ額を足し戻すので、営業キャッシュ・フローは変わりません。貸借対照表では、設備の帳簿価額が20減ります。'],
    ['表の上に {{(In thousands)}}、売上の行に 6,707,981 とあります。いくら？', ['約67億ドル', '約6億7,000万ドル', '約670億ドル', '約670万ドル'], '後ろに000をつけて 6,707,981,000ドル。カンマ3つは billion なので {{$6.7 billion}}、日本語では約67億ドルです。'],
    ['{{one billion}} は、日本語でいくつ？', ['10億', '1億', '100億', '1兆'], '1億は {{100 million}}、10億が {{1 billion}}。この2つを丸ごと覚えておくと、あとは計算で出せます。'],
    ['決算書の {{(904,614)}} のカッコは、何を表す？', ['マイナス（引く・減る）', '見積もりの数字', '前の年の数字', '重要でない数字'], '英語の決算書では、マイナスをカッコで表すのが決まりです。支出・費用・損失・減少のどれかは、その行の名前で分かります。'],
    ['銀行から300を借りました。動くのは？', ['貸借対照表の現金と借入金、キャッシュ・フローの財務活動', '損益計算書の収益と、貸借対照表の現金', '損益計算書の費用と、貸借対照表の借入金', 'キャッシュ・フローの営業活動だけ'], '借りたお金は、もうけではないので収益になりません。資産（現金）と負債（借入金）が同時に増えて、つり合います。']
  ],
  bs: [
    ['{{current liabilities}} の {{current}} の意味は？', ['1年以内に支払う', 'いま話題になっている', '期限を過ぎた', '毎年くり返す'], '会計の {{current}} は「1年以内の」。例外として、営業の周期が1年より長い業種では、その周期の長さで分けます。'],
    ['12月に使った電気の請求書が、1月に届きます。12月末の処理は？', ['{{Accrued expenses}} として、12月の費用に計上する', '請求書が届くまで、何もしない', '{{Prepaid expenses}} として、資産に計上する', '{{Deferred revenue}} として、負債に計上する'], '使った月の費用にするのが発生主義。請求書がなくても、金額を見積もって計上します（{{accrue}}）。'],
    ['顧客から、作業の前に代金を受け取りました。貸借対照表のどこに載る？', ['{{Contract liability}}（負債）', '{{Unbilled receivable}}（資産）', '{{Net sales}}（収益）', '{{Retained earnings}}（資本）'], 'まだ仕事が終わっていないので、「これから働く義務」という負債です。作業が進むにつれて、売上に変わります。'],
    ['{{debit}}（左側・借方）に記入すると増えるのは？', ['{{Inventories}}', '{{Accounts payable}}', '{{Common stock}}', '{{Net sales}}'], 'DEALERの前半、{{Dividends, Expenses, Assets}} が左で増えます。棚卸資産は {{asset}}。残りの3つは、右（{{credit}}）で増えます。'],
    ['返す日まで1年を切った長期借入金は、どの行へ移る？', ['{{Current portion of long-term debt}}', '{{Accounts payable}}', '{{Treasury stock}}', '{{Noncontrolling interests}}'], '借金の額は同じでも、流動負債に組み替えます。Amkorの表では「{{Short-term borrowings and current portion of long-term debt}}」の行に入ります。'],
    ['組立のために、顧客からウエハーを預かりました。自社の貸借対照表では？', ['載せない（顧客の資産のまま）', '{{Inventories}} に載せる', '{{Property, plant and equipment}} に載せる', '{{Accounts payable}} に載せる'], '工場の中にあっても、持ち主は顧客です。数量は厳しく管理しますが、棚卸資産にはなりません。'],
    ['発行済み株式は 293,756千株、{{shares outstanding}}（社外流通株式数）は 247,303千株。差の 46,453千株は？', ['{{Treasury stock}}（自己株式）', '{{Preferred stock}}（優先株式）', '{{Noncontrolling interests}}（非支配株主持分）', '{{Additional paid-in capital}}（資本剰余金）'], '会社が買い戻して、手元に持っている株です。Amkorの貸借対照表の {{Treasury stock}} の行にも、同じ46,453千株が書いてあります（図 2-8）。']
  ],
  pl: [
    ['売上から、売上原価だけを引いた利益は？', ['{{Gross profit}}', '{{Operating income}}', '{{Net income}}', '{{Income before taxes}}'], '{{gross}} は「（ほかの費用を）差し引く前の」。そこから販管費や研究開発費を引くと {{operating income}}（営業利益）になります。'],
    ['{{Gross margin was 14.0%.}} の意味は？', ['売上総利益が、売上の14.0%だった', '売上総利益が、前年より14.0%増えた', '純利益が、売上の14.0%だった', '売上原価が、売上の14.0%だった'], '{{gross margin}} は割合、{{gross profit}} は金額です。「増えた」なら {{increased 14.0%}} と書きます。'],
    ['米国の損益計算書に、出てこない段は？', ['経常利益', '営業利益', '税引前利益', '売上総利益'], '「経常利益」「特別損益」は、日本の損益計算書に特有の段です。本社に説明するときは、日本語の段の名前をそのまま英語にしないほうが安全です。'],
    ['顧客のウエハーを加工するサービス。売上は、いつ計上する？', ['作業の進みに応じて（{{over time}}）', '代金が入金されたとき', '契約書にサインしたとき', '年度末にまとめて'], '顧客の持ち物の価値を高めていく仕事なので、完成を待たず、進んだ分だけ計上します。まだ請求していない分は {{unbilled receivables}} です。'],
    ['工場の稼働率が下がると、粗利率も下がりやすいのは、なぜ？', ['減価償却費などの固定費を、少ない売上で負担するから', '材料の単価が、必ず上がるから', '税率が上がるから', '売掛金の回収が遅れるから'], '装置の減価償却費は、動かしても止めても同じ額。売上が減ると、1個あたりの負担が重くなります。'],
    ['{{Net sales decreased 5% sequentially.}} は、いつと比べている？', ['直前の四半期', '前の年の同じ四半期', '予算', '同業他社'], '{{sequentially}} は「前の四半期から続けて見て」。前年の同じ時期と比べるなら {{year over year}} です。']
  ],
  cf: [
    ['売掛金が50増えました。間接法の営業キャッシュ・フローでは？', ['50を引く', '50を足す', '何もしない', '投資活動に入れる'], '売上は計上したのに、まだ現金をもらっていない分です。利益から引いて、現金に直します。'],
    ['減価償却費を「足し戻す」のは、なぜ？', ['費用だが、現金は出ていないから', '税金が戻ってくるから', '設備を売ったから', '来年、まとめて支払うから'], '現金は、設備を買ったときに投資活動で出ています。毎年の減価償却費は、その費用を配っているだけです。'],
    ['US-GAAPで、支払った利息（{{interest paid}}）はどこに入る？', ['営業活動', '投資活動', '財務活動', '会社が自由に選べる'], 'US-GAAPでは営業活動。日本基準では「営業」と「財務」から選べるので、会社どうしを比べるときは注意が要ります。'],
    ['{{Net cash used in investing activities}} の {{used in}} が表すのは？', ['出ていった現金のほうが多い', '入ってきた現金のほうが多い', '現金が動いていない', '予算を使い切った'], '入ったほうが多ければ {{provided by}}、出たほうが多ければ {{used in}}。設備投資の大きい会社では、投資活動はたいてい {{used in}} です。'],
    ['設備が届きましたが、代金は翌月払いです。いまの時点のキャッシュ・フロー計算書は？', ['本体には載せず、注記で示す', '投資活動の支出に載せる', '営業活動の「買掛金の増加」に入れる', '財務活動の借入に入れる'], '現金がまだ動いていないので、本体には出ません。「現金を伴わない投資・財務活動」として、補足情報で開示します。'],
    ['{{Free cash flow}} について、正しいのは？', ['GAAPに決まりのない指標で、会社によって定義がちがう', 'US-GAAPで計算方法が決まっている', '純利益と同じ意味', '借入の返済額のこと'], '{{non-GAAP measure}} の代表です。資料では、必ず会社の定義と、GAAPの数字からの調整表を確かめます。']
  ],
  oci: [
    ['機能通貨が円の、日本の子会社。財務諸表をドルに直した差額は、どこへ？', ['{{Other comprehensive income}}', '{{Net sales}}', '{{Operating expenses}}', '{{Income tax expense}}'], '為替換算調整（{{translation adjustment}}）は、利益を通らずに資本へ入ります。'],
    ['1ドル150円が170円になりました。円の純資産が同じなら、ドルに直した額は？', ['減る', '増える', '変わらない', '売上によって変わる'], '同じ円を、より大きな数で割るので、ドルの額は小さくなります。{{The yen weakened.}}（円安になった）と言います。'],
    ['{{AOCI}} の {{A}} は？', ['{{Accumulated}}', '{{Accrued}}', '{{Adjusted}}', '{{Annual}}'], '{{accumulated}} は「積み上がった」。1年分の動きが {{OCI}}、その積み重ねの残高が {{AOCI}} です。'],
    ['機能通貨が円の会社が、ドル建ての売掛金を持っています。円安による差額は？', ['その期の利益に入る（為替差益）', '{{OCI}} に入る', '計上しない', '資本金に入る'], '外貨建ての「取引」の差額は、純利益に入ります。財務諸表の全体をドルに直す「換算」の差額（{{OCI}}）とは、別のものです。'],
    ['機能通貨を決めるのは？', ['売上・費用・資金の動きなどの事実', '経営者の好み', '本社のある国の通貨', '税務署の指定'], '主にどの通貨で稼ぎ、支払い、資金を回しているかで判断します。自由に選べるものではありません。'],
    ['{{comprehensive income}} を式にすると？', ['{{Net income}} ＋ {{Other comprehensive income}}', '{{Net sales}} ＋ {{Other income}}', '{{Gross profit}} − {{Income taxes}}', '{{Net income}} − {{Dividends}}'], '2つのドアを通った分の合計です。配当や増資のような、株主とのやり取りは含みません。']
  ],
  gaap: [
    ['{{ASC 740}} は、何のルール？', ['法人所得税', 'リース', '収益', 'のれん'], '7xxは費用の番地で、740が {{Income Taxes}}。リースは842、収益は606、のれんは350です。'],
    ['偶発損失で「起こりそうである（{{likely to occur}}）」を表す言葉は？', ['{{probable}}', '{{reasonably possible}}', '{{remote}}', '{{material}}'], '{{probable}} で、金額も見積もれるなら計上。{{reasonably possible}} なら注記だけ。{{remote}} なら、原則どちらもしません。'],
    ['{{more likely than not}} は、どれくらいの可能性？', ['50%を超える', '75%を超える', '90%を超える', '0%でなければよい'], '直訳は「起こらないより、起こるほうがありそう」。つまり50%超です。繰延税金資産の評価や、不確実な税務ポジションで使います。'],
    ['米国の公開会社の、のれんの扱いは？', ['償却せず、減損していないかテストする', '20年以内で償却する', '10年で必ず償却する', '買った年に全額を費用にする'], '公開会社では償却しません。少なくとも年1回、減損の有無を調べます。日本基準は20年以内の償却です。'],
    ['使い残した有給休暇について、US-GAAPの考え方は？', ['条件を満たせば、負債に計上する', 'いっさい計上しない', '資産に計上する', '翌年の費用にする'], '従業員がすでに働いて権利を得ていて、繰り越せるなど、一定の条件を満たすと計上します。日本基準の帳簿には、ふつう載っていません。'],
    ['使い続ける機械を減損しました。翌年、価値が戻ったら？', ['戻し入れはできない', '元の帳簿価額まで戻す', '{{OCI}} に入れて戻す', '会社が選べる'], 'US-GAAPでは、減損後の金額が新しい取得原価になります。のれん以外は戻し入れをするIFRSとの、大きなちがいです。']
  ],
  tax: [
    ['決算の会話で {{tax provision}} と言ったら？', ['税金費用の計算と計上', '税務署からの罰金', '税金の還付', '消費税の預り金'], '日本語の「引当金」より広い言葉です。{{provision for income taxes}} は、損益計算書の税金費用のことです。'],
    ['設備の償却が、税務のほうが会計より早く進んでいます。生まれるのは？', ['{{Deferred tax liability}}', '{{Deferred tax asset}}', '{{Valuation allowance}}', '{{Withholding tax}}'], 'いまの税金が少ない分、あとで多く払うことになるので、負債です。'],
    ['将来の利益の見込みが立ち、評価性引当額を取り崩しました。その期の税金費用は？', ['減る', '増える', '変わらない', '翌年に持ち越す'], '「使えない」と見ていた繰延税金資産が使えることになったので、その分だけ税金費用が減り、実効税率も下がります。'],
    ['法定税率21%と、実効税率の差を説明する表は？', ['{{Rate reconciliation}}', '{{Trial balance}}', '{{Rollforward}}', '{{Audit trail}}'], '州税、海外の税率の差、税額控除、評価性引当額の変動などの項目で、差を1つずつ説明します。'],
    ['{{arm’s length}} の意味は？', ['独立した第三者どうしと同じ条件の', '長期契約の', '現場のすぐ近くの', '原価とちょうど同じ'], '「腕の長さだけ離れた間柄」。グループ会社どうしの取引でも、他人と同じ条件の値段にする、という移転価格の考え方です。'],
    ['損金にならない罰金のように、いつまでも解消しない会計と税務の差は？', ['{{Permanent difference}}', '{{Temporary difference}}', '{{Carryforward}}', '{{Deferred tax asset}}'], 'あとで戻らない差なので、繰延税金は出ません。その代わり、実効税率を動かします。']
  ],
  close: [
    ['決算の予定表にある {{WD3}} は？', ['第3営業日', '第3週', '3月末', '3回目の修正'], '{{working day}} の略。{{BD}}（{{business day}}）と書く会社もあります。'],
    ['{{The balance does not agree to the general ledger.}} の意味は？', ['残高が、総勘定元帳と一致していない', '上司が、残高に同意していない', '残高は、契約に違反している', '元帳が見つからない'], '会計で {{agree to}} は「〜と一致する」。人の気持ちの「同意する」ではありません。'],
    ['内部統制の不備で、いちばん重いのは？', ['{{Material weakness}}', '{{Significant deficiency}}', '{{Control deficiency}}', '{{Open item}}'], '大きな誤りを防げない合理的な可能性がある状態で、10-Kで公表します。'],
    ['12月決算の会社が、{{Form 10-Q}} を出すのは年に何回？', ['3回', '4回', '2回', '12回'], '第1〜第3四半期の3回です。第4四半期は10-Kに含まれるので、10-Qはありません。'],
    ['{{…, partially offset by lower material costs.}} の、後ろの部分は何？', ['主な理由とは、逆向きに働いた要因', '増減の、いちばん大きな理由', '比べている相手の時期', '来年の見通し'], '「材料費の減少が、一部を打ち消した」。主な理由は、その前の {{primarily due to}} のあとに来ます。'],
    ['{{Could you walk me through this entry?}} の意味は？', ['この仕訳を、順を追って説明してもらえますか', 'この仕訳を、取り消してもらえますか', '入口まで、案内してもらえますか', 'この仕訳を、急いで入力してもらえますか'], '{{walk … through}} は「手順を1つずつ説明する」。監査の {{walkthrough}} も、取引を最初から最後まで追う手続のことです。']
  ],
  osat: [
    ['{{OSAT}} の会社が、主に請け負うのは？', ['組立（パッケージング）と検査', '回路の設計', 'シリコンの採掘', '完成品の小売り'], '{{Outsourced Semiconductor Assembly and Test}} の頭文字です。'],
    ['半導体の話で {{die}} と言えば？', ['切り分けた1個のチップ', '寿命の来た装置', '不良品', '廃棄する材料'], '「死ぬ」ではありません。複数形は {{dies}} や {{dice}}。切り分けることは {{dicing}} です。'],
    ['フリップチップは、チップと基板を何でつなぐ？', ['バンプ（小さな突起）', '細い金の線', 'ねじ', '光ファイバー'], 'チップを裏返して、バンプで直接つなぎます。線でつなぐのは {{wire bonding}} です。'],
    ['AI用の半導体の話によく出てくる {{HBM}} は？', ['{{High-bandwidth memory}}', '{{High-based module}}', '{{Heat-bonded metal}}', '{{Hybrid business model}}'], '薄いメモリーを縦に積み重ねて、一度にたくさんのデータをやり取りできるようにしたものです。'],
    ['歩留まり98%の工程が、6つ続きます。全体の歩留まりは？', ['約89%', '98%', '約94%', '約60%'], '0.98を6回かけて、約0.886。1つの工程の小さな差が、全体では大きな差になります。'],
    ['{{fabless}} の会社とは？', ['自社の工場を持たず、設計に集中する会社', '工場だけを持ち、設計をしない会社', '服の布を扱う会社', '倒産した会社'], '{{fab}} は半導体の工場、{{-less}} は「〜がない」。ファブレスの会社は、OSATの大切な顧客です。']
  ],
  read: [
    ['経営者による説明（{{MD&amp;A}}）は、10-Kの何番？', ['{{Item 7}}', '{{Item 1A}}', '{{Item 8}}', '{{Item 9A}}'], '{{Management’s Discussion and Analysis}}。財務諸表そのものは {{Item 8}}、リスク要因は {{Item 1A}}、内部統制は {{Item 9A}} です。'],
    ['{{a material change}} の {{material}} の意味は？', ['重要な', '材料の', '布の', '一時的な'], '投資家の判断に影響するほど大切な、という意味です。名詞の {{raw materials}}（原材料）とは別の顔です。'],
    ['{{Revenue is recognized over time.}} の {{recognize}} は？', ['計上する', '見分ける', '表彰する', '反省する'], '「（会計として）認める」＝財務諸表に載せる。その反対は {{derecognize}} です。'],
    ['{{shares outstanding}} の {{outstanding}} は？', ['発行されて、株主が持っている', '特にすぐれた', 'まだ発行していない', '海外で取引されている'], '「外に出て立っている」のイメージ。{{outstanding invoice}} なら「未払いの請求書」です。'],
    ['{{principal and interest}} の意味は？', ['元本と利息', '校長と関心', '主な株主と持分', '原則と利害'], '{{principal}} は借りた金額そのもの、{{interest}} は利息です。'],
    ['{{The notes mature in 2030.}} の意味は？', ['その社債は、2030年に満期になる', '注記は、2030年に完成する', 'その社債は、2030年に発行される', 'メモは、2030年まで保管する'], '{{notes}} は「注記」のほかに「社債・手形」の意味があり、{{mature}} は「満期になる」です。'],
    ['第2四半期の {{Form 10-Q}} で、キャッシュ・フロー計算書に載っているのは？', ['年度の初めから6か月間の累計', '4〜6月の3か月だけ', '3か月と6か月の両方', '過去12か月の合計'], '損益計算書とちがって、累計だけです。4〜6月の3か月分を知りたいときは、第1四半期の10-Qの数字を引き算します（図 10-7）。']
  ]
};
const FEEL = (s, n) => s === n ? '全問正解！　この章は、もう自分の言葉で説明できます。' : s >= n * .8 ? 'あと少し。まちがえた所だけ、図を見直せば十分です。' : s >= n * .5 ? '半分こえました。本文の図をもう一度さわってから、また挑戦してください。' : '最初はこれで十分です。気になった図に戻って、もう一度どうぞ。';

/* ---------------- 4択の進行役（章末の問題・練習場で共通） ----------------
   qs: [{ h:問いのHTML, o:[選択肢のHTML…先頭が正解], e:解説のHTML, src:自動で流す音声, done(ok) }] */
function run(el, qs, opt) {
  let i = 0, ok = 0; const miss = [];
  const list = qs.slice();
  function show() {
    const q = list[i], order = shuffle(q.o.map((x, k) => k)); let ans = false;
    el.innerHTML = `<div class="g-top"><span>${opt.title}</span><span class="g-r"><span class="num">${i + 1}<small> / ${list.length}</small></span>${opt.quit ? '<button class="btn btn-line btn-sm" type="button" data-quit>やめる</button>' : ''}</span></div>
      <div class="bar" aria-hidden="true"><span style="width:${i / list.length * 100}%"></span></div>
      <div class="qs">${q.h}</div>
      <div class="opts${q.wide ? ' one' : ''}">${order.map((k, n) => `<button class="opt" type="button" data-k="${k}"><span class="opt-k" aria-hidden="true">${n + 1}</span><span class="opt-t"${isEn(q.o[k].replace(/<[^>]+>/g, '')) ? ' lang="en"' : ''}>${q.o[k]}</span></button>`).join('')}</div>
      <div class="qa" aria-live="polite"></div>`;
    if (q.src) Snd.play(q.src, $('[data-auto]', el));
    $('.opts', el).addEventListener('click', ev => {
      const b = ev.target.closest('.opt'); if (!b || ans) return; ans = true;
      const right = b.dataset.k === '0'; if (!q.re) { if (right) ok++; else miss.push(q); }
      $$('.opt', el).forEach(x => { x.disabled = true; if (x.dataset.k === '0') x.classList.add('ok'); else if (x === b) x.classList.add('ng'); });
      countAnswer(); if (q.done) q.done(right);
      if (!right && opt.again && !q.re) list.push(Object.assign({}, q, { re: 1, done: null }));
      const a = $('.qa', el);
      a.innerHTML = `<div class="exp"><p class="vd ${right ? 'good' : 'bad'}">${right ? '◯ 正解' : '✕ 正解は「' + q.o[0].replace(/<[^>]+>/g, '') + '」'}</p>${q.e}</div><button class="btn btn-sun btn-sm" type="button" data-next>${i + 1 < list.length ? '次へ →' : '結果を見る'}</button>`;
      const n = $('[data-next]', a); n.addEventListener('click', () => { i++; if (i < list.length) show(); else end(); }); n.focus({ preventScroll: true });
      if (n.getBoundingClientRect().bottom > window.innerHeight) n.scrollIntoView({ block: 'end', behavior: 'smooth' });
    });
  }
  function end() { Snd.stop(); opt.end(ok, miss); }
  el.onclick = ev => { if (ev.target.closest('[data-quit]')) { Snd.stop(); opt.quit(); } };
  show();
}
d.addEventListener('keydown', ev => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || !/^[1-5]$/.test(ev.key) || /^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName)) return;
  const box = $('.ch.on .qz.live'); if (!box) return;
  const b = $$('.opts .opt:not(:disabled),.bins button,.pm2 button:not(:disabled)', box)[+ev.key - 1]; if (b) { ev.preventDefault(); b.click(); }
});

FIG.quiz = el => {
  const id = el.dataset.quiz, Q = QZ[id]; if (!Q) return;
  const nx = el.dataset.next, nm = el.dataset.nextName;
  const start = () => run(el, Q.map(q => ({ h: E(q[0]), o: q[1].map(E), e: `<p>${E(q[2])}</p>`, wide: q[1].some(x => x.length > 34) })), {
    title: '章末の問題', end: s => {
      const old = S.ch[id], best = old && old.n === Q.length ? Math.max(old.s, s) : s;
      S.ch[id] = { s: best, n: Q.length, t: Date.now() }; save(); marks();
      el.innerHTML = `<div class="center"><h3>章末の問題　${s} / ${Q.length}</h3><p>${FEEL(s, Q.length)}</p><p class="ug-cta" style="justify-content:center"><button class="btn btn-line btn-sm" type="button" data-re>もう一度解く</button>${nx ? `<a class="btn btn-sun btn-sm" href="#${nx}">次の章：${nm} →</a>` : ''}</p></div>`;
      $('[data-re]', el).addEventListener('click', start);
    }
  });
  const c = S.ch[id];
  el.innerHTML = `<h3>章末の問題（${Q.length}問）</h3><p>${c ? `前回までの最高は ${c.s} / ${c.n} です。もう一度解くと、記録が伸びるかもしれません。` : '読んだことを、すぐ使ってみましょう。答えると、上のものさしに ✓ がつきます。'}</p><button class="btn btn-sun btn-sm" type="button" data-go>${c ? 'もう一度解く' : '始める'}</button>`;
  $('[data-go]', el).addEventListener('click', () => { el.classList.add('live'); start(); });
};

/* ---------------- 用語の問題づくり ---------------- */
// 意味が重なり、選択肢に並ぶと答えが割れる語の組
const SYN = [['net sales', 'revenue', 'top line'], ['net income', 'bottom line', 'net income attributable to', 'book income'], ['reconcile', 'tie out', 'reconciliation', 'true-up', 'rate reconciliation', 'rollforward', 'adjusting entry'], ['write down', 'write off', 'impairment', 'charge'], ['depreciation', 'amortization', 'accumulated depreciation', 'accelerated depreciation', 'straight-line method'], ['variance', 'flux analysis'], ['accrue', 'accrual basis', 'recognize', 'accrued expenses', 'provision', 'journal entry'], ['deferred revenue', 'contract liability'], ['unbilled receivable', 'contract asset'], ['forecast', 'guidance', 'estimate', 'budget'], ['overhead', 'fixed costs'], ['fair value', 'net realizable value'], ['cycle time', 'lead time'], ['capacity', 'throughput', 'utilization'], ['probable', 'more likely than not', 'reasonably possible'], ['disclose', 'supplemental disclosure', 'notes to the financial statements'], ['outsourced semiconductor assembly and test', 'back-end', 'packaging', 'turnkey'], ['provision', 'income tax expense', 'charge', 'current tax'], ['uncertain tax position', 'unrecognized tax benefit'], ['tax audit', 'assessment', 'external auditor'], ['immaterial', 'materiality'], ['equity', 'stockholder', 'common stock'], ['tax credit', 'deduction'], ['debit', 'credit'], ['close the books', 'cutoff'], ['supporting documentation', 'audit trail'], ['repayment', 'collection', 'proceeds'], ['noncurrent', 'long-term debt'], ['liquidity', 'working capital'], ['due', 'maturity'], ['outstanding', 'due', 'open item'], ['one-time', 'restructuring charge'], ['subsidiary', 'intercompany'], ['die', 'chiplet'], ['forward contract', 'derivative', 'hedge']];
const syn = Object.create(null); SYN.forEach((g, i) => g.forEach(w => { (syn[w] = syn[w] || []).push(i); }));
const parts = s => s.replace(/[（(][^）)]*[）)]/g, '').split(/[・、／\s]/).filter(x => x.length > 1);
function near(a, b) {
  const x = syn[a.w], y = syn[b.w]; if (x && y && x.some(i => y.indexOf(i) >= 0)) return true;
  return parts(a.ja).some(p => parts(b.ja).some(q => p === q || (p.length > 2 && q.indexOf(p) >= 0) || (q.length > 2 && p.indexOf(q) >= 0)));
}
const verb = t => /(する|す|る|う|く|つ|む|ぶ|ぐ)$/.test(t.ja.replace(/[（(][^）)]*[）)]/g, ''));
function others(t, n) {
  const kind = verb(t), pool = shuffle(TERMS.filter(x => x !== t && !near(t, x)));
  const rank = x => (x.c === t.c ? 0 : 2) + (verb(x) === kind ? 0 : 1);
  const out = [];
  for (const x of pool.sort((a, b) => rank(a) - rank(b))) { if (out.length >= n) break; if (!out.some(o => near(o, x))) out.push(x); }
  return out;
}
const card = t => `<p class="tw"><span class="en" lang="en">${esc(t.w)}</span> <span class="ipa" lang="en">/${esc(t.ipa)}/</span> ${wordBtn(t.w, 'us')} ${wordBtn(t.w, 'uk')} ${starBtn(t.w)}</p><p><b>${esc(t.ja)}</b>　${esc(t.note)}</p><div class="ex" style="margin:8px 0 0">${sayBtn(plain(t.ex))}<span class="en" lang="en">${hl(t.ex)}</span><span class="ja">${esc(t.exja)}</span></div>`;
function ask(t, kind, done) {
  const o = others(t, 3), all = [t].concat(o), big = `<div class="bigq"><span class="en" lang="en">${esc(t.w)}</span><span class="ipa" lang="en">/${esc(t.ipa)}/</span></div>`;
  const blank = /\*\*(.+?)\*\*/.exec(t.ex), same = blank && blank[1].toLowerCase() === t.w.toLowerCase();
  if (kind === 'cloze' && !same) kind = 'ja';
  const play = `<button class="ib" type="button" data-auto data-word="${esc(t.w)}" aria-label="もう一度聞く">🔊 もう一度聞く</button>`;
  if (kind === 'ja') return { h: `「${esc(t.ja)}」は、英語で？`, o: all.map(x => esc(x.w)), e: card(t), done };
  if (kind === 'ear') return { h: `<div class="center">聞こえた言葉の意味は？<br>${play}</div>`, o: all.map(x => esc(x.ja)), e: card(t), src: srcWord(t.w), done };
  if (kind === 'cloze') return { h: `<span class="en" lang="en">${esc(t.ex).replace(/\*\*.+?\*\*/, '<span class="blank" aria-label="空所">＿＿＿＿</span>')}</span><br><span class="small muted">${esc(t.exja)}</span>`, o: all.map(x => esc(x.w)), e: card(t), done };
  return { h: big + '<div class="center small muted">意味は？</div>', o: all.map(x => esc(x.ja)), e: card(t), src: srcWord(t.w), done };
}

/* ---------------- 今日の10問（忘れたころに、もう一度） ---------------- */
const STEP = [0, 1, 3, 7, 16, 35], DAY = 864e5;
const today = () => { const x = new Date(); x.setHours(0, 0, 0, 0); return x.getTime(); };
const NEWS = (() => { const g = {}; TERMS.forEach(t => { (g[t.c] = g[t.c] || []).push(t); }); const out = [], mx = Math.max.apply(null, Object.keys(g).map(k => g[k].length)); for (let i = 0; i < mx; i++) 'bpcgtroe'.split('').forEach(c => { if (g[c] && g[c][i]) out.push(g[c][i]); }); return out; })();
const dueNow = () => TERMS.filter(t => S.q[t.w] && S.q[t.w].d <= Date.now()).sort((a, b) => S.q[a.w].d - S.q[b.w].d);
function mark(t, ok) {
  const q = S.q[t.w] || { b: 0, n: 0, c: 0 }; q.n++; if (ok) q.c++;
  q.b = ok ? Math.min(q.b + 1, 5) : 0; q.d = ok ? today() + STEP[q.b] * DAY : Date.now(); S.q[t.w] = q; save();
}
function daily(el, back) {
  const due = dueNow().slice(0, 10), fresh = NEWS.filter(t => !S.q[t.w]).slice(0, 10 - due.length);
  let pick = due.concat(fresh); if (pick.length < 10) pick = pick.concat(shuffle(TERMS.filter(t => pick.indexOf(t) < 0)).slice(0, 10 - pick.length));
  const qs = shuffle(pick).map(t => { const q = S.q[t.w], b = q ? q.b : 0; return ask(t, b === 0 ? 'en' : b === 1 ? 'ja' : shuffle(['ear', 'cloze', 'ja'])[0], ok => mark(t, ok)); });
  run(el, qs, { title: '今日の10問', quit: back, again: 1, end: (s, miss) => result(el, back, () => daily(el, back), '今日の10問', s, qs.length, `<p>${s === qs.length ? '全問正解。' : 'まちがえた語は、次の回にまた出てきます。'}正解した語は、1日後 → 3日後 → 1週間後 → 16日後 → 35日後と、少しずつ間をあけて出題します。</p>`) });
}
function result(el, back, re, title, s, n, more) {
  el.innerHTML = `<div class="center"><p class="small muted" style="margin:0">${title}</p><p class="num" style="font-size:44px;line-height:1.2;margin:0">${s}${n ? `<small style="font-size:20px"> / ${n}</small>` : ''}</p>${more || ''}<p class="ug-cta" style="justify-content:center"><button class="btn btn-sun btn-sm" type="button" data-re>もう一回</button><button class="btn btn-line btn-sm" type="button" data-back>練習場にもどる</button></p></div>`;
  $('[data-re]', el).addEventListener('click', re); $('[data-back]', el).addEventListener('click', back);
}

/* ---------------- 60秒仕分け ---------------- */
const BIN = [['A', 'Assets', '資産'], ['L', 'Liabilities', '負債'], ['Q', 'Equity', '資本'], ['R', 'Revenue', '収益'], ['X', 'Expenses', '費用']];
function sorting(el, back) {
  const pool = TERMS.filter(t => t.side && t.w !== 'overhead'); let deck = shuffle(pool), i = 0, sc = 0, run1 = true; const miss = [];
  const t0 = Date.now(), LIM = 60;
  el.innerHTML = `<div class="g-top"><span>60秒仕分け</span><span class="g-r"><span class="num" data-t>60</span><button class="btn btn-line btn-sm" type="button" data-quit>やめる</button></span></div><div class="bar" aria-hidden="true"><span style="width:100%"></span></div>
    <div class="bigq" style="padding:22px 0 8px;min-height:112px"><span class="en" lang="en"></span></div><p class="center small" data-m style="min-height:1.8em;margin:0">どの箱に入る？</p>
    <div class="bins">${BIN.map(b => `<button type="button" class="${b[0]}" data-b="${b[0]}"><span class="en" lang="en">${b[1]}</span>${b[2]}</button>`).join('')}</div><p class="center small muted" style="margin:10px 0 0">正解 <b class="num" data-s>0</b></p>`;
  const word = $('.bigq .en', el), msg = $('[data-m]', el);
  const next = () => { if (i >= deck.length) { deck = shuffle(pool); i = 0; } word.textContent = deck[i].w; };
  next();
  const tm = setInterval(() => {
    if (!el.isConnected) { clearInterval(tm); return; }
    const left = Math.max(0, LIM - (Date.now() - t0) / 1000); $('[data-t]', el).textContent = Math.ceil(left); $('.bar span', el).style.width = left / LIM * 100 + '%';
    if (left <= 0) {
      clearInterval(tm); run1 = false; const best = S.best.sort || 0, nw = sc > best; if (nw) { S.best.sort = sc; save(); }
      result(el, back, () => sorting(el, back), '60秒仕分け', sc, 0, `<p>${nw ? (best ? `自己ベスト更新（前は ${best}）。` : '最初の記録ができました。') : `自己ベストは ${best} です。`}</p>${miss.length ? `<ul class="lst">${miss.map(t => `<li><b class="en" lang="en">${esc(t.w)}</b> → ${BIN.find(b => b[0] === t.side)[2]}　<span class="muted">${esc(t.ja)}。${esc(t.note)}</span></li>`).join('')}</ul>` : ''}`);
    }
  }, 100);
  $('.bins', el).addEventListener('click', ev => {
    const b = ev.target.closest('[data-b]'); if (!b || !run1) return; const t = deck[i]; countAnswer();
    if (b.dataset.b === t.side) { sc++; $('[data-s]', el).textContent = sc; msg.innerHTML = '◯'; }
    else { if (miss.indexOf(t) < 0) miss.push(t); msg.innerHTML = `✕ <span class="en" lang="en">${esc(t.w)}</span> は「${BIN.find(q => q[0] === t.side)[2]}」`; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
    i++; next();
  });
  el.onclick = ev => { if (ev.target.closest('[data-quit]')) { clearInterval(tm); back(); } };
}

/* ---------------- 足す？ 引く？（間接法） ---------------- */
const PM = [
  ['Depreciation expense', '減価償却費', 1, '費用だが、現金は出ていない。'],
  ['Stock-based compensation', '株式報酬費用', 1, '株で払ったので、現金は出ていない。'],
  ['An increase in accounts receivable', '売掛金の増加', 0, '売ったのに、まだ現金をもらっていない分。'],
  ['A decrease in accounts receivable', '売掛金の減少', 1, '前の期の売上の代金を、今期に回収した分。'],
  ['An increase in inventories', '棚卸資産の増加', 0, '材料を買ったのに、まだ費用になっていない分。'],
  ['A decrease in inventories', '棚卸資産の減少', 1, '前の期に買った材料を使っただけで、今期の現金は出ていない。'],
  ['An increase in accounts payable', '買掛金の増加', 1, '費用や在庫は増えたが、支払いはまだ。'],
  ['A decrease in accounts payable', '買掛金の減少', 0, 'たまっていた代金を、今期に払った。'],
  ['An increase in accrued expenses', '未払費用の増加', 1, '費用は計上したが、支払いはまだ。'],
  ['A decrease in accrued expenses', '未払費用の減少', 0, '前の期の賞与などを、今期に払った。'],
  ['An increase in prepaid expenses', '前払費用の増加', 0, '先に払ったのに、まだ費用になっていない。'],
  ['A decrease in prepaid expenses', '前払費用の減少', 1, '費用になったが、現金は前の期に払い終えている。'],
  ['An increase in contract liabilities', '契約負債の増加', 1, '先に現金をもらったが、まだ売上になっていない。'],
  ['A gain on the sale of equipment', '設備の売却益', 0, '売却代金は全額を投資活動に載せるので、利益に入った分は営業から除く。'],
  ['A loss on the disposal of equipment', '設備の除却損', 1, '帳簿価額を落としただけで、現金は出ていない。'],
  ['An impairment of goodwill', 'のれんの減損', 1, '費用だが、現金は出ていない。'],
  ['Deferred income tax expense', '繰延税金費用', 1, '税金費用に入っているが、今期は払っていない。'],
  ['A deferred income tax benefit', '繰延税金による利益', 0, '税金費用を減らしたが、現金が入ったわけではない。'],
  ['Amortization of debt issuance costs', '社債発行費の償却', 1, '利息費用に入るが、現金は発行したときに払っている。'],
  ['An inventory write-down', '在庫の評価損', 1, '費用だが、現金は出ていない。'],
  ['A provision for credit losses', '貸倒引当金の繰入', 1, '見積もりの費用で、現金は出ていない。'],
  ['An unrealized foreign exchange gain', '未実現の為替差益', 0, 'レートで評価を変えただけで、現金は入っていない。']
];
function plusminus(el, back) {
  const qs = shuffle(PM).slice(0, 10); let i = 0, ok = 0; const miss = [];
  function show() {
    const q = qs[i]; let ans = false;
    el.innerHTML = `<div class="g-top"><span>足す？　引く？</span><span class="g-r"><span class="num">${i + 1}<small> / ${qs.length}</small></span><button class="btn btn-line btn-sm" type="button" data-quit>やめる</button></span></div><div class="bar" aria-hidden="true"><span style="width:${i * 10}%"></span></div>
      <p class="center small muted" style="margin:12px 0 0">純利益から営業キャッシュ・フローを出すとき（間接法）</p><div class="bigq"><span class="en" lang="en">${q[0]}</span><span class="small muted" style="display:block">${q[1]}　${sayBtn(q[0], '英語を聞く')}</span></div>
      <div class="pm2"><button type="button" class="p" data-v="1"><b>＋</b>足す<span class="en" lang="en">Add</span></button><button type="button" class="m" data-v="0"><b>−</b>引く<span class="en" lang="en">Subtract</span></button></div><div class="qa" aria-live="polite"></div>`;
    $('.pm2', el).addEventListener('click', ev => {
      const b = ev.target.closest('[data-v]'); if (!b || ans) return; ans = true; const r = +b.dataset.v === q[2]; if (r) ok++; else miss.push(q); countAnswer();
      $$('.pm2 button', el).forEach(x => { x.disabled = true; x.classList.toggle('hit', +x.dataset.v === q[2]); });
      $('.qa', el).innerHTML = `<div class="exp"><p class="vd ${r ? 'good' : 'bad'}">${r ? '◯ 正解' : '✕ 正解は「' + (q[2] ? '足す' : '引く') + '」'}</p><p>${q[3]}</p></div><button class="btn btn-sun btn-sm" type="button" data-next>${i < 9 ? '次へ →' : '結果を見る'}</button>`;
      const n = $('[data-next]', el); n.addEventListener('click', () => { i++; if (i < qs.length) show(); else fin(); }); n.focus({ preventScroll: true });
    });
  }
  function fin() { const b = S.best.pm || 0; if (ok > b) { S.best.pm = ok; save(); } result(el, back, () => plusminus(el, back), '足す？　引く？', ok, qs.length, miss.length ? `<ul class="lst">${miss.map(q => `<li><b class="en" lang="en">${q[0]}</b> → ${q[2] ? '＋ 足す' : '− 引く'}　<span class="muted">${q[3]}</span></li>`).join('')}</ul>` : '<p>全問正解。もう、間接法の並びを見ても怖くありません。</p>'); }
  el.onclick = ev => { if (ev.target.closest('[data-quit]')) { Snd.stop(); back(); } };
  show();
}

/* ---------------- 数字の聞き取り：[読み上げる英語, 正解, 誤答×3, ひとこと] ---------------- */
const NUM = [
  ['six point seven billion dollars', '67億ドル', ['6億7,000万ドル', '670億ドル', '76億ドル'], '{{billion}} は10億。6.7 × 10億 ＝ 67億。'],
  ['three hundred seventy-six million dollars', '3億7,600万ドル', ['3,760万ドル', '37億6,000万ドル', '3億6,700万ドル'], '{{100 million}} が1億。376 million は 3億7,600万。'],
  ['fifteen percent', '15%', ['50%', '16%', '5%'], '{{fifTEEN}} は後ろを強く、長く。{{FIFty}} は前を強く、後ろは短く「ディ」。'],
  ['fifty percent', '50%', ['15%', '55%', '5%'], '{{FIFty}} は前が強い。迷ったら {{Did you say five-zero?}} と聞き返しましょう。'],
  ['fourteen point zero percent', '14.0%', ['40.0%', '14.4%', '4.0%'], '小数点は {{point}}。{{four-TEEN}} と {{FOR-ty}} の強さのちがいを聞き取ります。'],
  ['seventeen point five percent', '17.5%', ['70.5%', '17.9%', '7.5%'], '{{point}} のあとは、1けたずつ読みます。'],
  ['thirteen million dollars', '1,300万ドル', ['3,000万ドル', '1億3,000万ドル', '130万ドル'], '{{1 million}} は100万。13 × 100万 ＝ 1,300万。'],
  ['thirty million dollars', '3,000万ドル', ['1,300万ドル', '3億ドル', '300万ドル'], '{{THIRty}} は前が強い。'],
  ['one point one billion dollars', '11億ドル', ['1億1,000万ドル', '110億ドル', '10億1,000万ドル'], '1.1 × 10億 ＝ 11億。'],
  ['twelve point five million dollars', '1,250万ドル', ['125万ドル', '1億2,500万ドル', '2,050万ドル'], '12.5 × 100万 ＝ 1,250万。'],
  ['nine hundred four million dollars', '9億400万ドル', ['9億4,000万ドル', '9,040万ドル', '90億4,000万ドル'], '904 million。十の位がゼロだと、数字が1つ消えて聞こえます。'],
  ['two hundred fifty thousand dollars', '25万ドル', ['250万ドル', '2万5,000ドル', '215万ドル'], '{{thousand}} が1,000。250 × 1,000 ＝ 25万。'],
  ['eight point one billion dollars', '81億ドル', ['8億1,000万ドル', '810億ドル', '18億ドル'], '8.1 × 10億 ＝ 81億。'],
  ['one dollar and fifty cents per share', '1株当たり1.50ドル', ['1株当たり1.15ドル', '1株当たり15ドル', '1株当たり0.50ドル'], '1株当たり利益（{{EPS}}）の言い方です。'],
  ['up eight percent year over year', '前年の同じ時期より8%増', ['直前の四半期より8%増', '前年の同じ時期より8%減', '前年の同じ時期より80%増'], '{{up}} は増、{{down}} は減。{{year over year}} が比べる相手です。'],
  ['down four percent sequentially', '直前の四半期より4%減', ['前年の同じ時期より4%減', '直前の四半期より4%増', '直前の四半期より40%減'], '{{sequentially}} は、直前の四半期と比べています。'],
  ['twenty-five basis points', '0.25%', ['2.5%', '25%', '0.025%'], '{{1 basis point}} は0.01%。100で1%です。'],
  ['one point five percentage points', '1.5ポイント', ['1.5%', '15ポイント', '1.05ポイント'], '率と率の差は {{percentage points}}。「%」と言うと、意味が変わります。'],
  ['a loss of two point three million dollars', '230万ドルの損失', ['230万ドルの利益', '2,300万ドルの損失', '23万ドルの損失'], '2.3 × 100万 ＝ 230万。'],
  ['the fourth quarter of fiscal twenty twenty-five', '2025年度の第4四半期', ['2024年度の第4四半期', '2025年度の第1四半期', '2004年度の第5四半期'], '{{Q4}} とも言います。日本の3月決算の会社とは、時期がちがいます。'],
  ['two hundred forty-seven million shares', '2億4,700万株', ['2,470万株', '24億7,000万株', '2億7,400万株'], '247 × 100万 ＝ 2億4,700万。'],
  ['six hundred forty-two million dollars', '6億4,200万ドル', ['6億2,400万ドル', '6,420万ドル', '64億2,000万ドル'], '{{forTY-two}} は42。{{twenty-four}} の24と、順番に注意。'],
  ['sixty days', '60日', ['16日', '6日', '66日'], '{{SIXty}} と {{sixTEEN}}。支払条件（{{payment terms}}）で、よく聞きます。'],
  ['a quarter of a million dollars', '25万ドル', ['400万ドル', '4分の1ドル', '250万ドル'], '100万の4分の1で25万。{{half a million}} なら50万です。']
];
function numbers(el, back) {
  const qs = shuffle(NUM).slice(0, 8).map(q => ({ h: `<div class="center">聞こえた数字は？<br><span class="nb"><button class="ib" type="button" data-auto data-say="${esc(q[0])}" aria-label="もう一度聞く">🔊 もう一度</button> <button class="ib" type="button" data-slow="${esc(q[0])}" aria-label="ゆっくり聞く">🐢 ゆっくり</button></span></div>`, o: [q[1]].concat(q[2]), e: `<p><span class="en" lang="en">${esc(q[0])}</span></p><p>${E(q[3])}</p>`, src: srcSent(q[0]) }));
  run(el, qs, { title: '数字の聞き取り', quit: back, end: s => { const b = S.best.num || 0; if (s > b) { S.best.num = s; save(); } result(el, back, () => numbers(el, back), '数字の聞き取り', s, qs.length, `<p>電話会議では、聞き取れない数字が必ず出ます。{{Could you repeat the number, please?}} も、立派な答えです。</p>`.replace(/\{\{(.+?)\}\}/, '<span class="en" lang="en">$1</span>')); } });
}
d.addEventListener('click', ev => { const b = ev.target.closest('[data-slow]'); if (b) Snd.play(srcSent(b.dataset.slow), b, null, .72); });

/* ---------------- 実物の穴埋め（10-K・10-Qの文。文は index.html の #real-src と #real-more にある） ---------------- */
const realSrc = () => $$('#real-src [data-q],#real-more [data-q]');
function real(el, back) {
  const src = realSrc().map(p => ({ en: $('.en', p).innerHTML, ja: $('.ja', p).textContent, o: p.dataset.o.split('|'), note: p.dataset.n, c: p.dataset.c || 'Amkor Technology, Inc., Form 10-K（2025年度）' }));
  const qs = shuffle(src).slice(0, 8).map(q => {
    const m = /<b>(.+?)<\/b>/.exec(q.en);
    return { h: `<span class="en" lang="en">${q.en.replace(/<b>.+?<\/b>/, '<span class="blank" aria-label="空所">＿＿＿＿</span>')}</span>`, o: [m[1]].concat(q.o), e: `<div class="ex quote" style="margin:0 0 8px">${sayBtn(q.en.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'))}<span class="en" lang="en">${q.en.replace(/<b>(.+?)<\/b>/, '<span class="hl">$1</span>')}</span><span class="ja">${esc(q.ja)}</span><cite>${esc(q.c)}</cite></div><p>${esc(q.note)}</p>` };
  });
  run(el, qs, { title: '本物の文で穴埋め', quit: back, end: s => { const b = S.best.real || 0; if (s > b) { S.best.real = s; save(); } result(el, back, () => real(el, back), '本物の文で穴埋め', s, qs.length, '<p>いま解いたのは、投資家や監査人が読むのと同じ、本物の文章です。</p>'); } });
}

/* ---------------- 練習場の入口 ---------------- */
FIG.games = el => {
  const hub = () => {
    el.onclick = null; el.className = '';
    const due = dueNow().length, seen = Object.keys(S.q).length, got = Object.keys(S.q).filter(k => S.q[k].b >= 3).length, B = S.best;
    const nReal = realSrc().length;
    const G = [
      ['daily', '🗓️', '今日の10問', due ? `復習の時期が来た語が ${due} 語あります。` : seen ? '新しい語を中心に出します。' : TERMS.length + '語を、10語ずつ。忘れたころに、もう一度出てきます。', `出会った語 ${seen} / ${TERMS.length}　覚えた語 ${got}`],
      ['sort', '🗂️', '60秒仕分け', '科目を、資産・負債・資本・収益・費用の5つの箱へ。考えずに手が動けば、仕訳が速くなります。', B.sort ? '自己ベスト ' + B.sort : ''],
      ['pm', '➕', '足す？　引く？', '利益から現金へ直すとき、足すのか引くのか。キャッシュ・フロー計算書の、いちばんの急所です。', B.pm ? '自己ベスト ' + B.pm + ' / 10' : ''],
      ['num', '👂', '数字の聞き取り', '{{fifteen}} か {{fifty}} か。{{million}} か {{billion}} か。会議で困る数字だけを集めました。', B.num ? '自己ベスト ' + B.num + ' / 8' : '']
    ].concat(nReal ? [['real', '📄', '本物の文で穴埋め', `Amkorの年次報告書と四半期報告書に、実際に載っている${nReal}の文から、毎回8問。いちばん大事な言葉を埋めます。`, B.real ? '自己ベスト ' + B.real + ' / 8' : '']] : []);
    el.innerHTML = `<div class="games">${G.map(g => `<div class="game card"><h3>${g[1]} ${g[2]}</h3><p>${E(g[3])}</p>${g[4] ? `<p class="num small">${g[4]}</p>` : ''}<button class="btn btn-sun btn-sm" type="button" data-g="${g[0]}">始める</button></div>`).join('')}</div>`;
  };
  const F = { daily, sort: sorting, pm: plusminus, num: numbers, real };
  el.addEventListener('click', ev => { const b = ev.target.closest('[data-g]'); if (!b) return; el.innerHTML = '<div class="qz card live"></div>'; const box = el.firstChild; F[b.dataset.g](box, hub); const y = el.getBoundingClientRect().top + window.scrollY - 80; if (window.scrollY > y) window.scrollTo(0, y); });
  hub();
};
window.UG.QZ = QZ; window.UG.PM = PM; window.UG.NUM = NUM;
})();
