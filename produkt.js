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
    privat: ['plus.js', 'plus-brev.js', 'lar.js', 'paminnelser.js'],
    kommun: ['mitt-program.js', 'mina-erbjudanden.js', 'mina-uppgifter.js', 'paminnelser.js']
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

  // Modulerna klarar att laddas sent: korten ritas när uppdateraHejKort körs
  MODULER[p].forEach(function (fil) {
    var s = document.createElement('script');
    s.src = fil;
    s.async = false;
    document.head.appendChild(s);
  });
})();
