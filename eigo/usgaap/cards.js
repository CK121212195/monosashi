/* =========================================================
   US-GAAPのものさし  cards.js（単語4択の「総合」に出す語の一覧）
   ・1行に1語：見出し|種|4択で見せる意味（辞書の1つめの意味と同じなら空）
     種：n=名詞（の句） v=動詞（の句） a=形容詞（の句） d=副詞・前置詞（の句） k=略語 s=会話の決まり文句
         ==2級・準1級の一覧にある語と意味が同じ用語。別の1枚にせず、その語の答えの画面にUS-GAAPのメモと例文を出す
   ・意味・発音記号・例文・音声は terms.js と words.js のものを、look.js で引く
   ・固有名詞、数、a little のようなごく基本の語、このページの案内のための語は入れていない（単語検索では引ける）
   ========================================================= */
window.EIGO = window.EIGO || {};
EIGO.UGCARDS = `
a quarter of|d
accelerated|a
accelerated depreciation|n
account for|v
accounting|n
accounting policy|n
accounting standard|n
accounts payable|n
accounts receivable|n
accrual|n
accrual basis|n
accrue|v
accrued|a
accrued expenses|n
accumulated|a
accumulated depreciation|n
accumulated other comprehensive income|n
accuracy|n
act|n
actual|n
actuary|n|年金や保険の数理の専門家
add back|v
additional paid-in capital|n
adjusting entry|n
adjustment|n
administrative|a
adoption|n
advance payment|n
advance pricing agreement|n
advanced manufacturing investment credit|n
adversely|d
AFS|k|売却可能な有価証券
agree to|v
allocate|=
allowance|n
allowance for credit losses|n
amortization|n
amortized|a
annual meeting|n
annual report|n
annually|d
AOCI|k|その他の包括利益累計額
AP|k|買掛金
APA|k|移転価格の事前確認
APIC|k|資本剰余金
apply to|v
AR|k|売掛金
arm's length|a
ARO|k|資産除去債務
array|n
as incurred|d
as needed|d
ASC|k|米国の会計基準を番号で整理した体系
ASP|k|平均販売単価
assembly|n
assessment|n
asset|=
asset retirement obligation|n
ASU|k|会計基準の改訂
at a minimum|d
at cost|d
attributable to|a
audit trail|n
auditor|n
authorities|n
authorized|a
automotive|a
available-for-sale|a
average selling price|n
back grinding|n
back-end|n
backlog|n
backstop|n
balance|n
balance sheet|n
bandwidth|n
based on|d
basis|n|基準・方法
basis point|n|1%の100分の1（0.01%）
BD|k|営業日
BEAT|k|税源浸食・濫用防止税
beginning|n
beginning of period|n
benefit|n
BGA|k|裏面にはんだの玉を並べたパッケージ
billing|n
board|n
bond|n
book|n
book income|n
book value|n
book-tax|a
borrowing|n
bottom line|n
bps|k|1%の100分の1（0.01%）
budget|=
bump|n|チップの端子につける、小さな突起
burn-in|n|高い温度や電圧をかけ、早く壊れる品を取り除く試験
business day|n
buyback|n
buying patterns|n
by the end of the day|d
bypass|v
calculation|n
CAM|k|監査上の主要な検討事項
CAMT|k|大企業の最低限の法人税
capacity|=
capex|k|設備投資
capital expenditures|n
capital expenditures payable|n
capital spending|n
capitalize|v
carried at|d
carry|v
carryforward|n
carrying amount|n
cash and cash equivalents|n
cash equivalents|n
cash flow|n|お金の流れ
CECL|k|満期までに見込まれる信用損失を、最初から見積もる方法
CFO|k|最高財務責任者
charge|n
chart of accounts|n
chiplet|n|機能ごとに分けた、小さなチップ
CIP|k|建設仮勘定
circuit|n
circuit board|n
classified as|d
cleanroom|n|ほこりを極力なくした部屋
close|v
close the books|v
closing|n
COA|k|勘定科目表
coating|n|被膜
codification|n
COGS|k|売上原価
collateral|n
collection|n
combined|a
commitment|=
common share|n
common stock|n
compared to|d
compensate for|v
compensated|a
compensated absences|n
compensation|n
comprehensive income|n
compute|v
condensed|a
conductor|n
consideration|n
consigned|a
consist of|v
consolidated|a
consolidation|n
construction in progress|n
consumption tax|n
contingency|n
contingent|a
contract asset|n
contract foundry|n
contract liability|n
control deficiency|n
controller|n|経理部長
copper|n
corporate|a
corporate income tax|n
corporate inhabitant tax|n
corporate tax|n
cost of sales|n
cost plus|n
covenant|n
Cr.|k|貸方
credit|n
credit cash|v
credit facility|n
credit losses|n|貸倒れによる損失
critical audit matter|n
cross-border|a
cumulative|a
currency effects|n
currency risk|n
current|a|流動の（1年以内の）・当期の
current assets|n
current portion of long-term debt|n
current ratio|n
current tax|n
current year|n
customer advance|n|顧客から先にもらったお金
cutoff|n
cybersecurity|n|情報を守る対策
cycle time|n|投入から完成までの時間
days sales outstanding|n
deadline|n
debit|n
debit cash|v
debt|n
debt investments|n
debt issuance costs|n
debt retirement|n
debt securities|n
debt-to-equity ratio|n
declare|v
deductible|a
deduction|n
defect|n
defective|a
defer|v
deferred|a
deferred revenue|n
deferred tax|n
deferred tax asset|n
deferred tax liability|n
deficient|a
defined benefit pension plan|n
delivery|n
depend on|v
depreciation|n
derecognition|n
derecognize|v
derivative|n|金融派生商品（為替予約など）
determination|n
dicing|n
die|n|チップ（ウエハーから切り分ける1つ1つ）
die attach|n
differ from|v
differential|n
diluted|a
disclose|=
disclosure|n
DISE|k|損益計算書の費用を、くわしく分けて開示すること
disregard|v
dividend|n
documentation|n
Dr.|k|借方
draw on|v
driven by|d
driver|n
drop shipment|n
DSO|k|売上債権回転日数
DTA|k|繰延税金資産
DTL|k|繰延税金負債
due|=
early adoption|n
earnings|n
earnings call|n
earnings per share|n
earnings release|n
EBITDA|k|利息・税金・減価償却費・償却費を引く前の利益
effective|a|有効な・実際の・（ある日から）適用される
effective date|n
effective tax rate|n
electrical|a
elimination|n
employee compensation|n
enactment|n
end market|n
end of period|n
ending|a
enterprise|n
enterprise tax|n
entity|n|会社・事業体
EPS|k|1株当たり利益
equity|n
equity securities|n
establishment|n
estimate|=
ETR|k|実効税率
examination|n
except for|d
exchange rate|n
exchange rate fluctuations|n
excluding|d
exercise|v
exhibit|n
expected to|a
expire|v
extension|n
external auditor|n
extraordinary items|n|特別損益（とても珍しい損益）
fab|n|半導体の、前工程の工場
fabless|a
fair value|n
FASB|k|米国の会計基準を作る団体
FDDEI|k|税の優遇の対象になる、米国外から得た所得
FDII|k|税の優遇の対象になる、米国外から得た所得
FIFO|k|先入先出法
file|v
filer|n|SECへ書類を提出する会社
filing|n
final test|n
finance|v
finance lease|n|実質は、借金をして買ったのに近いリース
financial statements|n
financing|n
financing activities|n
finished goods|n
first half|n
first-in, first-out|n
fiscal|a
fiscal year|n
fixed|a
fixed asset|n
fixed asset tax|n
fixed costs|n
fixture|n
flagship|a
flat|a
flip|v
flip chip|n|チップを裏返して、直接つなぐ方式
floor|n
fluctuation|n
fluency|n
flux|n
flux analysis|n
follow up|s
footnote|n
for the full year|d
for the year ended|d
forecast|=
foreign currency|n
foreign currency loss|n
foreign exchange|n
foreign-derived|a
form|n|様式・書式
format|n
forward|a
forward contract|n
foundry|n|前工程の受託製造
free cash flow|n|設備投資のあとに残る現金
free from|a
freight|n
front-end|n
functional|a
functional currency|n
FX|k|外国為替
GAAP|k|一般に認められた会計原則
gain on disposal|n
general ledger|n
generally|d
get back to|s
GILTI|k|海外子会社の一定の所得に、米国でかかる税のしくみ
GL|k|総勘定元帳
global minimum tax|n|国ごとに15%以上の税負担を求める国際ルール
glossary|n
go bankrupt|v
going concern|n
goods|n
goodwill|n
government grant|n
grind|v
grinding|n
gross|a
gross margin|n
gross profit|n
guidance|n
HBM|k|広帯域メモリー
headquarters|n
headwind|n
hedge|=
held for sale|a
high-bandwidth memory|n
highlight|v
historical|a
HQ|k|本社
I am afraid|s
ICFR|k|財務報告に係る内部統制
idle|a
IDM|k|設計から製造まで自社で行う半導体メーカー
IFRS|k|国際財務報告基準
IIR|k|所得合算ルール
immaterial|a
impairment|n
in a timely manner|d
in advance of|d
in all material respects|d
in excess of|d
in full|d
in line with|d
in part|d
in process|d
in progress|d
in service|d
in thousands|d|千ドル単位で
in thousands, except per share data|d
in transit|d
Inc.|k|株式会社
income before taxes|n
income statement|n
income tax|n
income tax expense|n
income taxes payable|n
incomplete|a
incur|v
indicative of|a
indirect|a
indirect method|n
industrial|a
input|n
input method|n|かけた原価の割合で、売上を計上する方法
insolvency|n
install|v
installment|n
insurance premium|n
intangible|a
intangible asset|n
integrated|a
integrated device manufacturer|n
intercompany|a
interest|n|利息・持分
interest and other, net|n
interest expense|n
interest income|n
internal control over financial reporting|n
interposer|n|チップと基板の間に入れる、中継の板
inventory|n
investing activities|n
investment tax credit|n
investor|n
invoice|n
issuance|n
item|n|項目・品目
J-GAAP|k
JE|k|仕訳
journal|n
journal entry|n
jurisdiction|n
just to recap|s
KAM|k|監査上の主要な検討事項
lapse|n
large accelerated filer|n
lateral|a
layer|n
lead frame|n|チップを載せる、金属の枠
lead time|n|発注から納品までの時間
lease|n|賃貸借（の契約）
lease liability|n
lease payments|n
ledger|n
lessee|n
let me know|s
letter of credit|n
liability|n
lid|n
life|n
LIFO|k|後入先出法
likely to|a
limitation|n
line|n
liquid|a
liquidity|n
listed|a|一覧に載っている・（株式が）上場している
LLP|k|有限責任の共同事業体
local corporate income tax|n
long-lived|a
long-lived assets|n
long-term debt|n
loss|n
loss contingency|n
lot|n|一緒に流す、製造のひとまとまり
lower of cost and net realizable value|n
machinery|n
majority-owned|a
make sense|s
management representation letter|n
manufacturer|n
manufacturing|n
margin|n
market risk|n
markup|n
material|a
material weakness|n
materiality|n
materials|n
matter|n
maturity|n
MD&A|k|経営者による、財政状態と経営成績の説明
measure|v
merger|n
minimum tax|n
missing|a
mix|n
mobile device|n
Model Rules|n|各国が法律をつくるときの、ひな型の規則
module|n|組み合わせて使う、部品のまとまり
mold|n|型・型に入れて固めること
mold compound|n
molding|n
month-end|n
monthly close|n
more likely than not|d
mount|v
movement|n
multinational|a
NCTI|k|海外子会社の一定の所得に、米国でかかる税のしくみ
necessarily|d|必ずしも
net|a
net book value|n
net cash provided by|n
net income|n
net income attributable to|n
net of|d
net operating loss|n
net realizable value|n
net sales|n
no entry|n
NOL|k|税務上の欠損金
non-GAAP measure|n|GAAPに定めのない指標
non-operating|a
noncash|a
noncontrolling|a
noncontrolling interest|n
noncurrent|a
nondeductible|a
nonrecurring|a
nontaxable|a
note|n|注記・手形・社債
notes to the financial statements|n
notional|a
NRV|k|正味実現可能価額
OBBBA|k|2025年7月に成立した米国の税制などの法律
observable|a
OCI|k|その他の包括利益
OEM|k|完成品のメーカー
offset by|d
on a quarterly basis|d
on a straight-line basis|d
on credit|d
on the face of|d
one-time|a
open|a
open item|n
operating|a
operating activities|n
operating cash flow|n|本業で得たお金
operating expenses|n
operating income|n
operating lease|n|費用を定額の1本で計上するリース
operating leverage|n|固定費のてこ（売上が動いた以上に、利益が動く）
operating profit|n
operation|n
opex|k|営業費用
ordinary income|n
OSAT|k|半導体の後工程の受託サービス
other comprehensive income|n
output method|n|できあがった量で、売上を計上する方法
outsourced|a
outsourced semiconductor assembly and test|n|後工程の受託サービス
outstanding|a
over time|d
overhead|n
overtime|n
ownership|n
packaging|n|チップを基板に載せてつなぎ、樹脂で守ること
paid-in|a
par|n
par value|n
parent|n
parentheses|n|（丸）カッコ
partially|d
partially offset by|d
party|n
pass|v
past-due|a
patent|n
pay for|v
payable|a
payment terms|n
payroll|n
PCAOB|k|米国の監査法人を監督する機関
PE|k|恒久的施設
pension and severance obligations|n
per share|d
performance|n
performance obligation|n
permanent difference|n
permanent establishment|n
physical|a
physical count|n
pillar|n
Pillar Two|n|国際的に最低15％の税負担を求めるしくみ
placed in service|d
plan|n
plant|n
please find attached|s
PO|k|発注書
point in time|n
post|v
power device|n
PP&E|k|有形固定資産
preferred|a
preferred stock|n
premium|n|保険料・額面を超える分
prepaid|a
prepaid expenses|n
present|v
present value|n
presentation|n
pricing|n
primarily|d
primarily due to|d
prior|a
prior year|n
probable|a
proceeds|n
processing|n
product mix|n
production|n
production lot|n|まとめて作る一団
property tax|n
property, plant and equipment|n
prospective method|n
prospectively|d
provided by|d
provision|n
proxy|n
proxy statement|n
purchase order|n
pursuant to|d
Q&A|k|質疑応答
QDMTT|k|国内の最低税率まで、自国で上乗せする税
qualification|n
qualified|a
quarter-end|n
quarter-end close|n
quarterly|a
quarterly report|n
R&D|k|研究開発
ramp|n
rate reconciliation|n
raw materials|n
RDL|k|再配線層
realizable|a
reasonably|d
reasonably possible|a
recap|v
receipt|n
receivable|a
reclassify|v
recognize|v
reconcile|=
reconciliation|n
record|v
recorded at|d
recoverable|a
recruiting|n
redistribution|n|配り直すこと・配線を引き直すこと
redistribution layer|n|再配線層
refinance|v
reinvest|v
related party|n
related to|d
remeasurement|n
remediate|v
remediation|n
reminder|n
remote|a
repay|v
repayment|n
reportable|a
reporting|n
reporting currency|n
reporting package|n
reporting unit|n
representation|n
repurchase|n
research and development|n
residual|a
respectively|d
restatement|n
restricted|a
restricted cash|n
restructuring|n
restructuring charge|n
results of operations|n
retained|a
retained earnings|n
retirement|n|（借金の）返済・（資産の）除却
retrospectively|d
return|n|申告書・利回り
return on equity|n|自己資本利益率
return-to-provision|a
revenue|=
Revenue from Contracts with Customers|n|顧客との契約から生じる収益
reverse|v
review|n|監査より簡単な確認
revolving|a
rework|n
right|n
right of use|n
right to payment|n
right-of-use asset|n
risk factors|n
risk of loss|n|なくなったり壊れたりしたときに、損を負う危険
ROE|k|自己資本利益率
rollforward|n
ROU|k|使用権
royalty|n|特許などの使用料
sales|n
salvage|n
salvage value|n
satisfactory|a
satisfy|v
scrap|n
seasonality|n
SEC|k|米国証券取引委員会
second half|n
Section 48D|n|半導体工場への投資の税額控除を定めた、米国の税法の条文
secure|v
securities|n
segment|n|事業の区分（業績を見て、資源を配分する単位）
segregate|v
segregation|n
segregation of duties|n
selling, general and administrative expenses|n
semiconductor|n
separately|d
sequential|a
sequentially|d
service fee|n
settled in|d
severance|n|退職・解雇
SG&A|k|販売費及び一般管理費
share repurchase|n
share-based|a
share-based compensation|n
shareholder|n
shares authorized|n
shares issued|n
shares outstanding|n
sharply|d
ship|v
shipment|n
short-term borrowings|n
short-term investments|n
shortfall|n
sign off|v
signature|n
significant deficiency|n
significantly|d
similar to|a
SiP|k|複数の部品を、1つのパッケージに収めたもの
slow down|v
snapshot|n
solder|n
solder ball|n|パッケージと回路基板をつなぐ、小さな玉
SOX|k|米国の企業改革法
special defense corporate tax|n
spending|n
standard cost|n
state|v
stated at|d
statement|n
statement of cash flows|n
statement of comprehensive income|n
statement of income|n
statute of limitations|n
statutory|a
statutory tax rate|n
stock option|n|決まった値段で、自社の株を買える権利
stock-based compensation|n
stockholder|n
straight-line method|n
strengthen|v
subject to|a
submit|v
Subpart F|n|海外子会社の一定の所得を、米国の親会社に課税するルール
subsequent event|n
subsidiary|n
substrate|n
subtract|v
supplemental|a
supplemental disclosure|n
supplier|n
support|n
supporting|a
supporting documentation|n
system in package|n|複数の部品を、1つのパッケージに収めたもの
tailwind|n
take ownership of|v
tax audit|n
tax authorities|n
tax benefit|n
tax credit|n
tax effect|n
tax holiday|n
tax law|n
tax position|n
tax provision|n
tax rate|n
tax return|n
tax treaty|n
taxable|a
taxable income|n
TB|k|試算表
temporary difference|n
test equipment|n
test yield|n
three months ended|d
throughput|n
tie|v
tie out|v
timely|a
timing difference|n
title|n
tool|n
top line|n
top-up|a
top-up tax|n
topside|a
topside entry|n
trail|n
transaction price|n
transfer pricing|n
transferred to|d
transit|n|輸送
translate|v
translated at|d
translated into|d
translation|n
translation adjustment|n
treasury|n
treasury stock|n
trial balance|n
true-up|n
turnkey|a
unaudited|a
unbilled|a
unbilled receivable|n
uncertain tax position|n|税務当局に認められるか、不確かな処理
unconditional|a
under pressure|d
underfill|n|チップと基板のすき間を埋める樹脂
undiscounted|a
undiscounted cash flows|n
undistributed|a
undistributed earnings|n
unissued|a
unit volume|n
unpaid|a
unrealized|a
unrecognized|a
unrecognized tax benefit|n|申告には使ったが、財務諸表ではまだ認めていない税の便益
upgrade|n
US-GAAP|k
used in|d
useful life|n
utility|n
utility bill|n
utilization|n
UTP|k|不確実な税務ポジション
UTPR|k|軽課税所得ルール
valuation|n
valuation allowance|n
value-added|a
variable consideration|n
variance|n
VAT|k|付加価値税
versus|d
vest|v
vesting|n
volume discount|n
wafer|n|チップを作り込む、薄い円盤
wafer bumping|n|チップの表面に、小さな突起の端子を作ること
wafer probe|n|針を当てて行う、ウエハーの検査
wafer-level packaging|n|切り分ける前に、ウエハーのままパッケージを作ること
wafer-level processing|n
walk me through|s
walkthrough|n|1つの取引を、始めから終わりまでたどる確認作業
warehouse|n
WD|k|営業日
weaken|v
weakness|n
weighted|a
weighted-average shares|n
WIP|k|仕掛品
wire|n
wire bonding|n|細い金属線で、チップと外側の端子をつなぐこと
withhold|v
withholding|n
withholding tax|n
work in process|n
working capital|n
working day|n|営業日
write down|v
write off|v
year over year|d
year-end|n
year-to-date|a
yield|n
YoY|k|前年同期比で
YTD|k|期首からの累計
10-K|k|米国の上場企業の年次報告書
10-Q|k|米国の上場企業の四半期報告書
8-K|k|重要な出来事があったときに出す臨時報告書
`;
