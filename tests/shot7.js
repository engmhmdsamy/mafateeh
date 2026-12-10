const puppeteer=require('puppeteer-core');const fs=require('fs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const seed={v:1,createdAt:'2026-12-01',lastBackup:'',meta:{},units:[
 {id:'f1',kind:'flat',name:'الشقة الأولى',floor:1,tenant:'مستأجر تجريبي',phone:'01000000000',rent:2000,cleaning:50,deposit:1000,depositPaid:true,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'ملاحظة تجريبية',months:{'2026-12':{amount:2000,date:'2026-12-03',paid:true},'2027-01':{amount:2000,date:'2026-12-08',paid:true}},bills:{}},
 {id:'f3',kind:'flat',name:'الشقة الثالثة',floor:3,tenant:'مستأجر تاني',phone:'01100000000',rent:2000,cleaning:50,deposit:1000,depositPaid:true,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{},bills:{}},
 {id:'f4',kind:'flat',name:'الشقة الرابعة',floor:4,tenant:'مستأجر تالت',phone:'',rent:2500,cleaning:75,deposit:1000,depositPaid:false,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{'2026-12':{amount:1500,date:'2026-12-02',paid:false}},bills:{}},
 {id:'f5',kind:'flat',name:'الشقة الخامسة',floor:5,tenant:'',phone:'',rent:2000,cleaning:50,deposit:0,depositPaid:false,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{},bills:{}},
 {id:'s1',kind:'shop',name:'المحل الأول',floor:0,tenant:'نشاط تجريبي',phone:'',rent:3000,cleaning:0,deposit:2000,depositPaid:true,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{},bills:{}},
 {id:'s2',kind:'shop',name:'المحل الثاني',floor:0,tenant:'نشاط تجريبي ٢',phone:'',rent:2500,cleaning:0,deposit:1500,depositPaid:true,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{},bills:{}},
 {id:'s3',kind:'shop',name:'المحل الثالث',floor:0,tenant:'',phone:'',rent:2500,cleaning:0,deposit:0,depositPaid:false,cStart:'2025-03-01',cEnd:'2027-02-28',notes:'',months:{},bills:{}}]};
const stub=()=>{window.AndroidBridge={version:()=>'1.6',shareImage:()=>{},saveFile:()=>{},printPage:()=>{},toast:()=>{}};};
(async()=>{
 fs.rmSync('/tmp/profS7',{recursive:true,force:true});
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',userDataDir:'/tmp/profS7',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2});
 await p.evaluateOnNewDocument(stub);
 await p.goto('http://localhost:8099/index.html',{waitUntil:'networkidle2'});
 await p.evaluate(s=>localStorage.setItem('mafateeh.db.v1',JSON.stringify(s)),seed);
 await p.reload({waitUntil:'networkidle2'}); await wait(900);
 await p.screenshot({path:'/downloads/mafateeh/shots7/04-dash-paid.png'});
 await p.evaluate(()=>window.scrollTo(0,430)); await wait(400);
 await p.screenshot({path:'/downloads/mafateeh/shots7/05-dash-mid2.png'});
 await p.evaluate(()=>{location.hash='#/m/f1';}); await wait(900);
 await p.screenshot({path:'/downloads/mafateeh/shots7/06-month-paid.png'});
 await p.evaluate(()=>{const h=[...document.querySelectorAll('.card-head h2')].find(x=>/سجل الشهور/.test(x.textContent)); h.scrollIntoView({block:'start'}); window.scrollBy(0,-60);}); await wait(500);
 await p.screenshot({path:'/downloads/mafateeh/shots7/07-month-list.png'});
 console.log('shots ok'); await b.close();
})();
