const puppeteer=require('puppeteer-core');const fs=require('fs');
const URL='http://localhost:8099/index.html';
const ok=(l,c,x)=>console.log((c?'PASS ':'FAIL ')+l+(x!==undefined?' :: '+x:''));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const seed={v:1,createdAt:'2026-12-01',lastBackup:'',meta:{},units:[
 {id:'f1',kind:'flat',name:'الشقة الأولى',floor:1,tenant:'مستأجر تجريبي',phone:'01000000000',rent:2000,cleaning:50,deposit:1000,depositPaid:true,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'ملاحظة تجريبية',months:{'2026-11':{amount:2000,date:'2026-11-04',paid:true}},bills:{}},
 {id:'f3',kind:'flat',name:'الشقة الثالثة',floor:3,tenant:'مستأجر تاني',phone:'01100000000',rent:2000,cleaning:50,deposit:1000,depositPaid:true,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{},bills:{}},
 {id:'f4',kind:'flat',name:'الشقة الرابعة',floor:4,tenant:'مستأجر تالت',phone:'',rent:2500,cleaning:75,deposit:1000,depositPaid:false,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{},bills:{}},
 {id:'f5',kind:'flat',name:'الشقة الخامسة',floor:5,tenant:'',phone:'',rent:2000,cleaning:50,deposit:0,depositPaid:false,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{},bills:{}},
 {id:'s1',kind:'shop',name:'المحل الأول',floor:0,tenant:'نشاط تجريبي',phone:'',rent:3000,cleaning:0,deposit:2000,depositPaid:true,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{},bills:{}},
 {id:'s2',kind:'shop',name:'المحل الثاني',floor:0,tenant:'نشاط تجريبي ٢',phone:'',rent:2500,cleaning:0,deposit:1500,depositPaid:true,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{},bills:{}},
 {id:'s3',kind:'shop',name:'المحل الثالث',floor:0,tenant:'',phone:'',rent:2500,cleaning:0,deposit:0,depositPaid:false,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{},bills:{}}]};
