/* ============================================================
   Installera appen — kortet "Lägg CVmatchen på hemskärmen"
   ------------------------------------------------------------
   Registrerar sw.js (offlinesida, gör appen installerbar) och
   visar ett kort på Hej:
   - Android/Chrome: webbläsarens egen installationsfråga
     (fångas tidigt i produkt.js som window.cvmInstallFraga)
   - iPhone/iPad: en kort guide (Dela → Lägg till på hemskärmen)
   Visas inte om appen redan körs från hemskärmen, inte på dator
   och inte i 30 dagar efter "Inte nu".
   ============================================================ */
(function () {
  'use strict';
  var NEJ_NYCKEL = 'cvm_installera_nej';
  var NEJ_DAGAR = 30;
  var visadNu = false;

  if ('serviceWorker' in navigator) {
    var reg = function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); };
    if (document.readyState === 'complete') reg(); else window.addEventListener('load', reg);
  }

  function tratt(h) { if (typeof window.tratt === 'function') window.tratt(h); }

  function fristaende() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function ios() {
    var ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function nyligenNej() {
    try {
      var t = parseInt(localStorage.getItem(NEJ_NYCKEL) || '0', 10);
      return t && Date.now() - t < NEJ_DAGAR * 864e5;
    } catch (e) { return false; }
  }
  function kanVisas() {
    if (fristaende() || nyligenNej()) return false;
    if (window.innerWidth >= 1024) return false;
    return !!window.cvmInstallFraga || ios();
  }

  function stil() {
    if (document.getElementById('inst-stil')) return;
    var s = document.createElement('style');
    s.id = 'inst-stil';
    s.textContent =
      '.inst-kort{display:flex;gap:14px;align-items:center;background:linear-gradient(135deg,rgba(91,141,239,.2),rgba(91,141,239,.06));border:1.5px solid rgba(91,141,239,.5);border-radius:16px;padding:14px 16px;margin-bottom:12px;color:#fff}' +
      '.inst-kort img{width:44px;height:44px;border-radius:11px;flex:none}' +
      '.inst-kort .inst-text{flex:1;min-width:0}.inst-kort strong{display:block;font-size:16px}.inst-kort small{display:block;color:#c9d1e6;font-size:14px;font-weight:500;margin-top:2px}' +
      '.inst-knappar{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}' +
      '.inst-ja{background:#5b8def;color:#fff;border:0;border-radius:10px;padding:10px 16px;font:inherit;font-size:15px;font-weight:700;cursor:pointer;min-height:44px}' +
      '.inst-nej{background:transparent;color:#c9d1e6;border:0;padding:10px 8px;font:inherit;font-size:14px;cursor:pointer;min-height:44px}' +
      '#inst-ov{position:fixed;inset:0;z-index:1000001;background:rgba(5,10,25,.75);display:flex;align-items:flex-end;justify-content:center}' +
      '#inst-ov .inst-ruta{background:#141d38;color:#fff;border-radius:20px 20px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));width:100%;max-width:480px;box-sizing:border-box}' +
      '#inst-ov h2{margin:0 0 14px;font-size:19px}#inst-ov ol{margin:0 0 18px;padding-left:22px;font-size:16px;line-height:1.6;color:#e3e8f5}' +
      '#inst-ov .inst-dela{display:inline-block;vertical-align:-4px;width:20px;height:20px}' +
      '#inst-ov .inst-ja{width:100%}';
    document.head.appendChild(s);
  }

  var DELA_IKON = '<svg class="inst-dela" viewBox="0 0 24 24" fill="none" stroke="#5b8def" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Dela"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

  function iosGuide() {
    stil();
    var ov = document.createElement('div');
    ov.id = 'inst-ov';
    ov.innerHTML =
      '<div class="inst-ruta" role="dialog" aria-modal="true" aria-labelledby="inst-rubrik">' +
      '<h2 id="inst-rubrik">Lägg CVmatchen på hemskärmen</h2>' +
      '<ol><li>Tryck på Dela ' + DELA_IKON + ' i Safari (längst ner eller uppe till höger).</li>' +
      '<li>Välj <strong>Lägg till på hemskärmen</strong>. Ser du det inte, scrolla ner i listan.</li>' +
      '<li>Tryck <strong>Lägg till</strong>.</li></ol>' +
      '<button type="button" class="inst-ja">Jag förstår</button></div>';
    var stang = function () { if (ov.parentNode) ov.parentNode.removeChild(ov); };
    ov.addEventListener('click', function (e) { if (e.target === ov) stang(); });
    ov.querySelector('.inst-ja').onclick = stang;
    document.body.appendChild(ov);
  }

  function dolj(el) { el.hidden = true; el.innerHTML = ''; }

  window.installeraHejKort = function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    if (!kanVisas()) return dolj(el);
    stil();
    el.hidden = false;
    el.innerHTML =
      '<div class="inst-kort"><img src="/icon-192.png" alt="">' +
      '<div class="inst-text"><strong>Ha CVmatchen som en app</strong>' +
      '<small>Lägg den på hemskärmen – ett tryck så är du inne, utan webbläsaren.</small>' +
      '<div class="inst-knappar"><button type="button" class="inst-ja">Installera</button>' +
      '<button type="button" class="inst-nej">Inte nu</button></div></div></div>';
    if (!visadNu) { visadNu = true; tratt('installera_visad'); }
    el.querySelector('.inst-ja').onclick = function () {
      tratt('installera_klick');
      var f = window.cvmInstallFraga;
      if (f) {
        window.cvmInstallFraga = null;
        f.prompt();
        (f.userChoice || Promise.resolve({})).then(function (svar) {
          if (svar && svar.outcome === 'dismissed') { try { localStorage.setItem(NEJ_NYCKEL, String(Date.now())); } catch (e) {} }
          window.installeraHejKort(id);
        });
      } else if (ios()) {
        iosGuide();
      }
    };
    el.querySelector('.inst-nej').onclick = function () {
      try { localStorage.setItem(NEJ_NYCKEL, String(Date.now())); } catch (e) {}
      tratt('installera_nej');
      dolj(el);
    };
  };

  window.addEventListener('appinstalled', function () {
    tratt('installera_klar');
    var el = document.getElementById('installeraHejKort');
    if (el) dolj(el);
  });

  if (typeof window.uppdateraHejKort === 'function') { try { window.uppdateraHejKort(); } catch (e) {} }
})();
