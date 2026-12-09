// T+1 未賣出篩選的測試（假資料）：產生 xlsx/xls/csv 測試檔 → 上傳 → 檢查結果。
// 被 verify.js 呼叫；也可單獨跑明文：node tools/t1test.js <明文.html> [截圖路徑]
// 需要 puppeteer-core、xlsx（預設 /workspace/.hbtools/node_modules；xlsx 不在就 SKIP 上傳測試）
const fs=require('fs'),path=require('path'),os=require('os');
const M=process.env.HB_NODE_MODULES||'/workspace/.hbtools/node_modules';
let XLSX=null;try{XLSX=require(M+'/xlsx')}catch{}
const sleep=t=>new Promise(r=>setTimeout(r,t));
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
 return F}
// E：Jerry 的真實格式（21 欄標題、B/S、數字代號、民國日期字串、工作表1）的假資料：昨天 74 列、今天 35 列
const HE=['成交日期','委託書號','原委託','作業別','B/S','股票代號','股票名稱','成交股數','成交價格','手續費','證交稅','證所稅','債息','成交價金','客戶淨收付','營業員','保證金/融資金','擔保品','利息','二代健保','券手續費'];
function genE(){let seed=20261208;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
 const N=30,stock=i=>[17000+i*7,'測試購'+String(i+1).padStart(2,'0')];const rows=[];
 const add=(d,n,pBuy)=>{for(let k=0;k<n;k++){const [c,nm]=stock(Math.floor(rnd()*N)),buy=rnd()<pBuy,sh=(1+Math.floor(rnd()*9))*1000,px=Math.round((.2+rnd()*2.8)*100)/100,amt=Math.round(sh*px);
  rows.push({d,code:c,name:nm,buy,sh,px,amt,cells:[roc(d,'/'),'A'+String(rows.length).padStart(4,'0'),'O'+(rows.length%9),'現股',buy?'買進':'賣出',c,nm,sh,px,Math.round(amt*.001425),buy?0:Math.round(amt*.003),0,0,amt,buy?-amt-Math.round(amt*.001425):amt-Math.round(amt*.0045),'9A12',0,0,0,0,0]})}};
 add(D8,74,.7);add(D9,35,.4);return rows}
function expectE(R){const sold=new Set(R.filter(r=>r.d===D9&&!r.buy).map(r=>r.code)),m=new Map();let n=0;
 for(const r of R){if(r.d!==D8||!r.buy||sold.has(r.code))continue;n++;const g=m.get(r.code)||{code:r.code,name:r.name,sh:0,amt:0};g.sh+=r.sh;g.amt+=r.amt;m.set(r.code,g)}
 const L=[...m.values()],f=x=>Number((x/1000).toFixed(3)).toLocaleString('zh-TW',{maximumFractionDigits:3});
 return{list:L,detailN:n,rows:L.map(g=>`${g.code}|${g.name}|${f(g.sh)}|${g.amt.toLocaleString('zh-TW')}`).concat([`合計||${f(L.reduce((a,g)=>a+g.sh,0))}|${L.reduce((a,g)=>a+g.amt,0).toLocaleString('zh-TW')}`]),totSh:L.reduce((a,g)=>a+g.sh,0),totAmt:L.reduce((a,g)=>a+g.amt,0)}}
const EXP_NAMES=['威健七|3|316,800','欣興|1.5|300,000','精成科|4|200,400','合計|8.5|817,200'];
async function openCard(pg,q){
 await pg.evaluate(()=>{const c=document.getElementById('close');c&&c.click()});await sleep(300);
 await pg.evaluate(()=>{const e=document.getElementById('q');e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))});await sleep(600);
 await pg.type('#q',q);await sleep(2000);
 await pg.evaluate(q=>{const e=[...document.querySelectorAll('#view button,#view a,#view [role=button],#view [tabindex]')].filter(x=>x.textContent.includes(q)&&x.offsetParent).sort((a,b)=>a.textContent.length-b.textContent.length)[0];e&&e.click()},q);await sleep(800)}
