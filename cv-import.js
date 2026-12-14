/* ============================================================
   Ladda upp ditt CV — läs in ett befintligt CV med AI
   ------------------------------------------------------------
   Det första en besökare kan göra, utan konto: ladda upp PDF, Word,
   foto eller klistra in text → får direkt ett betyg, det som är bra,
   tre tips och en checklista över vad som kom med. Sedan:
   - Inte inloggad: CV:t väntar i webbläsaren (2 h) medan man loggar
     in, och läggs in efteråt.
   - Inloggad: "Lägg in i mitt CV" ersätter CV:t som är öppet, med
     Ångra direkt efteråt.
   Servern: api/cv-import.js (filen sparas inte där).
   Appen ger: window.cvImportApply(delar) → förra CV:t,
   window.cvImportHarInnehall(), window.cvImportInloggad(),
   window.cvImportGaTillCV().
   Laddas i båda produkterna (produkt.js). Öppnas även med ?ladda-upp=1.
   ============================================================ */
(function () {
  'use strict';

  var VANTAR = 'cvm_import_vantar';
  var VANTAR_MS = 2 * 3600 * 1000;
  var MAX_PDF_BYTES = 3 * 1024 * 1024;
  var MAX_BILDER = 3;
  var MAMMOTH = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js';

  var KORKORT = [
    'B - Personbil (max 3500kg)', 'B96 - Personbil med lätt släp', 'BE - Personbil med släp (obegränsad)',
    'C1 - Lätt lastbil (3500-7500kg)', 'C - Lastbil (över 3500kg)', 'C1E - Lätt lastbil med släp', 'CE - Lastbil med tung släp',
    'D1 - Liten buss (8-16 passagerare)', 'D - Buss (obegränsad)', 'D1E - Liten buss med släp', 'DE - Buss med släp',
    'Truckkort A - Låglyftande (plocktruck, ledstaplare)', 'Truckkort B - Höglyftande (motviktstruck, åkstaplare)',
    'Truckkort C - Större specialtruckar', 'Truckkort D - Specialiserade truckar'
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Anonym räknare för tratten (window.tratt i produkt.js)
  function logga(typ, data) {
    try { if (typeof window.tratt === 'function') window.tratt(typ, data && data.kalla); } catch (e) {}
  }

  // ── Lediga jobb som passar CV:t (JobTech, direkt från webbläsaren) ──
  var JOBSOK = 'https://jobsearch.api.jobtechdev.se/search';
  function sokJobb(q) {
    return fetch(JOBSOK + '?q=' + encodeURIComponent(q) + '&limit=3', { headers: { accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('jobtech'); return r.json(); })
      .then(function (d) {
        return {
          antal: d && d.total ? Number(d.total.value) || 0 : 0,
          annonser: (d.hits || []).map(function (h) {
            return {
              rubrik: String(h.headline || ''),
              var_: [h.employer && h.employer.name, h.workplace_address && h.workplace_address.municipality].filter(Boolean).join(' · '),
              url: /^https:\/\/arbetsformedlingen\.se\//.test(h.webpage_url || '') ? h.webpage_url : 'https://arbetsformedlingen.se/platsbanken/annonser/' + encodeURIComponent(h.id)
            };
          })
        };
      });
  }
  // Sök på yrkestiteln, först nära orten från senaste jobbet, annars i hela Sverige
  function jobbForCV(cv) {
    var titel = cv.titel || ((cv.jobb || [])[0] || {}).titel || '';
    var ort = ((cv.jobb || [])[0] || {}).ort || '';
    if (!titel) return Promise.resolve(null);
    var hela = function () { return sokJobb(titel).then(function (r) { r.titel = titel; r.ort = ''; return r; }); };
    if (!ort) return hela();
    return sokJobb(titel + ' ' + ort).then(function (r) {
      if (r.antal < 3) return hela();
      r.titel = titel; r.ort = ort; return r;
    }).catch(hela);
  }
  function fyllJobb(cv) {
    var el = ov && ov.querySelector('#cvi-jobb');
    if (!el) return;
    jobbForCV(cv).then(function (r) {
      el = ov && ov.querySelector('#cvi-jobb');
      if (!el) return;
      if (!r || !r.antal) { el.remove(); return; }
      var antal = String(r.antal).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
      el.innerHTML = '<h3>Lediga jobb för dig just nu</h3>' +
        '<p class="cvi-jobbtal"><b>' + antal + '</b> lediga jobb som ' + esc(r.titel.toLowerCase()) + (r.ort ? ' i ' + esc(r.ort) : ' i Sverige') + '</p>' +
        '<ul class="cvi-jobblista">' + r.annonser.map(function (a) {
          return '<li><a href="' + esc(a.url) + '" target="_blank" rel="noopener"><strong>' + esc(a.rubrik) + '</strong><span>' + esc(a.var_) + '</span></a></li>';
        }).join('') + '</ul>' +
        '<p class="cvi-liten">' + (inloggad() ? 'Matcha ditt CV mot jobben så ser du hur väl du passar.' : 'Spara ditt CV så matchar vi det mot jobben och visar hur väl du passar.') + '</p>';
      Array.prototype.forEach.call(el.querySelectorAll('a'), function (a) { a.addEventListener('click', function () { logga('cv_import_jobb_klick'); }); });
    }).catch(function () { var e = ov && ov.querySelector('#cvi-jobb'); if (e) e.remove(); });
  }

  // ── Från AI:ns fält till appens cvData ──────────────────────
  function korkortTill(k) {
    var s = String(k || '').trim();
    var m = s.match(/^(truckkort\s*[a-d]|b96|be|c1e|c1|ce|c|d1e|d1|de|d|b)\b/i);
    if (m) {
      var kod = m[1].replace(/\s+/g, ' ').toLowerCase();
      for (var i = 0; i < KORKORT.length; i++) if (KORKORT[i].split(' - ')[0].toLowerCase() === kod) return KORKORT[i];
    }
    return s;
  }
  function tillCvData(cv) {
    return {
      name: cv.namn || '', title: cv.titel || '', email: cv.epost || '', phone: cv.telefon || '',
      summary: cv.sammanfattning || '',
      jobs: (cv.jobb || []).map(function (j) {
        var p = j.punkter || [];
        return {
          title: j.titel || '', company: j.foretag || '', location: j.ort || '',
          startMonth: j.startManad || '', startYear: j.startAr || '',
          endMonth: j.pagaende ? '' : (j.slutManad || ''), endYear: j.pagaende ? 'Pågående' : (j.slutAr || ''),
          desc1: p[0] || '', desc2: p[1] || '', desc3: p[2] || ''
        };
      }),
      education: (cv.utbildning || []).map(function (u) {
        return {
          degree: u.examen || '', schoolName: u.skola || '', school: u.skolform || '',
          startMonth: '', startYear: u.startAr || '', endMonth: '', endYear: u.pagaende ? 'Pågående' : (u.slutAr || '')
        };
      }),
      languages: (cv.sprak || []).map(function (s) { return { name: s.namn, level: s.niva || '' }; }),
      licenses: (cv.korkort || []).map(korkortTill).filter(function (v, i, a) { return v && a.indexOf(v) === i; }),
      skills: (cv.kompetenser || []).slice(0, 20),
      certifications: (cv.certifikat || []).map(function (c) { return { name: c.namn, issuer: c.utfardare || '', date: c.datum || '' }; })
    };
  }

  // ── Betyg och checklista (samma regler för alla, inte AI) ──
  function bedom(cv) {
    var jobb = cv.jobb || [], p = 0, rader = [];
    var kontakt = !!(cv.namn && (cv.epost || cv.telefon));
    if (kontakt) p += 10; else rader.push({ typ: 'varn', text: 'Namn, e-post eller telefon saknas. Arbetsgivaren måste kunna nå dig.' });
    if (cv.titel) p += 10; else rader.push({ typ: 'varn', text: 'Ingen yrkestitel. Skriv vilket jobb du söker, t.ex. "Lagerarbetare".' });
    var sl = (cv.sammanfattning || '').length;
    if (sl >= 150) p += 15;
    else if (sl > 0) { p += 7; rader.push({ typ: 'varn', text: 'Profiltexten är kort. Skriv 3–4 meningar om vem du är och vad du är bra på.' }); }
    else rader.push({ typ: 'varn', text: 'Profiltext saknas. Den läses först – AI:n kan hjälpa dig skriva en.' });
    if (jobb.length) {
      p += 15;
      var medText = jobb.filter(function (j) { return (j.punkter || []).length; }).length;
      var medAr = jobb.filter(function (j) { return j.startAr; }).length;
      p += Math.round(15 * medText / jobb.length) + Math.round(10 * medAr / jobb.length);
      jobb.forEach(function (j) {
        var namn = [j.titel, j.foretag].filter(Boolean).join(' på ');
        if (!(j.punkter || []).length) rader.push({ typ: 'varn', text: 'Jobbet ' + namn + ' saknar beskrivning. Skriv vad du gjorde där.' });
        if (!j.startAr) rader.push({ typ: 'varn', text: 'Jobbet ' + namn + (j.slutAr ? ' saknar startår.' : ' saknar årtal.') });
        if (j.flerPunkter) rader.push({ typ: 'info', text: 'Vi tog med de tre viktigaste raderna från ' + namn + '. Kolla att inget viktigt föll bort.' });
      });
    } else rader.push({ typ: 'varn', text: 'Inga jobb hittades. Har du jobbat, praktiserat eller varit volontär? Lägg till det.' });
    if ((cv.utbildning || []).length) p += 10; else rader.push({ typ: 'varn', text: 'Ingen utbildning hittades. Lägg till din högsta utbildning.' });
    var komp = (cv.kompetenser || []).length;
    if (komp >= 5) p += 10;
    else { if (komp) p += 5; rader.push({ typ: 'varn', text: komp ? 'Bara ' + komp + ' kompetenser. Lägg till fler, gärna ord från annonserna.' : 'Inga kompetenser hittades. Lägg till 5–10 saker du kan.' }); }
    var sprak = cv.sprak || [];
    if (sprak.length) {
      var utanNiva = sprak.filter(function (s) { return !s.niva; }).map(function (s) { return s.namn; });
      p += utanNiva.length ? 3 : 5;
      if (utanNiva.length) rader.push({ typ: 'varn', text: 'Ange nivå för ' + utanNiva.join(', ') + '.' });
    } else rader.push({ typ: 'varn', text: 'Inga språk hittades. Skriv vilka språk du kan och hur bra.' });
    if (!(cv.korkort || []).length) rader.push({ typ: 'info', text: 'Inget körkort hittades. Har du körkort eller truckkort? Lägg till det – många jobb kräver det.' });
    (cv.oklart || []).forEach(function (t) { rader.push({ typ: 'info', text: t }); });
    rader.push({ typ: 'info', text: 'Kolla att namn, företag och årtal stämmer. AI:n kan läsa fel.' });
    return { poang: Math.max(0, Math.min(100, p)), rader: rader };
  }

  function hittat(cv) {
    var d = [];
    function n(antal, en, flera) { if (antal) d.push(antal + ' ' + (antal === 1 ? en : flera)); }
    n((cv.jobb || []).length, 'jobb', 'jobb');
    n((cv.utbildning || []).length, 'utbildning', 'utbildningar');
    n((cv.sprak || []).length, 'språk', 'språk');
    n((cv.kompetenser || []).length, 'kompetens', 'kompetenser');
    n((cv.korkort || []).length, 'körkort', 'körkort');
    n((cv.certifikat || []).length, 'certifikat', 'certifikat');
    return d;
  }

  // ── Filer → det servern tar emot ─────────────────────────────
  function lasSom(fil, satt) {
    return new Promise(function (ok, nej) {
      var r = new FileReader();
      r.onload = function () { ok(r.result); };
      r.onerror = function () { nej(new Error('Kunde inte läsa filen')); };
      r[satt](fil);
    });
  }
  function base64(dataUrl) { return String(dataUrl).split(',')[1] || ''; }
  function laddaSkript(src) {
    return new Promise(function (ok, nej) {
      var s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = function () { nej(new Error('Kunde inte ladda läsaren för Word')); };
      document.head.appendChild(s);
    });
  }
  function krympBild(fil) {
    return lasSom(fil, 'readAsDataURL').then(function (url) {
      return new Promise(function (ok, nej) {
        var img = new Image();
        img.onload = function () {
          var max = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
          var c = document.createElement('canvas');
          c.width = Math.round(w * k); c.height = Math.round(h * k);
          var g = c.getContext('2d');
          g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
          g.drawImage(img, 0, 0, c.width, c.height);
          ok({ mediaTyp: 'image/jpeg', data: base64(c.toDataURL('image/jpeg', 0.82)) });
        };
        img.onerror = function () { nej(new Error('Bilden gick inte att öppna. Prova JPG eller PNG.')); };
        img.src = url;
      });
    });
  }
  function filerTillBody(filer) {
    filer = Array.prototype.slice.call(filer || []);
    if (!filer.length) return Promise.reject(new Error('Ingen fil vald.'));
    var f = filer[0], namn = (f.name || '').toLowerCase();
    if (f.type === 'application/pdf' || /\.pdf$/.test(namn)) {
      if (f.size > MAX_PDF_BYTES) return Promise.reject(new Error('PDF-filen är större än 3 MB. Prova att spara den igen, eller ta foton av sidorna.'));
      return lasSom(f, 'readAsDataURL').then(function (u) { return { typ: 'pdf', data: base64(u) }; });
    }
    if (/\.docx$/.test(namn) || f.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      return (window.mammoth ? Promise.resolve() : laddaSkript(MAMMOTH))
        .then(function () { return lasSom(f, 'readAsArrayBuffer'); })
        .then(function (buf) { return window.mammoth.extractRawText({ arrayBuffer: buf }); })
        .then(function (r) { return { typ: 'text', text: r.value || '' }; });
    }
    if (/\.doc$/.test(namn)) return Promise.reject(new Error('Gamla Word-filer (.doc) går inte att läsa. Spara som PDF eller .docx och försök igen.'));
    var bilder = filer.filter(function (x) { return /^image\//.test(x.type) || /\.(jpe?g|png|webp|heic)$/.test((x.name || '').toLowerCase()); });
    if (bilder.length) {
      if (bilder.length > MAX_BILDER) return Promise.reject(new Error('Välj högst ' + MAX_BILDER + ' bilder.'));
      return Promise.all(bilder.map(krympBild)).then(function (b) { return { typ: 'bilder', bilder: b }; });
    }
    return Promise.reject(new Error('Den filtypen går inte att läsa. Välj PDF, Word (.docx) eller en bild.'));
  }

  function skicka(body) {
    return fetch('/api/cv-import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok || !d.cv) throw new Error(d.error || 'Något gick fel. Försök igen.');
          return d.cv;
        });
      });
  }

  // ── Väntande CV (inloggning mitt i flödet) ────────────────────
  function hamtaVantande() {
    try {
      var v = JSON.parse(localStorage.getItem(VANTAR) || 'null');
      if (v && v.cv && Date.now() - v.tid < VANTAR_MS) return v.cv;
      localStorage.removeItem(VANTAR);
    } catch (e) {}
    return null;
  }
  function sparaVantande(cv) { try { localStorage.setItem(VANTAR, JSON.stringify({ cv: cv, tid: Date.now() })); } catch (e) {} }
  function rensaVantande() { try { localStorage.removeItem(VANTAR); } catch (e) {} }

  function inloggad() { try { return typeof window.cvImportInloggad === 'function' && !!window.cvImportInloggad(); } catch (e) { return false; } }
  function harInnehall() { try { return typeof window.cvImportHarInnehall === 'function' && !!window.cvImportHarInnehall(); } catch (e) { return false; } }

  // ── Utseende ─────────────────────────────────────────────────
  var STIL = '' +
    '#cvi-ov{position:fixed;inset:0;z-index:1000001;background:rgba(4,8,20,.78);display:flex;align-items:flex-end;justify-content:center;font-family:inherit}' +
    '#cvi-ov .cvi-m{background:#101a33;color:#eef1f8;width:100%;max-width:560px;max-height:94vh;overflow:auto;border-radius:22px 22px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));border:1px solid rgba(255,255,255,.12);box-shadow:0 -10px 50px rgba(0,0,0,.5);font-size:16px;line-height:1.5}' +
    '@media(min-width:700px){#cvi-ov{align-items:center}#cvi-ov .cvi-m{border-radius:22px}}' +
    '.cvi-topp{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}' +
    '.cvi-m h2{margin:0 0 6px;font-size:22px;line-height:1.25;color:#fff}' +
    '.cvi-stang{background:none;border:none;color:#c9d1e6;font-size:28px;line-height:1;cursor:pointer;padding:0 4px}' +
    '.cvi-ingress{color:#c9d1e6;margin:0 0 16px}' +
    '.cvi-val{display:grid;gap:10px;margin-bottom:14px}' +
    '.cvi-knapp{display:flex;align-items:center;gap:12px;width:100%;text-align:left;font:inherit;font-size:16px;font-weight:700;color:#fff;background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.16);border-radius:14px;padding:14px 16px;cursor:pointer}' +
    '.cvi-knapp span{font-size:24px}.cvi-knapp small{display:block;font-weight:500;color:#9aa6c4;font-size:13px}' +
    '.cvi-knapp:hover,.cvi-knapp:focus-visible{border-color:#3eb489}' +
    '.cvi-pri{display:block;width:100%;font:inherit;font-size:17px;font-weight:900;color:#06261a;background:#3eb489;border:none;border-radius:14px;padding:15px;cursor:pointer;margin-top:12px}' +
    '.cvi-sek{display:block;width:100%;font:inherit;font-size:15px;font-weight:700;color:#c9d1e6;background:none;border:1.5px solid rgba(255,255,255,.2);border-radius:14px;padding:12px;cursor:pointer;margin-top:10px}' +
    '.cvi-liten{font-size:13px;color:#9aa6c4;margin:10px 0 0}' +
    '.cvi-fel{background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.5);color:#fecaca;border-radius:12px;padding:10px 12px;margin:0 0 12px;font-size:15px}' +
    '.cvi-m textarea{width:100%;min-height:180px;font:inherit;font-size:15px;color:#fff;background:#0c1429;border:1.5px solid rgba(255,255,255,.25);border-radius:12px;padding:12px;box-sizing:border-box}' +
    '.cvi-snurra{width:46px;height:46px;border:4px solid rgba(255,255,255,.15);border-top-color:#3eb489;border-radius:50%;margin:24px auto 14px;animation:cvi-s 1s linear infinite}@keyframes cvi-s{to{transform:rotate(360deg)}}' +
    '.cvi-betyg{display:flex;align-items:center;gap:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:14px 16px;margin:6px 0 14px}' +
    '.cvi-ring{flex:none;width:84px;height:84px;border-radius:50%;display:grid;place-items:center}' +
    '.cvi-ring b{display:grid;place-items:center;width:66px;height:66px;border-radius:50%;background:#101a33;font-size:26px;color:#fff}' +
    '.cvi-betyg p{margin:0;color:#c9d1e6;font-size:15px}.cvi-betyg strong{color:#fff}' +
    '.cvi-m h3{font-size:17px;margin:18px 0 8px;color:#fff}' +
    '.cvi-lista{list-style:none;padding:0;margin:0;display:grid;gap:8px}' +
    '.cvi-lista li{display:flex;gap:10px;align-items:flex-start;font-size:15px;background:rgba(255,255,255,.04);border-radius:10px;padding:9px 11px}' +
    '.cvi-lista li i{font-style:normal;flex:none}' +
    '.cvi-bild{background:rgba(240,192,64,.08);border:1px solid rgba(240,192,64,.35);border-radius:14px;padding:12px 14px;margin-top:16px;font-size:15px}' +
    '.cvi-bild p{margin:6px 0 0}' +
    '.cvi-kort{display:flex;gap:14px;align-items:center;background:linear-gradient(135deg,rgba(62,180,137,.18),rgba(62,180,137,.06));border:1.5px solid rgba(62,180,137,.5);border-radius:16px;padding:16px;cursor:pointer;margin-bottom:12px;color:#fff;text-align:left;font:inherit;width:100%}' +
    '.cvi-kort span{font-size:30px}.cvi-kort strong{display:block;font-size:16px}.cvi-kort small{display:block;color:#c9d1e6;font-size:14px;font-weight:500}' +
    '.cvi-jobbtal{margin:0 0 10px;font-size:16px;color:#c9d1e6}.cvi-jobbtal b{font-size:26px;color:#f0c040}' +
    '.cvi-jobblista{list-style:none;padding:0;margin:0;display:grid;gap:8px}' +
    '.cvi-jobblista a{display:block;text-decoration:none;color:inherit;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:10px 12px}' +
    '.cvi-jobblista a:hover,.cvi-jobblista a:focus-visible{border-color:#3eb489}' +
    '.cvi-jobblista strong{display:block;color:#fff;font-size:15px;line-height:1.35}.cvi-jobblista span{font-size:13px;color:#9aa6c4}' +
    '.cvi-krok{display:block;width:100%;margin:0 0 18px;padding:15px 16px;border-radius:14px;border:1.5px solid #3eb489;background:rgba(62,180,137,.14);color:#fff;font:inherit;font-size:16px;font-weight:800;text-align:left;cursor:pointer}' +
    '.cvi-krok small{display:block;font-weight:500;font-size:13px;color:#c9d1e6;margin-top:2px}' +
    // Pulserande glöd så att kroken syns direkt (stängs av för den som valt mindre rörelse)
    '.cvi-krok{animation:cvi-puls 1.6s ease-in-out infinite;border-width:2px;background-color:rgba(62,180,137,.22)}' +
    '@keyframes cvi-puls{0%,100%{box-shadow:0 0 0 0 rgba(79,216,164,.7),0 0 8px rgba(79,216,164,.25);border-color:#3eb489;transform:scale(1)}50%{box-shadow:0 0 0 5px rgba(79,216,164,.25),0 0 34px rgba(79,216,164,.85);border-color:#a8ffdc;background-color:rgba(62,180,137,.32);transform:scale(1.02)}}' +
    '@media (prefers-reduced-motion:reduce){.cvi-krok{animation:none;box-shadow:0 0 18px rgba(79,216,164,.45)}}';

  function stil() {
    if (document.getElementById('cvi-stil')) return;
    var s = document.createElement('style');
    s.id = 'cvi-stil'; s.textContent = STIL;
    document.head.appendChild(s);
  }

  var ov = null, fokusFore = null, senaste = null, forra = null;

  function stang() {
    if (!ov) return;
    ov.remove(); ov = null;
    document.removeEventListener('keydown', tangent);
    if (fokusFore && fokusFore.focus) try { fokusFore.focus(); } catch (e) {}
  }
  function tangent(e) { if (e.key === 'Escape') stang(); }

  function visa(html) {
    stil();
    if (ov && !ov.isConnected) { ov = null; document.removeEventListener('keydown', tangent); }
    if (!ov) {
      fokusFore = document.activeElement;
      ov = document.createElement('div');
      ov.id = 'cvi-ov';
      ov.addEventListener('click', function (e) { if (e.target === ov) stang(); });
      document.body.appendChild(ov);
      document.addEventListener('keydown', tangent);
    }
    ov.innerHTML = '<div class="cvi-m" role="dialog" aria-modal="true" aria-labelledby="cvi-rubrik">' + html + '</div>';
    var r = ov.querySelector('#cvi-rubrik');
    if (r) { r.setAttribute('tabindex', '-1'); r.focus(); }
    var x = ov.querySelector('.cvi-stang');
    if (x) x.onclick = stang;
  }
  function topp(rubrik) {
    return '<div class="cvi-topp"><h2 id="cvi-rubrik">' + esc(rubrik) + '</h2><button class="cvi-stang" type="button" aria-label="Stäng">×</button></div>';
  }

  // Steg 1: välj hur
  function visaVal(fel) {
    visa(topp('Ladda upp ditt CV') +
      '<p class="cvi-ingress">Vi läser ditt CV och ger dig feedback direkt. Gratis, och du behöver inget konto för att testa.</p>' +
      (fel ? '<div class="cvi-fel" role="alert">' + esc(fel) + '</div>' : '') +
      '<div class="cvi-val">' +
      '<button class="cvi-knapp" type="button" data-v="fil"><span>📄</span><div>Välj fil<small>PDF eller Word (.docx)</small></div></button>' +
      '<button class="cvi-knapp" type="button" data-v="foto"><span>📷</span><div>Fota ditt CV<small>Har du det på papper? Upp till 3 sidor</small></div></button>' +
      '<button class="cvi-knapp" type="button" data-v="text"><span>📋</span><div>Klistra in text<small>Kopiera texten från ditt CV</small></div></button>' +
      '</div>' +
      '<input type="file" id="cvi-fil" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*" hidden>' +
      '<input type="file" id="cvi-foto" accept="image/*" capture="environment" multiple hidden>' +
      '<p class="cvi-liten">Ditt CV läses av AI. Filen sparas inte hos oss, och personnummer tas bort.</p>');
    var fil = ov.querySelector('#cvi-fil'), foto = ov.querySelector('#cvi-foto');
    ov.querySelector('[data-v="fil"]').onclick = function () { fil.click(); };
    ov.querySelector('[data-v="foto"]').onclick = function () { foto.click(); };
    ov.querySelector('[data-v="text"]').onclick = visaText;
    fil.onchange = function () { las(function () { return filerTillBody(fil.files); }, 'fil'); };
    foto.onchange = function () { las(function () { return filerTillBody(foto.files); }, 'foto'); };
  }

  function visaText() {
    visa(topp('Klistra in ditt CV') +
      '<p class="cvi-ingress">Öppna ditt CV, markera all text, kopiera och klistra in här.</p>' +
      '<label for="cvi-text" class="cvi-liten" style="display:block;margin:0 0 6px">Text från ditt CV</label>' +
      '<textarea id="cvi-text"></textarea>' +
      '<button class="cvi-pri" type="button" id="cvi-las">Läs mitt CV</button>' +
      '<button class="cvi-sek" type="button" id="cvi-tillbaka">Tillbaka</button>');
    ov.querySelector('#cvi-tillbaka').onclick = function () { visaVal(); };
    ov.querySelector('#cvi-las').onclick = function () {
      var t = ov.querySelector('#cvi-text').value;
      las(function () { return Promise.resolve({ typ: 'text', text: t }); }, 'text');
    };
  }

  function las(hamtaBody, kalla) {
    visa(topp('Vi läser ditt CV') +
      '<div class="cvi-snurra" aria-hidden="true"></div>' +
      '<p class="cvi-ingress" style="text-align:center" role="status">Det tar ungefär 20 sekunder. Stäng inte sidan.</p>');
    logga('cv_import_start', { kalla: kalla });
    hamtaBody()
      .then(skicka)
      .then(function (cv) {
        senaste = cv;
        logga('cv_import_klar', { kalla: kalla });
        visaResultat(cv);
      })
      .catch(function (e) {
        logga('cv_import_fel', { kalla: kalla });
        if (ov) visaVal(e && e.message ? e.message : 'Något gick fel. Försök igen.');
      });
  }

  function bildRuta(cv) {
    if (cv.harBild) {
      return '<div class="cvi-bild"><strong>📷 Ditt CV har en bild</strong><p>Bilden följer inte med automatiskt. Vill du ha kvar den lägger du till den under Info i ditt CV.</p></div>';
    }
    return '<div class="cvi-bild"><strong>📷 Ditt CV har ingen bild</strong>' +
      '<p><b>Med bild</b> blir CV:t mer personligt och lättare att minnas.</p>' +
      '<p><b>Utan bild</b> bedömer arbetsgivaren bara vad du kan. Allt fler rekryterar utan bild.</p>' +
      '<p>Båda är okej – välj det du känner dig trygg med. Väljer du bild: ta en ljus och tydlig bild där du ler, mot en enkel bakgrund.</p></div>';
  }

  // Steg 2: betyg, det som är bra, tips och checklista
  function visaResultat(cv) {
    var b = bedom(cv), f = hittat(cv);
    var farg = b.poang >= 75 ? '#3eb489' : b.poang >= 50 ? '#f0c040' : '#f97316';
    var ord = b.poang >= 75 ? 'Starkt CV!' : b.poang >= 50 ? 'En bra grund.' : 'Det finns mycket att vinna.';
    var lista = function (arr, ikon) { return arr.map(function (t) { return '<li><i aria-hidden="true">' + ikon + '</i><span>' + esc(t) + '</span></li>'; }).join(''); };
    var check = b.rader.map(function (r) { return '<li><i aria-hidden="true">' + (r.typ === 'varn' ? '⚠️' : 'ℹ️') + '</i><span>' + esc(r.text) + '</span></li>'; }).join('');
    var knappar;
    if (inloggad()) {
      knappar = (harInnehall() ? '<p class="cvi-liten">Det ersätter CV:t som är öppet nu. Du kan ångra direkt efteråt.</p>' : '') +
        '<button class="cvi-pri" type="button" id="cvi-lagg">Lägg in i mitt CV</button>' +
        '<button class="cvi-sek" type="button" id="cvi-avbryt">Avbryt</button>';
    } else {
      knappar = '<button class="cvi-pri" type="button" id="cvi-spara">Spara och matcha mot jobben – gratis</button>' +
        '<p class="cvi-liten">Du loggar in med en kod som skickas till din e-post. Inget lösenord.</p>' +
        '<button class="cvi-sek" type="button" id="cvi-annat">Prova ett annat CV</button>';
    }
    visa(topp('Så här ser ditt CV ut') +
      '<div class="cvi-betyg"><div class="cvi-ring" style="background:conic-gradient(' + farg + ' ' + (b.poang * 3.6) + 'deg,rgba(255,255,255,.1) 0)"><b>' + b.poang + '</b></div>' +
      '<p><strong>' + esc(ord) + '</strong> Ditt CV fick ' + b.poang + ' av 100.' + (f.length ? ' Vi hittade ' + esc(f.join(', ')) + '.' : '') + '</p></div>' +
      '<div id="cvi-jobb" class="cvi-jobb"><p class="cvi-liten" role="status">Letar efter lediga jobb som passar dig…</p></div>' +
      (cv.styrkor.length ? '<h3>Det här är bra</h3><ul class="cvi-lista">' + lista(cv.styrkor, '✅') + '</ul>' : '') +
      (cv.tips.length ? '<h3>Gör så här för fler svar</h3><ul class="cvi-lista">' + lista(cv.tips, '💡') + '</ul>' : '') +
      '<h3>Kolla att allt kom med</h3><ul class="cvi-lista">' + check + '</ul>' +
      bildRuta(cv) + knappar);
    fyllJobb(cv);
    var lagg = ov.querySelector('#cvi-lagg'), spara = ov.querySelector('#cvi-spara');
    if (lagg) lagg.onclick = function () { lagIn(cv); };
    if (spara) spara.onclick = function () {
      sparaVantande(cv);
      logga('cv_import_till_inloggning', {});
      stang();
      var e = document.getElementById('authEmail');
      if (e) try { e.focus(); } catch (x) {}
    };
    var avbryt = ov.querySelector('#cvi-avbryt'); if (avbryt) avbryt.onclick = stang;
    var annat = ov.querySelector('#cvi-annat'); if (annat) annat.onclick = function () { visaVal(); };
  }

  function lagIn(cv) {
    if (typeof window.cvImportApply !== 'function') return;
    forra = window.cvImportApply(tillCvData(cv));
    rensaVantande();
    logga('cv_import_inlagd');
    var kvar = bedom(cv).rader.filter(function (r) { return r.typ === 'varn'; });
    visa(topp('Klart! Ditt CV är inlagt') +
      '<p class="cvi-ingress">Nu kan du förbättra det och matcha det mot jobb.</p>' +
      (kvar.length ? '<h3>Att fixa</h3><ul class="cvi-lista">' + kvar.map(function (r) { return '<li><i aria-hidden="true">⚠️</i><span>' + esc(r.text) + '</span></li>'; }).join('') + '</ul>' : '') +
      '<button class="cvi-pri" type="button" id="cvi-ga">Gå till mitt CV</button>' +
      '<button class="cvi-sek" type="button" id="cvi-angra">Ångra – ta tillbaka mitt förra CV</button>');
    ov.querySelector('#cvi-ga').onclick = function () {
      stang();
      if (typeof window.cvImportGaTillCV === 'function') window.cvImportGaTillCV();
    };
    ov.querySelector('#cvi-angra').onclick = function () {
      if (forra) window.cvImportApply(forra);
      forra = null;
      logga('cv_import_angrad', {});
      stang();
    };
  }

  function oppna() {
    if (ov && !ov.isConnected) ov = null;
    var v = hamtaVantande();
    if (v && inloggad()) { senaste = v; return visaResultat(v); }
    visaVal();
  }

  // Kort på Hej: ett väntande CV efter inloggning, annars en uppmaning när CV:t är tomt
  var visadAutomatiskt = false;
  function hejKort(id) {
    var el = document.getElementById(id);
    if (!el) return;
    var v = inloggad() ? hamtaVantande() : null;
    if (v) {
      el.hidden = false;
      el.innerHTML = '<button class="cvi-kort" type="button"><span>📄</span><div><strong>Ditt uppladdade CV väntar</strong><small>Lägg in det och börja förbättra det.</small></div></button>';
      stil();
      el.querySelector('button').onclick = function () { senaste = v; visaResultat(v); };
      if (!visadAutomatiskt && !ov) { visadAutomatiskt = true; senaste = v; visaResultat(v); }
      return;
    }
    // Kom igång-kortet (komigang.js) har redan en uppladdningslänk – visa inte två
    if (inloggad() && !harInnehall() && !window.komIgangVisas) {
      el.hidden = false;
      stil();
      el.innerHTML = '<button class="cvi-kort" type="button"><span>📄</span><div><strong>Har du redan ett CV?</strong><small>Ladda upp det så läser vi in det och ger dig tips direkt.</small></div></button>';
      el.querySelector('button').onclick = oppna;
      return;
    }
    el.hidden = true;
    el.innerHTML = '';
  }

  // Knapp överst på inloggningsrutan (bara CVmatchen privat, se data-bara i HTML)
  function krokar() {
    stil();
    Array.prototype.forEach.call(document.querySelectorAll('[data-cv-import]'), function (b) {
      if (b._cvi) return;
      b._cvi = true;
      b.addEventListener('click', function (e) { e.preventDefault(); oppna(); });
    });
  }

  window.cvImportOppna = oppna;
  window.cvImportHejKort = hejKort;
  window.cvImportBedom = bedom;
  window.cvImportTillCvData = tillCvData;

  function start() {
    krokar();
    try {
      if (/[?&]ladda-upp=1\b/.test(location.search)) {
        history.replaceState(null, '', location.pathname + location.search.replace(/([?&])ladda-upp=1&?/, '$1').replace(/[?&]$/, '') + location.hash);
        oppna();
      }
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