const stub=()=>{window.AndroidBridge={version:()=>'1.6',shareImage:()=>{},saveFile:()=>{},printPage:()=>{},toast:()=>{}};};
const db=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('mafateeh.db.v1')));
(async()=>{
 fs.rmSync('/tmp/prof7',{recursive:true,force:true});
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',userDataDir:'/tmp/prof7',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none']});
 const A=await b.newPage(); await A.setViewport({width:390,height:844,deviceScaleFactor:2});
 const errs=[]; A.on('pageerror',e=>errs.push('PAGEERROR: '+e.message)); A.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await A.evaluateOnNewDocument(stub);
 await A.goto(URL,{waitUntil:'networkidle2'});
 await A.evaluate(s=>localStorage.setItem('mafateeh.db.v1',JSON.stringify(s)),seed);
 await A.reload({waitUntil:'networkidle2'}); await wait(800);

 /* ---- 1) كروت الوحدات ---- */
 const dash=await A.evaluate(()=>{
   const cards=[...document.querySelectorAll('.ucard')];
   const acc=cards.map(c=>getComputedStyle(c).getPropertyValue('--ac').trim());
   const bcol=cards.map(c=>getComputedStyle(c).borderRightColor);
   const parentIsList=cards.every(c=>c.parentElement.classList.contains('ulist'));
   const wrapperCard=!!document.querySelector('.ulist') && document.querySelector('.ulist').parentElement.classList.contains('card');
   const gaps=getComputedStyle(document.querySelector('.ulist')).rowGap;
   return {n:cards.length, acc, uniq:new Set(acc).size, bcol, parentIsList, wrapperCard, gaps,
     sechead:!!document.querySelector('.sechead')};
 });
 ok('7 unit cards on dashboard', dash.n===7, 'n='+dash.n);
 ok('each card has its own accent colour', dash.uniq===7, JSON.stringify(dash.acc));
 ok('accent shows as a coloured edge on the card', new Set(dash.bcol).size===7, JSON.stringify(dash.bcol.slice(0,3)));
 ok('cards sit directly on the page (no white wrapper)', dash.parentIsList===true && dash.wrapperCard===false);
 ok('cards separated by 16px gap + section header', dash.gaps==='16px' && dash.sechead===true, dash.gaps);
 await A.screenshot({path:'/downloads/mafateeh/shots7/01-dash-top.png'});
 await A.evaluate(()=>window.scrollTo(0,700)); await wait(400);
 await A.screenshot({path:'/downloads/mafateeh/shots7/02-dash-mid.png'});

 /* ---- 2) الشهور الجاية ---- */
 await A.evaluate(()=>{location.hash='#/u/f1';}); await wait(500);
 await A.evaluate(()=>document.querySelector('[data-act="month-open"]').click()); await wait(700);
 const listLabels=await A.evaluate(()=>[...document.querySelectorAll('.histrow')].map(r=>r.querySelector('.hm').textContent.trim()+'|'+r.querySelector('.hs').textContent.trim()));
 ok('list shows the next months too', listLabels.some(l=>/يناير 2027\|شهر جاي/.test(l)), JSON.stringify(listLabels.slice(-4)));
 await A.evaluate(()=>document.querySelector('[data-act="mnext"]').click()); await wait(500);
 const fut=await A.evaluate(()=>({bar:document.querySelector('.monthbar .label b').textContent.trim(),
   chip:document.getElementById('monthchip').textContent.trim(),
   note:(document.querySelector('.note:last-of-type')||{}).textContent||'',
   oldbar:document.querySelector('.oldbar span').textContent.trim()}));
 ok('next month reachable (يناير 2027)', /يناير 2027/.test(fut.bar), fut.bar);
 ok('future month marked as upcoming', /شهر جاي/.test(fut.chip), fut.chip);
 ok('banner says it is a future month', /شهر جاي/.test(fut.oldbar), fut.oldbar);
 await A.evaluate(()=>{const i=document.querySelector('input[data-bind="month"]'); i.focus(); i.value='2850'; i.dispatchEvent(new Event('input',{bubbles:true})); i.dispatchEvent(new Event('change',{bubbles:true}));});
 await wait(600);
 let d=await db(A);
 ok('advance payment saved on 2027-01', d.units[0].months['2027-01'] && d.units[0].months['2027-01'].amount===2850, JSON.stringify(d.units[0].months));
 const chipF=await A.evaluate(()=>document.getElementById('monthchip').textContent.trim());
 ok('chip turns to paid-in-advance', /مدفوع مقدم/.test(chipF), chipF);
 const rows=await A.evaluate(()=>[...document.querySelectorAll('.histrow')].map(r=>r.querySelector('.hm').textContent.trim()+'|'+r.querySelector('.hs').textContent.trim()+'|'+r.querySelector('.ha').textContent.trim()));
 ok('current month is the first row, future months come last', /^ديسمبر 2026\|/.test(rows[0]) && /2027/.test(rows[rows.length-1]), rows.slice(0,3).join(' // ')+' ... '+rows.slice(-3).join(' // '));
 ok('history shows يناير 2027 as paid in advance', rows.some(r=>/يناير 2027\|مدفوع مقدم\|2,850/.test(r)), rows.filter(r=>/2027/.test(r)).join(' // '));
 const strip=await A.evaluate(()=>!!document.querySelector('.paidstrip'));
 ok('paid month shows a green paid strip', strip===true);
 await A.screenshot({path:'/downloads/mafateeh/shots7/03-future-month.png'});

 /* ---- 3) حدود التنقل ---- */
 for(let i=0;i<24;i++){ await A.evaluate(()=>document.querySelector('[data-act="mnext"]').click()); await wait(70); }
 const far=await A.evaluate(()=>({bar:document.querySelector('.monthbar .label b').textContent.trim(), dis:document.querySelector('[data-act="mnext"]').disabled}));
 ok('forward stops after 24 months (ديسمبر 2028)', /ديسمبر 2028/.test(far.bar) && far.dis===true, JSON.stringify(far));

 /* ---- 4) رجوع للشهر الحالي والرئيسية ما بتتحسبش بالدفع المقدم ---- */
 await A.evaluate(()=>document.querySelector('[data-act="month-now"]').click()); await wait(500);
 const barNow=await A.evaluate(()=>document.querySelector('.monthbar .label b').textContent.trim());
 ok('back to current month', /ديسمبر 2026/.test(barNow), barNow);
 await A.evaluate(()=>{location.hash='#/';}); await wait(600);
 const coll=await A.evaluate(()=>document.querySelector('.stat.hero .v').textContent.trim());
 ok('dashboard collected for December excludes the advance payment', coll==='0 ج.م', coll);

 /* ---- 5) الشهور القديمة لسه شغالة ---- */
 await A.evaluate(()=>{location.hash='#/m/f1';}); await wait(600);
 for(let i=0;i<21;i++){ await A.evaluate(()=>document.querySelector('[data-act="mprev"]').click()); await wait(70); }
 const past=await A.evaluate(()=>({bar:document.querySelector('.monthbar .label b').textContent.trim(), dis:document.querySelector('[data-act="mprev"]').disabled}));
 ok('21 back still reaches مارس 2025 and stops', /مارس 2025/.test(past.bar) && past.dis===true, JSON.stringify(past));

 /* ---- 6) الكتابة ما بتعملش ريفريش ---- */
 await A.evaluate(()=>{location.hash='#/m/f1';}); await wait(700);
 await A.evaluate(()=>{const i=document.querySelector('input[data-bind="month"]'); window.__n=i; i.focus();});
 await A.evaluate(()=>{const i=document.querySelector('input[data-bind="month"]'); i.value='700'; i.dispatchEvent(new Event('input',{bubbles:true})); i.dispatchEvent(new Event('change',{bubbles:true}));});
 await wait(500);
 const same=await A.evaluate(()=>document.querySelector('input[data-bind="month"]')===window.__n && document.activeElement===window.__n);
 ok('typing does not re-render the screen', same===true);
 ok('console errors', errs.length===0, JSON.stringify(errs.slice(0,3)));
 await b.close();
})();
