/* =====================================================================
   CASA DIFORTI — vendor / base sicura
   Nessuna dipendenza esterna: l'app funziona completamente offline.
   Qui sono definiti solo helper di compatibilita' per browser datati.
   ===================================================================== */
(function () {
  'use strict';
  if (!window.crypto) window.crypto = {};
  if (!window.crypto.getRandomValues) {
    window.crypto.getRandomValues = function (arr) {
      for (var i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
      return arr;
    };
  }
  if (!Number.isFinite) Number.isFinite = function (v) { return typeof v === 'number' && isFinite(v); };
  if (!Array.prototype.includes) Array.prototype.includes = function (v) { return this.indexOf(v) >= 0; };
  if (!Element.prototype.closest) {
    Element.prototype.closest = function (sel) {
      var el = this;
      while (el && el.nodeType === 1) { if (el.matches && el.matches(sel)) return el; el = el.parentElement; }
      return null;
    };
  }
  window.DIFORTI_VENDOR = { name: 'diforti-vendor', version: '12.0.0' };
})();