async function runT1(pg,ok,tag,shotPath,dir){
 const T=(n,m)=>ok(n,`[${tag}] T+1 未賣出：${m}`);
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
 T(JSON.stringify(titles)===JSON.stringify(['T+5 借貸作業','T+5 錄音範例（T+1 已賣出、交割款不足）','T+1 未賣出篩選（昨天買進、今天沒賣出）','T+5 與 T+0 差異（買超借、賣超借）']),'營業員 › 台股 › T+5 清單順序：借貸作業、錄音範例、T+1 未賣出篩選（新）、T+5 與 T+0 差異。實際：'+titles.join(' / '));
 if(shotPath){await pg.evaluate(()=>{document.querySelector('.topic[data-key="s-tw|T+5"]').scrollIntoView()});await sleep(500);await pg.evaluate(()=>window.scrollBy(0,-210));await sleep(300);await pg.screenshot({path:shotPath+'.list.png'})}
 await openCard(pg,'T+1 未賣出篩選');
 const hasTool=await pg.$('#t1-file');T(!!hasTool,'獨立卡片「T+1 未賣出篩選」可開啟');if(!hasTool)return;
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
 // A：有標題列（第 3 列）、Excel 日期格、價金優先於淨收付
 await up(F.a);let r=await rowsTxt();
 T(sameRows(r,EXP_NAMES),'xlsx：列出 威健七 3 張 316,800、欣興 1.5 張（零股）300,000、精成科 4 張 200,400，合計 8.5 張 817,200；昇達科三（全賣）、長榮（賣一部分）不列。實際：'+JSON.stringify(r));
 let s=await stats();
 T(/讀取資料列 14 列/.test(s)&&/12\/8\）?買進列數 6 列/.test(s.replace('（12/8）','（12/8）'))&&/昨天買進的股票 5 檔/.test(s)&&/列出（今天 12\/9 沒賣出） 3 檔/.test(s)&&/1 列因為/.test(s),'xlsx：統計 讀取 14 列、昨天買進 6 列、5 檔、列出 3 檔、略過 1 列（合計列）。實際：'+s);
 T((await pg.$eval('#t1-hinfo',e=>e.innerText)).includes('第 3 列')&&(await val('t1-m-date'))==='0'&&(await val('t1-m-side'))==='2'&&(await val('t1-m-name'))==='4'&&(await val('t1-m-shares'))==='5'&&(await val('t1-m-amount'))==='8'&&(await val('t1-m-code'))==='','xlsx：偵測到標題列第 3 列；日期 A、買賣 C、名稱 E、股數 F、金額 I（價金，不是淨收付 J）、代號無');
 T((await val('t1-y'))==D8&&(await val('t1-t'))===D9,'預設昨天＝12/08（第二新）、今天＝12/09（最新），不是更早的 12/05');
 const line=await pg.$eval('#t1-copy-line',e=>e.dataset.copy),xls=await pg.$eval('#t1-copy-xls',e=>e.dataset.copy);
 T(line.split('\n')[0]==='T+1 未賣出（12/8 買進、12/9 沒賣出）'&&line.includes('威健七　3 張　316,800 元')&&line.includes('欣興　1.5 張　300,000 元')&&line.endsWith('合計　8.5 張　817,200 元'),'複製（LINE）文字格式');
 T(xls==='股票名稱\t張數\t成交價金\n威健七\t3\t316800\n欣興\t1.5\t300000\n精成科\t4\t200400\n合計\t8.5\t817200','複製（Excel）為 Tab 分隔、純數字');
 // 改日期：昨天 12/05、今天 12/08 → 台泥、精成科（欣興只賣了 12/08 的，但昨天是 12/05 沒買）
 await sel('t1-y',D5);await sel('t1-t',D8);await sleep(300);r=await rowsTxt();
 T(sameRows(r,['台泥|1|60,000','精成科|1|49,000','合計|2|109,000']),'手動改日期（12/05 買、12/08 沒賣）立即重算。實際：'+JSON.stringify(r));
 await sel('t1-y',D8);await sel('t1-t',D9);
 // 改欄位：金額改選成交價欄 G(6)
 await sel('t1-m-amount','6');await sleep(300);r=await rowsTxt();
 T(r[0]==='威健七|3|211'&&r[r.length-1].startsWith('合計|8.5|'),'手動改金額欄位立即重算（改選成交價欄 → 威健七 211）。實際：'+JSON.stringify(r[0]));
 await sel('t1-m-amount','8');
 // A2：舊版 .xls
 await up(F.a2);r=await rowsTxt();T(sameRows(r,EXP_NAMES),'.xls（舊格式）結果相同。實際：'+JSON.stringify(r));
 // B：沒有標題列、日期是文字
 await up(F.b);r=await rowsTxt();
 T(sameRows(r,EXP_NAMES),'沒有標題列：用內容判斷欄位，結果相同。實際：'+JSON.stringify(r));
 T((await pg.$eval('#t1-hinfo',e=>e.innerText)).includes('沒有找到標題列')&&(await val('t1-m-date'))==='0'&&(await val('t1-m-side'))==='2'&&(await val('t1-m-name'))==='4'&&(await val('t1-m-shares'))==='5'&&(await val('t1-m-amount'))==='8','沒有標題列：日期 A、買賣 C、名稱 E、股數 F、金額 I（股數×成交價＝金額判斷）');
 // C：CSV、民國日期 115/12/08、代號
 await up(F.c);r=await rowsTxt();
 T(sameRows(r,['30347|威健七|3|316,800','3037|欣興|1.5|300,000','6191|精成科|4|200,400','合計||8.5|817,200']),'CSV＋民國日期 115/12/08＋代號欄：結果相同。實際：'+JSON.stringify(r));
 T((await val('t1-y'))===D8&&(await val('t1-t'))===D9&&(await val('t1-m-code'))==='5','CSV：民國日期正確換算成 2026-12-08／12-09，代號欄對應到 F');
 // D：民國數字日期 1151208、標題叫「成交日」「商品」「數量」「金額」
 await up(F.d);r=await rowsTxt();
 T(sameRows(r,EXP_NAMES)&&(await val('t1-y'))===D8,'xlsx＋民國數字日期 1151208（欄名 成交日／商品／數量／金額）：結果相同。實際：'+JSON.stringify(r));
 // 壞檔
 const bad=path.join(dir||os.tmpdir(),'bad.xlsx');fs.writeFileSync(bad,'PK\x03\x04not really a zip');
 await up(bad).catch(()=>{});await sleep(300);
 T(await pg.evaluate(()=>{const e=document.getElementById('t1-err');return e&&e.style.display!=='none'&&e.innerText.includes('讀不到這個檔案')}),'壞檔：顯示「讀不到這個檔案」，不當掉');
 // E：真實格式（21 欄標題）
 {const R=genE(),E=expectE(R);await up(F.e);const r=await rowsTxt();
  T(E.list.length>=5&&sameRows(r,E.rows),`真實格式（21 欄、B/S、數字代號、民國日期字串）：摘要 ${E.list.length} 檔、合計 ${E.totSh} 股、價金 ${E.totAmt.toLocaleString('zh-TW')} 與獨立計算相同。實際筆數：`+r.length);
  T((await pg.$eval('#t1-hinfo',e=>e.innerText)).includes('第 1 列')&&(await val('t1-m-date'))==='0'&&(await val('t1-m-side'))==='4'&&(await val('t1-m-code'))==='5'&&(await val('t1-m-name'))==='6'&&(await val('t1-m-shares'))==='7'&&(await val('t1-m-amount'))==='13'&&(await val('t1-unit'))==='sh','真實格式欄位：日期 A、B/S 欄 E、代號 F、名稱 G、成交股數 H、成交價金 N（不是客戶淨收付 O）');
  T((await val('t1-y'))===D8&&(await val('t1-t'))===D9,'真實格式：民國日期字串 115/12/08、115/12/09 → 昨天 12/08、今天 12/09');
  const dh=await pg.evaluate(()=>[...document.querySelectorAll('#t1-dtable thead th')].map(x=>x.textContent.trim()));
  T(JSON.stringify(dh)===JSON.stringify(['成交日期','原委託','作業別','B/S','股票代號','股票名稱','成交股數','成交價格','手續費','成交價金','客戶淨收付','營業員']),'明細欄位＝Jerry 左邊那 12 欄（順序相同）：'+dh.join(','));
  const dr=await pg.evaluate(()=>[...document.querySelectorAll('#t1-dtable tbody tr')].map(r=>[...r.children].map(c=>c.textContent.trim())));
  T(dr.length===E.detailN+1&&dr.slice(0,-1).every(x=>x[0]==='115/12/08'&&x[3]==='買進'&&/^\d{5}$/.test(x[4]))&&dr[dr.length-1][0]==='合計'&&dr[dr.length-1][6]===E.totSh.toLocaleString('zh-TW')&&dr[dr.length-1][9]===E.totAmt.toLocaleString('zh-TW'),`明細 ${E.detailN} 筆都是昨天買進；股票代號不加千分位；合計列 成交股數 ${E.totSh}、成交價金 ${E.totAmt}`);
  // 下載 Excel
  await pg.evaluate(()=>{window.__blob=null;const o=URL.createObjectURL;URL.createObjectURL=b=>{window.__blob=b;return o.call(URL,b)}});
  await pg.click('#t1-dl');await sleep(500);
  const b64=await pg.evaluate(()=>new Promise(res=>{if(!window.__blob)return res(null);const f=new FileReader();f.onload=()=>res(f.result.split(',')[1]);f.readAsDataURL(window.__blob)}));
  T(!!b64,'按「下載 Excel」會產生檔案');
  if(b64){const wb=XLSX.read(Buffer.from(b64,'base64'),{type:'buffer'}),ws=wb.Sheets[wb.SheetNames[0]],A=XLSX.utils.sheet_to_json(ws,{header:1,defval:''});
   T(wb.SheetNames[0]==='工作表2'&&JSON.stringify(A[0].slice(0,12))===JSON.stringify(dh)&&A[0][12]===''&&JSON.stringify(A[0].slice(13,16))===JSON.stringify(['股票代號','股票名稱','成交股數']),'Excel：工作表2；左邊 12 欄明細標題、空一欄、右邊 股票代號／股票名稱／成交股數');
   const tl=A[E.detailN+1];T(tl[0]==='合計'&&tl[6]===E.totSh&&tl[9]===E.totAmt&&A.slice(1,E.detailN+1).every(x=>x[3]==='買進'&&typeof x[5]==='number'||x[4]!==''),'Excel：明細 '+E.detailN+' 列＋合計列（成交股數 '+E.totSh+'、成交價金 '+E.totAmt+'）');
   const rs=A.slice(1,E.list.length+1).map(x=>[x[13],x[14],x[15]]);
   T(JSON.stringify(rs)===JSON.stringify(E.list.map(g=>[g.code,g.name,g.sh]))&&A[E.list.length+1][13]==='合計'&&A[E.list.length+1][15]===E.totSh,'Excel：右邊摘要 '+E.list.length+' 檔（代號為數字）＋合計 成交股數 '+E.totSh)}
 }
 // 回到正常檔，截圖
 await up(F.e);
 if(shotPath){await pg.evaluate(()=>{document.getElementById('t1-out').scrollIntoView()});await sleep(400);await pg.screenshot({path:shotPath+'.card.png'});await pg.evaluate(()=>{const d=document.getElementById('t1-detail');if(d)d.open=true});const vp=pg.viewport();await pg.setViewport({...vp,height:2200});await sleep(300);if(process.env.DBG)console.log(await pg.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.getElementById('sheet-body').scrollWidth,document.getElementById('t1-root').offsetWidth,document.getElementById('t1-detail').offsetWidth,visualViewport.scale].join(',')));await pg.evaluate(()=>{document.getElementById('sheet-body').scrollTop=0});await sleep(300);await pg.screenshot({path:shotPath,fullPage:false});await pg.setViewport(vp)}
}
module.exports={runT1,openCard,fixtures,ROWS,genE,expectE};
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
