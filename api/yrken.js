// api/yrken.js — Yrken & lön: en öppen sida per yrke, för Google och delning
//   /yrken          → alla yrken med medianlön och sökruta (rewrite i vercel.json)
//   /yrken/<slug>   → ett yrke: lön (SCB), lediga jobb just nu (JobTech), titlar, CV-tips
// Underlaget byggs med scripts/bygg-yrken.mjs. Lediga jobb hämtas live och cachas i Vercels CDN.
// Bara CVmatchen (privat). Pathfinder (PRODUKT=kommun) svarar 404.
import { YRKEN, LON_AR } from './_yrken/data.js';
import { BAS, esc, sida, raknare } from './lar.js';

const JOBSEARCH = 'https://jobsearch.api.jobtechdev.se/search';
const KALLOR = `<p class="kalla">Lön: SCB, lönestrukturstatistik ${LON_AR}, alla sektorer, kvinnor och män. Lediga jobb: Arbetsförmedlingens Platsbanken via JobTech. Yrkesbeskrivning: JobTech Taxonomy.</p>`;

export function kr(n) {
  return n == null ? '–' : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0kr';
}

export function hittaYrke(slug) {
  slug = String(slug || '').toLowerCase();
  return /^[a-z0-9-]{1,90}$/.test(slug) ? YRKEN.find(y => y.slug === slug) || null : null;
}

// Yrken i samma yrkesområde (samma två första SSYK-siffror), närmast i lön
export function liknande(y, antal = 6) {
  return YRKEN.filter(x => x !== y && x.ssyk.slice(0, 2) === y.ssyk.slice(0, 2))
    .sort((a, b) => Math.abs(a.lon.median - y.lon.median) - Math.abs(b.lon.median - y.lon.median))
    .slice(0, antal);
}

// Lediga jobb just nu. Går det inte inom 2,5 s visas sidan ändå, utan siffran.
export async function ledigaJobb(y, hamta = fetch) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    const r = await hamta(`${JOBSEARCH}?occupation-group=${encodeURIComponent(y.id)}&limit=5&sort=pubdate-desc`, {
      headers: { accept: 'application/json' }, signal: ctrl.signal
    });
    if (!r.ok) return null;
    const d = await r.json();
    return {
      antal: d && d.total ? Number(d.total.value) || 0 : 0,
      annonser: (d.hits || []).map(h => ({
        rubrik: String(h.headline || '').slice(0, 140),
        arbetsgivare: h.employer && h.employer.name ? String(h.employer.name).slice(0, 80) : '',
        ort: h.workplace_address && h.workplace_address.municipality ? String(h.workplace_address.municipality) : '',
        url: /^https:\/\/arbetsformedlingen\.se\//.test(h.webpage_url || '') ? h.webpage_url : `https://arbetsformedlingen.se/platsbanken/annonser/${encodeURIComponent(h.id)}`
      }))
    };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function kortNamn(y) {
  return y.namn.replace(/ m\.fl\.$/, '');
}

function lonRuta(y) {
  const l = y.lon;
  const spann = l.p10 && l.p90
    ? `<p class="spann">De flesta tjänar mellan <strong>${kr(l.p10)}</strong> och <strong>${kr(l.p90)}</strong> i månaden.</p>
<div class="stapel" aria-hidden="true"><span style="left:${pos(l.p10, l)}%;right:${100 - pos(l.p90, l)}%"></span><i style="left:${pos(l.median, l)}%"></i></div>`
    : '';
  return `<section class="lon" aria-labelledby="lon-r">
<h2 id="lon-r">Lön</h2>
<div class="tal"><div><b>${kr(l.median)}</b><span>medianlön i månaden</span></div><div><b>${kr(l.medel)}</b><span>medellön i månaden</span></div></div>
${spann}
<p class="liten">Lön före skatt, heltid, ${LON_AR}. Medianlön betyder att hälften tjänar mer och hälften mindre.</p>
</section>`;
}
function pos(v, l) {
  const min = l.p10 * 0.85, max = l.p90 * 1.1;
  return Math.max(0, Math.min(100, Math.round(((v - min) / (max - min)) * 100)));
}

function jobbRuta(y, jobb) {
  const sok = `https://arbetsformedlingen.se/platsbanken/annonser?q=${encodeURIComponent(kortNamn(y))}`;
  if (!jobb) {
    return `<section aria-labelledby="jobb-r"><h2 id="jobb-r">Lediga jobb</h2><p>Vi kunde inte hämta annonserna just nu. <a href="${esc(sok)}" rel="noopener">Sök i Platsbanken</a>.</p></section>`;
  }
  const lista = jobb.annonser.length
    ? `<ul class="annonser">${jobb.annonser.map(a => `<li><a href="${esc(a.url)}" rel="noopener nofollow"><strong>${esc(a.rubrik)}</strong><span>${esc([a.arbetsgivare, a.ort].filter(Boolean).join(' · '))}</span></a></li>`).join('')}</ul>`
    : '';
  return `<section aria-labelledby="jobb-r">
<h2 id="jobb-r">Lediga jobb just nu</h2>
<p class="antal"><b>${esc(String(jobb.antal).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'))}</b> ${jobb.antal === 1 ? 'annons' : 'annonser'} i Platsbanken</p>
${lista}
</section>`;
}

