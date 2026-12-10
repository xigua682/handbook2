// T5可借（原 T+1 未賣出篩選）的測試（假資料）：產生 xlsx/xls/csv 測試檔 → 上傳 → 檢查結果。
// 被 verify.js 呼叫；也可單獨跑明文：node tools/t1test.js <明文.html> [截圖路徑]
// 需要 puppeteer-core、xlsx（預設 /workspace/.hbtools/node_modules；xlsx 不在就 SKIP 上傳測試）
const fs=require('fs'),path=require('path'),os=require('os');
const M=process.env.HB_NODE_MODULES||'/workspace/.hbtools/node_modules';
let XLSX=null;try{XLSX=require(M+'/xlsx')}catch{}
const sleep=t=>new Promise(r=>setTimeout(r,t));
const T1N=(()=>{const s=require('fs').readFileSync('/workspace/hbtools-xlsx/src/t1core.js','utf8');return eval(s+';T1')})();
// 昨天 12/08、今天 12/09（另有更早的 12/05）。名稱、代號、買賣、股數、成交價
const D5='2026-12-05',D8='2026-12-08',D9='2026-12-09';
const ROWS=[
 [D5,'台泥','1101','買進',1000,60],[D5,'精成科','6191','買進',1000,49],
 [D8,'威健七','30347','買進',2000,105.6],[D8,'威健七','30347','買進',1000,105.6],
 [D8,'昇達科三','34914','買進',5000,98.5],[D8,'長榮','2603','買進',10000,200],
 [D8,'欣興','3037','買進',1500,200],[D8,'精成科','6191','買進',4000,50.1],
 [D8,'欣興','3037','賣出',1000,205],
 [D9,'昇達科三','34914','賣出',5000,99],[D9,'長榮','2603','賣出',3000,201],
 [D9,'亞泥','1102','賣出',2000,40],[D9,'威健七','30347','買進',1000,106]];
const serial=k=>{const[y,m,d]=k.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/864e5)+25569};
const roc=(k,sep)=>{const[y,m,d]=k.split('-');return sep?(+y-1911)+sep+m+sep+d:String((+y-1911)*1e4+(+m)*100+(+d))};
function fixtures(dir){
 if(!XLSX)return null;fs.mkdirSync(dir,{recursive:true});const F={};
 const body=(r,dateCell,withCode)=>{const amt=Math.round(r[4]*r[5]),fee=Math.round(amt*.001425),acct=r[0]===D8&&r[1]==='威健七'&&r[4]===1000?'7654321':'1234567';
  const net=r[3]==='買進'?-(amt+fee):amt-fee-Math.round(amt*.003);
  return[dateCell(r[0]),r[0]===D5?'OT':'集OT',r[3],acct,r[1],r[4],r[5],fee,amt,net,67].concat([])};
 const withCodeRow=(a,r)=>{const b=a.slice();b.splice(5,0,r[2]);return b};
 // A：xlsx、真正的 Excel 日期格、上面有標題文字列、價金與淨收付都有、尾端有合計列
 {const H=['日期','類別','買賣別','帳號','股票名稱','成交股數','成交價','手續費','價金','淨收付','67'];
  const aoa=[['成交明細（假資料）'],[],H].concat(ROWS.map(r=>body(r,k=>({t:'n',v:serial(k),z:'yyyy/mm/dd'}))));
  aoa.push(['','','','','合計','','','','999999','','']);
  const ws=XLSX.utils.aoa_to_sheet(aoa);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'成交');
  const f=path.join(dir,'t1_a_header.xlsx');XLSX.writeFile(wb,f);F.a=f;
  // A2：同一份存成舊版 .xls
  XLSX.writeFile(wb,path.join(dir,'t1_a_old.xls'),{bookType:'biff8'});F.a2=path.join(dir,'t1_a_old.xls')}
 // B：xlsx 沒有標題列、日期是文字 2026/12/08、沒有代號欄（欄位順序像券商截圖）
 {const aoa=ROWS.map(r=>body(r,k=>k.replace(/-/g,'/')));
  const ws=XLSX.utils.aoa_to_sheet(aoa);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Sheet1');
  const f=path.join(dir,'t1_b_noheader.xlsx');XLSX.writeFile(wb,f);F.b=f}
 // C：csv（UTF-8）、民國日期 115/12/08、有代號欄
 {const H=['成交日期','類別','買賣','帳號','股票名稱','代號','股數','成交價','手續費','成交價金','淨收付','67'];
  const L=[H.join(',')].concat(ROWS.map(r=>{const a=body(r,k=>roc(k,'/'));a.splice(5,0,r[2]);return a.map(x=>typeof x==='number'&&x>=1000?'"'+x.toLocaleString('en-US')+'"':x).join(',')}));
  const f=path.join(dir,'t1_c_roc.csv');fs.writeFileSync(f,'\ufeff'+L.join('\n'));F.c=f}
 // D：xlsx、民國日期是數字 1151208、日期欄標題叫「成交日」、沒有代號
 {const H=['成交日','類別','買賣','帳號','商品','數量','成交價','手續費','金額','淨收付','67'];
  const aoa=[H].concat(ROWS.map(r=>body(r,k=>+roc(k))));
  const ws=XLSX.utils.aoa_to_sheet(aoa);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Sheet1');
  const f=path.join(dir,'t1_d_roc_num.xlsx');XLSX.writeFile(wb,f);F.d=f}
 // E：真實格式
 {const R=genE();const ws=XLSX.utils.aoa_to_sheet([HE].concat(R.map(r=>r.cells)));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'工作表1');
  const f=path.join(dir,'t1_e_real.xlsx');XLSX.writeFile(wb,f);F.e=f}
 Object.assign(F,kFixtures(dir)||{});return F}
