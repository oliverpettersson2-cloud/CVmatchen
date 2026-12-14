/* ============================================================
   Påminnelser på startsidan — utifrån jobbdagboken
   ------------------------------------------------------------
   - Sökt för 7–30 dagar sedan och inte uppföljt: kort med en
     färdig uppföljningstext att kopiera.
   - Kallad på intervju: kort som leder till intervjuträningen.
   Allt läses och sparas i jobbdagboken (job_diary) via
   window.pamDagbok, som index.html och desktop-app.js ger. Inget
   nytt sparas på servern utöver dagbokens egna fält:
   foljdUppAt, pamTill (påminn senare), intervjuPamKlar.
   Laddas i båda produkterna (produkt.js).
   ============================================================ */
(function () {
  'use strict';
  var DAG = 86400000;
  var FOLJ_EFTER = 7 * DAG, FOLJ_SENAST = 30 * DAG;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function db() { return window.pamDagbok || null; }
  function nyckel(e) { return String(e.savedAt) + '|' + String(e.jobTitle || ''); }

  // Vad ska påminnas om just nu? Intervjuer först, sedan äldsta uppföljningen.
  function attGora(lista, nu) {
    var intervju = [], folj = [];
    (lista || []).forEach(function (e) {
      if (!e || (e.pamTill && e.pamTill > nu)) return;
      var st = e.status || 'sokt';
      if (st === 'intervju' && !e.intervjuPamKlar) intervju.push({ typ: 'intervju', e: e });
      else if (e.applied && st === 'sokt' && e.appliedAt && !e.foljdUppAt) {
        var alder = nu - Number(e.appliedAt);
        if (alder >= FOLJ_EFTER && alder <= FOLJ_SENAST) folj.push({ typ: 'folj', e: e });
      }
    });
    folj.sort(function (a, b) { return a.e.appliedAt - b.e.appliedAt; });
    return intervju.concat(folj);
  }

  function datumText(ts) {
    try { return new Date(Number(ts)).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
  }
  function mejltext(e, namn) {
    var jobb = e.jobTitle ? 'tjänsten som ' + e.jobTitle : 'tjänsten';
    return 'Hej!\n\n' +
      'Jag sökte ' + jobb + (e.company ? ' hos ' + e.company : '') + ' den ' + datumText(e.appliedAt) +
      ' och vill höra hur det går med rekryteringen. Jag är fortfarande mycket intresserad av jobbet.\n\n' +
      'När räknar ni med att höra av er?\n\n' +
      'Vänliga hälsningar\n' + (namn || '');
  }

  var aktiva = {}; // id → visad öppen mejltext (nyckel)

  function rita(id) {
    var el = document.getElementById(id);
    if (!el) return;
    var d = db();
    if (!d || !window.authAccessToken) { el.hidden = true; el.innerHTML = ''; return; }
    var lista = attGora(d.hamta(), Date.now());
    if (!lista.length) { el.hidden = true; el.innerHTML = ''; return; }
    var p = lista[0], e = p.e, k = esc(nyckel(e));
    var fler = lista.length > 1 ? '<span class="pam-fler">+' + (lista.length - 1) + ' till</span>' : '';
    var var_ = e.jobTitle ? esc(e.jobTitle) : 'jobbet';
    var hos = e.company ? ' hos ' + esc(e.company) : '';
    var html;
    if (p.typ === 'intervju') {
      html = '<div class="pam-kort pam-intervju">' +
        '<div class="pam-h"><span>🎤 Intervju på gång</span>' + fler + '</div>' +
        '<p class="pam-text">Du är kallad på intervju för <b>' + var_ + '</b>' + hos + '. Träna på frågorna innan – det gör dig lugnare.</p>' +
        '<button type="button" class="pam-ja" data-pam="trana" data-pam-k="' + k + '">Träna inför intervjun</button>' +
        '<button type="button" class="pam-nej" data-pam="senare" data-pam-k="' + k + '">Inte nu</button></div>';
    } else {
      var dagar = Math.floor((Date.now() - Number(e.appliedAt)) / DAG);
      var oppen = aktiva[id] === nyckel(e);
      html = '<div class="pam-kort">' +
        '<div class="pam-h"><span>📬 Dags att följa upp</span>' + fler + '</div>' +
        '<p class="pam-text">Du sökte <b>' + var_ + '</b>' + hos + ' för ' + dagar + ' dagar sedan. Ett kort mejl gör att du blir ihågkommen.</p>' +
        (oppen
          ? '<textarea class="pam-mejl" rows="9" readonly aria-label="Uppföljningsmejl">' + esc(mejltext(e, d.namn ? d.namn() : '')) + '</textarea>' +
            '<button type="button" class="pam-ja" data-pam="kopiera" data-pam-k="' + k + '">📋 Kopiera texten</button>' +
            '<div class="pam-msg" role="status"></div>'
          : '<button type="button" class="pam-ja" data-pam="visa" data-pam-k="' + k + '">Visa färdig mejltext</button>') +
        '<div class="pam-rad">' +
          '<button type="button" class="pam-sma" data-pam="klar" data-pam-k="' + k + '">✅ Jag har följt upp</button>' +
          '<button type="button" class="pam-sma" data-pam="intervju" data-pam-k="' + k + '">📞 Kallad på intervju</button>' +
        '</div>' +
        '<button type="button" class="pam-nej" data-pam="senare" data-pam-k="' + k + '">Påminn mig om 3 dagar</button></div>';
    }
    el.hidden = false;
    el.innerHTML = html;
  }

  function uppdatera(k, fn) {
    var d = db(); if (!d) return null;
    var lista = d.hamta(), hit = null;
    for (var i = 0; i < lista.length; i++) if (nyckel(lista[i]) === k) { hit = lista[i]; break; }
    if (!hit) return null;
    fn(hit);
    d.spara(lista);
    return hit;
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest && ev.target.closest('[data-pam]');
    if (!t) return;
    var kort = t.closest('[id]'); if (!kort) return;
    var id = kort.id, k = t.getAttribute('data-pam-k'), a = t.getAttribute('data-pam'), d = db();
    if (!d) return;
    ev.preventDefault();
    if (a === 'visa') { aktiva[id] = k; rita(id); var ta = document.querySelector('#' + id + ' .pam-mejl'); if (ta) ta.focus(); return; }
    if (a === 'kopiera') {
      var falt = document.querySelector('#' + id + ' .pam-mejl'), msg = document.querySelector('#' + id + ' .pam-msg');
      var klart = function () { if (msg) msg.textContent = 'Kopierat! Klistra in i ett mejl till arbetsgivaren.'; };
      var reserv = function () { if (falt) { falt.removeAttribute('readonly'); falt.select(); try { document.execCommand('copy'); klart(); } catch (e) { if (msg) msg.textContent = 'Markera texten och kopiera den.'; } falt.setAttribute('readonly', ''); } };
      if (navigator.clipboard && falt) navigator.clipboard.writeText(falt.value).then(klart, reserv); else reserv();
      return;
    }
    if (a === 'klar') uppdatera(k, function (e) { e.foljdUppAt = Date.now(); });
    else if (a === 'intervju') uppdatera(k, function (e) { e.status = 'intervju'; e.applied = true; });
    else if (a === 'senare') uppdatera(k, function (e) { e.pamTill = Date.now() + 3 * DAG; });
    else if (a === 'trana') {
      var e = uppdatera(k, function (x) { x.intervjuPamKlar = Date.now(); });
      if (e && d.traning) { rita(id); d.traning(e); return; }
    }
    delete aktiva[id];
    rita(id);
  });

  function stil() {
    if (document.getElementById('pamStil')) return;
    var s = document.createElement('style');
    s.id = 'pamStil';
    s.textContent = [
      '.pam-kort{background:rgba(96,165,250,.1);border:1.5px solid rgba(96,165,250,.55);border-radius:16px;padding:14px 16px;margin:0 0 18px;color:#fff;text-align:left}',
      '.pam-intervju{background:rgba(167,139,250,.12);border-color:rgba(167,139,250,.55)}',
      '.pam-h{display:flex;align-items:center;justify-content:space-between;gap:10px;font-weight:900;font-size:16px}',
      '.pam-fler{font-size:12px;font-weight:700;color:rgba(255,255,255,.7)}',
      '.pam-text{font-size:14px;line-height:1.5;color:rgba(255,255,255,.88);margin:8px 0 12px}',
      '.pam-mejl{width:100%;box-sizing:border-box;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:#fff;font:inherit;font-size:14px;line-height:1.45;padding:10px;margin:0 0 8px;resize:vertical}',
      '.pam-ja{width:100%;border:0;border-radius:12px;padding:12px;font:inherit;font-size:15px;font-weight:800;background:#60a5fa;color:#0b1a33;cursor:pointer}',
      '.pam-intervju .pam-ja{background:#a78bfa;color:#1b1340}',
      '.pam-rad{display:flex;gap:8px;margin-top:8px}',
      '.pam-sma{flex:1;border-radius:10px;padding:9px 6px;font:inherit;font-size:13px;font-weight:700;background:rgba(255,255,255,.06);color:#fff;border:1px solid rgba(255,255,255,.2);cursor:pointer}',
      '.pam-nej{width:100%;background:none;border:0;color:rgba(255,255,255,.65);font:inherit;font-size:13px;font-weight:600;padding:10px 0 0;cursor:pointer}',
      '.pam-msg{font-size:13px;color:#7fdcb7;min-height:0;margin-top:6px}'
    ].join('\n');
    document.head.appendChild(s);
  }

  window.pamKort = function (id) { stil(); rita(id); };
  window.pamAttGora = attGora;   // för tester
  window.pamMejltext = mejltext; // för tester
})();
