const puppeteer = require('puppeteer-core');
const fs = require('fs');
const SHOTS = '/downloads/mafateeh/shots3';
fs.mkdirSync(SHOTS, { recursive: true });

const seed = {
  v: 1, createdAt: '2026-12-01', lastBackup: '', meta: {},
  units: [
    { id:'f1', kind:'flat', name:'الشقة الأولى', floor:1, tenant:'مستأجر تجريبي', phone:'01000000000', rent:2500, cleaning:50, deposit:1000, depositPaid:true, cStart:2025, cEnd:2027, notes:'ملاحظة تجريبية', months:{}, bills:{} },
    { id:'f3', kind:'flat', name:'الشقة الثالثة', floor:3, tenant:'مستأجر تاني', phone:'01100000000', rent:2000, cleaning:50, deposit:1000, depositPaid:true, cStart:2024, cEnd:2026, months:{}, bills:{} },
    { id:'f4', kind:'flat', name:'الشقة الرابعة', floor:4, tenant:'مستأجر تالت', phone:'01200000000', rent:2500, cleaning:75, deposit:1000, depositPaid:false, cStart:2026, cEnd:2028, months:{}, bills:{} },
    { id:'f5', kind:'flat', name:'الشقة الخامسة', floor:5, tenant:'', phone:'', rent:2000, cleaning:50, deposit:0, depositPaid:false, cStart:'', cEnd:'', months:{}, bills:{} },
    { id:'s1', kind:'shop', name:'المحل الأول', floor:0, tenant:'نشاط تجريبي', phone:'01000000001', rent:3000, cleaning:0, deposit:2000, depositPaid:true, cStart:2023, cEnd:2026, months:{}, bills:{} },
    { id:'s2', kind:'shop', name:'المحل الثاني', floor:0, tenant:'نشاط تجريبي ٢', phone:'', rent:2500, cleaning:0, deposit:1500, depositPaid:true, cStart:2025, cEnd:2028, months:{}, bills:{} },
    { id:'s3', kind:'shop', name:'المحل الثالث', floor:0, tenant:'', phone:'', rent:2500, cleaning:0, deposit:0, depositPaid:false, cStart:'', cEnd:'', months:{}, bills:{} }
  ]
};
const paid = ['f1','f3','s1','s2'];
paid.forEach(id => {
  const u = seed.units.find(x => x.id === id);
  for (let m = 1; m <= 11; m++) {
    const k = '2026-' + String(m).padStart(2,'0');
    u.months[k] = { paid:true, amount: u.rent + u.cleaning, date: k + '-05' };
    u.bills[k] = { gas:{amount:110,paid:true}, water:{amount:60,paid:true}, elec:{amount:330,paid:true} };
  }
  u.bills['2026-12'] = { gas:{amount:120,paid:id==='f1'}, water:{amount:65,paid:false}, elec:{amount:355,paid:id==='s1'} };
});
// نسخة قديمة: شهر غير مدفوع بمبلغ كامل (لازم يتصلح لصفر)
seed.units.find(u=>u.id==='f4').months['2026-12'] = { paid:false, date:'' }; // سجل قديم من غير مبلغ
seed.units.find(u=>u.id==='f1').months['2026-12'] = { paid:true, amount:2550, date:'2026-12-03' };
seed.units.find(u=>u.id==='s1').months['2026-12'] = { paid:true, amount:3000, date:'2026-12-05' };

const ok = (label, cond, extra) => console.log((cond ? 'PASS ' : 'FAIL ') + label + (extra !== undefined ? ' :: ' + extra : ''));

