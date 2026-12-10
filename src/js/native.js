/* مفاتيح — جسر تطبيق الأندرويد: يعمل فقط داخل التطبيق، ولا يغيّر شيئًا في المتصفح */
(function () {
  'use strict';
  window.__NATIVE_APP__ = !!(window.AndroidBridge && window.AndroidBridge.version);
})();