// E：Jerry 的真實格式（21 欄標題、B/S、數字代號、民國日期字串、工作表1）的假資料：昨天 74 列、今天 35 列
const HE=['成交日期','委託書號','原委託','作業別','B/S','股票代號','股票名稱','成交股數','成交價格','手續費','證交稅','證所稅','債息','成交價金','客戶淨收付','營業員','保證金/融資金','擔保品','利息','二代健保','券手續費'];
function genE(){let seed=20261208;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
 const N=30,stock=i=>[17000+i*7,'測試股'+String(i+1).padStart(2,'0')];const rows=[];
 const add=(d,n,pBuy)=>{for(let k=0;k<n;k++){const [c,nm]=stock(Math.floor(rnd()*N)),buy=rnd()<pBuy,sh=(1+Math.floor(rnd()*9))*1000,px=Math.round((.2+rnd()*2.8)*100)/100,amt=Math.round(sh*px);
  rows.push({d,code:c,name:nm,buy,sh,px,amt,cells:[roc(d,'/'),'A'+String(rows.length).padStart(4,'0'),'O'+(rows.length%9),'現股',buy?'買進':'賣出',c,nm,sh,px,Math.round(amt*.001425),buy?0:Math.round(amt*.003),0,0,amt,buy?-amt-Math.round(amt*.001425):amt-Math.round(amt*.0045),'9A12',0,0,0,0,0]})}};
 add(D8,74,.7);add(D9,35,.4);return rows}
// K：T5可借新規則的測試資料（昨天 12/08、今天 12/09，全部假資料，數字手算）
//  昨買今賣：張數＝min(昨買,今賣)，金額＝張數 × 今天賣出均價（今天賣出成交價金 ÷ 今天賣出股數），整檔四捨五入
//   2330 測試台積 股票   昨買 5,000 今賣 5,000@110            → 5 張 550,000（5/5）
//   2317 測試鴻海 股票   昨買 5,000 今賣 4,000@60             → 4 張 240,000（5/4：等於今天賣出全額）
//   2454 測試聯發 股票   昨買 5,000 今賣 3,000@210＋4,000@212＝1,478,000／7,000 股＝均價 211.142857… → 5,000 × 均價＝1,055,714.29→1,055,714（5/7）
//   00878 測試高息ETF ETF（算股票） 昨買 10,000 今賣 2,000@23   → 2 張 46,000
//   30347 測試可轉一 可轉債 昨買 2,000 今賣 1,000@106          → 1 張 106,000
//   030011 測試64購01 權證（檔案裡存成數字 30011）昨買 100,000 今賣 60,000@0.8＋40,000@0.82＝80,800 → 100 張 80,800（5/5）
//   030002 測試5A購02 權證 昨買 200,000 今賣 150,000@0.3      → 150 張 45,000（5/4）
//   030003 測試54購01 權證 昨買 20,000 今賣 50,000@0.4        → 20 張 × 0.4 ＝ 8,000（5/7）
//   1101 測試泥、34914 測試可轉二、072001 測試67售03：昨買、今沒賣 → 不在昨買今賣；1102 測試亞泥：只有今賣、昨沒買 → 不列
//   昨買今賣合計 S ＝ 550,000＋240,000＋1,055,714＋46,000＋106,000＋80,800＋45,000＋8,000 ＝ 2,131,514（287 張）
//  T1未賣出（只算股票／ETF／可轉債，不含權證）：剩餘＝昨買−今賣；金額＝剩餘 × 昨天買進均價
//   2317 剩 1,000 × 50＝50,000；1101 剩 3,000 × 40.5（1,000@40＋2,000@40.75＝121,500/3,000）＝121,500；
//   00878 剩 8,000 × 22＝176,000；30347 剩 1,000 × 105.5＝105,500；34914 剩 1,000 × 100＝100,000
//   （2330、2454 賣完不列；權證剩的不算）→ R＝553,000（14 張）；R ÷ 1.3＝425,384.6→425,385
//  T5可借金額：沒勾＝2,131,514；勾選＝2,131,514＋425,385＝2,556,899
function genK(){const rows=[];
 const add=(d,code,name,bs,sh,px)=>rows.push({d,code,name,bs,sh,px,amt:Math.round(sh*px)});
 add(D8,2330,'測試台積','買進',5000,100);add(D8,2317,'測試鴻海','買進',5000,50);add(D8,2454,'測試聯發','買進',5000,200);
 add(D8,1101,'測試泥','買進',1000,40);add(D8,1101,'測試泥','買進',2000,40.75);
 add(D8,'00878','測試高息ETF','買進',10000,22);add(D8,30347,'測試可轉一','買進',2000,105.5);add(D8,34914,'測試可轉二','買進',1000,100);
 add(D8,30011,'測試64購01','買進',100000,.5);add(D8,30002,'測試5A購02','買進',200000,.25);add(D8,72001,'測試67售03','買進',50000,.3);add(D8,30003,'測試54購01','買進',20000,.5);
 add(D9,2330,'測試台積','賣出',5000,110);add(D9,2317,'測試鴻海','賣出',4000,60);
 add(D9,2454,'測試聯發','賣出',3000,210);add(D9,2454,'測試聯發','賣出',4000,212);
 add(D9,'00878','測試高息ETF','賣出',2000,23);add(D9,30347,'測試可轉一','賣出',1000,106);
 add(D9,30011,'測試64購01','賣出',60000,.8);add(D9,30011,'測試64購01','賣出',40000,.82);
 add(D9,30002,'測試5A購02','賣出',150000,.3);add(D9,30003,'測試54購01','賣出',50000,.4);
 add(D9,1102,'測試亞泥','賣出',2000,40);add(D9,2330,'測試台積','買進',1000,111);
 return rows}
const kcode=(c,etfNum)=>c==='00878'&&etfNum?878:c;
function kHeaderRows(){return genK().map((r,i)=>[roc(r.d,'/'),'K'+String(i).padStart(4,'0'),'O1','現股',r.bs,r.code,r.name,r.sh,r.px,Math.round(r.amt*.001425),r.bs==='買進'?0:Math.round(r.amt*.003),0,0,r.amt,r.bs==='買進'?-r.amt:r.amt,'9A12',0,0,0,0,0])}
function kPosRows(onlyD9){const N=Array(23).fill(null),row=r=>{const x=N.slice();x[0]=roc(r.d,'/');x[1]='000000-0';x[2]='測試客戶甲';x[3]='X-0000-00';x[4]='普通';x[5]='集';x[6]=r.bs;x[7]=kcode(r.code,true);x[8]=r.name;x[9]=r.sh;x[10]=r.px;x[11]=3;x[12]=14;x[15]=r.amt;x[16]=r.amt;x[17]=67;return x};
 const sum=(lab,v)=>{const r=N.slice();r[0]=lab;r[15]=v;return r};
 const mid=()=>[sum('當日信沖損益：',0),sum('當日現沖損益：',0),sum('當日買進預收款：',12002100),sum('當日賣出留置款：',12002100),(()=>{const r=N.slice();r[0]=13271643;return r})()];
 const zong=(()=>{const r=N.slice();r[10]='總計';r[15]=9999999;return r})(),R=genK();
 const d8=R.filter(r=>r.d===D8).map(row),d9=R.filter(r=>r.d===D9).map(row);
 return onlyD9?d9.concat(mid(),[zong]):d8.concat(mid(),d9,mid(),[zong])}
