/* مفاتيح — الشاشات */
(function () {
  'use strict';
  var S = window.Store, U = window.UI;
  var App = window.App = window.App || {};

  function el() { return document.getElementById('app'); }
  function cur() { return S.ymOf(); }
  function sel() { return App.ym || cur(); }
  function setSel(v) { App.ym = v; try { localStorage.setItem('mafateeh.ym', v); } catch (e) {} }

  /* لون مميز لكل وحدة عشان الكروت ما تبقاش شكل واحد */
  var ACCENTS = ['#1F6FB2', '#17876F', '#B4632B', '#6B4FA8', '#2F7D32', '#A6435B', '#7A6A1F'];
  function accentMap(units) {
    var used = {}, out = {};
    units.forEach(function (u) {
      var h = 0, k = String(u.id || u.name || '');
      for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) % 9973;
      var idx = h % ACCENTS.length, n = 0;
      while (used[idx] && n < ACCENTS.length) { idx = (idx + 1) % ACCENTS.length; n++; }
      used[idx] = 1;
      out[u.id] = ACCENTS[idx];
    });
    return out;
  }

  function unitIcon(u) {
    return '<span class="ic">' + (u.kind === 'shop' ? U.icons.building : U.icons.home) + '</span>';
  }

  function chip(u, y) {
    var st = S.status(u, y);
    if (y > cur()) {
      var pf = S.paidAmount(u, y);
      if (pf <= 0) return '<span class="chip grey">شهر جاي</span>';
      return pf >= S.rentDue(u) ? '<span class="chip paid">' + U.icons.check + 'مدفوع مقدم</span>' : '<span class="chip due">ناقص مقدم</span>';
    }
    if (st === 'paid') return '<span class="chip paid">' + U.icons.check + 'مدفوع</span>';
    if (st === 'partial') return '<span class="chip due">ناقص</span>';
    if (st === 'vacant') return '<span class="chip grey">فاضي</span>';
    if (st === 'unset') return '<span class="chip grey">مش محدد</span>';
    return '<span class="chip due">متأخر</span>';
  }

  function oldBar() {
    if (sel() === cur()) return '';
    var fut = sel() > cur();
    return '<div class="oldbar"><span>' + (fut ? 'بتشوف شهر جاي <b>' : 'بتشوف شهر <b>') + S.ymLabel(sel()) + '</b></span>' +
      '<button class="btn sm soft" data-act="month-now">ارجع للشهر الحالي</button></div>';
  }

  function contractLine(u) {
    var a = S.dateShort(u.cStart), b = S.dateShort(u.cEnd);
    if (!a && !b) return '<span class="v muted">لسه ما اتكتبش</span>';
    return '<span class="v">من ' + (a || '—') + ' إلى ' + (b || '—') + '</span>';
  }

  /* ================= الرئيسية ================= */
  function unitsView() {
    var y = cur(), t = S.totals(y);

    var accs = accentMap(S.db().units);
    var cards = S.db().units.map(function (u) {
      var has = S.hasTenant(u), st = S.status(u, y);
      var due = S.rentDue(u), paid = S.paidAmount(u, y), rem = S.remaining(u, y);

      var foot;
      if (!has) {
        foot = '<span class="rem"><small>الإيجار</small>' + S.money(due) + '</span>';
      } else if (st === 'paid') {
        foot = '<span class="rem paid"><small>' + U.icons.check + 'مدفوع</small>' + S.money(paid) + '</span>';
      } else {
        foot = '<span class="rem' + (rem > 0 ? ' due' : '') + '"><small>' +
          (st === 'partial' ? 'ناقص' : 'المتبقي') + '</small>' + S.money(rem || due) + '</span>';
      }

      var notes = (u.notes || '').trim()
        ? '<div class="unotes">' + U.esc(u.notes) + '</div>' : '';

      return '<div class="card ucard' + (has && st === 'paid' ? ' is-paid' : '') + '" style="--ac:' + accs[u.id] + '">' +
        '<div class="uhead">' +
        '<button class="rowlink" data-href="#/u/' + u.id + '">' + unitIcon(u) +
        '<span class="mid"><span class="nm">' + U.esc(u.name) + '</span>' +
        '<span class="tn">' + (has ? U.esc(u.tenant) : 'بدون ساكن') + '</span></span></button>' +
        chip(u, y) + '</div>' +
        '<div class="uinfo"><span class="k">الإيجار</span><span class="v">' + S.money(u.rent) + '</span></div>' +
        '<div class="uinfo"><span class="k">العقد</span>' + contractLine(u) + '</div>' +
        notes +
        '<div class="ufoot">' + foot + '</div>' +
        '<div class="ubtns">' +
        '<button class="btn sm soft" data-href="#/u/' + u.id + '">بيانات الوحدة</button>' +
        '<button class="btn sm" data-href="#/m/' + u.id + '">شهورها والدفع</button>' +
        '</div></div>';
    }).join('');

    el().innerHTML = '<div class="stack">' + secBanner('units') +
      '<div class="sechead"><h2>كل الوحدات</h2>' +
      '<span class="small muted">' + t.tenants + ' ساكن' + (t.vacant ? ' · ' + t.vacant + ' فاضي' : '') + '</span></div>' +
      '<div class="ulist">' + cards + '</div>' +
      '<div class="card"><div class="card-head"><h2>إضافة وحدة</h2></div>' +
      '<label class="field"><span class="lb">اسم الوحدة الجديدة</span><input class="input" id="newUnitName" placeholder="مثال: الشقة الثانية"></label>' +
      '<div class="btnrow mt8"><button class="btn sm soft" data-act="add-unit" data-kind="flat">' + U.icons.plus + ' شقة</button>' +
      '<button class="btn sm soft" data-act="add-unit" data-kind="shop">' + U.icons.plus + ' محل</button></div></div>' +
      '</div>';
    U.appbar({});
    U.tabbar('units');
  }

  /* ================= شهري: لوحة الشهر ================= */
  function boardBounds() {
    var now = S.ymOf(), min = S.ymShift(now, -35), max = S.ymShift(now, 24);
    S.db().units.forEach(function (u) {
      var b = S.monthBounds(u);
      if (b.min < min) min = b.min;
      if (b.max > max) max = b.max;
    });
    return { min: min, max: max };
  }

  function monthBoard() {
    var b = boardBounds();
    if (sel() > b.max) setSel(b.max);
    if (sel() < b.min) setSel(b.min);
    var y = sel(), t = S.totals(y);
    var accs = accentMap(S.db().units);

    var rows = S.db().units.map(function (u) {
      var st = S.status(u, y), has = S.hasTenant(u);
      var due = S.rentDue(u), paid = S.paidAmount(u, y), rem = Math.max(0, due - paid);
      var bot;
      if (!has) {
        bot = '<span class="mrem"><small>الإيجار</small>' + S.money(due) + '</span>';
      } else if (st === 'paid') {
        bot = '<span class="mrem ok"><small>' + U.icons.check + 'مدفوع</small>' + S.money(paid) + '</span>' +
          '<button class="undo" data-act="unpay" data-id="' + u.id + '" data-ym="' + y + '">إلغاء الدفع</button>';
      } else {
        bot = '<span class="mrem' + (rem > 0 ? ' due' : '') + '"><small>' +
          (st === 'partial' ? 'ناقص' : 'المتبقي') + '</small>' + S.money(rem || due) + '</span>' +
          '<button class="paymini" data-act="pay-full" data-id="' + u.id + '" data-ym="' + y + '">' + U.icons.check + 'دفعت</button>';
      }
      return '<div class="mrow' + (has && st === 'paid' ? ' is-paid' : '') + '">' +
        '<button class="mrow-open" data-href="#/m/' + u.id + '">' +
        '<span class="dot" style="--ac:' + accs[u.id] + '"></span>' +
        '<span class="mname">' + U.esc(u.name) + '</span>' + chip(u, y) + '</button>' +
        '<div class="mrow-bot">' + bot + '</div></div>';
    }).join('');

    el().innerHTML = '<div class="stack">' + secBanner('month') + oldBar() + monthBar(b.min, b.max) +
      '<div class="card"><div class="mlabel">شهر <b>' + S.monthName(y) + '</b> ' + S.ymParts(y).y + '</div>' +
      '<div class="stats two">' +
      '<div class="stat hero"><div class="k">المحصّل</div><div class="v">' + S.money(t.collected) + '</div></div>' +
      '<div class="stat warn"><div class="k">المتأخر</div><div class="v">' + S.money(t.outstanding) + '</div></div>' +
      '</div>' +
      '<p class="note">فواتير الشهر ' + S.money(t.billsDue) + ' — المدفوع منها ' + S.money(t.billsPaid) + '</p></div>' +
      '<div class="sechead"><h2>دفعات الشهر</h2><span class="small muted">' + t.paidCount + ' مدفوع' +
      (t.dueCount ? ' · ' + t.dueCount + ' لسه' : '') + '</span></div>' +
      '<div class="mlist">' + rows + '</div>' +
      '<div class="btnrow">' +
      '<button class="btn sm soft" data-href="#/bills">' + U.icons.bills + ' فواتير الشهر</button>' +
      '<button class="btn sm primary" data-href="#/report/' + y + '">' + U.icons.print + ' تقرير الشهر</button>' +
      '</div>' +
      '<p class="center small muted">اضغط على اسم الوحدة تشوف شهورها والإيصال.</p>' +
      '</div>';
    U.appbar({});
    U.tabbar('month');
  }

  /* ================= بيانات الوحدة (الحاجات الثابتة) ================= */
  function unitView(id) {
    var u = S.unit(id);
    if (!u) { location.hash = '#/'; return; }
    var y = cur();

    el().innerHTML = '<div class="stack">' + secBanner('units') +

      '<div class="card">' +
      '<h2 class="cardtitle">بيانات الوحدة</h2>' +
      '<p class="small muted">الحاجات دي بتتسجل مرة واحدة، مش كل شهر.</p>' +

      '<div class="subh">الساكن</div>' +
      '<label class="field"><span class="lb">اسم الساكن</span>' +
      '<input class="input" data-bind="unit" data-field="tenant" data-unit="' + u.id + '" value="' + U.esc(u.tenant) + '" placeholder="اكتب اسم الساكن"></label>' +
      '<label class="field"><span class="lb">رقم التليفون</span>' +
      '<input class="input num" type="tel" inputmode="tel" data-bind="unit" data-field="phone" data-unit="' + u.id + '" value="' + U.esc(u.phone) + '" placeholder="01xxxxxxxxx"></label>' +

      '<div class="subh">الإيجار والنظافة (كل شهر)</div>' +
      '<div class="row2">' +
      '<label class="field"><span class="lb">الإيجار</span><input class="input num" inputmode="numeric" data-bind="unit" data-field="rent" data-num="1" data-unit="' + u.id + '" value="' + (u.rent || '') + '" placeholder="0"></label>' +
      '<label class="field"><span class="lb">النظافة</span><input class="input num" inputmode="numeric" data-bind="unit" data-field="cleaning" data-num="1" data-unit="' + u.id + '" value="' + (u.cleaning || '') + '" placeholder="0"></label></div>' +
      '<p class="note" id="dueline">المطلوب كل شهر = الإيجار + النظافة = <b>' + S.money(S.rentDue(u)) + '</b></p>' +

      '<div class="subh">التأمين (مرة واحدة في أول العقد)</div>' +
      '<div class="row2">' +
      '<label class="field"><span class="lb">مبلغ التأمين</span><input class="input num" inputmode="numeric" data-bind="unit" data-field="deposit" data-num="1" data-unit="' + u.id + '" value="' + (u.deposit || '') + '" placeholder="0"></label>' +
      '<div class="field"><span class="lb">التأمين اتدفع؟</span>' +
      '<button class="tgl" data-act="deposit-toggle" data-id="' + u.id + '" aria-pressed="' + (u.depositPaid ? 'true' : 'false') + '" style="min-height:56px">' +
      '<span class="track"><span class="knob"></span></span><span class="tl">' + (u.depositPaid ? 'مدفوع' : 'لسه') + '</span></button></div></div>' +
      '<p class="note">التأمين مش بيتكرر كل شهر، ومش بيدخل في حساب الشهر.</p>' +

      '<div class="subh">مدة العقد</div>' +
      '<div class="row2">' +
      '<label class="field"><span class="lb">بداية العقد</span><input class="input" type="date" data-bind="unit" data-field="cStart" data-unit="' + u.id + '" value="' + (u.cStart || '') + '"></label>' +
      '<label class="field"><span class="lb">نهاية العقد</span><input class="input" type="date" data-bind="unit" data-field="cEnd" data-unit="' + u.id + '" value="' + (u.cEnd || '') + '"></label></div>' +
      '<p class="note" id="contractline">' + (S.dateShort(u.cStart) || S.dateShort(u.cEnd)
        ? 'العقد من <b>' + (S.dateShort(u.cStart) || '—') + '</b> إلى <b>' + (S.dateShort(u.cEnd) || '—') + '</b>'
        : 'اختار التاريخ من التقويم اللي بيظهر لما تضغط على الخانة.') + '</p>' +

      '<div class="subh">صورة العقد</div>' +
      '<div id="photobox"></div>' +

      '<div class="subh">ملاحظات</div>' +
      '<label class="field"><span class="lb">أي حاجة تحب تفتكرها عن الوحدة</span>' +
      '<textarea class="input" data-bind="unit" data-field="notes" data-unit="' + u.id + '" placeholder="مثال: العداد باسم الساكن، أو الساكن طلب تجديد سنة"></textarea></label>' +
      '</div>' +

      '<div class="btnrow one"><button class="btn primary" data-act="month-open" data-id="' + u.id + '" data-ym="' + y + '">' +
      'شهر ' + S.monthName(y) + ' — الدفع والإيصال</button></div>' +
      '</div>';

    U.appbar({ back: true, title: u.name, sub: 'بيانات الوحدة' });
    U.tabbar('units');
    paintPhotos(u.id);
  }

  var MAX_PHOTOS = 6;

  function paintPhotos(unitId) {
    var box = document.getElementById('photobox');
    if (!box) return;
    S.photos.byUnit(unitId).then(function (list) {
      var thumbs = list.map(function (p, i) {
        return '<div class="pgrid-item">' +
          '<button class="pthumb" data-act="photo-view" data-pid="' + p.id + '" aria-label="صورة العقد رقم ' + (i + 1) + '">' +
          '<img src="' + p.data + '" alt="صورة العقد ' + (i + 1) + '"></button>' +
          '<button class="pdel" data-act="photo-del" data-pid="' + p.id + '" data-id="' + unitId + '" aria-label="حذف الصورة">×</button>' +
          '</div>';
      }).join('');
      var head = list.length
        ? '<div class="pgrid">' + thumbs + '</div>' +
          '<p class="note">' + list.length + ' صورة' + (list.length < MAX_PHOTOS ? ' · تقدر تضيف صفحة تانية' : ' · الحد الأقصى ' + MAX_PHOTOS + ' صور') + '</p>'
        : '<p class="note">لسه مفيش صور. صوّر صفحة العقد الأولى.</p>';
      var add = list.length < MAX_PHOTOS
        ? '<div class="btnrow mt8">' +
          '<button class="btn sm soft" data-act="photo-cam" data-id="' + unitId + '">' + U.icons.camera + ' صوّر صفحة</button>' +
          '<button class="btn sm" data-act="photo-gal" data-id="' + unitId + '">' + U.icons.image + ' من المعرض</button></div>'
        : '';
      box.innerHTML = head + add;
    }).catch(function () {
      box.innerHTML = '<p class="small muted">تعذّر تحميل الصور على هذا الجهاز.</p>';
    });
  }

  /* تحديث جزء الشهر من غير ما الشاشة تترسم من الأول (عشان الصفحة ما تقفزش لفوق) */
  function monthBtns(u, y) {
    var st = S.status(u, y), paid = S.paidAmount(u, y);
    return (st === 'paid' ? '' : '<button class="btn primary span2" data-act="pay-full" data-id="' + u.id + '" data-ym="' + y + '">' + U.icons.check + ' دفعت الشهر كله</button>') +
      (paid > 0 ? '<button class="btn sm grey" data-act="clear-month" data-id="' + u.id + '" data-ym="' + y + '">مسح المدفوع</button>' : '') +
      '<button class="btn sm soft" data-href="#/receipt/' + u.id + '/' + y + '">' + U.icons.receipt + ' إيصال</button>';
  }

  function refreshMonth(id) {
    var u = S.unit(id);
    if (!u) return;
    var y = sel(), rem = S.remaining(u, y);
    var chipEl = document.getElementById('monthchip');
    if (chipEl) chipEl.innerHTML = chip(u, y);
    var rl = document.getElementById('remline');
    if (rl) { rl.textContent = S.money(rem); rl.style.color = rem > 0 ? '#B3261E' : '#17395F'; }
    var bt = document.getElementById('monthbtns');
    if (bt) bt.innerHTML = monthBtns(u, y);
    /* سطر الشهر في القايمة يتحدث في مكانه */
    var now = cur(), row = document.querySelector('.histrow[data-ym="' + y + '"]');
    if (row) {
      var b = histBits(u, y, now);
      var hs = row.querySelector('.hs'), ha = row.querySelector('.ha');
      if (hs) { hs.innerHTML = b.lbl; hs.className = 'hs ' + b.cls; }
      if (ha) ha.textContent = b.has ? S.money(b.paid) : '\u2014';
      row.classList.toggle('paidrow', b.st === 'paid' && b.has);
    }
    /* شريط «اتدفع» يظهر أو يختفي في مكانه */
    var cardEl = bt && bt.closest ? bt.closest('.card') : null;
    if (cardEl) {
      var strip = cardEl.querySelector('.paidstrip'), st = S.status(u, y);
      if (st === 'paid' && !strip) {
        var head = cardEl.querySelector('.card-head');
        if (head) head.insertAdjacentHTML('afterend', '<div class="paidstrip">' + U.icons.check + 'شهر ' + S.monthName(y) + ' اتدفع بالكامل</div>');
      } else if (st !== 'paid' && strip) { strip.remove(); }
    }
  }

  /* تحديث السطور المحسوبة في شاشة بيانات الوحدة بدون إعادة رسم */
  function refreshUnitBits(id) {
    var u = S.unit(id);
    if (!u) return;
    var dl = document.getElementById('dueline');
    if (dl) dl.innerHTML = 'المطلوب كل شهر = الإيجار + النظافة = <b>' + S.money(S.rentDue(u)) + '</b>';
    var cl = document.getElementById('contractline');
    if (cl) {
      var a = S.dateShort(u.cStart), b = S.dateShort(u.cEnd);
      cl.innerHTML = (a || b)
        ? 'العقد من <b>' + (a || '—') + '</b> إلى <b>' + (b || '—') + '</b>'
        : 'اختار التاريخ من التقويم اللي بيظهر لما تضغط على الخانة.';
    }
  }

  /* لافتة القسم: بتوريه انت فين */
  function secBanner(kind) {
    if (kind === 'units') {
      return '<div class="secbanner sec-units">' + U.icons.home +
        '<div><b>وحداتي</b><span>الشقق والمحلات وبياناتها</span></div></div>';
    }
    return '<div class="secbanner sec-month">' + U.icons.cal +
      '<div><b>شهري</b><span>الدفعات والفواتير شهر بشهر</span></div></div>';
  }

  /* شريط التنقل بين الشهور */
  function monthBar(min, max) {
    var y = sel(), b = { min: min, max: max };
    var atMin = y <= b.min, atMax = y >= b.max;
    return '<div class="monthbar">' +
      '<button class="nav-btn" data-act="mprev"' + (atMin ? ' disabled' : '') + ' aria-label="الشهر السابق">\u2039</button>' +
      '<div class="label"><b>' + S.ymLabel(y) + '</b><span>من ' + S.ymLabel(b.min) + ' ل ' + S.ymLabel(y > S.ymOf() ? y : S.ymOf()) + '</span></div>' +
      '<button class="nav-btn" data-act="mnext"' + (atMax ? ' disabled' : '') + ' aria-label="الشهر التالي">\u203a</button>' +
      '</div>';
  }

  /* شكل سطر الشهر في القايمة (بيستخدم في الرسم وفي التحديث من غير إعادة رسم) */
  function histBits(u, k, now) {
    var st = S.status(u, k), has = S.monthsWithData(u).indexOf(k) > -1, fut = k > now;
    var lbl = !has ? (fut ? 'شهر جاي' : 'مش مسجل')
      : (st === 'paid' ? (fut ? U.icons.check + 'مدفوع مقدم' : U.icons.check + 'مدفوع')
      : (st === 'partial' ? 'ناقص' : (st === 'vacant' ? 'فاضي' : 'متأخر')));
    return { lbl: lbl, cls: !has ? 'none' : (st === 'paid' ? 'ok' : 'due'), has: has, st: st, paid: S.paidAmount(u, k) };
  }

  /* ================= الشهر (الدفع والإيصال) ================= */
  function monthView(id) {
    var u = S.unit(id);
    if (!u) { location.hash = '#/'; return; }
    var bd = S.monthBounds(u);
    if (sel() > bd.max) setSel(bd.max);
    if (sel() < bd.min) setSel(bd.min);
    var y = sel(), now = cur(), due = S.rentDue(u), paid = S.paidAmount(u, y);
    var rem = Math.max(0, due - paid), st = S.status(u, y);

    var billRows = S.BILL_KINDS.map(function (b) {
      var r = S.bill(u, y, b.id);
      return '<div class="bill"><span class="bname">' + b.name + '</span>' +
        '<span class="bamt"><input class="input num" inputmode="numeric" data-bind="bill" data-unit="' + u.id + '" data-ym="' + y + '" data-kind="' + b.id + '" value="' + (r.amount || '') + '" placeholder="0" aria-label="مبلغ ' + b.name + '"></span>' +
        '<span class="btgl"><button class="tgl" data-act="bill-toggle" data-id="' + u.id + '" data-ym="' + y + '" data-kind="' + b.id + '" aria-pressed="' + (r.paid ? 'true' : 'false') + '">' +
        '<span class="track"><span class="knob"></span></span><span class="tl">' + (r.paid ? 'دفعت' : 'لأ') + '</span></button></span></div>';
    }).join('');

    var hist = S.monthList(u).map(function (k) {
      var b = histBits(u, k, now);
      return '<button class="histrow' + (k === y ? ' now' : '') + (b.st === 'paid' && b.has ? ' paidrow' : '') + '" data-act="month-open" data-id="' + u.id + '" data-ym="' + k + '">' +
        '<span class="hm">' + S.ymLabel(k) + '</span>' +
        '<span class="hs ' + b.cls + '">' + b.lbl + '</span>' +
        '<span class="ha">' + (b.has ? S.money(b.paid) : '\u2014') + '</span></button>';
    }).join('');

    el().innerHTML = '<div class="stack">' + secBanner('month') + oldBar() + monthBar(bd.min, bd.max) +

      '<div class="card"><div class="card-head"><h2>شهر ' + S.monthName(y) + ' ' + S.ymParts(y).y + '</h2><span id="monthchip">' + chip(u, y) + '</span></div>' +
      (st === 'paid' ? '<div class="paidstrip">' + U.icons.check + 'شهر ' + S.monthName(y) + ' اتدفع بالكامل</div>' : '') +
      '<div class="kv big"><span class="k">المطلوب</span><b>' + S.money(due) + '</b></div>' +
      '<p class="note" style="margin-top:0">الإيجار ' + S.money(u.rent) + ' + النظافة ' + S.money(u.cleaning) + '</p>' +
      '<label class="field mt12"><span class="lb">المبلغ المدفوع</span>' +
      '<input class="input num money" inputmode="numeric" data-bind="month" data-unit="' + u.id + '" data-ym="' + y + '" data-due="' + due + '" value="' + (paid || '') + '" placeholder="0"></label>' +
      '<div class="kv big"><span class="k">المتبقي</span><b id="remline" style="color:' + (rem > 0 ? '#B3261E' : '#17395F') + '">' + S.money(rem) + '</b></div>' +
      '<div class="btnrow mt12" id="monthbtns">' + monthBtns(u, y) + '</div>' +
      (y > now ? '<p class="note">شهر جاي لسه ما جاش — أي مبلغ هتسجله بيتحفظ على الشهر ده كدفع مقدم.</p>' : '') + '</div>' +

      '<div class="card"><div class="card-head"><h2>فواتير ' + S.monthName(y) + '</h2><span class="amount small">' + S.money(S.billsTotal(u, y)) + '</span></div>' + billRows + '</div>' +

      '<div class="card"><div class="card-head"><h2>سجل الشهور</h2><span class="small muted">اضغط على الشهر اللي عايز تسجله</span></div>' + hist + '</div>' +

      '</div>';

    U.appbar({ back: true, title: u.name, sub: 'شهر ' + S.ymLabel(y) });
    U.tabbar('month');
  }

  window.Screens = {
    unitsView: unitsView, monthBoard: monthBoard, unitView: unitView, monthView: monthView, paintPhotos: paintPhotos,
    refreshMonth: refreshMonth, refreshUnitBits: refreshUnitBits, accentMap: accentMap,
    boardBounds: boardBounds, secBanner: secBanner, monthBar: monthBar, oldBar: oldBar,
    setSel: setSel, sel: sel, cur: cur, chip: chip
  };
})();

