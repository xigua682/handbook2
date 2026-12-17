// 用無頭 Chrome 驗證加密後的百寶袋：密碼解鎖、截圖比對、T+5 錄音範例計算（含負數）、T+1 未賣出篩選（tools/t1test.js）。
// 用法: node tools/verify.js <candidate.html> <reference.html> <shots_dir>
// 需要: HANDBOOK2_PASSWORD 環境變數；puppeteer-core/pngjs/pixelmatch（預設 /workspace/.hbtools/node_modules）
const M=process.env.HB_NODE_MODULES||'/workspace/.hbtools/node_modules';
const pp=require(M+'/puppeteer-core'),{PNG}=require(M+'/pngjs'),pm=require(M+'/pixelmatch'),fs=require('fs'),path=require('path');
const [cand,ref,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const pw=process.env.HANDBOOK2_PASSWORD;if(!pw){console.error('HANDBOOK2_PASSWORD 未設定');process.exit(2)}
const sleep=t=>new Promise(r=>setTimeout(r,t));let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
async function run(browser,file,tag){const ctx=await browser.createBrowserContext();const pg=await ctx.newPage();
 await pg.setViewport({width:1200,height:900});const errs=[];pg.on('pageerror',e=>errs.push(String(e)));const reqs=[];pg.on('request',q=>{const u=q.url();if(!/^(file|data|blob|about):/.test(u))reqs.push(u)});
 await pg.goto('file://'+path.resolve(file));await pg.waitForSelector('input[type=password]');
 await pg.type('input[type=password]',pw);await pg.keyboard.press('Enter');
 await pg.waitForSelector('#tabs',{timeout:30000});await sleep(800);
 const shots={};const shot=async n=>{const f=`${out}/${tag}_${n}.png`;await pg.screenshot({path:f,fullPage:true});shots[n]=f};
 await shot('home');
 const clickText=async(sel,txt)=>pg.evaluate((s,t)=>{const e=[...document.querySelectorAll(s)].find(x=>x.textContent.includes(t));if(e){e.click();return true}return false},sel,txt);
 await clickText('button.tab','營業員');await sleep(500);await shot('sales');
 await pg.evaluate(()=>{const e=[...document.querySelectorAll('button.sec-head')].find(x=>x.textContent.includes('台股')&&x.offsetParent);e&&e.click()});await sleep(500);await shot('sales_tw');
 await pg.type('#q','T+5 錄音範例');await sleep(2000);await shot('search');
 const opened=await pg.evaluate(()=>{const e=[...document.querySelectorAll('#view button,#view a,#view [role=button],#view [tabindex]')].filter(x=>x.textContent.includes('T+5 錄音範例')&&x.offsetParent).sort((a,b)=>a.textContent.length-b.textContent.length)[0];if(!e)return false;e.click();return true});
 await sleep(800);
 const has=await pg.$('#t5r-cyc');ok(opened&&!!has,`[${tag}] 打開 T+5 錄音範例卡片`);
 const r={tag,shots,errs,reqs};
 if(has){const set=async(id,v)=>{await pg.evaluate((id,v)=>{const e=document.getElementById(id);if(!e)return;e.value=v;e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}))},id,v)};const txt=()=>pg.evaluate(()=>{const e=document.getElementById('t5r-text');return e?e.innerText:document.getElementById('sheet-body').innerText});
  await set('t5r-dT','1027');await set('t5r-buy','15,095,987');await set('t5r-short','14,990,667');await set('t5r-stock','2454');await set('t5r-lots','4');await set('t5r-loan','15,080,000');await set('t5r-side','sell');await set('t5r-net','33,674,289');await sleep(300);await shot('t5_off');r.off=await txt();
  await pg.click('#t5r-cyc');await sleep(400);await shot('t5_on');r.jerry=await txt();
  await set('t5r-loan','640,000');await set('t5r-side','buy');await set('t5r-net','2,042,910');await sleep(400);await shot('t5_buy');r.pos=await txt();
  await set('t5r-side','sell');await set('t5r-net','242,973');await sleep(400);await shot('t5_neg');r.neg=await txt();
  await set('t5r-net','1,000,000');await sleep(400);r.sellpos=await txt();
  if(await pg.$('#t5r-cadv')){await set('t5r-cadv','500,000');await sleep(300);r.ovr=await pg.$eval('#t5r-cfee',e=>e.value);
   await set('t5r-cadv','');await sleep(300);r.clr=await pg.$eval('#t5r-cadv',e=>e.value);}
  if(tag==='new')await pg.click('#t5r-def');else await pg.click('#t5r-cyc');await sleep(300);await set('t5r-dT','1030');await set('t5r-buy','9,143,594');await set('t5r-short','4,878,124');await set('t5r-loan','5,000,000');await set('t5r-side','sell');await set('t5r-net','1,721,814');await sleep(400);await shot('t5_j_off');r.joff=await txt();
  await set('t5r-fee','4,000');await sleep(300);r.jfee=await txt();await set('t5r-fee','');await sleep(300);r.jfeeclr=await pg.evaluate(()=>{const e=document.getElementById('t5r-fee');return e?e.value:null});
  await pg.click('#t5r-cyc');await sleep(400);await shot('t5_j_on');r.jon=await txt();
  if(tag==='new'){
  r.jonfee=await pg.evaluate(()=>document.getElementById('sheet-body').innerText);
  await pg.evaluate(()=>{const e=document.getElementById('t5r-unsold');e.click()});await sleep(300);
  r.unsShown=await pg.evaluate(()=>{const e=document.getElementById('t5r-unsold-f')||document.getElementById('t5r-unsold').closest('label');const f=document.getElementById('t5r-unsold');const lab=f.closest('details').querySelector('#t5r-unsold')&&document.getElementById('t5r-unsoldinput');return null});
  r.unsField=await pg.evaluate(()=>{const e=document.getElementById('t5r-unsoldf');return e?{hidden:e.closest('label').hidden,label:e.closest('label').textContent}:'missing'});
  await set('t5r-unsoldf','測試股 3 張');await sleep(300);r.uns=await txt();
  await pg.evaluate(()=>{document.getElementById('t5r-def').click()});await sleep(300);
  r.unsOff=await txt();r.unsHidden=await pg.evaluate(()=>document.getElementById('t5r-unsoldf').closest('label').hidden);
  r.hdr=await pg.evaluate(()=>{const sm=document.querySelector('#sheet-body details.fr-form>summary');return sm?[...sm.querySelectorAll('input[type=checkbox]')].map(x=>x.id+(x.checked?'*':'')).join(','):''});await pg.screenshot({path:'/tmp/t5_'+tag+'_jon_full.png',fullPage:true});
   const mode=async id=>{await pg.evaluate(id=>{document.getElementById(id).click()},id);await sleep(300)};
   const st=()=>pg.evaluate(()=>{const vis=id=>{const e=document.getElementById(id);if(!e)return null;const l=e.closest('label')||e;return !l.hidden&&l.offsetParent!==null};
    const sm=document.querySelector('#sheet-body details.fr-form>summary');
    return {chk:[...sm.querySelectorAll('input[type=checkbox]')].filter(x=>x.checked).map(x=>x.id).join(','),open:sm.parentElement.open,
     name:vis('t5r-name'),acct:vis('t5r-acct'),dT:vis('t5r-dT'),loan:vis('t5r-loan'),fee:vis('t5r-fee'),side:vis('t5r-side'),net:vis('t5r-net'),unsoldf:vis('t5r-unsoldf'),
     uad:vis('t5r-uad'),upd:vis('t5r-upd'),un:vis('t5r-un'),ush:vis('t5r-ush'),usn:vis('t5r-usn'),usa:vis('t5r-usa'),
     outs:document.querySelectorAll('#sheet-body .c-out').length,cybox:vis('t5r-cadv'),text:document.getElementById('t5r-text').innerText}});
   r.m0=await st();
   await mode('t5r-us');r.mBlank=await st();
   await set('t5r-uad','1218');await sleep(200);r.mFri=await pg.$eval('#t5r-text',e=>e.innerText);
   await set('t5r-uad','1216');await set('t5r-un','3');await set('t5r-ush','12000');await set('t5r-usn','2');await set('t5r-usa','850000');await sleep(300);r.mUd=await st();
   await set('t5r-upd','1221');await sleep(200);r.mOvr=await pg.$eval('#t5r-text',e=>e.innerText);
   await pg.evaluate(()=>{[...document.querySelectorAll('#sheet-body button')].find(b=>b.textContent.trim()==='清空欄位').click()});await sleep(300);
   r.mClr=await pg.evaluate(()=>['t5r-name','t5r-uad','t5r-upd','t5r-un','t5r-ush','t5r-usn','t5r-usa'].map(id=>document.getElementById(id).value).join('|'));r.mClrTxt=await pg.$eval('#t5r-text',e=>e.innerText);
   await mode('t5r-cyc');r.mCyc=await st();
   await mode('t5r-def');r.mDef=await st();
   await mode('t5r-def');r.mDef2=await st();
  }
  if(tag==='new')await require('./t1test.js').runT1(pg,ok,tag,null,'/tmp/t1fix');}
 await ctx.close();return r}