function kFixtures(dir){
 if(!XLSX)return null;fs.mkdirSync(dir,{recursive:true});const F={};
 const w=(k,rows)=>{const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'工作表1');const f=path.join(dir,'t5_'+k+'.xlsx');XLSX.writeFile(wb,f);F[k]=f};
 w('khead',[HE].concat(kHeaderRows()));w('kpos',kPosRows(false));w('kpos1',kPosRows(true));return F}
// 預期結果（手算）：昨買今賣表、T1未賣出表。etf＝ETF 代號顯示（有標題列檔是文字 00878；無標題檔是數字 878）
const kSold=etf=>['股票|2330|測試台積|5|110.00|550,000','股票|2317|測試鴻海|4|60.00|240,000','股票|2454|測試聯發|5|211.1429|1,055,714','股票|'+etf+'|測試高息ETF|2|23.00|46,000','可轉債|30347|測試可轉一|1|106.00|106,000','權證|030011|測試64購01|100|0.808|80,800','權證|030002|測試5A購02|150|0.30|45,000','權證|030003|測試54購01|20|0.40|8,000','合計|||287||2,131,514'];
const kRem=etf=>['股票|2317|測試鴻海|1|50.00|50,000','股票|1101|測試泥|3|40.50|121,500','股票|'+etf+'|測試高息ETF|8|22.00|176,000','可轉債|30347|測試可轉一|1|105.50|105,500','可轉債|34914|測試可轉二|1|100.00|100,000','合計|||14||553,000'];
const K_OFF='2,131,514 元',K_ON='2,556,899 元';
const kLine=(etf,on)=>['T5可借（12/8 買進、12/9 賣出）','','【昨買今賣：昨天買進、今天賣出】','股票 2330 測試台積　5 張　550,000 元','股票 2317 測試鴻海　4 張　240,000 元','股票 2454 測試聯發　5 張　1,055,714 元','股票 '+etf+' 測試高息ETF　2 張　46,000 元','可轉債 30347 測試可轉一　1 張　106,000 元','權證 030011 測試64購01　100 張　80,800 元','權證 030002 測試5A購02　150 張　45,000 元','權證 030003 測試54購01　20 張　8,000 元','合計　287 張　2,131,514 元']
 .concat(on?['','【T1未賣出：昨天買進、今天沒賣完（股票、ETF、可轉債；剩餘 × 昨天買進均價）】','股票 2317 測試鴻海　剩 1 張　50,000 元','股票 1101 測試泥　剩 3 張　121,500 元','股票 '+etf+' 測試高息ETF　剩 8 張　176,000 元','可轉債 30347 測試可轉一　剩 1 張　105,500 元','可轉債 34914 測試可轉二　剩 1 張　100,000 元','合計　14 張　553,000 元']:[])
 .concat(['','昨買今賣合計　2,131,514 元'],on?['T1未賣出剩餘金額合計　553,000 元','T5可借金額＝昨買今賣 2,131,514 ＋ T1未賣出 553,000 ÷ 1.3 ＝ 2,556,899 元']:['T5可借金額＝昨買今賣 2,131,514 ＝ 2,131,514 元']).join('\n');
const kXls=(etf,on)=>{const n=5,pad=a=>a.concat(Array(n-a.length).fill('')),j=a=>pad(a).join('\t'),sm=(l,v)=>pad([l]).slice(0,n-1).concat([String(v)]).join('\t');
 const R=[j(['昨買今賣（昨天買進、今天賣出）']),'類別\t股票代號\t股票名稱\t張數\t金額','股票\t2330\t測試台積\t5\t550000','股票\t2317\t測試鴻海\t4\t240000','股票\t2454\t測試聯發\t5\t1055714','股票\t'+etf+'\t測試高息ETF\t2\t46000','可轉債\t30347\t測試可轉一\t1\t106000','權證\t030011\t測試64購01\t100\t80800','權證\t030002\t測試5A購02\t150\t45000','權證\t030003\t測試54購01\t20\t8000','合計\t\t\t287\t2131514'];
 if(on)R.push(j([]),j(['T1未賣出（昨天買進、今天沒賣完；剩餘 × 昨天買進均價）']),'類別\t股票代號\t股票名稱\t張數\t金額','股票\t2317\t測試鴻海\t1\t50000','股票\t1101\t測試泥\t3\t121500','股票\t'+etf+'\t測試高息ETF\t8\t176000','可轉債\t30347\t測試可轉一\t1\t105500','可轉債\t34914\t測試可轉二\t1\t100000','合計\t\t\t14\t553000');
 R.push(j([]),sm('昨買今賣合計',2131514));if(on)R.push(sm('T1未賣出剩餘金額合計',553000),sm('T1未賣出剩餘金額÷1.3',425385));R.push(sm('T5可借金額',on?2556899:2131514));return R.join('\n')};
// 獨立算法（和頁面程式不同寫法）：用 genE 的列算 昨買今賣 S、T1未賣出 R
function oracleE(R){const m=new Map();for(const r of R){const g=m.get(r.code)||{bs:0,ba:0,ss:0,sa:0,first:99999};if(r.d===D8&&r.buy){g.bs+=r.sh;g.ba+=r.amt}if(r.d===D9&&!r.buy){g.ss+=r.sh;g.sa+=r.amt}m.set(r.code,g)}
 let S=0,Rm=0,ns=0,nr=0;for(const g of m.values()){if(g.bs>0&&g.ss>0){S+=Math.round(Math.min(g.bs,g.ss)*g.sa/g.ss);ns++}if(g.bs>0&&g.bs-g.ss>0){Rm+=Math.round((g.bs-g.ss)*g.ba/g.bs);nr++}}
 const Q=Math.round(Rm/1.3);return{S,R:Rm,Q,off:S,on:S+Q,ns,nr}}
