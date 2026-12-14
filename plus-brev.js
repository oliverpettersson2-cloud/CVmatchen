/* ============================================================
   CVmatchen Plus — personligt brev till annonsen
   ------------------------------------------------------------
   - Hämtar Plus-status (/api/plus, action status) när någon loggar in
     och sätter window.plusAktiv. plus.js visar då inte "kommer snart"
     och skickar knappen data-plus="brev" hit i stället.
   - plusBrevStart(): välj annons (om flera), skriv brevet med AI,
     redigera, kopiera eller skriv om. Brevet sparas inte på servern.
   Annonserna och CV:t kommer från appen via window.plusKalla.
   Laddas bara i CVmatchen (privat), se produkt.js.
   ============================================================ */
(function () {
  'use strict';
  var senastToken = null, status = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function post(body) {
    body.accessToken = window.authAccessToken;
    return fetch('/api/plus', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._status = r.status; return d; }); });
  }

  function hamtaStatus() {
    var t = window.authAccessToken || null;
    if (t === senastToken) return;
    senastToken = t;
    if (!t) { status = null; window.plusAktiv = false; return; }
    post({ action: 'status' }).then(function (d) {
      if (t !== window.authAccessToken) return;
      status = d && d._status === 200 ? d : null;
      window.plusAktiv = !!(status && status.plus);
      window.plusTill = status && status.plusTill || null;
      window.plusKopOppet = !!(status && status.kopOppet);
      if (typeof window.uppdateraHejKort === 'function') window.uppdateraHejKort();
      if (typeof window.plusUppdateraKnappar === 'function') window.plusUppdateraKnappar();
    }).catch(function () { window.plusAktiv = false; });
  }
  // Efter ett köp: hämta status på nytt direkt
  window.plusHamtaStatusNu = function () { senastToken = null; hamtaStatus(); };
  setInterval(hamtaStatus, 1500);
  hamtaStatus();

  // ── Fönstret ────────────────────────────────────────────────
  var ov = null;
  function stang() { if (ov) { ov.remove(); ov = null; } }
  function visa(inner) {
    stil();
    if (!ov) {
      ov = document.createElement('div');
      ov.className = 'plus-ov';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.setAttribute('aria-label', 'Personligt brev');
      ov.addEventListener('click', function (e) { if (e.target === ov) stang(); });
      document.body.appendChild(ov);
    }
    ov.innerHTML = '<div class="plus-m pb-m">' + inner + '</div>';
    var f = ov.querySelector('textarea, button'); if (f) f.focus();
  }

  function annonser() {
    try { return (window.plusKalla && window.plusKalla.annonser()) || []; } catch (e) { return []; }
  }
  function cv() {
    try { return (window.plusKalla && window.plusKalla.cv()) || null; } catch (e) { return null; }
  }
  function annonsInfo(hit) {
    return {
      jobbTitel: (hit && hit.headline) || '',
      foretag: (hit && hit.employer && hit.employer.name) || '',
      annonstext: ((hit && hit.description && hit.description.text) || '').slice(0, 3500)
    };
  }

  var valdAnnons = null;

  function valjAnnons(lista) {
    visa('<h3>✍️ Vilken annons gäller brevet?</h3>' +
      '<div class="pb-lista">' + lista.map(function (h, i) {
        var a = annonsInfo(h);
        return '<button type="button" class="pb-val" data-pb-val="' + i + '"><b>' + esc(a.jobbTitel) + '</b>' + (a.foretag ? '<span>' + esc(a.foretag) + '</span>' : '') + '</button>';
      }).join('') + '</div>' +
      '<button type="button" class="plus-nej" data-pb="stang">Avbryt</button>');
  }

  function skriv() {
    var a = annonsInfo(valdAnnons);
    visa('<h3>✍️ Personligt brev</h3><p class="pb-jobb">' + esc(a.jobbTitel) + (a.foretag ? ' · ' + esc(a.foretag) : '') + '</p>' +
      '<div class="pb-laddar" role="status"><span class="pb-snurr" aria-hidden="true"></span>Skriver ditt brev utifrån CV:t och annonsen…</div>');
    var body = { action: 'brev', cv: cv() };
    Object.keys(a).forEach(function (k) { body[k] = a[k]; });
    post(body).then(function (d) {
      if (!ov) return;
      if (d._status !== 200 || !d.brev) {
        visa('<h3>✍️ Personligt brev</h3><p class="pb-fel">' + esc(d.error || 'Något gick fel. Försök igen.') + '</p>' +
          '<div class="plus-knappar"><button type="button" class="plus-ja" data-pb="igen">Försök igen</button>' +
          '<button type="button" class="plus-nej" data-pb="stang">Stäng</button></div>');
        return;
      }
      if (status) status.kvarIdag = d.kvarIdag;
      visa('<h3>✍️ Ditt personliga brev</h3><p class="pb-jobb">' + esc(a.jobbTitel) + (a.foretag ? ' · ' + esc(a.foretag) : '') + '</p>' +
        '<p class="pb-tips">Läs igenom och ändra så att det låter som du. Kontrollera att allt stämmer.</p>' +
        '<textarea class="pb-text" rows="16" aria-label="Brevet">' + esc(d.brev) + '</textarea>' +
        '<div class="pb-msg" role="status"></div>' +
        '<div class="plus-knappar"><button type="button" class="plus-ja" data-pb="kopiera">📋 Kopiera brevet</button>' +
        '<button type="button" class="pb-sma" data-pb="igen">🔄 Skriv ett nytt förslag</button>' +
        '<button type="button" class="plus-nej" data-pb="stang">Stäng</button></div>' +
        (typeof d.kvarIdag === 'number' ? '<p class="pb-kvar">' + d.kvarIdag + ' AI-förslag kvar idag</p>' : ''));
    }).catch(function () {
      if (ov) visa('<h3>✍️ Personligt brev</h3><p class="pb-fel">Ingen kontakt. Kontrollera internet och försök igen.</p>' +
        '<div class="plus-knappar"><button type="button" class="plus-ja" data-pb="igen">Försök igen</button><button type="button" class="plus-nej" data-pb="stang">Stäng</button></div>');
    });
  }

  window.plusBrevStart = function () {
    if (!window.authAccessToken) { visa('<h3>Logga in först</h3><p>Logga in för att skriva personliga brev.</p><button type="button" class="plus-ja" data-pb="stang">OK</button>'); return; }
    var lista = annonser();
    if (!lista.length) { visa('<h3>Välj en annons först</h3><p>Sök och välj annonsen du vill söka i steg 2, så skriver vi brevet till just den.</p><button type="button" class="plus-ja" data-pb="stang">OK</button>'); return; }
    if (lista.length === 1) { valdAnnons = lista[0]; skriv(); return; }
    valjAnnons(lista);
  };

  document.addEventListener('click', function (e) {
    if (!ov || !ov.contains(e.target)) return;
    var v = e.target.closest('[data-pb-val]');
    if (v) { valdAnnons = annonser()[Number(v.getAttribute('data-pb-val'))] || null; if (valdAnnons) skriv(); return; }
    var t = e.target.closest('[data-pb]'); if (!t) return;
    var a = t.getAttribute('data-pb');
    if (a === 'stang') return stang();
    if (a === 'igen') return skriv();
    if (a === 'kopiera') {
      var falt = ov.querySelector('.pb-text'), msg = ov.querySelector('.pb-msg');
      var klart = function () { if (msg) msg.textContent = 'Kopierat! Klistra in brevet i ansökan.'; };
      var reserv = function () { if (falt) { falt.select(); try { document.execCommand('copy'); klart(); } catch (x) { if (msg) msg.textContent = 'Markera texten och kopiera den.'; } } };
      if (navigator.clipboard && falt) navigator.clipboard.writeText(falt.value).then(klart, reserv); else reserv();
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov) stang(); });

  function stil() {
    if (document.getElementById('pbStil')) return;
    var s = document.createElement('style');
    s.id = 'pbStil';
    s.textContent = [
      '.pb-m{max-width:560px}',
      '.pb-jobb{font-weight:700;color:#f0c040!important}',
      '.pb-tips{font-size:13px!important;color:rgba(255,255,255,.7)!important}',
      '.pb-text{width:100%;box-sizing:border-box;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:#fff;font:inherit;font-size:15px;line-height:1.5;padding:12px;resize:vertical}',
      '.pb-msg{font-size:13px;color:#7fdcb7;margin:6px 0 0}',
      '.pb-sma{width:100%;border-radius:12px;padding:11px;font:inherit;font-size:14px;font-weight:700;background:rgba(255,255,255,.06);color:#fff;border:1px solid rgba(255,255,255,.2);cursor:pointer}',
      '.pb-kvar{font-size:12px!important;color:rgba(255,255,255,.55)!important;text-align:center;margin-top:8px!important}',
      '.pb-fel{color:#fca5a5!important}',
      '.pb-laddar{display:flex;align-items:center;gap:10px;padding:18px 0;font-size:15px}',
      '.pb-snurr{width:20px;height:20px;border-radius:50%;border:3px solid rgba(240,192,64,.3);border-top-color:#f0c040;animation:pbsnurr 1s linear infinite;flex-shrink:0}',
      '@keyframes pbsnurr{to{transform:rotate(360deg)}}',
      '@media (prefers-reduced-motion:reduce){.pb-snurr{animation:none}}',
      '.pb-lista{display:grid;gap:8px;margin:10px 0}',
      '.pb-val{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;width:100%;border-radius:12px;padding:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.2);color:#fff;font:inherit;font-size:15px;cursor:pointer}',
      '.pb-val span{font-size:13px;color:rgba(255,255,255,.7)}'
    ].join('\n');
    document.head.appendChild(s);
  }
})();
