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

  // Säger annonsen att den inte vill ha personligt brev?
  var INGET_BREV = new RegExp([
    '(inget|inga|utan|ej|inte|slopat|skippar?|skippat)\\s+(något\\s+|några\\s+|ett\\s+|det\\s+)?(personlig[at]\\s+brev|följebrev)',
    '(personlig[at]\\s+brev(et)?|följebrev(et)?)\\s+(behövs|krävs|önskas|behöver\\s+du)\\s+(inte|ej)',
    '(personlig[at]\\s+brev(et)?|följebrev(et)?)\\s+(är|har)\\s+(inte|ej|slopat|borttaget|ersatt)',
    '(i\\s*stället|istället)\\s+för\\s+(ett\\s+)?(personligt\\s+brev|följebrev)',
    '(ersatt|ersätter)\\s+(det\\s+)?(personliga\\s+brevet|personligt\\s+brev|följebrev)',
    '(tar|läser|önskar|vill\\s+ha)\\s+(vi\\s+)?(inte|ej)\\s+(emot\\s+)?(något\\s+|några\\s+)?(personlig[at]\\s+brev|följebrev)',
    '(inte|ej)\\s+(skicka|bifoga|skriva)\\s+(med\\s+|in\\s+)?(något\\s+|ett\\s+)?(personligt\\s+brev|följebrev)',
    'no\\s+cover\\s+letter', 'without\\s+(a\\s+)?cover\\s+letter', 'cover\\s+letter\\s+is\\s+not\\s+(required|needed)'
  ].join('|'), 'i');
  function villInteHaBrev(hit) {
    var t = typeof hit === 'string' ? hit : ((hit && hit.description && hit.description.text) || '');
    t = String(t).replace(/\s+/g, ' ');
    // "Ansökningar utan personligt brev behandlas inte" betyder motsatsen
    if (/utan\s+(personligt\s+brev|följebrev)\s+(behandlas|beaktas|hanteras|läses)\s+(inte|ej)/i.test(t)) return false;
    return INGET_BREV.test(t);
  }
  window.plusBrevVillInteHaBrev = villInteHaBrev;

  function fragaUtanBrev() {
    var a = annonsInfo(valdAnnons);
    visa('<h3>Annonsen vill inte ha brev</h3><p class="pb-jobb">' + esc(a.jobbTitel) + (a.foretag ? ' · ' + esc(a.foretag) : '') + '</p>' +
      '<p>I annonsen står det att du inte ska skicka personligt brev. Då räcker ditt CV – ofta får du svara på några frågor i stället.</p>' +
      '<div class="plus-knappar"><button type="button" class="plus-ja" data-pb="stang">Okej, jag skickar bara CV</button>' +
      '<button type="button" class="pb-sma" data-pb="anda">Skriv ett brev ändå</button></div>');
  }
  function valj(hit) { valdAnnons = hit; if (!valdAnnons) return; if (villInteHaBrev(valdAnnons)) fragaUtanBrev(); else skriv(); }

  // ── Brevet som PDF i samma stil som CV:t ────────────────────
  var MALLFARG = { classic: '#e85d26', modern: '#3eb489', minimal: '#333333', 'template-3': '#4285F4', 'template-4': '#7c3aed', 'template-5': '#666666',
    'template-6': '#1a1a2e', 'template-7': '#b8962e', 'template-8': '#ec4899', 'template-9': '#10b981', 'template-10': '#d97706', 'template-11': '#8b1a1a', 'template-12': '#0f766e' };
  var MALLSERIF = { classic: 1, 'template-6': 1, 'template-7': 1, 'template-11': 1, 'template-12': 1 };
  function brevHtml(text, c, a) {
    c = c || {};
    var mall = c.template || 'classic';
    var farg = MALLFARG[mall] || '#1a1a2e';
    var font = MALLSERIF[mall] ? 'Georgia, "Times New Roman", serif' : '"Helvetica Neue", Helvetica, Arial, sans-serif';
    var kontakt = [c.email, c.phone].filter(Boolean).map(esc).join('  ·  ');
    var d = new Date(), man = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
    var stycken = String(text || '').replace(/\r/g, '').split(/\n\s*\n/).map(function (st) { return st.trim(); }).filter(Boolean)
      .map(function (st) { return '<p>' + esc(st).replace(/\n/g, '<br>') + '</p>'; }).join('');
    return '<!DOCTYPE html><html lang="sv"><head><meta charset="utf-8"><style>' +
      '@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:' + font + ';color:#1f2430;font-size:11.5pt;line-height:1.6}' +
      '.sida{padding:22mm 22mm 20mm}.topp{border-bottom:2.5pt solid ' + farg + ';padding-bottom:5mm;margin-bottom:9mm}' +
      '.namn{font-size:24pt;font-weight:700;color:' + farg + ';line-height:1.15}.titel{font-size:12pt;color:#444;margin-top:1.5mm}' +
      '.kontakt{font-size:10pt;color:#555;margin-top:2.5mm}.datum{font-size:10pt;color:#555;text-align:right;margin-bottom:6mm}' +
      '.arende{font-weight:700;font-size:12.5pt;margin-bottom:6mm;color:#1f2430}p{margin:0 0 4.2mm;orphans:3;widows:3}' +
      '</style></head><body><div class="sida"><div class="topp"><div class="namn">' + esc(c.name || '') + '</div>' +
      (c.title ? '<div class="titel">' + esc(c.title) + '</div>' : '') + (kontakt ? '<div class="kontakt">' + kontakt + '</div>' : '') + '</div>' +
      '<div class="datum">' + d.getDate() + ' ' + man[d.getMonth()] + ' ' + d.getFullYear() + '</div>' +
      (a && a.jobbTitel ? '<div class="arende">Ansökan: ' + esc(a.jobbTitel) + (a.foretag ? ', ' + esc(a.foretag) : '') + '</div>' : '') +
      stycken + '</div></body></html>';
  }
  window.plusBrevHtml = brevHtml;

  function laddaNerPdf(knapp) {
    var falt = ov && ov.querySelector('.pb-text'), msg = ov && ov.querySelector('.pb-msg');
    if (!falt || !falt.value.trim()) return;
    var a = annonsInfo(valdAnnons), c = cv() || {};
    var fil = ('Personligt brev ' + (a.foretag || a.jobbTitel || '')).trim().replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, '_').slice(0, 70) + '.pdf';
    var etikett = knapp.textContent; knapp.disabled = true; knapp.textContent = 'Skapar PDF…';
    if (msg) msg.textContent = '';
    fetch('/api/pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ html: brevHtml(falt.value, c, a), filename: fil }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status === 429 ? 'vanta' : 'fel'); return r.blob(); })
      .then(function (blob) {
        if (!blob || blob.size < 100) throw new Error('fel');
        var url = URL.createObjectURL(blob), l = document.createElement('a');
        l.href = url; l.download = fil; document.body.appendChild(l); l.click(); l.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
        if (msg) msg.textContent = 'PDF:en är nedladdad – i samma stil som ditt CV.';
        if (typeof window.tratt === 'function') window.tratt('plus_brev_pdf');
      })
      .catch(function (e) { if (msg) msg.textContent = e && e.message === 'vanta' ? 'Vänta en liten stund och försök igen.' : 'PDF:en kunde inte skapas. Kopiera brevet i stället.'; })
      .then(function () { knapp.disabled = false; knapp.textContent = etikett; });
  }

  function valjAnnons(lista) {
    visa('<h3>✍️ Vilken annons gäller brevet?</h3>' +
      '<div class="pb-lista">' + lista.map(function (h, i) {
        var a = annonsInfo(h);
        return '<button type="button" class="pb-val" data-pb-val="' + i + '"><b>' + esc(a.jobbTitel) + '</b>' + (a.foretag ? '<span>' + esc(a.foretag) + '</span>' : '') + (villInteHaBrev(h) ? '<span class="pb-ejbrev">Annonsen vill inte ha brev</span>' : '') + '</button>';
      }).join('') + '</div>' +
      '<button type="button" class="plus-nej" data-pb="stang">Avbryt</button>');
  }

  // Godkännande av AI-analys först (rutan visas om det saknas), sedan skrivs brevet
  function skriv() {
    var gk = typeof window.ensureAiConsent === 'function' ? window.ensureAiConsent('skriva ett brev') : Promise.resolve();
    gk.then(skrivNu, function (e) {
      visa('<h3>✍️ Personligt brev</h3><p class="pb-fel">' + esc((e && e.message) || 'Du behöver godkänna AI-analys först.') + '</p>' +
        '<div class="plus-knappar"><button type="button" class="plus-ja" data-pb="igen">Försök igen</button><button type="button" class="plus-nej" data-pb="stang">Stäng</button></div>');
    });
  }
  function skrivNu() {
    var a = annonsInfo(valdAnnons);
    visa('<h3>✍️ Personligt brev</h3><p class="pb-jobb">' + esc(a.jobbTitel) + (a.foretag ? ' · ' + esc(a.foretag) : '') + '</p>' +
      '<div class="pb-laddar" role="status"><span class="pb-snurr" aria-hidden="true"></span>Skriver ditt brev utifrån CV:t och annonsen…</div>');
    // Fotot behövs inte för brevet – skicka aldrig bilden till servern
    var c0 = cv() || {}, utanFoto = {};
    Object.keys(c0).forEach(function (k) { if (k !== 'photoData') utanFoto[k] = c0[k]; });
    var body = { action: 'brev', cv: utanFoto };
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
        '<div class="plus-knappar"><button type="button" class="plus-ja" data-pb="pdf">📄 Ladda ner som PDF – samma stil som ditt CV</button>' +
        '<button type="button" class="pb-sma" data-pb="kopiera">📋 Kopiera brevet</button>' +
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
    if (lista.length === 1) { valj(lista[0]); return; }
    valjAnnons(lista);
  };

  document.addEventListener('click', function (e) {
    if (!ov || !ov.contains(e.target)) return;
    var v = e.target.closest('[data-pb-val]');
    if (v) { valj(annonser()[Number(v.getAttribute('data-pb-val'))] || null); return; }
    var t = e.target.closest('[data-pb]'); if (!t) return;
    var a = t.getAttribute('data-pb');
    if (a === 'stang') return stang();
    if (a === 'igen' || a === 'anda') return skriv();
    if (a === 'pdf') return laddaNerPdf(t);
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
      '.pb-val span{font-size:13px;color:rgba(255,255,255,.7)}',
      '.pb-val .pb-ejbrev{color:#f0c040;font-weight:700}'
    ].join('\n');
    document.head.appendChild(s);
  }
})();