const nfmt=x=>x.toLocaleString('zh-TW')+' 元';
async function openCard(pg,q){
 await pg.evaluate(()=>{const c=document.getElementById('close');c&&c.click()});await sleep(300);
 await pg.evaluate(()=>{const e=document.getElementById('q');e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))});await sleep(600);
 await pg.type('#q',q);await sleep(2000);
 await pg.evaluate(q=>{const e=[...document.querySelectorAll('#view button,#view a,#view [role=button],#view [tabindex]')].filter(x=>x.textContent.includes(q)&&x.offsetParent).sort((a,b)=>a.textContent.length-b.textContent.length)[0];e&&e.click()},q);await sleep(800)}
async function runT1(pg,ok,tag,shotPath,dir){
 const T=(n,m)=>ok(n,`[${tag}] T5可借：${m}`);
 // 原本的 T+5 錄音範例卡片：已還原成沒有分頁、沒有篩選字樣
 const recOk=await pg.evaluate(()=>{const e=document.getElementById('t5r-cyc');const b=document.getElementById('sheet-body');return !!e&&e.offsetParent!==null&&!document.getElementById('t5-tab-t1')&&!document.getElementById('t5-tab-rec')&&!b.innerText.includes('未賣出篩選')});
 T(recOk,'T+5 錄音範例卡片已還原：沒有切換按鈕、沒有篩選字樣，錄音範例照常顯示');
 // 營業員 › 台股 › T+5 清單：新卡片排在「T+5 錄音範例」正下方
 await pg.evaluate(()=>{const c=document.getElementById('close');c&&c.click()});await sleep(300);
 await pg.evaluate(()=>{const e=document.getElementById('q');e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))});await sleep(800);
 await pg.evaluate(()=>{const t=[...document.querySelectorAll('button.tab')].find(x=>x.textContent.includes('營業員'));if(t&&t.getAttribute('aria-selected')!=='true')t.click()});await sleep(400);
 await pg.evaluate(()=>{const s=document.querySelector('section.sec[data-key="s-tw"]');if(s&&s.dataset.open!=='true')s.querySelector('.sec-head').click()});await sleep(400);
 await pg.evaluate(()=>{const t=document.querySelector('.topic[data-key="s-tw|T+5"]');if(t&&t.dataset.open!=='true')t.querySelector('.topic-head').click()});await sleep(400);
 const titles=await pg.evaluate(()=>[...document.querySelectorAll('.topic[data-key="s-tw|T+5"] .item .t')].map(x=>x.textContent.trim()));
 T(JSON.stringify(titles)===JSON.stringify(['T+5 借貸作業','T+5 錄音範例（T+1 已賣出、交割款不足）','T5可借','T+5 與 T+0 差異（買超借、賣超借）']),'營業員 › 台股 › T+5 清單順序：借貸作業、錄音範例、T5可借（新名稱）、T+5 與 T+0 差異。實際：'+titles.join(' / '));
 if(shotPath){await pg.evaluate(()=>{document.querySelector('.topic[data-key="s-tw|T+5"]').scrollIntoView()});await sleep(500);await pg.evaluate(()=>window.scrollBy(0,-210));await sleep(300);await pg.screenshot({path:shotPath+'.list.png'})}
 await openCard(pg,'T5可借');
 const hasTool=await pg.$('#t1-file');T(!!hasTool,'獨立卡片「T5可借」可開啟');if(!hasTool)return;
 T(await pg.evaluate(()=>!document.getElementById('t5r-cyc')&&document.getElementById('sheet-cat').textContent.includes('T+5')),'獨立卡片不含錄音範例，分類為 台股 › T+5');
 // 沒有網路請求：上傳前後都不能有對外請求
 const F=fixtures(dir||path.join(os.tmpdir(),'t1fix'));
 if(!F){console.log('SKIP T+1 上傳測試：找不到 xlsx 套件（HB_NODE_MODULES）');return}
 const rowsTxt=()=>pg.evaluate(()=>[...document.querySelectorAll('#t1-table tr')].slice(1).map(r=>[...r.children].map(c=>c.innerText.trim()).join('|')));
 const stats=()=>pg.evaluate(()=>{const e=document.getElementById('t1-stats');return e?e.innerText.replace(/\s+/g,' '):''});
 const up=async f=>{const h=await pg.$('#t1-file');await h.uploadFile(f);await pg.waitForSelector('#t1-out',{visible:true,timeout:15000});await sleep(500)};
 const sel=(id,v)=>pg.evaluate((id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},id,v);
 const val=id=>pg.$eval('#'+id,e=>e.value);
 const sameRows=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const tbl=id=>pg.evaluate(id=>[...document.querySelectorAll('#'+id+' tr')].slice(1).map(r=>[...r.children].map(c=>c.innerText.trim()).join('|')),id);
 const isRem=()=>pg.$eval('#t1-rem',e=>e.checked);
 const setRem=async b=>{if((await isRem())!==b){await pg.click('#t1-rem');await sleep(250)}};
 const fin=()=>pg.$eval('#t1-final-amt',e=>e.innerText);
 const fml=async()=>(await pg.$eval('#t1-final-formula',e=>e.innerText)).replace(/\s+/g,' ');
 const copies=()=>pg.evaluate(()=>[document.getElementById('t1-copy-line').dataset.copy,document.getElementById('t1-copy-xls').dataset.copy]);
 T(await pg.$('#t1-rem')===null?false:!(await isRem()),'「T1未賣出」勾選框存在（先上傳檔案才會出現），預設沒勾');
 // ===== A：有標題列（第 3 列）、Excel 日期格、價金優先於淨收付、沒有代號欄 =====
 // 資料手算：昨買今賣＝昇達科三 5/5 → 5 張 × 99 ＝ 495,000；長榮 昨買 10 張今賣 3 張 → 3 張 × 201 ＝ 603,000（S＝1,098,000，8 張）；欣興昨天賣、威健七今天才買 → 不算
 // T1未賣出＝威健七 3×105.6＝316,800；長榮 7 張 × 200＝1,400,000；欣興 1.5 張 × 200＝300,000；精成科 4 × 50.1＝200,400（R＝2,217,200）；÷1.3＝1,705,538 → 勾選 2,803,538
 const A_SOLD=['股票|昇達科三|5|99.00|495,000','股票|長榮|3|201.00|603,000','合計||8||1,098,000'];
 const A_REM=['股票|威健七|3|105.60|316,800','股票|長榮|7|200.00|1,400,000','股票|欣興|1.5|200.00|300,000','股票|精成科|4|50.10|200,400','合計||15.5||2,217,200'];
 const C_SOLD=['可轉債|34914|昇達科三|5|99.00|495,000','股票|2603|長榮|3|201.00|603,000','合計|||8||1,098,000'];
 const C_REM=['可轉債|30347|威健七|3|105.60|316,800','股票|2603|長榮|7|200.00|1,400,000','股票|3037|欣興|1.5|200.00|300,000','股票|6191|精成科|4|50.10|200,400','合計|||15.5||2,217,200'];
 await up(F.a);let r=await tbl('t1-table');
 T(await pg.$('#t1-rem')!==null&&!(await isRem())&&sameRows(r,A_SOLD)&&(await fin())==='1,098,000 元'&&!(await pg.$('#t1-rtable')),'xlsx（無代號欄）預設沒勾：昨買今賣 昇達科三 5 張×99＝495,000、長榮 3 張×201＝603,000，合計 1,098,000；沒有 T1未賣出表。實際：'+JSON.stringify(r)+' '+await fin());
 let s=await stats();
 T(/讀取資料列 14 列/.test(s)&&/買進列數 6 列/.test(s)&&/昨天買進的標的 5 檔/.test(s)&&/昨買今賣（今天 12\/9 有賣出） 2 檔/.test(s)&&/1 列因為/.test(s)&&!/T1未賣出（沒賣完/.test(s),'統計：讀取 14 列、昨天買進 6 列、5 檔、昨買今賣 2 檔、略過 1 列（合計列）。實際：'+s);
 T((await pg.$eval('#t1-hinfo',e=>e.innerText)).includes('第 3 列')&&(await val('t1-m-date'))==='0'&&(await val('t1-m-side'))==='2'&&(await val('t1-m-name'))==='4'&&(await val('t1-m-shares'))==='5'&&(await val('t1-m-amount'))==='8'&&(await val('t1-m-code'))==='','偵測到標題列第 3 列；日期 A、買賣 C、名稱 E、股數 F、金額 I（價金，不是淨收付 J）、代號無');
 T((await val('t1-y'))===D8&&(await val('t1-t'))===D9,'預設昨天＝12/08（第二新）、今天＝12/09（最新），不是更早的 12/05');
 let [line,xls]=await copies();
 T(line===['T5可借（12/8 買進、12/9 賣出）','','【昨買今賣：昨天買進、今天賣出】','股票 昇達科三　5 張　495,000 元','股票 長榮　3 張　603,000 元','合計　8 張　1,098,000 元','','昨買今賣合計　1,098,000 元','T5可借金額＝昨買今賣 1,098,000 ＝ 1,098,000 元'].join('\n'),'複製（LINE）沒勾：只有昨買今賣與算式。實際：'+JSON.stringify(line));
 T(xls===['昨買今賣（昨天買進、今天賣出）\t\t\t','類別\t股票名稱\t張數\t金額','股票\t昇達科三\t5\t495000','股票\t長榮\t3\t603000','合計\t\t8\t1098000','\t\t\t','昨買今賣合計\t\t\t1098000','T5可借金額\t\t\t1098000'].join('\n'),'複製（Excel）沒勾：純數字。實際：'+JSON.stringify(xls));
 await pg.click('#t1-rem');await sleep(300);r=await tbl('t1-table');const rr=await tbl('t1-rtable');
 T(await isRem()&&sameRows(r,A_SOLD)&&sameRows(rr,A_REM)&&(await fin())==='2,803,538 元'&&(await fml()).includes('昨買今賣合計 1,098,000 ＋ T1未賣出剩餘金額合計 2,217,200 ÷ 1.3')&&(await fml()).includes('＝ 1,098,000 ＋ 1,705,538 ＝ 2,803,538 元'),'勾選後立刻重算：T1未賣出 威健七 3、長榮 7、欣興 1.5（零股）、精成科 4，合計 2,217,200；÷1.3＝1,705,538；T5可借 2,803,538；算式顯示數字。實際：'+JSON.stringify(rr)+' '+await fin());
 [line,xls]=await copies();
 T(line.includes('【T1未賣出：昨天買進、今天沒賣完')&&line.includes('股票 長榮　剩 7 張　1,400,000 元')&&line.includes('股票 欣興　剩 1.5 張　300,000 元')&&line.endsWith('T1未賣出剩餘金額合計　2,217,200 元\nT5可借金額＝昨買今賣 1,098,000 ＋ T1未賣出 2,217,200 ÷ 1.3 ＝ 2,803,538 元')&&xls.includes('T1未賣出剩餘金額÷1.3\t\t\t1705538')&&xls.endsWith('T5可借金額\t\t\t2803538'),'勾選後複製（LINE／Excel）跟著變：含 T1未賣出段與 ÷1.3 算式。');
 s=await stats();T(/T1未賣出（沒賣完，不含權證） 4 檔/.test(s),'勾選後統計多一行 T1未賣出 4 檔。實際：'+s);
 await pg.click('#t1-rem');await sleep(300);
 T(!(await isRem())&&(await fin())==='1,098,000 元'&&!(await pg.$('#t1-rtable')),'取消勾選：回到 1,098,000，T1未賣出表消失');
 // 改日期：昨天 12/05、今天 12/08 → 台泥、精成科昨買但 12/08 沒賣（欣興 12/08 賣的昨天沒買）→ 昨買今賣 無、金額 0
 await sel('t1-y',D5);await sel('t1-t',D8);await sleep(300);
 T(await pg.$eval('#t1-none',e=>e.innerText.trim())==='無（昨天買進的標的，今天都沒有賣出）'&&(await fin())==='0 元','手動改日期（12/05 買、12/08 賣）立即重算：昨買今賣 無，T5可借 0 元');
 await sel('t1-y',D8);await sel('t1-t',D9);
 // 改欄位：金額改選成交價欄 G(6)：昇達科三今賣 5,000 股、金額欄＝99 → 5,000 × (99÷5,000)＝99；長榮 3,000 股、金額欄＝201 → 201
 await sel('t1-m-amount','6');await sleep(300);
 T((await fin())==='300 元','手動改金額欄位立即重算（改選成交價欄 → 99＋201＝300）。實際：'+await fin());
 await sel('t1-m-amount','8');
 // A2：舊版 .xls
 await up(F.a2);r=await tbl('t1-table');T(sameRows(r,A_SOLD),'.xls（舊格式）結果相同。實際：'+JSON.stringify(r));
 // B：沒有標題列、日期是文字、無代號
 await up(F.b);r=await tbl('t1-table');
 T(sameRows(r,A_SOLD)&&(await pg.$eval('#t1-hinfo',e=>e.innerText)).includes('沒有找到標題列')&&(await val('t1-m-date'))==='0'&&(await val('t1-m-side'))==='2'&&(await val('t1-m-name'))==='4'&&(await val('t1-m-shares'))==='5'&&(await val('t1-m-amount'))==='8','沒有標題列：用內容判斷欄位（日期 A、買賣 C、名稱 E、股數 F、金額 I），結果相同。實際：'+JSON.stringify(r));
 // C：CSV、民國日期 115/12/08、有代號（5 碼數字非 00 開頭＝可轉債）
 await up(F.c);r=await tbl('t1-table');
 T(sameRows(r,C_SOLD)&&(await val('t1-y'))===D8&&(await val('t1-t'))===D9&&(await val('t1-m-code'))==='5','CSV＋民國日期 115/12/08＋代號欄：類別（34914 可轉債、2603 股票）正確，結果相同。實際：'+JSON.stringify(r));
 await setRem(true);const cr=await tbl('t1-rtable');await setRem(false);
 T(sameRows(cr,C_REM),'CSV 勾選 T1未賣出：威健七（30347）可轉債 3 張、其餘股票。實際：'+JSON.stringify(cr));
 // D：民國數字日期 1151208、標題叫「成交日」「商品」「數量」「金額」
 await up(F.d);r=await tbl('t1-table');
 T(sameRows(r,A_SOLD)&&(await val('t1-y'))===D8,'xlsx＋民國數字日期 1151208（欄名 成交日／商品／數量／金額）：結果相同。實際：'+JSON.stringify(r));
 // 壞檔
 const bad=path.join(dir||os.tmpdir(),'bad.xlsx');fs.writeFileSync(bad,'PK\x03\x04not really a zip');
 await up(bad).catch(()=>{});await sleep(300);
 T(await pg.evaluate(()=>{const e=document.getElementById('t1-err');return e&&e.style.display!=='none'&&e.innerText.includes('讀不到這個檔案')}),'壞檔：顯示「讀不到這個檔案」，不當掉');
 // ===== E：真實格式（21 欄標題、隨機假資料）：用獨立算法對答案 =====
 {const R=genE(),O=oracleE(R);await up(F.e);await setRem(false);
  T(O.ns>=5&&O.nr>=5&&(await fin())===nfmt(O.off)&&(await tbl('t1-table')).length===O.ns+1,`真實格式：昨買今賣 ${O.ns} 檔、S＝${O.S.toLocaleString('zh-TW')}，和獨立算法相同。實際：`+await fin());
  await setRem(true);
  T((await fin())===nfmt(O.on)&&(await tbl('t1-rtable')).length===O.nr+1,`真實格式勾選：T1未賣出 ${O.nr} 檔、R＝${O.R.toLocaleString('zh-TW')}、÷1.3＝${O.Q.toLocaleString('zh-TW')}、T5可借 ${O.on.toLocaleString('zh-TW')}，和獨立算法相同。實際：`+await fin());
  T((await pg.$eval('#t1-hinfo',e=>e.innerText)).includes('第 1 列')&&(await val('t1-m-date'))==='0'&&(await val('t1-m-side'))==='4'&&(await val('t1-m-code'))==='5'&&(await val('t1-m-name'))==='6'&&(await val('t1-m-shares'))==='7'&&(await val('t1-m-amount'))==='13'&&(await val('t1-unit'))==='sh','真實格式欄位：日期 A、B/S 欄 E、代號 F、名稱 G、成交股數 H、成交價金 N（不是客戶淨收付 O）');
  const dh=await pg.evaluate(()=>[...document.querySelectorAll('#t1-dtable thead th')].map(x=>x.textContent.trim()));
  T(JSON.stringify(dh)===JSON.stringify(['成交日期','原委託','作業別','B/S','股票代號','股票名稱','成交股數','成交價格','手續費','成交價金','客戶淨收付','營業員']),'明細欄位＝Jerry 左邊那 12 欄（順序相同）：'+dh.join(','));
  const ls=new Set();const m=new Map();for(const x of R)m.set(x.code,m.get(x.code)||{b:0,s:0}),x.d===D8&&x.buy&&(m.get(x.code).b+=1),x.d===D9&&!x.buy&&(m.get(x.code).s+=1);
  const nD=R.filter(x=>m.get(x.code).b>0&&m.get(x.code).s>0&&((x.d===D8&&x.buy)||(x.d===D9&&!x.buy))).length;
  const drows=await pg.evaluate(()=>[...document.querySelectorAll('#t1-dtable tbody tr')].map(r=>[...r.children].map(c=>c.textContent.trim())));
  T(drows.length===nD&&drows.every(x=>(x[0]==='115/12/08'&&x[3]==='買進')||(x[0]==='115/12/09'&&x[3]==='賣出')),`昨買今賣明細 ${nD} 筆：都是昨天買進或今天賣出，沒有合計列；股票代號不加千分位`);
  await setRem(false)}
 // ===== K：新規則完整測試（有標題列 khead／沒有標題列 kpos），全部假資料、手算 =====
 for(const[tag2,fk,etf]of[['有標題列（真實 21 欄）',F.khead,'00878'],['沒有標題列（23 欄、單檔兩天、數字代號、尾端合計列）',F.kpos,'878']]){
  await up(fk);await setRem(false);
  const hi=await pg.$eval('#t1-hinfo',e=>e.innerText),isPos=fk===F.kpos;
  T(isPos?hi.includes('沒有標題列：偵測到券商固定格式'):hi.includes('第 1 列'),tag2+'：欄位偵測。實際：'+hi.slice(0,40));
  T((await val('t1-y'))===D8&&(await val('t1-t'))===D9,tag2+'：昨天 12/08、今天 12/09');
  let a=await tbl('t1-table');
  T(sameRows(a,kSold(etf))&&(await fin())===K_OFF&&!(await pg.$('#t1-rtable'))&&!(await isRem()),tag2+'：沒勾 → 昨買今賣 8 檔：5/5（台積 550,000、64購01 80,800）、5/4（鴻海 4 張＝今賣全額 240,000、5A購02 150 張 45,000）、5/7（聯發 5 張×均價 211.1429＝1,055,714；54購01 20 張×0.4＝8,000）、ETF、CB；合計 287 張 2,131,514＝T5可借。實際：'+JSON.stringify(a)+' '+await fin());
  T((await fml()).replace(/\s+/g,' ')==='＝ 昨買今賣合計 2,131,514','沒勾：算式只有昨買今賣合計。實際：'+await fml());
  const cat=await pg.evaluate(()=>[...document.querySelectorAll('#t1-table tbody tr')].slice(0,8).map(r=>r.children[0].innerText.trim()));
  T(JSON.stringify(cat)===JSON.stringify(['股票','股票','股票','股票','可轉債','權證','權證','權證']),tag2+'：類別欄 股票×4（含 ETF）、可轉債、權證×3。實際：'+cat.join(','));
  let [l1,x1]=await copies();
  T(l1===kLine(etf,false),tag2+'：複製（LINE）沒勾。實際：'+JSON.stringify(l1));
  T(x1===kXls(etf,false),tag2+'：複製（Excel）沒勾。實際：'+JSON.stringify(x1));
  const st1=await stats();
  T(/昨天買進的標的 11 檔/.test(st1)&&/昨買今賣（今天 12\/9 有賣出） 8 檔/.test(st1)&&(isPos?/讀取資料列 35 列/.test(st1)&&/11 列因為/.test(st1):/讀取資料列 24 列/.test(st1)),tag2+'：統計 昨天買進 11 檔、昨買今賣 8 檔'+(isPos?'、讀取 35 列、略過 11 列（合計／雜列）':'、讀取 24 列')+'。實際：'+st1);
  // 勾選
  await pg.click('#t1-rem');await sleep(300);
  a=await tbl('t1-table');const b=await tbl('t1-rtable');
  T(sameRows(a,kSold(etf))&&sameRows(b,kRem(etf))&&(await fin())===K_ON,tag2+'：勾選 → T1未賣出 5 檔（鴻海剩 1 張×50、泥 3 張×40.5、ETF 8 張×22、可轉一 1 張×105.5、可轉二 1 張×100；賣完的台積、聯發與權證不列）合計 553,000；÷1.3＝425,385；T5可借 2,556,899。實際：'+JSON.stringify(b)+' '+await fin());
  T((await fml())==='＝ 昨買今賣合計 2,131,514 ＋ T1未賣出剩餘金額合計 553,000 ÷ 1.3 ＝ 2,131,514 ＋ 425,385 ＝ 2,556,899 元','勾選：算式顯示數字。實際：'+await fml());
  [l1,x1]=await copies();
  T(l1===kLine(etf,true),tag2+'：複製（LINE）勾選。實際：'+JSON.stringify(l1));
  T(x1===kXls(etf,true),tag2+'：複製（Excel）勾選。實際：'+JSON.stringify(x1));
  T(/T1未賣出（沒賣完，不含權證） 5 檔/.test(await stats()),tag2+'：勾選後統計多 T1未賣出 5 檔');
  // 明細
  const dh=await pg.evaluate(()=>[...document.querySelectorAll('#t1-dtable thead th')].map(x=>x.textContent.trim()));
  const dn=await pg.evaluate(()=>document.querySelectorAll('#t1-dtable tbody tr').length),rn=await pg.evaluate(()=>document.querySelectorAll('#t1-rdtable tbody tr').length);
  T((isPos?dh.length===14&&dh[1]==='帳號'&&dh[2]==='客戶姓名':dh.length===12&&dh[4]==='股票代號')&&dn===18&&rn===6,tag2+'：明細 昨買今賣 18 筆（昨買 8＋今賣 10）、T1未賣出 6 筆（昨買）；'+(isPos?'帶帳號、客戶姓名（只在折疊明細）':'12 欄')+'。實際：'+dh.length+'欄 '+dn+' '+rn);
  const ci=dh.indexOf('股票代號'),wc=await pg.evaluate(ci=>[...document.querySelectorAll('#t1-dtable tbody tr')].map(r=>r.children[ci].textContent.trim()),ci);
  T(wc.includes('030011')&&wc.includes('030002')&&!wc.includes('30011')&&wc.includes(etf),tag2+'：數字代號的權證補回開頭 0（030011），ETF 原樣（'+etf+'）');
  // 下載（勾選）
  const dlb=async()=>{await pg.evaluate(()=>{window.__blob=null;if(!window.__o){window.__o=URL.createObjectURL;URL.createObjectURL=b=>{window.__blob=b;return window.__o.call(URL,b)}}});await pg.click('#t1-dl');await sleep(500);
   const b64=await pg.evaluate(()=>new Promise(res=>{if(!window.__blob)return res(null);const f=new FileReader();f.onload=()=>res(f.result.split(',')[1]);f.readAsDataURL(window.__blob)}));return b64?XLSX.read(Buffer.from(b64,'base64'),{type:'buffer'}):null};
  let wb=await dlb();
  if(!wb)T(false,tag2+'：下載失敗');else{
   T(JSON.stringify(wb.SheetNames)==='["T5可借","昨買今賣明細","工作表2"]',tag2+'：下載（勾選）三張：T5可借、昨買今賣明細、工作表2。實際：'+JSON.stringify(wb.SheetNames));
   const S=XLSX.utils.sheet_to_json(wb.Sheets['T5可借'],{header:1,defval:''}),ks=['股票','可轉債','權證'];
   const tr=S.filter(x=>ks.includes(x[0])).map(x=>[x[0],String(x[1]),x[2],x[3],x[4],x[5]].join('|'));
   const E=kSold(etf).concat(kRem(etf)).filter(x=>!x.startsWith('合計')).map(x=>{const p=x.split('|');return [p[0],p[1],p[2],p[3],Number(p[4].replace(/,/g,'')),Number(p[5].replace(/,/g,''))].join('|')});
   T(JSON.stringify(tr)===JSON.stringify(E),tag2+'：T5可借工作表的兩張表（昨買今賣 8 列、T1未賣出 5 列：類別／代號／名稱／張數／均價／金額）和手算相同。實際：'+JSON.stringify(tr));
   const g=l=>{const x=S.find(y=>String(y[0]).startsWith(l));return x?x[5]:null};
   T(g('昨買今賣合計')===2131514&&g('T1未賣出剩餘金額合計')===553000&&g('T1未賣出剩餘金額 ÷')===425385&&g('T5可借金額')===2556899,tag2+'：T5可借工作表金額彙總 2,131,514／553,000／425,385／2,556,899');
   const D=XLSX.utils.sheet_to_json(wb.Sheets['昨買今賣明細'],{header:1,defval:''});
   T(D.length===19,tag2+'：昨買今賣明細工作表 18 列＋標題');
   const A1=XLSX.utils.sheet_to_json(wb.Sheets['工作表2'],{header:1,defval:''}),w=dh.length,tl=A1[7];
   T(A1.length===8&&A1[0][w+1]==='股票代號'&&A1[0][w+3]==='剩餘股數'&&A1[1][w+1]===2317&&A1[1][w+3]===1000&&A1[6][w+1]==='合計'&&A1[6][w+3]===14000&&tl[0]==='合計'&&tl[dh.indexOf('成交股數')]===21000&&tl[dh.indexOf('成交價金')]===902500,tag2+'：工作表2（勾選才有）：左邊 T1未賣出標的昨天買進明細 6 筆＋合計（成交股數 21,000、成交價金 902,500），右邊 股票代號／股票名稱／剩餘股數 5 檔＋合計 14,000 股')}
  await pg.click('#t1-rem');await sleep(300);wb=await dlb();
  T(wb&&JSON.stringify(wb.SheetNames)==='["T5可借","昨買今賣明細"]'&&(()=>{const S=XLSX.utils.sheet_to_json(wb.Sheets['T5可借'],{header:1,defval:''});const x=S.find(y=>String(y[0]).startsWith('T5可借金額'));return x&&x[5]===2131514&&!S.some(y=>String(y[0]).startsWith('T1未賣出'))})(),tag2+'：沒勾下載：只有 T5可借（金額 2,131,514、沒有 T1未賣出）＋昨買今賣明細');
  // 瀏覽器結果 ＝ node 核心
  const Xn=XLSX.readFile(fk),rowsN=XLSX.utils.sheet_to_json(Xn.Sheets[Xn.SheetNames[0]],{header:1,raw:true,defval:''});
  const N0=T1N.run([{rows:rowsN}],{t1:false}),N1=T1N.run([{rows:rowsN}],{t1:true});
  T(nfmt(N0.res.t5.final)===K_OFF&&nfmt(N1.res.t5.final)===K_ON&&N1.res.t5.finalOff===2131514&&N1.res.t5.finalOn===2556899&&N0.y===D8&&N0.t===D9,tag2+'：node 核心 T1.run() 兩種結果 ＝ 瀏覽器頁面（'+K_OFF+' / '+K_ON+'）')}
 // 只有一天
 await up(F.kpos1);
 {const od=await pg.evaluate(()=>{const e=document.getElementById('t1-oneday');return e?e.innerText.trim():''});
  T(od==='檔案裡只有 2026/12/09 一天，請再放入前一個交易日的檔案。','只有一天的檔案：顯示「檔案裡只有 2026/12/09 一天，請再放入前一個交易日的檔案。」實際：'+od)}
 // 回到無標題檔，勾選 T1未賣出，截圖
 await up(F.kpos);await setRem(true);
 if(shotPath){await pg.evaluate(()=>{document.getElementById('t1-out').scrollIntoView()});await sleep(400);await pg.screenshot({path:shotPath+'.card.png'});await pg.evaluate(()=>{const d=document.getElementById('t1-detail');if(d)d.open=true});const vp=pg.viewport();await pg.setViewport({...vp,height:2200});await sleep(300);if(process.env.DBG)console.log(await pg.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.getElementById('sheet-body').scrollWidth,document.getElementById('t1-root').offsetWidth,document.getElementById('t1-detail').offsetWidth,visualViewport.scale].join(',')));await pg.evaluate(()=>{document.getElementById('sheet-body').scrollTop=0});await sleep(300);await pg.screenshot({path:shotPath,fullPage:false});await pg.setViewport(vp)}
}
module.exports={runT1,openCard,fixtures,ROWS,genE,genK};
// 單獨跑明文（手機尺寸）
if(require.main===module){(async()=>{
 const pp=require(M+'/puppeteer-core');const[file,shot]=process.argv.slice(2);let fail=0;
 const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 const b=await pp.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']});
 const pg=await b.newPage();await pg.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const errs=[],reqs=[];pg.on('pageerror',e=>errs.push(String(e)));pg.on('request',q=>{if(!q.url().startsWith('file:')&&!q.url().startsWith('data:')&&!q.url().startsWith('blob:'))reqs.push(q.url())});
 await pg.goto('file://'+path.resolve(file));await pg.waitForSelector('#tabs');await sleep(500);
 await pg.type('#q','T+5 錄音範例');await sleep(2000);
 await pg.evaluate(()=>{const e=[...document.querySelectorAll('#view button,#view a,#view [role=button],#view [tabindex]')].filter(x=>x.textContent.includes('T+5 錄音範例')&&x.offsetParent).sort((a,b)=>a.textContent.length-b.textContent.length)[0];e&&e.click()});await sleep(800);
 await runT1(pg,ok,'plain',shot,'/tmp/t1fix');
 ok(errs.length===0,'沒有 JS 錯誤 '+errs.join(';').slice(0,300));
 ok(reqs.length===0,'沒有任何對外網路請求 '+reqs.join(',').slice(0,200));
 await b.close();console.log(fail?'失敗 '+fail:'全部通過');process.exit(fail?1:0)})()}
