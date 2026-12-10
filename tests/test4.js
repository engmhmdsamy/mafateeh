const puppeteer = require('puppeteer-core');
const fs = require('fs');
const SHOTS = '/downloads/mafateeh/shots4';
fs.mkdirSync(SHOTS, { recursive: true });

const seed = {
  v: 1, createdAt: '2026-12-01', lastBackup: '', meta: {},
  units: [
    { id:'f1', kind:'flat', name:'الشقة الأولى', floor:1, tenant:'مستأجر تجريبي', phone:'01000000000', rent:2500, cleaning:50, deposit:1000, depositPaid:false, cStart:'2025-03-01', cEnd:'2027-02-28', notes:'', months:{}, bills:{} },
    { id:'f3', kind:'flat', name:'الشقة الثالثة', floor:3, tenant:'مستأجر تاني', phone:'01100000000', rent:2000, cleaning:50, deposit:1000, depositPaid:true, cStart:'2024-01-01', cEnd:'2026-12-31', notes:'', months:{}, bills:{} },
    { id:'f4', kind:'flat', name:'الشقة الرابعة', floor:4, tenant:'مستأجر تالت', phone:'', rent:2500, cleaning:75, deposit:1000, depositPaid:true, cStart:'2026-01-01', cEnd:'2028-01-01', notes:'', months:{}, bills:{} },
    { id:'f5', kind:'flat', name:'الشقة الخامسة', floor:5, tenant:'', phone:'', rent:2000, cleaning:50, deposit:0, depositPaid:false, cStart:'', cEnd:'', notes:'', months:{}, bills:{} },
    { id:'s1', kind:'shop', name:'المحل الأول', floor:0, tenant:'نشاط تجريبي', phone:'', rent:3000, cleaning:0, deposit:2000, depositPaid:true, cStart:'2023-05-01', cEnd:'2026-05-01', notes:'', months:{}, bills:{} },
    { id:'s2', kind:'shop', name:'المحل الثاني', floor:0, tenant:'نشاط تجريبي ٢', phone:'', rent:2500, cleaning:0, deposit:1500, depositPaid:true, cStart:'2025-01-01', cEnd:'2028-01-01', notes:'', months:{}, bills:{} },
    { id:'s3', kind:'shop', name:'المحل الثالث', floor:0, tenant:'', phone:'', rent:2500, cleaning:0, deposit:0, depositPaid:false, cStart:'', cEnd:'', notes:'', months:{}, bills:{} }
  ]
};

