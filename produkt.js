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
    privat: ['guide.js', 'landning.js', 'installera.js', 'komigang.js', 'cv-import.js', 'plus.js', 'plus-brev.js', 'bevakning.js', 'lar.js', 'paminnelser.js'],
    kommun: ['installera.js', 'cv-import.js', 'mitt-program.js', 'mina-erbjudanden.js', 'mina-uppgifter.js', 'paminnelser.js']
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

  // Tratten: anonyma räknare (api/tratt.js). Inga id:n, ingen IP sparas.
  var enhet = /desktop/.test(location.pathname) ? 'dator' : 'mobil';
  window.tratt = function (h, k) {
    try {
      fetch('/api/tratt', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ h: h, k: k || null, e: enhet }) }).catch(function () {});
    } catch (e) {}
  };
  // Besök = inloggningsrutan visas. Försvinner den sedan räknas en inloggning.
  // Den som redan är inloggad räknas som app_oppnad. Mobilen skickar datorer vidare
  // till desktop.html, så där räknas inget.
  // Datum på annonser: "Publicerad igår · Sista dag 20 dec". Används av jobbkorten i båda apparna.
  window.annonsDatum = function (hit) {
    if (!hit) return null;
    var MAN = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
    var dag = function (d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
    var idag = dag(Date.now());
    var datum = function (d) { return d.getDate() + ' ' + MAN[d.getMonth()]; };
    var delar = [], bradskande = false;
    var pub = hit.publication_date ? new Date(hit.publication_date) : null;
    if (pub && !isNaN(pub)) {
      var n = Math.round((idag - dag(pub)) / 864e5);
      delar.push('Publicerad ' + (n <= 0 ? 'idag' : n === 1 ? 'igår' : n < 14 ? 'för ' + n + ' dagar sedan' : datum(pub)));
    }
    var sista = hit.application_deadline ? new Date(hit.application_deadline) : null;
    if (sista && !isNaN(sista)) {
      var kvar = Math.round((dag(sista) - idag) / 864e5);
      if (kvar >= 0) {
        bradskande = kvar <= 3;
        delar.push(kvar === 0 ? 'Sista dag idag' : kvar === 1 ? 'Sista dag imorgon' : 'Sista dag ' + datum(sista) + (bradskande ? ' (om ' + kvar + ' dagar)' : ''));
      }
    }
    return delar.length ? { text: delar.join(' · '), bradskande: bradskande } : null;
  };
  window.annonsDatumHtml = function (hit, storlek) {
    var d = window.annonsDatum(hit);
    if (!d) return '';
    return '<div class="annons-datum" style="font-size:' + (storlek || 11) + 'px;margin-top:3px;font-weight:600;color:' + (d.bradskande ? '#f0c040' : 'rgba(255,255,255,0.62)') + ';">' + (d.bradskande ? '⏰ ' : '🗓 ') + d.text + '</div>';
  };

  // Fånga webbläsarens installationsfråga tidigt; installera.js visar den när det passar
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    window.cvmInstallFraga = e;
    if (typeof window.uppdateraHejKort === 'function') { try { window.uppdateraHejKort(); } catch (x) {} }
  });
  // Öppnad från hemskärmen (installerad app) får källan "hemskarm"
  var fran = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true ? 'hemskarm' : null;
  var raknaBesok = function () {
    if (enhet === 'mobil' && window.innerWidth >= 1024) return;
    setTimeout(function () {
      var o = document.getElementById('authOverlay') || document.getElementById('loginOverlay');
      if (!o) return;
      if (o.classList.contains('hidden')) return window.tratt('app_oppnad', fran);
      window.tratt('besok', fran);
      var obs = new MutationObserver(function () {
        if (o.classList.contains('hidden')) { obs.disconnect(); window.tratt('inloggning', fran); }
      });
      obs.observe(o, { attributes: true, attributeFilter: ['class'] });
    }, 1500);
  };
  if (document.readyState === 'complete') raknaBesok(); else window.addEventListener('load', raknaBesok);

  // Modulerna klarar att laddas sent: korten ritas när uppdateraHejKort körs
  MODULER[p].forEach(function (fil) {
    var s = document.createElement('script');
    s.src = fil;
    s.async = false;
    document.head.appendChild(s);
  });
})();
