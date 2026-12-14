// api/orter.js — Lediga jobb per ort i Skåne: en öppen sida per kommun, för Google och delning
//   /jobb          → alla kommuner i Skåne med länk till varje ort (rewrite i vercel.json)
//   /jobb/<slug>   → en kommun: antal lediga jobb just nu, yrken med flest annonser
//                    (länkade till yrkessidorna med lön), senaste annonserna, ladda upp CV
// Allt hämtas live från JobTech (Platsbanken) och cachas i Vercels CDN.
// Bara CVmatchen (privat). Pathfinder (PRODUKT=kommun) svarar 404.
import { ORTER, LAN } from './_orter/data.js';
import { YRKEN } from './_yrken/data.js';
import { esc, sida, raknare } from './lar.js';
import { kr } from './yrken.js';

const JOBSEARCH = 'https://jobsearch.api.jobtechdev.se/search';
const PER_SSYK = new Map(YRKEN.map(y => [y.ssyk, y]));

export function hittaOrt(slug) {
  slug = String(slug || '').toLowerCase();
  return /^[a-z0-9-]{1,40}$/.test(slug) ? ORTER.find(o => o.slug === slug) || null : null;
}

export function sorterade() {
  return ORTER.slice().sort((a, b) => a.namn.localeCompare(b.namn, 'sv'));
}

function tal(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
}

function annons(h) {
  return {
    rubrik: String(h.headline || '').slice(0, 140),
    arbetsgivare: h.employer && h.employer.name ? String(h.employer.name).slice(0, 80) : '',
    ort: h.workplace_address && h.workplace_address.municipality ? String(h.workplace_address.municipality) : '',
    url: /^https:\/\/arbetsformedlingen\.se\//.test(h.webpage_url || '') ? h.webpage_url : `https://arbetsformedlingen.se/platsbanken/annonser/${encodeURIComponent(h.id)}`
  };
}

// Antal, yrken med flest annonser och de senaste annonserna. Går det inte inom 2,5 s visas sidan ändå.
export async function jobbIOrt(o, hamta = fetch) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    const r = await hamta(`${JOBSEARCH}?municipality=${encodeURIComponent(o.id)}&limit=6&sort=pubdate-desc&stats=occupation-group&stats.limit=12`, {
      headers: { accept: 'application/json' }, signal: ctrl.signal
    });
    if (!r.ok) return null;
    const d = await r.json();
    const stats = ((d.stats || []).find(s => s.type === 'occupation-group') || {}).values || [];
    return {
      antal: d && d.total ? Number(d.total.value) || 0 : 0,
      yrken: stats.map(v => {
        const y = PER_SSYK.get(String(v.code || ''));
        return { namn: String(v.term || '').slice(0, 90), antal: Number(v.count) || 0, slug: y ? y.slug : null, median: y ? y.lon.median : null };
      }).filter(v => v.namn && v.antal > 0),
      annonser: (d.hits || []).map(annons)
    };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(t);
  }
}

// Totalen för hela länet, till listsidan
export async function jobbILan(hamta = fetch) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    const r = await hamta(`${JOBSEARCH}?region=${encodeURIComponent(LAN.id)}&limit=0`, { headers: { accept: 'application/json' }, signal: ctrl.signal });
    if (!r.ok) return null;
    const d = await r.json();
    return d && d.total ? Number(d.total.value) || 0 : null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(t);
  }
}

// Närmast i listan (bokstavsordning är inget avstånd, så visa i stället de största orterna + grannar i listan)
const STORA = ['malmo', 'helsingborg', 'lund', 'kristianstad', 'landskrona', 'trelleborg', 'hassleholm', 'angelholm'];
export function andraOrter(o) {
  return STORA.filter(s => s !== o.slug).slice(0, 7).map(s => ORTER.find(x => x.slug === s));
}

