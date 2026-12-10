/* مفاتيح — عناصر الواجهة المشتركة */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var I = {
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7.2" r="4.2"/><path d="M12 11.4V21"/><path d="M12 15.2H7.6"/><path d="M12 18.6H8.4"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5L12 4l8 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V6.5L12 3l8 3.5V20"/><path d="M9 20v-5h6v5"/><path d="M8 9h2M14 9h2M8 12.5h2M14 12.5h2"/></svg>',
    bills: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9V3h10v6"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 14h10v7H7z"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.4 10.8l7.2-4.2M8.4 13.2l7.2 4.2"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5A2.5 2.5 0 015.5 6h1.7l1.2-2h6.2l1.2 2h1.7A2.5 2.5 0 0120 8.5v8A2.5 2.5 0 0117.5 19h-11A2.5 2.5 0 014 16.5z"/><circle cx="12" cy="12.5" r="3.2"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/></svg>',
    receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h7V3"/><path d="M8 15h8"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>'
  };

  var toastTimer = null;
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }

  function appbar(opts) {
    var bar = document.getElementById('appbar');
    if (!bar) return;
    if (opts.back) {
      bar.innerHTML =
        '<div class="appbar-inner">' +
        '<button class="back" data-act="back" aria-label="رجوع">' + I.back + '</button>' +
        '<div class="brand-text"><div class="appbar-title">' + esc(opts.title || '') + '</div>' +
        (opts.sub ? '<div class="appbar-sub">' + esc(opts.sub) + '</div>' : '') + '</div>' +
        '</div>';
    } else {
      bar.innerHTML =
        '<div class="appbar-inner">' +
        '<div class="brand-key">' + I.key.replace('<svg', '<svg width="26" height="26"') + '</div>' +
        '<div class="brand-text"><h1>مفاتيح</h1><div class="sub">إيجارات وفواتير</div></div>' +
        '</div>';
    }
  }

  var TABS = [
    { id: 'units', label: 'وحداتي', href: '#/units', icon: 'home' },
    { id: 'month', label: 'شهري', href: '#/month', icon: 'cal' },
    { id: 'bills', label: 'الفواتير', href: '#/bills', icon: 'bills' },
    { id: 'more', label: 'المزيد', href: '#/more', icon: 'more' }
  ];
  function tabbar(active) {
    var nav = document.getElementById('tabbar');
    if (!nav) return;
    nav.innerHTML = TABS.map(function (t) {
      var on = t.id === active;
      return '<button class="tab' + (on ? ' on' : '') + '" data-href="' + t.href + '" aria-current="' + (on ? 'page' : 'false') + '">' +
        I[t.icon] + '<span>' + t.label + '</span>' +
        (on ? '<span class="pip"></span>' : '<span style="height:3px"></span>') + '</button>';
    }).join('');
  }

  function ask(message, okLabel, danger) {
    return new Promise(function (resolve) {
      var wrap = document.createElement('div');
      wrap.className = 'viewer';
      wrap.style.background = 'rgba(10,18,14,.55)';
      wrap.style.justifyContent = 'center';
      wrap.innerHTML =
        '<div class="card" style="max-width:420px;margin:0 auto">' +
        '<p style="font-weight:800;font-size:17px;margin-bottom:14px">' + esc(message) + '</p>' +
        '<div class="btnrow"><button class="btn sm" data-x="no">إلغاء</button>' +
        '<button class="btn sm ' + (danger ? 'danger' : 'primary') + '" data-x="yes">' + esc(okLabel || 'تمام') + '</button></div>' +
        '</div>';
      document.body.appendChild(wrap);
      wrap.addEventListener('click', function (e) {
        var b = e.target.closest('[data-x]');
        if (!b) return;
        wrap.remove();
        resolve(b.getAttribute('data-x') === 'yes');
      });
    });
  }

  function printPage() {
    if (window.__NATIVE_APP__ && window.AndroidBridge && window.AndroidBridge.printPage) {
      window.AndroidBridge.printPage();
      return;
    }
    window.print();
  }

  function download(filename, text, mime) {
    if (window.__NATIVE_APP__ && window.AndroidBridge && window.AndroidBridge.saveFile) {
      window.AndroidBridge.saveFile(filename, text);
      return;
    }
    var blob = new Blob([text], { type: mime || 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function shareImage(blob, filename, title) {
    if (window.__NATIVE_APP__ && window.AndroidBridge && window.AndroidBridge.shareImage) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = String(fr.result || '');
        var i = s.indexOf(',');
        window.AndroidBridge.shareImage(i >= 0 ? s.slice(i + 1) : s, filename, title || '');
      };
      fr.readAsDataURL(blob);
      return;
    }
    var file = new File([blob], filename, { type: blob.type || 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: title || '' }).catch(function () {});
      return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    toast('تم تنزيل الصورة');
  }

  window.UI = {
    esc: esc, icons: I, toast: toast, appbar: appbar, tabbar: tabbar, ask: ask,
    print: printPage, download: download, shareImage: shareImage
  };
})();
