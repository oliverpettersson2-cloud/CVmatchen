/* bevakning.js — bevaka nya jobb (CVmatchen Plus, bara privat)
   window.bevakningOppna() öppnar rutan där man lägger till och tar bort
   bevakningar. Servern (api/bevakning.js) söker en gång per dag och mejlar
   när det kommit nya annonser. Använder plus.js stilar (.plus-ov, .plus-m). */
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
    if (d && Array.isArray(d.bevakningar)) data = d;
    rita(fel);
  }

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
      '#bevOv select.plus-in{appearance:auto;color-scheme:dark}'
    ].join('\n');
    document.head.appendChild(s);
  }
})();