function cvTips(y) {
  const titel = (y.titlar[0] || kortNamn(y)).toLowerCase();
  return `<section aria-labelledby="tips-r">
<h2 id="tips-r">Så får ditt CV fler svar</h2>
<ul>
<li>Skriv samma yrkestitel som annonsen använder, till exempel <strong>${esc(titel)}</strong>. Arbetsgivare och rekryteringssystem letar efter just de orden.</li>
<li>Lägg det som annonsen frågar efter högst upp: utbildning, behörighet, körkort eller språk.</li>
<li>Visa vad du har gjort, inte bara var du har jobbat. Korta meningar som börjar med ett verb fungerar bra.</li>
<li>Anpassa CV:t till varje annons. CVmatchen visar vilka ord som saknas.</li>
</ul>
</section>`;
}

function yrkesSida(y, jobb) {
  const url = `/yrken/${y.slug}`;
  const namn = kortNamn(y);
  const beskrivning = `Lön för ${namn.toLowerCase()} ${LON_AR}: medianlön ${kr(y.lon.median)} i månaden.${jobb ? ` ${jobb.antal} lediga jobb just nu.` : ''} Se vad yrket innebär och testa ditt CV mot annonserna.`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Occupation',
    name: y.namn, description: y.beskrivning, inLanguage: 'sv-SE', mainEntityOfPage: BAS + url,
    occupationalCategory: { '@type': 'CategoryCode', codeValue: y.ssyk, inCodeSet: 'SSYK 2012' },
    occupationLocation: { '@type': 'Country', name: 'Sverige' },
    estimatedSalary: [{
      '@type': 'MonetaryAmountDistribution', name: 'Månadslön', currency: 'SEK', duration: 'P1M',
      median: y.lon.median, ...(y.lon.p10 ? { percentile10: y.lon.p10 } : {}), ...(y.lon.p90 ? { percentile90: y.lon.p90 } : {})
    }],
    ...(y.titlar.length ? { alternateName: y.titlar.slice(0, 10) } : {})
  };
  const titlar = y.titlar.length
    ? `<section aria-labelledby="titlar-r"><h2 id="titlar-r">Vanliga yrkestitlar</h2><ul class="taggar">${y.titlar.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>`
    : '';
  const lik = liknande(y);
  const likHtml = lik.length
    ? `<section aria-labelledby="lik-r"><h2 id="lik-r">Liknande yrken</h2><ul class="lista yrken">${lik.map(x => `<li><a href="/yrken/${esc(x.slug)}"><strong>${esc(x.namn)}</strong><span>${kr(x.lon.median)}</span></a></li>`).join('')}</ul></section>`
    : '';
  return sida({
    titel: `${namn}: lön och lediga jobb | CVmatchen`,
    beskrivning,
    url,
    ogTyp: 'website',
    extraHead: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>${STIL}`,
    innehall: `<main>
<nav class="smula" aria-label="Du är här"><a href="/yrken">Yrken &amp; lön</a></nav>
<h1>${esc(y.namn)}</h1>
<p class="ingress">${esc(y.beskrivning)}</p>
${lonRuta(y)}
<div class="cta"><p>Vill du jobba som ${esc(namn.toLowerCase())}? Se hur väl ditt CV matchar annonserna.</p><a href="/">Matcha ditt CV gratis</a><a class="cta2" href="/?ladda-upp=1">Har du redan ett CV? Ladda upp det och få feedback direkt</a></div>
${jobbRuta(y, jobb)}
${cvTips(y)}
${titlar}
${likHtml}
${KALLOR}
</main>
${raknare('sida_yrke', y.slug)}`
  });
}

function listSida() {
  const rader = YRKEN.map(y => `<li data-n="${esc(y.namn.toLowerCase())}" data-s="${esc((y.namn + ' ' + y.titlar.join(' ')).toLowerCase())}"><a href="/yrken/${esc(y.slug)}"><strong>${esc(y.namn)}</strong><span>${kr(y.lon.median)}</span></a></li>`).join('');
  return sida({
    titel: `Lön per yrke ${LON_AR} – ${YRKEN.length} yrken | CVmatchen`,
    beskrivning: `Se medianlön, lediga jobb och vad yrket innebär för ${YRKEN.length} yrken i Sverige. Siffror från SCB och Platsbanken.`,
    url: '/yrken',
    ogTyp: 'website',
    extraHead: STIL,
    innehall: `<main>
<h1>Yrken &amp; lön</h1>
<p class="ingress">Vad tjänar man, och hur många jobb finns det? Sök på ett yrke.</p>
<label class="sok"><span>Sök yrke</span><input id="sok" type="search" placeholder="T.ex. undersköterska, lagerarbetare, säljare" autocomplete="off" enterkeyhint="search"></label>
<p id="inga" class="liten" hidden>Inget yrke matchar. Prova ett annat ord.</p>
<ul class="lista yrken" id="yrken">${rader}</ul>
${KALLOR}
</main>
<script>
(function(){
  var f=document.getElementById('sok'),li=[].slice.call(document.querySelectorAll('#yrken li')),inga=document.getElementById('inga');
  // Skriver man å, ä eller ö jämförs det exakt; annars utan prickar (underskoterska hittar undersköterska)
  function n(s){return s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');}
  li.forEach(function(x){x._s=x.getAttribute('data-s');x._n=x.getAttribute('data-n');x._s2=n(x._s);x._n2=n(x._n);});
  f.addEventListener('input',function(){
    var v=f.value.toLowerCase().trim(),exakt=/[åäöéü]/.test(v),ord=(exakt?v:n(v)).split(/\\s+/).filter(Boolean),syns=0;
    function har(t){return ord.every(function(o){return t.indexOf(o)>-1;});}
    li.forEach(function(x){
      var ok=har(exakt?x._s:x._s2);x.hidden=!ok;if(ok)syns++;
      x.style.order=ok&&ord.length&&!har(exakt?x._n:x._n2)?1:0;
    });
    inga.hidden=syns>0;
  });
})();
</script>`
  });
}

const STIL = `<style>
  .smula{font-size:15px;margin:6px 0 0}.smula a{font-weight:700;text-decoration:none}
  .lon{margin:22px 0;padding:18px;border-radius:18px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12)}
  .lon h2{margin-top:0}
  .tal{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .tal b{display:block;font-size:clamp(24px,7vw,32px);color:#f0c040;line-height:1.2}
  .tal span{font-size:14px;color:#c9d1e6}
  .spann{margin:16px 0 8px}
  .stapel{position:relative;height:12px;border-radius:6px;background:rgba(255,255,255,.1);margin:0 0 10px}
  .stapel span{position:absolute;top:0;bottom:0;border-radius:6px;background:#3eb489}
  .stapel i{position:absolute;top:-4px;width:4px;height:20px;margin-left:-2px;border-radius:2px;background:#f0c040}
  .liten{font-size:14px;color:#9aa6c4;margin:6px 0 0}
  .antal{font-size:18px}.antal b{font-size:26px;color:#f0c040}
  .annonser{list-style:none;padding:0;margin:0;display:grid;gap:10px}
  .annonser a{display:block;text-decoration:none;color:inherit;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:12px 14px}
  .annonser strong{display:block;color:#fff;font-size:17px;line-height:1.35}
  .annonser span{font-size:14px;color:#9aa6c4}
  .taggar{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:8px}
  .taggar li{margin:0;font-size:15px;background:rgba(255,255,255,.08);border-radius:16px;padding:4px 12px}
  .yrken{gap:8px}
  .lista.yrken a{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px 16px}
  .yrken strong{font-size:16px;line-height:1.35;color:#fff}
  .yrken span{white-space:nowrap;font-weight:800;color:#f0c040;font-size:15px}
  .yrken li[hidden]{display:none}
  .sok{display:block;margin:0 0 16px}.sok span{display:block;font-weight:800;font-size:15px;margin-bottom:6px}
  .sok input{width:100%;font:inherit;font-size:18px;padding:13px 16px;border-radius:14px;border:1.5px solid rgba(255,255,255,.3);background:#141f3d;color:#fff}
  .kalla{font-size:13px;color:#9aa6c4;margin-top:32px}
</style>`;

export default async function handler(req, res) {
  const q = req.query || {};
  if (process.env.PRODUKT === 'kommun') return res.status(404).send('Finns inte');
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).send('Endast GET');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  if (q.slug) {
    const y = hittaYrke(q.slug);
    if (!y) {
      return res.status(404).send(sida({ titel: 'Yrket finns inte | CVmatchen', beskrivning: '', url: '/yrken', noindex: true, extraHead: STIL, innehall: `<main><h1>Yrket finns inte</h1><p><a href="/yrken">Se alla yrken</a></p></main>` }));
    }
    const jobb = await ledigaJobb(y);
    // Antalet annonser ändras under dagen: kort cache när hämtningen lyckas, ännu kortare när den inte gör det
    res.setHeader('Cache-Control', jobb ? 'public, s-maxage=3600, stale-while-revalidate=86400' : 'public, s-maxage=300');
    return res.status(200).send(yrkesSida(y, jobb));
  }
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  return res.status(200).send(listSida());
}
