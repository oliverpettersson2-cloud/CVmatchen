/* ============================================================
   "Lär dig" — Veckans tips och senaste avsnittet i Framtidsfokus på Hej (bara CVmatchen privat)
   ------------------------------------------------------------
   larKort(id) ritar ett kort med veckans tips från /api/lar och
   länkar till den öppna sidan på cvmatchen.com/lar. Inga
   personuppgifter: samma svar till alla, cachat i en timme.

   Framtidsfokus spelas inne i appen: en liten ruta (#frs) som går
   att förstora, i stället för en ny flik. Avsnitt man sett klart
   sparas i webbläsaren och, för inloggade, på kontot (api/framtid.js).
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
  // ── Sedda avsnitt ────────────────────────────────────────────
  // Sparas per användare i webbläsaren (gäster för sig) och på kontot för inloggade.
  function inlogg() { try { return JSON.parse(localStorage.getItem('pathfinder_auth') || 'null') || {}; } catch (e) { return {}; } }
  function nyckel() { return 'cvm_framtid_sedda_' + (inlogg().userId || 'gast'); }
  function sedda() { try { var l = JSON.parse(localStorage.getItem(nyckel()) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function sparaSedda(l) { try { localStorage.setItem(nyckel(), JSON.stringify(l)); } catch (e) {} }
  function arSedd(slug) { return sedda().indexOf(slug) !== -1; }
  function konto(body) {
    var t = window.authAccessToken || inlogg().accessToken;
    if (!t) return Promise.resolve(null);
    body.accessToken = t;
    return fetch('/api/framtid', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function slaIhop(d) {
    if (!d || !Array.isArray(d.sedda)) return false;
    var l = sedda(), fore = l.length;
    d.sedda.forEach(function (x) { if (l.indexOf(x) === -1) l.push(x); });
    if (l.length !== fore) sparaSedda(l);
    return l.length !== fore;
  }
  var synkad = null;
  function synka() {
    var t = window.authAccessToken || inlogg().accessToken;
    if (!t || synkad === t) return;
    synkad = t;
    konto({ action: 'sedda' }).then(function (d) { if (slaIhop(d)) ritaOm(); });
  }
  function markeraSedd(slug) {
    if (arSedd(slug)) return;
    var l = sedda(); l.push(slug); sparaSedda(l);
    ritaOm();
    konto({ action: 'sedd', slug: slug }).then(slaIhop);
  }
  function ritaOm() {
    if (data) ['larHejKort', 'larHejDesk'].forEach(function (id) { var el = document.getElementById(id); if (el) rita(el, data); });
    if (frs) spListor();
  }
  function tid(a) { return a.minuter ? String(a.minuter).replace('.', ',') + ' min' : ''; }

  function ritaFramtid(d) {
    var f = d && d.framtid && d.framtid.senaste;
    if (!f) return '';
    var alla = (d.framtid.avsnitt || []);
    // Äldre svar utan avsnittslistan: länka till sidan som förut
    if (!alla.length) return '<div class="lar-kort lar-fr">' +
      '<div class="lar-h"><span>▶ ' + esc(d.framtid.namn) + '</span><span class="lar-kat">Avsnitt ' + esc(f.nr) + (f.minuter ? ' · ' + esc(tid(f)) : '') + '</span></div>' +
      '<div class="lar-titel">' + esc(f.titel) + '</div>' +
      '<p class="lar-ingress">' + esc(f.ingress) + '</p>' +
      '<div class="lar-lankar"><a class="lar-las" href="' + esc(f.url) + '" target="_blank" rel="noopener">Se avsnittet</a>' +
      '<a class="lar-alla" href="/framtid" target="_blank" rel="noopener">Alla avsnitt</a></div></div>';
    // Visa det nyaste avsnittet man inte har sett. Har man sett alla: det nyaste.
    var nyast = alla.slice().sort(function (x, y) { return y.nr - x.nr; });
    var a = nyast.filter(function (x) { return !arSedd(x.slug); })[0] || nyast[0];
    var antalSedda = alla.filter(function (x) { return arSedd(x.slug); }).length;
    return '<div class="lar-kort lar-fr">' +
      '<div class="lar-h"><span>▶ ' + esc(d.framtid.namn) + '</span><span class="lar-kat">Avsnitt ' + esc(a.nr) + (a.minuter ? ' · ' + esc(tid(a)) : '') + '</span></div>' +
      '<div class="lar-fr-rad">' +
        '<button type="button" class="lar-fr-bild' + (a.staende ? ' lar-fr-st' : '') + '" data-frs-spela="' + esc(a.slug) + '" aria-label="Spela avsnitt ' + esc(a.nr) + ': ' + esc(a.titel) + '"' +
          (a.bild ? ' style="background-image:url(&quot;' + esc(a.bild) + '&quot;)"' : '') + '><span aria-hidden="true">▶</span></button>' +
        '<div><div class="lar-titel">' + esc(a.titel) + '</div><p class="lar-ingress">' + esc(a.ingress) + '</p></div>' +
      '</div>' +
      '<div class="lar-lankar"><button type="button" class="lar-las" data-frs-spela="' + esc(a.slug) + '">▶ Se avsnittet</button>' +
      '<button type="button" class="lar-alla" data-frs-alla="' + esc(a.slug) + '">Alla avsnitt (' + alla.length + ')</button></div>' +
      (antalSedda ? '<p class="lar-fr-sett">✓ Du har sett ' + antalSedda + ' av ' + alla.length + ' avsnitt</p>' : '') + '</div>';
  }

  // ── Spelaren: liten ruta inne i appen som går att förstora ───
  var frs = null, spNu = null, spStor = false, spOppnare = null, spRaknad = {};
  function avsnitt() { return (data && data.framtid && data.framtid.avsnitt) || []; }
  function hitta(slug) { return avsnitt().filter(function (x) { return x.slug === slug; })[0] || null; }
  function nasta() {
    var l = avsnitt().filter(function (x) { return spNu && x.slug !== spNu.slug && !arSedd(x.slug); });
    return l[0] || null;
  }
  function rakna(slug) {
    if (spRaknad[slug]) return; spRaknad[slug] = 1;
    try { fetch('/api/tratt', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ h: 'framtid_spela', k: slug, e: window.innerWidth < 1024 ? 'mobil' : 'dator' }) }).catch(function () {}); } catch (e) {}
  }
  function spListor() {
    if (!frs || !spNu) return;
    frs.querySelector('.frs-lista').innerHTML = avsnitt().map(function (x) {
      var nu = x.slug === spNu.slug;
      return '<button type="button" class="frs-avs' + (nu ? ' frs-nu' : '') + '" data-frs-byt="' + esc(x.slug) + '"' + (nu ? ' aria-current="true"' : '') + '>' +
        '<span class="frs-nr" aria-hidden="true">' + (nu ? '▶' : esc(x.nr)) + '</span>' +
        '<span><b>Avsnitt ' + esc(x.nr) + ': ' + esc(x.titel) + '</b><small>' + esc(tid(x)) + (arSedd(x.slug) ? ' · ✓ Sett' : '') + (nu ? ' · Spelas nu' : '') + '</small></span></button>';
    }).join('');
    var n = frs.querySelector('.frs-nasta'), nx = nasta(), v = frs.querySelector('video');
    n.hidden = !(nx && v && v.ended);
    if (nx) { n.setAttribute('data-frs-byt', nx.slug); n.textContent = 'Nästa: avsnitt ' + nx.nr + ' ▶'; }
  }
  function spStorlek(stor) {
    spStor = !!stor;
    frs.className = 'frs ' + (spStor ? 'frs-stor' : 'frs-liten') + (spNu && spNu.staende ? ' frs-staende' : '');
    frs.setAttribute('role', spStor ? 'dialog' : 'region');
    if (spStor) frs.setAttribute('aria-modal', 'true'); else frs.removeAttribute('aria-modal');
    var k = frs.querySelector('[data-frs="storlek"]');
    k.innerHTML = spStor ? '<span aria-hidden="true">⤡</span> Förminska' : '<span aria-hidden="true">⤢</span> Förstora';
    document.documentElement.classList.toggle('frs-las', spStor);
    if (spStor) k.focus();
  }
  function spLadda(a, spela) {
    spNu = a;
    var v = frs.querySelector('video'), start = frs.querySelector('.frs-start');
    frs.querySelector('.frs-rubrik small').textContent = ((data && data.framtid && data.framtid.namn) || 'Framtidsfokus') + ' · Avsnitt ' + a.nr;
    frs.querySelector('.frs-rubrik b').textContent = a.titel;
    frs.querySelector('.frs-ingress').textContent = a.ingress || '';
    frs.querySelector('.frs-not').hidden = !a.datorrost;
    frs.querySelector('.frs-text').href = a.url;
    start.setAttribute('aria-label', 'Spela avsnitt ' + a.nr + ': ' + a.titel);
    start.hidden = !!spela;
    if (a.bild) v.poster = a.bild; else v.removeAttribute('poster');
    v.src = a.video;
    spStorlek(spStor);
    spListor();
    if (spela) { var p = v.play(); if (p && p.catch) p.catch(function () { start.hidden = false; }); }
  }
  function spStang() {
    if (!frs) return;
    try { frs.querySelector('video').pause(); } catch (e) {}
    frs.remove(); frs = null; spNu = null;
    document.documentElement.classList.remove('frs-las');
    if (spOppnare && document.contains(spOppnare)) { try { spOppnare.focus(); } catch (e) {} }
    spOppnare = null;
  }
  function spOppna(slug, stor, spela) {
    var a = hitta(slug) || avsnitt()[0];
    if (!a) return;
    stil();
    if (!frs) {
      frs = document.createElement('div');
      frs.id = 'frs';
      frs.setAttribute('aria-label', 'Framtidsfokus – video');
      frs.innerHTML = '<div class="frs-ruta">' +
        '<div class="frs-topp"><div class="frs-rubrik"><small></small><b></b></div>' +
          '<div class="frs-knappar"><button type="button" class="frs-kn" data-frs="storlek"></button>' +
          '<button type="button" class="frs-kn" data-frs="stang"><span aria-hidden="true">✕</span> Stäng</button></div></div>' +
        '<div class="frs-film"><video controls playsinline preload="metadata"></video>' +
          '<button type="button" class="frs-start"><span aria-hidden="true">▶</span></button></div>' +
        '<button type="button" class="frs-nasta" hidden></button>' +
        '<div class="frs-mer"><p class="frs-ingress"></p><p class="frs-not" hidden>Rösten i videon är en datorröst.</p>' +
          '<h3>Alla avsnitt</h3><div class="frs-lista"></div>' +
          '<a class="frs-text" target="_blank" rel="noopener">Läs avsnittet som text</a></div></div>';
      document.body.appendChild(frs);
      var v = frs.querySelector('video');
      v.addEventListener('play', function () { frs.querySelector('.frs-start').hidden = true; frs.querySelector('.frs-nasta').hidden = true; if (spNu) rakna(spNu.slug); });
      // Sett = minst 90 % av filmen
      v.addEventListener('timeupdate', function () { if (spNu && v.duration && v.currentTime / v.duration >= 0.9) markeraSedd(spNu.slug); });
      v.addEventListener('ended', function () { if (spNu) markeraSedd(spNu.slug); spListor(); });
      frs.addEventListener('click', function (e) {
        if (e.target === frs && spStor) return spStorlek(false); // tryck utanför rutan förminskar
        var k = e.target.closest('[data-frs],[data-frs-byt],.frs-start');
        if (!k) return;
        if (k.classList.contains('frs-start')) return frs.querySelector('video').play();
        if (k.hasAttribute('data-frs-byt')) { var b = hitta(k.getAttribute('data-frs-byt')); if (b) spLadda(b, true); return; }
        if (k.getAttribute('data-frs') === 'stang') return spStang();
        if (k.getAttribute('data-frs') === 'storlek') return spStorlek(!spStor);
      });
    }
    spStor = !!stor;
    spLadda(a, spela);
    synka();
  }
  document.addEventListener('click', function (e) {
    var k = e.target.closest && e.target.closest('[data-frs-spela],[data-frs-alla]');
    if (!k) return;
    spOppnare = k;
    if (k.hasAttribute('data-frs-alla')) return spOppna(k.getAttribute('data-frs-alla'), true, false);
    spOppna(k.getAttribute('data-frs-spela'), false, true);
  });
  document.addEventListener('keydown', function (e) {
    if (!frs) return;
    if (e.key === 'Escape' && (spStor || frs.contains(document.activeElement))) { e.stopPropagation(); return spStor ? spStorlek(false) : spStang(); }
    // Stor ruta: håll Tab inne i rutan
    if (e.key === 'Tab' && spStor) {
      var f = Array.prototype.filter.call(frs.querySelectorAll('button, a[href], video'), function (x) { return !x.hidden && x.offsetParent !== null; });
      if (!f.length) return;
      var forst = f[0], sist = f[f.length - 1];
      if (!frs.contains(document.activeElement)) { e.preventDefault(); forst.focus(); }
      else if (e.shiftKey && document.activeElement === forst) { e.preventDefault(); sist.focus(); }
      else if (!e.shiftKey && document.activeElement === sist) { e.preventDefault(); forst.focus(); }
    }
  }, true);

  function rita(el, d) {
    var t = d && d.veckansTips, f = d && d.framtid && d.framtid.senaste;
    if (!t && !f) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    // Framtidsfokus: ett avsnitt att se, när det finns något publicerat
    var fr = ritaFramtid(d);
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
    return hamta().then(function (d) { rita(el, d); synka(); });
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
      '.lar-fr{background:rgba(240,192,64,.1);border-color:rgba(240,192,64,.55)}.lar-fr .lar-h{color:#f0c040}',
      'button.lar-las,button.lar-alla{font-family:inherit;border:0;cursor:pointer}button.lar-alla{background:none}',
      '.lar-fr-rad{display:flex;gap:12px;align-items:flex-start;margin:10px 0 12px}.lar-fr-rad>div{min-width:0}.lar-fr-rad .lar-titel{margin-top:0}.lar-fr-rad .lar-ingress{margin-bottom:0}',
      '.lar-fr-bild{flex:0 0 auto;width:128px;aspect-ratio:16/9;border-radius:10px;border:1.5px solid rgba(240,192,64,.7);background:#0c1429 center/cover no-repeat;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}',
      '.lar-fr-bild.lar-fr-st{width:76px;aspect-ratio:9/16}',
      '@media (max-width:480px){.lar-fr-bild{width:104px}.lar-fr-bild.lar-fr-st{width:68px}}',
      '.lar-fr-bild span,.frs-start span{display:flex;align-items:center;justify-content:center;border-radius:50%;background:#f0c040;color:#1b1340;padding-left:3px;box-shadow:0 2px 10px rgba(0,0,0,.5)}',
      '.lar-fr-bild span{width:38px;height:38px;font-size:16px}',
      '.lar-fr-bild:hover span,.lar-fr-bild:focus-visible span{background:#fff}',
      '.lar-fr-sett{font-size:13px;font-weight:700;color:#7fdcb7;margin:10px 0 0}',
      // Spelaren
      '.frs{position:fixed;z-index:9990;color:#fff;font-family:inherit;text-align:left}',
      '.frs-ruta{background:#141a33;border:1.5px solid rgba(240,192,64,.7);border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.6);overflow:hidden}',
      '.frs-rubrik{min-width:0}.frs-rubrik small{display:block;font-size:11px;font-weight:800;color:#f0c040;letter-spacing:.3px}',
      '.frs-rubrik b{display:block;font-size:14px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.frs-knappar{display:flex;gap:6px}',
      '.frs-kn{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:40px;padding:6px 10px;border-radius:10px;border:1.5px solid rgba(255,255,255,.35);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap}',
      '.frs-kn:hover,.frs-kn:focus-visible{background:#f0c040;border-color:#f0c040;color:#1b1340}',
      '.frs-film{position:relative;background:#000;aspect-ratio:16/9}.frs-staende .frs-film{aspect-ratio:9/16}',
      '.frs-film video{display:block;width:100%;height:100%;object-fit:contain;background:#000}',
      '.frs-start{position:absolute;inset:0;width:100%;border:0;background:rgba(0,0,0,.25);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}',
      '.frs-start span{width:64px;height:64px;font-size:26px}.frs-start[hidden],.frs-nasta[hidden],.frs-not[hidden]{display:none}',
      '.frs-nasta{display:block;width:100%;border:0;background:#f0c040;color:#1b1340;font:inherit;font-size:15px;font-weight:900;padding:12px;cursor:pointer}',
      // Liten ruta: nere i hörnet, appen går att använda bakom
      '.frs-liten{right:16px;bottom:16px}.frs-liten .frs-ruta{width:340px;max-width:calc(100vw - 20px)}.frs-liten.frs-staende .frs-ruta{width:236px}',
      '.frs-liten .frs-topp{padding:8px 10px;display:grid;gap:6px}.frs-liten .frs-kn{flex:1}.frs-liten .frs-mer{display:none}',
      '.frs-liten.frs-staende .frs-film{max-height:calc(100vh - 200px)}',
      '@media (max-width:1023px){.frs-liten{right:10px;bottom:calc(86px + env(safe-area-inset-bottom))}.frs-liten.frs-staende .frs-ruta{width:200px}.frs-liten .frs-ruta{width:300px}}',
      // Stor ruta: mitt på skärmen med alla avsnitt bredvid
      '.frs-stor{inset:0;background:rgba(6,9,20,.9);display:flex;align-items:center;justify-content:center;padding:16px}',
      '.frs-stor .frs-ruta{width:min(1000px,100%);max-height:100%;overflow:auto;display:grid;grid-template-columns:minmax(0,3fr) minmax(260px,2fr);grid-template-areas:"topp topp" "film mer" "nasta mer";align-content:start}',
      '.frs-stor.frs-staende .frs-ruta{width:min(820px,100%);grid-template-columns:auto minmax(260px,1fr)}',
      '.frs-stor .frs-topp{grid-area:topp;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.12)}',
      '.frs-stor .frs-rubrik b{font-size:18px;white-space:normal}.frs-stor .frs-rubrik small{font-size:12px}',
      '.frs-stor .frs-film{grid-area:film;align-self:start}.frs-stor.frs-staende .frs-film{height:min(72vh,640px)}',
      '.frs-stor .frs-nasta{grid-area:nasta;align-self:start}',
      '.frs-mer{grid-area:mer;padding:16px;min-width:0}.frs-mer h3{font-size:13px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#f0c040;margin:16px 0 8px}',
      '.frs-ingress{font-size:15px;line-height:1.5;color:rgba(255,255,255,.88);margin:0}.frs-not{font-size:13px;color:rgba(255,255,255,.7);margin:8px 0 0}',
      '.frs-lista{display:grid;gap:8px}',
      '.frs-avs{display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:rgba(255,255,255,.05);border:1.5px solid rgba(255,255,255,.16);border-radius:12px;padding:10px 12px;color:#fff;font:inherit;cursor:pointer}',
      '.frs-avs:hover,.frs-avs:focus-visible{border-color:#f0c040}.frs-avs.frs-nu{border-color:#f0c040;background:rgba(240,192,64,.14)}',
      '.frs-nr{flex:0 0 34px;width:34px;height:34px;border-radius:50%;background:#f0c040;color:#1b1340;font-weight:900;font-size:15px;display:flex;align-items:center;justify-content:center}',
      '.frs-avs b{display:block;font-size:14px;line-height:1.3}.frs-avs small{display:block;font-size:12px;color:rgba(255,255,255,.75);margin-top:2px}',
      '.frs-text{display:inline-block;margin-top:14px;color:#7fdcb7;font-size:14px;font-weight:700}',
      'html.frs-las,html.frs-las body{overflow:hidden}',
      '@media (max-width:760px){.frs-stor{padding:0;align-items:stretch}.frs-stor .frs-ruta,.frs-stor.frs-staende .frs-ruta{width:100%;border-radius:0;border-width:0;display:block}.frs-stor.frs-staende .frs-film{height:auto;max-height:60vh;margin:0 auto}.frs-stor .frs-topp{position:sticky;top:0;background:#141a33;z-index:1;padding:10px 12px}.frs-stor .frs-rubrik b{font-size:15px}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  window.larKort = function (id) { stil(); return larKort(id); };
  // Kortet syns även för den som inte loggat in
  function start() { ['larHejKort', 'larHejDesk'].forEach(function (id) { if (document.getElementById(id)) window.larKort(id); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
