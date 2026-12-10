/* مفاتيح — التخزين والبيانات */
(function () {
  'use strict';

  var KEY = 'mafateeh.db.v1';
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var BILL_KINDS = [
    { id: 'gas', name: 'غاز' },
    { id: 'water', name: 'مياه' },
    { id: 'elec', name: 'كهرباء' }
  ];

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymOf(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function ymParts(ym) { var p = ym.split('-'); return { y: +p[0], m: +p[1] }; }
  function ymShift(ym, delta) {
    var p = ymParts(ym), d = new Date(p.y, p.m - 1 + delta, 1);
    return ymOf(d);
  }
  function monthName(ym) { return MONTHS[ymParts(ym).m - 1]; }
  function ymLabel(ym) { return monthName(ym) + ' ' + ymParts(ym).y; }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function arDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    if (p.length < 3) return iso;
    return (+p[2]) + ' ' + MONTHS[(+p[1]) - 1] + ' ' + p[0];
  }
  /* 1/3/2026 — التاريخ زي ما الوالد بيقراه */
  function dateShort(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    if (p.length < 3) return String(iso);
    return (+p[2]) + '/' + (+p[1]) + '/' + p[0];
  }
  /* يقبل تاريخ كامل أو سنة لوحدها (من النسخ القديمة) */
  function normDate(v) {
    v = String(v == null ? '' : v).trim();
    if (!v) return '';
    if (/^\d{4}$/.test(v)) return v + '-01-01';
    var m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
    var d = v.match(/^(\d{1,2})[\/](\d{1,2})[\/](\d{4})$/);
    if (d) return d[3] + '-' + pad(+d[2]) + '-' + pad(+d[1]);
    return '';
  }
  function money(n) {
    n = Math.round((+n || 0) * 100) / 100;
    var s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (n < 0 ? '-' : '') + s + ' ج.م';
  }
  function num(v) { var n = parseFloat(String(v).replace(/[^\d.\-]/g, '')); return isNaN(n) ? 0 : n; }

  function defaultUnits() {
    return [
      { id: 'f1', kind: 'flat', name: 'الشقة الأولى', floor: 1 },
      { id: 'f3', kind: 'flat', name: 'الشقة الثالثة', floor: 3 },
      { id: 'f4', kind: 'flat', name: 'الشقة الرابعة', floor: 4 },
      { id: 'f5', kind: 'flat', name: 'الشقة الخامسة', floor: 5 },
      { id: 's1', kind: 'shop', name: 'المحل الأول', floor: 0 },
      { id: 's2', kind: 'shop', name: 'المحل الثاني', floor: 0 },
      { id: 's3', kind: 'shop', name: 'المحل الثالث', floor: 0 }
    ];
  }

  function blankUnit(u) {
    return {
      id: u.id, kind: u.kind, name: u.name, floor: u.floor,
      tenant: '', phone: '', rent: 0, cleaning: 0, deposit: 0, depositPaid: false,
      cStart: '', cEnd: '', notes: '', months: {}, bills: {}
    };
  }

  function freshDB() {
    var units = defaultUnits().map(blankUnit);
    return { v: 1, createdAt: todayISO(), lastBackup: '', units: units, meta: { owner: 'والد محمد' },
      owner: { name: '', phone: '', phone2: '', address: '' } };
  }

  var DB = null;

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (raw) {
      try { DB = JSON.parse(raw); } catch (e) { DB = null; }
    }
    if (!DB || !DB.units) DB = freshDB();
    DB.units.forEach(function (u) {
      u.months = u.months || {};
      u.bills = u.bills || {};
      if (u.notes == null) u.notes = '';
      var cs = normDate(u.cStart), ce = normDate(u.cEnd);
      if (cs !== (u.cStart || '')) { u.cStart = cs; migrated = true; }
      if (ce !== (u.cEnd || '')) { u.cEnd = ce; migrated = true; }
      migrateMonths(u);
    });
    if (!DB.owner || typeof DB.owner !== 'object') DB.owner = {};
    ['name', 'phone', 'phone2', 'address'].forEach(function (k) {
      if (DB.owner[k] == null) DB.owner[k] = '';
    });
    if (migrated) { migrated = false; saveNow(); }
    return DB;
  }

  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 120);
  }
  function saveNow() {
    clearTimeout(saveTimer);
    try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; }
    catch (e) { return false; }
  }

  function unit(id) {
    for (var i = 0; i < DB.units.length; i++) if (DB.units[i].id === id) return DB.units[i];
    return null;
  }

  function rentDue(u) { return num(u.rent) + num(u.cleaning); }
  function hasTenant(u) { return !!(u.tenant && String(u.tenant).trim()); }

  /* رصيد الشهر: amount = المبلغ المدفوع فعلاً. paid القديم بقى مشتق من المبلغ. */
  var migrated = false;
  function migrateMonths(u) {
    Object.keys(u.months).forEach(function (k) {
      var r = u.months[k];
      if (!r || typeof r !== 'object') { delete u.months[k]; migrated = true; return; }
      var hasAmount = r.amount != null && r.amount !== '' && !isNaN(num(r.amount));
      var before = num(r.amount);
      /* السجلات القديمة (قبل 1.1) مكانش فيها مبلغ خالص: بنستنتجه من علامة الدفع.
         أي سجل فيه مبلغ بنسيبه زي ما هو — مهم عشان الدفع الجزئي ما يتمسحش. */
      if (!hasAmount) r.amount = r.paid === true ? rentDue(u) : 0;
      r.amount = num(r.amount);
      r.paid = rentDue(u) > 0 ? r.amount >= rentDue(u) : r.amount > 0;
      if (before !== r.amount) migrated = true;
    });
  }

  function monthRec(u, ym) { return u.months[ym] || null; }
  function paidAmount(u, ym) {
    var r = u.months[ym];
    return r ? num(r.amount) : 0;
  }
  function remaining(u, ym) { return Math.max(0, rentDue(u) - paidAmount(u, ym)); }
  function status(u, ym) {
    if (!hasTenant(u)) return 'vacant';
    var d = rentDue(u), p = paidAmount(u, ym);
    if (d <= 0) return p > 0 ? 'paid' : 'unset';
    if (p >= d) return 'paid';
    return p > 0 ? 'partial' : 'unpaid';
  }
  function isPaid(u, ym) { return status(u, ym) === 'paid'; }
  function setPaid(u, ym, paid) {
    var rec = u.months[ym] || (u.months[ym] = { amount: 0, date: '' });
    if (paid) { rec.amount = rentDue(u); rec.date = todayISO(); }
    else { rec.amount = 0; rec.date = ''; }
    rec.paid = !!paid && rentDue(u) >= 0;
    save();
    return rec;
  }
  function setAmount(u, ym, amt) {
    var rec = u.months[ym] || (u.months[ym] = { amount: 0, date: '' });
    rec.amount = Math.max(0, num(amt));
    rec.date = rec.amount > 0 ? (rec.date || todayISO()) : '';
    rec.paid = rentDue(u) > 0 ? rec.amount >= rentDue(u) : rec.amount > 0;
    save();
    return rec;
  }
  function monthsWithData(u) {
    return Object.keys(u.months).filter(function (k) {
      var r = u.months[k];
      return r && (num(r.amount) > 0 || r.date);
    }).sort().reverse();
  }

  /* كل الشهور اللي المفروض تتسجل: من بداية العقد (أو آخر شهر متسجل، أو 24 شهر لورا) للشهر الحالي */
  var AHEAD = 24; /* شهور جاية (دفع مقدم) — سنة ورا وسنتين قدام */
  var LIST_AHEAD = 3; /* الشهور الجاية اللي بتظهر في القايمة من غير ما تسجلها */
  function monthRange(u) {
    var now = ymOf(), min = ymShift(now, -35), max = ymShift(now, AHEAD), keys = [];
    /* لو فيه تاريخ عقد بنبدأ من شهر بداية العقد، وإلا آخر 24 شهر */
    if (u && u.cStart) {
      var cs = String(u.cStart).slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(cs) && cs <= now) min = cs;
    }
    /* أي شهر متسجل قبل كده لازم يفضل متاح */
    if (u && u.months) keys = keys.concat(Object.keys(u.months));
    keys.forEach(function (k) {
      if (/^\d{4}-\d{2}$/.test(k) && k <= now && k < min) min = k;
    });
    var out = [], k = max, guard = 0;
    while (k >= min && guard++ < 500) { out.push(k); k = ymShift(k, -1); }
    return out;
  }
  function monthBounds(u) {
    var r = monthRange(u);
    return { min: r[r.length - 1], max: r[0] };
  }
  /* قايمة الشهور المعروضة: كل اللي فات + الحالي + 3 شهور جاية + أي شهر جاي متسجل فيه دفع */
  function monthList(u) {
    var now = ymOf(), lim = ymShift(now, LIST_AHEAD), wd = monthsWithData(u);
    var all = monthRange(u).filter(function (k) { return k <= lim || wd.indexOf(k) > -1; });
    /* اللي فات والحالي الأول (الأحدث فوق)، وبعدهم الشهور الجاية (الأقرب الأول) */
    var past = all.filter(function (k) { return k <= now; });
    var fut = all.filter(function (k) { return k > now; }).reverse();
    return past.concat(fut);
  }

  function bill(u, ym, kind) {
    if (!u.bills[ym]) u.bills[ym] = {};
    if (!u.bills[ym][kind]) u.bills[ym][kind] = { amount: 0, paid: false };
    var b = u.bills[ym][kind];
    if (b.amount == null) b.amount = 0;
    return b;
  }
  function billsTotal(u, ym, onlyPaid) {
    var t = 0;
    BILL_KINDS.forEach(function (k) {
      var b = u.bills[ym] && u.bills[ym][k.id];
      if (!b) return;
      if (onlyPaid && !b.paid) return;
      t += num(b.amount);
    });
    return t;
  }

  function totals(ym) {
    var t = { expected: 0, collected: 0, outstanding: 0, paidCount: 0, dueCount: 0,
      billsDue: 0, billsPaid: 0, tenants: 0, vacant: 0 };
    DB.units.forEach(function (u) {
      if (hasTenant(u)) {
        t.tenants++;
        t.expected += rentDue(u);
        t.collected += paidAmount(u, ym);
        if (status(u, ym) === 'paid') t.paidCount++; else t.dueCount++;
      } else {
        t.vacant++;
      }
      BILL_KINDS.forEach(function (k) {
        var b = u.bills[ym] && u.bills[ym][k.id];
        if (!b) return;
        t.billsDue += num(b.amount);
        if (b.paid) t.billsPaid += num(b.amount);
      });
    });
    t.outstanding = Math.max(0, t.expected - t.collected);
    return t;
  }

  function addUnit(name, kind) {
    var id = 'u' + Date.now().toString(36);
    var u = blankUnit({ id: id, kind: kind || 'flat', name: name, floor: 0 });
    DB.units.push(u); save(); return u;
  }
  function removeUnit(id) {
    DB.units = DB.units.filter(function (u) { return u.id !== id; });
    save();
  }

  /* ---------- photos (IndexedDB) ---------- */
  var IDB = (function () {
    var dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise(function (res, rej) {
        if (!('indexedDB' in window)) return rej(new Error('no-idb'));
        var req = indexedDB.open('mafateeh-photos', 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains('photos')) {
            var st = db.createObjectStore('photos', { keyPath: 'id' });
            st.createIndex('unitId', 'unitId', { unique: false });
          }
        };
        req.onsuccess = function () { res(req.result); };
        req.onerror = function () { rej(req.error); };
      });
      return dbp;
    }
    function tx(mode) {
      return open().then(function (db) { return db.transaction('photos', mode).objectStore('photos'); });
    }
    return {
      put: function (rec) {
        return tx('readwrite').then(function (st) {
          return new Promise(function (res, rej) {
            var r = st.put(rec);
            r.onsuccess = function () { res(rec); };
            r.onerror = function () { rej(r.error); };
          });
        });
      },
      byUnit: function (unitId) {
        return tx('readonly').then(function (st) {
          return new Promise(function (res, rej) {
            var r = st.index('unitId').getAll(unitId);
            r.onsuccess = function () { res((r.result || []).sort(function (a, b) { return a.ts - b.ts; })); };
            r.onerror = function () { rej(r.error); };
          });
        });
      },
      all: function () {
        return tx('readonly').then(function (st) {
          return new Promise(function (res, rej) {
            var r = st.getAll();
            r.onsuccess = function () { res(r.result || []); };
            r.onerror = function () { rej(r.error); };
          });
        });
      },
      del: function (id) {
        return tx('readwrite').then(function (st) {
          return new Promise(function (res, rej) {
            var r = st.delete(id);
            r.onsuccess = function () { res(true); };
            r.onerror = function () { rej(r.error); };
          });
        });
      },
      clear: function () {
        return tx('readwrite').then(function (st) {
          return new Promise(function (res, rej) {
            var r = st.clear();
            r.onsuccess = function () { res(true); };
            r.onerror = function () { rej(r.error); };
          });
        });
      }
    };
  })();

  /* compress an image File to a JPEG data URL */
  function compressImage(file, maxSide, quality) {
    maxSide = maxSide || 1400; quality = quality || 0.72;
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight;
        var scale = Math.min(1, maxSide / Math.max(w, h));
        var cw = Math.round(w * scale), ch = Math.round(h * scale);
        var cv = document.createElement('canvas');
        cv.width = cw; cv.height = ch;
        var ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        URL.revokeObjectURL(url);
        try { res(cv.toDataURL('image/jpeg', quality)); } catch (e) { rej(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('bad-image')); };
      img.src = url;
    });
  }

  /* ---------- backup / restore ---------- */
  function exportBackup() {
    return IDB.all().then(function (photos) {
      var payload = { app: 'mafateeh', v: 1, exportedAt: new Date().toISOString(), db: DB, photos: photos };
      return JSON.stringify(payload);
    });
  }

  function importBackup(text) {
    var data = JSON.parse(text);
    if (!data || !data.db || !data.db.units) throw new Error('bad-file');
    DB = data.db;
    DB.units.forEach(function (u) {
      u.months = u.months || {}; u.bills = u.bills || {};
      if (u.notes == null) u.notes = '';
      u.cStart = normDate(u.cStart); u.cEnd = normDate(u.cEnd);
      migrateMonths(u);
    });
    saveNow();
    var photos = data.photos || [];
    return IDB.clear().then(function () {
      return photos.reduce(function (p, rec) { return p.then(function () { return IDB.put(rec); }); }, Promise.resolve());
    }).then(function () { return photos.length; });
  }

  window.Store = {
    KEY: KEY, MONTHS: MONTHS, BILL_KINDS: BILL_KINDS,
    load: load, save: save, saveNow: saveNow, db: function () { return DB; },
    unit: unit, rentDue: rentDue, hasTenant: hasTenant, isPaid: isPaid, paidAmount: paidAmount,
    remaining: remaining, status: status, setPaid: setPaid, setAmount: setAmount,
    monthsWithData: monthsWithData, monthRec: monthRec, monthRange: monthRange, monthBounds: monthBounds, monthList: monthList,
    bill: bill, billsTotal: billsTotal, totals: totals,
    addUnit: addUnit, removeUnit: removeUnit,
    photos: IDB, compressImage: compressImage,
    exportBackup: exportBackup, importBackup: importBackup,
    money: money, num: num, ymOf: ymOf, ymParts: ymParts, ymShift: ymShift, ymLabel: ymLabel,
    monthName: monthName, todayISO: todayISO, arDate: arDate, dateShort: dateShort, normDate: normDate
  };
})();