(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));

  const shot = async (name) => { await page.screenshot({ path: SHOTS + '/' + name + '.png', fullPage: true }); };
  const txt = async () => await page.evaluate(() => document.getElementById('app').innerText.replace(/\n+/g,' | '));
  const go = async (h) => { await page.evaluate(h => { location.hash = h; }, h); await new Promise(r => setTimeout(r, 450)); };
  const setVal = async (sel, v, ev) => await page.evaluate((s,v,ev) => {
    const e = document.querySelector(s); if (!e) return 'no-el';
    e.value = v; e.dispatchEvent(new Event(ev || 'change', { bubbles: true })); return 'ok';
  }, sel, v, ev);

  await page.goto('http://localhost:8099/index.html', { waitUntil: 'networkidle2' });
  await page.evaluate(s => {
    localStorage.setItem('mafateeh.db.v1', JSON.stringify(s));
    localStorage.setItem('mafateeh.ym', '2026-12');
  }, seed);
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 700));

  /* 1) الترقية: السنة تتحول لتاريخ كامل + الشهر القديم غير المدفوع مبلغه يصفر */
  const mig = await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('mafateeh.db.v1'));
    const f1 = db.units.find(u=>u.id==='f1'), f4 = db.units.find(u=>u.id==='f4');
    return { cStart: f1.cStart, cEnd: f1.cEnd, decF4: f4.months['2026-12'] };
  });
  ok('migration dates 2025 -> 2025-01-01', mig.cStart === '2025-01-01' && mig.cEnd === '2027-01-01', JSON.stringify(mig));
  ok('migration unpaid month -> amount 0', mig.decF4 && mig.decF4.amount === 0, JSON.stringify(mig.decF4));

  /* 2) الرئيسية */
  const dash = await txt();
  ok('dashboard has no month strip', await page.evaluate(() => !document.querySelector('.monthbar')));
  ok('dashboard shows rent', dash.includes('الإيجار'));
  ok('dashboard shows contract dates d/m/y', dash.includes('من 1/1/2025 إلى 1/1/2027'), dash.slice(0, 200));
  ok('dashboard shows notes', dash.includes('ملاحظة تجريبية'));
  ok('dashboard 7 unit cards', await page.evaluate(() => document.querySelectorAll('.ucard').length) === 7);
  ok('dashboard tabs = 3', await page.evaluate(() => document.querySelectorAll('.tab').length) === 3);
  await shot('01-dashboard');

  /* 3) بيانات الوحدة */
  await go('#/u/f4');
  const uv = await txt();
  ok('unit screen has deposit', uv.includes('التأمين'));
  ok('unit screen has contract dates', uv.includes('بداية العقد') && uv.includes('نهاية العقد'));
  ok('unit screen has notes', uv.includes('ملاحظات'));
  ok('unit screen has NO monthly payment input', await page.evaluate(() => !document.querySelector('[data-bind="month"]')));
  ok('date inputs are type=date', await page.evaluate(() => {
    const a = document.querySelector('[data-field="cStart"]');
    return a && a.type === 'date' && a.value === '2026-01-01';
  }));
  await shot('02-unit');

  // تعديل التواريخ والملاحظات
  await setVal('[data-field="cStart"]', '2026-03-01');
  await new Promise(r => setTimeout(r, 250));
  await setVal('[data-field="cEnd"]', '2027-02-28');
  await new Promise(r => setTimeout(r, 250));
  await setVal('[data-field="notes"]', 'الساكن طلب تجديد سنة');
  await new Promise(r => setTimeout(r, 250));
  const stored = await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('mafateeh.db.v1'));
    const u = db.units.find(x=>x.id==='f4');
    return { cStart: u.cStart, cEnd: u.cEnd, notes: u.notes };
  });
  ok('dates + notes saved', stored.cStart === '2026-03-01' && stored.cEnd === '2027-02-28' && stored.notes === 'الساكن طلب تجديد سنة', JSON.stringify(stored));

  /* 4) شاشة الشهر: مفيش تأمين ولا عقد */
  await go('#/m/f4');
  const mv = await txt();
  ok('month screen has NO deposit word', !mv.includes('التأمين'), mv.slice(0, 160));
  ok('month screen has NO contract word', !mv.includes('العقد'));
  ok('month screen has المطلوب', mv.includes('المطلوب') && mv.includes('2,575'), mv.slice(0, 200));
  ok('month screen shows rent+cleaning breakdown', mv.includes('الإيجار 2,500 ج.م') && mv.includes('النظافة 75 ج.م'));
  await shot('03-month');

  /* 5) دفع الشهر كامل */
  await page.evaluate(() => document.querySelector('[data-act="pay-full"]').click());
  await new Promise(r => setTimeout(r, 500));
  const afterPay = await txt();
  ok('pay full -> مدفوع chip', afterPay.includes('مدفوع'));
  ok('pay full -> المتبقي 0', afterPay.includes('المتبقي') && afterPay.includes('0 ج.م'), afterPay.slice(0, 220));
  const paidState = await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('mafateeh.db.v1'));
    return db.units.find(u=>u.id==='f4').months['2026-12'];
  });
  ok('stored amount = full due', paidState.amount === 2575, JSON.stringify(paidState));
  await shot('04-month-paid');

  /* 6) دفع جزئي */
  await go('#/m/f3');
  await setVal('[data-bind="month"]', '1000', 'input');
  const liveRem = await page.evaluate(() => document.getElementById('remline').textContent);
  ok('partial live remainder', liveRem.includes('1,050'), liveRem);
  await setVal('[data-bind="month"]', '1000', 'change');
  await new Promise(r => setTimeout(r, 450));
  const partialTxt = await txt();
  ok('partial -> ناقص chip', partialTxt.includes('ناقص'), partialTxt.slice(0, 200));
  await shot('05-partial');

  /* 7) الفواتير */
  await setVal('[data-bind="bill"][data-kind="gas"]', '120');
  await new Promise(r => setTimeout(r, 200));
  await page.evaluate(() => document.querySelector('[data-act="bill-toggle"][data-kind="water"]').click());
  await new Promise(r => setTimeout(r, 450));
  const billsState = await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('mafateeh.db.v1'));
    const u = db.units.find(x=>x.id==='f3');
    return u.bills['2026-12'];
  });
  ok('bill amount + paid saved', billsState.gas.amount === 120 && billsState.water.paid === true, JSON.stringify(billsState));

  /* 8) الإيصال + التقرير */
  await go('#/receipt/f1/2026-12');
  const rt = await txt();
  ok('receipt shows rent/cleaning/total', rt.includes('الإيجار') && rt.includes('الإجمالي'));
  ok('receipt has NO deposit', !rt.includes('التأمين'));
  await shot('06-receipt');
  const cv = await page.evaluate(() => {
    const c = window.Screens.receiptCanvas('f1', '2026-12');
    return { w: c.width, h: c.height, blank: c.toDataURL().length < 1000 };
  });
  ok('receipt canvas drawn', cv.w === 1080 && cv.h > 800 && !cv.blank, JSON.stringify(cv));

  await go('#/report/2026-12');
  const rep = await txt();
  ok('report has no deposit column', !rep.includes('التأمين'));
  ok('report rows for units', rep.includes('الشقة الأولى') && rep.includes('المحل الثالث'));
  await shot('07-report');

  /* 9) نسخة احتياطية */
  const backup = await page.evaluate(async () => {
    const text = await window.Store.exportBackup();
    return { len: text.length, units: JSON.parse(text).db.units.length };
  });
  ok('backup export', backup.units === 7 && backup.len > 2500, JSON.stringify(backup));

  /* 10) شاشات صغيرة */
  await page.setViewport({ width: 320, height: 720, deviceScaleFactor: 2 });
  await go('#/');
  await shot('08-dash-320');
  await go('#/m/f4');
  await shot('09-month-320');

  /* 11) الألوان */
  const colors = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    const bar = getComputedStyle(document.querySelector('.appbar')).backgroundImage;
    return { pri: cs.getPropertyValue('--pri').trim(), bar: bar.slice(0, 90) };
  });
  ok('blue palette applied', colors.pri === '#17395F', JSON.stringify(colors));

  const widths = {};
  for (const h of ['#/', '#/u/f4', '#/m/f4', '#/bills', '#/more', '#/receipt/f1/2026-12', '#/report/2026-12']) {
    await go(h);
    widths[h] = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, vw: window.innerWidth }));
  }
  ok('no horizontal overflow anywhere', Object.values(widths).every(w => w.doc <= w.vw), JSON.stringify(widths));
  console.log('CONSOLE ERRORS:', JSON.stringify(errors));
  await browser.close();
})().catch(e => { console.error('TEST CRASH', e); process.exit(1); });
