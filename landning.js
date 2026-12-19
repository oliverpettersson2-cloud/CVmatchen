/* landning.js — startsidan för den som inte är inloggad (bara privat)
   Lägger "Så funkar det", video, gratis/Plus, länkar till Jobb, Yrken, Lär dig
   och kartan under inloggningsrutan i båda apparna (#authOverlay / #loginOverlay).
   På datorn (minst 1024 px) står rubrik, steg och filmknapp bredvid rutan i stället.
   I rutan ordnas valen: ladda upp CV, länk till guiden, "eller", logga in.
   VIDEO: YouTube-id (11 tecken), en egen fil som börjar med "/", eller ett objekt
   { src: '/videos/x.mp4', staende: true, bild: '/videos/x.jpg' } för stående klipp med startbild.
   Klippet laddas först när besökaren trycker på det (inga kakor innan dess).
   Ta bort ett klipp från startsidan genom att sätta dess plats till ''. */
(function () {
  'use strict';
  var DEMO = { src: '/videos/sa-funkar-cvmatchen.mp4', staende: true, bild: '/videos/sa-funkar-cvmatchen.jpg' };
  var VIDEO = { start: DEMO, om: '' };

  function tratt(h, k) { if (typeof window.tratt === 'function') window.tratt(h, k); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function video(v, titel) {
    if (!v) return '';
    if (typeof v === 'string') v = { src: v };
    if (!v.src) return '';
    var bild = v.bild && /^\/[\w\/.-]+$/.test(v.bild)
      ? ' style="background-image:linear-gradient(rgba(10,12,30,0) 55%,rgba(10,12,30,.55)),url(' + v.bild + ');background-size:cover;background-position:center"' : '';
    return '<div class="lnd-video' + (v.staende ? ' lnd-staende' : '') + '"><button type="button" class="lnd-spela" data-lnd-video="' + esc(v.src) + '"' + bild + ' aria-label="Spela videon: ' + esc(titel) + '">' +
      '<span class="lnd-play" aria-hidden="true">▶</span><span>' + esc(titel) + '</span></button></div>';
  }
  function spela(knapp) {
    var v = knapp.getAttribute('data-lnd-video'), ruta = knapp.parentNode, el;
    if (/^[\w-]{11}$/.test(v)) {
      el = document.createElement('iframe');
      el.src = 'https://www.youtube-nocookie.com/embed/' + v + '?autoplay=1&rel=0';
      el.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      el.setAttribute('allowfullscreen', ''); el.title = knapp.getAttribute('aria-label') || 'Video';
    } else if (v.charAt(0) === '/') {
      el = document.createElement('video');
      el.src = v; el.controls = true; el.autoplay = true; el.playsInline = true;
    } else return;
    ruta.innerHTML = ''; ruta.appendChild(el);
    tratt('landning_video');
  }

  var STEG = '<ol class="lnd-steg">' +
    '<li><b>Ladda upp ditt CV – eller skapa ett nytt</b><span>Du får tips direkt på vad som kan bli bättre. Har du inget CV hjälper AI dig att skriva ett.</span></li>' +
    '<li><b>Matcha mot riktiga jobb</b><span>Vi hämtar annonser från Platsbanken och visar hur väl du passar – och vad som saknas.</span></li>' +
    '<li><b>Sök med en bättre ansökan</b><span>AI skriver en profiltext för just det jobbet. Sedan tränar du inför intervjun.</span></li>' +
    '</ol>';

  // Datorn (minst 1024 px): rubrik, de tre stegen och filmknapp bredvid inloggningsrutan
  function intro() {
    return '<h2>Få tips på ditt CV – och se vilka jobb du passar för</h2>' + STEG +
      (VIDEO.start ? '<button type="button" class="lnd-film" data-lnd-film="1"><span aria-hidden="true">▶</span> Se filmen <small>1,5 minut</small></button>' : '');
  }

  function innehall(harLar, framtid) {
    return '<a class="lnd-ner" href="#lndMer">Läs mer längre ner <span aria-hidden="true">↓</span></a>' +
      '<section class="lnd" id="lndMer" aria-label="Om CVmatchen">' +

      // På datorn står stegen och filmen bredvid rutan (intro), så här visas de bara på mobilen
      '<div class="lnd-mob"><h2>Så funkar det</h2>' + STEG +
      video(VIDEO.start, 'Spela filmen · 1,5 minut') + '</div>' +

      '<h2>Vad kostar det?</h2>' +
      '<div class="lnd-pris">' +
        '<div class="lnd-kort"><h3>Gratis</h3><div class="lnd-kr">0 kr</div><ul>' +
          '<li>Skapa CV med AI och ladda ner som PDF</li><li>Tips på ditt CV när du laddar upp det</li>' +
          '<li>Matcha mot 2 jobb</li><li>Intervjuträning</li><li>Hitta utbildningar</li></ul></div>' +
        '<div class="lnd-kort lnd-plus"><h3>✨ Plus</h3><div class="lnd-priser">' +
          '<div><b>49 kr</b><span>1 månad</span></div>' +
          '<div><b>99 kr</b><span>3 månader</span><small>33 kr per månad</small></div></div><ul>' +
          '<li>Matcha mot upp till 100 jobb i månaden</li><li>Personligt brev till varje annons, som PDF i samma stil som ditt CV</li>' +
          '<li>Mejl när nya jobb dyker upp</li></ul><p>Du betalar en gång. Inget abonnemang, inget förnyas.</p></div>' +
      '</div>' +

      '<h2>Titta runt utan konto</h2>' +
      '<div class="lnd-lankar lnd-l' + (3 + (harLar ? 1 : 0) + (framtid ? 1 : 0)) + '">' +
        '<a href="/jobb" data-lnd="jobb"><b>Lediga jobb i Skåne</b><span>Ort för ort, uppdateras varje dag</span></a>' +
        '<a href="/yrken" data-lnd="yrken"><b>Yrken och lön</b><span>Vad tjänar man, och hur många jobb finns?</span></a>' +
        '<a href="/arbetsmarknadskarta.html" data-lnd="karta"><b>Arbetsmarknaden i Skåne</b><span>Karta över alla kommuner</span></a>' +
        (framtid ? '<a href="/framtid" data-lnd="framtid"><b>' + esc(framtid) + '</b><span>Korta avsnitt om AI och arbetsmarknaden</span></a>' : '') +
        (harLar ? '<a href="/lar" data-lnd="lar"><b>Lär dig</b><span>Korta tips om CV, ansökan och intervju</span></a>' : '') +
      '</div>' +
      video(VIDEO.om, 'Vem står bakom CVmatchen?') +

      '<div class="lnd-slut"><button type="button" class="lnd-cta" data-lnd-upp="1">📄 Ladda upp ditt CV och få tips</button>' +
        '<a href="#" data-lnd-topp="1">eller skapa ett konto</a>' +
        '<p><a href="/sakerhet.html">Så skyddar vi dina uppgifter</a> · <a href="/villkor.html">Köpvillkor</a></p></div>' +
      '</section>';
  }

  function stil() {
    if (document.getElementById('lndStil')) return;
    var s = document.createElement('style');
    s.id = 'lndStil';
    s.textContent = [
      '.lnd-pa{flex-direction:column!important;align-items:center!important;justify-content:flex-start!important;scroll-behavior:smooth}.lnd-pa>*{flex-shrink:0}',
      '@media (prefers-reduced-motion:reduce){.lnd-pa{scroll-behavior:auto}}',
      '.lnd-ner{display:block;margin:18px auto 6px;color:rgba(255,255,255,.75);font-size:14px;font-weight:700;text-decoration:none;text-align:center}',
      '.lnd{width:100%;max-width:560px;color:#fff;padding:8px 4px 48px;text-align:left;font-family:inherit;scroll-margin-top:8px}',
      '.lnd h2{font-size:22px;font-weight:900;margin:36px 0 14px}',
      '.lnd-intro{display:none}',
      '.lnd-steg{list-style:none;counter-reset:s;padding:0;margin:0;display:grid;gap:10px}',
      '.lnd-steg li{counter-increment:s;position:relative;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:14px 14px 14px 58px}',
      '.lnd-steg li:before{content:counter(s);position:absolute;left:14px;top:14px;width:32px;height:32px;border-radius:50%;background:#3eb489;color:#0d2b20;font-weight:900;display:flex;align-items:center;justify-content:center}',
      '.lnd-steg b{display:block;font-size:16px;margin-bottom:3px}.lnd-steg span{font-size:14px;line-height:1.5;color:rgba(255,255,255,.78)}',
      '.lnd-video{margin:18px 0 0;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#0d1226;border:1px solid rgba(255,255,255,.15)}',
      '.lnd-omslag{width:100%;display:flex;flex-direction:column;align-items:center}',
      // Inloggad (steg 3 och 4 i rutan): visa bara rutan, inte startsidan under
      '.lnd-pa:has(#authStep3.active) .lnd-omslag,.lnd-pa:has(#authStep4.active) .lnd-omslag{display:none}',
      // I rutan: uppladdningen är huvudvalet, guiden en lugn länk under den, sedan "eller" och inloggningen
      '.lnd-pa .cvi-krok{margin-bottom:6px}',
      '.lnd-guide{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:0;padding:8px 10px;min-height:44px;background:none;border:0;border-radius:10px;color:#f0c040;font:inherit;font-size:14px;font-weight:800;cursor:pointer}',
      '.lnd-guide small{font-size:13px;font-weight:600;color:rgba(255,255,255,.75)}',
      '.lnd-guide:hover,.lnd-guide:focus-visible{background:rgba(240,192,64,.12)}',
      '.lnd-eller{display:flex;align-items:center;gap:12px;margin:10px 0 16px;color:rgba(255,255,255,.72);font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:1px}',
      '.lnd-eller:before,.lnd-eller:after{content:"";flex:1;height:1px;background:rgba(255,255,255,.18)}',
      '.lnd-video iframe,.lnd-video video{width:100%;height:100%;border:0;display:block}',
      '.lnd-video.lnd-staende{aspect-ratio:9/16;max-width:300px;margin-left:auto;margin-right:auto}',
      '.lnd-spela{width:100%;height:100%;background:linear-gradient(135deg,rgba(62,180,137,.25),rgba(240,192,64,.12));border:0;color:#fff;font:inherit;font-size:16px;font-weight:800;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}',
      // Stående film med startbild: knappen ligger längst ner så att den inte täcker bildens text
      '.lnd-staende .lnd-spela{justify-content:flex-end;padding-bottom:34px}',
      '.lnd-play{width:64px;height:64px;border-radius:50%;background:#f0c040;color:#1b1340;font-size:26px;display:flex;align-items:center;justify-content:center;padding-left:5px}',
      '.lnd-pris{display:grid;gap:12px}',
      '.lnd-kort{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:16px}',
      '.lnd-plus{border-color:rgba(240,192,64,.55);background:linear-gradient(135deg,rgba(240,192,64,.14),rgba(167,139,250,.06))}',
      '.lnd-kort h3{font-size:17px;margin:0 0 4px}.lnd-kr{font-size:20px;font-weight:900;color:#f0c040;line-height:1.35;margin-bottom:8px}.lnd-kr small{font-size:13px;font-weight:600;color:rgba(255,255,255,.75)}',
      '.lnd-priser{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0 12px}',
      '.lnd-priser div{background:rgba(10,12,30,.35);border:1px solid rgba(240,192,64,.4);border-radius:12px;padding:10px 8px;text-align:center}',
      '.lnd-priser b{display:block;font-size:24px;font-weight:900;color:#f0c040;line-height:1.2}.lnd-priser span{display:block;font-size:14px;font-weight:700}.lnd-priser small{display:block;font-size:12px;color:rgba(255,255,255,.75);margin-top:2px}',
      '.lnd-kort ul{margin:0;padding-left:20px;display:grid;gap:5px;font-size:14px;line-height:1.45}.lnd-kort p{font-size:13px;color:rgba(255,255,255,.75);margin:10px 0 0}',
      '.lnd-lankar{display:grid;gap:10px}',
      '.lnd-lankar a{display:block;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:14px 16px;color:#fff;text-decoration:none}',
      '.lnd-lankar a:hover,.lnd-lankar a:focus-visible{border-color:#3eb489}',
      '.lnd-lankar b{display:block;font-size:16px;color:#7fdcb7}.lnd-lankar span{font-size:13px;color:rgba(255,255,255,.75)}',
      '.lnd-slut{text-align:center;margin-top:36px}',
      '.lnd-cta{display:block;margin:0 auto;width:100%;background:#3eb489;color:#0d2b20;border:0;border-radius:14px;padding:16px;font:inherit;font-size:16px;font-weight:900;cursor:pointer}',
      '.lnd-slut a{color:rgba(255,255,255,.8);font-size:14px}.lnd-slut>a{display:block;margin-top:12px}.lnd-slut p{font-size:13px;margin-top:22px}',
      // Datorn: stegen bredvid rutan, så att man ser vad CVmatchen är utan att scrolla
      '@media (min-width:1024px){',
      '.lnd-pa{display:grid!important;grid-template-columns:minmax(0,520px) 440px;grid-template-rows:minmax(calc(100vh - 150px),auto) auto;justify-content:center!important;align-content:start;column-gap:56px}',
      '.lnd-pa>*{grid-column:1/-1}.lnd-pa>.lnd-intro{grid-column:1;display:block;color:#fff;text-align:left}.lnd-pa>.auth-card{grid-column:2}',
      '.lnd-pa:has(#authStep3.active),.lnd-pa:has(#authStep4.active){grid-template-columns:440px;grid-template-rows:auto;align-content:center}',
      '.lnd-pa:has(#authStep3.active) .lnd-intro,.lnd-pa:has(#authStep4.active) .lnd-intro{display:none}',
      '.lnd-pa:has(#authStep3.active)>.auth-card,.lnd-pa:has(#authStep4.active)>.auth-card{grid-column:1}',
      '.lnd-intro h2{font-size:34px;line-height:1.2;font-weight:900;margin:0 0 24px;letter-spacing:-.3px}',
      '.lnd-intro .lnd-steg li{background:none;border:0;padding:0 0 0 50px;min-height:34px}.lnd-intro .lnd-steg li:before{left:0;top:0}.lnd-intro .lnd-steg{gap:18px}',
      '.lnd-intro .lnd-steg b{font-size:17px}.lnd-intro .lnd-steg span{font-size:15px}',
      '.lnd-film{display:inline-flex;align-items:center;gap:10px;margin:26px 0 0 50px;padding:12px 20px;min-height:48px;background:rgba(240,192,64,.12);border:1.5px solid rgba(240,192,64,.55);border-radius:14px;color:#f0c040;font:inherit;font-size:15px;font-weight:800;cursor:pointer}',
      '.lnd-film small{font-size:13px;font-weight:600;color:rgba(255,255,255,.75)}.lnd-film:hover,.lnd-film:focus-visible{background:rgba(240,192,64,.2)}',
      '.lnd-pa .lnd-guide,.lnd-mob{display:none}',
      '.lnd{max-width:1016px}.lnd h2:first-of-type{margin-top:12px}.lnd-pris{grid-template-columns:repeat(2,1fr)}.lnd-l3{grid-template-columns:repeat(3,1fr)}.lnd-l4{grid-template-columns:repeat(4,1fr)}.lnd-l5{grid-template-columns:repeat(5,1fr)}.lnd-cta{max-width:420px}',
      '.lnd-priser{max-width:420px}',
      '}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function bygg(harLar, framtid) {
    var ov = document.getElementById('authOverlay') || document.getElementById('loginOverlay');
    if (!ov || ov.querySelector('.lnd')) return;
    var kort = ov.querySelector('.auth-card');
    if (!kort) return;
    stil();
    ov.classList.add('lnd-pa');
    var d = document.createElement('div');
    d.className = 'lnd-omslag';
    d.innerHTML = innehall(harLar, framtid);
    ov.appendChild(d);
    var i = document.createElement('div');
    i.className = 'lnd-intro';
    i.innerHTML = intro();
    ov.insertBefore(i, kort);

    // Rutans ordning: 1. ladda upp (huvudvalet) 2. länk till guiden 3. "eller" 4. logga in
    var steg1 = kort.querySelector('#authStep1');
    var krok = steg1 && steg1.querySelector('.cvi-krok'), rubrik = steg1 && steg1.querySelector('.auth-title');
    if (krok && rubrik) {
      if (typeof window.guideOppna === 'function') {
        var g = document.createElement('button');
        g.type = 'button'; g.className = 'lnd-guide';
        g.innerHTML = '<span aria-hidden="true">▶</span> Se hur det funkar <small>1 minut</small>';
        g.onclick = function () { window.guideOppna('start'); };
        steg1.insertBefore(g, krok.nextSibling);
      }
      var e = document.createElement('div');
      e.className = 'lnd-eller'; e.textContent = 'eller';
      steg1.insertBefore(e, rubrik);
    }

    var sedd = false;
    ov.addEventListener('scroll', function () {
      if (!sedd && ov.scrollTop > 200) { sedd = true; tratt('landning_skroll'); }
    }, { passive: true });
    ov.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-lnd-video],[data-lnd-film],[data-lnd-upp],[data-lnd-topp],[data-lnd],.lnd-ner');
      if (!t) return;
      if (t.hasAttribute('data-lnd-video')) return spela(t);
      if (t.hasAttribute('data-lnd-film')) { if (typeof window.guideOppna === 'function') window.guideOppna('start', true); return; }
      if (t.hasAttribute('data-lnd')) return tratt('landning_lank', t.getAttribute('data-lnd'));
      e.preventDefault();
      if (t.hasAttribute('data-lnd-upp')) { tratt('landning_cta'); if (typeof window.cvImportOppna === 'function') window.cvImportOppna(); else ov.scrollTop = 0; return; }
      if (t.hasAttribute('data-lnd-topp')) {
        ov.scrollTop = 0;
        var f = ov.querySelector('input[type="email"]'); if (f) setTimeout(function () { f.focus(); }, 300);
        return;
      }
      var m = document.getElementById('lndMer'); if (m) m.scrollIntoView();
    });
  }

  function start() {
    fetch('/api/lar?format=json').then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { bygg(!!(d && d.inlagg && d.inlagg.length), d && d.framtid && d.framtid.antal ? String(d.framtid.namn || 'Framtidsfokus') : ''); })
      .catch(function () { bygg(false, ''); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
