// Обычный (не модульный) скрипт: недостающее в старых Android System WebView и понятный экран, если игра не смогла стартовать.
(function () {
  function add(o, k, f) { if (!o[k]) Object.defineProperty(o, k, { value: f, writable: true, configurable: true }); }
  add(Object, "hasOwn", function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  add(Array.prototype, "at", function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; });
  add(Array.prototype, "findLast", function (f) { for (var i = this.length - 1; i >= 0; i--) if (f(this[i], i, this)) return this[i]; });
  add(Array.prototype, "findLastIndex", function (f) { for (var i = this.length - 1; i >= 0; i--) if (f(this[i], i, this)) return i; return -1; });
  add(String.prototype, "replaceAll", function (a, b) { return a instanceof RegExp ? this.replace(a, b) : this.split(a).join(typeof b === "function" ? b(a) : b); });
  add(window, "structuredClone", function (x) { return x === undefined ? x : JSON.parse(JSON.stringify(x)); });
  setTimeout(function () {
    var a = document.getElementById("app"); if (a.firstChild) return;
    a.innerHTML = '<div style="padding:28vh 24px;text-align:center"><h2>Игра не запустилась</h2><p style="margin-top:14px">Обнови в Google Play приложение «Android System WebView» и Chrome, затем открой игру снова.</p></div>';
  }, 20000);
})();
