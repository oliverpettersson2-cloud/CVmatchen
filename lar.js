/* ============================================================
   "Lär dig" — Veckans tips och senaste avsnittet i Framtidsfokus på Hej (bara CVmatchen privat)
   ------------------------------------------------------------
   larKort(id) ritar ett kort med veckans tips från /api/lar och
   länkar till den öppna sidan på cvmatchen.com/lar. Inga
   personuppgifter: samma svar till alla, cachat i en timme.
   ============================================================ */
(function () {
  'use strict';
  var data = null, hamtar = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function hamta() {
    if (data) return Promise.resolve(data);
    if (!hamtar) {
      hamtar = fetch('/api/lar?format=json').then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { data = d; setTimeout(function () { data = null; hamtar = null; }, 3600000); return d; })
        .catch(function () { hamtar = null; return null; });
    }
    return hamtar;
  }
  function rita(el, d) {
    var t = d && d.veckansTips, f = d && d.framtid && d.framtid.senaste;
    if (!t && !f) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    // Framtidsfokus: senaste avsnittet, när det finns något publicerat
    var fr = !f ? '' : '<div class="lar-kort lar-fr">' +
      '<div class="lar-h"><span>▶ ' + esc(d.framtid.namn) + '</span><span class="lar-kat">Avsnitt ' + esc(f.nr) + (f.minuter ? ' · ' + esc(String(f.minuter).replace('.', ',')) + ' min' : '') + '</span></div>' +
      '<div class="lar-titel">' + esc(f.titel) + '</div>' +
      '<p class="lar-ingress">' + esc(f.ingress) + '</p>' +
      '<div class="lar-lankar"><a class="lar-las" href="' + esc(f.url) + '" target="_blank" rel="noopener">Se avsnittet</a>' +
      '<a class="lar-alla" href="/framtid" target="_blank" rel="noopener">Alla avsnitt</a></div></div>';
    if (!t) { el.innerHTML = fr; return; }
    el.innerHTML = fr + '<div class="lar-kort">' +
      '<div class="lar-h"><span>📚 Veckans tips</span><span class="lar-kat">' + esc(t.kategoriNamn) + '</span></div>' +
      '<div class="lar-titel">' + esc(t.titel) + '</div>' +
      '<p class="lar-ingress">' + esc(t.ingress) + '</p>' +
      '<div class="lar-lankar"><a class="lar-las" href="' + esc(t.url) + '" target="_blank" rel="noopener">Läs tipset</a>' +
      '<a class="lar-alla" href="/lar" target="_blank" rel="noopener">Alla tips</a></div></div>';
  }
  function larKort(id) {
    var el = document.getElementById(id);
    if (!el) return Promise.resolve();
    return hamta().then(function (d) { rita(el, d); });
  }
  function stil() {
    if (document.getElementById('larStil')) return;
    var s = document.createElement('style');
    s.id = 'larStil';
    s.textContent = [
      '.lar-kort{background:rgba(62,180,137,.1);border:1.5px solid rgba(62,180,137,.5);border-radius:16px;padding:14px 16px;margin:0 0 18px;color:#fff;text-align:left}',
      '.lar-h{display:flex;align-items:center;justify-content:space-between;gap:10px;font-weight:900;font-size:15px;color:#7fdcb7}',
      '.lar-kat{font-size:11px;font-weight:800;color:#1b1340;background:#f0c040;border-radius:20px;padding:3px 9px}',
      '.lar-titel{font-size:17px;font-weight:800;margin:8px 0 4px;line-height:1.3}',
      '.lar-ingress{font-size:14px;line-height:1.5;color:rgba(255,255,255,.85);margin:0 0 12px}',
      '.lar-lankar{display:flex;gap:10px;align-items:center}',
      '.lar-las{flex:1;text-align:center;background:#3eb489;color:#06261a;font-weight:800;font-size:15px;text-decoration:none;border-radius:12px;padding:11px}',
      '.lar-alla{color:#7fdcb7;font-weight:700;font-size:14px;padding:11px 6px}',
      '.lar-fr{background:rgba(240,192,64,.1);border-color:rgba(240,192,64,.55)}.lar-fr .lar-h{color:#f0c040}'
    ].join('\n');
    document.head.appendChild(s);
  }

  window.larKort = function (id) { stil(); return larKort(id); };
  // Kortet syns även för den som inte loggat in
  function start() { ['larHejKort', 'larHejDesk'].forEach(function (id) { if (document.getElementById(id)) window.larKort(id); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