function yrkesLista(o, jobb) {
  if (!jobb.yrken.length) return '';
  return `<section aria-labelledby="yrken-r">
<h2 id="yrken-r">Yrken med flest lediga jobb i ${esc(o.namn)}</h2>
<ul class="lista ortyrken">${jobb.yrken.map(v => {
    const inre = `<strong>${esc(v.namn)}</strong><span class="ant">${tal(v.antal)} ${v.antal === 1 ? 'jobb' : 'jobb'}</span>${v.median ? `<span class="lon">Medianlön ${kr(v.median)}</span>` : ''}`;
    return `<li>${v.slug ? `<a href="/yrken/${esc(v.slug)}">${inre}</a>` : `<div class="ingen">${inre}</div>`}</li>`;
  }).join('')}</ul>
<p class="liten">Medianlönen gäller hela Sverige (SCB). Tryck på ett yrke för lön, yrkestitlar och CV-tips.</p>
</section>`;
}

function annonsLista(o, jobb) {
  const sok = `https://arbetsformedlingen.se/platsbanken/annonser?q=${encodeURIComponent(o.namn)}`;
  if (!jobb.annonser.length) return `<p><a href="${esc(sok)}" rel="noopener">Sök jobb i ${esc(o.namn)} i Platsbanken</a></p>`;
  return `<section aria-labelledby="senaste-r">
<h2 id="senaste-r">Senaste annonserna</h2>
<ul class="annonser">${jobb.annonser.map(a => `<li><a href="${esc(a.url)}" rel="noopener nofollow"><strong>${esc(a.rubrik)}</strong><span>${esc([a.arbetsgivare, a.ort].filter(Boolean).join(' · '))}</span></a></li>`).join('')}</ul>
<p><a href="${esc(sok)}" rel="noopener">Se alla jobb i ${esc(o.namn)} i Platsbanken</a></p>
</section>`;
}

function cta(o) {
  return `<div class="cta"><p>Se vilka jobb i ${esc(o.namn)} som passar dig. Ladda upp ditt CV – du får feedback och lediga jobb direkt, gratis.</p><a href="/?ladda-upp=1">Ladda upp ditt CV</a><a class="cta2" href="/">Inget CV? Skapa ett med AI på 15 minuter</a></div>`;
}

