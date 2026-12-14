/* ============================================================
   Kom igång — tre steg på Hej för nya användare (bara privat)
   ------------------------------------------------------------
   1. Skapa ditt CV (eller ladda upp)   — klart när CV:t har ett jobb eller en profiltext
   2. Matcha mot ett jobb               — klart när ett matchat CV finns
   3. Träna inför intervjun             — klart när intervjuträningen öppnats
   Appen ger window.komIgangLage() → { cv, matchat } och
   window.komIgangGa(steg) för att öppna rätt vy. Bockarna sätts
   automatiskt. Kortet försvinner när allt är klart eller med "Dölj".
   ============================================================ */
(function () {
  'use strict';
  var DOLD = 'cvm_kom_igang_dold';
  var KLARA = 'cvm_kom_igang_klara';
  var INTERVJU = 'cvm_kom_igang_intervju';

  var gratuleradNu = false;
  var STEG = [
    { id: 'cv', rubrik: 'Skapa ditt CV', text: 'Skriv med hjälp av AI – eller ladda upp det du redan har.' },
    { id: 'matcha', rubrik: 'Matcha mot ett jobb', text: 'Se hur väl du passar en annons och vad som saknas.' },
    { id: 'intervju', rubrik: 'Träna inför intervjun', text: 'Öva på vanliga frågor och få feedback direkt.' }
  ];

  function las(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function skriv(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function tratt(h, k) { if (typeof window.tratt === 'function') window.tratt(h, k); }

  function lage() {
    var l = {};
    try { l = (typeof window.komIgangLage === 'function' && window.komIgangLage()) || {}; } catch (e) {}
    return { cv: !!l.cv, matcha: !!l.matchat, intervju: las(INTERVJU) === '1' };
  }

  // Räkna varje steg en gång när det blir klart (anonymt, för Siffror)
  function raknaNyaKlara(l) {
    var klara = (las(KLARA) || '').split(',').filter(Boolean);
    var andrat = false;
    STEG.forEach(function (s) {
      if (l[s.id] && klara.indexOf(s.id) === -1) { klara.push(s.id); andrat = true; tratt('kom_igang_steg', s.id); }
    });
    if (andrat) skriv(KLARA, klara.join(','));
  }

  window.komIgangMarkeraIntervju = function () {
    if (las(INTERVJU) !== '1') skriv(INTERVJU, '1');
  };

  function stil() {
    if (document.getElementById('kig-stil')) return;
    var s = document.createElement('style');
    s.id = 'kig-stil';
    s.textContent =
      '.kig{background:linear-gradient(135deg,rgba(240,192,64,.14),rgba(240,192,64,.04));border:1.5px solid rgba(240,192,64,.45);border-radius:16px;padding:16px;margin-bottom:12px;color:#fff;text-align:left}' +
      '.kig-topp{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:4px}' +
      '.kig h3{margin:0;font-size:17px;font-weight:800}.kig-dolj{background:none;border:0;color:#c9d1e6;font:inherit;font-size:13px;cursor:pointer;padding:8px;min-height:40px}' +
      '.kig-mat{height:8px;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden;margin:6px 0 4px}.kig-mat span{display:block;height:100%;background:#f0c040;border-radius:99px;transition:width .4s}' +
      '.kig-tal{font-size:13px;color:#c9d1e6;margin-bottom:10px}' +
      '.kig ol{list-style:none;margin:0;padding:0}.kig li{margin:0 0 8px}' +
      '.kig-steg{display:flex;gap:12px;align-items:center;width:100%;text-align:left;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:12px;color:#fff;font:inherit;cursor:pointer;min-height:56px}' +
      '.kig-steg:hover,.kig-steg:focus-visible{border-color:#f0c040}' +
      '.kig-bock{flex:none;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;border:2px solid rgba(255,255,255,.35);color:#c9d1e6}' +
      '.kig-klar .kig-bock{background:#3eb489;border-color:#3eb489;color:#0c1429}.kig-klar strong{text-decoration:line-through;color:#c9d1e6}' +
      '.kig-nasta{border-color:rgba(240,192,64,.7);background:rgba(240,192,64,.1)}.kig-nasta .kig-bock{border-color:#f0c040;color:#f0c040}' +
      '.kig-steg strong{display:block;font-size:15px}.kig-steg small{display:block;font-size:13px;color:#c9d1e6;margin-top:1px}' +
      '.kig-steg .kig-pil{margin-left:auto;color:#f0c040;font-weight:800}' +
      '.kig-upp{display:inline-block;margin-top:6px;background:none;border:0;padding:6px 0;color:#3eb489;font:inherit;font-size:14px;font-weight:700;cursor:pointer;text-decoration:underline}';
    document.head.appendChild(s);
  }

  function dolj(el) { el.hidden = true; el.innerHTML = ''; window.komIgangVisas = false; }

  window.komIgangHejKort = function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    if (las(DOLD) === '1' && !gratuleradNu) return dolj(el);
    var l = lage();
    raknaNyaKlara(l);
    var antal = STEG.filter(function (s) { return l[s.id]; }).length;
    if (antal === STEG.length) {
      // Allt klart: gratulera under det här besöket, sedan visas kortet aldrig mer
      if (!gratuleradNu) { gratuleradNu = true; skriv(DOLD, '1'); tratt('kom_igang_klar'); }
      stil();
      el.hidden = false;
      el.innerHTML = '<div class="kig"><h3>🎉 Du har kommit igång!</h3><div class="kig-tal">CV klart, matchat mot ett jobb och tränat inför intervjun. Lycka till med ansökningarna!</div></div>';
      return;
    }
    stil();
    el.hidden = false;
    window.komIgangVisas = true;
    var nasta = STEG.filter(function (s) { return !l[s.id]; })[0].id;
    el.innerHTML =
      '<div class="kig" role="region" aria-label="Kom igång">' +
      '<div class="kig-topp"><h3>Kom igång – 3 steg</h3><button type="button" class="kig-dolj">Dölj</button></div>' +
      '<div class="kig-mat" aria-hidden="true"><span style="width:' + Math.max(6, Math.round(antal / STEG.length * 100)) + '%"></span></div>' +
      '<div class="kig-tal">' + antal + ' av ' + STEG.length + ' klara</div>' +
      '<ol>' + STEG.map(function (s, i) {
        var klar = l[s.id];
        return '<li><button type="button" class="kig-steg' + (klar ? ' kig-klar' : s.id === nasta ? ' kig-nasta' : '') + '" data-steg="' + s.id + '">' +
          '<span class="kig-bock" aria-hidden="true">' + (klar ? '✓' : (i + 1)) + '</span>' +
          '<span><strong>' + s.rubrik + '</strong><small>' + s.text + '</small></span>' +
          (klar ? '<span class="sr-only" style="position:absolute;left:-9999px">Klart</span>' : '<span class="kig-pil" aria-hidden="true">›</span>') +
          '</button></li>';
      }).join('') + '</ol>' +
      (!l.cv && typeof window.cvImportOppna === 'function' ? '<button type="button" class="kig-upp">📄 Har du redan ett CV? Ladda upp det</button>' : '') +
      '</div>';
    Array.prototype.forEach.call(el.querySelectorAll('.kig-steg'), function (b) {
      b.onclick = function () {
        var steg = b.getAttribute('data-steg');
        tratt('kom_igang_klick', steg);
        if (steg === 'intervju') window.komIgangMarkeraIntervju();
        if (typeof window.komIgangGa === 'function') window.komIgangGa(steg);
      };
    });
    var upp = el.querySelector('.kig-upp');
    if (upp) upp.onclick = function () { tratt('kom_igang_klick', 'ladda-upp'); window.cvImportOppna(); };
    el.querySelector('.kig-dolj').onclick = function () {
      skriv(DOLD, '1');
      tratt('kom_igang_dold');
      dolj(el);
    };
  };

  // Välkomststeget: "Har du redan ett CV?" — gör klart kontot, öppna sedan uppladdningen
  window.komIgangLaddaUpp = function () {
    if (typeof window.authCompleteOnboarding === 'function') window.authCompleteOnboarding();
    setTimeout(function () {
      var o = document.getElementById('authOverlay') || document.getElementById('loginOverlay');
      var oppen = o && !o.classList.contains('hidden') && o.style.display !== 'none';
      if (!oppen && typeof window.cvImportOppna === 'function') {
        tratt('kom_igang_klick', 'valkommen-ladda-upp');
        window.cvImportOppna();
      }
    }, 350);
  };

  if (typeof window.uppdateraHejKort === 'function') { try { window.uppdateraHejKort(); } catch (e) {} }
})();