(async()=>{const b=await pp.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']});
 const A=await run(b,cand,'new'),B=await run(b,ref,'live');await b.close();
 ok(A.errs.length===0,'新版無 JS 錯誤 '+A.errs.join(';').slice(0,200));
 ok(A.reqs.length===0,'新版（含 T+1 未賣出篩選）沒有任何對外網路請求 '+A.reqs.join(',').slice(0,200));
 if(A.jerry){const J="客戶姓名：\n\n帳號：\n\n您好，您於 10/27 交易之買超交割金額為 15,095,987 元，應於 10/29 入帳，惟尚缺14,990,667元，請問您要以 10/28 賣出 2454 股票 4 張之在途款項作為抵押擔保品，借款15,080,000 元？\n\n另您於10/28日交易之賣超淨收金額為33,674,289元，本公司將扣除10月29日之代墊款15,080,000元，及手續費(萬分之1.75)2,639元後，剩餘款項18,591,650元將於10月30日匯入您的交割帳戶。";const nz=x=>x.replace(/\n+/g,'\n').trim();if(nz(A.jerry)!==nz(J))console.log('JERRY GOT:\n'+A.jerry);ok(nz(A.jerry)===nz(J),'循環賣超：與 Jerry 範例逐字相同（剩餘 18,591,650）');
  ok(A.pos.includes('買超淨付金額為2,042,910元')&&A.pos.includes('借款640,000 元')&&A.pos.includes('跟您收取差額款項2,683,022元'),'買超：淨付 2,042,910、差額 2,683,022、借款用手動 640,000');
  ok(A.neg.includes('跟您收取差額款項397,139元')&&A.neg.includes('賣超淨收金額為242,973元')&&!A.neg.includes('剩餘款項'),'賣超不足：維持收取差額 397,139');
  ok(A.sellpos.includes('剩餘款項359,888元將於')&&!A.sellpos.includes('跟您收取'),'賣超有剩餘：剩餘款項 359,888 元 T+3 匯入');
  ok(A.ovr==='88'&&A.clr==='640,000','代墊款可手動覆蓋（500,000→手續費 88），清空回到自動 640,000');
  ok(A.off.includes('借款15,080,000 元？')&&A.off.includes('另您於10/28日交易之賣超淨收金額為33,674,289元'),'非循環：同樣第一段格式');
  ok(A.joff.includes('元後，剩餘不足款項3,279,061元將於11月4日於您的帳戶扣除。')&&!A.joff.includes('-'),'非循環負數：剩餘不足 3,279,061（手續費 875）T+3 扣除');
  ok(A.jfee.includes('(萬分之1.75)4,000元')&&A.jfee.includes('剩餘不足款項3,282,186元')&&A.jfeeclr==='','非循環手續費可手動改，清空回自動');
  ok(A.joff.includes('手續費(萬分之1.75)875元')&&!A.joff.includes('千分之一')&&!A.joff.includes('萬分之一'),'非循環預設：手續費(萬分之1.75)，5,000,000→875');
  if(A.hdr!==undefined){ok(A.hdr==='t5r-def*,t5r-cyc,t5r-unsold,t5r-us','「填入資訊」標題列有 預設、循環、未賣出、未賣出（已賣出）四個選項，預設選「預設」 '+A.hdr);
  ok(A.unsField&&A.unsField.hidden===false&&A.unsField.label.includes('T日未賣出之股票'),'勾未賣出：出現「T日未賣出之股票」欄位 '+JSON.stringify(A.unsField));
  ok(A.uns&&A.uns.includes('您好，您於 10/30 交割之買超交割金額為 9,143,594 元，應於 11/3 入帳，您要以 10/30 買進之測試股 3 張作為抵押擔保品，借款5,000,000 元？')&&A.uns.includes('另您於11/2日交易之賣超淨收金額為1,721,814元，但本公司會先扣除11月4日之交割款，要看今日的交易結果再做計算。'),'未賣出錄音文字 '+JSON.stringify(A.uns));
  ok(A.unsOff&&A.unsOff.includes('惟尚缺')&&A.unsHidden===true,'取消未賣出：回到原本範例，欄位隱藏');
  if(A.m0){const nz=x=>String(x).replace(/\n+/g,'\n').trim();
   ok(A.m0.chk==='t5r-def'&&A.m0.dT&&!A.m0.uad&&A.m0.text.includes('手續費(萬分之1.75)'),'模式：預設（都不勾）＝原本非循環 '+JSON.stringify(A.m0.chk));
   const U="客戶姓名：\n\n帳號：\n\n您好，您於 12/16日申請T+5款項借貸的標的共有 3 檔 12,000 股，您於今日賣出 2 檔，賣出金額為 850,000 元，我們今天幫您做賣出還款，款項會在 12/18日 入帳。";
   if(nz(A.mUd.text)!==nz(U))console.log('UD GOT:\n'+A.mUd.text);
   ok(nz(A.mUd.text)===nz(U),'未賣出（已賣出）：錄音文字逐字相同（12/16 申請 → 入帳日自動 12/18）');
   ok(A.mUd.chk==='t5r-us'&&A.mUd.open,'未賣出（已賣出）：只選這一個，點了不會收合填入資訊 '+A.mUd.chk+' open='+A.mUd.open);
   ok(A.mUd.name&&A.mUd.acct&&!A.mUd.dT&&!A.mUd.loan&&!A.mUd.fee&&!A.mUd.side&&!A.mUd.net&&!A.mUd.unsoldf&&!A.mUd.cybox&&A.mUd.uad&&A.mUd.upd&&A.mUd.un&&A.mUd.ush&&A.mUd.usn&&A.mUd.usa&&A.mUd.outs===0,'未賣出（已賣出）：只留客戶姓名、帳號與 6 個專用欄位，隱藏其他欄位與手續費/剩餘款項 '+JSON.stringify(A.mUd));
   ok(A.mFri.includes('您於 12/18日申請')&&A.mFri.includes('款項會在 12/22日 入帳'),'入帳日：週五 12/18 申請 → 跳過週末 → 12/22 '+JSON.stringify(A.mFri));
   ok(A.mBlank.text.includes('您於 ＿＿＿申請T+5款項借貸的標的共有 ＿＿＿ 檔 ＿＿＿ 股')&&A.mBlank.text.includes('款項會在 ＿＿＿ 入帳'),'未賣出（已賣出）：空白顯示 ＿＿＿ '+JSON.stringify(A.mBlank.text));
   ok(A.mOvr.includes('款項會在 12/21日 入帳'),'入帳日可手動改 12/21');
   ok(A.mClr==='||||||'&&A.mClrTxt.includes('＿＿＿'),'清空欄位：新欄位也清空 '+A.mClr);
   ok(A.mCyc.chk==='t5r-cyc'&&A.mCyc.cybox&&A.mCyc.text.includes('代墊款'),'切到循環：只選循環，循環欄位出現 '+A.mCyc.chk);
   ok(A.mDef.chk==='t5r-def'&&A.mDef.dT&&!A.mDef.uad&&!A.mDef.cybox&&A.mDef.text.includes('惟尚缺')&&A.mDef.text.includes('手續費(萬分之1.75)')&&A.mDef.outs>0,'切回預設：回到原本非循環範例 '+A.mDef.chk);
   ok(A.mDef2.chk==='t5r-def','再點預設：仍維持預設');
  }}

  ok(A.jon.includes('借款5,000,000 元？')&&A.jon.includes('代墊款5,000,000元')&&/跟您收取差額款項[\d,]+元，將於11月4日於您的帳戶扣除。/.test(A.jon),'循環手動借款 5,000,000 + 差額 T+3 扣除');}
 for(const n of Object.keys(B.shots)){if(!A.shots[n]){ok(false,'缺截圖 '+n);continue}
  const x=PNG.sync.read(fs.readFileSync(A.shots[n])),y=PNG.sync.read(fs.readFileSync(B.shots[n]));
  if(x.width!==y.width||x.height!==y.height){ok(false,`截圖 ${n} 尺寸不同`);continue}
  const d=new PNG({width:x.width,height:x.height});const diff=pm(x.data,y.data,d.data,x.width,x.height,{threshold:0.1});
  if(diff)fs.writeFileSync(`${out}/diff_${n}.png`,PNG.sync.write(d));if(process.env.ALLOW_VISUAL_DIFF&&diff)console.log(`DIFF 截圖 ${n} 有 ${diff} 像素不同（內容有改，請看 diff_${n}.png 確認是預期的變動）`);else ok(diff===0,`截圖 ${n} 像素差異 ${diff}`)}
 console.log(fail?`驗證失敗 ${fail} 項`:'全部驗證通過');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
