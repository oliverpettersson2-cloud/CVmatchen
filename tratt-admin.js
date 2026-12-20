/* ============================================================
   Siffror — tratten från besök till Plus, i personalvyn
   ------------------------------------------------------------
   Bara superadmin. Knappen "📈 Siffror" läggs i sidomenyn när
   inloggningen är klar. Siffrorna kommer från admin_tratt i
   api/supabase.js (anonyma räknare i tratt_handelser + nya konton,
   aktiva matchare och Plus-intresse).
   ============================================================ */
(function () {
  'use strict';
  var STEG = [
    ['Upptäckt', [
      ['sida_ort', 'Besök på ortssidor (Jobb i Skåne)'],
      ['sida_yrke', 'Besök på yrkessidor'],
      ['sida_lar', 'Läsningar i Lär dig'],
      ['sida_framtid', 'Besök i Framtidsfokus'],
      ['framtid_spela', 'Startade ett avsnitt i Framtidsfokus'],
      ['besok', 'Besök på startsidan (ej inloggad)'],
      ['landning_skroll', 'Skrollade ner på startsidan'],
      ['landning_lank', 'Klickade vidare till Jobb/Yrken/Karta'],
      ['landning_cta', 'Tryckte "Ladda upp" längst ner'],
      ['landning_video', 'Startade en video'],
      ['guide_visad', 'Guiden visades'],
      ['guide_klar', 'Gick igenom hela guiden'],
      ['guide_hoppad', 'Hoppade över guiden'],
      ['guide_video', 'Startade filmen i guiden']
    ]],
    ['Ladda upp CV', [
      ['cv_import_start', 'Började ladda upp'],
      ['cv_import_klar', 'Fick feedback'],
      ['cv_import_fel', 'Fel vid uppladdning'],
      ['cv_import_jobb_klick', 'Klickade på ett jobb i resultatet'],
      ['cv_import_till_inloggning', 'Gick vidare till inloggning']
    ]],
    ['Kom igång (nya användare)', [
      ['kom_igang_steg', 'Avklarade steg (CV, matcha, intervju)'],
      ['kom_igang_klick', 'Klick på ett steg'],
      ['kom_igang_klar', 'Klarade alla tre'],
      ['kom_igang_dold', 'Dolde kortet']
    ]],
    ['Konto', [
      ['inloggning', 'Inloggningar'],
      ['nya_konton', 'Nya konton'],
      ['cv_import_inlagd', 'Lade in uppladdat CV'],
      ['cv_import_angrad', 'Ångrade inläggningen'],
      ['app_oppnad', 'Öppnade appen (redan inloggad)']
    ]],
    ['Appen på hemskärmen', [
      ['installera_visad', 'Såg kortet "Ha CVmatchen som en app"'],
      ['installera_klick', 'Tryckte på Installera'],
      ['installera_klar', 'Installerade (Android)'],
      ['installera_nej', 'Valde "Inte nu"'],
      ['hemskarm_oppnad', 'Öppnade appen från hemskärmen']
    ]],
    ['Värde och betalning', [
      ['aktiva_matchare', 'Sparade matchningar'],
      ['plus_visad', 'Såg Plus'],
      ['plus_klick', 'Klickade på Plus'],
      ['plus_anmalan', 'Anmälde intresse för Plus'],
      ['plus_kop_start', 'Gick till betalningen'],
      ['plus_kop_avbrutet', 'Avbröt betalningen'],
      ['plus_match_slut', 'Gratis matchningar slut'],
      ['plus_brev_pdf', 'Laddade ner brev som PDF'],
      ['bevakning_skapad', 'Skapade bevakning'],
      ['bevakning_snabbsok', 'Sökte jobb via en bevakning'],
      ['plus_kopt', 'Köpte Plus (betalt) 💰']
    ]]
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ad() { try { return typeof admin !== 'undefined' && admin ? admin : null; } catch (e) { return null; } }
  function pct(a, b) { return b ? Math.round(100 * a / b) + ' %' : '–'; }

  function oppna() {
    var a = ad();
    if (!a) return;
    var ov = document.createElement('div');
    ov.id = 'trattOv';
    ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(5,8,20,.8);display:flex;align-items:flex-start;justify-content:center;padding:30px 16px;overflow:auto;font-family:inherit';
    ov.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="trattRubrik" style="background:#121a33;color:#eef1f8;border:1px solid rgba(255,255,255,.12);border-radius:18px;max-width:760px;width:100%;padding:22px 24px;font-size:14px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h2 id="trattRubrik" tabindex="-1" style="margin:0;font-size:20px">📈 Siffror – från besök till Plus</h2>' +
      '<button type="button" aria-label="Stäng" id="trattStang" style="background:none;border:none;color:#c9d1e6;font-size:26px;cursor:pointer">×</button></div>' +
      '<p style="color:#9aa6c4;margin:6px 0 14px">Anonyma räknare för CVmatchen. Idag räknas från midnatt.</p>' +
      '<div id="trattInnehall" role="status">Hämtar…</div></div>';
    document.body.appendChild(ov);
    var stang = function () { ov.remove(); document.removeEventListener('keydown', tangent); };
    var tangent = function (e) { if (e.key === 'Escape') stang(); };
    document.addEventListener('keydown', tangent);
    ov.addEventListener('click', function (e) { if (e.target === ov) stang(); });
    ov.querySelector('#trattStang').onclick = stang;
    ov.querySelector('#trattRubrik').focus();

    fetch('/api/supabase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.accessToken },
      body: JSON.stringify({ action: 'admin_tratt', accessToken: a.accessToken })
    }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'fel'); return d; }); })
      .then(function (d) { rita(ov.querySelector('#trattInnehall'), d); })
      .catch(function (e) { ov.querySelector('#trattInnehall').textContent = 'Kunde inte hämta siffrorna: ' + e.message; });
  }

  function rita(el, d) {
    var m = {};
    (d.steg || []).forEach(function (r) { m[r.steg] = r; });
    var v = function (k, f) { return Number((m[k] || {})[f] || 0); };
    var th = 'text-align:right;padding:6px 8px;color:#9aa6c4;font-weight:600';
    var td = 'text-align:right;padding:6px 8px;font-variant-numeric:tabular-nums';
    var html = '';
    STEG.forEach(function (grupp) {
      html += '<h3 style="margin:16px 0 4px;font-size:15px;color:#f0c040">' + esc(grupp[0]) + '</h3>' +
        '<table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:6px 8px;color:#9aa6c4;font-weight:600">Steg</th><th style="' + th + '">Idag</th><th style="' + th + '">7 dagar</th><th style="' + th + '">30 dagar</th></tr></thead><tbody>' +
        grupp[1].map(function (s) {
          return '<tr style="border-top:1px solid rgba(255,255,255,.08)"><td style="padding:6px 8px">' + esc(s[1]) + '</td><td style="' + td + '">' + v(s[0], 'idag') + '</td><td style="' + td + '">' + v(s[0], 'dagar7') + '</td><td style="' + td + ';font-weight:700">' + v(s[0], 'dagar30') + '</td></tr>';
        }).join('') + '</tbody></table>';
    });
    // Nyckeltal, 30 dagar
    var start = v('cv_import_start', 'dagar30'), klar = v('cv_import_klar', 'dagar30'), vidare = v('cv_import_till_inloggning', 'dagar30');
    var inlagd = v('cv_import_inlagd', 'dagar30'), besok = v('besok', 'dagar30'), inlogg = v('inloggning', 'dagar30');
    html += '<h3 style="margin:18px 0 6px;font-size:15px;color:#f0c040">Andelar, 30 dagar</h3><ul style="margin:0;padding-left:18px;line-height:1.8">' +
      '<li>Av besök på startsidan laddade <b>' + pct(start, besok) + '</b> upp ett CV</li>' +
      '<li>Av uppladdningar fick <b>' + pct(klar, start) + '</b> feedback</li>' +
      '<li>Av dem som fick feedback gick <b>' + pct(vidare, klar) + '</b> vidare till inloggning</li>' +
      '<li>Av besök på startsidan loggade <b>' + pct(inlogg, besok) + '</b> in</li>' +
      '<li>Uppladdade CV som lades in: <b>' + inlagd + '</b></li></ul>';
    var topp = d.toppsidor || [];
    if (topp.length) {
      html += '<h3 style="margin:18px 0 6px;font-size:15px;color:#f0c040">Mest besökta sidor, 30 dagar</h3><ol style="margin:0;padding-left:20px;line-height:1.8">' +
        topp.map(function (t) {
          var url = (t.handelse === 'sida_yrke' ? '/yrken/' : t.handelse === 'sida_ort' ? (t.kalla === 'skane' ? '/jobb' : '/jobb/') : t.handelse === 'sida_framtid' ? (t.kalla === 'alla' ? '/framtid' : '/framtid/') : '/lar/') + (t.kalla === 'skane' || t.kalla === 'alla' ? '' : t.kalla);
          return '<li><a href="' + esc(url) + '" target="_blank" rel="noopener" style="color:#7fdcb7">' + esc(url) + '</a> – ' + esc(t.antal) + '</li>';
        }).join('') + '</ol>';
    }
    html += ritaTest(d.testsvar || []);
    el.innerHTML = html;
  }

  // Svar från testare på /test (anonyma). Snitt överst, sedan varje svar.
  function ritaTest(svar) {
    var rub = '<h3 style="margin:22px 0 6px;font-size:15px;color:#f0c040">Svar från testare (' + svar.length + ')</h3>';
    if (!svar.length) return rub + '<p style="margin:0;color:#9aa6c4">Inga svar än. Testarna svarar på <a href="/test" target="_blank" rel="noopener" style="color:#7fdcb7">cvmatchen.com/test</a>.</p>';
    var BETYG = [['igang', 'Komma igång'], ['tips', 'Tipsen på CV:t'], ['match', 'Matchningen'], ['brev', 'Brevet']];
    var TEXT = [['fastnade', 'Krångligt'], ['bast', 'Bäst'], ['saknar', 'Saknar'], ['varfor', 'Om priset']];
    var ENHET = { iphone: 'iPhone', android: 'Android', dator: 'Dator' };
    var html = rub + '<ul style="margin:0 0 10px;padding-left:18px;line-height:1.8">';
    BETYG.forEach(function (b) {
      var tal = svar.map(function (r) { return Number((r.svar || {})[b[0]]); }).filter(function (n) { return n >= 1 && n <= 5; });
      if (tal.length) html += '<li>' + esc(b[1]) + ': <b>' + (tal.reduce(function (a, n) { return a + n; }, 0) / tal.length).toFixed(1).replace('.', ',') + ' av 5</b> (' + tal.length + ' svar)</li>';
    });
    [['plus', 'Skulle betala 49 kr'], ['tipsa', 'Skulle tipsa en vän']].forEach(function (f) {
      var n = { ja: 0, kanske: 0, nej: 0 }, tot = 0;
      svar.forEach(function (r) { var x = (r.svar || {})[f[0]]; if (x in n) { n[x]++; tot++; } });
      if (tot) html += '<li>' + esc(f[1]) + ': <b>' + n.ja + ' ja</b>, ' + n.kanske + ' kanske, ' + n.nej + ' nej</li>';
    });
    html += '</ul>';
    svar.forEach(function (r) {
      var x = r.svar || {}, dag = String(r.skapad_at || '').slice(0, 10);
      var betyg = BETYG.filter(function (b) { return x[b[0]]; }).map(function (b) { return esc(b[1]) + ' ' + esc(x[b[0]]); }).join(' · ');
      html += '<div style="border-top:1px solid rgba(255,255,255,.08);padding:10px 0"><div style="color:#9aa6c4;font-size:13px">' + esc(dag) + (r.enhet ? ' · ' + esc(ENHET[r.enhet] || r.enhet) : '') + (betyg ? ' · ' + betyg : '') + '</div>' +
        TEXT.filter(function (t) { return x[t[0]]; }).map(function (t) { return '<div style="margin-top:4px"><b>' + esc(t[1]) + ':</b> ' + esc(x[t[0]]) + '</div>'; }).join('') + '</div>';
    });
    return html;
  }

  function laggTillKnapp() {
    var a = ad();
    if (!a || a.role !== 'superadmin' || document.getElementById('sbTrattBtn')) return !!a;
    var ref = document.getElementById('sbAdminsBtn');
    if (!ref) return false;
    var b = document.createElement('button');
    b.id = 'sbTrattBtn';
    b.type = 'button';
    b.textContent = '📈 Siffror';
    b.style.cssText = 'margin:4px 10px 0;padding:7px 10px;background:transparent;border:none;color:rgba(255,255,255,.72);font-size:11px;font-weight:600;cursor:pointer;text-align:left;font-family:inherit;border-radius:6px';
    b.onclick = oppna;
    ref.parentNode.insertBefore(b, ref.nextSibling);
    return true;
  }
  window.trattOppna = oppna;
  var forsok = 0;
  var t = setInterval(function () { if (laggTillKnapp() || ++forsok > 600) clearInterval(t); }, 1000);
})();
