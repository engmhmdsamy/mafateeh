const puppeteer=require('puppeteer-core');const fs=require('fs');
const BASE=process.argv[2]||'http://localhost:8099/';const OUT=process.argv[3]||'/downloads/mafateeh/shots8/';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const seed=require('/downloads/mafateeh/seed8.js');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL',m)}};
(async()=>{
 fs.rmSync('/tmp/profT8',{recursive:true,force:true});
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',userDataDir:'/tmp/profT8',args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.evaluateOnNewDocument(()=>{window.AndroidBridge={version:()=>'1.7',shareImage:()=>{},saveFile:()=>{},printPage:()=>{},toast:()=>{}};});
 await p.goto(BASE+'index.html',{waitUntil:'networkidle2'});
 await p.evaluate(s=>localStorage.setItem('mafateeh.db.v1',JSON.stringify(s)),seed);
 await p.reload({waitUntil:'networkidle2'});await wait(800);
 const txt=()=>p.evaluate(()=>document.getElementById('app').innerText);
 const tabs=()=>p.evaluate(()=>[...document.querySelectorAll('.tabbar .tab span:first-of-type')].map(x=>x.textContent));
 console.log('tabs',await tabs());
 ok(JSON.stringify(await tabs())===JSON.stringify(['وحداتي','شهري','الفواتير','المزيد']),'4 tabs labelled');
 // click each tab for real
 for(const [label,must] of [['وحداتي','كل الوحدات'],['شهري','دفعات الشهر'],['الفواتير','فواتير شهر'],['المزيد','بيانات صاحب العمارة']]){
  await p.evaluate(l=>{[...document.querySelectorAll('.tabbar .tab')].find(t=>t.textContent.includes(l)).click();},label);await wait(500);
  const t=await txt();ok(t.includes(must),'tab '+label+' opens ('+must+')');
  const on=await p.evaluate(()=>document.querySelector('.tabbar .tab.on').textContent);ok(on.includes(label),'tab '+label+' highlighted');
  await p.screenshot({path:OUT+'tab-'+label+'.png'});
 }
 // owner profile
 await p.evaluate(()=>{location.hash='#/more'});await wait(400);
 const set=async(f,v)=>{await p.click('input[data-field="'+f+'"]',{clickCount:3});await p.type('input[data-field="'+f+'"]',v);await p.evaluate(f=>document.querySelector('input[data-field="'+f+'"]').dispatchEvent(new Event('change',{bubbles:true})),f);};
 await set('name','الحاج سامي');await set('phone','01001112223');await set('phone2','01223334445');await wait(300);
 await p.screenshot({path:OUT+'more-profile.png'});
 await p.reload({waitUntil:'networkidle2'});await wait(600);
 ok((await p.evaluate(()=>JSON.parse(localStorage.getItem('mafateeh.db.v1')).owner.name))==='الحاج سامي','owner saved');
 await p.evaluate(()=>{location.hash='#/receipt/f1/2026-12'});await wait(600);
 let t=await txt();ok(t.includes('الحاج سامي')&&t.includes('01001112223'),'receipt shows landlord');
 await p.screenshot({path:OUT+'receipt-owner.png'});
 await p.evaluate(()=>{location.hash='#/report/2026-12'});await wait(600);
 t=await txt();ok(t.includes('الحاج سامي')&&t.includes('01223334445'),'report shows landlord');
 const cvh=await p.evaluate(()=>window.Screens.receiptCanvas('f1','2026-12').height);ok(cvh>700,'receipt canvas builds');
 // other screens
 for(const h of ['#/u/f1','#/m/f1','#/m/s2','#/bills','#/month','#/units','#/']){
  await p.evaluate(h=>{location.hash=h},h);await wait(400);const t=await txt();ok(t.length>60,'screen '+h+' renders');
 }
 // month board: advance pay
 await p.evaluate(()=>{location.hash='#/month'});await wait(400);
 for(let i=0;i<1;i++){await p.evaluate(()=>document.querySelector('[data-act="mnext"]').click());await wait(250);}
 await p.evaluate(()=>{document.querySelector('[data-act="pay-full"]').click();});await wait(500);
 t=await txt();ok(/مدفوع/.test(t)&&t.includes('إلغاء الدفع'),'advance pay on month board works');
 await p.screenshot({path:OUT+'month-board.png'});
 // dark
 await p.evaluate(()=>{location.hash='#/more'});await wait(400);
 await p.evaluate(()=>document.querySelector('[data-act="theme-toggle"]').click());await wait(400);
 ok((await p.evaluate(()=>document.documentElement.getAttribute('data-theme')))==='dark','dark on');
 await p.screenshot({path:OUT+'dark-more.png'});
 await p.reload({waitUntil:'networkidle2'});await wait(500);
 ok((await p.evaluate(()=>document.documentElement.getAttribute('data-theme')))==='dark','dark persists after reload');
 for(const h of ['#/units','#/month','#/bills','#/m/f1','#/receipt/f1/2026-12']){await p.evaluate(h=>{location.hash=h},h);await wait(500);await p.screenshot({path:OUT+'dark-'+h.replace(/[#\/]/g,'_')+'.png'});}
 const sheetBg=await p.evaluate(()=>getComputedStyle(document.getElementById('sheet')).backgroundColor);ok(sheetBg==='rgb(255, 255, 255)','receipt sheet stays white in dark');
 await p.evaluate(()=>{location.hash='#/more'});await wait(300);
 await p.evaluate(()=>document.querySelector('[data-act="theme-toggle"]').click());await wait(300);
 ok((await p.evaluate(()=>document.documentElement.getAttribute('data-theme')))==='light','dark off');
 ok(errs.length===0,'no console errors '+JSON.stringify(errs));
 console.log('PASS',pass,'FAIL',fail);await b.close();process.exit(fail?1:0);
})();
