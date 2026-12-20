/* bevakning.js — bevaka nya jobb (CVmatchen Plus, bara privat)
   window.bevakningOppna() öppnar rutan där man lägger till och tar bort
   bevakningar. Servern (api/bevakning.js) söker en gång per dag och mejlar
   när det kommit nya annonser. Använder plus.js stilar (.plus-ov, .plus-m).
   Sparade bevakningar visas också som snabbsök där man söker jobb: varje
   element med data-bev-snabb fylls när det syns, och ett tryck söker direkt. */
(function () {
  'use strict';
  var ov = null, data = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tratt(h) { if (typeof window.tratt === 'function') window.tratt(h); }
  function post(body) {
    body.accessToken = window.authAccessToken;
    return fetch('/api/bevakning', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._status = r.status; return d; }); });
  }
  function stang() { if (ov) { ov.remove(); ov = null; } }
  function forslag() {
    try { var c = window.plusKalla && window.plusKalla.cv(); return (c && c.title) || ''; } catch (e) { return ''; }
  }

  function rita(fel, behall) {
    if (!ov) return;
    var m = ov.querySelector('.plus-m');
    var lista = (data && data.bevakningar) || [], max = (data && data.max) || 3;
    var gammal = behall ? { s: (m.querySelector('#bevSok') || {}).value, o: (m.querySelector('#bevOrt') || {}).value } : null;
    m.innerHTML = '<h3 id="bevRubrik">📬 Bevaka nya jobb</h3>' +
      '<p>Vi söker i Platsbanken varje dag och mejlar dig när det kommer nya annonser. Högst ett mejl per dag och bevakning.</p>' +
      (data && data.mejlKlart === false ? '<p class="bev-info">Mejlutskicken startar snart. Dina bevakningar sparas redan nu.</p>' : '') +
      (lista.length ? '<div class="bev-lista">' + lista.map(function (b) {
        return '<div class="bev-rad"><div><b>' + esc(b.sokord) + '</b><span>' + esc(b.ortNamn) + '</span></div>' +
          '<button type="button" class="bev-bort" data-bev-bort="' + esc(b.id) + '" aria-label="Ta bort bevakningen ' + esc(b.sokord) + '">Ta bort</button></div>';
      }).join('') + '</div>' : '') +
      (lista.length >= max
        ? '<p class="bev-info">Du har ' + max + ' bevakningar, vilket är max. Ta bort en för att lägga till en ny.</p>'
        : '<label class="plus-lbl" for="bevSok">Vad vill du bevaka?</label>' +
          '<input class="plus-in" id="bevSok" type="text" maxlength="80" placeholder="t.ex. lagerarbetare" autocomplete="off" value="' + esc(gammal ? gammal.s : (lista.length ? '' : forslag())) + '">' +
          '<label class="plus-lbl" for="bevOrt">Var?</label>' +
          '<select class="plus-in" id="bevOrt"><option value="skane">Hela Skåne</option><option value="">Hela Sverige</option>' +
          ((data && data.orter) || []).map(function (o) { return '<option value="' + esc(o.slug) + '">' + esc(o.namn) + '</option>'; }).join('') + '</select>') +
      '<div class="plus-msg" id="bevMsg" role="status">' + esc(fel || '') + '</div>' +
      '<div class="plus-knappar">' + (lista.length >= max ? '' : '<button type="button" class="plus-ja" data-bev="spara">Bevaka</button>') +
      '<button type="button" class="plus-nej" data-bev="stang">Stäng</button></div>';
    if (gammal && gammal.o != null) { var sel = m.querySelector('#bevOrt'); if (sel) sel.value = gammal.o; }
  }

  function ta(d, fel) {
    if (d && Array.isArray(d.bevakningar)) { data = d; snabbTa(d.bevakningar); }
    rita(fel);
  }

  // ── Snabbsök: sparade bevakningar som knappar vid jobbsöket ──────────
  var snabb = { lista: null, token: null, tid: 0, hamtar: false };
  function snabbPlatser() { return document.querySelectorAll('[data-bev-snabb]'); }
  function snabbRita() {
    var l = (window.authAccessToken && snabb.token === window.authAccessToken && snabb.lista) || [];
    Array.prototype.forEach.call(snabbPlatser(), function (el) {
      if (!l.length) { el.hidden = true; el.innerHTML = ''; return; }
      el.hidden = false;
      el.innerHTML = '<div class="bev-sn-h">📬 Dina bevakningar</div><div class="bev-sn-rad">' +
        l.map(function (b, i) {
          return '<button type="button" class="bev-sn" data-bev-sok="' + i + '">🔍 ' + esc(b.sokord) + '<span>' + esc(b.ortNamn) + '</span></button>';
        }).join('') +
        '<button type="button" class="bev-sn-andra" data-bev-andra>Ändra</button></div>';
    });
  }
  function snabbTa(lista) {
    snabb.lista = lista; snabb.token = window.authAccessToken || null; snabb.tid = Date.now();
    stil(); snabbRita();
  }
  function snabbHamta() {
    var t = window.authAccessToken;
    if (!t) { snabb.lista = null; return snabbRita(); }
    if (snabb.hamtar || (snabb.token === t && Date.now() - snabb.tid < 60000)) return;
    snabb.hamtar = true;
    post({ action: 'lista' }).then(function (d) {
      snabb.hamtar = false;
      if (t !== window.authAccessToken) return;
      if (d._status === 200 && Array.isArray(d.bevakningar)) snabbTa(d.bevakningar);
    }).catch(function () { snabb.hamtar = false; });
  }
  // Sök direkt på bevakningen. Platsen skrivs ut i sökrutan ("lagerarbetare Landskrona"),
  // och ortväljaren ställs på hela Sverige så att platsen inte läggs på två gånger.
  function snabbSok(b) {
    var falt = document.getElementById('matchaSearch');
    if (!falt || typeof window.matchaDoSearch !== 'function') return;
    var plats = b.ort === 'skane' ? 'Skåne' : (b.ort ? b.ortNamn : '');
    falt.value = b.sokord + (plats ? ' ' + plats : '');
    var val = document.getElementById('matchaOrt') || document.getElementById('matchaOrtSelect');
    if (val && val.querySelector('option[value="all"]')) val.value = 'all';
    // Appens eget ortfilter måste också nollställas (det kan ha ett annat förval än listan visar).
    // Mobilens funktion söker själv, datorns gör det inte alltid.
    if (typeof window.matchaSetFilterFromSelect === 'function') window.matchaSetFilterFromSelect('all');
    else { if (typeof window.matchaSetOrt === 'function') window.matchaSetOrt('all'); window.matchaDoSearch(); }
    tratt('bevakning_snabbsok');
  }
  document.addEventListener('click', function (e) {
    var k = e.target.closest && e.target.closest('[data-bev-sok],[data-bev-andra]');
    if (!k) return;
    if (k.hasAttribute('data-bev-andra')) return window.bevakningOppna();
    var b = snabb.lista && snabb.lista[Number(k.getAttribute('data-bev-sok'))];
    if (!b) return;
    Array.prototype.forEach.call(document.querySelectorAll('.bev-sn'), function (x) { x.classList.toggle('bev-sn-vald', x === k); });
    snabbSok(b);
  });
  function snabbStart() {
    var platser = snabbPlatser();
    if (!platser.length || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (poster) {
      if (poster.some(function (x) { return x.isIntersecting; })) snabbHamta();
    });
    // Platsen är dold tills den har något att visa, så det är föräldern som bevakas
    Array.prototype.forEach.call(platser, function (el) { io.observe(el.parentNode); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', snabbStart); else snabbStart();

  window.bevakningOppna = function () {
    if (!window.authAccessToken) return;
    stil(); stang();
    ov = document.createElement('div');
    ov.className = 'plus-ov'; ov.id = 'bevOv';
    ov.innerHTML = '<div class="plus-m" role="dialog" aria-modal="true" aria-labelledby="bevRubrik"><h3 id="bevRubrik">📬 Bevaka nya jobb</h3><p>Hämtar dina bevakningar…</p></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov) stang(); });
    document.body.appendChild(ov);
    post({ action: 'lista' }).then(function (d) {
      if (!ov) return;
      if (d._status !== 200) { ov.querySelector('.plus-m').innerHTML = '<h3>📬 Bevaka nya jobb</h3><p>' + esc(d.error || 'Något gick fel. Försök igen.') + '</p><div class="plus-knappar"><button type="button" class="plus-nej" data-bev="stang">Stäng</button></div>'; return; }
      ta(d);
      var f = ov.querySelector('#bevSok'); if (f && !('ontouchstart' in window)) f.focus();
    }).catch(function () {
      if (ov) ov.querySelector('.plus-m').innerHTML = '<h3>📬 Bevaka nya jobb</h3><p>Ingen kontakt. Kontrollera internet och försök igen.</p><div class="plus-knappar"><button type="button" class="plus-nej" data-bev="stang">Stäng</button></div>';
    });
  };

  function spara(knapp) {
    var sok = ov.querySelector('#bevSok'), ort = ov.querySelector('#bevOrt'), msg = ov.querySelector('#bevMsg');
    var v = sok ? sok.value.trim() : '';
    if (v.length < 2) { if (msg) msg.textContent = 'Skriv vad du vill bevaka, till exempel ett yrke.'; if (sok) sok.focus(); return; }
    knapp.disabled = true; knapp.textContent = 'Sparar…';
    post({ action: 'skapa', sokord: v, ort: ort ? ort.value : '' }).then(function (d) {
      if (!ov) return;
      if (d._status === 200) { tratt('bevakning_skapad'); ta(d); var m2 = ov.querySelector('#bevMsg'); if (m2) { m2.style.color = '#7fdcb7'; m2.textContent = 'Klart! Vi mejlar när det kommer nya jobb.'; } return; }
      knapp.disabled = false; knapp.textContent = 'Bevaka';
      if (msg) msg.textContent = d.error || 'Något gick fel. Försök igen.';
    }).catch(function () { knapp.disabled = false; knapp.textContent = 'Bevaka'; if (msg) msg.textContent = 'Ingen kontakt. Försök igen.'; });
  }

  document.addEventListener('click', function (e) {
    if (!ov || !ov.contains(e.target)) return;
    var bort = e.target.closest('[data-bev-bort]');
    if (bort) {
      bort.disabled = true;
      post({ action: 'ta_bort', id: bort.getAttribute('data-bev-bort') }).then(function (d) { if (ov) { if (d._status === 200) tratt('bevakning_borttagen'); ta(d, d._status === 200 ? '' : (d.error || 'Kunde inte ta bort.')); } })
        .catch(function () { bort.disabled = false; });
      return;
    }
    var t = e.target.closest('[data-bev]'); if (!t) return;
    if (t.getAttribute('data-bev') === 'stang') return stang();
    if (t.getAttribute('data-bev') === 'spara') return spara(t);
  });
  document.addEventListener('keydown', function (e) {
    if (!ov) return;
    if (e.key === 'Escape') stang();
    if (e.key === 'Enter' && e.target && e.target.id === 'bevSok') { var k = ov.querySelector('[data-bev="spara"]'); if (k && !k.disabled) spara(k); }
  });

  function stil() {
    if (document.getElementById('bevStil')) return;
    var s = document.createElement('style');
    s.id = 'bevStil';
    s.textContent = [
      '.bev-lista{display:grid;gap:8px;margin:12px 0}',
      '.bev-rad{display:flex;align-items:center;justify-content:space-between;gap:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:10px 12px}',
      '.bev-rad b{display:block;font-size:15px}.bev-rad span{font-size:13px;color:rgba(255,255,255,.7)}',
      '.bev-bort{background:none;border:1px solid rgba(255,255,255,.3);color:#fff;border-radius:10px;padding:8px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;flex-shrink:0}',
      '.bev-info{font-size:13px!important;color:#f0c040!important}',
      '#bevOv select.plus-in{appearance:auto;color-scheme:dark}',
      '[data-bev-snabb]{margin:0 0 16px}',
      '.bev-sn-h{font-size:10px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#f0c040;margin-bottom:8px}',
      '.bev-sn-rad{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
      '.bev-sn{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:8px 14px;border-radius:20px;background:rgba(240,192,64,.12);border:1.5px solid rgba(240,192,64,.6);color:#fff;font:inherit;font-size:14px;font-weight:700;cursor:pointer;text-align:left}',
      '.bev-sn span{font-weight:600;font-size:12px;color:rgba(255,255,255,.75)}',
      '.bev-sn:hover,.bev-sn-vald{background:#f0c040;color:#1b1340}.bev-sn:hover span,.bev-sn-vald span{color:#1b1340}',
      '.bev-sn-andra{min-height:40px;background:none;border:0;color:#f0c040;font:inherit;font-size:13px;font-weight:700;text-decoration:underline;cursor:pointer;padding:8px 6px}'
    ].join('\n');
    document.head.appendChild(s);
  }
})();