/* ================= الفواتير ================= */
(function () {
  'use strict';
  var S = window.Store, U = window.UI, Sc = window.Screens;

  function bills() {
    var y = Sc.sel(), t = S.totals(y);
    var accs = Sc.accentMap(S.db().units);
    var blocks = S.db().units.map(function (u) {
      var rows = S.BILL_KINDS.map(function (b) {
        var r = S.bill(u, y, b.id);
        return '<div class="bill"><span class="bname">' + b.name + '</span>' +
          '<span class="bamt"><input class="input num" inputmode="numeric" data-bind="bill" data-unit="' + u.id + '" data-ym="' + y + '" data-kind="' + b.id + '" value="' + (r.amount || '') + '" placeholder="0" aria-label="مبلغ ' + b.name + '"></span>' +
          '<span class="btgl"><button class="tgl" data-act="bill-toggle" data-id="' + u.id + '" data-ym="' + y + '" data-kind="' + b.id + '" aria-pressed="' + (r.paid ? 'true' : 'false') + '">' +
          '<span class="track"><span class="knob"></span></span><span class="tl">' + (r.paid ? 'دفعت' : 'لأ') + '</span></button></span></div>';
      }).join('');
      return '<div class="card tight"><div class="card-head" style="margin-bottom:2px">' +
        '<h2 style="font-size:17px;color:var(--ink);display:flex;align-items:center;gap:8px"><span class="dot" style="--ac:' + accs[u.id] + '"></span>' + U.esc(u.name) + '</h2>' +
        '<span class="amount small">' + S.money(S.billsTotal(u, y)) + '</span></div>' + rows + '</div>';
    }).join('');

    document.getElementById('app').innerHTML = '<div class="stack">' + Sc.secBanner('month') + Sc.oldBar() + Sc.monthBar(Sc.boardBounds().min, Sc.boardBounds().max) +
      '<div class="card monthcard"><div class="mlabel">فواتير شهر <b>' + S.monthName(y) + '</b> ' + S.ymParts(y).y + '</div>' +
      '<div class="stats two">' +
      '<div class="stat"><div class="k">إجمالي الفواتير</div><div class="v">' + S.money(t.billsDue) + '</div></div>' +
      '<div class="stat hero"><div class="k">المدفوع منها</div><div class="v">' + S.money(t.billsPaid) + '</div></div>' +
      '</div><p class="note">الباقي ' + S.money(Math.max(0, t.billsDue - t.billsPaid)) + '</p></div>' +
      '<div class="ulist">' + blocks + '</div>' +
      '<p class="center small muted">اكتب المبلغ واضغط المفتاح عشان تسجّل إن الفاتورة اتدفعت.</p></div>';
    U.appbar({});
    U.tabbar('bills');
  }

  /* ================= تقرير الشهر ================= */
  function report(y) {
    y = y || Sc.sel();
    window.App.reportYm = y;
    var t = S.totals(y), p = S.ymParts(y);
    var sumRent = 0, sumClean = 0;
    var rows = S.db().units.map(function (u) {
      var g = (u.bills[y] && u.bills[y].gas) || {}, w = (u.bills[y] && u.bills[y].water) || {}, e = (u.bills[y] && u.bills[y].elec) || {};
      var rent = S.hasTenant(u) ? S.num(u.rent) : 0, clean = S.hasTenant(u) ? S.num(u.cleaning) : 0;
      sumRent += rent; sumClean += clean;
      var bsum = S.num(g.amount) + S.num(w.amount) + S.num(e.amount);
      var total = rent + clean + bsum;
      var st = S.status(u, y);
      var state = st === 'vacant' ? 'فاضي' : (st === 'paid' ? 'مدفوع' : (st === 'partial' ? 'ناقص' : 'لم يُدفع'));
      return '<tr>' +
        '<td>' + U.esc(u.name) + '</td>' +
        '<td>' + U.esc((u.tenant || '').trim() || '—') + '</td>' +
        '<td class="num">' + S.money(rent) + '</td>' +
        '<td class="num">' + S.money(clean) + '</td>' +
        '<td class="num">' + S.money(g.amount) + '</td>' +
        '<td class="num">' + S.money(w.amount) + '</td>' +
        '<td class="num">' + S.money(e.amount) + '</td>' +
        '<td class="num">' + S.money(total) + '</td>' +
        '<td>' + state + '</td></tr>';
    }).join('');

    document.getElementById('app').innerHTML = '<div class="stack">' +
      '<div class="noprint"><div class="monthbar">' +
      '<button class="nav-btn" data-act="rprev" aria-label="الشهر السابق">‹</button>' +
      '<div class="label"><b>تقرير شهر</b><span>' + S.ymLabel(y) + '</span></div>' +
      '<button class="nav-btn" data-act="rnext" aria-label="الشهر التالي">›</button></div>' +
      '<div class="btnrow mt12"><button class="btn primary" data-act="print">' + U.icons.print + ' طباعة / حفظ PDF</button>' +
      '<button class="btn" data-act="back">رجوع</button></div></div>' +
      '<div class="sheet" id="sheet">' +
      '<div class="sheet-head"><div><div class="t">مفاتيح</div><div class="s">إيجارات وفواتير</div></div>' +
      '<div class="d">تقرير شهر<br><b style="font-size:16px;color:#111418">' + S.monthName(y) + ' ' + p.y + '</b><br>تاريخ الطباعة: ' + S.arDate(S.todayISO()) + '</div></div>' + ownerHTML() +
      '<table class="tbl"><thead><tr><th>الوحدة</th><th>الساكن</th><th>الإيجار</th><th>النظافة</th><th>غاز</th><th>مياه</th><th>كهرباء</th><th>الإجمالي</th><th>الحالة</th></tr></thead>' +
      '<tbody>' + rows +
      '<tr class="tot"><td colspan="2">الإجمالي</td>' +
      '<td class="num">' + S.money(sumRent) + '</td>' +
      '<td class="num">' + S.money(sumClean) + '</td>' +
      '<td colspan="3" class="num">فواتير: ' + S.money(t.billsDue) + '</td>' +
      '<td class="num">' + S.money(sumRent + sumClean + t.billsDue) + '</td>' +
      '<td>' + t.paidCount + '/' + (t.paidCount + t.dueCount) + '</td></tr></tbody></table>' +
      '<div class="mt16" style="display:flex;gap:18px;font-size:14px;font-weight:700;flex-wrap:wrap">' +
      '<span>الإيجارات المحصّلة: <b>' + S.money(t.collected) + '</b></span>' +
      '<span>المتأخر: <b>' + S.money(t.outstanding) + '</b></span>' +
      '<span>الفواتير المدفوعة: <b>' + S.money(t.billsPaid) + '</b></span></div>' +
      '<div class="sign"><span>توقيع المستلم</span><span>توقيع المحصل</span></div>' +
      '</div>' +
      '<p class="center small muted noprint">لو الجدول مش ظاهر كله، اسحبه لليسار. وللطباعة اضغط «طباعة / حفظ PDF» فوق.</p>' +
      '</div>';
    U.appbar({ back: true, title: 'تقرير ' + S.monthName(y), sub: 'سنة ' + p.y });
    U.tabbar('month');
  }

  /* ================= إيصال ================= */
  function ownerHTML() {
    var o = S.db().owner || {};
    var nm = (o.name || '').trim(), ph = [o.phone, o.phone2].map(function (x) { return (x || '').trim(); }).filter(Boolean);
    var ad = (o.address || '').trim();
    if (!nm && !ph.length && !ad) return '';
    return '<div class="ownerline"><span class="ol">صاحب العمارة</span> <b>' + U.esc(nm || '—') + '</b>' +
      (ph.length ? '<span class="op">☎ ' + ph.map(U.esc).join(' · ') + '</span>' : '') +
      (ad ? '<span class="op">' + U.esc(ad) + '</span>' : '') + '</div>';
  }

  function receipt(id, y) {
    var u = S.unit(id);
    if (!u) { location.hash = '#/'; return; }
    y = y || Sc.sel();
    var rent = S.num(u.rent), clean = S.num(u.cleaning);
    var bills = S.BILL_KINDS.map(function (b) {
      return { name: b.name, amount: S.num(S.bill(u, y, b.id).amount) };
    }).filter(function (b) { return b.amount > 0; });
    var billsSum = bills.reduce(function (a, b) { return a + b.amount; }, 0);
    var total = rent + clean + billsSum;
    var paidAmt = S.paidAmount(u, y);
    var rec = S.monthRec(u, y);
    var no = y.replace('-', '') + '-' + u.id.toUpperCase();

    var lines = '<div class="receipt-line"><span>الوحدة</span><b>' + U.esc(u.name) + '</b></div>' +
      '<div class="receipt-line"><span>الساكن</span><b>' + U.esc((u.tenant || '').trim() || '—') + '</b></div>' +
      '<div class="receipt-line"><span>عن شهر</span><b>' + S.ymLabel(y) + '</b></div>' +
      '<div class="divider"></div>' +
      '<div class="receipt-line"><span>الإيجار</span><b>' + S.money(rent) + '</b></div>' +
      '<div class="receipt-line"><span>النظافة</span><b>' + S.money(clean) + '</b></div>' +
      bills.map(function (b) { return '<div class="receipt-line"><span>' + b.name + '</span><b>' + S.money(b.amount) + '</b></div>'; }).join('');

    document.getElementById('app').innerHTML = '<div class="stack">' +
      '<div class="noprint"><div class="btnrow"><button class="btn primary" data-act="receipt-share" data-id="' + u.id + '" data-ym="' + y + '">' + U.icons.share + ' مشاركة الإيصال</button>' +
      '<button class="btn" data-act="print">' + U.icons.print + ' طباعة</button></div></div>' +
      '<div class="sheet" id="sheet">' +
      '<div class="sheet-head"><div><div class="t">مفاتيح</div><div class="s">إيجارات وفواتير</div></div>' +
      '<div class="d">إيصال استلام<br>رقم: <b>' + no + '</b><br>' + S.arDate((rec && rec.date) || S.todayISO()) + '</div></div>' +
      ownerHTML() + lines +
      '<div class="receipt-total"><span>الإجمالي</span><span>' + S.money(total) + '</span></div>' +
      '<div class="mt12"><div class="receipt-line"><span>المدفوع</span><b style="color:#17395F">' + S.money(paidAmt) + '</b></div>' +
      '<div class="receipt-line"><span>المتبقي</span><b style="color:' + (total - paidAmt > 0 ? '#B3261E' : '#17395F') + '">' + S.money(Math.max(0, total - paidAmt)) + '</b></div></div>' +
      '<p class="small muted mt12">إيصال إيجار ' + S.ymLabel(y) + ' — ' + U.esc(u.name) + '. شكراً لتعاونكم.</p>' +
      '<div class="sign"><span>توقيع المستلم</span><span>توقيع المحصل</span></div>' +
      '</div></div>';
    U.appbar({ back: true, title: 'إيصال ' + S.monthName(y), sub: u.name });
    U.tabbar('month');
  }

  function receiptCanvas(id, y) {
    var u = S.unit(id), rec = S.monthRec(u, y);
    var rent = S.num(u.rent), clean = S.num(u.cleaning);
    var bills = S.BILL_KINDS.map(function (b) { return { name: b.name, amount: S.num(S.bill(u, y, b.id).amount) }; })
      .filter(function (b) { return b.amount > 0; });
    var billsSum = bills.reduce(function (a, b) { return a + b.amount; }, 0);
    var total = rent + clean + billsSum;
    var paidAmt = S.paidAmount(u, y);
    var no = y.replace('-', '') + '-' + u.id.toUpperCase();

    var oo = S.db().owner || {};
    var oPh = [oo.phone, oo.phone2].map(function (x) { return (x || '').trim(); }).filter(Boolean).join('  -  ');
    var oNm = (oo.name || '').trim();
    var oExtra = (oNm || oPh) ? 110 : 0;
    var lineCount = 3 + 2 + bills.length;
    var W = 1080, H = oExtra + 470 + 20 + lineCount * 68 + 170 + 150 + 340, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    c.direction = 'rtl'; c.textAlign = 'right'; c.textBaseline = 'alphabetic';
    var F = 'Cairo, Tahoma, sans-serif';

    c.fillStyle = '#17395F'; c.fillRect(0, 0, W, 190);
    c.fillStyle = '#fff'; c.font = '800 64px ' + F; c.textAlign = 'right'; c.fillText('مفاتيح', W - 70, 105);
    c.font = '600 30px ' + F; c.fillStyle = 'rgba(255,255,255,.85)';
    c.fillText('إيجارات وفواتير', W - 70, 155);

    c.fillStyle = '#111418'; c.font = '800 46px ' + F;
    c.fillText('إيصال استلام إيجار', W - 70, 280);
    c.font = '600 26px ' + F; c.fillStyle = '#5B6672';
    c.fillText('رقم الإيصال: ' + no, W - 70, 325);
    c.fillText('التاريخ: ' + S.arDate((rec && rec.date) || S.todayISO()), W - 70, 365);

    var yy = 430;
    if (oNm || oPh) {
      c.fillStyle = '#17395F'; c.font = '800 32px ' + F; c.textAlign = 'right';
      c.fillText('صاحب العمارة: ' + (oNm || '—'), W - 70, 415);
      c.fillStyle = '#5B6672'; c.font = '600 28px ' + F;
      if (oPh) c.fillText('تليفون: ' + oPh, W - 70, 458);
      yy = 430 + 70;
    }
    function line(label, value) {
      c.textAlign = 'right';
      c.font = '600 32px ' + F; c.fillStyle = '#5B6672';
      c.fillText(label, W - 70, yy);
      c.textAlign = 'left';
      c.font = '800 32px ' + F; c.fillStyle = '#111418';
      c.fillText(value, 70, yy);
      c.strokeStyle = '#DCE2E9'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(70, yy + 18); c.lineTo(W - 70, yy + 18); c.stroke();
      yy += 68;
    }
    line('الوحدة', u.name);
    line('الساكن', (u.tenant || '').trim() || '—');
    line('عن شهر', S.ymLabel(y));
    yy += 20;
    line('الإيجار', S.money(rent));
    line('النظافة', S.money(clean));
    bills.forEach(function (b) { line(b.name, S.money(b.amount)); });

    c.fillStyle = '#E7EEF6'; c.fillRect(70, yy + 10, W - 140, 110);
    c.fillStyle = '#17395F'; c.font = '800 40px ' + F;
    c.textAlign = 'right'; c.fillText('الإجمالي', W - 100, yy + 80);
    c.textAlign = 'left'; c.fillText(S.money(total), 100, yy + 80);
    yy += 170;

    c.textAlign = 'right';
    c.font = '800 32px ' + F; c.fillStyle = '#17395F';
    c.fillText('المدفوع: ' + S.money(paidAmt), W - 70, yy);
    c.fillStyle = total - paidAmt > 0 ? '#B3261E' : '#17395F';
    c.fillText('المتبقي: ' + S.money(Math.max(0, total - paidAmt)), W - 70, yy + 55);
    yy += 130;

    c.fillStyle = '#5B6672'; c.font = '600 26px ' + F;
    c.fillText('إيصال إيجار ' + S.ymLabel(y) + ' — ' + u.name, W - 70, yy);

    var sigY = H - 200;
    c.strokeStyle = '#9AA3AE'; c.setLineDash([6, 6]);
    c.beginPath(); c.moveTo(W - 90, sigY); c.lineTo(W / 2 + 20, sigY); c.stroke();
    c.beginPath(); c.moveTo(W / 2 - 20, sigY); c.lineTo(90, sigY); c.stroke();
    c.setLineDash([]);
    c.textAlign = 'center';
    c.fillText('توقيع المستلم', W - 250, sigY + 46);
    c.fillText('توقيع المحصل', 250, sigY + 46);
    return cv;
  }

  function shareReceipt(id, y) {
    var cv = receiptCanvas(id, y);
    cv.toBlob(function (blob) {
      if (!blob) { U.toast('تعذّر تجهيز الصورة'); return; }
      U.shareImage(blob, 'receipt-' + y + '.png', 'إيصال إيجار ' + S.ymLabel(y));
    }, 'image/png');
  }

  /* ================= المزيد ================= */
  function more() {
    var db = S.db();
    var unitRows = db.units.map(function (u) {
      return '<div class="kv"><span class="k">' + U.esc(u.name) + ' · ' + (u.kind === 'shop' ? 'محل' : 'شقة') + '</span>' +
        '<button class="btn sm danger" data-act="del-unit" data-id="' + u.id + '" style="min-height:38px;padding:2px 12px;width:auto;font-size:13px">حذف</button></div>';
    }).join('');

    var installCard = window.__NATIVE_APP__ ? '' :
      '<div class="card"><div class="card-head"><h2>تثبيت التطبيق على الشاشة</h2></div>' +
      '<p class="small muted">افتح التطبيق من متصفح كروم، واضغط قائمة النقط الثلاث فوق، واختار <b>«إضافة إلى الشاشة الرئيسية»</b>. هيبقى زي أي تطبيق على التليفون ويفتح من غير نت.</p>' +
      (window.App && window.App.canInstall ? '<div class="btnrow one mt12"><button class="btn sm soft" data-act="install">تثبيت الآن</button></div>' : '') +
      '</div>';

    var ow = db.owner || {};
    function of(f, lb, ph, im) {
      return '<label class="field"><span class="lb">' + lb + '</span><input class="input" data-bind="owner" data-field="' + f + '"' +
        (im ? ' inputmode="tel"' : '') + ' placeholder="' + ph + '" value="' + U.esc(ow[f] || '') + '"></label>';
    }
    var dark = window.App && window.App.theme === 'dark';
    document.getElementById('app').innerHTML = '<div class="stack">' +
      '<div class="card"><div class="card-head"><h2>المظهر</h2></div>' +
      '<button class="themeswitch" data-act="theme-toggle" aria-pressed="' + (dark ? 'true' : 'false') + '">' +
      '<span class="ti">' + (dark ? '🌙' : '☀️') + '</span><span class="tt">' + (dark ? 'الوضع الليلي شغّال' : 'الوضع الليلي مقفول') + '</span>' +
      '<span class="track"><span class="knob"></span></span></button></div>' +
      '<div class="card"><div class="card-head"><h2>بيانات صاحب العمارة</h2></div>' +
      '<p class="small muted">اكتبها مرة واحدة، وهتظهر على كل إيصال وتقرير عشان الساكن يعرف مين اللي أصدره.</p>' +
      of('name', 'الاسم', 'اسم صاحب العمارة') + of('phone', 'رقم التليفون', '01xxxxxxxxx', true) +
      of('phone2', 'رقم تاني (اختياري)', '01xxxxxxxxx', true) + of('address', 'العنوان (اختياري)', 'عنوان العمارة') +
      '<p class="tiny muted mt8">بيتحفظ لوحده أول ما تكتب.</p></div>' +
      '<div class="card"><div class="card-head"><h2>النسخة الاحتياطية</h2></div>' +
      '<p class="small muted">احفظ نسخة على تليفونك كل فترة. لو التليفون اتغير أو البيانات اتمسحت، ترجّعها من نفس الملف.</p>' +
      '<div class="okbar mt12">آخر نسخة: ' + (db.lastBackup ? S.arDate(db.lastBackup) : 'لسه ما اتعملتش') + '</div>' +
      '<div class="btnrow mt12"><button class="btn sm primary" data-act="backup-export">' + U.icons.save + ' حفظ نسخة</button>' +
      '<button class="btn sm" data-act="backup-import">' + U.icons.image + ' استرجاع نسخة</button></div></div>' +

      installCard +

      '<div class="card"><div class="card-head"><h2>الوحدات</h2></div>' + unitRows +
      '<div class="divider"></div>' +
      '<label class="field"><span class="lb">إضافة وحدة جديدة</span><input class="input" id="newUnitName" placeholder="مثال: الشقة الثانية"></label>' +
      '<div class="btnrow"><button class="btn sm soft" data-act="add-unit" data-kind="flat">' + U.icons.plus + ' شقة</button>' +
      '<button class="btn sm soft" data-act="add-unit" data-kind="shop">' + U.icons.plus + ' محل</button></div></div>' +

      '<div class="card"><div class="card-head"><h2>عن التطبيق</h2></div>' +
      '<p class="small muted">مفاتيح — تطبيق لمتابعة إيجارات الشقق والمحلات وفواتير الغاز والمياه والكهرباء. البيانات محفوظة على تليفونك بس، والتطبيق يشتغل من غير إنترنت.</p>' +
      '<p class="small muted mt8">هدية من محمد لوالده الحاج سامي 🤍</p>' +
      '<p class="tiny muted mt8">الإصدار 1.7</p></div>' +

      '<div class="card"><button class="btn danger" data-act="wipe">حذف كل البيانات</button></div>' +
      '</div>';
    U.appbar({});
    U.tabbar('more');
  }

  window.Screens.bills = bills;
  window.Screens.report = report;
  window.Screens.receipt = receipt;
  window.Screens.more = more;
  window.Screens.shareReceipt = shareReceipt;
  window.Screens.receiptCanvas = receiptCanvas;
})();
