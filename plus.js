/* ============================================================
   CVmatchen Plus — intressemätning (privatspåret, fas 0)
   ------------------------------------------------------------
   Plus finns inte än. Den här modulen mäter om folk vill ha det:
   - plusKort(id): kort på startsidan, "CVmatchen Plus – kommer snart"
   - knappar med data-plus="brev" eller data-plus="bevakning" var som helst
     i appen öppnar samma fönster
   Pris: 49 kr / 1 månad eller 99 kr / 3 månader (pristestet 99/149 är avslutat).
   Vi loggar: visad (en gång per session och ställe), klick, anmälan.

   Visas inte för deltagare som går i ett kommunprogram (de får allt
   via kommunen). E-post sparas bara om personen själv skriver in den.
   Har kontot redan Plus (window.plusAktiv) döljs kortet och knappen
   för personligt brev öppnar plus-brev.js i stället.
   ============================================================ */
(function () {
  'use strict';

  var FUNK = {
    hej:       { rubrik: 'CVmatchen Plus', text: 'Allt du behöver för att söka smartare.' },
    brev:      { rubrik: 'Personligt brev till annonsen', text: 'Ett personligt brev skrivet för just den här annonsen, utifrån ditt CV. Klart på en minut, och du kan ändra allt.' },
    bevakning: { rubrik: 'Bevakning av nya jobb', text: 'Få ett mejl när nya jobb som passar ditt CV dyker upp i Platsbanken.' },
    match:     { rubrik: 'Dina 2 gratis matchningar är använda', text: 'Med Plus matchar du ditt CV mot upp till 100 jobb i månaden.' }
  };
  var FORMANER = [
    ['✍️', 'Personligt brev till varje annons'],
    ['🎯', 'CV och profiltext anpassade till annonsen'],
    ['📬', 'Mejl när nya jobb som passar dig dyker upp'],
    ['🎤', 'Intervjuträning inför jobbet du sökt']
  ];
  // När köpet är öppet listas bara det som faktiskt ingår i dag
  var FORMANER_NU = [
    ['🎯', 'Matcha ditt CV mot upp till 100 jobb i månaden (gratis: 2)'],
    ['✍️', 'Personligt brev till varje annons – skrivet utifrån ditt CV, klart på en minut'],
    ['📄', 'Brevet som PDF i samma stil som ditt CV'],
    ['📬', 'Bevakning: mejl när nya jobb dyker upp (upp till 3 bevakningar)'],
    ['💛', 'Du håller resten av CVmatchen gratis för alla']
  ];
  var DOLJ_DAGAR = 30;
  function kopLage() { return window.plusKopOppet === true; }
  function prisNu() { return kopLage() ? '99' : pris(); }
  var PAKET = [
    { id: 'manad', kr: 49, text: '1 månad' },
    { id: 'kvartal', kr: 99, text: '3 månader', tips: 'Mest prisvärt' }
  ];
  function paketKnapp(p, funktion) {
    return '<button type="button" class="plus-ja plus-paket" data-plus-kop="' + esc(funktion) + '" data-paket="' + p.id + '">' +
      '<span>' + p.text + (p.tips ? ' <small>' + p.tips + '</small>' : '') + '</span><b>' + p.kr + ' kr</b></button>';
  }
  function datum(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    return d.toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function tratt(h) { if (typeof window.tratt === 'function') window.tratt(h); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function las(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function skriv(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // Besöks-id och prisvariant följer webbläsaren
  function besokId() {
    var id = las('cvm_plus_besok');
    if (!id || !/^[a-z0-9-]{8,40}$/i.test(id)) {
      id = 'b-' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      skriv('cvm_plus_besok', id);
    }
    return id;
  }
  // Priset är bestämt (49 kr / 1 mån, 99 kr / 3 mån). Pristestet 99/149 är avslutat.
  function pris() { return 99; }
  // Kommundeltagare (aktiva i program) ser inte Plus. mitt-program.js sätter flaggan.
  function synlig() { return window.mpIProgram !== true; }

  function logg(funktion, steg, epost) {
    if (!/^(hej|brev|bevakning)$/.test(funktion)) funktion = 'hej';
    try {
      var b = { action: 'plus_intresse', funktion: funktion, steg: steg, pris: pris(), besokId: besokId() };
      if (epost) b.epost = epost;
      if (window.authAccessToken) b.accessToken = window.authAccessToken;
      return fetch('/api/supabase', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })
        .then(function (r) { return r.ok; }).catch(function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }
  // "visad" loggas en gång per session och ställe
  function loggaVisad(funktion) {
    var k = 'cvm_plus_visad_' + funktion;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {}
    logg(funktion, 'visad');
  }
  function anmald() { return las('cvm_plus_anmald') === '1'; }

  // ── Kortet på startsidan ────────────────────────────────────
  function kort(id) {
    var el = document.getElementById(id);
    if (!el) return;
    if (!window.authAccessToken || !synlig()) { el.hidden = true; el.innerHTML = ''; return; }
    // Har Plus: visa hur länge det gäller
    if (window.plusAktiv === true) {
      el.hidden = false;
      el.innerHTML = '<div class="plus-kort plus-har"><div class="plus-h"><span>✨ Du har CVmatchen Plus</span></div>' +
        '<div class="plus-pris">' + (window.plusTill ? 'Gäller till <b>' + esc(datum(window.plusTill)) + '</b>. ' : '') + 'Personligt brev hittar du under Matcha, vid annonserna du valt.</div>' +
        '<button type="button" class="plus-knapp" style="margin:0" data-plus="bevakning">📬 Bevaka nya jobb – få mejl</button></div>';
      return;
    }
    var dold = Number(las('cvm_plus_dold') || 0);
    if (Date.now() < dold) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    var lista = kopLage() ? FORMANER_NU : FORMANER;
    el.innerHTML = '<div class="plus-kort">' +
      '<div class="plus-h"><span>✨ CVmatchen Plus</span>' + (kopLage() ? '' : '<span class="plus-snart">Kommer snart</span>') + '</div>' +
      '<ul class="plus-lista">' + lista.map(function (f) {
        return '<li><span aria-hidden="true">' + f[0] + '</span>' + esc(f[1]) + '</li>';
      }).join('') + '</ul>' +
      (kopLage()
        ? '<div class="plus-pris"><b>49 kr</b> för 1 månad eller <b>99 kr</b> för 3 månader · inget förnyas</div>' +
          '<button type="button" class="plus-ja" data-plus="hej">Skaffa Plus</button>' +
          '<button type="button" class="plus-nej" data-plus-dolj="1">Inte nu</button>'
        : '<div class="plus-pris"><b>49 kr</b> för 1 månad eller <b>99 kr</b> för 3 månader · inget förnyas</div>' + (anmald()
          ? '<div class="plus-tack">✓ Tack! Vi mejlar dig när Plus öppnar.</div>'
          : '<button type="button" class="plus-ja" data-plus="hej">Jag vill ha Plus</button>' +
            '<button type="button" class="plus-nej" data-plus-dolj="1">Inte intresserad</button>')) +
      '</div>';
    loggaVisad('hej');
  }

  // Knapparna i appen göms för kommundeltagare och loggas när de syns
  var obs = ('IntersectionObserver' in window) ? new IntersectionObserver(function (poster) {
    poster.forEach(function (p) {
      if (p.isIntersecting) { obs.unobserve(p.target); loggaVisad(p.target.getAttribute('data-plus')); }
    });
  }, { threshold: 0.6 }) : null;
  function uppdateraKnappar() {
    [].forEach.call(document.querySelectorAll('[data-plus-plats]'), function (el) {
      el.hidden = !synlig();
      var b = el.querySelector('[data-plus]');
      var aktiv = window.plusAktiv === true && b && /^(brev|bevakning)$/.test(b.getAttribute('data-plus'));
      var sm = b && b.querySelector('small'); if (sm) sm.textContent = aktiv ? 'DITT PLUS' : 'PLUS';
      if (aktiv) return; // Plus-användare mäts inte
      if (b && !el.hidden && obs && !b._plusObs) { b._plusObs = true; obs.observe(b); }
    });
  }

  // ── Fönstret ────────────────────────────────────────────────
  function oppna(funktion) {
    var f = FUNK[funktion] || FUNK.hej;
    logg(funktion, 'klick');
    stang();
    if (kopLage()) return oppnaKop(funktion);
    var o = document.createElement('div');
    o.className = 'plus-ov'; o.id = 'plusOv';
    var epost = window.authCurrentEmail || '';
    o.innerHTML = '<div class="plus-m" role="dialog" aria-modal="true" aria-labelledby="plusRubrik">' +
      '<div class="plus-snart">Kommer snart</div>' +
      '<h3 id="plusRubrik">' + esc(f.rubrik) + '</h3>' +
      '<p>' + esc(f.text) + '</p>' +
      (funktion !== 'hej' ? '<p class="plus-del">Ingår i <b>CVmatchen Plus</b> tillsammans med:</p>' : '') +
      '<ul class="plus-lista">' + FORMANER.map(function (x) {
        return '<li><span aria-hidden="true">' + x[0] + '</span>' + esc(x[1]) + '</li>';
      }).join('') + '</ul>' +
      '<div class="plus-pris"><b>49 kr</b> för 1 månad eller <b>99 kr</b> för 3 månader. Du betalar en gång, inget förnyas.</div>' +
      '<label class="plus-lbl" for="plusEpost">Vill du få ett mejl när Plus öppnar?</label>' +
      '<input id="plusEpost" type="email" class="plus-in" autocomplete="email" placeholder="din@mejl.se" value="' + esc(epost) + '">' +
      '<p class="plus-not">Vi mejlar dig en gång när Plus öppnar, inget annat. Du kan be oss radera adressen när du vill.</p>' +
      '<div class="plus-msg" id="plusMsg" role="status"></div>' +
      '<div class="plus-knappar"><button type="button" class="plus-ja" data-plus-anmal="' + esc(funktion) + '">Ja, jag vill ha det</button>' +
      '<button type="button" class="plus-nej" data-plus-stang="1">Inte nu</button></div></div>';
    o.addEventListener('click', function (e) { if (e.target === o) stang(); });
    document.body.appendChild(o);
    var b = o.querySelector('[data-plus-anmal]');
    if (b) b.focus();
  }
  function stang() { var o = document.getElementById('plusOv'); if (o) o.remove(); }

  // ── Köp (Stripe) ────────────────────────────────────────────
  function oppnaKop(funktion) {
    var f = FUNK[funktion] || FUNK.hej;
    var o = document.createElement('div');
    o.className = 'plus-ov'; o.id = 'plusOv';
    o.innerHTML = '<div class="plus-m" role="dialog" aria-modal="true" aria-labelledby="plusRubrik">' +
      '<h3 id="plusRubrik">' + esc(funktion === 'hej' ? 'CVmatchen Plus' : f.rubrik) + '</h3>' +
      (funktion !== 'hej' ? '<p>' + esc(f.text) + '</p>' : '') +
      '<ul class="plus-lista">' + FORMANER_NU.map(function (x) {
        return '<li><span aria-hidden="true">' + x[0] + '</span>' + esc(x[1]) + '</li>';
      }).join('') + '</ul>' +
      '<div class="plus-pris">Du betalar en gång – inget förnyas och inget abonnemang.</div>' +
      '<p class="plus-not">Betala med kort, Klarna m.fl. hos Stripe. Kvitto skickas till din e-post. Ångrar du dig inom 14 dagar får du pengarna tillbaka – mejla <a href="mailto:info@cvmatchen.com" style="color:#f0c040">info@cvmatchen.com</a>. <a href="/villkor.html" target="_blank" rel="noopener" style="color:#f0c040">Köpvillkor</a></p>' +
      '<div class="plus-msg" id="plusMsg" role="status"></div>' +
      '<div class="plus-knappar">' + PAKET.map(function (p) { return paketKnapp(p, funktion); }).join('') +
      '<button type="button" class="plus-nej" data-plus-stang="1">Inte nu</button></div></div>';
    o.addEventListener('click', function (e) { if (e.target === o) stang(); });
    document.body.appendChild(o);
    var b = o.querySelector('[data-plus-kop]'); if (b) b.focus();
  }

  function kop(knapp) {
    var m = document.getElementById('plusMsg');
    var paket = (knapp && knapp.getAttribute('data-paket')) || 'kvartal';
    var etikett = knapp ? knapp.innerHTML : '';
    [].forEach.call(document.querySelectorAll('[data-plus-kop]'), function (b) { b.disabled = true; });
    if (knapp) knapp.textContent = 'Öppnar betalningen…';
    tratt('plus_kop_start');
    fetch('/api/betala', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'skapa', paket: paket, accessToken: window.authAccessToken }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (x.ok && x.d.url && /^https:\/\/checkout\.stripe\.com\//.test(x.d.url)) { location.href = x.d.url; return; }
        throw new Error(x.d.error || 'fel');
      })
      .catch(function (e) {
        [].forEach.call(document.querySelectorAll('[data-plus-kop]'), function (b) { b.disabled = false; });
        if (knapp) knapp.innerHTML = etikett;
        if (m) m.textContent = (e && e.message && e.message !== 'fel' && e.message !== 'Failed to fetch') ? e.message : 'Betalningen kunde inte öppnas. Försök igen om en stund.';
      });
  }

  function visaRuta(html) {
    stang();
    var o = document.createElement('div');
    o.className = 'plus-ov'; o.id = 'plusOv';
    o.innerHTML = '<div class="plus-m" role="dialog" aria-modal="true">' + html + '</div>';
    o.addEventListener('click', function (e) { if (e.target === o) stang(); });
    document.body.appendChild(o);
    var b = o.querySelector('button'); if (b) b.focus();
  }

  // Tillbaka från Stripe: ?plus=klar&session_id=… eller ?plus=avbrutet
  function efterKop() {
    var q = new URLSearchParams(location.search);
    var lage = q.get('plus');
    if (lage !== 'klar' && lage !== 'avbrutet') return;
    var sessionId = q.get('session_id') || '';
    q.delete('plus'); q.delete('session_id');
    var ren = location.pathname + (q.toString() ? '?' + q.toString() : '') + location.hash;
    try { history.replaceState(null, '', ren); } catch (e) {}
    if (lage === 'avbrutet') {
      tratt('plus_kop_avbrutet');
      return visaRuta('<h3>Köpet avbröts</h3><p>Inget har dragits. Du kan köpa Plus när du vill från startsidan.</p><div class="plus-knappar"><button type="button" class="plus-ja" data-plus-stang="1">Okej</button></div>');
    }
    visaRuta('<h3>Tack! 🙌</h3><p id="plusKvitto">Vi aktiverar ditt Plus…</p>');
    var forsok = 0;
    (function bekrafta() {
      if (!window.authAccessToken) { if (++forsok < 20) return setTimeout(bekrafta, 500); }
      fetch('/api/betala', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'bekrafta', sessionId: sessionId, accessToken: window.authAccessToken }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { s: r.status, d: d }; }); })
        .then(function (x) {
          var p = document.getElementById('plusKvitto');
          if (x.s === 200 && x.d.plus) {
            tratt('plus_kop_klar');
            window.plusAktiv = true; window.plusTill = x.d.plusTill || null;
            if (p) p.parentNode.innerHTML = '<h3>Klart – du har Plus! 🎉</h3><p>' + (x.d.plusTill ? 'Det gäller till <b>' + esc(datum(x.d.plusTill)) + '</b>. ' : '') +
              'Välj annonser under Matcha och tryck på <b>Personligt brev</b>. Kvittot kommer till din e-post.</p>' +
              '<div class="plus-knappar"><button type="button" class="plus-ja" data-plus-stang="1">Börja använda Plus</button></div>';
            if (typeof window.plusHamtaStatusNu === 'function') window.plusHamtaStatusNu();
            if (typeof window.uppdateraHejKort === 'function') window.uppdateraHejKort();
            return;
          }
          if (x.s === 202 && ++forsok < 12) return setTimeout(bekrafta, 2500);
          if (p) p.innerHTML = 'Betalningen är mottagen men Plus är inte aktiverat än. Det brukar ta någon minut – ladda om sidan strax. Händer inget, mejla info@cvmatchen.com så löser vi det.';
        })
        .catch(function () { if (++forsok < 12) setTimeout(bekrafta, 2500); });
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', efterKop); else efterKop();


  function anmal(funktion, knapp) {
    var in_ = document.getElementById('plusEpost');
    var epost = in_ ? in_.value.trim() : '';
    var m = document.getElementById('plusMsg');
    if (epost && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(epost)) { if (m) m.textContent = 'Kontrollera e-postadressen, eller lämna fältet tomt.'; return; }
    if (knapp) knapp.disabled = true;
    logg(funktion, 'anmalan', epost || null).then(function (ok) {
      if (!ok) { if (knapp) knapp.disabled = false; if (m) m.textContent = 'Något gick fel. Försök igen om en stund.'; return; }
      skriv('cvm_plus_anmald', '1');
      var box = document.querySelector('#plusOv .plus-m');
      if (box) box.innerHTML = '<h3>Tack! 🙌</h3><p>' + (epost
        ? 'Vi mejlar <b>' + esc(epost) + '</b> när CVmatchen Plus öppnar.'
        : 'Vi har noterat ditt intresse.') + '</p>' +
        '<div class="plus-knappar"><button type="button" class="plus-ja" data-plus-stang="1">Stäng</button></div>';
      if (typeof window.uppdateraHejKort === 'function') window.uppdateraHejKort();
    });
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-plus],[data-plus-anmal],[data-plus-stang],[data-plus-dolj],[data-plus-kop]');
    if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.hasAttribute('data-plus-kop')) return kop(t);
    if (t.hasAttribute('data-plus-anmal')) return anmal(t.getAttribute('data-plus-anmal'), t);
    if (t.hasAttribute('data-plus-stang')) return stang();
    if (t.hasAttribute('data-plus-dolj')) {
      skriv('cvm_plus_dolj_orsak', '1');
      skriv('cvm_plus_dold', String(Date.now() + DOLJ_DAGAR * 86400000));
      var k = t.closest('[id]'); if (k) { k.hidden = true; k.innerHTML = ''; }
      return;
    }
    var funk = t.getAttribute('data-plus');
    // Har kontot Plus öppnar brevknappen den riktiga funktionen (plus-brev.js)
    if (funk === 'brev' && window.plusAktiv === true && typeof window.plusBrevStart === 'function') return window.plusBrevStart();
    if (funk === 'bevakning' && window.plusAktiv === true && typeof window.bevakningOppna === 'function') return window.bevakningOppna();
    oppna(funk);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') stang(); });

  function stil() {
    if (document.getElementById('plusStil')) return;
    var s = document.createElement('style');
    s.id = 'plusStil';
    s.textContent = [
      '.plus-kort{background:linear-gradient(135deg,rgba(240,192,64,.18),rgba(167,139,250,.08));border:1.5px solid rgba(240,192,64,.55);border-radius:16px;padding:14px 16px;margin:0 0 18px;color:#fff;text-align:left}',
      '.plus-h{display:flex;align-items:center;justify-content:space-between;gap:10px;font-weight:900;font-size:16px}',
      '.plus-snart{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:#1b1340;background:#f0c040;border-radius:20px;padding:3px 9px}',
      '.plus-lista{list-style:none;padding:0;margin:10px 0;display:grid;gap:6px}.plus-lista li{display:flex;gap:8px;font-size:14px;line-height:1.4}',
      '.plus-pris{font-size:14px;color:rgba(255,255,255,.85);margin:6px 0 12px}.plus-pris b{color:#f0c040;font-size:17px}',
      '.plus-ja,.plus-nej{width:100%;border-radius:12px;padding:13px;font-size:15px;font-weight:800;cursor:pointer;font-family:inherit}',
      '.plus-ja{background:#f0c040;color:#1b1340;border:0}.plus-ja:disabled{opacity:.6}',
      '.plus-nej{background:none;border:0;color:rgba(255,255,255,.6);font-size:13px;font-weight:600;padding:10px}',
      '.plus-tack{background:rgba(62,180,137,.18);border-radius:10px;padding:10px 12px;font-size:14px}',
      '.plus-knapp{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:12px 0 4px;padding:12px;border-radius:12px;border:1.5px dashed rgba(240,192,64,.6);background:rgba(240,192,64,.08);color:#f0c040;font-size:14px;font-weight:800;cursor:pointer;font-family:inherit}',
      '.plus-knapp small{font-size:10px;font-weight:800;color:#1b1340;background:#f0c040;border-radius:20px;padding:2px 7px}',
      '.plus-ov{position:fixed;inset:0;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center;z-index:1000000;padding:16px}',
      '@media (min-width:640px){.plus-ov{align-items:center}}',
      '.plus-m{background:#1e2545;color:#fff;border:1.5px solid rgba(240,192,64,.45);border-radius:20px;padding:22px 20px;max-width:400px;width:100%;max-height:90vh;overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,.5)}',
      '.plus-m h3{font-size:19px;margin:8px 0 6px}.plus-m p{font-size:14px;line-height:1.5;color:rgba(255,255,255,.85);margin:0 0 8px}',
      '.plus-del{margin-top:10px!important}',
      '.plus-lbl{display:block;font-size:13px;font-weight:700;margin:12px 0 6px}',
      '.plus-in{width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:15px}',
      '.plus-not{font-size:12px!important;color:rgba(255,255,255,.6)!important;margin-top:6px!important}',
      '.plus-msg{font-size:13px;color:#fca5a5;min-height:0;margin:4px 0}',
      '.plus-knappar{display:grid;gap:8px;margin-top:10px}',
      '.plus-paket{display:flex;align-items:center;justify-content:space-between;text-align:left}.plus-paket small{font-size:10px;font-weight:800;background:#1b1340;color:#f0c040;border-radius:20px;padding:2px 7px;margin-left:4px}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function besked(text) {
    var g = document.getElementById('plusBesked'); if (g) g.remove();
    var d = document.createElement('div');
    d.id = 'plusBesked'; d.setAttribute('role', 'status'); d.textContent = text;
    d.style.cssText = 'position:fixed;left:50%;top:76px;transform:translateX(-50%);z-index:1000001;background:#f0c040;color:#1b1340;font-weight:800;font-size:14px;line-height:1.3;font-family:inherit;padding:10px 16px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.4);max-width:90vw;text-align:center';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 5000);
  }

  // ── Matchningar: 2 gratis, 100 per 30 dagar med Plus ─────────
  // Anropas före varje AI-matchning. Svarar true om matchningen får köras.
  window.plusMatchKontroll = function () {
    if (!window.authAccessToken || !synlig()) return Promise.resolve(true);
    return fetch('/api/plus', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'match_kvot', accessToken: window.authAccessToken }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (x) {
        if (x.s === 402) { stil(); tratt('plus_match_slut'); oppna('match'); return false; }
        if (x.s === 429) {
          stil();
          visaRuta('<h3>Månadens matchningar är använda</h3><p>' + esc(x.d.error || '') + '</p><div class="plus-knappar"><button type="button" class="plus-nej" data-plus-stang="1">Okej</button></div>');
          return false;
        }
        if (x.s === 200 && x.d && x.d.plus === false && typeof x.d.kvar === 'number') {
          besked(x.d.kvar > 0 ? x.d.kvar + ' gratis matchning' + (x.d.kvar === 1 ? '' : 'ar') + ' kvar efter den här' : 'Det här är din sista gratis matchning');
        }
        return true;
      })
      .catch(function () { return true; });
  };

  window.plusKort = function (id) { stil(); kort(id); uppdateraKnappar(); };
  window.plusUppdateraKnappar = function () { stil(); uppdateraKnappar(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { stil(); uppdateraKnappar(); });
  else { stil(); uppdateraKnappar(); }
})();