function ortSida(o, jobb) {
  const url = `/jobb/${o.slug}`;
  const beskrivning = jobb
    ? `${tal(jobb.antal)} lediga jobb i ${o.namn} just nu.${jobb.yrken[0] ? ` Flest söks inom ${jobb.yrken.slice(0, 3).map(v => v.namn.toLowerCase()).join(', ')}.` : ''} Ladda upp ditt CV och se vilka som passar dig.`
    : `Lediga jobb i ${o.namn} just nu. Ladda upp ditt CV och se vilka jobb som passar dig.`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Jobb i Skåne', item: 'https://www.cvmatchen.com/jobb' },
      { '@type': 'ListItem', position: 2, name: o.namn, item: 'https://www.cvmatchen.com' + url }
    ]
  };
  const huvud = jobb
    ? `<p class="stort"><b>${tal(jobb.antal)}</b> lediga jobb i ${esc(o.namn)} just nu</p>`
    : `<p>Vi kunde inte hämta antalet just nu. <a href="https://arbetsformedlingen.se/platsbanken/annonser?q=${encodeURIComponent(o.namn)}" rel="noopener">Sök i Platsbanken</a>.</p>`;
  const andra = andraOrter(o);
  return sida({
    titel: `Lediga jobb i ${o.namn} just nu | CVmatchen`,
    beskrivning,
    url,
    ogTyp: 'website',
    extraHead: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>${STIL}`,
    innehall: `<main>
<nav class="smula" aria-label="Du är här"><a href="/jobb">Jobb i Skåne</a></nav>
<h1>Lediga jobb i ${esc(o.namn)}</h1>
${huvud}
${cta(o)}
${jobb ? yrkesLista(o, jobb) : ''}
${jobb ? annonsLista(o, jobb) : ''}
<section aria-labelledby="andra-r"><h2 id="andra-r">Jobb på andra orter i Skåne</h2>
<ul class="taggar orter">${andra.map(x => `<li><a href="/jobb/${esc(x.slug)}">${esc(x.namn)}</a></li>`).join('')}<li><a href="/jobb">Alla orter</a></li></ul></section>
<p class="kalla">Lediga jobb: Arbetsförmedlingens Platsbanken via JobTech, uppdateras löpande. Lön: SCB, lönestrukturstatistik, hela Sverige.</p>
</main>
${raknare('sida_ort', o.slug)}`
  });
}

function listSida(total) {
  return sida({
    titel: 'Lediga jobb i Skåne – alla orter | CVmatchen',
    beskrivning: `${total ? tal(total) + ' lediga jobb i Skåne just nu. ' : ''}Se lediga jobb i din kommun i Skåne och ladda upp ditt CV för att se vilka som passar dig.`,
    url: '/jobb',
    ogTyp: 'website',
    extraHead: STIL,
    innehall: `<main>
<h1>Lediga jobb i Skåne</h1>
${total ? `<p class="stort"><b>${tal(total)}</b> lediga jobb i Skåne just nu</p>` : '<p class="ingress">Välj din kommun.</p>'}
<ul class="lista ortlista">${sorterade().map(o => `<li><a href="/jobb/${esc(o.slug)}"><strong>${esc(o.namn)}</strong><span aria-hidden="true">→</span></a></li>`).join('')}</ul>
<div class="cta"><p>Har du redan ett CV? Ladda upp det så visar vi lediga jobb som passar dig – gratis.</p><a href="/?ladda-upp=1">Ladda upp ditt CV</a></div>
<p class="kalla">Lediga jobb: Arbetsförmedlingens Platsbanken via JobTech.</p>
</main>
${raknare('sida_ort', 'skane')}`
  });
}

const STIL = `<style>
  .stort{font-size:19px;margin:4px 0 18px;color:#e3e8f5}.stort b{font-size:34px;color:#3eb489;font-weight:900;margin-right:6px}
  .lista.ortyrken a,.lista.ortyrken .ingen{display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:baseline}
  .lista.ortyrken .ingen{padding:14px 16px;border:1.5px solid rgba(255,255,255,.12);border-radius:14px;background:#141f3d}
  .ortyrken strong{font-size:16px;line-height:1.35;color:#fff}
  .ortyrken .ant{font-weight:800;color:#3eb489;white-space:nowrap;font-size:15px}
  .ortyrken .lon{grid-column:1/-1;color:#f0c040;font-size:14px;font-weight:700}
  .lista.ortlista{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .lista.ortlista li{margin:0}.lista.ortlista a{display:flex;justify-content:space-between;align-items:center;padding:13px 14px}
  .ortlista strong{font-size:16px;color:#fff}.ortlista span{color:#3eb489;font-weight:800}
  .annonser{list-style:none;padding:0;margin:0 0 12px}.annonser li{margin:0 0 8px}
  .annonser a{display:block;padding:12px 14px;border-radius:12px;background:#141f3d;border:1.5px solid rgba(255,255,255,.12);text-decoration:none}
  .annonser strong{display:block;color:#fff;font-size:16px}.annonser span{display:block;color:#c9d1e6;font-size:14px;margin-top:2px}
  .taggar.orter{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0}
  .taggar.orter a{display:inline-block;padding:9px 14px;border-radius:999px;background:#141f3d;border:1.5px solid rgba(255,255,255,.18);color:#fff;text-decoration:none;font-weight:700;font-size:15px}
  .liten{font-size:14px;color:#9aa6c4}
  .kalla{font-size:13px;color:#9aa6c4;margin-top:32px}
</style>`;

export default async function handler(req, res) {
  const q = req.query || {};
  if (process.env.PRODUKT === 'kommun') return res.status(404).send('Finns inte');
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).send('Endast GET');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  if (q.slug) {
    const o = hittaOrt(q.slug);
    if (!o) {
      return res.status(404).send(sida({ titel: 'Orten finns inte | CVmatchen', beskrivning: '', url: '/jobb', noindex: true, extraHead: STIL, innehall: `<main><h1>Orten finns inte</h1><p><a href="/jobb">Se alla orter i Skåne</a></p></main>` }));
    }
    const jobb = await jobbIOrt(o);
    res.setHeader('Cache-Control', jobb ? 'public, s-maxage=3600, stale-while-revalidate=86400' : 'public, s-maxage=300');
    return res.status(200).send(ortSida(o, jobb));
  }
  const total = await jobbILan();
  res.setHeader('Cache-Control', total != null ? 'public, s-maxage=3600, stale-while-revalidate=86400' : 'public, s-maxage=300');
  return res.status(200).send(listSida(total));
}