const ok = (l, c, x) => console.log((c ? 'PASS ' : 'FAIL ') + l + (x !== undefined ? ' :: ' + x : ''));
const wait = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));

  await page.goto('http://localhost:8099/index.html', { waitUntil: 'networkidle2' });
  await page.evaluate(s => { localStorage.setItem('mafateeh.db.v1', JSON.stringify(s)); localStorage.removeItem('mafateeh.ym'); }, seed);
  await page.reload({ waitUntil: 'networkidle2' });
  await wait(700);

  const go = async (h) => { await page.evaluate(h => { location.hash = h; }, h); await wait(500); };
  const setVal = async (sel, v, ev) => await page.evaluate((s,v,ev) => {
    const e = document.querySelector(s); if (!e) return 'no-el';
    e.value = v; e.dispatchEvent(new Event(ev || 'change', { bubbles: true })); return 'ok';
  }, sel, v, ev);

  /* ---------- 1) صور متعددة للعقد ---------- */
  await go('#/u/f1');
  await page.evaluate(() => document.querySelector('[data-act="photo-gal"]').click());
  await wait(300);
  const gal = await page.$('#photoGal');
  await gal.uploadFile('/tmp/p1.png', '/tmp/p2.png');
  await wait(2500);
  let n = await page.evaluate(() => document.querySelectorAll('.pgrid-item').length);
  ok('two photos stored and shown', n === 2, 'thumbs=' + n);
  const stored1 = await page.evaluate(async () => (await window.Store.photos.byUnit('f1')).length);
  ok('indexeddb has 2 photos', stored1 === 2, stored1);
  await page.screenshot({ path: SHOTS + '/01-photos.png', fullPage: true });

  await page.evaluate(() => document.querySelector('[data-act="photo-gal"]').click());
  await wait(300);
  await (await page.$('#photoGal')).uploadFile('/tmp/p3.png');
  await wait(2000);
  n = await page.evaluate(() => document.querySelectorAll('.pgrid-item').length);
  ok('third photo appends (not replace)', n === 3, 'thumbs=' + n);

  /* ---------- 2) مفيش قفزة لفوق عند تغيير أي خانة ---------- */
  await page.evaluate(() => window.scrollTo(0, 700));
  await wait(300);
  const y0 = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => { document.querySelector('[data-field="rent"]').dataset.mark = 'keep'; });
  await setVal('[data-field="rent"]', '2000');
  await wait(500);
  const after = await page.evaluate(() => ({
    y: window.scrollY,
    due: (document.getElementById('dueline') || {}).innerText,
    active: document.querySelector('[data-field="rent"]') ? document.querySelector('[data-field="rent"]').dataset.mark : 'gone'
  }));
  ok('no jump after editing rent', Math.abs(after.y - y0) <= 2, JSON.stringify({ before: y0, after: after.y }));
  ok('due line updated in place', /2,?050/.test((after.due || '').replace(/\u00a0/g,' ')), after.due);
  ok('no re-render (same input node)', after.active === 'keep', after.active);

  await setVal('[data-field="cStart"]', '2025-04-15');
  await wait(400);
  const cl = await page.evaluate(() => ({ y: window.scrollY, line: (document.getElementById('contractline') || {}).innerText }));
  ok('contract line updated in place', cl.line.includes('15/4/2025'), cl.line);
  ok('no jump after editing date', Math.abs(cl.y - y0) <= 2, JSON.stringify({ before: y0, after: cl.y }));

  const before = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => document.querySelector('[data-act="deposit-toggle"]').click());
  await wait(400);
  const dep = await page.evaluate(() => ({
    y: window.scrollY,
    pressed: document.querySelector('[data-act="deposit-toggle"]').getAttribute('aria-pressed'),
    label: document.querySelector('[data-act="deposit-toggle"] .tl').textContent,
    db: JSON.parse(localStorage.getItem('mafateeh.db.v1')).units.find(u => u.id === 'f1').depositPaid
  }));
  ok('deposit toggle works in place', dep.pressed === 'true' && dep.label === 'مدفوع' && dep.db === true && Math.abs(dep.y - before) <= 2, JSON.stringify(dep));

  /* ---------- 3) شاشة الشهر: مفيش قفزة ---------- */
  await go('#/m/f1');
  await page.evaluate(() => window.scrollTo(0, 200));
  await wait(300);
  const y1 = await page.evaluate(() => window.scrollY);
  await setVal('[data-bind="month"]', '1000', 'input');
  const live = await page.evaluate(() => document.getElementById('remline').textContent);
  await setVal('[data-bind="month"]', '1000', 'change');
  await wait(500);
  const m = await page.evaluate(() => ({
    y: window.scrollY,
    rem: document.getElementById('remline').textContent,
    chip: document.getElementById('monthchip').innerText,
    btns: document.getElementById('monthbtns').innerText.replace(/\n+/g,' | ')
  }));
  ok('partial amount: live remainder', live.includes('1,050'), live);
  ok('month: no jump after entering amount', Math.abs(m.y - y1) <= 2, JSON.stringify({ before: y1, after: m.y }));
  ok('month: chip + buttons refreshed in place', m.chip.includes('ناقص') && m.btns.includes('دفعت الشهر كله') && m.btns.includes('مسح المدفوع'), JSON.stringify(m));
  await page.screenshot({ path: SHOTS + '/02-month.png', fullPage: true });

  await page.evaluate(() => document.querySelector('[data-act="pay-full"]').click());
  await wait(600);
  const paid = await page.evaluate(() => ({ y: window.scrollY, txt: document.getElementById('app').innerText.replace(/\n+/g,' | ') }));
  ok('pay full keeps scroll position', Math.abs(paid.y - y1) <= 25, JSON.stringify({ before: y1, after: paid.y }));
  ok('pay full updates screen', paid.txt.includes('مدفوع') && paid.txt.includes('0 ج.م'));

  /* ---------- 4) النسخة الاحتياطية فيها كل الصور ---------- */
  const bk = await page.evaluate(async () => {
    const t = await window.Store.exportBackup();
    return { photos: JSON.parse(t).photos.length, len: t.length };
  });
  ok('backup carries all 3 photos', bk.photos === 3, JSON.stringify(bk));

  /* ---------- 5) عرض الصورة ---------- */
  await go('#/u/f1');
  await wait(400);
  await page.evaluate(() => document.querySelector('.pthumb').click());
  await wait(400);
  const viewer = await page.evaluate(() => !document.getElementById('viewer').hidden);
  ok('tapping a photo opens the viewer', viewer === true);
  await page.evaluate(() => { document.getElementById('viewer').hidden = true; });

  /* ---------- 6) 320px + أخطاء ---------- */
  await page.setViewport({ width: 320, height: 720, deviceScaleFactor: 2 });
  await go('#/u/f1');
  await page.screenshot({ path: SHOTS + '/03-unit-320.png', fullPage: true });
  const w = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, vw: window.innerWidth }));
  ok('no horizontal overflow', w.doc <= w.vw, JSON.stringify(w));

  console.log('CONSOLE ERRORS:', JSON.stringify(errors));
  await browser.close();
})().catch(e => { console.error('CRASH', e); process.exit(1); });
