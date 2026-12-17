/* ============================================================
   Guiden "Så funkar CVmatchen" (bara privat)
   ------------------------------------------------------------
   Fyra korta steg med bild. Visas av sig själv första gången man
   är inloggad och inne i appen, och går att hoppa över.
   Öppnas igen med knappen på Hej-sidan, eller från inloggningsrutan
   (landning.js) via window.guideOppna(kalla).
   Filmen laddas först när man trycker på den (inga kakor innan dess).
   ============================================================ */
(function () {
  'use strict';
  var SEDD = 'cvm_guide_sedd';
  var FILM = '/videos/sa-funkar-cvmatchen.mp4';
  var STEG = [
    { rubrik: 'Välkommen till CVmatchen',
      text: 'Här gör du ett bättre CV och matchar det mot riktiga jobb. Guiden tar en minut.',
      film: true },
    { bild: '/guide/steg1.jpg', alt: 'Ett CV som har fått betyget 80 av 100, med lediga jobb under.',
      rubrik: '1. Ladda upp eller skapa ditt CV',
      text: 'Ladda upp det CV du har, så får du betyg och tips direkt. Har du inget CV hjälper AI dig att skriva ett.' },
    { bild: '/guide/steg2.jpg', alt: 'Nyckelord från en annons, märkta som finns, finns delvis eller saknas.',
      rubrik: '2. Matcha mot riktiga jobb',
      text: 'Vi hämtar annonser från Platsbanken. Du ser vad som matchar, vad som saknas och får förslag på profiltext. Två matchningar är gratis.' },
    { bild: '/guide/steg3.jpg', alt: 'Ett CV och ett personligt brev i samma stil.',
      rubrik: '3. Sök med en bättre ansökan',
      text: 'Ladda ner ditt CV som PDF och träna inför intervjun. Med Plus får du också ett personligt brev till varje annons: 49 kr för en månad, inget abonnemang.' }
  ];

  var ov = null, nu = 0, kalla = '', fore = null;

  function las(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function skriv(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function tratt(h, k) { if (typeof window.tratt === 'function') window.tratt(h, k); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function inloggad() {
    try { var a = JSON.parse(las('pathfinder_auth') || 'null'); return !!(a && a.loggedIn); } catch (e) { return false; }
  }
  function syns(el) { return !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden'; }
  function inloggningSyns() {
    var o = document.getElementById('authOverlay') || document.getElementById('loginOverlay');
    return !!o && !o.classList.contains('hidden') && syns(o);
  }
  // Andra rutor som har företräde: uppladdat CV, Plus, samtycke, CV-väljaren och välkomstskärmen
  function upptagen() {
    if (document.querySelector('#cvi-ov,.plus-ov,#aiConsentBackfillModal,#_cvPickerOverlay')) return true;
    var s = document.getElementById('splashScreen');
    return !!s && !s.classList.contains('splash-hidden') && syns(s);
  }

  function stil() {
    if (document.getElementById('gd-stil')) return;
    var s = document.createElement('style');
    s.id = 'gd-stil';
    s.textContent = [
      '.gd-ov{position:fixed;inset:0;z-index:10050;background:rgba(6,8,20,.82);display:flex;align-items:center;justify-content:center;padding:14px;-webkit-tap-highlight-color:transparent}',
      '.gd-m{width:100%;max-width:400px;max-height:100%;overflow-y:auto;background:#141a33;border:1px solid rgba(255,255,255,.14);border-radius:20px;box-shadow:0 24px 70px rgba(0,0,0,.6);color:#fff;font-family:inherit;text-align:left;display:flex;flex-direction:column}',
      '.gd-topp{display:flex;align-items:center;justify-content:space-between;padding:12px 12px 0 18px}',
      '.gd-nr{font-size:13px;font-weight:700;color:#c9d1e6}',
      '.gd-hoppa{background:none;border:0;color:#c9d1e6;font:inherit;font-size:14px;font-weight:600;padding:10px 8px;min-height:44px;cursor:pointer;text-decoration:underline}',
      '.gd-bild{margin:8px 18px 0;border-radius:14px;overflow:hidden;background:#0d1226;border:1px solid rgba(255,255,255,.12);aspect-ratio:4/3}',
      '.gd-bild img{display:block;width:100%;height:100%;object-fit:cover}',
      '.gd-bild.gd-film{aspect-ratio:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:26px 16px;background:linear-gradient(135deg,rgba(62,180,137,.22),rgba(240,192,64,.1))}',
      '.gd-bild.gd-spelar{aspect-ratio:9/16;max-height:56vh;margin-left:auto;margin-right:auto;padding:0;background:#000}',
      '.gd-bild video{display:block;width:100%;height:100%}',
      '.gd-logga{font-family:Georgia,serif;font-size:34px;font-weight:900;line-height:1}.gd-logga b{color:#f0c040}',
      '.gd-play{display:inline-flex;align-items:center;gap:10px;background:#f0c040;color:#1a1a2e;border:0;border-radius:99px;padding:12px 20px;font:inherit;font-size:15px;font-weight:800;cursor:pointer;min-height:46px}',
      '.gd-txt{padding:16px 18px 4px}',
      '.gd-txt h2{margin:0 0 8px;font-size:21px;font-weight:900;line-height:1.2;letter-spacing:-.2px}',
      '.gd-txt p{margin:0;font-size:16px;line-height:1.5;color:rgba(255,255,255,.86)}',
      '.gd-prick{display:flex;justify-content:center;gap:7px;padding:14px 0 4px}',
      '.gd-prick i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.25)}.gd-prick i.gd-nu{background:#f0c040;width:22px;border-radius:99px}',
      '.gd-knappar{display:flex;gap:10px;padding:10px 18px 18px}',
      '.gd-knappar button{flex:1;min-height:50px;border-radius:14px;font:inherit;font-size:16px;font-weight:800;cursor:pointer}',
      '.gd-bak{flex:0 0 auto!important;padding:0 18px;background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.18);color:#fff}',
      '.gd-nasta{background:#3eb489;border:0;color:#06281b}',
      '.gd-ov button:focus-visible{outline:3px solid #f0c040;outline-offset:2px}',
      '.gd-hej{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 12px;padding:13px 16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);border-radius:14px;color:#fff;font:inherit;font-size:15px;font-weight:700;text-align:left;cursor:pointer;min-height:48px}',
      '.gd-hej span:nth-child(2){flex:1;min-width:0}',
      '.gd-hej span:last-child{color:#f0c040;font-weight:800;white-space:nowrap;font-size:14px}',
      '.gd-hej:hover,.gd-hej:focus-visible{border-color:#f0c040}',
      '@media (prefers-reduced-motion:no-preference){.gd-m{animation:gd-in .22s ease-out}@keyframes gd-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function rita() {
    var s = STEG[nu], sist = nu === STEG.length - 1;
    var bild = s.film
      ? '<div class="gd-bild gd-film"><div class="gd-logga"><b>CV</b>matchen</div>' +
        '<button type="button" class="gd-play" data-gd="film"><span aria-hidden="true">▶</span> Se filmen (1,5 min)</button></div>'
      : '<div class="gd-bild"><img src="' + s.bild + '" alt="' + esc(s.alt) + '" width="640" height="480"></div>';
    var slut = !sist ? 'Nästa' : (inloggad() || typeof window.cvImportOppna !== 'function') ? 'Kom igång' : 'Ladda upp ditt CV';
    ov.querySelector('.gd-m').innerHTML =
      '<div class="gd-topp"><span class="gd-nr">Steg ' + (nu + 1) + ' av ' + STEG.length + '</span>' +
      '<button type="button" class="gd-hoppa" data-gd="hoppa">' + (sist ? 'Stäng' : 'Hoppa över') + '</button></div>' +
      bild +
      '<div class="gd-txt"><h2 id="gd-rubrik" tabindex="-1">' + esc(s.rubrik) + '</h2><p>' + esc(s.text) + '</p></div>' +
      '<div class="gd-prick" aria-hidden="true">' + STEG.map(function (x, i) { return '<i' + (i === nu ? ' class="gd-nu"' : '') + '></i>'; }).join('') + '</div>' +
      '<div class="gd-knappar">' + (nu > 0 ? '<button type="button" class="gd-bak" data-gd="bak" aria-label="Tillbaka">←</button>' : '') +
      '<button type="button" class="gd-nasta" data-gd="nasta">' + slut + '</button></div>';
    var m = ov.querySelector('.gd-m'); m.scrollTop = 0;
    var r = ov.querySelector('#gd-rubrik'); if (r) { try { r.focus({ preventScroll: true }); } catch (e) { r.focus(); } }
  }

  function stang(hur) {
    if (!ov) return;
    skriv(SEDD, '1');
    tratt(hur === 'klar' ? 'guide_klar' : 'guide_hoppad', hur === 'klar' ? kalla : 'steg-' + (nu + 1));
    document.removeEventListener('keydown', tangent, true);
    ov.remove(); ov = null;
    if (fore && document.contains(fore)) { try { fore.focus(); } catch (e) {} }
    fore = null;
  }

  function tangent(e) {
    if (!ov) return;
    if (e.key === 'Escape') { e.preventDefault(); return stang('hoppa'); }
    if (ov.querySelector('video') && /^Arrow/.test(e.key)) return; // pilarna spolar i filmen
    if (e.key === 'ArrowRight' && nu < STEG.length - 1) { nu++; rita(); }
    else if (e.key === 'ArrowLeft' && nu > 0) { nu--; rita(); }
    else if (e.key === 'Tab') {
      // Håll fokus kvar i rutan
      var f = ov.querySelectorAll('button, video'), forst = f[0], sista = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === forst || !ov.contains(document.activeElement))) { e.preventDefault(); sista.focus(); }
      else if (!e.shiftKey && document.activeElement === sista) { e.preventDefault(); forst.focus(); }
    }
  }

  // film = true: starta filmen direkt (knappen "Se filmen" på datorns startsida)
  function oppna(fran, film) {
    if (ov) return;
    kalla = fran || 'knapp'; nu = 0; fore = document.activeElement;
    stil();
    ov = document.createElement('div');
    ov.className = 'gd-ov';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'gd-rubrik');
    ov.innerHTML = '<div class="gd-m"></div>';
    document.body.appendChild(ov);
    var x0 = null;
    ov.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    ov.addEventListener('touchend', function (e) {
      if (x0 == null || ov.querySelector('video')) { x0 = null; return; }
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (dx < -60 && nu < STEG.length - 1) { nu++; rita(); } else if (dx > 60 && nu > 0) { nu--; rita(); }
    }, { passive: true });
    ov.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-gd]');
      if (!t) return;
      var v = t.getAttribute('data-gd');
      if (v === 'hoppa') return stang(nu === STEG.length - 1 ? 'klar' : 'hoppa');
      if (v === 'bak') { nu--; return rita(); }
      if (v === 'film') {
        var ruta = t.parentNode, el = document.createElement('video');
        el.src = FILM; el.controls = true; el.autoplay = true; el.playsInline = true;
        ruta.className = 'gd-bild gd-spelar'; ruta.innerHTML = ''; ruta.appendChild(el);
        return tratt('guide_video', kalla);
      }
      if (nu < STEG.length - 1) { nu++; return rita(); }
      var ladda = !inloggad() && typeof window.cvImportOppna === 'function';
      stang('klar');
      if (ladda) window.cvImportOppna();
    });
    document.addEventListener('keydown', tangent, true);
    rita();
    tratt('guide_visad', kalla);
    if (film === true) { var k = ov.querySelector('[data-gd="film"]'); if (k) k.click(); }
  }
  window.guideOppna = oppna;

  // Knappen på Hej-sidan: alltid kvar, även när Kom igång-kortet är dolt
  function hejKnapp() {
    var plats = document.getElementById('komIgangHejKort') || document.getElementById('komIgangHejDesk');
    if (!plats || document.querySelector('.gd-hej')) return;
    stil();
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'gd-hej';
    b.innerHTML = '<span aria-hidden="true">❓</span><span>Så funkar CVmatchen</span><span aria-hidden="true">Visa guiden ›</span>';
    b.onclick = function () { oppna('hej'); };
    if (plats.id === 'komIgangHejDesk') b.style.cssText = 'max-width:640px;margin:0 auto 18px';
    plats.parentNode.insertBefore(b, plats.nextSibling);
  }

  // Första gången inne i appen: visa guiden när inget annat ligger i vägen.
  // Har man redan börjat trycka i appen väntar guiden till nästa besök (den finns på Hej).
  function bevaka() {
    if (las(SEDD) === '1') return;
    var varv = 0, rord = false;
    function tryck(e) {
      if (ov || !inloggad() || inloggningSyns()) return;
      if (e.target && e.target.closest && e.target.closest('#splashScreen')) return;
      rord = true;
    }
    document.addEventListener('pointerdown', tryck, true);
    function sluta() { clearInterval(t); document.removeEventListener('pointerdown', tryck, true); }
    var t = setInterval(function () {
      if (las(SEDD) === '1' || ov || rord || ++varv > 600) return sluta();
      if (!inloggad() || inloggningSyns()) return;
      // Den som kom in via ett uppladdat CV är redan igång: visa inte guiden ovanpå
      if (document.getElementById('cvi-ov')) { skriv(SEDD, '1'); return sluta(); }
      if (upptagen()) return;
      sluta(); oppna('auto');
    }, 1000);
  }

  function start() { hejKnapp(); bevaka(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
