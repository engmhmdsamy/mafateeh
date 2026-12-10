/* مفاتيح — التشغيل والتنقل */
(function () {
  'use strict';
  var S = window.Store, U = window.UI, Sc = window.Screens;
  var App = window.App = window.App || {};

  /* ---------- الوضع الليلي ---------- */
  var THEME_KEY = 'mafateeh.theme';
  function applyTheme(t) {
    App.theme = t === 'dark' ? 'dark' : 'light';
    try { document.documentElement.setAttribute('data-theme', App.theme); } catch (e) {}
    try { localStorage.setItem(THEME_KEY, App.theme); } catch (e) {}
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', App.theme === 'dark' ? '#0E141C' : '#17395F');
  }
  App.applyTheme = applyTheme;
  try { applyTheme(localStorage.getItem(THEME_KEY) || 'light'); } catch (e) { applyTheme('light'); }

  S.load();
  try {
    var savedYm = localStorage.getItem('mafateeh.ym');
    if (savedYm && /^\d{4}-\d{2}$/.test(savedYm)) App.ym = savedYm;
  } catch (e) {}
  if (!App.ym) App.ym = S.ymOf();

  /* ---------- routing ---------- */
  function render(parts) {
    if (parts.length === 0) return Sc.unitsView();
    switch (parts[0]) {
      case 'units': return Sc.unitsView();
      case 'u': return Sc.unitView(parts[1]);
      case 'm': return Sc.monthView(parts[1]);
      case 'bills': return Sc.bills();
      case 'report': return Sc.report(parts[1]);
      case 'receipt': return Sc.receipt(parts[1], parts[2]);
      case 'more': return Sc.more();
      case 'month': return Sc.monthBoard();
      default: return Sc.unitsView();
    }
  }

  /* إعادة الرسم على نفس الشاشة ما بتحركش الصفحة لفوق */
  function route() {
    var h = (location.hash || '#/').replace(/^#/, '');
    var parts = h.split('/').filter(Boolean);
    var same = h === App._route;
    App._route = h;
    var keepY = window.scrollY || window.pageYOffset || 0;
    if (!same) window.scrollTo(0, 0);
    try {
      render(parts);
    } catch (err) {
      try { console.error(err); } catch (e2) {}
      var box = document.getElementById('app');
      if (box) box.innerHTML = '<div class="stack"><div class="card"><div class="card-head"><h2>حصلت مشكلة</h2></div>' +
        '<p class="small muted">الشاشة دي ما فتحتش. ارجع لوحداتي وجرّب تاني.</p>' +
        '<div class="btnrow one mt12"><button class="btn primary" data-href="#/units">رجوع لوحداتي</button></div></div></div>';
    }
    if (same && keepY > 0) {
      requestAnimationFrame(function () { window.scrollTo(0, keepY); });
    }
  }
  App.route = route;
  window.addEventListener('hashchange', route);

  /* ---------- hidden photo inputs ---------- */
  function makeInputs() {
    var cam = document.createElement('input');
    cam.type = 'file'; cam.accept = 'image/*'; cam.capture = 'environment';
    cam.id = 'photoCam'; cam.style.display = 'none';
    document.body.appendChild(cam);
    var gal = document.createElement('input');
    gal.type = 'file'; gal.accept = 'image/*'; gal.multiple = true; gal.id = 'photoGal'; gal.style.display = 'none';
    document.body.appendChild(gal);
    var imp = document.createElement('input');
    imp.type = 'file'; imp.accept = 'application/json,.json'; imp.id = 'backupFile'; imp.style.display = 'none';
    document.body.appendChild(imp);

    var MAX_PHOTOS = 6;
    function onPick(input, unitId) {
      input.onchange = function () {
        var files = Array.prototype.slice.call(input.files || []);
        input.value = '';
        if (!files.length) return;
        S.photos.byUnit(unitId).then(function (cur) {
          var room = MAX_PHOTOS - cur.length;
          if (room <= 0) { U.toast('الحد الأقصى ' + MAX_PHOTOS + ' صور للعقد'); return; }
          var use = files.slice(0, room);
          U.toast(use.length > 1 ? 'جاري حفظ الصور...' : 'جاري حفظ الصورة...');
          var base = Date.now();
          return use.reduce(function (p, f, i) {
            return p.then(function () {
              return S.compressImage(f).then(function (data) {
                return S.photos.put({ id: 'p' + base.toString(36) + i, unitId: unitId, ts: base + i, data: data });
              });
            });
          }, Promise.resolve()).then(function () {
            U.toast(use.length > 1 ? 'تم حفظ ' + use.length + ' صور' : 'تم حفظ الصورة');
            Sc.paintPhotos(unitId);
          });
        }).catch(function () { U.toast('تعذّر حفظ الصورة'); });
      };
    }
    App.pickPhoto = function (unitId, useCamera) {
      var input = document.getElementById(useCamera ? 'photoCam' : 'photoGal');
      onPick(input, unitId);
      input.click();
    };
    imp.onchange = function () {
      var f = imp.files && imp.files[0];
      imp.value = '';
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        S.importBackup(String(r.result)).then(function (n) {
          U.toast('تم استرجاع النسخة (' + n + ' صورة)');
          route();
        }).catch(function () { U.toast('الملف مش نسخة صحيحة'); });
      };
      r.readAsText(f);
    };
    App.importFile = function () { document.getElementById('backupFile').click(); };
  }

  /* ---------- actions ---------- */
  function handleAct(el) {
    var act = el.getAttribute('data-act');
    var id = el.getAttribute('data-id');
    var y = el.getAttribute('data-ym') || Sc.cur();
    var u, rec;

    switch (act) {
      case 'back': history.length > 1 ? history.back() : (location.hash = '#/'); return;
      case 'month-now': Sc.setSel(Sc.cur()); return route();
      case 'theme-toggle': applyTheme(App.theme === 'dark' ? 'light' : 'dark'); return route();
      case 'month-open': Sc.setSel(y); location.hash = '#/m/' + id; return;
      case 'mprev': Sc.setSel(S.ymShift(Sc.sel(), -1)); return route();
      case 'mnext': Sc.setSel(S.ymShift(Sc.sel(), 1)); return route();
      case 'rprev': location.hash = '#/report/' + S.ymShift(window.App.reportYm || Sc.sel(), -1); return;
      case 'rnext': location.hash = '#/report/' + S.ymShift(window.App.reportYm || Sc.sel(), 1); return;

      case 'pay-full':
        u = S.unit(id); if (!u) return;
        S.setPaid(u, y, true);
        U.toast('تم تسجيل دفع ' + u.name + ' لشهر ' + S.monthName(y));
        return route();
      case 'unpay':
        u = S.unit(id); if (!u) return;
        return U.ask('تلغي تسجيل دفع ' + u.name + ' لشهر ' + S.ymLabel(y) + '؟', 'الغي', true).then(function (ok) {
          if (!ok) return;
          S.setPaid(u, y, false);
          U.toast('تم الإلغاء');
          route();
        });
      case 'clear-month':
        u = S.unit(id); if (!u) return;
        return U.ask('تمسح المبلغ المدفوع لشهر ' + S.ymLabel(y) + '؟', 'امسح', true).then(function (ok) {
          if (!ok) return;
          S.setAmount(u, y, 0);
          route();
        });
      case 'bill-toggle':
        u = S.unit(id); if (!u) return;
        var b = S.bill(u, y, el.getAttribute('data-kind'));
        b.paid = !b.paid; S.save();
        return route();
      case 'deposit-toggle':
        u = S.unit(id); if (!u) return;
        u.depositPaid = !u.depositPaid; S.save();
        var dbtn = document.querySelector('[data-act="deposit-toggle"][data-id="' + id + '"]');
        if (dbtn) {
          dbtn.setAttribute('aria-pressed', u.depositPaid ? 'true' : 'false');
          var tl = dbtn.querySelector('.tl');
          if (tl) tl.textContent = u.depositPaid ? 'مدفوع' : 'لسه';
        }
        return;

      case 'photo-cam': return App.pickPhoto(id, true);
      case 'photo-gal': return App.pickPhoto(id, false);
      case 'photo-view': return showPhoto(el.getAttribute('data-pid'));
      case 'photo-del':
        return U.ask('تحذف صورة العقد دي؟', 'احذف', true).then(function (ok) {
          if (!ok) return;
          S.photos.del(el.getAttribute('data-pid')).then(function () {
            U.toast('تم حذف الصورة'); Sc.paintPhotos(id);
          });
        });

      case 'print': return U.print();
      case 'receipt-share': return Sc.shareReceipt(id, y);

      case 'backup-export':
        return S.exportBackup().then(function (text) {
          U.download('mafateeh-' + S.todayISO() + '.json', text);
          S.db().lastBackup = S.todayISO(); S.saveNow();
          U.toast('تم حفظ نسخة على الجهاز');
          route();
        });
      case 'backup-import': return App.importFile();

      case 'add-unit':
        var inp = document.getElementById('newUnitName');
        var nm = (inp && inp.value || '').trim();
        if (!nm) { U.toast('اكتب اسم الوحدة الأول'); if (inp) inp.focus(); return; }
        S.addUnit(nm, el.getAttribute('data-kind'));
        U.toast('تمت إضافة ' + nm);
        return route();
      case 'del-unit':
        u = S.unit(id);
        return U.ask('تحذف ' + (u ? u.name : 'الوحدة') + ' وكل بياناتها؟', 'احذف', true).then(function (ok) {
          if (!ok) return;
          S.removeUnit(id); U.toast('تم الحذف'); route();
        });
      case 'wipe':
        return U.ask('ده هيمسح كل البيانات والصور من التليفون. متأكد؟', 'امسح', true).then(function (ok) {
          if (!ok) return;
          U.ask('آخر تأكيد: كل الإيجارات والفواتير هتتمسح خلاص.', 'امسح كل حاجة', true).then(function (ok2) {
            if (!ok2) return;
            try { localStorage.removeItem(S.KEY); } catch (e) {}
            S.photos.clear().then(function () { location.hash = '#/'; location.reload(); });
          });
        });
      case 'install':
        if (App.deferred && App.deferred.prompt) {
          App.deferred.prompt();
          App.deferred = null; App.canInstall = false;
        } else U.toast('من قائمة كروم اختار «إضافة إلى الشاشة الرئيسية»');
        return;
    }
  }

  function showPhoto(pid) {
    S.photos.byUnit('').catch(function () {});
    S.photos.all().then(function (list) {
      var p = list.filter(function (x) { return x.id === pid; })[0];
      if (!p) return;
      var v = document.getElementById('viewer');
      v.hidden = false;
      v.innerHTML = '<div class="vtop"><span style="font-weight:800">صورة العقد</span>' +
        '<button class="btn sm" data-close="1" style="width:auto;min-height:40px;background:rgba(255,255,255,.15);border:0;color:#fff">إغلاق</button></div>' +
        '<img src="' + p.data + '" alt="صورة العقد">';
      v.onclick = function (e) { if (e.target === v || e.target.closest('[data-close]')) v.hidden = true; };
    });
  }

  /* ---------- input binding ---------- */
  document.addEventListener('change', function (e) {
    var el = e.target;
    var bind = el.getAttribute && el.getAttribute('data-bind');
    if (!bind) return;
    if (bind === 'owner') {
      var db = S.db();
      db.owner = db.owner || {};
      db.owner[el.getAttribute('data-field')] = el.value;
      S.save();
      return;
    }
    var u = S.unit(el.getAttribute('data-unit'));
    if (!u) return;
    if (bind === 'unit') {
      var f = el.getAttribute('data-field');
      u[f] = el.getAttribute('data-num') ? S.num(el.value) : el.value;
      S.save();
      Sc.refreshUnitBits(u.id);
    } else if (bind === 'month') {
      S.setAmount(u, el.getAttribute('data-ym'), el.value);
      Sc.refreshMonth(u.id);
    } else if (bind === 'bill') {
      var b = S.bill(u, el.getAttribute('data-ym'), el.getAttribute('data-kind'));
      b.amount = S.num(el.value);
      S.save();
    }
  });

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el.getAttribute || el.getAttribute('data-bind') !== 'month') return;
    var u = S.unit(el.getAttribute('data-unit'));
    if (!u) return;
    var rem = Math.max(0, S.rentDue(u) - S.num(el.value));
    var rl = document.getElementById('remline');
    if (rl) {
      rl.textContent = S.money(rem);
      rl.style.color = rem > 0 ? '#B3261E' : '#17395F';
    }
  });

  /* ---------- clicks ---------- */
  document.addEventListener('click', function (e) {
    var actEl = e.target.closest('[data-act]');
    if (actEl) { handleAct(actEl); return; }
    var link = e.target.closest('[data-href]');
    if (link) { location.hash = link.getAttribute('data-href'); }
  });

  /* ---------- install + service worker ---------- */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    App.deferred = e; App.canInstall = true;
    if (location.hash.indexOf('more') > -1) route();
  });
  if ('serviceWorker' in navigator && !window.__NATIVE_APP__) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  makeInputs();
  route();
})();
