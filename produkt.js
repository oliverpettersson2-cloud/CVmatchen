/* ============================================================
   Produktläge — CVmatchen (privat) eller Pathfinder (kommun)
   ------------------------------------------------------------
   Samma kod, två produkter. Adressen avgör vilken som körs, och
   bara den produktens moduler laddas:
   - privat: plus.js, plus-brev.js, lar.js (och senare betalning)
   - kommun: mitt-program.js, mina-erbjudanden.js, mina-uppgifter.js
   - båda: paminnelser.js
   Privata funktioner skickas alltså aldrig till kommunversionen,
   och kommunens kort finns inte i privatversionen.

   På andra adresser (förhandsvisning, lokalt) gäller privat, men
   ?produkt=kommun eller ?produkt=privat byter läge och sparas i
   webbläsaren. På de skarpa adresserna går läget inte att byta.
   Ny kommunadress: lägg till den i KOMMUN.
   ============================================================ */
(function () {
  'use strict';
  var PRIVAT = ['cvmatchen.com', 'www.cvmatchen.com'];
  var KOMMUN = [];
  var MODULER = {
    privat: ['cv-import.js', 'plus.js', 'plus-brev.js', 'lar.js', 'paminnelser.js'],
    kommun: ['cv-import.js', 'mitt-program.js', 'mina-erbjudanden.js', 'mina-uppgifter.js', 'paminnelser.js']
  };

  var host = String(location.hostname || '').toLowerCase();
  var p;
  if (PRIVAT.indexOf(host) >= 0) p = 'privat';
  else if (KOMMUN.indexOf(host) >= 0) p = 'kommun';
  else {
    try {
      var q = new URLSearchParams(location.search).get('produkt');
      if (q === 'privat' || q === 'kommun') localStorage.setItem('cvm_produkt', q);
      p = localStorage.getItem('cvm_produkt');
    } catch (e) {}
    if (p !== 'kommun') p = 'privat';
  }

  window.CVM_PRODUKT = p;
  document.documentElement.setAttribute('data-produkt', p);

  // data-bara="kommun" / data-bara="privat" i sidorna: visas bara i den produkten
  var stil = document.createElement('style');
  stil.textContent = 'html[data-produkt="privat"] [data-bara="kommun"],html[data-produkt="kommun"] [data-bara="privat"]{display:none!important}';
  document.head.appendChild(stil);

  // Privatläget på mobilen: Övningar och språkträning finns bara i kommun-
  // versionen, så fliken Träning blir Intervju och går direkt till träningen.
  if (p === 'privat') {
    var anpassa = function () {
      var flik = document.getElementById('tabBtn-ovningar');
      if (!flik) return;
      var ikon = flik.querySelector('.mob-tab__icon'), text = flik.querySelector('span:not(.mob-tab__icon)');
      if (ikon) ikon.textContent = '🎤';
      if (text) text.textContent = 'Intervju';
      flik.setAttribute('onclick', '');
      flik.onclick = function () { if (typeof window.profileGoToTrain === 'function') window.profileGoToTrain('intervju'); };
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', anpassa); else anpassa();
  }

  // Modulerna klarar att laddas sent: korten ritas när uppdateraHejKort körs
  MODULER[p].forEach(function (fil) {
    var s = document.createElement('script');
    s.src = fil;
    s.async = false;
    document.head.appendChild(s);
  });
})();
